from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.test import SimpleTestCase

from config.settings import APP_LOGGERS, build_logging


class LoggingSettingsTests(SimpleTestCase):
    def test_production_logging_uses_console_stream_handler_and_info_default(self):
        config = build_logging(debug=False, log_level=None)

        self.assertFalse(config["disable_existing_loggers"])
        console = config["handlers"]["console"]
        self.assertEqual(console["class"], "logging.StreamHandler")

        fmt = config["formatters"][console["formatter"]]["format"]
        for field in ("asctime", "levelname", "name", "message"):
            self.assertIn(field, fmt)

        self.assertEqual(config["root"]["handlers"], ["console"])
        self.assertEqual(config["root"]["level"], "INFO")
        self.assertEqual(config["loggers"]["django"]["level"], "INFO")
        for app_name in APP_LOGGERS:
            logger_cfg = config["loggers"][app_name]
            self.assertEqual(logger_cfg["handlers"], ["console"])
            self.assertEqual(logger_cfg["level"], "INFO")

    def test_log_level_is_configurable_and_suppresses_sql_debug_spam(self):
        warning_cfg = build_logging(debug=False, log_level="warning")
        self.assertEqual(warning_cfg["root"]["level"], "WARNING")
        self.assertEqual(warning_cfg["loggers"]["django"]["level"], "WARNING")
        self.assertEqual(warning_cfg["loggers"]["accounts"]["level"], "WARNING")

        debug_cfg = build_logging(debug=True, log_level="DEBUG")
        self.assertEqual(debug_cfg["root"]["level"], "DEBUG")
        self.assertEqual(debug_cfg["loggers"]["django.db.backends"]["level"], "WARNING")
        self.assertEqual(debug_cfg["loggers"]["django.security"]["level"], "WARNING")
        self.assertEqual(debug_cfg["loggers"]["django.request"]["level"], "WARNING")

    def test_invalid_log_level_raises_without_echoing_value(self):
        bad_value = "SUPER_SECRET_INVALID_LEVEL"
        with self.assertRaises(ImproperlyConfigured) as ctx:
            build_logging(debug=False, log_level=bad_value)
        self.assertIn("DJANGO_LOG_LEVEL", str(ctx.exception))
        self.assertNotIn(bad_value, str(ctx.exception))

    def test_active_settings_logging_is_configured_for_console(self):
        self.assertEqual(
            settings.LOGGING["handlers"]["console"]["class"],
            "logging.StreamHandler",
        )
        self.assertFalse(settings.LOGGING["disable_existing_loggers"])
        self.assertEqual(
            settings.LOGGING["loggers"]["django.db.backends"]["level"],
            "WARNING",
        )
