"""
Best-effort notification and webhook helpers for new bookings.

Supports:
1) Mechanic alerts via Twilio WhatsApp or CallMeBot.
2) Customer booking confirmations via Meta WhatsApp Cloud API or Twilio Content Templates
   (requires an official WhatsApp Business sender & approved template).
3) Outbound n8n webhook events (`booking.created`, `booking.status_changed`).

All outbound calls are strictly non-blocking: any network error, timeout, or missing
configuration is logged safely (without leaking credentials or webhook URLs) and
never prevents a customer booking or status update from succeeding.
"""

from __future__ import annotations

import base64
import json
import logging
import re
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

from django.conf import settings

logger = logging.getLogger(__name__)

CALLMEBOT_ENDPOINT = "https://api.callmebot.com/whatsapp.php"
TWILIO_API_BASE = "https://api.twilio.com/2010-04-01"
META_GRAPH_BASE = "https://graph.facebook.com/v21.0"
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


def format_customer_e164_digits(raw_phone: str) -> str:
    """Normalize a customer phone number to E.164 digits (defaults 10-digit numbers to US +1)."""
    digits = normalize_phone_digits(raw_phone)
    if not digits:
        return ""
    if len(digits) == 10:
        digits = f"1{digits}"
    if len(digits) < 10:
        return ""
    return digits


def format_customer_whatsapp_link(raw_phone: str) -> str | None:
    """Build a direct wa.me link from a customer phone number when possible."""
    digits = format_customer_e164_digits(raw_phone)
    if not digits:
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
    body: str | None = None,
    content_sid: str | None = None,
    content_variables: dict[str, str] | None = None,
) -> int:
    encoded_sid = urllib.parse.quote(account_sid, safe="")
    url = f"{TWILIO_API_BASE}/Accounts/{encoded_sid}/Messages.json"
    form_fields: dict[str, str] = {
        "From": from_number,
        "To": to_number,
    }
    if content_sid:
        form_fields["ContentSid"] = content_sid
        if content_variables:
            form_fields["ContentVariables"] = json.dumps(content_variables)
    else:
        form_fields["Body"] = body or ""

    payload = urllib.parse.urlencode(form_fields).encode("utf-8")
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


def _dispatch_meta_whatsapp_request(
    *,
    phone_number_id: str,
    token: str,
    payload: dict,
) -> int:
    encoded_id = urllib.parse.quote(phone_number_id, safe="")
    url = f"{META_GRAPH_BASE}/{encoded_id}/messages"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        method="POST",
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT_SECONDS) as resp:
        return getattr(resp, "status", 200)


def _send_via_twilio(booking) -> bool | None:
    """Return True/False if Twilio mechanic alert is configured, or None if unconfigured."""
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
    Send a personal WhatsApp notification to the mechanic for a new booking.

    Prefers Twilio WhatsApp when configured; falls back to CallMeBot if set.
    Never raises exceptions to callers.
    """
    twilio_result = _send_via_twilio(booking)
    if twilio_result is not None:
        return twilio_result
    return _send_via_callmebot(booking)


def send_customer_whatsapp_confirmation(booking) -> bool:
    """
    Send an automated WhatsApp confirmation template message to the customer
    when Meta WhatsApp Cloud API or Twilio Content Templates are configured.

    Never raises exceptions to callers.
    """
    customer_digits = format_customer_e164_digits(booking.phone)
    if not customer_digits:
        return False

    preferred_time = booking.preferred_time.strftime("%I:%M %p").lstrip("0")
    schedule_label = f"{booking.preferred_date.isoformat()} at {preferred_time}"
    vehicle_label = f"{booking.vehicle_year} {booking.vehicle_make} {booking.vehicle_model}"

    meta_token = (getattr(settings, "META_WHATSAPP_TOKEN", "") or "").strip()
    meta_phone_id = (getattr(settings, "META_WHATSAPP_PHONE_NUMBER_ID", "") or "").strip()
    meta_template = (getattr(settings, "META_WHATSAPP_TEMPLATE_NAME", "") or "").strip()
    meta_lang = (getattr(settings, "META_WHATSAPP_TEMPLATE_LANG", "") or "en_US").strip()

    if meta_token and meta_phone_id and meta_template:
        payload = {
            "messaging_product": "whatsapp",
            "to": customer_digits,
            "type": "template",
            "template": {
                "name": meta_template,
                "language": {"code": meta_lang},
                "components": [
                    {
                        "type": "body",
                        "parameters": [
                            {"type": "text", "text": booking.customer_name},
                            {"type": "text", "text": booking.service.name},
                            {"type": "text", "text": vehicle_label},
                            {"type": "text", "text": schedule_label},
                        ],
                    }
                ],
            },
        }
        try:
            status_code = _dispatch_meta_whatsapp_request(
                phone_number_id=meta_phone_id,
                token=meta_token,
                payload=payload,
            )
            if 200 <= status_code < 300:
                logger.info(
                    "Sent Meta WhatsApp customer confirmation for booking %s.",
                    booking.reference_code,
                )
                return True
            logger.warning(
                "Meta WhatsApp returned status %s for booking %s.",
                status_code,
                booking.reference_code,
            )
            return False
        except urllib.error.HTTPError as exc:
            logger.warning(
                "Meta WhatsApp HTTP %s error for booking %s.",
                exc.code,
                booking.reference_code,
            )
            return False
        except (urllib.error.URLError, TimeoutError, OSError):
            logger.warning(
                "Meta WhatsApp network error for booking %s.",
                booking.reference_code,
            )
            return False
        except Exception:
            logger.warning(
                "Unexpected Meta WhatsApp error for booking %s.",
                booking.reference_code,
            )
            return False

    account_sid = (getattr(settings, "TWILIO_ACCOUNT_SID", "") or "").strip()
    auth_token = (getattr(settings, "TWILIO_AUTH_TOKEN", "") or "").strip()
    customer_from = (getattr(settings, "TWILIO_WHATSAPP_CUSTOMER_FROM", "") or "").strip()
    content_sid = (getattr(settings, "TWILIO_WHATSAPP_CUSTOMER_CONTENT_SID", "") or "").strip()

    if account_sid and auth_token and customer_from and content_sid:
        from_addr = format_twilio_whatsapp_address(customer_from)
        to_addr = f"whatsapp:+{customer_digits}"
        if not from_addr:
            return False
        try:
            status_code = _dispatch_twilio_request(
                account_sid=account_sid,
                auth_token=auth_token,
                from_number=from_addr,
                to_number=to_addr,
                content_sid=content_sid,
                content_variables={
                    "1": booking.customer_name,
                    "2": booking.service.name,
                    "3": vehicle_label,
                    "4": schedule_label,
                },
            )
            if 200 <= status_code < 300:
                logger.info(
                    "Sent Twilio customer confirmation for booking %s.",
                    booking.reference_code,
                )
                return True
            return False
        except Exception:
            logger.warning(
                "Failed sending Twilio customer confirmation for booking %s.",
                booking.reference_code,
            )
            return False

    return False


def build_booking_webhook_payload(
    event: str,
    booking,
    *,
    previous_status: str | None = None,
) -> dict:
    """Build a structured JSON payload for n8n booking automation webhooks."""
    preferred_time_display = booking.preferred_time.strftime("%I:%M %p").lstrip("0")
    payload: dict = {
        "event": event,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "booking": {
            "id": booking.pk,
            "reference_code": booking.reference_code,
            "status": booking.status,
            "customer_name": booking.customer_name,
            "phone": booking.phone,
            "customer_whatsapp_link": format_customer_whatsapp_link(booking.phone),
            "vehicle_year": booking.vehicle_year,
            "vehicle_make": booking.vehicle_make,
            "vehicle_model": booking.vehicle_model,
            "service_id": booking.service_id,
            "service_name": booking.service.name,
            "problem_description": booking.problem_description or "",
            "service_address": booking.service_address,
            "zip_code": booking.zip_code,
            "preferred_date": booking.preferred_date.isoformat(),
            "preferred_time": booking.preferred_time.strftime("%H:%M"),
            "preferred_time_display": preferred_time_display,
        },
    }
    if previous_status is not None:
        payload["previous_status"] = previous_status
    return payload


def _dispatch_n8n_webhook(*, url: str, payload: dict, secret: str) -> int:
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": "FixNGo-Backend/1.0",
    }
    if secret:
        headers["X-Webhook-Secret"] = secret
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        method="POST",
        headers=headers,
    )
    with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT_SECONDS) as resp:
        return getattr(resp, "status", 200)


def send_n8n_booking_event(
    event: str,
    booking,
    *,
    previous_status: str | None = None,
) -> bool:
    """
    Send a best-effort booking event webhook to n8n when N8N_WEBHOOK_URL is configured.

    Never raises exceptions and never logs webhook URLs or secrets.
    """
    webhook_url = (getattr(settings, "N8N_WEBHOOK_URL", "") or "").strip()
    if not webhook_url:
        return False

    if not webhook_url.startswith(("https://", "http://")):
        logger.warning("Ignoring invalid N8N_WEBHOOK_URL scheme for event %s.", event)
        return False

    secret = (getattr(settings, "N8N_WEBHOOK_SECRET", "") or "").strip()
    payload = build_booking_webhook_payload(
        event,
        booking,
        previous_status=previous_status,
    )

    try:
        status_code = _dispatch_n8n_webhook(
            url=webhook_url,
            payload=payload,
            secret=secret,
        )
        if 200 <= status_code < 300:
            logger.info("Sent n8n webhook '%s' for booking %s.", event, booking.reference_code)
            return True
        logger.warning(
            "n8n webhook '%s' returned status %s for booking %s.",
            event,
            status_code,
            booking.reference_code,
        )
        return False
    except urllib.error.HTTPError as exc:
        logger.warning(
            "n8n webhook '%s' HTTP %s error for booking %s.",
            event,
            exc.code,
            booking.reference_code,
        )
        return False
    except (urllib.error.URLError, TimeoutError, OSError):
        logger.warning(
            "n8n webhook '%s' network error for booking %s.",
            event,
            booking.reference_code,
        )
        return False
    except Exception:
        logger.warning(
            "Unexpected error sending n8n webhook '%s' for booking %s.",
            event,
            booking.reference_code,
        )
        return False
