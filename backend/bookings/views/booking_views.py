from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from accounts.permissions import IsMechanic

from ..models import Booking

from ..serializers.booking_serializer import BookingSerializer

from rest_framework.permissions import IsAuthenticated, AllowAny

from accounts.permissions.customer_permission import IsCustomer

from django.shortcuts import get_object_or_404

from ..serializers.booking_status_serializer import (
    BookingStatusSerializer
)

from rest_framework import generics, filters
from django_filters.rest_framework import DjangoFilterBackend



class BookingCreateView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = BookingSerializer(data=request.data)

        if serializer.is_valid():

            customer = (
                request.user
                if request.user.is_authenticated
                else None
            )

            booking = serializer.save(customer=customer)

            return Response(
                BookingSerializer(booking).data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )



class BookingListView(generics.ListAPIView):

    queryset = Booking.objects.all()

    serializer_class = BookingSerializer

    permission_classes = [IsAuthenticated, IsMechanic]

    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]

    filterset_fields = [
        "status",
        "preferred_date",
        "zip_code",
        "vehicle_make",
    ]

    search_fields = [
        "customer_name",
        "phone",
        "vehicle_make",
        "vehicle_model",
        "zip_code",
    ]

    ordering_fields = [
        "created_at",
        "preferred_date",
        "preferred_time",
    ]

    ordering = ["-created_at"]


class CustomerBookingListView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    def get(self, request):

        bookings = Booking.objects.filter(
            customer=request.user
        )

        serializer = BookingSerializer(
            bookings,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


class BookingStatusUpdateView(APIView):

    permission_classes = [IsAuthenticated, IsMechanic]

    def patch(self, request, booking_id):

        booking = get_object_or_404(
            Booking,
            id=booking_id
        )

        serializer = BookingStatusSerializer(
            data=request.data
        )

        if serializer.is_valid():

            booking.status = serializer.validated_data["status"]
            booking.save()

            response_serializer = BookingSerializer(booking)

            return Response(
                response_serializer.data,
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )