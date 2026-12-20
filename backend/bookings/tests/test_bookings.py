from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from services.models import Service

from ..models import Booking

User = get_user_model()


class BookingsApiTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.mechanic = User.objects.create_user(
            username="mech",
            email="mech@example.com",
            password="StrongPassword123!",
            role=User.Role.MECHANIC,
        )
        self.customer_a = User.objects.create_user(
            username="custa",
            email="custa@example.com",
            password="StrongPassword123!",
            role=User.Role.CUSTOMER,
        )
        self.customer_b = User.objects.create_user(
            username="custb",
            email="custb@example.com",
            password="StrongPassword123!",
            role=User.Role.CUSTOMER,
        )
        self.service = Service.objects.create(
            name="Battery Replacement",
            category="Electrical",
            short_description="Testing and replacement.",
            is_active=True,
        )
        self.inactive_service = Service.objects.create(
            name="Old Service",
            category="Other",
            short_description="No longer offered.",
            is_active=False,
        )
        self.tomorrow = (timezone.localdate() + timedelta(days=1)).isoformat()

    def _valid_payload(self, **overrides):
        data = {
            "full_name": "Jordan Ellis",
            "phone_number": "(212) 555-0144",
            "vehicle_make": "Honda",
            "vehicle_model": "Civic",
            "vehicle_year": 2020,
            "requested_service": self.service.id,
            "problem_description": "Car struggles to start in the morning.",
            "service_address": "412 Atlantic Ave, Brooklyn",
            "zip_code": "11217",
            "preferred_date": self.tomorrow,
            "preferred_time": "10:00",
        }
        data.update(overrides)
        return data

    def test_guest_create_booking_returns_201_with_reference_code(self):
        resp = self.client.post(
            reverse("booking-list-create"),
            self._valid_payload(),
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertTrue(resp.data["reference_code"].startswith("NYC-"))
        self.assertEqual(resp.data["status"], Booking.Status.PENDING)
        self.assertEqual(resp.data["requested_service_name"], self.service.name)
        self.assertEqual(resp.data["preferred_time"], "10:00")
        booking = Booking.objects.get(pk=resp.data["id"])
        self.assertIsNone(booking.customer)

    def test_mechanic_booking_create_does_not_attach_customer(self):
        self.client.force_authenticate(user=self.mechanic)
        resp = self.client.post(
            reverse("booking-list-create"),
            self._valid_payload(),
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        booking = Booking.objects.get(pk=resp.data["id"])
        self.assertIsNone(booking.customer)

    def test_validation_errors_return_400(self):
        url = reverse("booking-list-create")
        yesterday = (timezone.localdate() - timedelta(days=1)).isoformat()

        cases = [
            {"preferred_date": yesterday},
            {"vehicle_year": 1},
            {"phone_number": "12345"},
            {"zip_code": "1121"},
            {"requested_service": self.inactive_service.id},
            {"preferred_time": "25:99"},
            {"full_name": "A"},
            {"problem_description": "short"},
            {"service_address": "123"},
        ]
        for override in cases:
            cache.clear()
            with self.subTest(override=override):
                resp = self.client.post(url, self._valid_payload(**override), format="json")
                self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_permissions_and_customer_isolation(self):
        list_url = reverse("booking-list-create")
        my_url = reverse("customer-bookings")
        stats_url = reverse("booking-stats")

        # Customer A creates booking
        self.client.force_authenticate(user=self.customer_a)
        create_a = self.client.post(list_url, self._valid_payload(), format="json")
        self.assertEqual(create_a.status_code, status.HTTP_201_CREATED)
        booking_a_id = create_a.data["id"]

        # Customer A cannot access mechanic endpoints
        self.assertEqual(self.client.get(list_url).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get(stats_url).status_code, status.HTTP_403_FORBIDDEN)
        detail_url = reverse("booking-detail", kwargs={"pk": booking_a_id})
        self.assertEqual(self.client.get(detail_url).status_code, status.HTTP_403_FORBIDDEN)

        # Customer B only sees their own bookings
        self.client.force_authenticate(user=self.customer_b)
        b_my_resp = self.client.get(my_url)
        self.assertEqual(b_my_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(b_my_resp.data, [])

        # Mechanic cannot access customer-only my-bookings
        self.client.force_authenticate(user=self.mechanic)
        self.assertEqual(self.client.get(my_url).status_code, status.HTTP_403_FORBIDDEN)

        # Anonymous cannot list bookings, stats, or my-bookings
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get(list_url).status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.get(stats_url).status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.get(my_url).status_code, status.HTTP_401_UNAUTHORIZED)

    def test_allowed_and_forbidden_status_transitions(self):
        booking = Booking.objects.create(
            customer_name="Taylor Brooks",
            phone="7185550101",
            vehicle_make="Toyota",
            vehicle_model="RAV4",
            vehicle_year=2021,
            service=self.service,
            problem_description="Battery needs testing before trip.",
            service_address="120 Court St, Brooklyn",
            zip_code="11201",
            preferred_date=timezone.localdate() + timedelta(days=1),
            preferred_time="09:00",
        )
        detail_url = reverse("booking-detail", kwargs={"pk": booking.id})
        self.client.force_authenticate(user=self.mechanic)

        # Forbidden jump PENDING -> COMPLETED
        bad = self.client.patch(detail_url, {"status": Booking.Status.COMPLETED}, format="json")
        self.assertEqual(bad.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("status", bad.data)

        # Walk full allowed chain
        for next_status in [
            Booking.Status.CONFIRMED,
            Booking.Status.ON_THE_WAY,
            Booking.Status.IN_PROGRESS,
            Booking.Status.COMPLETED,
        ]:
            resp = self.client.patch(detail_url, {"status": next_status}, format="json")
            self.assertEqual(resp.status_code, status.HTTP_200_OK)
            self.assertEqual(resp.data["status"], next_status)

        # Forbidden terminal reversal COMPLETED -> PENDING
        rev = self.client.patch(detail_url, {"status": Booking.Status.PENDING}, format="json")
        self.assertEqual(rev.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(rev.data["status"], ["Cannot change from COMPLETED to PENDING."])

    def test_patch_rejects_unknown_fields(self):
        booking = Booking.objects.create(
            customer_name="Taylor Brooks",
            phone="7185550101",
            vehicle_make="Toyota",
            vehicle_model="Camry",
            vehicle_year=2019,
            service=self.service,
            problem_description="Check battery terminals please.",
            service_address="120 Court St, Brooklyn",
            zip_code="11201",
            preferred_date=timezone.localdate() + timedelta(days=1),
            preferred_time="09:00",
        )
        self.client.force_authenticate(user=self.mechanic)
        resp = self.client.patch(
            reverse("booking-detail", kwargs={"pk": booking.id}),
            {"full_name": "Should Fail"},
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("full_name", resp.data)

    def test_stats_counts_match_database(self):
        tomorrow = timezone.localdate() + timedelta(days=1)
        for idx, st in enumerate(
            [
                Booking.Status.PENDING,
                Booking.Status.PENDING,
                Booking.Status.CONFIRMED,
                Booking.Status.COMPLETED,
                Booking.Status.CANCELLED,
            ]
        ):
            Booking.objects.create(
                customer_name=f"User {idx}",
                phone=f"212555010{idx}",
                vehicle_make="Ford",
                vehicle_model="Focus",
                vehicle_year=2018,
                service=self.service,
                problem_description="Electrical checkup request.",
                service_address="100 Broadway, NY",
                zip_code="10005",
                preferred_date=tomorrow,
                preferred_time="10:00",
                status=st,
            )

        self.client.force_authenticate(user=self.mechanic)
        resp = self.client.get(reverse("booking-stats"))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(
            resp.data,
            {
                "total_bookings": 5,
                "pending_bookings": 2,
                "confirmed_bookings": 1,
                "on_the_way_bookings": 0,
                "in_progress_bookings": 0,
                "completed_jobs": 1,
                "cancelled_bookings": 1,
            },
        )
