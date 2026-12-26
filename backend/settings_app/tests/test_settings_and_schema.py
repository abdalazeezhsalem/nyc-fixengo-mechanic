from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from ..models import BusinessSettings, RepairPhoto, Testimonial
from ..storage import StorageConfigurationError

User = get_user_model()

MINIMAL_PNG = (
    b"\x89PNG\r\n\x1a\n"
    b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
    b"\x00\x00\x00\x0cIDATx\x9cc\xf8\xcf\xc0\x00\x00\x03\x01\x01\x00\x18\xdd\x8d\xb0"
    b"\x00\x00\x00\x00IEND\xaeB`\x82"
)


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
            first_name="Omar",
            last_name="Salem",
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

    def test_authenticated_customer_can_post_review_and_mechanic_can_moderate(self):
        url = reverse("testimonial-list")
        payload = {
            "borough": "Brooklyn",
            "vehicle_label": "2020 Toyota Camry",
            "rating": 5,
            "comment": "Fast brake service right outside my apartment building!",
        }

        # Anonymous cannot submit a review.
        self.assertEqual(
            self.client.post(url, payload, format="json").status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

        # Authenticated customer submits and review is published immediately.
        self.client.force_authenticate(user=self.customer)
        create_resp = self.client.post(url, payload, format="json")
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(create_resp.data["author_name"], "Omar Salem")
        self.assertEqual(create_resp.data["rating"], 5)
        self.assertTrue(create_resp.data["is_published"])
        review_id = create_resp.data["id"]

        # Public GET immediately displays it.
        public_resp = self.client.get(url)
        self.assertEqual(len(public_resp.data), 1)

        # Invalid rating / short comment rejected.
        self.assertEqual(
            self.client.post(url, {**payload, "rating": 6}, format="json").status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertEqual(
            self.client.post(url, {**payload, "comment": "Too short"}, format="json").status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        # Customer cannot moderate or list hidden reviews.
        manage_url = reverse("testimonial-manage-list")
        detail_url = reverse("testimonial-detail", args=[review_id])
        self.assertEqual(self.client.get(manage_url).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(
            self.client.patch(detail_url, {"is_published": False}, format="json").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(self.client.delete(detail_url).status_code, status.HTTP_403_FORBIDDEN)

        # Mechanic can hide review, see it in manage list, then delete it.
        self.client.force_authenticate(user=self.mechanic)
        patch_resp = self.client.patch(detail_url, {"is_published": False}, format="json")
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertFalse(patch_resp.data["is_published"])
        self.assertEqual(len(self.client.get(url).data), 0)
        self.assertEqual(len(self.client.get(manage_url).data), 1)

        self.assertEqual(self.client.delete(detail_url).status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(Testimonial.objects.count(), 0)

    def test_gallery_permissions_upload_validation_and_cleanup(self):
        list_url = reverse("gallery-list")
        manage_url = reverse("gallery-manage-list")

        # Public GET works.
        self.assertEqual(self.client.get(list_url).status_code, status.HTTP_200_OK)

        # Anonymous and customer cannot upload or manage photos.
        fake_png = SimpleUploadedFile("car.png", MINIMAL_PNG, content_type="image/png")
        self.assertEqual(
            self.client.post(list_url, {"title": "Brake job", "image": fake_png}, format="multipart").status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        self.client.force_authenticate(user=self.customer)
        self.assertEqual(
            self.client.post(
                list_url,
                {"title": "Brake job", "image_url": "https://cdn.example.com/a.jpg"},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(self.client.get(manage_url).status_code, status.HTTP_403_FORBIDDEN)

        # Mechanic upload with non-image content rejected with 400.
        self.client.force_authenticate(user=self.mechanic)
        bad_file = SimpleUploadedFile("evil.svg", b"<svg></svg>", content_type="image/svg+xml")
        self.assertEqual(
            self.client.post(list_url, {"title": "Bad", "image": bad_file}, format="multipart").status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        # Unconfigured Supabase Storage returns 503 cleanly.
        unconf_png = SimpleUploadedFile("car.png", MINIMAL_PNG, content_type="image/png")
        with patch(
            "settings_app.views.settings_views.upload_repair_photo",
            side_effect=StorageConfigurationError("Storage not configured."),
        ):
            self.assertEqual(
                self.client.post(
                    list_url, {"title": "Brake job", "image": unconf_png}, format="multipart"
                ).status_code,
                status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        # Valid upload stores metadata and exposes photo publicly.
        good_png = SimpleUploadedFile("car.png", MINIMAL_PNG, content_type="image/png")
        with patch(
            "settings_app.views.settings_views.upload_repair_photo",
            return_value=("https://proj.supabase.co/storage/v1/object/public/repair-photos/repairs/abc.png", "repairs/abc.png"),
        ):
            create_resp = self.client.post(
                list_url,
                {
                    "title": "Front Brakes & Rotors",
                    "vehicle_label": "2020 BMW X5",
                    "borough": "Brooklyn",
                    "service_name": "Brakes & Rotors",
                    "caption": "Replaced pads and rotors curbside.",
                    "image": good_png,
                },
                format="multipart",
            )
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        photo_id = create_resp.data["id"]

        self.assertEqual(len(self.client.get(list_url).data), 1)
        detail_url = reverse("gallery-detail", args=[photo_id])

        # Hide photo from public gallery.
        patch_resp = self.client.patch(detail_url, {"is_published": False}, format="json")
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(self.client.get(list_url).data), 0)
        self.assertEqual(len(self.client.get(manage_url).data), 1)

        # Delete removes row and calls storage cleanup.
        with patch("settings_app.views.settings_views.delete_repair_photo") as mock_delete:
            del_resp = self.client.delete(detail_url)
            self.assertEqual(del_resp.status_code, status.HTTP_204_NO_CONTENT)
            mock_delete.assert_called_once_with("repairs/abc.png")
        self.assertEqual(RepairPhoto.objects.count(), 0)

    def test_openapi_schema_endpoint_returns_200(self):
        self.client.force_authenticate(user=self.mechanic)
        resp = self.client.get(reverse("schema"))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
