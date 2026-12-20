from django.contrib import admin

from .models import Service


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "category",
        "estimated_duration",
        "price_note",
        "is_active",
        "display_order",
        "created_at",
    )
    list_filter = ("is_active", "category")
    search_fields = ("name", "category", "short_description")
    ordering = ("display_order", "name")