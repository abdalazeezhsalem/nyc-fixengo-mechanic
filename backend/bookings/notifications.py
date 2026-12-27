"""
Best-effort WhatsApp notification helper using CallMeBot for personal alerts.

Notifications are strictly non-blocking: any network error, timeout, or missing
configuration is logged safely (without leaking the API key) and never prevents
a customer booking from succeeding.
"""

from __future__ import annotations

import logging
import re
import urllib.error
import urllib.parse
import urllib.request

from django.conf import settings

logger = logging.getLogger(__name__)

CALLMEBOT_ENDPOINT = "https://api.callmebot.com/whatsapp.php"
REQUEST_TIMEOUT_SECONDS = 4


def normalize_phone_digits(raw_phone: str) -> str:
    """Return digits only from a phone number string."""
    return re.sub(r"\D", "", raw_phone or "")


def format_customer_whatsapp_link(raw_phone: str) -> str | None:
    """Build a direct wa.me link from a customer phone number when possible."""
    digits = normalize_phone_digits(raw_phone)
    if not digits:
        return None
    if len(digits) == 10:
        digits = f"1{digits}"
    if len(digits) < 10:
        return None
    return f"https://wa.me/{digits}"


def format_booking_whatsapp_message(booking) -> str:
    """Format a concise, readable WhatsApp alert message for a new booking."""
    preferred_time = booking.preferred_time.strftime("%I:%M %p").lstrip("0")
    lines = [
        f"New FixNGo Booking ({booking.reference_code})",
        f"Customer: {booking.customer_name}",
        f"Phone: {booking.phone}",
        f"Vehicle: {booking.vehicle_year} {booking.vehicle_make} {booking.vehicle_model}",
        f"Service: {booking.service.name}",
        f"When: {booking.preferred_date.isoformat()} at {preferred_time}",
        f"Address: {booking.service_address} ({booking.zip_code})",
    ]

    description = (booking.problem_description or "").strip()
    if description:
        snippet = description if len(description) <= 180 else f"{description[:177]}..."
        lines.append(f"Notes: {snippet}")

    wa_link = format_customer_whatsapp_link(booking.phone)
    if wa_link:
        lines.append(f"Message customer: {wa_link}")

    return "\n".join(lines)


def _dispatch_callmebot_request(url: str) -> int:
    req = urllib.request.Request(url, method="GET")
    with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT_SECONDS) as resp:
        return getattr(resp, "status", 200)


def send_whatsapp_booking_notification(booking) -> bool:
    """
    Send a personal WhatsApp notification via CallMeBot for a newly created booking.

    Returns True when CallMeBot accepted the request, False otherwise.
    Never raises exceptions to callers.
    """
    raw_phone = (getattr(settings, "WHATSAPP_NOTIFY_PHONE", "") or "").strip()
    api_key = (getattr(settings, "CALLMEBOT_API_KEY", "") or "").strip()
    phone = normalize_phone_digits(raw_phone)

    if not phone or not api_key:
        return False

    message = format_booking_whatsapp_message(booking)
    query = urllib.parse.urlencode(
        {
            "phone": phone,
            "text": message,
            "apikey": api_key,
        }
    )
    url = f"{CALLMEBOT_ENDPOINT}?{query}"

    try:
        status_code = _dispatch_callmebot_request(url)
        if 200 <= status_code < 300:
            logger.info("Sent CallMeBot WhatsApp alert for booking %s.", booking.reference_code)
            return True
        logger.warning(
            "CallMeBot returned status %s for booking %s.",
            status_code,
            booking.reference_code,
        )
        return False
    except urllib.error.HTTPError as exc:
        logger.warning(
            "CallMeBot HTTP %s error for booking %s.",
            exc.code,
            booking.reference_code,
        )
        return False
    except (urllib.error.URLError, TimeoutError, OSError):
        logger.warning(
            "CallMeBot network error while notifying for booking %s.",
            booking.reference_code,
        )
        return False
    except Exception:
        logger.warning(
            "Unexpected error while sending CallMeBot alert for booking %s.",
            booking.reference_code,
        )
        return False
