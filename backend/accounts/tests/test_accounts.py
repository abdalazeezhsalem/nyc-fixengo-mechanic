from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import IntegrityError
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class AccountsApiTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.mechanic = User.objects.create_user(
            username="mech1",
            email="mech@example.com",
            password="StrongPassword123!",
            first_name="Alex",
            last_name="Tech",
            role=User.Role.MECHANIC,
        )
        self.customer = User.objects.create_user(
            username="cust1",
            email="cust@example.com",
            password="StrongPassword123!",
            first_name="Jordan",
            last_name="Driver",
            role=User.Role.CUSTOMER,
        )

    def test_createsuperuser_sets_mechanic_role(self):
        superuser = User.objects.create_superuser(
            username="admin_mech",
            email="ADMIN_MECH@Example.COM",
            password="StrongPassword123!",
        )
        self.assertEqual(superuser.role, User.Role.MECHANIC)
        self.assertEqual(superuser.email, "admin_mech@example.com")
        self.assertTrue(superuser.is_superuser)
        self.assertTrue(superuser.is_staff)

    def test_createsuperuser_requires_email(self):
        with self.assertRaises(ValueError):
            User.objects.create_superuser(
                username="no_email_admin",
                email="",
                password="StrongPassword123!",
            )

    def test_duplicate_email_case_insensitive_constraint(self):
        with self.assertRaises(IntegrityError):
            User.objects.create(
                username="dup_user",
                email="MECH@EXAMPLE.COM",
                password="hashed-password",
                role=User.Role.CUSTOMER,
            )

    def test_duplicate_email_registration_rejected(self):
        url = reverse("customer-register")
        response = self.client.post(
            url,
            {
                "username": "new_cust",
                "email": "CUST@EXAMPLE.COM",
                "password": "AnotherStrongPassword123!",
                "first_name": "Sam",
                "last_name": "Lee",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)

    def test_login_unknown_email_vs_wrong_password_identical_error(self):
        url = reverse("token-obtain")
        unknown_resp = self.client.post(
            url,
            {"email": "nobody@example.com", "password": "WrongPassword123!"},
            format="json",
        )
        wrong_pw_resp = self.client.post(
            url,
            {"email": "mech@example.com", "password": "WrongPassword123!"},
            format="json",
        )
        self.assertEqual(unknown_resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(wrong_pw_resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(unknown_resp.data, wrong_pw_resp.data)

    def test_customer_cannot_login_at_mechanic_endpoint(self):
        url = reverse("token-obtain")
        response = self.client.post(
            url,
            {"email": "cust@example.com", "password": "StrongPassword123!"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_inactive_user_cannot_login(self):
        self.mechanic.is_active = False
        self.mechanic.save(update_fields=["is_active"])
        response = self.client.post(
            reverse("token-obtain"),
            {"email": "mech@example.com", "password": "StrongPassword123!"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_mechanic_login_alias_and_refresh_rotation_blacklist(self):
        login_resp = self.client.post(
            reverse("mechanic-login"),
            {"email": "MECH@example.com", "password": "StrongPassword123!"},
            format="json",
        )
        self.assertEqual(login_resp.status_code, status.HTTP_200_OK)
        self.assertIn("access", login_resp.data)
        self.assertIn("refresh", login_resp.data)

        old_refresh = login_resp.data["refresh"]
        refresh_resp = self.client.post(
            reverse("token-refresh"),
            {"refresh": old_refresh},
            format="json",
        )
        self.assertEqual(refresh_resp.status_code, status.HTTP_200_OK)
        self.assertIn("access", refresh_resp.data)
        self.assertIn("refresh", refresh_resp.data)

        reuse_resp = self.client.post(
            reverse("token-refresh"),
            {"refresh": old_refresh},
            format="json",
        )
        self.assertEqual(reuse_resp.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_auth_me_requires_authentication_and_returns_profile(self):
        url = reverse("current-user")
        unauth = self.client.get(url)
        self.assertEqual(unauth.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.customer)
        authed = self.client.get(url)
        self.assertEqual(authed.status_code, status.HTTP_200_OK)
        self.assertEqual(
            set(authed.data.keys()),
            {"id", "username", "email", "first_name", "last_name", "role"},
        )
        self.assertEqual(authed.data["role"], User.Role.CUSTOMER)

    def test_login_throttle_returns_429(self):
        url = reverse("token-obtain")
        statuses = []
        for _ in range(6):
            resp = self.client.post(
                url,
                {"email": "nobody@example.com", "password": "WrongPassword123!"},
                format="json",
            )
            statuses.append(resp.status_code)
        self.assertEqual(statuses[-1], status.HTTP_429_TOO_MANY_REQUESTS)

    def test_password_similarity_validation_on_register(self):
        url = reverse("customer-register")
        resp = self.client.post(
            url,
            {
                "username": "jordan_smith",
                "email": "jordan.smith@example.com",
                "password": "jordan_smith_password",
                "first_name": "Jordan",
                "last_name": "Smith",
            },
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", resp.data)
