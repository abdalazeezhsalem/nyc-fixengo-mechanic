from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.permissions import AllowAny, IsAuthenticated

from accounts.permissions import IsMechanic
from settings_app.views.settings_views import BusinessSettingsView, TestimonialListView

from .health import health_check


class EnvironmentAwareSchemaPermissionsMixin:
    def get_permissions(self):
        if settings.DEBUG:
            return [AllowAny()]
        return [IsAuthenticated(), IsMechanic()]


class ProtectedSpectacularAPIView(
    EnvironmentAwareSchemaPermissionsMixin,
    SpectacularAPIView,
):
    pass


class ProtectedSpectacularSwaggerView(
    EnvironmentAwareSchemaPermissionsMixin,
    SpectacularSwaggerView,
):
    pass


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/auth/", include("accounts.urls")),
    path("api/services/", include("services.urls")),
    path("api/bookings/", include("bookings.urls")),
    path("api/customers/", include("customers.urls")),
    path("api/settings/", BusinessSettingsView.as_view(), name="business-settings"),
    path("api/testimonials/", TestimonialListView.as_view(), name="testimonial-list"),
    path(
        "api/schema/",
        ProtectedSpectacularAPIView.as_view(),
        name="schema",
    ),
    path(
        "api/docs/",
        ProtectedSpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
]