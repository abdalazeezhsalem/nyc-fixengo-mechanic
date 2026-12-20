from rest_framework import serializers
from ..models import Booking


class BookingStatusSerializer(serializers.Serializer):

    status = serializers.ChoiceField(
        choices=Booking.Status.choices
    )