"""
Server-side verification helpers for customer Google (Gmail) and Facebook sign-in.

All tokens are verified directly with Google / Meta over HTTPS using the
configured app credentials. Social login is strictly restricted to CUSTOMER
accounts and can never be used to sign into a MECHANIC account.
"""

from __future__ import annotations

import json
import logging
import re
import urllib.error
import urllib.parse
import urllib.request
import uuid

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import IntegrityError

logger = logging.getLogger(__name__)
User = get_user_model()

VALID_GOOGLE_ISSUERS = {"accounts.google.com", "https://accounts.google.com"}


class SocialAuthError(Exception):
    """Base error for social login failures."""


class SocialAuthConfigError(SocialAuthError):
    """Raised when provider credentials are not configured on the backend."""


class SocialAuthInvalidTokenError(SocialAuthError):
    """Raised when the provider token is invalid, expired, or for another app."""


class SocialAuthEmailRequiredError(SocialAuthError):
    """Raised when the provider profile does not supply a verified email."""


class SocialAuthForbiddenError(SocialAuthError):
    """Raised when social login targets a disabled or non-customer account."""


def _fetch_json(url: str, *, timeout: int = 10) -> dict:
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        logger.warning("OAuth provider verification returned HTTP %s.", exc.code)
        raise SocialAuthInvalidTokenError("Unable to verify social login token.") from None
    except (urllib.error.URLError, json.JSONDecodeError, TimeoutError):
        logger.warning("OAuth provider verification failed due to network/parse error.")
        raise SocialAuthInvalidTokenError("Unable to reach authentication provider.") from None


def verify_google_id_token(id_token: str) -> dict:
    """Verify a Google Identity Services ID token and return normalized profile data."""
    client_id = (getattr(settings, "GOOGLE_CLIENT_ID", "") or "").strip()
    if not client_id:
        raise SocialAuthConfigError("Google sign-in is not configured yet.")

    cleaned = (id_token or "").strip()
    if not cleaned:
        raise SocialAuthInvalidTokenError("Missing Google credential token.")

    url = "https://oauth2.googleapis.com/tokeninfo?" + urllib.parse.urlencode(
        {"id_token": cleaned}
    )
    data = _fetch_json(url)

    if data.get("aud") != client_id:
        raise SocialAuthInvalidTokenError("Google token audience mismatch.")
    if data.get("iss") not in VALID_GOOGLE_ISSUERS:
        raise SocialAuthInvalidTokenError("Invalid Google token issuer.")

    email_verified = data.get("email_verified")
    if email_verified not in (True, "true", "True"):
        raise SocialAuthEmailRequiredError("Your Google email address must be verified.")

    email = (data.get("email") or "").strip().lower()
    if not email:
        raise SocialAuthEmailRequiredError("Google account did not return an email address.")

    return {
        "email": email,
        "first_name": (data.get("given_name") or "").strip()[:150],
        "last_name": (data.get("family_name") or "").strip()[:150],
    }


def verify_facebook_access_token(access_token: str) -> dict:
    """Verify a Facebook access token via debug_token and fetch profile info."""
    app_id = (getattr(settings, "FACEBOOK_APP_ID", "") or "").strip()
    app_secret = (getattr(settings, "FACEBOOK_APP_SECRET", "") or "").strip()
    if not app_id or not app_secret:
        raise SocialAuthConfigError("Facebook sign-in is not configured yet.")

    cleaned = (access_token or "").strip()
    if not cleaned:
        raise SocialAuthInvalidTokenError("Missing Facebook access token.")

    debug_url = "https://graph.facebook.com/debug_token?" + urllib.parse.urlencode(
        {
            "input_token": cleaned,
            "access_token": f"{app_id}|{app_secret}",
        }
    )
    debug_data = _fetch_json(debug_url).get("data") or {}
    if not debug_data.get("is_valid"):
        raise SocialAuthInvalidTokenError("Facebook login token is invalid or expired.")
    if str(debug_data.get("app_id", "")) != app_id:
        raise SocialAuthInvalidTokenError("Facebook token does not belong to this app.")

    me_url = "https://graph.facebook.com/me?" + urllib.parse.urlencode(
        {
            "fields": "id,first_name,last_name,name,email",
            "access_token": cleaned,
        }
    )
    profile = _fetch_json(me_url)
    email = (profile.get("email") or "").strip().lower()
    if not email:
        raise SocialAuthEmailRequiredError(
            "Please allow email access on Facebook, or sign in with Google or email."
        )

    first_name = (profile.get("first_name") or "").strip()[:150]
    last_name = (profile.get("last_name") or "").strip()[:150]
    if not first_name and profile.get("name"):
        parts = str(profile["name"]).strip().split(None, 1)
        first_name = parts[0][:150]
        if len(parts) > 1 and not last_name:
            last_name = parts[1][:150]

    return {
        "email": email,
        "first_name": first_name,
        "last_name": last_name,
    }


def _generate_unique_username(email: str) -> str:
    local = email.split("@", 1)[0]
    base = re.sub(r"[^a-zA-Z0-9._-]", "", local)[:120] or "customer"
    candidate = base
    if not User.objects.filter(username__iexact=candidate).exists():
        return candidate
    for _ in range(5):
        suffix = uuid.uuid4().hex[:6]
        candidate = f"{base[:140]}_{suffix}"
        if not User.objects.filter(username__iexact=candidate).exists():
            return candidate
    return f"cust_{uuid.uuid4().hex[:12]}"


def get_or_create_social_customer(
    *,
    email: str,
    first_name: str = "",
    last_name: str = "",
):
    """Return an existing CUSTOMER account or create one with an unusable password."""
    normalized_email = email.strip().lower()
    user = User.objects.filter(email__iexact=normalized_email).first()

    if user is not None:
        if not user.is_active:
            raise SocialAuthForbiddenError("This account is disabled.")
        if user.role != User.Role.CUSTOMER:
            raise SocialAuthForbiddenError(
                "Mechanic accounts must sign in using the Mechanic Portal with email and password."
            )
        return user

    for _ in range(3):
        username = _generate_unique_username(normalized_email)
        try:
            user = User(
                username=username,
                email=normalized_email,
                first_name=first_name,
                last_name=last_name,
                role=User.Role.CUSTOMER,
            )
            user.set_unusable_password()
            user.save()
            return user
        except IntegrityError:
            # Handle race where another request created the same email or username.
            existing = User.objects.filter(email__iexact=normalized_email).first()
            if existing is not None:
                if not existing.is_active or existing.role != User.Role.CUSTOMER:
                    raise SocialAuthForbiddenError(
                        "Unable to sign in with this account using social login."
                    )
                return existing
    raise SocialAuthError("Unable to create customer account. Please try again.")
