<div align="center">

<img src="docs/assets/haven-banner.svg" alt="Haven — AI-assisted accident detection & emergency response" width="100%">

<br><br>

**From impact to hospital dispatch in seconds — even when the user can't reach their phone.**

<p align="center">
  <img alt="Expo SDK 54" src="https://img.shields.io/badge/Expo-SDK_54-000020?style=for-the-badge&logo=expo&logoColor=white">
  <img alt="React Native 0.81" src="https://img.shields.io/badge/React_Native-0.81-20232A?style=for-the-badge&logo=react&logoColor=61DAFB">
  <img alt="Node.js 18+" src="https://img.shields.io/badge/Node.js-18+-333333?style=for-the-badge&logo=nodedotjs&logoColor=white">
  <img alt="Express 4" src="https://img.shields.io/badge/Express-4-333333?style=for-the-badge&logo=express&logoColor=white">
</p>
<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres-333333?style=for-the-badge&logo=supabase&logoColor=3ECF8E">
  <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Auth_+_FCM-333333?style=for-the-badge&logo=firebase&logoColor=FFCA28">
  <img alt="Status" src="https://img.shields.io/badge/status-active_development-informational?style=for-the-badge">
</p>

</div>

Haven is a mobile-first, AI-assisted **accident detection and emergency response platform**. It continuously monitors device sensor data to detect vehicular or physical accidents, automatically captures audio/video evidence, and dispatches multi-channel alerts to emergency contacts and nearby hospitals — all within seconds of an incident, and **without requiring the user to be conscious or able to interact with their phone**.

<div align="center">

**&lt;30s** to alert &nbsp;·&nbsp; **Zero-touch** evidence capture &nbsp;·&nbsp; **&lt;60s** to hospital &nbsp;·&nbsp; **Graceful** degradation

</div>

---

## Table of Contents

<table>
<tr>
<td valign="top">

- [Why Haven](#why-haven)
- [Architecture](#architecture)
- [How Detection Flows](#how-detection-flows)
- [Repository Layout](#repository-layout)
- [Tech Stack](#tech-stack)

</td>
<td valign="top">

- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [API Overview](#api-overview)
- [Data Model](#data-model)

</td>
<td valign="top">

- [Testing](#testing)
- [Documentation](#documentation)
- [Security & Privacy](#security--privacy)
- [Contributing](#contributing)
- [Status](#status)

</td>
</tr>
</table>

---

## Why Haven

In vehicular accidents and sudden medical emergencies, two factors decide survival:

1. **Speed of alert** — how quickly someone is notified.
2. **Quality of information** — whether responders know location, identity, and medical context.

Manual emergency calls require consciousness, bystander help depends on chance, and hospital coordination is reactive. **Haven automates the entire chain from detection to hospital dispatch.**

| Objective | Target |
|---|---|
| Alert dispatch latency (P95) | **< 30 s** from impact |
| Evidence clip captured & uploaded | ~30 s (pre + post-impact), zero interaction |
| Hospital notification latency | **< 60 s** |
| False positive rate | < 5% (10-second user cancel window) |
| Graceful degradation | Alerts dispatch even if media/AI services fail |

---

## Architecture

Haven is a monorepo of three tightly coupled components plus shared product docs.

```mermaid
flowchart LR
    subgraph Mobile["📱 Mobile App (Expo)"]
        direction TB
        M1[Accelerometer monitor]
        M2[A/V dashcam buffer]
        M3[Location service]
        M4[Alert orchestrator]
    end

    subgraph Backend["⚙️ Backend (Node / Express)"]
        direction TB
        B1[Firebase auth]
        B2[Event routing]
        B3[Media stitching]
        B4[Service adapters]
    end

    subgraph Services["☁️ Managed services"]
        direction TB
        S1[(Supabase<br/>Postgres)]
        S2[Firebase<br/>Auth + FCM]
        S3[Cloudinary<br/>Media]
        S4[Groq · EmailJS<br/>Overpass]
    end

    subgraph Dashboard["🖥️ Dashboard (React + Vite)"]
        direction TB
        D1[Hospital live feed]
        D2[Leaflet map]
        D3[Admin / approvals]
    end

    Mobile -- HTTPS --> Backend
    Backend --> S1 & S2 & S3 & S4
    Dashboard -- "HTTPS (10 s poll)" --> Backend
```

| Component | Stack | Role |
|---|---|---|
| **`mobile/`** | Expo SDK 54, React Native 0.81, NativeWind, React Navigation | On-device accident detection, evidence capture, alert dispatch |
| **`backend/`** | Node.js, Express 4, Supabase, Firebase Admin, Cloudinary, Zod | Auth, event routing, media stitching, third-party orchestration |
| **`dashboard/`** | React 19, Vite, TypeScript, Tailwind 4, Leaflet | Web console for hospital staff and admins |
| **`docs/`** | SQL + Markdown | Supabase schema and UI/UX wireframes |
| **`prototypes/`** | JS experiments | A/V buffer, sensor, and Groq benchmarking spikes |

> [!NOTE]
> The hospital dashboard polls the incident feed over HTTPS (~10 s interval) rather than a persistent socket — this keeps the backend stateless and resilient. Push-to-device alerts use Firebase Cloud Messaging (FCM).

---

## How Detection Flows

```mermaid
sequenceDiagram
    autonumber
    actor U as User's device
    participant App as 📱 Mobile App
    participant API as ⚙️ Backend API
    participant Cloud as ☁️ Cloudinary / Supabase
    participant C as 👥 Emergency contacts
    participant H as 🏥 Hospital dashboard

    U->>App: Impact detected (accelerometer threshold)
    App->>App: 10 s cancel countdown
    Note over App: Rolling buffer keeps ~5 s pre-impact video
    App->>API: Location + identity + medical summary (HTTPS)
    App->>API: Pre/post-impact A/V clips
    API->>Cloud: Stitch media, upload & persist incident
    API->>C: SMS / email with location link + evidence
    H->>API: Poll incident feed (10 s)
    H->>API: Accept & dispatch
```

| Step | Stage | What happens |
|:---:|---|---|
| 1 | **Detect** | The mobile app watches the accelerometer; a threshold crossing triggers an event (no AI in the trigger path). |
| 2 | **Confirm** | A 10-second countdown gives a conscious user a large **Cancel** button to suppress false positives. |
| 3 | **Capture** | A rolling dashcam buffer preserves ~5 s pre-impact + ~10 s post-impact audio/video. |
| 4 | **Dispatch** | Location, identity, and a short medical summary are sent to the backend over HTTPS. |
| 5 | **Stitch & store** | The backend merges media, uploads to Cloudinary, and persists the incident in Supabase. |
| 6 | **Alert** | Emergency contacts get SMS/email with a location link and evidence; nearby registered hospitals see the incident in their dashboard feed and can accept and dispatch. |

---

## Repository Layout

```
Haven/
├── mobile/       # Expo / React Native app (detection, capture, dispatch)
├── backend/      # Express API (auth, routing, media, orchestration)
│   ├── src/
│   │   ├── config/       # Cloudinary, Firebase, Supabase clients
│   │   ├── controllers/  # Request handlers
│   │   ├── middleware/    # Auth, upload, error handling
│   │   ├── routes/        # API route definitions
│   │   └── validators/    # Zod request schemas
│   └── tests/            # Jest + Supertest
├── dashboard/    # React + Vite hospital/admin console
├── docs/         # Supabase schema + UI/UX wireframes
├── prototypes/   # Standalone spikes (A/V buffer, sensors, Groq benchmark)
└── .env          # Root secrets (git-ignored) — read by backend as ../.env
```

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Mobile** | Expo (camera, av, sensors, location, task-manager, file-system), React Navigation, React Native Paper, NativeWind, Firebase, Axios |
| **Backend** | Express, Helmet, CORS, express-rate-limit, Morgan, Multer, Zod, Supabase JS, Firebase Admin, Cloudinary, EmailJS, TinyURL |
| **Dashboard** | React 19, React Router 7, Leaflet / React-Leaflet, Axios, Firebase, Tailwind CSS 4, Vite |
| **Data & services** | Supabase (PostgreSQL), Firebase (Auth + FCM), Cloudinary (media), Groq (AI validation), Overpass API (nearby hospitals) |

---

## Getting Started

### Prerequisites

- Node.js 18+
- An Expo-compatible device or emulator (for the mobile app)
- Accounts/keys for Supabase, Firebase, Cloudinary, Groq, and EmailJS

### 1. Configure environment

Secrets are loaded from a root `.env` file (the backend reads `../.env`). Populate it with the keys listed under [Configuration](#configuration). **Do not commit `.env` or service-account JSON files.**

<details open>
<summary><b>2. Backend</b></summary>

```bash
cd backend
npm install
npm run dev        # nodemon on http://localhost:3000
# npm start        # production
# npm test         # Jest + Supertest
```

Health check: `GET http://localhost:3000/api/v1/health`

</details>

<details>
<summary><b>3. Dashboard</b></summary>

```bash
cd dashboard
npm install
npm run dev        # Vite dev server
npm run build      # type-check + production build
npm run lint       # ESLint
```

</details>

<details>
<summary><b>4. Mobile</b></summary>

```bash
cd mobile
npm install
npm start          # Expo dev server
npm run android    # or: npm run ios
```

</details>

---

## Configuration

All secrets live in the **root `.env`** (git-ignored). Keys are grouped by consumer:

| Scope | Variables |
|---|---|
| **Backend runtime** | `PORT`, `NODE_ENV` |
| **Supabase** | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |
| **Firebase Admin** | `FIREBASE_SERVICE_ACCOUNT_JSON` |
| **Cloudinary (server)** | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| **Groq** | `GROQ_API_KEY` |
| **EmailJS** | `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_HOSPITAL_REGISTRATION_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY` |
| **TinyURL** | `TINYURL_API_KEY` |
| **Mobile (Expo)** | `EXPO_PUBLIC_API_BASE_URL`, `EXPO_PUBLIC_FIREBASE_*`, `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME`, `EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET` |
| **Dashboard (Vite)** | `VITE_API_BASE_URL`, `VITE_FIREBASE_*` |

> [!WARNING]
> Only `EXPO_PUBLIC_*` and `VITE_*` variables are exposed to client bundles — never place server secrets behind those prefixes.

---

## API Overview

Base path: `/api/v1`

| Method | Endpoint | Auth | Purpose |
|---|---|:---:|---|
| `GET`  | `/health` | — | Service health check |
| `POST` | `/users/register` | user | Create profile for an authenticated Firebase user |
| `GET`  | `/users/me` | user | Current user profile |
| `GET`  | `/contacts` | user | List emergency contacts |
| `POST` | `/contacts` | user | Add a contact |
| `DELETE` | `/contacts/:id` | user | Remove a contact |
| `POST` | `/dispatch/emergency` | — | Submit a triggered incident |
| `POST` | `/media/upload` | user | Upload & stitch incident media |
| `POST` | `/hospitals/register` | — | Hospital self-registration |
| `GET`  | `/incidents/hospital/feed` | user | Hospital incident feed (polled) |
| `GET`  | `/incidents/:id` | user | Incident detail |
| `PATCH`| `/incidents/:id/status` | user | Accept / reject / dispatch |
| `GET`  | `/admin/hospitals` | admin | Hospital approval queue |
| `POST` | `/admin/hospitals/:id/approve` | admin | Approve hospital |
| `POST` | `/admin/hospitals/:id/reject` | admin | Reject hospital |
| `GET`  | `/admin/stats` | admin | Platform statistics |
| `GET`  | `/admin/users` | admin | Search users |

- **Auth:** protected routes require a verified Firebase ID token (`Authorization: Bearer <token>`); `admin` routes additionally require an admin claim.
- **Rate limiting:** requests to `/api` are capped at **200 requests / 15 min**.
- **Body limit:** JSON payloads are limited to **10 MB**.

---

## Data Model

Supabase (PostgreSQL). Full schema: [`docs/supabase_schema.sql`](docs/supabase_schema.sql).

| Table | Purpose |
|---|---|
| `users` | Profile, encrypted medical data, Firebase UID, FCM token |
| `emergency_contacts` | Contacts linked to users |
| `incidents` | Each triggered event and metadata |
| `incident_media` | Cloudinary URLs per incident |
| `hospitals` | Hospital profiles, approval status, geolocation |
| `incident_hospital_assignments` | Notify / accept / dispatch state per hospital |
| `nearby_users_log` | Nearby-user alerts per incident |
| `audit_log` | Admin-facing log of significant actions |

---

## Testing

```bash
cd backend
npm test           # Jest + Supertest (API integration tests)
```

The backend test suite lives in `backend/tests/`. The dashboard is type-checked as part of `npm run build` and linted via `npm run lint`.

---

## Documentation

- [`haven_prd.md`](haven_prd.md) — Product Requirements Document
- [`haven_execution_plan.md`](haven_execution_plan.md) — Execution plan
- [`docs/ui_ux_wireframes.md`](docs/ui_ux_wireframes.md) — UI/UX wireframes
- [`docs/supabase_schema.sql`](docs/supabase_schema.sql) — Database schema

---

## Security & Privacy

- Medical data is treated as sensitive and access-controlled; admin actions are recorded in `audit_log`.
- Secrets live only in the root `.env` and service-account files, which are git-ignored.
- The backend uses Helmet, CORS, and rate limiting; protected routes require a verified Firebase token.

> [!CAUTION]
> This repository may contain example credential files (e.g. a Firebase admin SDK JSON). Treat any committed key as compromised, rotate it, and ensure real secrets are never committed.

---

## Contributing

1. Create a feature branch off `master`.
2. Keep changes scoped to the relevant workspace (`mobile/`, `backend/`, or `dashboard/`).
3. Run the backend tests (`npm test`) and dashboard build/lint before opening a PR.
4. Never commit `.env` files or service-account JSON.

---

## Status

Haven is under **active development**. Progress so far:

- [x] Emergency dispatch pipeline (mobile → backend → contacts)
- [x] Emergency contact management
- [x] Mobile dashcam rolling recording buffer
- [x] Backend media stitching service
- [ ] Hospital dashboard live feed & dispatch workflow
- [ ] AI incident validation (Groq)
- [ ] Nearby-user alerting

---

<div align="center">

**Haven** — _"Because someone should always know."_

Built with ❤️ to make the seconds after an accident count.

</div>
