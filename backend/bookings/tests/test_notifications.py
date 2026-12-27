from datetime import date
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from services.models import Service

from ..notifications import format_customer_whatsapp_link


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

    def test_wa_me_link_normalizes_us_10_digit_and_international_numbers(self):
        self.assertEqual(
            format_customer_whatsapp_link("(646) 555-0142"),
            "https://wa.me/16465550142",
        )
        self.assertEqual(
            format_customer_whatsapp_link("+1-646-555-0142"),
            "https://wa.me/16465550142",
        )
        self.assertIsNone(format_customer_whatsapp_link("123"))

    @override_settings(WHATSAPP_NOTIFY_PHONE="", CALLMEBOT_API_KEY="")
    def test_notification_skipped_when_unconfigured(self):
        with patch("bookings.notifications._dispatch_callmebot_request") as mock_send:
            resp = self.client.post(reverse("booking-list-create"), self.payload, format="json")
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        mock_send.assert_not_called()

    @override_settings(WHATSAPP_NOTIFY_PHONE="+1 646-823-0870", CALLMEBOT_API_KEY="secret-key-99")
    def test_notification_sent_once_for_new_booking_and_skipped_on_idempotent_replay(self):
        url = reverse("booking-list-create")
        headers = {"HTTP_IDEMPOTENCY_KEY": "bk-notify-test-001"}

        with patch("bookings.notifications._dispatch_callmebot_request", return_value=200) as mock_send:
            resp1 = self.client.post(url, self.payload, format="json", **headers)
            resp2 = self.client.post(url, self.payload, format="json", **headers)

        self.assertEqual(resp1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp2.status_code, status.HTTP_200_OK)
        self.assertEqual(mock_send.call_count, 1)

        sent_url = mock_send.call_args[0][0]
        parsed = urlsplit(sent_url)
        params = parse_qs(parsed.query)
        self.assertEqual(params["phone"], ["16468230870"])
        self.assertEqual(params["apikey"], ["secret-key-99"])
        text = params["text"][0]
        self.assertIn(resp1.data["reference_code"], text)
        self.assertIn("Alex Rivera", text)
        self.assertIn("Brakes & Rotors", text)
        self.assertIn("https://wa.me/16465550142", text)

    @override_settings(WHATSAPP_NOTIFY_PHONE="16468230870", CALLMEBOT_API_KEY="secret-key-99")
    def test_callmebot_failure_never_blocks_booking_creation(self):
        with patch(
            "bookings.notifications._dispatch_callmebot_request",
            side_effect=TimeoutError("CallMeBot timed out"),
        ):
            resp = self.client.post(reverse("booking-list-create"), self.payload, format="json")

        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertIn("reference_code", resp.data)
