# Sahyaadri Multispeciality Hospital — Deployment & Database Guide

## 1. Environment Variables
Configure the following variables in your production secrets / environment (see `.env.example`):

- `SQL_HOST`: Cloud SQL Auth Proxy socket path or PostgreSQL host.
- `SQL_DB_NAME`: PostgreSQL database name.
- `SQL_USER`: Application read/write PostgreSQL role used at runtime (`src/db/index.ts`).
- `SQL_PASSWORD`: Password for `SQL_USER`.
- `SQL_ADMIN_USER`: Schema migration PostgreSQL role used by Drizzle Kit (`src/db/drizzle.config.ts`).
- `SQL_ADMIN_PASSWORD`: Password for `SQL_ADMIN_USER`.
- `ADMIN_EMAIL`: Initial Google account email automatically assigned `super_admin` access on first sign-in to `/admin`.
- `APP_URL`: Public HTTPS origin URL used for `/sitemap.xml` and `/robots.txt`.
- `SUPABASE_URL`: Your Supabase project URL (e.g. `https://<project-id>.supabase.co`) for syncing online appointment bookings.
- `SUPABASE_SERVICE_ROLE_KEY`: Server-only Supabase secret key (`sb_secret_...` or `service_role`) enabling both new appointment sync and status updates.
- `SUPABASE_PUBLISHABLE_KEY`: Alternative publishable key (`sb_publishable_...`) for insert-only booking sync when an `INSERT` RLS policy is enabled (see `supabase-schema.sql`).

## 2. Database Schema & Migrations (PostgreSQL + Drizzle ORM)
The relational schema lives in `src/db/schema.ts` and defines 16 normalized tables with foreign keys, indexes, and a PostgreSQL partial unique index (`appointments_active_slot_idx`) on `(doctor_id, appointment_date, slot_time) WHERE status != 'cancelled'` to atomically prevent slot double-booking.

To push schema changes manually with Drizzle Kit:
```bash
npx drizzle-kit push --config=src/db/drizzle.config.ts
```

Initial departments, hospital settings, verified facility entries, and core services (including Gynecomastia Reduction under Surgery) seed lazily and idempotently on first API bootstrap (`src/db/seed.ts`).

## 3. Authentication & Staff Access
- Admin authentication uses Firebase Auth (`firebase-applet-config.json`) with server-side ID token verification via `firebase-admin` (`src/middleware/auth.ts`).
- New signed-in users default to `pending` unless their email matches `ADMIN_EMAIL` (or they are the first user in the database). Administrators can approve or modify staff roles (`staff`, `admin`, `super_admin`) from `/admin` -> **Website & Staff**.
- If you also wish to enable Email/Password sign-in and password reset emails, enable the **Email/Password** sign-in provider inside the Firebase Console Authentication settings.

## 4. Build & Production Start
```bash
npm install
npm run build
npm start
```
The Express server (`server.ts`) serves the built Vite SPA from `dist/` along with all `/api/*`, `/uploads/*`, `/robots.txt`, and `/sitemap.xml` routes on port `3000`.
