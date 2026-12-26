# NYC Mobile Mechanic

Customer booking website and mechanic operations dashboard for a mobile automotive repair business serving New York City, paired with a standalone Django REST Framework backend in [`backend/`](./backend/README.md).

## Tech Stack

- **Frontend**: React 19, TypeScript (strict), Vite 8, Tailwind CSS 4, React Router 7, Axios
- **Backend**: Python 3.12+, Django 6.1, Django REST Framework, Simple JWT (rotation + blacklist), django-filter, drf-spectacular, PostgreSQL

## Getting Started (Frontend)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and choose a mode:
   - **Mock mode** (`VITE_USE_MOCK_API="true"`): uses `src/services/mockAdapter.ts` backed by `localStorage` with `/admin` open for UI preview.
   - **Live Django mode** (`VITE_USE_MOCK_API="false"`): connects to `VITE_API_BASE_URL` (default `http://127.0.0.1:8000/api`) with JWT auth required for `/admin`.
3. Start the dev server on port 3000:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start Vite on `http://localhost:3000`
- `npm run lint` — Type-check with `tsc --noEmit`
- `npm test` — Run unit tests (`tsx --test "src/**/*.test.ts"`)
- `npm run build` — Production build to `dist/`
- `npm run check` — Run type-check, unit tests, and production build
- `npm run clean` — Remove `dist/`

## CORS Origin

In live mode, the Django backend allows `http://localhost:3000` and `http://127.0.0.1:3000` by default via `CORS_ALLOWED_ORIGINS`.

## Backend Documentation

See [`backend/README.md`](./backend/README.md) for backend setup, environment variables, migrations, API endpoints, and test commands.

## Deployment (Vercel + Render + Supabase PostgreSQL)

Architecture:

`React + Vercel → Django REST API + Render → Supabase PostgreSQL` (with a separate managed Redis service required when `DEBUG=False`).

### Frontend — Vercel

- **Framework Preset:** Vite (`npm run build`, output directory `dist`).
- **SPA Routing:** `vercel.json` rewrites all routes to `/index.html` so React Router paths work after page refresh.
- **Required Production Environment Variables (no secrets in `VITE_*`):**
  - `VITE_API_BASE_URL` — Full HTTPS URL of the Render Django API ending in `/api` (no trailing slash), e.g. `https://<your-backend>.onrender.com/api`
  - `VITE_USE_MOCK_API` — Must be `false` in production (enforced by `src/services/config.ts`)

### Backend — Render

- Blueprint configuration is provided in [`render.yaml`](./render.yaml) (`rootDir: backend`, Python `3.12.9`, Gunicorn, WhiteNoise static collection, and health check `/api/health/`).
- Database: **Supabase PostgreSQL Session Pooler** (port `5432`) via `DATABASE_URL` with `?sslmode=require`, `DB_CONN_MAX_AGE=0`, `DB_CONN_HEALTH_CHECKS=True`, and `DB_SSLMODE=require`.
- Cache/Throttling: `REDIS_URL` is **required** when `DEBUG=False` (supports `redis://` and TLS `rediss://`; `LocMemCache` is never used in production).
- API docs (`/api/schema/`, `/api/docs/`) are restricted to authenticated `MECHANIC` users when `DEBUG=False`.
- After the first deploy (or via Render Shell / paid `preDeployCommand`), run `python manage.py migrate` and create the initial mechanic user with `python manage.py createsuperuser`. Schedule `python manage.py flushexpiredtokens` once daily.
- See [`backend/README.md`](./backend/README.md) for the complete list of required and optional backend environment variables.

