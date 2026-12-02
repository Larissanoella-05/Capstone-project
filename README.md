# Umuriro Response

A web and Android app for reporting electricity faults and getting a technician to the door faster.
Final-year capstone for **Ndera Sector, Gasabo District, Kigali**.

|                             |                                                                        |
| --------------------------- | ---------------------------------------------------------------------- |
| **Live app**                | https://capstone-project-six-inky.vercel.app                           |
| **Live API (health check)** | https://capstone-project-as2y.onrender.com/api/health                  |
| **Repository**              | https://github.com/Larissanoella-05/Capstone-project.git               |
| **Walkthrough video**       | https://www.youtube.com/watch?v=cLlBRwPkJnk                            |
| **Technical report (PDF)**  | [docs/Umuriro-technical-report.pdf](docs/Umuriro-technical-report.pdf) |

> The API runs on Render's free tier and sleeps after about 15 minutes. If sign-in is slow, open the
> health-check link first and wait up to a minute.

## Overview

When the power goes out, people phone the utility and describe where they live, and the technician often has to
call back to find the house. Umuriro Response keeps every fault in one shared, located record:

**Customer reports → Coordinator assigns a technician → Technician updates the status → Customer follows it.**

Statuses are `Reported → Assigned → On the Way → Arrived → Working → Resolved`, each time-stamped so response
times can be measured. Changes show up for every role within seconds (polling).

| Role                    | Does                                                                                 | Where        |
| ----------------------- | ------------------------------------------------------------------------------------ | ------------ |
| **Anyone, no account**  | Reports a fault with a phone number, place and photo; gets an SMS link to follow it  | Web          |
| **Customer**            | Registers, signs in by email or phone, reports and tracks faults, gets notifications | Web, Android |
| **Service Coordinator** | Sees all faults, assigns the nearest free technician, reads the analytics            | Web          |
| **Technician**          | Sees assigned jobs, navigates, updates the status, records the fix, shares location  | Web, Android |

SMS goes out through an Android phone running a gateway app ([docs/SMS_GATEWAY.md](docs/SMS_GATEWAY.md)). It
has been tested on a real phone in a local run; the deployed app only logs texts.

## Problem statement

Electricity customers in Rwanda mostly report faults by telephone, and the technician who responds must then find
the premises. In Kigali people give directions by landmarks, not street addresses, so a report may not locate the
fault well enough to act on, and the customer cannot see whether anyone is on the way. No published study joined
the customer's report, the service location, technician assignment and status tracking in one workflow.

## Objectives

1. Examine how fault locations are reported, how technicians reach fault sites and how customers get progress
   updates in Ndera Sector.
2. Build a location-based system that records each report against a service location, guides the technician to it
   on a map and shows the customer the status.
3. Evaluate its speed, location accuracy and ease of use.

## Main features

- Report a fault with or without an account, with GPS or a written place and an optional photo.
- **Duplicate aggregation:** reports of an outage or low voltage that are close in place and time are suggested as
  one incident (a shared transformer, for example). A coordinator confirms or separates them; nothing is merged
  automatically.
- **Verification and priority:** automatic checks flag a doubtful report (no map point, imprecise or out-of-area
  location, repeat reporter, empty "Other"). A flagged report needs a coordinator to verify or reject it before a
  technician is sent; an unflagged one is dispatched at once. Incident priority comes from the fault type, the
  number of customers affected and the waiting time.
- Ranked technician assignment (availability, distance, workload) with protection against double assignment and
  stale updates.
- Time-stamped status workflow, live tracking on a map, in-app, push and SMS notifications, analytics.
- English and Kinyarwanda on the web and Android apps, from one shared set of translations in `shared/`.

## Architecture

```text
Web app (React, Vite)  ──┐
                         ├── REST + JWT ──> Express API ──> Prisma ──> PostgreSQL
Android app (Expo)     ──┘                       │
                                                 └── after commit: Expo push, SMS gateway
```

One API and one database serve both apps. Inside the API, `routes` handle HTTP, `services` hold the business rules
and database access, and `domain` holds pure rules that need no database (status machine, technician ranking,
incident matching, report validation, priority scoring). Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Technical requirements

| Need                | Version                                                                           |
| ------------------- | --------------------------------------------------------------------------------- |
| Node.js / npm       | 20 or newer (CI uses 20; developed on 24)                                         |
| PostgreSQL          | 14 or newer (CI uses 16; developed on 18)                                         |
| Git                 | Any recent version. On Windows use Git Bash and keep the project outside OneDrive |
| Web app             | React 19.3, Vite 8, Tailwind CSS 4.3, React Router, Leaflet, Recharts             |
| API                 | Express 4.22, Prisma 6.19, Zod, JWT + bcrypt                                      |
| Android app         | Expo SDK 58, React Native 0.88, Expo Router, MapLibre                             |
| Browser             | A current Chrome, Edge, Firefox or Safari                                         |
| Hardware (optional) | An Android phone for the app (tested on Android 11); one with a SIM for real SMS  |

Android builds run in Expo's cloud (EAS), so Android Studio is not needed. No paid map or SMS keys are needed.

## Installation

```bash
git clone https://github.com/Larissanoella-05/Capstone-project.git
cd Capstone-project
(cd backend && npm ci)
(cd frontend && npm ci)

psql -U postgres -c "CREATE DATABASE umuriro;"
cp backend/.env.example backend/.env       # set DATABASE_URL and JWT_SECRET
cp frontend/.env.example frontend/.env

cd backend
npx prisma migrate dev
npm run db:seed
npm run dev                                # API on http://localhost:4000
```

In a second terminal: `cd frontend && npm run dev`, then open http://localhost:5173. The API health check
(http://localhost:4000/api/health) should say `"database":"connected"`.

**Demo accounts** (password `demo1234`; set `VITE_DEMO_LOGIN=true` in `frontend/.env` for a role picker):
`aline@demo.rw` (customer), `jeanclaude@demo.rw` (technician), `grace@demo.rw` (coordinator).
New customers can register at `/register`.

**Seed data** (`npm run db:seed`) wipes the tables and inserts invented Ndera Sector data, including an outage incident with three grouped reports, one report waiting for a grouping decision and one flagged report, for the coordinator demo. **Migrations:** `npx prisma
migrate dev` (development) or `npx prisma migrate deploy` (production); never edit an applied migration.

**Android app:** needs a development build, not Expo Go. See [docs/MOBILE.md](docs/MOBILE.md).
All environment variables are in [docs/SETUP.md](docs/SETUP.md).

## Repository structure

```text
backend/            Express API
  prisma/             schema.prisma, migrations, seed
  src/routes/         HTTP only
  src/services/       business logic and database access
  src/domain/         pure rules (status machine, ranking, incident matching, validation, priority)
  src/validators/     Zod request schemas
  tests/              unit and integration tests
frontend/           React web app for all three roles
  src/pages/          one folder per role, plus public pages
  src/lib/            pure, unit-tested helpers
shared/             Kinyarwanda translations and i18n helpers, used by both apps
mobile/             Expo Android app (customers, technicians)
  app/                Expo Router screens
  src/                components, context, API client
docs/               architecture, setup, testing, report, plans
.github/workflows/  CI (lint, format, type-check, tests, builds)
```

## Tests

```bash
npm run check                                # repo root: lint, format, type-check, all unit tests
npm --prefix backend run test:integration    # API + PostgreSQL, needs a separate test database
```

On 1 December 2026: 610 unit tests (backend 256, frontend 177, mobile 177) and 159 backend integration tests
passed, plus a load test and device checks. CI runs the checks on every pull request. Details and results:
[docs/TESTING.md](docs/TESTING.md).

The integration tests wipe their database, so they refuse to run unless `TEST_DATABASE_URL` is a **separate local**
database. Create it once, apply the migrations, then run the tests:

```bash
psql -U postgres -c "CREATE DATABASE umuriro_test;"
(cd backend && DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/umuriro_test?schema=public" npx prisma migrate deploy)
export TEST_DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/umuriro_test?schema=public"
npm --prefix backend run test:integration
```

## API and authentication

Every route is under `/api`. A person signs in with `POST /auth/login` (email or phone, plus password) and sends the
returned token as `Authorization: Bearer <token>`. The token carries one of three roles, and each route checks it.

| Route                                              | Who                     | Purpose                                        |
| -------------------------------------------------- | ----------------------- | ---------------------------------------------- |
| `POST /auth/register`, `POST /auth/login`          | public                  | Create a customer; sign in                     |
| `POST /public/faults`, `GET /public/faults/:token` | public (rate limited)   | Guest report and private tracking link         |
| `GET/POST /faults`, `GET /faults/:id`              | signed in (scoped)      | List, report (customer), detail                |
| `POST /faults/:id/verify`                          | Coordinator             | Verify, ask for information or reject a report |
| `POST /faults/:id/incident-match`                  | Coordinator             | Confirm or dismiss a suggested incident        |
| `GET /incidents`                                   | Coordinator             | Open incidents, most urgent first              |
| `POST /faults/:id/assign`                          | Coordinator             | Assign a technician                            |
| `PATCH /faults/:id/status`, `PATCH /faults/:id`    | Technician, Coordinator | Move the status; change priority               |
| `GET /technicians?faultId=`                        | Coordinator             | Technicians ranked for a fault                 |
| `GET /stats/overview`, `GET /stats/analytics`      | Coordinator             | Dashboard and response-time analytics          |

The full endpoint list is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Errors always look like
`{ "error": { "message": "...", "details": [...] } }`.

## Deployment

Vercel (web app), Render (API) and Neon (PostgreSQL), all on free plans. Steps and variables:
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Run `npx prisma migrate deploy` before a new API version serves traffic,
because the incident and verification columns are new.

## Troubleshooting

- **"Blocked by CORS policy":** `CORS_ORIGIN` must match the site's origin exactly, with no path or trailing slash.
- **Sign-in fails or is slow:** open `/api/health`. If it does not say `"database":"connected"`, check `DATABASE_URL`.
  On the free Render plan the first request after a pause can take up to a minute.
- **`prisma migrate` cannot connect:** PostgreSQL is not running or the password in `DATABASE_URL` is wrong.
- **Integration tests stop at once:** that is the safety guard; point `TEST_DATABASE_URL` at a separate local database.
- **Android build cannot find the translations:** the app imports `../shared`; build from a full clone of the repository.
- More: [docs/SETUP.md](docs/SETUP.md).

## Known limitations

- Texts are sent for real only when an Android phone with a SIM runs the gateway app; the deployed API only logs them
  ([docs/SMS_GATEWAY.md](docs/SMS_GATEWAY.md)). There is no delivery status or retry.
- Incident matching uses straight-line distance and a fixed radius and time window (300 m, 4 hours). Closeness
  suggests one cause but does not prove it, so a coordinator decides. It has been tested with invented data only.
- The verification flags are rules, not a trained model, and have not been tested against real false reports.
- Technician positions are simulated on the web; photos are stored in the database; updates are polled.
- No administrator area (accounts and locations come from the seed script); the proposed pilot with REG has not run.

## Documentation

| Document                                               | Contents                                                   |
| ------------------------------------------------------ | ---------------------------------------------------------- |
| [docs/TECHNICAL_REPORT.md](docs/TECHNICAL_REPORT.md)   | Report source: scope, functionality, testing, code quality |
| [docs/SCOPE_ALIGNMENT.md](docs/SCOPE_ALIGNMENT.md)     | Planned vs. built, requirement by requirement              |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)           | System design, endpoints, data model                       |
| [docs/SETUP.md](docs/SETUP.md)                         | Environment variables and troubleshooting                  |
| [docs/MOBILE.md](docs/MOBILE.md)                       | Building the Android app, push notifications               |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)               | Vercel, Render and Neon                                    |
| [docs/TESTING.md](docs/TESTING.md)                     | Test approach and results                                  |
| [docs/SMS_GATEWAY.md](docs/SMS_GATEWAY.md)             | Real SMS through an Android phone                          |
| [docs/FEEDBACK_RESPONSE.md](docs/FEEDBACK_RESPONSE.md) | How each panel and assessor comment was addressed          |
| [docs/VIDEO_OUTLINE.md](docs/VIDEO_OUTLINE.md)         | Outline for the updated walkthrough video                  |
