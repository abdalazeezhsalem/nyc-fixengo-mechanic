"""
Best-effort WhatsApp notification helpers for new bookings (Twilio or CallMeBot).

Notifications are strictly non-blocking: any network error, timeout, or missing
configuration is logged safely (without leaking credentials) and never prevents
a customer booking from succeeding.
"""

from __future__ import annotations

import base64
import logging
import re
import urllib.error
import urllib.parse
import urllib.request

from django.conf import settings

logger = logging.getLogger(__name__)

CALLMEBOT_ENDPOINT = "https://api.callmebot.com/whatsapp.php"
TWILIO_API_BASE = "https://api.twilio.com/2010-04-01"
REQUEST_TIMEOUT_SECONDS = 5


def normalize_phone_digits(raw_phone: str) -> str:
    """Return digits only from a phone number string."""
    return re.sub(r"\D", "", raw_phone or "")


def format_twilio_whatsapp_address(raw_phone: str) -> str:
    """Normalize a phone string into Twilio's 'whatsapp:+<digits>' format."""
    cleaned = (raw_phone or "").strip()
    if cleaned.lower().startswith("whatsapp:"):
        cleaned = cleaned[len("whatsapp:") :]
    digits = normalize_phone_digits(cleaned)
    if not digits:
        return ""
    return f"whatsapp:+{digits}"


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


def _dispatch_twilio_request(
    *,
    account_sid: str,
    auth_token: str,
    from_number: str,
    to_number: str,
    body: str,
) -> int:
    encoded_sid = urllib.parse.quote(account_sid, safe="")
    url = f"{TWILIO_API_BASE}/Accounts/{encoded_sid}/Messages.json"
    payload = urllib.parse.urlencode(
        {
            "From": from_number,
            "To": to_number,
            "Body": body,
        }
    ).encode("utf-8")
    basic_auth = base64.b64encode(f"{account_sid}:{auth_token}".encode("utf-8")).decode("ascii")
    req = urllib.request.Request(
        url,
        data=payload,
        method="POST",
        headers={
            "Authorization": f"Basic {basic_auth}",
            "Content-Type": "application/x-www-form-urlencoded",
        },
    )
    with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT_SECONDS) as resp:
        return getattr(resp, "status", 201)


def _send_via_twilio(booking) -> bool | None:
    """Return True/False if Twilio is configured, or None if not configured."""
    account_sid = (getattr(settings, "TWILIO_ACCOUNT_SID", "") or "").strip()
    auth_token = (getattr(settings, "TWILIO_AUTH_TOKEN", "") or "").strip()
    to_raw = (getattr(settings, "TWILIO_WHATSAPP_TO", "") or "").strip()
    from_raw = (getattr(settings, "TWILIO_WHATSAPP_FROM", "") or "whatsapp:+14155238886").strip()

    if not account_sid or not auth_token or not to_raw:
        return None

    from_addr = format_twilio_whatsapp_address(from_raw)
    to_addr = format_twilio_whatsapp_address(to_raw)
    if not from_addr or not to_addr:
        return False

    body = format_booking_whatsapp_message(booking)
    try:
        status_code = _dispatch_twilio_request(
            account_sid=account_sid,
            auth_token=auth_token,
            from_number=from_addr,
            to_number=to_addr,
            body=body,
        )
        if 200 <= status_code < 300:
            logger.info("Sent Twilio WhatsApp alert for booking %s.", booking.reference_code)
            return True
        logger.warning(
            "Twilio returned status %s for booking %s.",
            status_code,
            booking.reference_code,
        )
        return False
    except urllib.error.HTTPError as exc:
        logger.warning(
            "Twilio HTTP %s error for booking %s.",
            exc.code,
            booking.reference_code,
        )
        return False
    except (urllib.error.URLError, TimeoutError, OSError):
        logger.warning(
            "Twilio network error while notifying for booking %s.",
            booking.reference_code,
        )
        return False
    except Exception:
        logger.warning(
            "Unexpected error while sending Twilio alert for booking %s.",
            booking.reference_code,
        )
        return False


def _send_via_callmebot(booking) -> bool:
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


def send_whatsapp_booking_notification(booking) -> bool:
    """
    Send a personal WhatsApp notification for a newly created booking.

    Prefers Twilio WhatsApp when configured; falls back to CallMeBot if set.
    Never raises exceptions to callers.
    """
    twilio_result = _send_via_twilio(booking)
    if twilio_result is not None:
        return twilio_result
    return _send_via_callmebot(booking)
