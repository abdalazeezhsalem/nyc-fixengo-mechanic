from rest_framework import serializers

from ..models import Service


class ServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Service
        fields = [
            "id",
            "name",
            "category",
            "short_description",
            "estimated_duration",
            "price_note",
            "is_active",
            "display_order",
        ]
        read_only_fields = ["id"]