"""
Django settings for NYC Mobile Mechanic backend.
"""

from datetime import timedelta
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

from corsheaders.defaults import default_headers
from decouple import Csv, config
from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = config("SECRET_KEY")

DEBUG = config("DEBUG", default=False, cast=bool)

ALLOWED_HOSTS = config(
    "ALLOWED_HOSTS",
    default="localhost,127.0.0.1",
    cast=Csv(),
)

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Third-party apps
    "rest_framework",
    "rest_framework_simplejwt.token_blacklist",
    "corsheaders",
    "django_filters",
    "drf_spectacular",
    # Local apps
    "accounts",
    "services",
    "bookings",
    "customers",
    "settings_app",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

SUPPORTED_DB_SCHEMES = {"postgres", "postgresql"}
VALID_PG_SSLMODES = {
    "disable",
    "allow",
    "prefer",
    "require",
    "verify-ca",
    "verify-full",
}


def build_databases(
    *,
    debug: bool,
    database_url: str | None = None,
    db_name: str | None = None,
    db_user: str | None = None,
    db_password: str | None = None,
    db_host: str = "localhost",
    db_port: str | int = "5432",
    conn_max_age: int = 60,
    conn_health_checks: bool = True,
    db_sslmode: str | None = None,
) -> dict:
    """Return the Django DATABASES mapping for PostgreSQL without leaking credentials."""
    if conn_max_age < 0:
        raise ImproperlyConfigured("DB_CONN_MAX_AGE must be zero or a positive integer.")

    cleaned_url = (database_url or "").strip()
    url_sslmode = ""

    if cleaned_url:
        try:
            parsed = urlsplit(cleaned_url)
        except ValueError:
            raise ImproperlyConfigured(
                "DATABASE_URL is not a valid PostgreSQL URL."
            ) from None

        if parsed.scheme.lower() not in SUPPORTED_DB_SCHEMES:
            raise ImproperlyConfigured(
                "DATABASE_URL must use a postgres:// or postgresql:// scheme."
            )

        try:
            port = parsed.port
        except ValueError:
            raise ImproperlyConfigured(
                "DATABASE_URL contains an invalid port number."
            ) from None

        hostname = parsed.hostname
        if not hostname:
            raise ImproperlyConfigured(
                "DATABASE_URL must include a valid database hostname."
            )

        name = unquote(parsed.path.lstrip("/"))
        if not name:
            raise ImproperlyConfigured(
                "DATABASE_URL must include a database name."
            )

        user = unquote(parsed.username) if parsed.username is not None else ""
        password = unquote(parsed.password) if parsed.password is not None else ""
        host = hostname
        resolved_port = str(port) if port is not None else "5432"

        raw_query_sslmode = parse_qs(parsed.query).get("sslmode", [""])[0].strip().lower()
        if raw_query_sslmode:
            if raw_query_sslmode not in VALID_PG_SSLMODES:
                raise ImproperlyConfigured(
                    "DATABASE_URL contains an invalid sslmode parameter."
                )
            url_sslmode = raw_query_sslmode
    else:
        if not (db_name and db_name.strip()):
            raise ImproperlyConfigured(
                "Either DATABASE_URL or DB_NAME must be configured for PostgreSQL."
            )
        if db_user is None or not str(db_user).strip():
            raise ImproperlyConfigured(
                "DB_USER must be configured when DATABASE_URL is not set."
            )
        if db_password is None:
            raise ImproperlyConfigured(
                "DB_PASSWORD must be configured when DATABASE_URL is not set."
            )

        name = db_name.strip()
        user = str(db_user)
        password = str(db_password)
        host = (db_host or "localhost").strip() or "localhost"
        resolved_port = str(db_port).strip() or "5432"
        if not resolved_port.isdigit() or not (1 <= int(resolved_port) <= 65535):
            raise ImproperlyConfigured("DB_PORT must be a valid TCP port (1-65535).")

    # SSL mode precedence: DB_SSLMODE > DATABASE_URL ?sslmode= > "require" when DEBUG=False.
    cleaned_sslmode = (db_sslmode or "").strip().lower()
    if cleaned_sslmode:
        if cleaned_sslmode not in VALID_PG_SSLMODES:
            raise ImproperlyConfigured(
                "DB_SSLMODE must be one of: disable, allow, prefer, require, verify-ca, verify-full."
            )
        sslmode = cleaned_sslmode
    elif url_sslmode:
        sslmode = url_sslmode
    elif not debug:
        sslmode = "require"
    else:
        sslmode = ""

    db_config: dict = {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": name,
        "USER": user,
        "PASSWORD": password,
        "HOST": host,
        "PORT": resolved_port,
        "CONN_MAX_AGE": conn_max_age,
        "CONN_HEALTH_CHECKS": conn_health_checks,
    }
    if sslmode:
        db_config["OPTIONS"] = {"sslmode": sslmode}

    return {"default": db_config}


DATABASE_URL = config("DATABASE_URL", default="")
DB_CONN_MAX_AGE = config("DB_CONN_MAX_AGE", default=0 if DEBUG else 60, cast=int)
DB_CONN_HEALTH_CHECKS = config("DB_CONN_HEALTH_CHECKS", default=True, cast=bool)
DB_SSLMODE = config("DB_SSLMODE", default="")

DATABASES = build_databases(
    debug=DEBUG,
    database_url=DATABASE_URL,
    db_name=config("DB_NAME", default=""),
    db_user=config("DB_USER", default=""),
    db_password=config("DB_PASSWORD", default=""),
    db_host=config("DB_HOST", default="localhost"),
    db_port=config("DB_PORT", default="5432"),
    conn_max_age=DB_CONN_MAX_AGE,
    conn_health_checks=DB_CONN_HEALTH_CHECKS,
    db_sslmode=DB_SSLMODE,
)


def build_caches(*, debug: bool, redis_url: str | None) -> dict:
    """Return the Django CACHES mapping for the active environment."""
    if debug:
        return {
            "default": {
                "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
            }
        }

    cleaned_redis_url = (redis_url or "").strip()
    if not cleaned_redis_url:
        raise ImproperlyConfigured(
            "REDIS_URL must be set when DEBUG=False so throttling uses a shared Redis cache."
        )

    if not cleaned_redis_url.startswith(("redis://", "rediss://", "unix://")):
        raise ImproperlyConfigured(
            "REDIS_URL must start with redis://, rediss://, or unix://."
        )

    return {
        "default": {
            "BACKEND": "django.core.cache.backends.redis.RedisCache",
            "LOCATION": cleaned_redis_url,
            "OPTIONS": {
                "socket_connect_timeout": 5,
                "socket_timeout": 5,
            },
        }
    }


REDIS_URL = config("REDIS_URL", default="")
CACHES = build_caches(debug=DEBUG, redis_url=REDIS_URL)

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": (
            "django.contrib.staticfiles.storage.StaticFilesStorage"
            if DEBUG
            else "whitenoise.storage.CompressedManifestStaticFilesStorage"
        ),
    },
}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Email configuration (Django 6.1 MAILERS format to avoid mail.E001 on check --deploy)
DEFAULT_FROM_EMAIL = config("DEFAULT_FROM_EMAIL", default="noreply@your-domain.example")

if DEBUG:
    MAILERS = {
        "default": {
            "BACKEND": "django.core.mail.backends.console.EmailBackend",
        },
    }
else:
    MAILERS = {
        "default": {
            "BACKEND": "django.core.mail.backends.smtp.EmailBackend",
            "OPTIONS": {
                "host": config("EMAIL_HOST", default="localhost"),
                "port": config("EMAIL_PORT", default=587, cast=int),
                "username": config("EMAIL_HOST_USER", default=""),
                "password": config("EMAIL_HOST_PASSWORD", default=""),
                "use_tls": config("EMAIL_USE_TLS", default=True, cast=bool),
                "use_ssl": config("EMAIL_USE_SSL", default=False, cast=bool),
            },
        },
    }

AUTH_USER_MODEL = "accounts.User"

CORS_ALLOWED_ORIGINS = config(
    "CORS_ALLOWED_ORIGINS",
    default="http://localhost:3000,http://127.0.0.1:3000",
    cast=Csv(),
)

CORS_ALLOW_HEADERS = (
    *default_headers,
    "idempotency-key",
)

CSRF_TRUSTED_ORIGINS = config(
    "CSRF_TRUSTED_ORIGINS",
    default="",
    cast=lambda value: [origin.strip() for origin in Csv()(value) if origin.strip()],
)

if not DEBUG:
    # Enable behind reverse proxies (e.g., Render/Railway) that terminate TLS and
    # forward X-Forwarded-Proto: https, preventing SECURE_SSL_REDIRECT loops.
    if config("SECURE_PROXY_SSL_HEADER_ENABLED", default=True, cast=bool):
        SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = config("SECURE_SSL_REDIRECT", default=True, cast=bool)
    # Allow internal platform HTTP health probes to reach /api/health/ without a 301 redirect.
    SECURE_REDIRECT_EXEMPT = [r"^api/health/$"]
    SESSION_COOKIE_SECURE = config("SESSION_COOKIE_SECURE", default=True, cast=bool)
    CSRF_COOKIE_SECURE = config("CSRF_COOKIE_SECURE", default=True, cast=bool)
    SECURE_HSTS_SECONDS = config("SECURE_HSTS_SECONDS", default=31536000, cast=int)
    SECURE_HSTS_INCLUDE_SUBDOMAINS = config(
        "SECURE_HSTS_INCLUDE_SUBDOMAINS", default=True, cast=bool
    )
    SECURE_HSTS_PRELOAD = config("SECURE_HSTS_PRELOAD", default=False, cast=bool)
    SECURE_CONTENT_TYPE_NOSNIFF = config(
        "SECURE_CONTENT_TYPE_NOSNIFF", default=True, cast=bool
    )

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_FILTER_BACKENDS": [
        "django_filters.rest_framework.DjangoFilterBackend",
    ],
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
        "rest_framework.throttling.ScopedRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": "30/min",
        "user": "120/min",
        "login": "5/min",
        "register": "5/hour",
        "booking_create": "10/hour",
        "review_create": "5/hour",
    },
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
}

SPECTACULAR_SETTINGS = {
    "TITLE": "NYC Mobile Mechanic API",
    "DESCRIPTION": "API documentation for the NYC Mobile Mechanic platform.",
    "VERSION": "1.0.0",
    "COMPONENT_SPLIT_REQUEST": True,
}

VALID_LOG_LEVELS = {"DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"}
APP_LOGGERS = ("config", "accounts", "services", "bookings", "customers", "settings_app")


def build_logging(*, debug: bool, log_level: str | None = None) -> dict:
    """Return a console-only Django LOGGING config safe for container platforms."""
    raw_level = (log_level or "").strip().upper()
    if not raw_level:
        effective_level = "INFO"
    elif raw_level not in VALID_LOG_LEVELS:
        raise ImproperlyConfigured(
            "DJANGO_LOG_LEVEL must be one of: DEBUG, INFO, WARNING, ERROR, CRITICAL."
        )
    else:
        effective_level = raw_level

    app_logger_config = {
        name: {
            "handlers": ["console"],
            "level": effective_level,
            "propagate": False,
        }
        for name in APP_LOGGERS
    }

    return {
        "version": 1,
        "disable_existing_loggers": False,
        "formatters": {
            "standard": {
                "format": "%(asctime)s [%(levelname)s] %(name)s: %(message)s",
                "datefmt": "%Y-%m-%d %H:%M:%S%z",
            },
        },
        "handlers": {
            "console": {
                "class": "logging.StreamHandler",
                "formatter": "standard",
            },
        },
        "root": {
            "handlers": ["console"],
            "level": effective_level,
        },
        "loggers": {
            "django": {
                "handlers": ["console"],
                "level": effective_level,
                "propagate": False,
            },
            "django.request": {
                "handlers": ["console"],
                "level": "WARNING",
                "propagate": False,
            },
            "django.security": {
                "handlers": ["console"],
                "level": "WARNING",
                "propagate": False,
            },
            # Suppress noisy SQL query logs even when DJANGO_LOG_LEVEL=DEBUG.
            "django.db.backends": {
                "handlers": ["console"],
                "level": "WARNING",
                "propagate": False,
            },
            **app_logger_config,
        },
    }


DJANGO_LOG_LEVEL = config("DJANGO_LOG_LEVEL", default="INFO")
LOGGING = build_logging(debug=DEBUG, log_level=DJANGO_LOG_LEVEL)

# Optional Supabase Storage configuration for mechanic repair gallery photos.
SUPABASE_URL = config("SUPABASE_URL", default="")
SUPABASE_SERVICE_ROLE_KEY = config("SUPABASE_SERVICE_ROLE_KEY", default="")
SUPABASE_STORAGE_BUCKET = config("SUPABASE_STORAGE_BUCKET", default="repair-photos")

# Optional OAuth settings for customer Google (Gmail) and Facebook sign-in.
GOOGLE_CLIENT_ID = config("GOOGLE_CLIENT_ID", default="")
FACEBOOK_APP_ID = config("FACEBOOK_APP_ID", default="")
FACEBOOK_APP_SECRET = config("FACEBOOK_APP_SECRET", default="")

# Optional WhatsApp notifications for new bookings (Twilio or CallMeBot).
TWILIO_ACCOUNT_SID = config("TWILIO_ACCOUNT_SID", default="")
TWILIO_AUTH_TOKEN = config("TWILIO_AUTH_TOKEN", default="")
TWILIO_WHATSAPP_FROM = config("TWILIO_WHATSAPP_FROM", default="whatsapp:+14155238886")
TWILIO_WHATSAPP_TO = config("TWILIO_WHATSAPP_TO", default="")
TWILIO_WHATSAPP_CUSTOMER_FROM = config("TWILIO_WHATSAPP_CUSTOMER_FROM", default="")
TWILIO_WHATSAPP_CUSTOMER_CONTENT_SID = config("TWILIO_WHATSAPP_CUSTOMER_CONTENT_SID", default="")
META_WHATSAPP_TOKEN = config("META_WHATSAPP_TOKEN", default="")
META_WHATSAPP_PHONE_NUMBER_ID = config("META_WHATSAPP_PHONE_NUMBER_ID", default="")
META_WHATSAPP_TEMPLATE_NAME = config("META_WHATSAPP_TEMPLATE_NAME", default="")
META_WHATSAPP_TEMPLATE_LANG = config("META_WHATSAPP_TEMPLATE_LANG", default="en_US")
WHATSAPP_NOTIFY_PHONE = config("WHATSAPP_NOTIFY_PHONE", default="")
CALLMEBOT_API_KEY = config("CALLMEBOT_API_KEY", default="")

# Optional n8n Webhook automation for booking events (booking.created / booking.status_changed).
N8N_WEBHOOK_URL = config("N8N_WEBHOOK_URL", default="")
N8N_WEBHOOK_SECRET = config("N8N_WEBHOOK_SECRET", default="")