from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAuthenticated

from accounts.permissions import IsMechanic

from ..models import BusinessSettings, Testimonial
from ..serializers.settings_serializers import (
    BusinessSettingsSerializer,
    TestimonialSerializer,
)


class BusinessSettingsView(generics.RetrieveUpdateAPIView):
    serializer_class = BusinessSettingsSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "patch", "head", "options"]

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAuthenticated(), IsMechanic()]

    def get_object(self):
        return BusinessSettings.get_singleton()


class TestimonialListView(generics.ListAPIView):
    serializer_class = TestimonialSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        return Testimonial.objects.filter(is_published=True)
