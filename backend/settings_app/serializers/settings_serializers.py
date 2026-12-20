from rest_framework import serializers

from ..models import BusinessSettings, Testimonial


class BusinessSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = BusinessSettings
        fields = [
            "business_name",
            "slogan",
            "phone_display",
            "phone_href",
            "whatsapp_number",
            "email",
            "hours_display",
            "base_location",
            "dispatch_note",
            "mechanic_name_placeholder",
            "mechanic_bio_placeholder",
        ]


class TestimonialSerializer(serializers.ModelSerializer):
    class Meta:
        model = Testimonial
        fields = [
            "id",
            "author_name",
            "borough",
            "vehicle_label",
            "comment",
            "created_at",
        ]
        read_only_fields = fields
