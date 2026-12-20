from django.urls import path

from .views.booking_views import (
    BookingDetailView,
    BookingListCreateView,
    BookingStatsView,
    CustomerBookingListView,
)

urlpatterns = [
    path("", BookingListCreateView.as_view(), name="booking-list-create"),
    path("stats/", BookingStatsView.as_view(), name="booking-stats"),
    path("my-bookings/", CustomerBookingListView.as_view(), name="customer-bookings"),
    path("<int:pk>/", BookingDetailView.as_view(), name="booking-detail"),
]