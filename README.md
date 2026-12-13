# Evently — Event Ticket Booking System (TDD Kata)

A full-stack event ticket booking system built with test-driven development. A FastAPI and PostgreSQL backend exposes the REST API, and a React, TypeScript and Tailwind CSS single-page application consumes it.

Repository: https://github.com/raghuvendra34/event-ticket-booking-tdd

## Demo Video

<!-- After pushing this README, edit it on github.com and drag the demo .mp4 onto this line. GitHub will insert the player URL here. -->

## Live Demo

- Web app (Vercel): https://event-ticket-booking-tdd.vercel.app/
- API and Swagger docs (Render, Neon PostgreSQL): https://event-ticket-booking-tdd.onrender.com/docs

The backend runs on Render's free tier, so the first request after a period of inactivity can take about a minute while it wakes up.

## About the Project

Evently lets users browse upcoming events, search and filter them, book tickets, and cancel bookings before an event starts. Admins can create, update and delete events and add seats. The backend enforces the booking rules (unique event codes, ticket-count validation, no booking of past events, price snapshots, and one-time cancellation), and the frontend reflects them (a disabled Book button for sold-out or started events, and a Cancel button only where cancellation is allowed).

## Features

- **Authentication and roles:** registration and login, Argon2 password hashing, JWT bearer tokens, `USER` and `ADMIN` roles. An admin account is seeded on startup from environment variables.
- **Event discovery:** upcoming events only, category chips, debounced text search, and a Filters popover for date range and price range.
- **Booking:** ticket quantity picker bounded by seats available, atomic seat reservation (no overselling under concurrent requests), and a total price fixed at booking time.
- **My Bookings:** soonest event first, with status, countdown, event code and unit price. Cancel opens a confirmation dialog and returns the tickets to the event.
- **Admin console:** create, update and delete events (deletion is blocked while confirmed bookings exist) and add seats.

### API Endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/events` | Authenticated |
| GET | `/api/events/search` | Authenticated |
| POST | `/api/events` | Admin |
| PUT | `/api/events/:id` | Admin |
| DELETE | `/api/events/:id` | Admin |
| POST | `/api/events/:id/add-seats` | Admin |
| POST | `/api/events/:id/book` | Authenticated |
| GET | `/api/bookings/me` | Authenticated |
| POST | `/api/bookings/:id/cancel` | Booking owner |

Supporting endpoints (current user, event detail, admin bookings list, health check) are documented in the Swagger UI at `/docs`.

## Tech Stack

| Layer | Technologies |
|---|---|
| Backend | Python, FastAPI, SQLAlchemy 2, Pydantic v2, psycopg 3, PostgreSQL |
| Frontend | React, TypeScript, Vite, Tailwind CSS, Axios |
| Testing | Pytest and pytest-cov, Vitest and React Testing Library |
| Tooling | Docker Compose (local PostgreSQL), GitHub Actions |
| Hosting | Vercel (frontend), Render (backend), Neon (PostgreSQL) |

## Project Structure

```text
.
├── backend/
│   ├── app/
│   │   ├── api/        # route handlers and auth dependencies
│   │   ├── core/       # configuration and security
│   │   ├── db/         # database session
│   │   ├── domain/     # booking rules and domain exceptions
│   │   ├── models/     # SQLAlchemy models
│   │   └── schemas/    # Pydantic request and response models
│   └── tests/
│       ├── unit/
│       └── integration/
├── frontend/
│   └── src/
│       ├── api/        # typed API client
│       ├── components/
│       └── test/
├── docs/screenshots/
├── prompts/            # raw AI session exports
├── .github/workflows/  # CI
├── docker-compose.yml
└── .env.example
```

## Local Setup

### Prerequisites

Docker Desktop, Python (tested with 3.15), and Node.js 20 or later.

### 1. Database

```bash
cp .env.example .env
docker compose up -d
```

PostgreSQL runs on `localhost:5433`. On startup the backend creates the tables and seeds an admin account using `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`.

### 2. Backend

```bash
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt
backend/.venv/bin/uvicorn app.main:app --app-dir backend --reload
```

- API: http://127.0.0.1:8000
- Swagger docs: http://127.0.0.1:8000/docs

### 3. Frontend

```bash
npm --prefix frontend install
npm --prefix frontend run dev
```

- Web app: http://localhost:5173

Log in with the admin credentials from your `.env` to see the Admin tab, or register a normal user. Create a few events from the Admin console to populate the catalog.

## Environment Variables

| Variable | Used by | Purpose |
|---|---|---|
| `DATABASE_URL` | Backend | PostgreSQL connection string |
| `JWT_SECRET`, `JWT_ALGORITHM` | Backend | Token signing |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Backend | Seeded admin account |
| `CORS_ORIGINS` | Backend | Allowed frontend origins |
| `VITE_API_URL` | Frontend | Backend base URL (defaults to `http://localhost:8000`) |

Copy `.env.example` for local values. Never commit a real `.env`.

## Screenshots

| Authentication | Discover |
|---|---|
| ![Login and register](docs/screenshots/auth.png) | ![Upcoming events with category chips and search](docs/screenshots/discover.png) |

| Filters | My Bookings |
|---|---|
| ![Date and price range filters](docs/screenshots/filters.png) | ![Bookings shown as ticket stubs with a Cancel action](docs/screenshots/bookings.png) |

| Admin Console |
|---|
| ![Admin event management and seat addition](docs/screenshots/admin.png) |

## Test Report

Run the suites from the repository root:

```bash
backend/.venv/bin/pytest backend/tests -q --cov=backend/app --cov-report=term-missing
npm --prefix frontend test
npm --prefix frontend run build
```

| Suite | Runner | Result |
|---|---|---|
| Backend (unit and integration) | pytest, pytest-cov | 41 passed, 100% statement coverage |
| Frontend (component and integration) | Vitest, React Testing Library | 35 passed across 11 test files |

The saved output is in [`docs/test-report.txt`](docs/test-report.txt) (backend) and [`docs/frontend-test-report.txt`](docs/frontend-test-report.txt) (frontend). `npm run build` also runs the TypeScript type check.

## Development Process

- Commits follow `test:`, `feat:`, `refactor:`, `style:` and `chore:` prefixes. Backend rules were developed as failing-test then implementation pairs, and the history can be read as a red-green-refactor sequence.
- Some frontend UI work (the login screen and the styling passes) was drafted interface-first and then covered by tests, so those commits do not strictly follow red-green order. Styling-only changes are separate `style:` commits.
- GitHub's contributors panel may show an unrelated `ai` account. This happens because the assessment's example co-author address (`AI@users.noreply.github.com`) maps to that GitHub user. I kept the format the assessment specifies.

## My AI Usage

### Tools used

- **Google Gemini**
- **Claude**

### How I used them

- **Gemini:** drafted failing tests and minimal implementations for the backend rules and frontend components, helped debug failures, and drafted shell commands. I ran each change against the test suites, reviewed it, and committed it myself in small steps.
- **Claude:** used for heuristic reviews of my UI screenshots (contrast, hierarchy, states, consistency), for guidance on commit structure and trailers, and for reviewing this README against the assessment. It gave small illustrative snippets and shell or Git commands, but did not write the application code.
- Every commit where an AI tool helped carries a `Co-authored-by` trailer in the format the assessment specifies. All session logs are in [`prompts/`](prompts/), exported without editing, with one file per tool.

### Reflection

AI sped up boilerplate, edge-case test ideas (concurrent bookings, price snapshots, cancellation rules) and UI review. The main risk was accepting large generated pieces without understanding them. I kept the work in small test-first steps, ran `pytest`, `vitest`, the type check and the production build before each commit, and removed output that did not belong, such as stray tool artifacts in a generated README draft. I treated AI output as a draft to verify, not a result to trust, so that I can explain every part of the code.

## Deployment

The app is deployed as three managed services:

- **Frontend:** Vercel, built from the `frontend` directory (`npm run build`, output `dist`), with `VITE_API_URL` set to the Render API URL.
- **Backend:** Render web service running the FastAPI app, with `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `CORS_ORIGINS` (including the Vercel URL) set as environment variables.
- **Database:** Neon PostgreSQL, using its pooled connection string in `DATABASE_URL`.

No secrets are committed to the repository.