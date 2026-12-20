from rest_framework import serializers


class CustomerSummarySerializer(serializers.Serializer):
    id = serializers.CharField()
    full_name = serializers.CharField()
    phone_number = serializers.CharField()
    total_bookings = serializers.IntegerField()
    completed_bookings = serializers.IntegerField()
    latest_service_address = serializers.CharField()
    latest_zip_code = serializers.CharField()
    vehicles = serializers.ListField(child=serializers.CharField())
    last_booking_date = serializers.DateField()
    booking_ids = serializers.ListField(child=serializers.IntegerField())
