from django.contrib import admin
from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = (
        "customer_name",
        "phone",
        "service",
        "vehicle_make",
        "preferred_date",
        "status",
        "created_at",
    )

    list_filter = ("status", "preferred_date", "service")
    search_fields = ("customer_name", "phone", "vehicle_make")
    readonly_fields = ("created_at", "updated_at")