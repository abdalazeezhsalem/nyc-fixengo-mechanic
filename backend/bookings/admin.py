from django.contrib import admin

from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = (
        "reference_code",
        "customer_name",
        "phone",
        "service",
        "vehicle_make",
        "preferred_date",
        "status",
        "created_at",
    )
    list_filter = ("status", "preferred_date", "service")
    search_fields = ("reference_code", "customer_name", "phone", "vehicle_make")
    readonly_fields = ("reference_code", "created_at", "updated_at")
    fields = (
        "reference_code",
        "customer",
        "customer_name",
        "phone",
        "vehicle_make",
        "vehicle_model",
        "vehicle_year",
        "service",
        "problem_description",
        "service_address",
        "zip_code",
        "preferred_date",
        "preferred_time",
        "status",
        "admin_notes",
        "created_at",
        "updated_at",
    )