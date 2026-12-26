import re
from zoneinfo import ZoneInfo

from django.utils import timezone
from rest_framework import serializers

from services.models import Service

from ..models import Booking

NYC_TZ = ZoneInfo("America/New_York")
PHONE_ALLOWED_PATTERN = re.compile(r"^\+?[0-9\s().-]+$")


def get_nyc_today():
    return timezone.now().astimezone(NYC_TZ).date()


def normalize_phone_digits(value: str) -> str:
    return re.sub(r"\D", "", value or "")


FORBIDDEN_CREATE_FIELDS = {"admin_notes", "customer", "status", "reference_code", "id"}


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
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "reference_code",
            "requested_service_name",
            "status",
            "created_at",
            "updated_at",
        ]

    def to_internal_value(self, data):
        if hasattr(data, "keys"):
            forbidden_fields = sorted(set(data.keys()) & FORBIDDEN_CREATE_FIELDS)
            if forbidden_fields:
                raise serializers.ValidationError(
                    {
                        field: ["This field cannot be set."]
                        for field in forbidden_fields
                    }
                )
        return super().to_internal_value(data)

    def validate_full_name(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("Full name must be at least 2 characters long.")
        return cleaned

    def validate_phone_number(self, value: str) -> str:
        cleaned = value.strip()
        if not PHONE_ALLOWED_PATTERN.fullmatch(cleaned):
            raise serializers.ValidationError("Enter a valid phone number (10–15 digits).")
        digits = normalize_phone_digits(cleaned)
        if len(digits) < 10 or len(digits) > 15:
            raise serializers.ValidationError("Enter a valid phone number (10–15 digits).")
        return cleaned

    def validate_vehicle_make(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("Vehicle make must be at least 2 characters long.")
        return cleaned

    def validate_vehicle_year(self, value: int) -> int:
        max_year = get_nyc_today().year + 1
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
        if value < get_nyc_today():
            raise serializers.ValidationError("Preferred date cannot be in the past.")
        return value


class MechanicBookingSerializer(BookingSerializer):
    class Meta(BookingSerializer.Meta):
        fields = BookingSerializer.Meta.fields + ["admin_notes"]
        read_only_fields = BookingSerializer.Meta.read_only_fields + ["admin_notes"]


class BookingStatsSerializer(serializers.Serializer):
    total_bookings = serializers.IntegerField()
    pending_bookings = serializers.IntegerField()
    confirmed_bookings = serializers.IntegerField()
    on_the_way_bookings = serializers.IntegerField()
    in_progress_bookings = serializers.IntegerField()
    completed_jobs = serializers.IntegerField()
    cancelled_bookings = serializers.IntegerField()