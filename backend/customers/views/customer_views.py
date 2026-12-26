import re

from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.permissions import IsMechanic
from bookings.models import Booking

from ..serializers.customer_serializer import CustomerSummarySerializer


def _normalize_phone_digits(value: str) -> str:
    return re.sub(r"\D", "", value or "")


class CustomerListView(generics.GenericAPIView):
    permission_classes = [IsAuthenticated, IsMechanic]
    serializer_class = CustomerSummarySerializer
    # Empty queryset for drf-spectacular model introspection; get() queries Booking directly.
    queryset = Booking.objects.none()

    @extend_schema(responses={200: CustomerSummarySerializer(many=True)})
    def get(self, request):
        bookings = Booking.objects.only(
            "id",
            "customer_name",
            "phone",
            "vehicle_make",
            "vehicle_model",
            "vehicle_year",
            "service_address",
            "zip_code",
            "preferred_date",
            "status",
        ).order_by("-preferred_date", "-id")

        grouped: dict[str, dict] = {}

        for booking in bookings:
            normalized_phone = _normalize_phone_digits(booking.phone) or booking.customer_name.strip().lower()
            vehicle_label = f"{booking.vehicle_year} {booking.vehicle_make} {booking.vehicle_model}".strip()
            existing = grouped.get(normalized_phone)

            if existing is None:
                grouped[normalized_phone] = {
                    "id": f"cust-{normalized_phone}",
                    "full_name": booking.customer_name,
                    "phone_number": booking.phone,
                    "total_bookings": 1,
                    "completed_bookings": 1 if booking.status == Booking.Status.COMPLETED else 0,
                    "latest_service_address": booking.service_address,
                    "latest_zip_code": booking.zip_code,
                    "vehicles": [vehicle_label],
                    "last_booking_date": booking.preferred_date,
                    "booking_ids": [booking.id],
                }
            else:
                existing["total_bookings"] += 1
                if booking.status == Booking.Status.COMPLETED:
                    existing["completed_bookings"] += 1
                if vehicle_label not in existing["vehicles"]:
                    existing["vehicles"].append(vehicle_label)
                if booking.preferred_date > existing["last_booking_date"]:
                    existing["last_booking_date"] = booking.preferred_date
                    existing["latest_service_address"] = booking.service_address
                    existing["latest_zip_code"] = booking.zip_code
                existing["booking_ids"].append(booking.id)

        ordered = sorted(
            grouped.values(),
            key=lambda item: item["last_booking_date"],
            reverse=True,
        )
        serializer = self.get_serializer(ordered, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
