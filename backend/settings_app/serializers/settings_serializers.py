from rest_framework import serializers

from ..models import BusinessSettings, RepairPhoto, Testimonial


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
            "rating",
            "comment",
            "is_published",
            "created_at",
        ]
        read_only_fields = fields


class TestimonialCreateSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(max_length=120, required=False, allow_blank=True)
    borough = serializers.CharField(max_length=80)
    vehicle_label = serializers.CharField(max_length=120, required=False, allow_blank=True, default="")
    rating = serializers.IntegerField(min_value=1, max_value=5, default=5)
    comment = serializers.CharField(min_length=10, max_length=1000)

    class Meta:
        model = Testimonial
        fields = [
            "author_name",
            "borough",
            "vehicle_label",
            "rating",
            "comment",
        ]

    def validate_borough(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Borough is required.")
        return cleaned

    def validate_comment(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 10:
            raise serializers.ValidationError("Please write at least 10 characters.")
        return cleaned

    def validate_author_name(self, value: str) -> str:
        return value.strip()

    def validate_vehicle_label(self, value: str) -> str:
        return value.strip()


class TestimonialModerationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Testimonial
        fields = ["is_published"]


class RepairPhotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = RepairPhoto
        fields = [
            "id",
            "title",
            "vehicle_label",
            "borough",
            "service_name",
            "caption",
            "image_url",
            "is_published",
            "created_at",
        ]
        read_only_fields = fields


class RepairPhotoCreateSerializer(serializers.Serializer):
    image = serializers.FileField(write_only=True, required=False)
    image_url = serializers.URLField(max_length=500, required=False, allow_blank=True)
    title = serializers.CharField(max_length=120)
    vehicle_label = serializers.CharField(max_length=120, required=False, allow_blank=True, default="")
    borough = serializers.CharField(max_length=80, required=False, allow_blank=True, default="")
    service_name = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    caption = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")
    is_published = serializers.BooleanField(default=True)

    def validate_title(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Title is required.")
        return cleaned

    def validate_image_url(self, value: str) -> str:
        cleaned = value.strip()
        if cleaned and not cleaned.startswith("https://"):
            raise serializers.ValidationError("Image URL must use HTTPS.")
        return cleaned

    def validate(self, attrs):
        has_file = attrs.get("image") is not None
        has_url = bool(attrs.get("image_url"))
        if not has_file and not has_url:
            raise serializers.ValidationError(
                {"image": "Please upload a photo file or provide an HTTPS image URL."}
            )
        return attrs


class RepairPhotoUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = RepairPhoto
        fields = [
            "title",
            "vehicle_label",
            "borough",
            "service_name",
            "caption",
            "is_published",
        ]
