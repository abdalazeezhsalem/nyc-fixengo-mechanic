from django.contrib.auth import get_user_model
from django.db.models import Count, Q
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema
from rest_framework import filters, generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from accounts.permissions import IsMechanic
from accounts.permissions.customer_permission import IsCustomer

from ..models import Booking
from ..serializers.booking_serializer import BookingSerializer, BookingStatsSerializer
from ..serializers.booking_status_serializer import BookingUpdateSerializer

User = get_user_model()


class BookingListCreateView(generics.ListCreateAPIView):
    queryset = Booking.objects.select_related("service").all()
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]
    throttle_scope = "booking_create"
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ["status", "preferred_date"]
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

    def get_throttles(self):
        throttles = super().get_throttles()
        if self.request.method != "POST":
            return [t for t in throttles if not isinstance(t, ScopedRateThrottle)]
        return throttles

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
        return BookingSerializer

    @extend_schema(request=BookingUpdateSerializer, responses={200: BookingSerializer})
    def patch(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = BookingUpdateSerializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(BookingSerializer(updated).data, status=status.HTTP_200_OK)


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

    def get_queryset(self):
        return Booking.objects.select_related("service").filter(customer=self.request.user)