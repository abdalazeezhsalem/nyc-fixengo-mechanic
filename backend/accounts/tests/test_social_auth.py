from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from ..social import SocialAuthInvalidTokenError

User = get_user_model()


class SocialAuthApiTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.mechanic = User.objects.create_user(
            username="mech_owner",
            email="owner@fixngo.test",
            password="StrongPassword123!",
            role=User.Role.MECHANIC,
        )

    @override_settings(GOOGLE_CLIENT_ID="")
    def test_google_login_returns_503_when_unconfigured(self):
        resp = self.client.post(
            reverse("social-google"),
            {"credential": "some-token"},
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    @override_settings(GOOGLE_CLIENT_ID="google-client-123")
    def test_google_login_creates_customer_and_issues_jwt_pair(self):
        url = reverse("social-google")
        with patch(
            "accounts.social._fetch_json",
            return_value={
                "aud": "google-client-123",
                "iss": "https://accounts.google.com",
                "email_verified": "true",
                "email": "Driver@Gmail.com",
                "given_name": "Sara",
                "family_name": "Ali",
            },
        ):
            resp = self.client.post(url, {"credential": "valid-google-jwt"}, format="json")

        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn("access", resp.data)
        self.assertIn("refresh", resp.data)

        created = User.objects.get(email="driver@gmail.com")
        self.assertEqual(created.role, User.Role.CUSTOMER)
        self.assertEqual(created.first_name, "Sara")
        self.assertFalse(created.has_usable_password())

        # Second login reuses the same customer account.
        with patch(
            "accounts.social._fetch_json",
            return_value={
                "aud": "google-client-123",
                "iss": "accounts.google.com",
                "email_verified": True,
                "email": "driver@gmail.com",
            },
        ):
            resp2 = self.client.post(url, {"credential": "valid-google-jwt-2"}, format="json")
        self.assertEqual(resp2.status_code, status.HTTP_200_OK)
        self.assertEqual(User.objects.filter(email="driver@gmail.com").count(), 1)

    @override_settings(GOOGLE_CLIENT_ID="google-client-123")
    def test_google_login_blocks_mechanic_account_and_bad_audience(self):
        url = reverse("social-google")
        with patch(
            "accounts.social._fetch_json",
            return_value={
                "aud": "google-client-123",
                "iss": "https://accounts.google.com",
                "email_verified": "true",
                "email": "owner@fixngo.test",
            },
        ):
            resp = self.client.post(url, {"credential": "token"}, format="json")
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)

        with patch(
            "accounts.social._fetch_json",
            return_value={
                "aud": "wrong-client-id",
                "iss": "https://accounts.google.com",
                "email_verified": "true",
                "email": "other@gmail.com",
            },
        ):
            resp2 = self.client.post(url, {"credential": "token"}, format="json")
        self.assertEqual(resp2.status_code, status.HTTP_401_UNAUTHORIZED)

    @override_settings(FACEBOOK_APP_ID="", FACEBOOK_APP_SECRET="")
    def test_facebook_login_returns_503_when_unconfigured(self):
        resp = self.client.post(
            reverse("social-facebook"),
            {"access_token": "fb-token"},
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    @override_settings(FACEBOOK_APP_ID="fb-app-1", FACEBOOK_APP_SECRET="fb-secret-1")
    def test_facebook_login_verifies_debug_token_and_email(self):
        url = reverse("social-facebook")

        def mock_fetch(target_url, timeout=10):
            if "debug_token" in target_url:
                return {"data": {"is_valid": True, "app_id": "fb-app-1"}}
            return {
                "id": "12345",
                "first_name": "Tariq",
                "last_name": "Hassan",
                "email": "tariq@example.com",
            }

        with patch("accounts.social._fetch_json", side_effect=mock_fetch):
            resp = self.client.post(url, {"access_token": "valid-fb-token"}, format="json")

        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn("access", resp.data)
        self.assertEqual(User.objects.get(email="tariq@example.com").role, User.Role.CUSTOMER)

        # Missing email from Facebook returns 400 clearly.
        def mock_fetch_no_email(target_url, timeout=10):
            if "debug_token" in target_url:
                return {"data": {"is_valid": True, "app_id": "fb-app-1"}}
            return {"id": "12345", "name": "No Email"}

        with patch("accounts.social._fetch_json", side_effect=mock_fetch_no_email):
            resp_no_email = self.client.post(url, {"access_token": "valid-fb-token"}, format="json")
        self.assertEqual(resp_no_email.status_code, status.HTTP_400_BAD_REQUEST)

        # Invalid token returns 401.
        with patch("accounts.social._fetch_json", side_effect=SocialAuthInvalidTokenError("bad")):
            resp_bad = self.client.post(url, {"access_token": "bad"}, format="json")
        self.assertEqual(resp_bad.status_code, status.HTTP_401_UNAUTHORIZED)
