from datetime import date, datetime, timedelta, timezone as dt_timezone
from importlib import import_module
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import IntegrityError, NotSupportedError, migrations, models
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from services.models import Service

from ..models import Booking, BookingIdempotencyRecord
from ..serializers.booking_serializer import BookingSerializer
from ..serializers.booking_status_serializer import BookingUpdateSerializer

User = get_user_model()


class BookingsApiTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.mechanic = User.objects.create_user(
            username="mech",
            email="mech@example.com",
            password="StrongPassword123!",
            role=User.Role.MECHANIC,
        )
        self.customer_a = User.objects.create_user(
            username="custa",
            email="custa@example.com",
            password="StrongPassword123!",
            role=User.Role.CUSTOMER,
        )
        self.customer_b = User.objects.create_user(
            username="custb",
            email="custb@example.com",
            password="StrongPassword123!",
            role=User.Role.CUSTOMER,
        )
        self.service = Service.objects.create(
            name="Battery Replacement",
            category="Electrical",
            short_description="Testing and replacement.",
            is_active=True,
        )
        self.inactive_service = Service.objects.create(
            name="Old Service",
            category="Other",
            short_description="No longer offered.",
            is_active=False,
        )
        self.tomorrow = (timezone.localdate() + timedelta(days=1)).isoformat()

    def _valid_payload(self, **overrides):
        data = {
            "full_name": "Jordan Ellis",
            "phone_number": "(212) 555-0144",
            "vehicle_make": "Honda",
            "vehicle_model": "Civic",
            "vehicle_year": 2020,
            "requested_service": self.service.id,
            "problem_description": "Car struggles to start in the morning.",
            "service_address": "412 Atlantic Ave, Brooklyn",
            "zip_code": "11217",
            "preferred_date": self.tomorrow,
            "preferred_time": "10:00",
        }
        data.update(overrides)
        return data

    def test_guest_create_booking_returns_201_with_reference_code(self):
        resp = self.client.post(
            reverse("booking-list-create"),
            self._valid_payload(),
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertTrue(resp.data["reference_code"].startswith("NYC-"))
        self.assertEqual(resp.data["status"], Booking.Status.PENDING)
        self.assertEqual(resp.data["requested_service_name"], self.service.name)
        self.assertEqual(resp.data["preferred_time"], "10:00")
        booking = Booking.objects.get(pk=resp.data["id"])
        self.assertIsNone(booking.customer)

    def test_mechanic_booking_create_does_not_attach_customer(self):
        self.client.force_authenticate(user=self.mechanic)
        resp = self.client.post(
            reverse("booking-list-create"),
            self._valid_payload(),
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        booking = Booking.objects.get(pk=resp.data["id"])
        self.assertIsNone(booking.customer)

    def test_validation_errors_return_400(self):
        url = reverse("booking-list-create")
        yesterday = (timezone.localdate() - timedelta(days=1)).isoformat()

        cases = [
            {"preferred_date": yesterday},
            {"vehicle_year": 1},
            {"phone_number": "12345"},
            {"zip_code": "1121"},
            {"requested_service": self.inactive_service.id},
            {"preferred_time": "25:99"},
            {"full_name": "A"},
            {"problem_description": "short"},
            {"service_address": "123"},
        ]
        for override in cases:
            cache.clear()
            with self.subTest(override=override):
                resp = self.client.post(url, self._valid_payload(**override), format="json")
                self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_permissions_and_customer_isolation(self):
        list_url = reverse("booking-list-create")
        my_url = reverse("customer-bookings")
        stats_url = reverse("booking-stats")

        # Customer A creates booking
        self.client.force_authenticate(user=self.customer_a)
        create_a = self.client.post(list_url, self._valid_payload(), format="json")
        self.assertEqual(create_a.status_code, status.HTTP_201_CREATED)
        booking_a_id = create_a.data["id"]

        # Customer A cannot access mechanic endpoints
        self.assertEqual(self.client.get(list_url).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get(stats_url).status_code, status.HTTP_403_FORBIDDEN)
        detail_url = reverse("booking-detail", kwargs={"pk": booking_a_id})
        self.assertEqual(self.client.get(detail_url).status_code, status.HTTP_403_FORBIDDEN)

        # Customer B only sees their own bookings
        self.client.force_authenticate(user=self.customer_b)
        b_my_resp = self.client.get(my_url)
        self.assertEqual(b_my_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(
            b_my_resp.data,
            {"count": 0, "next": None, "previous": None, "results": []},
        )

        # Mechanic cannot access customer-only my-bookings
        self.client.force_authenticate(user=self.mechanic)
        self.assertEqual(self.client.get(my_url).status_code, status.HTTP_403_FORBIDDEN)

        # Anonymous cannot list bookings, stats, or my-bookings
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get(list_url).status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.get(stats_url).status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.get(my_url).status_code, status.HTTP_401_UNAUTHORIZED)

    def test_allowed_and_forbidden_status_transitions(self):
        booking = Booking.objects.create(
            customer_name="Taylor Brooks",
            phone="7185550101",
            vehicle_make="Toyota",
            vehicle_model="RAV4",
            vehicle_year=2021,
            service=self.service,
            problem_description="Battery needs testing before trip.",
            service_address="120 Court St, Brooklyn",
            zip_code="11201",
            preferred_date=timezone.localdate() + timedelta(days=1),
            preferred_time="09:00",
        )
        detail_url = reverse("booking-detail", kwargs={"pk": booking.id})
        self.client.force_authenticate(user=self.mechanic)

        # Forbidden jump PENDING -> COMPLETED
        bad = self.client.patch(detail_url, {"status": Booking.Status.COMPLETED}, format="json")
        self.assertEqual(bad.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("status", bad.data)

        # Walk full allowed chain
        for next_status in [
            Booking.Status.CONFIRMED,
            Booking.Status.ON_THE_WAY,
            Booking.Status.IN_PROGRESS,
            Booking.Status.COMPLETED,
        ]:
            resp = self.client.patch(detail_url, {"status": next_status}, format="json")
            self.assertEqual(resp.status_code, status.HTTP_200_OK)
            self.assertEqual(resp.data["status"], next_status)

        # Forbidden terminal reversal COMPLETED -> PENDING
        rev = self.client.patch(detail_url, {"status": Booking.Status.PENDING}, format="json")
        self.assertEqual(rev.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(rev.data["status"], ["Cannot change from COMPLETED to PENDING."])

    def test_patch_rejects_unknown_fields(self):
        booking = Booking.objects.create(
            customer_name="Taylor Brooks",
            phone="7185550101",
            vehicle_make="Toyota",
            vehicle_model="Camry",
            vehicle_year=2019,
            service=self.service,
            problem_description="Check battery terminals please.",
            service_address="120 Court St, Brooklyn",
            zip_code="11201",
            preferred_date=timezone.localdate() + timedelta(days=1),
            preferred_time="09:00",
        )
        self.client.force_authenticate(user=self.mechanic)
        resp = self.client.patch(
            reverse("booking-detail", kwargs={"pk": booking.id}),
            {"full_name": "Should Fail"},
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("full_name", resp.data)

    def test_stats_counts_match_database(self):
        tomorrow = timezone.localdate() + timedelta(days=1)
        for idx, st in enumerate(
            [
                Booking.Status.PENDING,
                Booking.Status.PENDING,
                Booking.Status.CONFIRMED,
                Booking.Status.COMPLETED,
                Booking.Status.CANCELLED,
            ]
        ):
            Booking.objects.create(
                customer_name=f"User {idx}",
                phone=f"212555010{idx}",
                vehicle_make="Ford",
                vehicle_model="Focus",
                vehicle_year=2018,
                service=self.service,
                problem_description="Electrical checkup request.",
                service_address="100 Broadway, NY",
                zip_code="10005",
                preferred_date=tomorrow,
                preferred_time="10:00",
                status=st,
            )

        self.client.force_authenticate(user=self.mechanic)
        resp = self.client.get(reverse("booking-stats"))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(
            resp.data,
            {
                "total_bookings": 5,
                "pending_bookings": 2,
                "confirmed_bookings": 1,
                "on_the_way_bookings": 0,
                "in_progress_bookings": 0,
                "completed_jobs": 1,
                "cancelled_bookings": 1,
            },
        )

    def test_guest_create_booking_omits_admin_notes_and_rejects_injection(self):
        url = reverse("booking-list-create")
        resp = self.client.post(url, self._valid_payload(), format="json")
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertNotIn("admin_notes", resp.data)
        self.assertEqual(Booking.objects.count(), 1)

        forbidden_cases = [
            ("admin_notes", "Injected internal note"),
            ("status", Booking.Status.COMPLETED),
            ("customer", self.customer_a.id),
            ("reference_code", "NYC-FAKE"),
        ]
        for field, value in forbidden_cases:
            cache.clear()
            with self.subTest(field=field):
                bad = self.client.post(url, self._valid_payload(**{field: value}), format="json")
                self.assertEqual(bad.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn(field, bad.data)
                self.assertEqual(Booking.objects.count(), 1)

    def test_customer_cannot_see_or_inject_admin_notes(self):
        list_url = reverse("booking-list-create")
        my_url = reverse("customer-bookings")
        self.client.force_authenticate(user=self.customer_a)

        create_resp = self.client.post(list_url, self._valid_payload(), format="json")
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        self.assertNotIn("admin_notes", create_resp.data)

        booking = Booking.objects.get(pk=create_resp.data["id"])
        booking.admin_notes = "Internal mechanic note"
        booking.save(update_fields=["admin_notes"])

        # Customer booking list must never expose admin_notes
        my_resp = self.client.get(my_url)
        self.assertEqual(my_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(my_resp.data["count"], 1)
        self.assertEqual(len(my_resp.data["results"]), 1)
        self.assertNotIn("admin_notes", my_resp.data["results"][0])

        # Customer cannot access booking detail or patch admin_notes
        detail_url = reverse("booking-detail", kwargs={"pk": booking.id})
        detail_resp = self.client.get(detail_url)
        self.assertEqual(detail_resp.status_code, status.HTTP_403_FORBIDDEN)
        self.assertNotIn("admin_notes", detail_resp.data)

        patch_resp = self.client.patch(detail_url, {"admin_notes": "Hacked note"}, format="json")
        self.assertEqual(patch_resp.status_code, status.HTTP_403_FORBIDDEN)
        booking.refresh_from_db()
        self.assertEqual(booking.admin_notes, "Internal mechanic note")

        # Customer cannot inject admin_notes during booking creation
        cache.clear()
        inject_resp = self.client.post(
            list_url,
            self._valid_payload(admin_notes="Hacked note"),
            format="json",
        )
        self.assertEqual(inject_resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("admin_notes", inject_resp.data)
        self.assertEqual(Booking.objects.count(), 1)

    def test_guest_cannot_read_or_modify_admin_notes(self):
        booking = Booking.objects.create(
            customer_name="Alex Rivera",
            phone="2125550199",
            vehicle_make="Subaru",
            vehicle_model="Outback",
            vehicle_year=2022,
            service=self.service,
            problem_description="Brake squealing when stopping.",
            service_address="200 Mercer St, NY",
            zip_code="10012",
            preferred_date=timezone.localdate() + timedelta(days=1),
            preferred_time="11:00",
            admin_notes="Original internal note",
        )
        detail_url = reverse("booking-detail", kwargs={"pk": booking.id})

        get_resp = self.client.get(detail_url)
        self.assertEqual(get_resp.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertNotIn("admin_notes", get_resp.data)

        patch_resp = self.client.patch(detail_url, {"admin_notes": "Hacked note"}, format="json")
        self.assertEqual(patch_resp.status_code, status.HTTP_401_UNAUTHORIZED)
        booking.refresh_from_db()
        self.assertEqual(booking.admin_notes, "Original internal note")

    def test_mechanic_can_read_and_update_admin_notes(self):
        booking = Booking.objects.create(
            customer_name="Morgan Lee",
            phone="7185550188",
            vehicle_make="Mazda",
            vehicle_model="CX-5",
            vehicle_year=2021,
            service=self.service,
            problem_description="Battery check and voltage test.",
            service_address="88 Court St, Brooklyn",
            zip_code="11201",
            preferred_date=timezone.localdate() + timedelta(days=1),
            preferred_time="14:00",
            admin_notes="Bring ceramic pads",
        )
        list_url = reverse("booking-list-create")
        detail_url = reverse("booking-detail", kwargs={"pk": booking.id})
        self.client.force_authenticate(user=self.mechanic)

        list_resp = self.client.get(list_url)
        self.assertEqual(list_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(list_resp.data["count"], 1)
        self.assertEqual(list_resp.data["results"][0]["admin_notes"], "Bring ceramic pads")

        detail_resp = self.client.get(detail_url)
        self.assertEqual(detail_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(detail_resp.data["admin_notes"], "Bring ceramic pads")

        patch_resp = self.client.patch(
            detail_url,
            {"admin_notes": "Bring extra bolts"},
            format="json",
        )
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_resp.data["admin_notes"], "Bring extra bolts")
        booking.refresh_from_db()
        self.assertEqual(booking.admin_notes, "Bring extra bolts")

        cache.clear()
        create_resp = self.client.post(list_url, self._valid_payload(), format="json")
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(create_resp.data["admin_notes"], "")
        created_booking = Booking.objects.get(pk=create_resp.data["id"])
        self.assertIsNone(created_booking.customer)

    def _booking_kwargs(self, **overrides):
        data = {
            "customer_name": "Jordan Ellis",
            "phone": "2125550144",
            "vehicle_make": "Honda",
            "vehicle_model": "Civic",
            "vehicle_year": 2020,
            "service": self.service,
            "problem_description": "Car struggles to start in the morning.",
            "service_address": "412 Atlantic Ave, Brooklyn",
            "zip_code": "11217",
            "preferred_date": timezone.localdate() + timedelta(days=1),
            "preferred_time": "10:00",
        }
        data.update(overrides)
        return data

    def test_reference_codes_start_at_1001_and_advance_past_existing_codes(self):
        first = Booking.objects.create(**self._booking_kwargs())
        second = Booking.objects.create(**self._booking_kwargs())
        self.assertEqual(first.reference_code, "NYC-1001")
        self.assertEqual(second.reference_code, "NYC-1002")

        Booking.objects.create(**self._booking_kwargs(reference_code="NYC-5000"))
        Booking.objects.create(**self._booking_kwargs(reference_code="NYC-CUSTOM"))

        after_high = Booking.objects.create(**self._booking_kwargs())
        self.assertEqual(after_high.reference_code, "NYC-5001")

    def test_postgres_reference_code_uses_sequence_nextval(self):
        mock_cursor = MagicMock()
        mock_cursor.fetchone.return_value = (5001,)
        mock_cm = MagicMock()
        mock_cm.__enter__.return_value = mock_cursor
        mock_cm.__exit__.return_value = False
        mock_conn = SimpleNamespace(vendor="postgresql", cursor=lambda: mock_cm)

        with (
            patch("bookings.models.booking.connection", mock_conn),
            patch.object(Booking.objects, "filter") as mock_filter,
        ):
            code = Booking._next_reference_code()

        self.assertEqual(code, "NYC-5001")
        mock_cursor.execute.assert_called_once_with(
            "SELECT nextval(%s)", ["booking_reference_code_seq"]
        )
        mock_filter.assert_not_called()

    def test_unsupported_database_vendor_fails_loudly(self):
        mock_conn = SimpleNamespace(vendor="oracle")
        with patch("bookings.models.booking.connection", mock_conn):
            with self.assertRaises(NotSupportedError):
                Booking._next_reference_code()

    def test_save_retries_only_reference_code_unique_violations(self):
        original_save = models.Model.save

        # Single reference_code uniqueness collision retries and succeeds.
        attempts = 0

        def collide_once(instance, *args, **kwargs):
            nonlocal attempts
            attempts += 1
            if attempts == 1:
                raise IntegrityError("UNIQUE constraint failed: bookings_booking.reference_code")
            return original_save(instance, *args, **kwargs)

        with (
            patch.object(Booking, "_next_reference_code", side_effect=["NYC-1001", "NYC-1002"]),
            patch.object(models.Model, "save", side_effect=collide_once, autospec=True),
        ):
            booking = Booking.objects.create(**self._booking_kwargs())
        self.assertEqual(booking.reference_code, "NYC-1002")
        self.assertEqual(attempts, 2)

        # Unrelated SQLite NOT NULL IntegrityError must not be retried.
        with patch.object(
            models.Model,
            "save",
            side_effect=IntegrityError("NOT NULL constraint failed: bookings_booking.customer_name"),
        ) as mock_save:
            with self.assertRaises(IntegrityError):
                Booking.objects.create(**self._booking_kwargs())
            self.assertEqual(mock_save.call_count, 1)

        class FakePgError(Exception):
            def __init__(self, sqlstate, diag=None):
                super().__init__(f"pg error {sqlstate}")
                self.sqlstate = sqlstate
                self.diag = diag

        # Unrelated PostgreSQL FK violation (SQLSTATE 23503) must not be retried.
        fk_err = IntegrityError("foreign key violation")
        fk_err.__cause__ = FakePgError(sqlstate="23503", diag=None)
        with patch.object(models.Model, "save", side_effect=fk_err) as mock_save:
            with self.assertRaises(IntegrityError):
                Booking.objects.create(**self._booking_kwargs())
            self.assertEqual(mock_save.call_count, 1)

        # Persistent PostgreSQL reference_code unique violation (23505) stops at max_attempts=5.
        unique_err = IntegrityError("duplicate key value violates unique constraint")
        unique_err.__cause__ = FakePgError(
            sqlstate="23505",
            diag=SimpleNamespace(
                column_name=None,
                constraint_name="bookings_booking_reference_code_key",
            ),
        )
        with (
            patch.object(Booking, "_next_reference_code", return_value="NYC-9999"),
            patch.object(models.Model, "save", side_effect=unique_err) as mock_save,
        ):
            with self.assertRaises(IntegrityError):
                Booking.objects.create(**self._booking_kwargs())
            self.assertEqual(mock_save.call_count, 5)

    def test_sequence_migration_postgres_sql_and_sqlite_noop(self):
        migration = import_module("bookings.migrations.0003_booking_reference_code_sequence")
        apps_mock = MagicMock()
        apps_mock.get_model.return_value = Booking

        # SQLite must be a complete no-op.
        sqlite_cursor = MagicMock()
        sqlite_cm = MagicMock()
        sqlite_cm.__enter__.return_value = sqlite_cursor
        sqlite_cm.__exit__.return_value = False
        sqlite_editor = SimpleNamespace(
            connection=SimpleNamespace(
                vendor="sqlite",
                cursor=lambda: sqlite_cm,
            )
        )
        migration.create_and_seed_booking_reference_sequence(apps_mock, sqlite_editor)
        migration.drop_booking_reference_sequence(apps_mock, sqlite_editor)
        sqlite_cursor.execute.assert_not_called()

        # PostgreSQL creates sequence, seeds past existing max with is_called=true, and drops on reverse.
        pg_cursor = MagicMock()
        pg_cm = MagicMock()
        pg_cm.__enter__.return_value = pg_cursor
        pg_cm.__exit__.return_value = False
        pg_editor = SimpleNamespace(
            connection=SimpleNamespace(
                vendor="postgresql",
                ops=SimpleNamespace(quote_name=lambda name: f'"{name}"'),
                cursor=lambda: pg_cm,
            )
        )
        migration.create_and_seed_booking_reference_sequence(apps_mock, pg_editor)
        self.assertEqual(pg_cursor.execute.call_count, 2)
        create_sql = pg_cursor.execute.call_args_list[0].args[0]
        seed_sql = pg_cursor.execute.call_args_list[1].args[0]
        seed_params = pg_cursor.execute.call_args_list[1].args[1]
        self.assertIn("CREATE SEQUENCE IF NOT EXISTS booking_reference_code_seq", create_sql)
        self.assertIn("START WITH 1001", create_sql)
        self.assertIn("setval(", seed_sql)
        self.assertIn("GREATEST(", seed_sql)
        self.assertIn("1000", seed_sql)
        self.assertIn("true", seed_sql)
        self.assertNotIn("UPDATE ", seed_sql)
        self.assertEqual(seed_params, ["booking_reference_code_seq"])

        pg_cursor.execute.reset_mock()
        migration.drop_booking_reference_sequence(apps_mock, pg_editor)
        pg_cursor.execute.assert_called_once_with(
            "DROP SEQUENCE IF EXISTS booking_reference_code_seq"
        )

    def test_all_booking_creation_paths_produce_unique_nyc_codes(self):
        list_url = reverse("booking-list-create")
        codes = []

        # Guest create
        guest_resp = self.client.post(list_url, self._valid_payload(), format="json")
        self.assertEqual(guest_resp.status_code, status.HTTP_201_CREATED)
        codes.append(guest_resp.data["reference_code"])

        # Customer create
        cache.clear()
        self.client.force_authenticate(user=self.customer_a)
        cust_resp = self.client.post(list_url, self._valid_payload(), format="json")
        self.assertEqual(cust_resp.status_code, status.HTTP_201_CREATED)
        codes.append(cust_resp.data["reference_code"])

        # Mechanic create
        cache.clear()
        self.client.force_authenticate(user=self.mechanic)
        mech_resp = self.client.post(list_url, self._valid_payload(), format="json")
        self.assertEqual(mech_resp.status_code, status.HTTP_201_CREATED)
        codes.append(mech_resp.data["reference_code"])

        # Direct model create
        direct = Booking.objects.create(**self._booking_kwargs())
        codes.append(direct.reference_code)

        self.assertEqual(len(codes), len(set(codes)))
        for code in codes:
            self.assertRegex(code, r"^NYC-\d+$")

    def test_booking_meta_indexes_match_expected_strategy(self):
        indexes = {idx.name: idx.fields for idx in Booking._meta.indexes}
        self.assertEqual(
            indexes,
            {
                "booking_status_date_idx": ["status", "preferred_date"],
                "booking_pref_date_id_idx": ["-preferred_date", "-id"],
                "booking_created_at_idx": ["-created_at"],
            },
        )
        indexed_columns = {
            field.lstrip("-") for fields in indexes.values() for field in fields
        }
        self.assertNotIn("phone", indexed_columns)
        self.assertNotIn("reference_code", indexed_columns)
        self.assertNotIn("customer", indexed_columns)
        self.assertNotIn("service", indexed_columns)

    def test_booking_indexes_migration_is_additive_and_matches_model_meta(self):
        migration = import_module("bookings.migrations.0004_booking_query_indexes")
        self.assertEqual(
            migration.Migration.dependencies,
            [("bookings", "0003_booking_reference_code_sequence")],
        )
        ops = migration.Migration.operations
        self.assertEqual(len(ops), 3)
        for op in ops:
            self.assertIsInstance(op, migrations.AddIndex)
            self.assertEqual(op.model_name, "booking")

        migration_indexes = {op.index.name: op.index.fields for op in ops}
        meta_indexes = {idx.name: idx.fields for idx in Booking._meta.indexes}
        self.assertEqual(migration_indexes, meta_indexes)

    def test_admin_bookings_pagination_defaults_max_size_and_ordering(self):
        same_ts = timezone.now()
        created_ids = []
        for idx in range(25):
            booking = Booking.objects.create(
                **self._booking_kwargs(customer_name=f"Driver {idx}")
            )
            created_ids.append(booking.id)
        # Force identical created_at timestamps to verify deterministic -id tie-breaking.
        Booking.objects.filter(id__in=created_ids).update(created_at=same_ts)

        list_url = reverse("booking-list-create")
        self.client.force_authenticate(user=self.mechanic)

        page_1 = self.client.get(list_url)
        self.assertEqual(page_1.status_code, status.HTTP_200_OK)
        self.assertEqual(page_1.data["count"], 25)
        self.assertIsNotNone(page_1.data["next"])
        self.assertIsNone(page_1.data["previous"])
        self.assertEqual(len(page_1.data["results"]), 20)

        page_2 = self.client.get(list_url, {"page": 2})
        self.assertEqual(page_2.status_code, status.HTTP_200_OK)
        self.assertEqual(page_2.data["count"], 25)
        self.assertIsNone(page_2.data["next"])
        self.assertIsNotNone(page_2.data["previous"])
        self.assertEqual(len(page_2.data["results"]), 5)

        combined_ids = [
            row["id"] for row in page_1.data["results"] + page_2.data["results"]
        ]
        self.assertEqual(combined_ids, sorted(created_ids, reverse=True))

        # max_page_size=100 caps oversized page_size requests.
        capped = self.client.get(list_url, {"page_size": 250})
        self.assertEqual(capped.status_code, status.HTTP_200_OK)
        self.assertEqual(capped.data["count"], 25)
        self.assertEqual(len(capped.data["results"]), 25)

        # Out-of-range page returns 404.
        out_of_range = self.client.get(list_url, {"page": 99})
        self.assertEqual(out_of_range.status_code, status.HTTP_404_NOT_FOUND)

    def test_admin_bookings_pagination_with_filters_and_search(self):
        day_one = timezone.localdate() + timedelta(days=1)
        day_two = timezone.localdate() + timedelta(days=2)

        for idx in range(5):
            Booking.objects.create(
                **self._booking_kwargs(
                    customer_name=f"Alpha Fleet {idx}",
                    status=Booking.Status.PENDING,
                    preferred_date=day_one,
                )
            )
        for idx in range(3):
            Booking.objects.create(
                **self._booking_kwargs(
                    customer_name=f"Beta Driver {idx}",
                    status=Booking.Status.CONFIRMED,
                    preferred_date=day_two,
                )
            )

        list_url = reverse("booking-list-create")
        self.client.force_authenticate(user=self.mechanic)

        resp = self.client.get(
            list_url,
            {
                "status": Booking.Status.PENDING,
                "preferred_date": day_one.isoformat(),
                "search": "Alpha Fleet",
                "page": 1,
                "page_size": 2,
            },
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["count"], 5)
        self.assertEqual(len(resp.data["results"]), 2)
        self.assertIsNotNone(resp.data["next"])
        self.assertIsNone(resp.data["previous"])

        page_3 = self.client.get(
            list_url,
            {
                "status": Booking.Status.PENDING,
                "preferred_date": day_one.isoformat(),
                "search": "Alpha Fleet",
                "page": 3,
                "page_size": 2,
            },
        )
        self.assertEqual(page_3.status_code, status.HTTP_200_OK)
        self.assertEqual(page_3.data["count"], 5)
        self.assertEqual(len(page_3.data["results"]), 1)
        self.assertIsNone(page_3.data["next"])
        self.assertIsNotNone(page_3.data["previous"])

    def test_customer_bookings_pagination_and_isolation(self):
        for idx in range(12):
            Booking.objects.create(
                **self._booking_kwargs(
                    customer=self.customer_a,
                    customer_name=f"Cust A {idx}",
                )
            )
        for idx in range(2):
            Booking.objects.create(
                **self._booking_kwargs(
                    customer=self.customer_b,
                    customer_name=f"Cust B {idx}",
                )
            )

        my_url = reverse("customer-bookings")
        self.client.force_authenticate(user=self.customer_a)

        page_1 = self.client.get(my_url)
        self.assertEqual(page_1.status_code, status.HTTP_200_OK)
        self.assertEqual(page_1.data["count"], 12)
        self.assertEqual(len(page_1.data["results"]), 10)
        self.assertIsNotNone(page_1.data["next"])
        self.assertIsNone(page_1.data["previous"])

        page_2 = self.client.get(my_url, {"page": 2})
        self.assertEqual(page_2.status_code, status.HTTP_200_OK)
        self.assertEqual(page_2.data["count"], 12)
        self.assertEqual(len(page_2.data["results"]), 2)
        self.assertIsNone(page_2.data["next"])
        self.assertIsNotNone(page_2.data["previous"])

        # Customer A respects max_page_size=50 without leaking Customer B bookings.
        capped = self.client.get(my_url, {"page_size": 100})
        self.assertEqual(capped.status_code, status.HTTP_200_OK)
        self.assertEqual(capped.data["count"], 12)
        self.assertEqual(len(capped.data["results"]), 12)

        self.client.force_authenticate(user=self.customer_b)
        b_resp = self.client.get(my_url)
        self.assertEqual(b_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(b_resp.data["count"], 2)
        self.assertEqual(len(b_resp.data["results"]), 2)
        self.assertTrue(
            all(row["full_name"].startswith("Cust B") for row in b_resp.data["results"])
        )

    def test_non_list_booking_and_services_endpoints_remain_unpaginated(self):
        create_resp = self.client.post(
            reverse("booking-list-create"),
            self._valid_payload(),
            format="json",
        )
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        self.assertNotIn("results", create_resp.data)
        self.assertIn("reference_code", create_resp.data)

        self.client.force_authenticate(user=self.mechanic)
        detail_resp = self.client.get(
            reverse("booking-detail", kwargs={"pk": create_resp.data["id"]})
        )
        self.assertEqual(detail_resp.status_code, status.HTTP_200_OK)
        self.assertNotIn("results", detail_resp.data)
        self.assertEqual(detail_resp.data["id"], create_resp.data["id"])

        stats_resp = self.client.get(reverse("booking-stats"))
        self.assertEqual(stats_resp.status_code, status.HTTP_200_OK)
        self.assertNotIn("results", stats_resp.data)
        self.assertEqual(stats_resp.data["total_bookings"], 1)

        services_resp = self.client.get(reverse("service-list-create"))
        self.assertEqual(services_resp.status_code, status.HTTP_200_OK)
        self.assertIsInstance(services_resp.data, list)

    def test_admin_bookings_date_range_filter_inclusive_and_combined(self):
        base = timezone.localdate() + timedelta(days=1)
        d1 = base
        d2 = base + timedelta(days=1)
        d3 = base + timedelta(days=2)
        d4 = base + timedelta(days=5)

        b1 = Booking.objects.create(
            **self._booking_kwargs(
                customer_name="Range One",
                status=Booking.Status.PENDING,
                preferred_date=d1,
            )
        )
        b2 = Booking.objects.create(
            **self._booking_kwargs(
                customer_name="Range Two",
                status=Booking.Status.CONFIRMED,
                preferred_date=d2,
            )
        )
        b3 = Booking.objects.create(
            **self._booking_kwargs(
                customer_name="Range Three",
                status=Booking.Status.PENDING,
                preferred_date=d3,
            )
        )
        Booking.objects.create(
            **self._booking_kwargs(
                customer_name="Range Four",
                status=Booking.Status.PENDING,
                preferred_date=d4,
            )
        )

        list_url = reverse("booking-list-create")
        self.client.force_authenticate(user=self.mechanic)

        # Inclusive lower and upper bounds.
        in_range = self.client.get(
            list_url,
            {
                "preferred_date_after": d1.isoformat(),
                "preferred_date_before": d3.isoformat(),
            },
        )
        self.assertEqual(in_range.status_code, status.HTTP_200_OK)
        self.assertEqual(in_range.data["count"], 3)
        self.assertEqual(
            {row["id"] for row in in_range.data["results"]},
            {b1.id, b2.id, b3.id},
        )

        # Combined with status, search, and pagination.
        combined = self.client.get(
            list_url,
            {
                "preferred_date_after": d1.isoformat(),
                "preferred_date_before": d3.isoformat(),
                "status": Booking.Status.PENDING,
                "search": "Range",
                "page": 1,
                "page_size": 1,
            },
        )
        self.assertEqual(combined.status_code, status.HTTP_200_OK)
        self.assertEqual(combined.data["count"], 2)
        self.assertEqual(len(combined.data["results"]), 1)
        self.assertIsNotNone(combined.data["next"])
        self.assertIsNone(combined.data["previous"])

        # Absent range params return all bookings unchanged.
        unfiltered = self.client.get(list_url)
        self.assertEqual(unfiltered.status_code, status.HTTP_200_OK)
        self.assertEqual(unfiltered.data["count"], 4)

    def test_admin_bookings_invalid_date_range_params_return_400(self):
        list_url = reverse("booking-list-create")
        self.client.force_authenticate(user=self.mechanic)

        invalid_after = self.client.get(list_url, {"preferred_date_after": "not-a-date"})
        self.assertEqual(invalid_after.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("preferred_date_after", invalid_after.data)

        invalid_before = self.client.get(list_url, {"preferred_date_before": "2026-02-30"})
        self.assertEqual(invalid_before.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("preferred_date_before", invalid_before.data)

        inverted = self.client.get(
            list_url,
            {
                "preferred_date_after": "2026-12-31",
                "preferred_date_before": "2026-12-01",
            },
        )
        self.assertEqual(inverted.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("preferred_date_after", inverted.data)

    def test_idempotency_key_creates_once_replays_original_and_rejects_mismatch(self):
        url = reverse("booking-list-create")
        key_a = "idem-booking-key-0001"
        key_b = "idem-booking-key-0002"
        payload = self._valid_payload()

        first = self.client.post(
            url,
            payload,
            format="json",
            HTTP_IDEMPOTENCY_KEY=key_a,
        )
        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Booking.objects.count(), 1)
        self.assertEqual(BookingIdempotencyRecord.objects.count(), 1)

        record = BookingIdempotencyRecord.objects.get(key=key_a)
        self.assertEqual(record.booking_id, first.data["id"])
        self.assertEqual(len(record.request_hash), 64)
        self.assertNotIn(payload["full_name"], record.request_hash)
        self.assertNotIn(payload["phone_number"], record.request_hash)

        # Replay with same key and same payload returns original booking without duplicate.
        cache.clear()
        replay = self.client.post(
            url,
            payload,
            format="json",
            HTTP_IDEMPOTENCY_KEY=key_a,
        )
        self.assertEqual(replay.status_code, status.HTTP_200_OK)
        self.assertEqual(replay.data["id"], first.data["id"])
        self.assertEqual(replay.data["reference_code"], first.data["reference_code"])
        self.assertEqual(Booking.objects.count(), 1)
        self.assertEqual(BookingIdempotencyRecord.objects.count(), 1)

        # Same key with modified payload returns 409 Conflict.
        cache.clear()
        conflict = self.client.post(
            url,
            self._valid_payload(problem_description="Different issue description text."),
            format="json",
            HTTP_IDEMPOTENCY_KEY=key_a,
        )
        self.assertEqual(conflict.status_code, status.HTTP_409_CONFLICT)
        self.assertEqual(Booking.objects.count(), 1)

        # Same key presented by a different actor returns 409 Conflict (prevents leak).
        cache.clear()
        self.client.force_authenticate(user=self.customer_a)
        cross_actor = self.client.post(
            url,
            payload,
            format="json",
            HTTP_IDEMPOTENCY_KEY=key_a,
        )
        self.assertEqual(cross_actor.status_code, status.HTTP_409_CONFLICT)
        self.assertEqual(Booking.objects.count(), 1)

        # A new key creates a new booking even with the exact same date/time.
        cache.clear()
        self.client.force_authenticate(user=None)
        second = self.client.post(
            url,
            payload,
            format="json",
            HTTP_IDEMPOTENCY_KEY=key_b,
        )
        self.assertEqual(second.status_code, status.HTTP_201_CREATED)
        self.assertNotEqual(second.data["id"], first.data["id"])
        self.assertEqual(Booking.objects.count(), 2)
        self.assertEqual(BookingIdempotencyRecord.objects.count(), 2)

    def test_invalid_idempotency_key_header_returns_400(self):
        url = reverse("booking-list-create")
        resp = self.client.post(
            url,
            self._valid_payload(),
            format="json",
            HTTP_IDEMPOTENCY_KEY="bad key",
        )
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Booking.objects.count(), 0)

    def test_idempotency_unique_race_returns_winning_booking_and_reraises_other_errors(self):
        url = reverse("booking-list-create")
        key = "idem-race-key-0001"
        payload = self._valid_payload()
        winning_booking = Booking.objects.create(**self._booking_kwargs())

        # Create winning record before simulating a race during INSERT.
        from ..views.booking_views import compute_booking_request_hash

        serializer = BookingSerializer(data=payload)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        winning_hash = compute_booking_request_hash(serializer.validated_data, "guest")
        winning_record = BookingIdempotencyRecord.objects.create(
            key=key,
            request_hash=winning_hash,
            booking=winning_booking,
        )

        # First lookup misses (simulating race before winner committed),
        # INSERT hits unique constraint on key, post-rollback lookup returns winner.
        race_error = IntegrityError(
            "UNIQUE constraint failed: bookings_bookingidempotencyrecord.key"
        )
        with (
            patch(
                "bookings.views.booking_views.BookingIdempotencyRecord.objects.create",
                side_effect=race_error,
            ),
            patch(
                "bookings.views.booking_views.BookingIdempotencyRecord.objects.select_related"
            ) as mock_select_related,
        ):
            miss_qs = MagicMock()
            miss_qs.filter.return_value.first.return_value = None
            hit_qs = MagicMock()
            hit_qs.filter.return_value.first.return_value = winning_record
            mock_select_related.side_effect = [miss_qs, hit_qs]

            resp = self.client.post(
                url,
                payload,
                format="json",
                HTTP_IDEMPOTENCY_KEY=key,
            )

        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["id"], winning_booking.id)
        # Rolled-back atomic block must leave no orphan booking behind.
        self.assertEqual(Booking.objects.count(), 1)

        # Unrelated IntegrityError must not be swallowed.
        cache.clear()
        with (
            patch(
                "bookings.views.booking_views.BookingIdempotencyRecord.objects.create",
                side_effect=IntegrityError("NOT NULL constraint failed: bookings_booking.phone"),
            ),
            self.assertRaises(IntegrityError),
        ):
            self.client.post(
                url,
                payload,
                format="json",
                HTTP_IDEMPOTENCY_KEY="idem-other-error-0002",
            )

    def test_nyc_timezone_used_for_preferred_date_validation(self):
        # 2026-12-27 01:00 UTC is 2026-12-26 20:00 EST in America/New_York.
        instant_utc = datetime(2026, 12, 27, 1, 0, tzinfo=dt_timezone.utc)
        with patch("bookings.serializers.booking_serializer.timezone.now", return_value=instant_utc):
            accept_today = BookingSerializer(data=self._valid_payload(preferred_date="2026-12-26"))
            self.assertTrue(accept_today.is_valid(), accept_today.errors)

            reject_yesterday = BookingSerializer(
                data=self._valid_payload(preferred_date="2026-12-25")
            )
            self.assertFalse(reject_yesterday.is_valid())
            self.assertIn("preferred_date", reject_yesterday.errors)

            # Same NYC boundary rule applies to mechanic reschedule updates.
            existing = Booking.objects.create(
                **self._booking_kwargs(preferred_date=date(2026, 12, 28))
            )
            upd_today = BookingUpdateSerializer(
                existing, data={"preferred_date": "2026-12-26"}, partial=True
            )
            self.assertTrue(upd_today.is_valid(), upd_today.errors)

            upd_yesterday = BookingUpdateSerializer(
                existing, data={"preferred_date": "2026-12-25"}, partial=True
            )
            self.assertFalse(upd_yesterday.is_valid())
            self.assertIn("preferred_date", upd_yesterday.errors)

    def test_vehicle_make_and_phone_allowlist_validation(self):
        url = reverse("booking-list-create")
        invalid_cases = [
            {"vehicle_make": "A"},
            {"vehicle_make": " A "},
            {"phone_number": "212-555-ABCD"},
            {"phone_number": "212#555*0144"},
            {"phone_number": "123+4567890"},
            {"requested_service": self.inactive_service.id},
        ]
        for override in invalid_cases:
            cache.clear()
            with self.subTest(override=override):
                resp = self.client.post(url, self._valid_payload(**override), format="json")
                self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

        # Valid international phone numbers remain accepted.
        for valid_phone in ["+1 (212) 555-0144", "+44 20 7946 0958"]:
            cache.clear()
            with self.subTest(valid_phone=valid_phone):
                resp = self.client.post(
                    url, self._valid_payload(phone_number=valid_phone), format="json"
                )
                self.assertEqual(resp.status_code, status.HTTP_201_CREATED)

    def test_booking_detail_patch_uses_select_for_update(self):
        booking = Booking.objects.create(**self._booking_kwargs())
        detail_url = reverse("booking-detail", kwargs={"pk": booking.id})
        self.client.force_authenticate(user=self.mechanic)

        with patch.object(
            Booking.objects,
            "select_for_update",
            wraps=Booking.objects.select_for_update,
        ) as mock_lock:
            resp = self.client.patch(
                detail_url, {"status": Booking.Status.CONFIRMED}, format="json"
            )

        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["status"], Booking.Status.CONFIRMED)
        mock_lock.assert_called_once()

    def test_idempotency_migration_depends_on_0004(self):
        migration = import_module("bookings.migrations.0005_booking_idempotency_record")
        self.assertEqual(
            migration.Migration.dependencies,
            [("bookings", "0004_booking_query_indexes")],
        )
        self.assertEqual(len(migration.Migration.operations), 1)
        self.assertIsInstance(migration.Migration.operations[0], migrations.CreateModel)
        self.assertEqual(
            migration.Migration.operations[0].name,
            "BookingIdempotencyRecord",
        )
