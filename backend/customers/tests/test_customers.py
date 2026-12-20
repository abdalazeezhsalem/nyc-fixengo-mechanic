from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from bookings.models import Booking
from services.models import Service

User = get_user_model()


class CustomersApiTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.mechanic = User.objects.create_user(
            username="mech",
            email="mech@example.com",
            password="StrongPassword123!",
            role=User.Role.MECHANIC,
        )
        self.customer = User.objects.create_user(
            username="cust",
            email="cust@example.com",
            password="StrongPassword123!",
            role=User.Role.CUSTOMER,
        )
        self.service = Service.objects.create(
            name="Oil Change",
            category="Maintenance",
            short_description="Oil and filter swap.",
            is_active=True,
        )

    def test_permissions_and_grouping_by_normalized_phone(self):
        url = reverse("customer-list")
        self.assertEqual(self.client.get(url).status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.customer)
        self.assertEqual(self.client.get(url).status_code, status.HTTP_403_FORBIDDEN)

        today = timezone.localdate()
        Booking.objects.create(
            customer_name="Morgan Avery",
            phone="(718) 555-0118",
            vehicle_make="Toyota",
            vehicle_model="Camry",
            vehicle_year=2019,
            service=self.service,
            problem_description="Routine oil service needed.",
            service_address="400 Atlantic Ave, Brooklyn",
            zip_code="11217",
            preferred_date=today + timedelta(days=1),
            preferred_time="10:00",
            status=Booking.Status.PENDING,
        )
        Booking.objects.create(
            customer_name="Morgan Avery",
            phone="718-555-0118",
            vehicle_make="Toyota",
            vehicle_model="RAV4",
            vehicle_year=2021,
            service=self.service,
            problem_description="Second vehicle oil change.",
            service_address="412 Atlantic Ave, Brooklyn",
            zip_code="11217",
            preferred_date=today + timedelta(days=3),
            preferred_time="13:00",
            status=Booking.Status.COMPLETED,
        )

        self.client.force_authenticate(user=self.mechanic)
        resp = self.client.get(url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp.data), 1)
        row = resp.data[0]
        self.assertEqual(row["total_bookings"], 2)
        self.assertEqual(row["completed_bookings"], 1)
        self.assertEqual(row["latest_service_address"], "412 Atlantic Ave, Brooklyn")
        self.assertEqual(len(row["vehicles"]), 2)
        self.assertEqual(len(row["booking_ids"]), 2)
