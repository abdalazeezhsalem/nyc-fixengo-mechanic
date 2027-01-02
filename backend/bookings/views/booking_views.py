import hashlib
import json
import re

from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema
from rest_framework import filters, generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from accounts.permissions import IsMechanic
from accounts.permissions.customer_permission import IsCustomer

from ..filters import BookingFilter
from ..models import Booking, BookingIdempotencyRecord
from ..notifications import (
    send_customer_whatsapp_confirmation,
    send_n8n_booking_event,
    send_whatsapp_booking_notification,
)
from ..pagination import BookingPagination, CustomerBookingPagination
from ..serializers.booking_serializer import (
    BookingSerializer,
    BookingStatsSerializer,
    MechanicBookingSerializer,
)
from ..serializers.booking_status_serializer import BookingUpdateSerializer

User = get_user_model()

IDEMPOTENCY_KEY_HEADER = "Idempotency-Key"
IDEMPOTENCY_KEY_PATTERN = re.compile(r"^[A-Za-z0-9._:-]{8,128}$")


def compute_booking_request_hash(validated_data: dict, actor_scope: str) -> str:
    canonical_payload = {
        "actor_scope": actor_scope,
        "customer_name": validated_data["customer_name"],
        "phone": validated_data["phone"],
        "vehicle_make": validated_data["vehicle_make"],
        "vehicle_model": validated_data["vehicle_model"],
        "vehicle_year": validated_data["vehicle_year"],
        "service_id": validated_data["service"].pk,
        "problem_description": validated_data["problem_description"],
        "service_address": validated_data["service_address"],
        "zip_code": validated_data["zip_code"],
        "preferred_date": validated_data["preferred_date"].isoformat(),
        "preferred_time": validated_data["preferred_time"].strftime("%H:%M"),
    }
    encoded = json.dumps(
        canonical_payload,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
    ).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def is_idempotency_key_unique_violation(exc: IntegrityError) -> bool:
    cause = exc.__cause__
    pgcode = getattr(cause, "sqlstate", None) or getattr(cause, "pgcode", None)
    if pgcode is not None:
        if pgcode != "23505":
            return False
        diag = getattr(cause, "diag", None)
        column_name = getattr(diag, "column_name", None)
        constraint_name = getattr(diag, "constraint_name", None)
        if column_name == "key":
            return True
        if isinstance(constraint_name, str) and constraint_name:
            return "idempotency" in constraint_name or "key" in constraint_name
        return False

    message = str(exc).lower()
    if "not null constraint failed" in message or "foreign key constraint failed" in message:
        return False
    return "unique constraint failed" in message and "idempotency" in message and "key" in message


class BookingListCreateView(generics.ListCreateAPIView):
    queryset = Booking.objects.select_related("service").order_by("-created_at", "-id")
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = BookingPagination
    throttle_scope = "booking_create"
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_class = BookingFilter
    search_fields = [
        "customer_name",
        "phone",
        "vehicle_make",
        "vehicle_model",
        "zip_code",
        "reference_code",
    ]

    def get_permissions(self):
        if self.request.method == "POST":
            return [AllowAny()]
        return [IsAuthenticated(), IsMechanic()]

    def get_serializer_class(self):
        if self.request.method == "GET" and (
            self.request.user.is_authenticated
            and self.request.user.role == User.Role.MECHANIC
        ):
            return MechanicBookingSerializer
        return BookingSerializer

    def get_throttles(self):
        throttles = super().get_throttles()
        if self.request.method != "POST":
            return [t for t in throttles if not isinstance(t, ScopedRateThrottle)]
        return throttles

    def _serialize_booking_for_request(self, booking, request, serializer=None):
        if request.user.is_authenticated and request.user.role == User.Role.MECHANIC:
            return MechanicBookingSerializer(
                booking,
                context=self.get_serializer_context(),
            ).data
        if serializer is not None:
            return serializer.data
        return BookingSerializer(
            booking,
            context=self.get_serializer_context(),
        ).data

    def _resolve_existing_idempotency(self, request, key: str, request_hash: str):
        existing = (
            BookingIdempotencyRecord.objects.select_related("booking__service")
            .filter(key=key)
            .first()
        )
        if existing is None:
            return None
        if existing.request_hash != request_hash:
            return Response(
                {
                    "detail": (
                        "Idempotency-Key was already used with a different booking request."
                    )
                },
                status=status.HTTP_409_CONFLICT,
            )
        return Response(
            self._serialize_booking_for_request(existing.booking, request),
            status=status.HTTP_200_OK,
        )

    @extend_schema(
        request=BookingSerializer,
        responses={200: BookingSerializer, 201: BookingSerializer},
    )
    def create(self, request, *args, **kwargs):
        raw_idempotency_key = request.headers.get(IDEMPOTENCY_KEY_HEADER, "")
        idempotency_key = raw_idempotency_key.strip() if isinstance(raw_idempotency_key, str) else ""
        if idempotency_key and not IDEMPOTENCY_KEY_PATTERN.fullmatch(idempotency_key):
            return Response(
                {
                    "detail": (
                        "Invalid Idempotency-Key header. Use 8-128 characters "
                        "(letters, numbers, '.', '_', ':', '-')."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        if idempotency_key:
            actor_scope = f"user:{request.user.pk}" if request.user.is_authenticated else "guest"
            request_hash = compute_booking_request_hash(serializer.validated_data, actor_scope)
            existing_response = self._resolve_existing_idempotency(
                request, idempotency_key, request_hash
            )
            if existing_response is not None:
                return existing_response

            try:
                with transaction.atomic():
                    self.perform_create(serializer)
                    BookingIdempotencyRecord.objects.create(
                        key=idempotency_key,
                        request_hash=request_hash,
                        booking=serializer.instance,
                    )
            except IntegrityError as exc:
                if is_idempotency_key_unique_violation(exc):
                    existing_response = self._resolve_existing_idempotency(
                        request, idempotency_key, request_hash
                    )
                    if existing_response is not None:
                        return existing_response
                raise
        else:
            self.perform_create(serializer)

        send_whatsapp_booking_notification(serializer.instance)
        send_customer_whatsapp_confirmation(serializer.instance)
        send_n8n_booking_event("booking.created", serializer.instance)

        response_data = self._serialize_booking_for_request(
            serializer.instance, request, serializer=serializer
        )
        headers = self.get_success_headers(response_data)
        return Response(response_data, status=status.HTTP_201_CREATED, headers=headers)

    def perform_create(self, serializer):
        customer = (
            self.request.user
            if self.request.user.is_authenticated
            and self.request.user.role == User.Role.CUSTOMER
            else None
        )
        serializer.save(customer=customer)


class BookingDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Booking.objects.select_related("service").all()
    permission_classes = [IsAuthenticated, IsMechanic]
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_serializer_class(self):
        if self.request.method == "PATCH":
            return BookingUpdateSerializer
        return MechanicBookingSerializer

    @extend_schema(request=BookingUpdateSerializer, responses={200: MechanicBookingSerializer})
    def patch(self, request, *args, **kwargs):
        with transaction.atomic():
            instance = get_object_or_404(
                Booking.objects.select_for_update().select_related("service"),
                pk=kwargs["pk"],
            )
            self.check_object_permissions(request, instance)
            previous_status = instance.status
            serializer = BookingUpdateSerializer(instance, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            updated = serializer.save()

        if updated.status != previous_status:
            send_n8n_booking_event(
                "booking.status_changed",
                updated,
                previous_status=previous_status,
            )

        return Response(MechanicBookingSerializer(updated).data, status=status.HTTP_200_OK)


class BookingStatsView(generics.GenericAPIView):
    permission_classes = [IsAuthenticated, IsMechanic]
    serializer_class = BookingStatsSerializer

    @extend_schema(responses={200: BookingStatsSerializer})
    def get(self, request):
        stats = Booking.objects.aggregate(
            total_bookings=Count("id"),
            pending_bookings=Count("id", filter=Q(status=Booking.Status.PENDING)),
            confirmed_bookings=Count("id", filter=Q(status=Booking.Status.CONFIRMED)),
            on_the_way_bookings=Count("id", filter=Q(status=Booking.Status.ON_THE_WAY)),
            in_progress_bookings=Count("id", filter=Q(status=Booking.Status.IN_PROGRESS)),
            completed_jobs=Count("id", filter=Q(status=Booking.Status.COMPLETED)),
            cancelled_bookings=Count("id", filter=Q(status=Booking.Status.CANCELLED)),
        )
        return Response(stats, status=status.HTTP_200_OK)


class CustomerBookingListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsCustomer]
    serializer_class = BookingSerializer
    pagination_class = CustomerBookingPagination

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Booking.objects.none()
        return (
            Booking.objects.select_related("service")
            .filter(customer=self.request.user)
            .order_by("-created_at", "-id")
        )