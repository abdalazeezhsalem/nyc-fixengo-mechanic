from datetime import date
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from services.models import Service

from ..notifications import (
    format_customer_whatsapp_link,
    format_twilio_whatsapp_address,
)

User = get_user_model()


class BookingWhatsAppNotificationTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.service = Service.objects.create(
            name="Brakes & Rotors",
            category="Brakes",
            short_description="Pads and rotors replacement.",
            is_active=True,
        )
        self.payload = {
            "full_name": "Alex Rivera",
            "phone_number": "(646) 555-0142",
            "vehicle_make": "Toyota",
            "vehicle_model": "Camry",
            "vehicle_year": 2020,
            "requested_service": self.service.pk,
            "problem_description": "Front brakes squeaking at low speed.",
            "service_address": "123 Atlantic Ave, Brooklyn",
            "zip_code": "11201",
            "preferred_date": date.today().isoformat(),
            "preferred_time": "10:00",
        }

    def test_phone_and_wa_me_formatting(self):
        self.assertEqual(
            format_customer_whatsapp_link("(646) 555-0142"),
            "https://wa.me/16465550142",
        )
        self.assertEqual(
            format_customer_whatsapp_link("+1-646-555-0142"),
            "https://wa.me/16465550142",
        )
        self.assertIsNone(format_customer_whatsapp_link("123"))

        self.assertEqual(
            format_twilio_whatsapp_address("+1 646-823-0870"),
            "whatsapp:+16468230870",
        )
        self.assertEqual(
            format_twilio_whatsapp_address("whatsapp:+962791234567"),
            "whatsapp:+962791234567",
        )

    @override_settings(
        TWILIO_ACCOUNT_SID="",
        TWILIO_AUTH_TOKEN="",
        TWILIO_WHATSAPP_TO="",
        WHATSAPP_NOTIFY_PHONE="",
        CALLMEBOT_API_KEY="",
    )
    def test_notification_skipped_when_unconfigured(self):
        with (
            patch("bookings.notifications._dispatch_twilio_request") as mock_twilio,
            patch("bookings.notifications._dispatch_callmebot_request") as mock_callmebot,
        ):
            resp = self.client.post(reverse("booking-list-create"), self.payload, format="json")
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        mock_twilio.assert_not_called()
        mock_callmebot.assert_not_called()

    @override_settings(
        TWILIO_ACCOUNT_SID="AC1234567890",
        TWILIO_AUTH_TOKEN="twilio-secret-token",
        TWILIO_WHATSAPP_FROM="whatsapp:+14155238886",
        TWILIO_WHATSAPP_TO="+1 646-823-0870",
        WHATSAPP_NOTIFY_PHONE="16468230870",
        CALLMEBOT_API_KEY="unused-callmebot-key",
    )
    def test_twilio_notification_sent_once_and_skipped_on_idempotent_replay(self):
        url = reverse("booking-list-create")
        headers = {"HTTP_IDEMPOTENCY_KEY": "bk-twilio-test-001"}

        with (
            patch("bookings.notifications._dispatch_twilio_request", return_value=201) as mock_twilio,
            patch("bookings.notifications._dispatch_callmebot_request") as mock_callmebot,
        ):
            resp1 = self.client.post(url, self.payload, format="json", **headers)
            resp2 = self.client.post(url, self.payload, format="json", **headers)

        self.assertEqual(resp1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp2.status_code, status.HTTP_200_OK)
        self.assertEqual(mock_twilio.call_count, 1)
        mock_callmebot.assert_not_called()

        kwargs = mock_twilio.call_args.kwargs
        self.assertEqual(kwargs["account_sid"], "AC1234567890")
        self.assertEqual(kwargs["auth_token"], "twilio-secret-token")
        self.assertEqual(kwargs["from_number"], "whatsapp:+14155238886")
        self.assertEqual(kwargs["to_number"], "whatsapp:+16468230870")
        self.assertIn(resp1.data["reference_code"], kwargs["body"])
        self.assertIn("Alex Rivera", kwargs["body"])
        self.assertIn("Brakes & Rotors", kwargs["body"])
        self.assertIn("https://wa.me/16465550142", kwargs["body"])

    @override_settings(
        TWILIO_ACCOUNT_SID="AC1234567890",
        TWILIO_AUTH_TOKEN="twilio-secret-token",
        TWILIO_WHATSAPP_TO="+16468230870",
    )
    def test_twilio_failure_never_blocks_booking_creation(self):
        with patch(
            "bookings.notifications._dispatch_twilio_request",
            side_effect=TimeoutError("Twilio timed out"),
        ):
            resp = self.client.post(reverse("booking-list-create"), self.payload, format="json")

        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertIn("reference_code", resp.data)

    @override_settings(
        TWILIO_ACCOUNT_SID="",
        TWILIO_AUTH_TOKEN="",
        TWILIO_WHATSAPP_TO="",
        WHATSAPP_NOTIFY_PHONE="+1 646-823-0870",
        CALLMEBOT_API_KEY="secret-key-99",
    )
    def test_callmebot_fallback_works_when_twilio_not_configured(self):
        with patch("bookings.notifications._dispatch_callmebot_request", return_value=200) as mock_send:
            resp = self.client.post(reverse("booking-list-create"), self.payload, format="json")

        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(mock_send.call_count, 1)
        params = parse_qs(urlsplit(mock_send.call_args[0][0]).query)
        self.assertEqual(params["phone"], ["16468230870"])
        self.assertEqual(params["apikey"], ["secret-key-99"])

    @override_settings(
        META_WHATSAPP_TOKEN="meta-token-123",
        META_WHATSAPP_PHONE_NUMBER_ID="987654321",
        META_WHATSAPP_TEMPLATE_NAME="booking_confirmation",
        META_WHATSAPP_TEMPLATE_LANG="en_US",
    )
    def test_meta_customer_whatsapp_confirmation_sent_and_resilient(self):
        with patch(
            "bookings.notifications._dispatch_meta_whatsapp_request",
            return_value=200,
        ) as mock_meta:
            resp = self.client.post(reverse("booking-list-create"), self.payload, format="json")

        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(mock_meta.call_count, 1)
        kwargs = mock_meta.call_args.kwargs
        self.assertEqual(kwargs["phone_number_id"], "987654321")
        self.assertEqual(kwargs["payload"]["to"], "16465550142")
        self.assertEqual(kwargs["payload"]["template"]["name"], "booking_confirmation")

        # Network error never blocks booking creation.
        with patch(
            "bookings.notifications._dispatch_meta_whatsapp_request",
            side_effect=TimeoutError("Meta timed out"),
        ):
            resp2 = self.client.post(reverse("booking-list-create"), self.payload, format="json")
        self.assertEqual(resp2.status_code, status.HTTP_201_CREATED)

    @override_settings(
        TWILIO_ACCOUNT_SID="AC1234567890",
        TWILIO_AUTH_TOKEN="twilio-secret",
        TWILIO_WHATSAPP_TO="",
        TWILIO_WHATSAPP_CUSTOMER_FROM="whatsapp:+16468230870",
        TWILIO_WHATSAPP_CUSTOMER_CONTENT_SID="HX1234567890",
    )
    def test_twilio_customer_content_template_confirmation(self):
        with patch(
            "bookings.notifications._dispatch_twilio_request",
            return_value=201,
        ) as mock_twilio:
            resp = self.client.post(reverse("booking-list-create"), self.payload, format="json")

        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(mock_twilio.call_count, 1)
        kwargs = mock_twilio.call_args.kwargs
        self.assertEqual(kwargs["from_number"], "whatsapp:+16468230870")
        self.assertEqual(kwargs["to_number"], "whatsapp:+16465550142")
        self.assertEqual(kwargs["content_sid"], "HX1234567890")
        self.assertEqual(kwargs["content_variables"]["1"], "Alex Rivera")

    @override_settings(
        N8N_WEBHOOK_URL="https://n8n.example.com/webhook/fixngo",
        N8N_WEBHOOK_SECRET="whsec-test-123",
    )
    def test_n8n_webhook_fires_on_create_and_status_change_only(self):
        create_url = reverse("booking-list-create")
        headers = {"HTTP_IDEMPOTENCY_KEY": "bk-n8n-test-001"}

        with patch("bookings.notifications._dispatch_n8n_webhook", return_value=200) as mock_n8n:
            resp1 = self.client.post(create_url, self.payload, format="json", **headers)
            resp2 = self.client.post(create_url, self.payload, format="json", **headers)

        self.assertEqual(resp1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp2.status_code, status.HTTP_200_OK)
        self.assertEqual(mock_n8n.call_count, 1)
        create_kwargs = mock_n8n.call_args.kwargs
        self.assertEqual(create_kwargs["url"], "https://n8n.example.com/webhook/fixngo")
        self.assertEqual(create_kwargs["secret"], "whsec-test-123")
        self.assertEqual(create_kwargs["payload"]["event"], "booking.created")
        self.assertEqual(
            create_kwargs["payload"]["booking"]["customer_whatsapp_link"],
            "https://wa.me/16465550142",
        )
        self.assertNotIn("admin_notes", create_kwargs["payload"]["booking"])

        mechanic = User.objects.create_user(
            username="mech_n8n",
            email="mech_n8n@example.com",
            password="StrongPassword123!",
            role=User.Role.MECHANIC,
        )
        self.client.force_authenticate(user=mechanic)
        detail_url = reverse("booking-detail", args=[resp1.data["id"]])

        # Updating only admin_notes should NOT emit booking.status_changed.
        with patch("bookings.notifications._dispatch_n8n_webhook", return_value=200) as mock_n8n:
            note_resp = self.client.patch(
                detail_url,
                {"admin_notes": "Internal mechanic note"},
                format="json",
            )
        self.assertEqual(note_resp.status_code, status.HTTP_200_OK)
        mock_n8n.assert_not_called()

        # Changing status emits booking.status_changed with previous_status.
        with patch("bookings.notifications._dispatch_n8n_webhook", return_value=200) as mock_n8n:
            status_resp = self.client.patch(
                detail_url,
                {"status": "CONFIRMED"},
                format="json",
            )
        self.assertEqual(status_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(mock_n8n.call_count, 1)
        patch_payload = mock_n8n.call_args.kwargs["payload"]
        self.assertEqual(patch_payload["event"], "booking.status_changed")
        self.assertEqual(patch_payload["previous_status"], "PENDING")
        self.assertEqual(patch_payload["booking"]["status"], "CONFIRMED")

    @override_settings(
        N8N_WEBHOOK_URL="https://n8n.example.com/webhook/fixngo",
        N8N_WEBHOOK_SECRET="whsec-test-123",
    )
    def test_n8n_webhook_failure_never_blocks_booking(self):
        with patch(
            "bookings.notifications._dispatch_n8n_webhook",
            side_effect=TimeoutError("n8n timed out"),
        ):
            resp = self.client.post(reverse("booking-list-create"), self.payload, format="json")
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)

    @override_settings(N8N_WEBHOOK_URL="ftp://invalid.example.com/hook")
    def test_n8n_webhook_rejects_invalid_scheme(self):
        with patch("bookings.notifications._dispatch_n8n_webhook") as mock_n8n:
            resp = self.client.post(reverse("booking-list-create"), self.payload, format="json")
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        mock_n8n.assert_not_called()
