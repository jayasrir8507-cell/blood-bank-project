# PulseAI — AI-Powered Online Blood Bank Application

**Tagline:** *"Connecting Blood Donors, Hospitals and Patients. Saving Lives Together."*

PulseAI is a full-stack healthcare platform built with **Next.js 15 (App Router, TypeScript, Tailwind CSS)**, **PostgreSQL + Prisma ORM**, **Python FastAPI + Pandas + NumPy** for AI-assisted donor matching, **Leaflet + OpenStreetMap**, **Recharts**, and **WebAuthn / Passkey** biometric hospital authentication.

> **Clinical Safety Notice:** AI matching scores represent operational prioritization only—NOT the probability of successful transfusion or medical suitability. Blood compatibility, crossmatching, donor eligibility clearance, and final transfusion decisions must always be performed and approved by qualified medical professionals.

---

## Architecture Overview

1. **Frontend & REST API (`src/app/`)**:
   - **Public Portal**: Landing Page, About Us, How It Works, Contact Us, Donor Registration, Patient Registration, Login.
   - **Donor Portal (`/donor/*`)**: Dashboard, My Profile, Medical History, Blood Group Compatibility Guide, Live Location (Geolocation API + explicit consent), Availability Management, Emergency Requests & Invitations, Notifications, Donation History, Privacy Settings.
   - **Patient Portal (`/patient/*`)**: Dashboard, Create Blood Request, Emergency Request, Request Status Tracker, Hospital Information, Request History, Notifications, My Profile.
   - **Hospital Management Portal (`/hospital/*`)**: 3-Step Multi-Factor Login (Branch ID + Password + WebAuthn Passkey), Dashboard (Recharts + Leaflet Map), Donor Database, Search Donors, AI Donor Matching Center, Nearby Donor Map, Donor Clinical Profile & Clearance Review, Patient Blood Requests, Emergency Management, Donor Availability, Reports & Analytics, Access History, and Immutable Audit Logs.

2. **AI-Assisted Donor Matching Service (`ai-service/`)**:
   - Built with **Python FastAPI, Pydantic, Pandas, NumPy**.
   - **Mode**: Transparent **AI-Assisted Rule-Based Recommendation Engine (`rule-based-v1.0`)**. No machine-learning classifier trained on fabricated data is active.
   - **Mandatory Hard Filters (Pre-Scoring)**:
     1. Component-specific ABO/Rh compatibility (`RBC`, `PLASMA`, `PLATELETS`, `WHOLE_BLOOD`).
     2. Authorized hospital medical clearance (`CLEARED` only).
     3. Donation recovery interval rule (default `90` days since last donation).
     4. Operational availability check (`AVAILABLE` / non-deferred).
   - **Weighted Operational Score**:
     - Availability: **30%**
     - Proximity (Haversine km, only when donor GPS consent is enabled): **25%**
     - Donation Eligibility Verification: **25%**
     - Donor Willingness: **10%**
     - Response History (Laplace-smoothed): **10%**

3. **PostgreSQL Database (`prisma/schema.prisma`)**:
   - 18 Prisma models covering `User`, `Donor`, `Patient`, `Hospital`, `HospitalBranch`, `HospitalStaff`, `MedicalHistory`, `DonorLocation`, `DonorAvailability`, `BloodRequest`, `RequestResponse`, `Notifications`, `DonationHistory`, `WebAuthnCredential`, `WebAuthnChallenge`, `ConsentRecord`, `AuditLog`, and `MatchingResult`.
   - Includes a zero-setup local PostgreSQL wire-protocol server (`npm run db:local` powered by `@electric-sql/pglite`) for local development when external PostgreSQL is not installed, while remaining 100% compatible with any standard PostgreSQL instance via `DATABASE_URL`.

---

## Setup & Installation

### 1. Environment Variables
Copy `.env.example` to `.env` and adjust secrets/URLs as needed:
```bash
cp .env.example .env
```

### 2. Install Dependencies
```bash
npm install --legacy-peer-deps
python -m pip install -r ai-service/requirements.txt
```

### 3. Start PostgreSQL & Run Migrations + Seed
If you have an external PostgreSQL server, set `DATABASE_URL` in `.env`. Otherwise, start the built-in local PostgreSQL server in Terminal 1:
```bash
npm run db:local
```
In Terminal 2, generate Prisma client, apply migrations, and seed 24 clearly marked DEMO donors, hospitals, branches, patients, blood requests, notifications, and audit logs:
```bash
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

### 4. Start the Python FastAPI AI Matching Service
In Terminal 3:
```bash
npm run ai:start
```
(Runs on `http://127.0.0.1:8001`. Note: the Next.js backend also includes an identical deterministic fallback if the FastAPI service is offline.)

### 5. Start the Next.js Application
```bash
npm run dev
```
Open `http://localhost:3000`.

---

## Demo Login Credentials

All seeded demo accounts use the password: **`DemoPass@2026`**

| Role | Login URL | Credentials |
| :--- | :--- | :--- |
| **Donor (Mumbai, O+)** | `/login` | Email: `donor.arjun@demo-bloodbank.local` |
| **Donor (Mumbai, O-)** | `/login` | Email: `donor.priya@demo-bloodbank.local` |
| **Patient** | `/login` | Email: `patient.aarav@demo-bloodbank.local` |
| **Hospital Staff (Mumbai)** | `/hospital/login` | Branch ID: `HOSP-MUM-01`<br>Email: `admin.mumbai@demo-bloodbank.local` |
| **Hospital Staff (Pune)** | `/hospital/login` | Branch ID: `HOSP-PUN-01`<br>Email: `admin.pune@demo-bloodbank.local` |

> **WebAuthn Note:** On `/hospital/login` Step 3, you can enroll and verify a real FIDO2/Passkey using Windows Hello, Touch ID, or a hardware security key. If your test device has no biometric authenticator hardware, use the explicit **"Proceed with Audited Development Fallback"** option, which records an entry in `AuditLog`.

---

## Core REST API Endpoints

### Authentication & Public
- `POST /api/auth/register/donor` — Register volunteer donor with medical history & privacy consents
- `POST /api/auth/register/patient` — Register patient/recipient
- `POST /api/auth/login` — Authenticate Donor or Patient (HTTP-only JWT + CSRF cookie)
- `POST /api/auth/logout` — Clear session cookies
- `GET /api/auth/me` — Current authenticated user & profile
- `GET /api/hospitals/public` — Active hospitals & branches directory
- `GET /api/compatibility` — Preliminary component-specific ABO/Rh compatibility check

### Donor APIs
- `GET / PATCH /api/donor/profile` — View and update profile & medical history
- `PATCH /api/donor/availability` — Manage availability (enforces clinician clearance & 90-day interval)
- `PATCH /api/donor/location` — Update GPS coordinates & explicit sharing consent
- `GET /api/donor/requests` — View invitations and regional verified emergencies
- `POST /api/donor/requests/[id]/respond` — Accept or decline donation invitation
- `GET /api/donor/history` — Verified donation history
- `GET / PATCH /api/donor/privacy` — Manage & audit consent records

### Patient APIs
- `GET / PATCH /api/patient/profile` — View and update patient profile
- `GET / POST /api/patient/requests` — List and submit normal/emergency blood requests
- `PATCH /api/patient/requests/[id]` — Cancel pending/active request

### Hospital Management & AI Matching APIs
- `POST /api/hospital/auth/login` — Branch ID + Staff Email + Password verification
- `POST /api/hospital/webauthn/register` — WebAuthn registration options & attestation verification
- `POST /api/hospital/webauthn/authenticate` — WebAuthn authentication options & assertion verification
- `GET /api/hospital/dashboard` — Aggregated stats, Recharts series, recent emergencies, audit logs
- `GET /api/hospital/donors` — Filter donors by blood group, city, availability, clearance, radius (hides private locations)
- `GET / PATCH /api/hospital/donors/[id]` — View full donor medical record (audit-logged) & clinician eligibility review
- `GET / PATCH /api/hospital/requests` — Verify, reject, or complete blood requests & record donations
- `GET / POST /api/hospital/matching` — Run AI Donor Matching Engine & persist ranked `MatchingResult` rows
- `POST /api/hospital/invitations` — Dispatch donation invitations & notifications to matched donors
- `GET /api/hospital/audit-logs` — View immutable hospital access & action audit logs
- `GET / PATCH /api/notifications` — Retrieve and mark in-app notifications read

---

## Testing

1. **Python AI Matching Unit Tests**:
   ```bash
   npm run test:ai
   ```
2. **Production TypeScript & Next.js Build Check**:
   ```bash
   npm run build
   ```
3. **End-to-End API & Database Integration Suite** (with `db:local`, `ai:start`, and `dev`/`start` running):
   ```bash
   npm run test:app
   ```
