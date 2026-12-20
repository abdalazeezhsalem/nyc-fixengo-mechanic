from django.contrib import admin

from .models import BusinessSettings, Testimonial


@admin.register(BusinessSettings)
class BusinessSettingsAdmin(admin.ModelAdmin):
    list_display = ("business_name", "phone_display", "email", "base_location")

    def has_add_permission(self, request):
        if BusinessSettings.objects.exists():
            return False
        return super().has_add_permission(request)

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Testimonial)
class TestimonialAdmin(admin.ModelAdmin):
    list_display = ("author_name", "borough", "vehicle_label", "is_published", "created_at")
    list_filter = ("is_published", "borough")
    search_fields = ("author_name", "borough", "vehicle_label", "comment")
