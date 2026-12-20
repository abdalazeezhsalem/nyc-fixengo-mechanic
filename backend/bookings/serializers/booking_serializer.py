import re

from django.utils import timezone
from rest_framework import serializers

from services.models import Service

from ..models import Booking


def normalize_phone_digits(value: str) -> str:
    return re.sub(r"\D", "", value or "")


class BookingSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="customer_name", max_length=150)
    phone_number = serializers.CharField(source="phone", max_length=20)
    requested_service = serializers.PrimaryKeyRelatedField(
        source="service",
        queryset=Service.objects.all(),
    )
    requested_service_name = serializers.CharField(source="service.name", read_only=True)
    problem_description = serializers.CharField(allow_blank=False)
    preferred_time = serializers.TimeField(
        format="%H:%M",
        input_formats=["%H:%M", "%H:%M:%S"],
    )

    class Meta:
        model = Booking
        fields = [
            "id",
            "reference_code",
            "full_name",
            "phone_number",
            "vehicle_make",
            "vehicle_model",
            "vehicle_year",
            "requested_service",
            "requested_service_name",
            "problem_description",
            "service_address",
            "zip_code",
            "preferred_date",
            "preferred_time",
            "status",
            "admin_notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "reference_code",
            "requested_service_name",
            "status",
            "admin_notes",
            "created_at",
            "updated_at",
        ]

    def validate_full_name(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("Full name must be at least 2 characters long.")
        return cleaned

    def validate_phone_number(self, value: str) -> str:
        cleaned = value.strip()
        digits = normalize_phone_digits(cleaned)
        if len(digits) < 10 or len(digits) > 15:
            raise serializers.ValidationError("Enter a valid phone number (10–15 digits).")
        return cleaned

    def validate_vehicle_year(self, value: int) -> int:
        max_year = timezone.localdate().year + 1
        if value < 1960 or value > max_year:
            raise serializers.ValidationError(
                f"Enter a valid model year between 1960 and {max_year}."
            )
        return value

    def validate_requested_service(self, service: Service) -> Service:
        if not service.is_active:
            raise serializers.ValidationError("The selected service is not currently active.")
        return service

    def validate_problem_description(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 10:
            raise serializers.ValidationError(
                "Problem description must be at least 10 characters long."
            )
        return cleaned

    def validate_service_address(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 5:
            raise serializers.ValidationError("Service address must be at least 5 characters long.")
        return cleaned

    def validate_zip_code(self, value: str) -> str:
        cleaned = value.strip()
        if not re.fullmatch(r"\d{5}", cleaned):
            raise serializers.ValidationError("Enter a valid 5-digit ZIP code.")
        return cleaned

    def validate_preferred_date(self, value):
        if value < timezone.localdate():
            raise serializers.ValidationError("Preferred date cannot be in the past.")
        return value


class BookingStatsSerializer(serializers.Serializer):
    total_bookings = serializers.IntegerField()
    pending_bookings = serializers.IntegerField()
    confirmed_bookings = serializers.IntegerField()
    on_the_way_bookings = serializers.IntegerField()
    in_progress_bookings = serializers.IntegerField()
    completed_jobs = serializers.IntegerField()
    cancelled_bookings = serializers.IntegerField()