# NYC Mobile Mechanic — Backend (Django REST Framework)

Standalone Django 6.1 + DRF + Simple JWT + PostgreSQL backend conforming to the shared `/api` contract.

## Apps

- `accounts` — Custom `User` model (`CUSTOMER` / `MECHANIC`), case-insensitive unique email constraint, JWT login/refresh with rotation and blacklisting, customer registration, and `/auth/me/`
- `services` — Automotive service catalog (`GET` public, `POST`/`PATCH`/`DELETE` mechanic only, `409` when referenced by bookings)
- `bookings` — Booking creation (public, throttled), mechanic CRUD with `status` transition state machine and `reference_code` generation, aggregate stats, and customer-only history
- `customers` — Mechanic-only customer directory derived from bookings grouped by normalized phone digits
- `settings_app` — Singleton `BusinessSettings` and read-only published `Testimonial` records

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and configure (never commit secrets):

### Required in Production (`DEBUG=False`)
- `SECRET_KEY` — Long random Django secret key
- `DEBUG` — Set to `False` in production
- `ALLOWED_HOSTS` — Comma-separated hostnames (e.g., `<service>.onrender.com`)
- `CORS_ALLOWED_ORIGINS` — Comma-separated HTTPS frontend origins (e.g., `https://<app>.vercel.app`)
- `CSRF_TRUSTED_ORIGINS` — Comma-separated HTTPS backend/custom origins
- `DATABASE_URL` — PostgreSQL URL (recommended for Supabase Session Pooler on port `5432` with `?sslmode=require` and URL-encoded password); takes precedence over `DB_*`
- `REDIS_URL` — Managed Redis URL (`redis://` or TLS `rediss://`) required for shared DRF throttling cache (`LocMemCache` is disallowed when `DEBUG=False`)

### Database Tuning & Security Defaults
- `DB_CONN_MAX_AGE` — Default `0` in dev, `60` in prod (`0` recommended with Supabase Pooler / multi-worker deployments)
- `DB_CONN_HEALTH_CHECKS` — Default `True`
- `DB_SSLMODE` — Precedence: `DB_SSLMODE` > `DATABASE_URL ?sslmode=` > `require` when `DEBUG=False`
- `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` — Fallback only when `DATABASE_URL` is empty
- `SECURE_PROXY_SSL_HEADER_ENABLED`, `SECURE_SSL_REDIRECT`, `SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE`, `SECURE_HSTS_SECONDS`, `SECURE_HSTS_INCLUDE_SUBDOMAINS`, `SECURE_HSTS_PRELOAD`, `SECURE_CONTENT_TYPE_NOSNIFF`
- `DJANGO_LOG_LEVEL` — `DEBUG`, `INFO`, `WARNING`, `ERROR`, or `CRITICAL` (default `INFO`)

### Optional in Production (SMTP Email via Django 6.1 `MAILERS`)
- `DEFAULT_FROM_EMAIL`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `EMAIL_USE_TLS`, `EMAIL_USE_SSL`

## Render Deployment

A ready-to-use Blueprint is provided in [`../render.yaml`](../render.yaml):

- **Root Directory:** `backend`
- **Python Version:** `3.12.9`
- **Build Command:** `pip install -r requirements.txt && python manage.py collectstatic --noinput`
- **Start Command:** `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --timeout 60 --access-logfile - --error-logfile -`
- **Health Check Path:** `/api/health/` (returns `200 {"status": "ok"}` or `503 {"status": "unavailable"}`; exempted from `SECURE_SSL_REDIRECT` for internal platform probes)
- **Migrations:** Run `python manage.py migrate` via `preDeployCommand` (paid plans) or Render Shell before serving traffic. Never auto-run migrations inside `startCommand` on every restart.


## Local Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser  # Requires email; assigns role=MECHANIC
python manage.py runserver 8000
```

> **Before migrating an existing database:** ensure no users have empty or case-insensitively duplicate emails. Migration `accounts.0002_user_email_unique_ci` fails loudly with the offending rows instead of modifying data.

## REST API Contract (`/api`)

### Auth
- `POST /api/auth/token/` — Mechanic login (`{email, password}` → `{access, refresh}`)
- `POST /api/auth/login/` — Deprecated alias for `/api/auth/token/`
- `POST /api/auth/token/refresh/` — Refresh access token with rotation + blacklist
- `POST /api/auth/register/` — Customer registration
- `POST /api/auth/customer/login/` — Customer login
- `GET /api/auth/me/` — Current authenticated user profile

### Services
- `GET /api/services/?is_active=true` — Public list (plain array)
- `POST /api/services/` — Mechanic create
- `GET /api/services/{id}/` — Public retrieve
- `PATCH /api/services/{id}/` — Mechanic update
- `DELETE /api/services/{id}/` — Mechanic delete (`409` if referenced by bookings)

### Bookings
- `POST /api/bookings/` — Public create (throttled `10/hour`; attaches customer only if authenticated as `CUSTOMER`; returns single booking object)
- `GET /api/bookings/` — Mechanic paginated list (`status`, `search`, `preferred_date`, `preferred_date_after`, `preferred_date_before`, `page`, `page_size`; inclusive date range; default `20`, max `100`; returns `{count, next, previous, results}` ordered by `-created_at, -id`)
- `GET /api/bookings/{id}/` — Mechanic retrieve (single booking object)
- `PATCH /api/bookings/{id}/` — Mechanic update (`status`, `admin_notes`, `preferred_date`, `preferred_time` only)
- `DELETE /api/bookings/{id}/` — Mechanic delete
- `GET /api/bookings/stats/` — Mechanic aggregate counts (single object)
- `GET /api/bookings/my-bookings/` — Authenticated customer's paginated own bookings (`page`, `page_size`; default `10`, max `50`; returns `{count, next, previous, results}` ordered by `-created_at, -id`)

### Customers, Settings & Testimonials
- `GET /api/customers/` — Mechanic-only directory grouped by normalized phone digits
- `GET /api/settings/` — Public singleton business settings
- `PATCH /api/settings/` — Mechanic update business settings
- `GET /api/testimonials/` — Public list of published testimonials

### OpenAPI Documentation
- `GET /api/schema/` — OpenAPI schema
- `GET /api/docs/` — Swagger UI

## Scheduled Maintenance (Expired JWT Cleanup)

Because `rest_framework_simplejwt.token_blacklist` is enabled with refresh token rotation and blacklisting, expired records accumulate over time in the `OutstandingToken` and `BlacklistedToken` tables.

Schedule SimpleJWT's official management command to run **once daily** inside the Django backend environment:

```bash
python manage.py flushexpiredtokens
```

- **Production database & environment:** Execute the job with the same Python virtual environment and production environment variables used by the web service (including `SECRET_KEY`, `DB_*`, and `REDIS_URL` when `DEBUG=False`) so it targets the production PostgreSQL database without hardcoding or exposing secrets.
- **Safe for active sessions:** `flushexpiredtokens` only deletes outstanding tokens whose expiration time (`expires_at`) has already passed (along with their linked blacklist entries). Valid, unexpired refresh tokens—and unexpired blacklisted tokens that must still be rejected—are left intact.
- **Prerequisite:** Ensure `token_blacklist` migrations have been applied in production via `python manage.py migrate`.

Example daily cron entry (03:00 UTC), replacing placeholders with your server paths:

```cron
0 3 * * * cd /path/to/backend && /path/to/venv/bin/python manage.py flushexpiredtokens
```

If your hosting platform provides a built-in scheduled task or cron job feature instead of a system crontab, configure it to run `/path/to/venv/bin/python manage.py flushexpiredtokens` (or `python manage.py flushexpiredtokens` inside your backend container) once per day.

## Checks & Tests

```bash
python manage.py makemigrations --check
python manage.py test --settings=config.settings_test
DEBUG=False python manage.py check --deploy
python manage.py spectacular --validate --file /dev/null
```
