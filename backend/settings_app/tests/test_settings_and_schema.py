from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from ..models import BusinessSettings, Testimonial

User = get_user_model()


class SettingsAndSchemaApiTests(APITestCase):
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

    def test_settings_singleton_public_get_and_mechanic_patch(self):
        url = reverse("business-settings")
        get_resp = self.client.get(url)
        self.assertEqual(get_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(get_resp.data["business_name"], "NYC Mobile Mechanic")

        self.assertEqual(
            self.client.patch(url, {"email": "new@example.com"}, format="json").status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        self.client.force_authenticate(user=self.customer)
        self.assertEqual(
            self.client.patch(url, {"email": "new@example.com"}, format="json").status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.client.force_authenticate(user=self.mechanic)
        patch_resp = self.client.patch(
            url,
            {"email": "dispatch@example.com"},
            format="json",
        )
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_resp.data["email"], "dispatch@example.com")
        self.assertEqual(BusinessSettings.objects.count(), 1)

    def test_testimonials_public_only_published_rows(self):
        Testimonial.objects.create(
            author_name="Draft Reviewer",
            borough="Queens",
            vehicle_label="2018 Honda CR-V",
            comment="Unpublished draft row.",
            is_published=False,
        )
        Testimonial.objects.create(
            author_name="Published Reviewer",
            borough="Brooklyn",
            vehicle_label="2020 Toyota Camry",
            comment="Verified published review.",
            is_published=True,
        )

        resp = self.client.get(reverse("testimonial-list"))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp.data), 1)
        self.assertEqual(resp.data[0]["author_name"], "Published Reviewer")

    def test_openapi_schema_endpoint_returns_200(self):
        self.client.force_authenticate(user=self.mechanic)
        resp = self.client.get(reverse("schema"))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
