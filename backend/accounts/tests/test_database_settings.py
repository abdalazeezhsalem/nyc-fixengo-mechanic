from django.core.exceptions import ImproperlyConfigured
from django.test import SimpleTestCase

from config.settings import build_databases


class DatabaseSettingsTests(SimpleTestCase):
    def test_valid_postgresql_and_postgres_urls(self):
        for scheme, url, expected_port in [
            ("postgresql", "postgresql://appuser:apppass@db.example.net:5433/fixngo", "5433"),
            ("postgres", "postgres://appuser:apppass@db.example.net/fixngo", "5432"),
        ]:
            with self.subTest(scheme=scheme):
                cfg = build_databases(debug=False, database_url=url)["default"]
                self.assertEqual(cfg["ENGINE"], "django.db.backends.postgresql")
                self.assertEqual(cfg["NAME"], "fixngo")
                self.assertEqual(cfg["USER"], "appuser")
                self.assertEqual(cfg["PASSWORD"], "apppass")
                self.assertEqual(cfg["HOST"], "db.example.net")
                self.assertEqual(cfg["PORT"], expected_port)
                self.assertEqual(cfg["OPTIONS"], {"sslmode": "require"})

    def test_url_encoded_credentials_are_decoded(self):
        url = "postgresql://user%40org:p%40ss%3Aword%2F1%202@db.example.net:5432/mydb"
        cfg = build_databases(debug=False, database_url=url)["default"]

        self.assertEqual(cfg["USER"], "user@org")
        self.assertEqual(cfg["PASSWORD"], "p@ss:word/1 2")
        self.assertEqual(cfg["NAME"], "mydb")

    def test_fallback_to_individual_db_variables(self):
        cfg = build_databases(
            debug=True,
            database_url="",
            db_name="local_db",
            db_user="local_user",
            db_password="local_password",
            db_host="127.0.0.1",
            db_port="5434",
            conn_max_age=0,
            conn_health_checks=True,
        )["default"]

        self.assertEqual(cfg["ENGINE"], "django.db.backends.postgresql")
        self.assertEqual(cfg["NAME"], "local_db")
        self.assertEqual(cfg["USER"], "local_user")
        self.assertEqual(cfg["PASSWORD"], "local_password")
        self.assertEqual(cfg["HOST"], "127.0.0.1")
        self.assertEqual(cfg["PORT"], "5434")
        self.assertEqual(cfg["CONN_MAX_AGE"], 0)
        self.assertTrue(cfg["CONN_HEALTH_CHECKS"])
        self.assertNotIn("OPTIONS", cfg)

    def test_database_url_takes_precedence_over_individual_db_variables(self):
        cfg = build_databases(
            debug=False,
            database_url="postgresql://url_user:url_pass@url-host:6543/url_db?sslmode=require",
            db_name="fallback_db",
            db_user="fallback_user",
            db_password="fallback_password",
            db_host="fallback-host",
            db_port="5432",
        )["default"]

        self.assertEqual(cfg["NAME"], "url_db")
        self.assertEqual(cfg["USER"], "url_user")
        self.assertEqual(cfg["PASSWORD"], "url_pass")
        self.assertEqual(cfg["HOST"], "url-host")
        self.assertEqual(cfg["PORT"], "6543")

    def test_invalid_and_unsupported_urls_fail_safely_without_leaking_credentials(self):
        bad_urls = [
            "sqlite:///db.sqlite3",
            "mysql://user:super-secret@host:3306/db",
            "http://user:super-secret@host/db",
            "postgresql://user:super-secret@[invalid/db",
            "postgresql://user:super-secret@host:notaport/db",
            "postgresql://user:super-secret@/db",
            "postgresql://user:super-secret@host:5432/",
            "postgresql://user:super-secret@host:5432/db?sslmode=bogus",
        ]
        for url in bad_urls:
            with self.subTest(url=url[:28]):
                with self.assertRaises(ImproperlyConfigured) as ctx:
                    build_databases(debug=False, database_url=url)
                message = str(ctx.exception)
                self.assertNotIn("super-secret", message)
                self.assertNotIn(url, message)

    def test_production_ssl_precedence_and_validation(self):
        default_prod = build_databases(
            debug=False,
            database_url="postgresql://u:p@db.example.net:5432/prod",
        )["default"]
        self.assertEqual(default_prod["OPTIONS"], {"sslmode": "require"})

        url_ssl = build_databases(
            debug=False,
            database_url="postgresql://u:p@db.example.net:5432/prod?sslmode=verify-full",
        )["default"]
        self.assertEqual(url_ssl["OPTIONS"], {"sslmode": "verify-full"})

        override_ssl = build_databases(
            debug=False,
            database_url="postgresql://u:p@db.example.net:5432/prod?sslmode=prefer",
            db_sslmode="verify-ca",
        )["default"]
        self.assertEqual(override_ssl["OPTIONS"], {"sslmode": "verify-ca"})

        with self.assertRaises(ImproperlyConfigured) as ctx:
            build_databases(
                debug=False,
                database_url="postgresql://u:p@db.example.net:5432/prod",
                db_sslmode="super-secret-mode",
            )
        self.assertNotIn("super-secret-mode", str(ctx.exception))

    def test_development_defaults_do_not_force_ssl_unless_configured(self):
        plain_dev = build_databases(
            debug=True,
            database_url="postgresql://u:p@localhost:5432/dev",
        )["default"]
        self.assertNotIn("OPTIONS", plain_dev)

        explicit_dev = build_databases(
            debug=True,
            database_url="postgresql://u:p@localhost:5432/dev",
            db_sslmode="require",
        )["default"]
        self.assertEqual(explicit_dev["OPTIONS"], {"sslmode": "require"})

    def test_conn_max_age_and_health_checks_settings(self):
        pooled = build_databases(
            debug=False,
            database_url="postgresql://u:p@db.example.net:6543/postgres?sslmode=require",
            conn_max_age=0,
            conn_health_checks=False,
        )["default"]
        self.assertEqual(pooled["CONN_MAX_AGE"], 0)
        self.assertFalse(pooled["CONN_HEALTH_CHECKS"])

        persistent = build_databases(
            debug=False,
            database_url="postgresql://u:p@db.example.net:5432/postgres",
            conn_max_age=120,
            conn_health_checks=True,
        )["default"]
        self.assertEqual(persistent["CONN_MAX_AGE"], 120)
        self.assertTrue(persistent["CONN_HEALTH_CHECKS"])

        with self.assertRaises(ImproperlyConfigured):
            build_databases(
                debug=False,
                database_url="postgresql://u:p@db.example.net:5432/postgres",
                conn_max_age=-1,
            )

    def test_missing_database_config_never_falls_back_to_sqlite(self):
        with self.assertRaises(ImproperlyConfigured):
            build_databases(debug=False, database_url="", db_name="", db_user="u", db_password="p")
