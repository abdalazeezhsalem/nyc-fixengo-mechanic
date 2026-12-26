from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.permissions import AllowAny, IsAuthenticated

from accounts.permissions import IsMechanic
from settings_app.views.settings_views import (
    BusinessSettingsView,
    RepairPhotoDetailView,
    RepairPhotoListCreateView,
    RepairPhotoManageListView,
    TestimonialDetailView,
    TestimonialListView,
    TestimonialManageListView,
)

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
        "api/testimonials/manage/",
        TestimonialManageListView.as_view(),
        name="testimonial-manage-list",
    ),
    path(
        "api/testimonials/<int:pk>/",
        TestimonialDetailView.as_view(),
        name="testimonial-detail",
    ),
    path("api/gallery/", RepairPhotoListCreateView.as_view(), name="gallery-list"),
    path(
        "api/gallery/manage/",
        RepairPhotoManageListView.as_view(),
        name="gallery-manage-list",
    ),
    path(
        "api/gallery/<int:pk>/",
        RepairPhotoDetailView.as_view(),
        name="gallery-detail",
    ),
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