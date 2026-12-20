"""
Test settings that run without PostgreSQL using in-memory SQLite and a fast password hasher.
"""

import os

os.environ.setdefault("SECRET_KEY", "test-only-insecure-secret-key-not-for-production")
os.environ.setdefault("DEBUG", "True")
os.environ.setdefault("DB_NAME", "test")
os.environ.setdefault("DB_USER", "test")
os.environ.setdefault("DB_PASSWORD", "test")

from .settings import *  # noqa: F403, E402

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}

PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",
]

ALLOWED_HOSTS = ["testserver"]

MAILERS = {
    "default": {
        "BACKEND": "django.core.mail.backends.locmem.EmailBackend",
    },
}
