from rest_framework import serializers

from ..models import Booking
from .booking_serializer import get_nyc_today

ALLOWED_UPDATE_FIELDS = {"status", "admin_notes", "preferred_date", "preferred_time"}


class BookingUpdateSerializer(serializers.ModelSerializer):
    preferred_time = serializers.TimeField(
        format="%H:%M",
        input_formats=["%H:%M", "%H:%M:%S"],
        required=False,
    )
    status = serializers.ChoiceField(choices=Booking.Status.choices, required=False)
    admin_notes = serializers.CharField(allow_blank=True, required=False)
    preferred_date = serializers.DateField(required=False)

    class Meta:
        model = Booking
        fields = ["status", "admin_notes", "preferred_date", "preferred_time"]

    def to_internal_value(self, data):
        if hasattr(data, "keys"):
            unknown_fields = sorted(set(data.keys()) - ALLOWED_UPDATE_FIELDS)
            if unknown_fields:
                raise serializers.ValidationError(
                    {
                        field: ["This field cannot be updated."]
                        for field in unknown_fields
                    }
                )
        return super().to_internal_value(data)

    def validate_status(self, new_status: str) -> str:
        instance = self.instance
        if instance is not None and new_status != instance.status:
            if not instance.can_transition_to(new_status):
                raise serializers.ValidationError(
                    f"Cannot change from {instance.status} to {new_status}."
                )
        return new_status

    def validate_preferred_date(self, value):
        instance = self.instance
        if instance is not None and value == instance.preferred_date:
            return value
        if value < get_nyc_today():
            raise serializers.ValidationError("Preferred date cannot be in the past.")
        return value

    def update(self, instance, validated_data):
        update_fields = []
        for field, value in validated_data.items():
            setattr(instance, field, value)
            update_fields.append(field)

        if update_fields:
            update_fields.append("updated_at")
            instance.save(update_fields=update_fields)
        return instance