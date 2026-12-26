from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class SchemaDocsAccessTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.mechanic = User.objects.create_user(
            username="schema_mech",
            email="schema_mech@example.com",
            password="StrongPassword123!",
            role=User.Role.MECHANIC,
        )
        self.customer = User.objects.create_user(
            username="schema_cust",
            email="schema_cust@example.com",
            password="StrongPassword123!",
            role=User.Role.CUSTOMER,
        )
        self.schema_url = reverse("schema")
        self.docs_url = reverse("swagger-ui")

    @override_settings(DEBUG=True)
    def test_schema_and_docs_accessible_in_debug_mode(self):
        schema_resp = self.client.get(self.schema_url)
        docs_resp = self.client.get(self.docs_url)

        self.assertEqual(schema_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(docs_resp.status_code, status.HTTP_200_OK)

    @override_settings(DEBUG=False)
    def test_unauthenticated_blocked_from_schema_and_docs_in_production(self):
        schema_resp = self.client.get(self.schema_url)
        docs_resp = self.client.get(self.docs_url)

        self.assertEqual(schema_resp.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(docs_resp.status_code, status.HTTP_401_UNAUTHORIZED)

    @override_settings(DEBUG=False)
    def test_customer_blocked_from_schema_and_docs_in_production(self):
        self.client.force_authenticate(user=self.customer)
        schema_resp = self.client.get(self.schema_url)
        docs_resp = self.client.get(self.docs_url)

        self.assertEqual(schema_resp.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(docs_resp.status_code, status.HTTP_403_FORBIDDEN)

    @override_settings(DEBUG=False)
    def test_mechanic_allowed_schema_and_docs_in_production(self):
        self.client.force_authenticate(user=self.mechanic)
        schema_resp = self.client.get(self.schema_url)
        docs_resp = self.client.get(self.docs_url)

        self.assertEqual(schema_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(docs_resp.status_code, status.HTTP_200_OK)

    @override_settings(DEBUG=False)
    def test_public_and_auth_endpoints_unaffected(self):
        services_resp = self.client.get(reverse("service-list-create"))
        self.assertEqual(services_resp.status_code, status.HTTP_200_OK)

        me_resp = self.client.get(reverse("current-user"))
        self.assertEqual(me_resp.status_code, status.HTTP_401_UNAUTHORIZED)
