from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.test import SimpleTestCase

from config.settings import build_caches


class CacheSettingsTests(SimpleTestCase):
    def test_debug_mode_uses_locmem_cache(self):
        caches = build_caches(debug=True, redis_url="")
        self.assertEqual(
            caches["default"]["BACKEND"],
            "django.core.cache.backends.locmem.LocMemCache",
        )
        self.assertEqual(
            settings.CACHES["default"]["BACKEND"],
            "django.core.cache.backends.locmem.LocMemCache",
        )

    def test_production_mode_with_redis_url_uses_redis_cache(self):
        for url in [
            "redis://redis.internal:6379/0",
            "rediss://:placeholder-pass@redis.internal:6380/1",
        ]:
            with self.subTest(scheme=url.split("://", 1)[0]):
                caches = build_caches(debug=False, redis_url=url)
                default = caches["default"]
                self.assertEqual(
                    default["BACKEND"],
                    "django.core.cache.backends.redis.RedisCache",
                )
                self.assertEqual(default["LOCATION"], url)
                self.assertEqual(default["OPTIONS"]["socket_connect_timeout"], 5)
                self.assertEqual(default["OPTIONS"]["socket_timeout"], 5)

    def test_production_mode_without_redis_url_raises_clear_error(self):
        for missing in [None, "", "   "]:
            with self.subTest(redis_url=repr(missing)):
                with self.assertRaises(ImproperlyConfigured) as ctx:
                    build_caches(debug=False, redis_url=missing)
                self.assertIn("REDIS_URL", str(ctx.exception))

    def test_production_mode_with_invalid_scheme_does_not_leak_credentials(self):
        bad_url = "http://user:super-secret-value@bad-host:6379/0"
        with self.assertRaises(ImproperlyConfigured) as ctx:
            build_caches(debug=False, redis_url=bad_url)
        self.assertIn("REDIS_URL", str(ctx.exception))
        self.assertNotIn("super-secret-value", str(ctx.exception))
        self.assertNotIn(bad_url, str(ctx.exception))

    def test_throttle_classes_and_rates_unchanged(self):
        self.assertEqual(
            settings.REST_FRAMEWORK["DEFAULT_THROTTLE_CLASSES"],
            [
                "rest_framework.throttling.AnonRateThrottle",
                "rest_framework.throttling.UserRateThrottle",
                "rest_framework.throttling.ScopedRateThrottle",
            ],
        )
        self.assertEqual(
            settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"],
            {
                "anon": "30/min",
                "user": "120/min",
                "login": "5/min",
                "register": "5/hour",
                "booking_create": "10/hour",
                "review_create": "5/hour",
            },
        )
