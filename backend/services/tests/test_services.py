from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from bookings.models import Booking

from ..models import Service

User = get_user_model()


class ServicesApiTests(APITestCase):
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
        self.active_service = Service.objects.create(
            name="Brake Service",
            category="Brakes",
            short_description="Pad and rotor service.",
            estimated_duration="90 min",
            price_note="Quote by vehicle",
            is_active=True,
            display_order=1,
        )
        self.inactive_service = Service.objects.create(
            name="Legacy Tune-Up",
            category="Maintenance",
            short_description="Discontinued package.",
            is_active=False,
            display_order=2,
        )

    def test_public_list_and_is_active_filter(self):
        all_resp = self.client.get(reverse("service-list-create"))
        self.assertEqual(all_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(all_resp.data), 2)

        active_resp = self.client.get(reverse("service-list-create"), {"is_active": "true"})
        self.assertEqual(active_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(active_resp.data), 1)
        self.assertEqual(active_resp.data[0]["name"], "Brake Service")

    def test_create_update_delete_permissions(self):
        list_url = reverse("service-list-create")
        payload = {
            "name": "Oil Change",
            "category": "Maintenance",
            "short_description": "Full synthetic oil change.",
            "estimated_duration": "45 min",
            "price_note": "Quote by oil spec",
            "is_active": True,
            "display_order": 3,
        }
        self.assertEqual(self.client.post(list_url, payload, format="json").status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.customer)
        self.assertEqual(self.client.post(list_url, payload, format="json").status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.mechanic)
        create_resp = self.client.post(list_url, payload, format="json")
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        created_id = create_resp.data["id"]

        detail_url = reverse("service-detail", kwargs={"pk": created_id})
        patch_resp = self.client.patch(detail_url, {"is_active": False}, format="json")
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertFalse(patch_resp.data["is_active"])

        delete_resp = self.client.delete(detail_url)
        self.assertEqual(delete_resp.status_code, status.HTTP_204_NO_CONTENT)

    def test_delete_service_referenced_by_booking_returns_409(self):
        Booking.objects.create(
            customer_name="Alex Driver",
            phone="2125550199",
            vehicle_make="Toyota",
            vehicle_model="Camry",
            vehicle_year=2020,
            service=self.active_service,
            problem_description="Front brakes squeaking heavily.",
            service_address="123 Main St, Brooklyn",
            zip_code="11201",
            preferred_date=date.today() + timedelta(days=1),
            preferred_time="10:00",
        )
        self.client.force_authenticate(user=self.mechanic)
        resp = self.client.delete(reverse("service-detail", kwargs={"pk": self.active_service.id}))
        self.assertEqual(resp.status_code, status.HTTP_409_CONFLICT)
        self.assertIn("detail", resp.data)
