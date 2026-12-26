from unittest.mock import patch

from django.db import OperationalError
from django.test import TestCase
from django.urls import reverse


class HealthCheckTests(TestCase):
    def test_health_check_returns_200_when_database_healthy(self):
        url = reverse("health-check")
        resp = self.client.get(url)

        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json(), {"status": "ok"})
        self.assertEqual(resp.headers.get("Cache-Control"), "no-store")

        head_resp = self.client.head(url)
        self.assertEqual(head_resp.status_code, 200)

    def test_health_check_returns_503_on_database_failure_without_leaking_details(self):
        secret_error = "postgresql://admin:super-secret-pass@db.internal:5432/prod refused"
        with (
            patch("config.health.connection.cursor", side_effect=OperationalError(secret_error)),
            self.assertLogs("config.health", level="WARNING") as logs,
        ):
            resp = self.client.get(reverse("health-check"))

        self.assertEqual(resp.status_code, 503)
        self.assertEqual(resp.json(), {"status": "unavailable"})
        self.assertEqual(resp.headers.get("Cache-Control"), "no-store")

        body_text = resp.content.decode("utf-8")
        self.assertNotIn("super-secret-pass", body_text)
        self.assertNotIn("postgresql", body_text)
        self.assertNotIn("db.internal", body_text)
        self.assertEqual(len(logs.output), 1)
        self.assertNotIn("super-secret-pass", logs.output[0])
        self.assertIn("database unavailable", logs.output[0])

    def test_health_check_rejects_unsafe_methods(self):
        resp = self.client.post(reverse("health-check"))
        self.assertEqual(resp.status_code, 405)

    def test_existing_endpoints_unaffected(self):
        services_resp = self.client.get(reverse("service-list-create"))
        self.assertEqual(services_resp.status_code, 200)

        me_resp = self.client.get(reverse("current-user"))
        self.assertEqual(me_resp.status_code, 401)
