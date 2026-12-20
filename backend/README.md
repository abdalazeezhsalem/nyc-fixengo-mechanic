# NYC Mobile Mechanic — Backend (Django REST Framework)

Standalone Django 6.1 + DRF + Simple JWT + PostgreSQL backend conforming to the shared `/api` contract.

## Apps

- `accounts` — Custom `User` model (`CUSTOMER` / `MECHANIC`), case-insensitive unique email constraint, JWT login/refresh with rotation and blacklisting, customer registration, and `/auth/me/`
- `services` — Automotive service catalog (`GET` public, `POST`/`PATCH`/`DELETE` mechanic only, `409` when referenced by bookings)
- `bookings` — Booking creation (public, throttled), mechanic CRUD with `status` transition state machine and `reference_code` generation, aggregate stats, and customer-only history
- `customers` — Mechanic-only customer directory derived from bookings grouped by normalized phone digits
- `settings_app` — Singleton `BusinessSettings` and read-only published `Testimonial` records

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and configure:

- `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `SECURE_PROXY_SSL_HEADER_ENABLED`
- `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`
- `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `EMAIL_USE_TLS`, `EMAIL_USE_SSL`, `DEFAULT_FROM_EMAIL` (used when `DEBUG=False` via Django 6.1 `MAILERS`)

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
- `POST /api/bookings/` — Public create (throttled `10/hour`; attaches customer only if authenticated as `CUSTOMER`)
- `GET /api/bookings/` — Mechanic list (`status`, `search`, `preferred_date`; plain array)
- `GET /api/bookings/{id}/` — Mechanic retrieve
- `PATCH /api/bookings/{id}/` — Mechanic update (`status`, `admin_notes`, `preferred_date`, `preferred_time` only)
- `DELETE /api/bookings/{id}/` — Mechanic delete
- `GET /api/bookings/stats/` — Mechanic aggregate counts
- `GET /api/bookings/my-bookings/` — Authenticated customer's own bookings

### Customers, Settings & Testimonials
- `GET /api/customers/` — Mechanic-only directory grouped by normalized phone digits
- `GET /api/settings/` — Public singleton business settings
- `PATCH /api/settings/` — Mechanic update business settings
- `GET /api/testimonials/` — Public list of published testimonials

### OpenAPI Documentation
- `GET /api/schema/` — OpenAPI schema
- `GET /api/docs/` — Swagger UI

## Checks & Tests

```bash
python manage.py makemigrations --check
python manage.py test --settings=config.settings_test
DEBUG=False python manage.py check --deploy
python manage.py spectacular --validate --file /dev/null
```
