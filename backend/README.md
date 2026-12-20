# NYC Mobile Mechanic — Backend Architecture Plan (Django REST Framework)

> **Status:** Not yet implemented. The React frontend currently runs against a client-side mock adapter (`src/services/mockAdapter.ts`) when `VITE_USE_MOCK_API="true"`. No Express/Node.js backend or Firebase/Supabase database is used for application logic.

## Planned Directory Layout

When separating into a full repository (`nyc-mobile-mechanic/`), move the React app into `frontend/` and initialize this standalone Django project inside `backend/`:

```text
nyc-mobile-mechanic/
├── frontend/                   # This React + TypeScript + Vite + Tailwind app
└── backend/                    # Standalone Django REST Framework project
    ├── config/
    │   ├── settings/
    │   │   ├── base.py
    │   │   ├── local.py
    │   │   └── production.py
    │   ├── urls.py             # /api/, /api/auth/, /api/schema/, /api/docs/
    │   └── wsgi.py
    ├── apps/
    │   ├── accounts/           # Custom User model & Simple JWT views
    │   ├── bookings/           # Booking model, status transitions, django-filter
    │   ├── services/           # Automotive service catalog CRUD
    │   ├── customers/          # Customer directory & vehicle history
    │   └── settings_app/       # Editable business contact details & hours
    ├── manage.py
    ├── requirements.txt
    └── .env.example
```

## Required Python Packages

```text
Django>=5.1,<6.0
djangorestframework>=3.15
djangorestframework-simplejwt>=5.3
django-cors-headers>=4.4
django-filter>=24.3
drf-spectacular>=0.27
psycopg[binary]>=3.2
python-dotenv>=1.0
```

## Planned REST API Contract

### Authentication (Simple JWT)
- `POST /api/auth/token/` — Obtain access & refresh tokens
- `POST /api/auth/token/refresh/` — Refresh expired access token

### Public Endpoints
- `GET /api/services/?is_active=true` — List active automotive services
- `GET /api/settings/` — Retrieve public business contact placeholders & hours
- `GET /api/testimonials/` — Retrieve verified published customer reviews
- `POST /api/bookings/` — Submit a new mobile service booking request

### Admin Endpoints (JWT Required: `Authorization: Bearer <access_token>`)
- `GET /api/bookings/` — Paginated/filterable booking list (`status`, `search`, `preferred_date`, `zip_code`)
- `GET /api/bookings/{id}/` — Retrieve single booking detail
- `PATCH /api/bookings/{id}/` — Update booking status or admin notes
- `DELETE /api/bookings/{id}/` — Remove a booking record
- `GET /api/bookings/stats/` — Aggregate counts (Total, Pending, Confirmed, Completed)
- `GET /api/customers/` — Customer directory with booking counts
- `GET /api/customers/{id}/` — Customer detail and booking history
- `POST /api/services/` — Create service catalog item
- `PATCH /api/services/{id}/` — Edit or toggle service availability
- `DELETE /api/services/{id}/` — Delete service catalog item
- `PATCH /api/settings/` — Update business contact info and hours

### OpenAPI / Swagger Docs
- `GET /api/schema/` — OpenAPI 3.0 schema (`drf-spectacular`)
- `GET /api/docs/` — Swagger UI

## Local Setup Next Steps

1. Create a virtual environment and install dependencies:
   ```bash
   python -m venv .venv && source .venv/bin/activate
   pip install -r requirements.txt
   ```
2. Configure PostgreSQL and `.env` (`DATABASE_URL`, `DJANGO_SECRET_KEY`, `CORS_ALLOWED_ORIGINS=http://localhost:3000`).
3. Run migrations and create an admin superuser:
   ```bash
   python manage.py migrate
   python manage.py createsuperuser
   python manage.py runserver 8000
   ```
4. Update frontend `.env`:
   ```env
   VITE_API_BASE_URL="http://127.0.0.1:8000/api"
   VITE_USE_MOCK_API="false"
   ```
