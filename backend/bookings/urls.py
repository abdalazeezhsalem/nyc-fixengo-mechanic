from django.urls import path
from .views.booking_views import (
    BookingCreateView,
    BookingListView
)

from .views.booking_views import (
    BookingCreateView,
    BookingListView,
    CustomerBookingListView ,
BookingStatusUpdateView,
)

urlpatterns = [
    path("", BookingCreateView.as_view(), name="booking-create"),
    path("list/", BookingListView.as_view(), name="booking-list"),
    path("my-bookings/",CustomerBookingListView.as_view(),name="customer-bookings"),
    path("<int:booking_id>/status/",BookingStatusUpdateView.as_view(),name="booking-status-update"),
]