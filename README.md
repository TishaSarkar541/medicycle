# MediCycle — AI-Powered Medicine Expiry & Inventory Optimization System

**Live Deployment:** https://medicycle-gdtj.onrender.com/  
**Repository:** https://github.com/TishaSarkar541/medicycle  
**Project Deliverables:** [SRS (Markdown)](docs/SRS.md) · [SRS (Word .docx)](docs/MediCycle_SRS.docx) · [5-Slide Presentation (.pptx)](docs/MediCycle_Presentation.pptx) · [Speaker Script & Viva Q&A](docs/PRESENTATION_NOTES.md)

### Presentation Overview (5 Slides — `docs/MediCycle_Presentation.pptx`)
1. **01 / PROBLEM:** *MediCycle: Eliminating Medicine Expiry Waste* — Core problem (up to 30% expiry waste due to lack of 14-day demand prediction), financial/operational loss, and patient care gap.
2. **02 / APPROACH:** *System Approach & Software Engineering Role* — 5-step pipeline (`Batch Logging → 14-Day Forecast → Risk Scoring → Transfer Solver → FEFO Copilot`), modular 4-layer architecture, fail-safe DB-level FEFO locks, and Google OAuth RBAC + automated tests.
3. **03 / TRADE-OFFS:** *Why This Approach Over Alternatives?* — Ridge Regression vs. LSTM (CPU-friendly, zero GPU), SciPy HiGHS vs. greedy manual rules, automated FEFO vs. FIFO, and nightly batch runs vs. real-time recalculation overhead.
4. **04 / INNOVATION:** *Why Not Just ChatGPT or Spreadsheets?* — Deterministic Ridge + SciPy math solvers, grounded Gemini Q&A copilot, offline fallbacks, and strict rule that LLMs never touch stock math.
5. **05 / OUTCOMES:** *Verified Outcomes & Measurable Results* — `0%` expired medicine dispensed (hard-locked by FEFO), `6` connected clinic branches, `29` active batches across `12` medicine types, `2,437` dispensing records processed, live on Render.

MediCycle is a full-stack clinical pharmacy inventory optimization platform built to eliminate medicine expiry waste and clinic stockouts. Every metric, risk score, demand forecast, and inter-clinic transfer route is computed dynamically from a live relational database using **scikit-learn / Ridge regression**, **SciPy linear programming**, strict **FEFO (First-Expired, First-Out)** batch dispensing, **Google OAuth 2.0** authentication, and a live **AI Inventory Copilot**.

> **Dataset & Simulation Notice (Test Data vs. Live Computation):**  
> This application currently runs on **synthetic clinical test data** (not connected to a live hospital or pharmacy ERP). On first startup, `backend/app/seed.py` populates the database with **6 simulated clinic branches, 12 medicine SKUs, 29 batches, 90 days (2,437 rows) of simulated dispensing logs, and 2 historical transfer orders** for demonstration and academic evaluation.  
> All dashboard KPIs, Ridge demand forecasts, 0–100 expiry risk scores, SciPy LP transfer routes, FEFO batch deductions, and Copilot responses are **computed dynamically in real time from the database (zero hardcoding)**—and you can add or import real batch data anytime via **Add Batch** or **Import CSV** (`backend/sample_batches.csv`).

---

## Screenshots

### 1. Clinical-Tech Hero & Live Telemetry
![MediCycle Hero and Live Telemetry](docs/screenshots/01-hero-telemetry.png)

### 2. Core Capabilities & MediCycle Solutions Bento Grid
![Core Capabilities and Solutions](docs/screenshots/02-capabilities-solutions.png)

### 3. Live System Impact Ribbon & AI Optimization Pipeline
![Live System Impact and Optimization Pipeline](docs/screenshots/03-impact-optimization.png)

### 4. Multi-Branch Live Network Impact Map
![Live Network Impact Map](docs/screenshots/04-network-map.png)

---

## How the Website Runs (Architecture & End-to-End Flow)

```text
┌────────────────────────────────────────────────────────────────────┐
│  Browser (React 18 + TypeScript + Tailwind CSS + Recharts)         │
│  • Public Landing Page  ──▶ GET /api/analytics/public-impact       │
│  • Google Sign-In       ──▶ @react-oauth/google (ID Token JWT)     │
│  • AI Console           ──▶ Fetch w/ HttpOnly Session Cookie       │
└───────────────────────────────┬────────────────────────────────────┘
                                │ Same-Origin HTTPS / Vite Proxy (/api)
                                ▼
┌────────────────────────────────────────────────────────────────────┐
│  FastAPI Backend (Python 3.12 + SQLAlchemy + Pydantic)             │
│  1. Startup Lifespan: creates tables & seeds 6 branches, 12 SKUs,  │
│     29 batches, and 90 days (2,437 rows) of dispensing logs.       │
│  2. Auth Layer: verifies Google ID tokens via google-auth, upserts │
│     user (1st user = Admin), issues HttpOnly DB-backed cookie.     │
│  3. ML Engine: Ridge demand forecasting + 0–100 expiry risk score  │
│     + SciPy HiGHS linear programming redistribution solver.        │
│  4. Transactions: atomic FEFO dispensing & inter-clinic transfers. │
└───────────────────────────────┬────────────────────────────────────┘
                                │
                                ▼
┌────────────────────────────────────────────────────────────────────┐
│  Relational Database (SQLite local/demo or PostgreSQL via ENV)     │
│  users · sessions · branches · medicines · medicine_batches ·      │
│  dispensing_logs · transfer_orders · audit_logs                    │
└────────────────────────────────────────────────────────────────────┘
```

### Key Workflows Inside the App
1. **Startup & Auto-Seeding (`backend/app/main.py` & `seed.py`):**
   When FastAPI boots, it runs `Base.metadata.create_all` and automatically populates the database (if empty) with 6 connected facilities (`Central Pharmacy Hub`, `St. Jude Metro Hospital`, `Mercy Care Clinic`, `Apex Medical Center`, `Horizon Community Clinic`, `LifeSpring Regional Care`), 12 medicine SKUs across 6 clinical categories, 29 batches, and 90 days of realistic dispensing history.
2. **Google OAuth 2.0 + Role-Based Access (`backend/app/auth.py`):**
   - Frontend fetches `GOOGLE_CLIENT_ID` dynamically from `GET /api/auth/config` and renders Google Identity Services (`@react-oauth/google`).
   - On sign-in, `POST /api/auth/google` cryptographically verifies the Google ID token via `google.oauth2.id_token.verify_oauth2_token`, creates/updates the user in `users`, writes a SHA-256 HMAC session hash in `sessions`, and sets an `HttpOnly` cookie.
   - The **first registered user** automatically becomes **Admin**; subsequent users default to **Pharmacist** and can be updated (`Admin`, `Pharmacist`, `Partner Clinic`) in the **Users & RBAC** tab.
3. **ML Demand Forecasting & Expiry Risk Scoring (`backend/app/services/ml_engine.py`):**
   - Aggregates trailing 90-day `dispensing_logs` per `(medicine_id, branch_id)` into daily series with 5 time-series features: trend index `t`, 7-day rolling mean, 14-day rolling mean, and cyclical weekday `sin`/`cos`.
   - Fits a **Ridge Regression** model (`scikit-learn` when C-extensions are available, with an exact Gauss-Jordan normal-equation fallback) and evaluates out-of-sample accuracy on the trailing 14 days.
   - Compares `current_quantity` against `predicted_daily_demand × days_to_expiry` to compute `projected_waste_units`, `0–100` `risk_score`, risk tier (`Safe`, `Watch`, `High Risk`, `Expired`), and OTC markdown suggestions (`15%–30%`).
4. **Constrained Inter-Clinic Redistribution (`scipy.optimize.linprog`):**
   - Finds near-expiry surplus batches and matches them with clinics whose predicted burn velocity can absorb the stock before expiry, maximizing net value saved minus distance-based transport cost.
   - Clicking **Approve & Execute** (`POST /api/transfers/execute`) atomically deducts units from the source batch, creates a lineage-preserving batch at the destination clinic, logs a completed `TransferOrder`, and writes an `AuditLog`.
5. **Strict FEFO Dispensing & Bulk CSV:**
   - `POST /api/dispense` automatically allocates stock from the **earliest-expiring active non-expired batches** at that branch first.
   - Supports bulk CSV batch upload (`backend/sample_batches.csv`) and credentialed CSV report export.
6. **AI Inventory Copilot (`backend/app/services/copilot.py`):**
   - Answers natural-language questions (e.g., *"Which batches will expire unused in 30 days?"*) directly from live SQL + ML engine telemetry (using Gemini 2.5 Flash if `GEMINI_API_KEY` is set, or the live SQL/ML analytical engine otherwise).

---

## Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React, `@react-oauth/google` | Landing page, live charts, FEFO console, LP transfers, Copilot chat |
| **Backend** | Python 3.12, FastAPI, SQLAlchemy 2.0, Pydantic | REST API, OpenAPI `/docs`, atomic inventory & transfer transactions |
| **Auth** | Google Identity Services + `google-auth` + DB `HttpOnly` sessions | Passwordless OAuth 2.0 verification & RBAC |
| **AI / ML** | `scikit-learn`, `pandas`, `numpy`, `scipy` (+ optional `google-genai`) | Ridge time-series forecasting, risk scoring, HiGHS LP optimizer |
| **Database** | SQLite (zero-config dev/demo) / PostgreSQL (production via `DATABASE_URL`) | Persistent relational storage |
| **Deployment** | Multi-stage `Dockerfile` + `render.yaml` | Single-domain production container serving React `dist/` + FastAPI |

---

## Project Structure

```text
SE_Project/
├── Dockerfile                  # Multi-stage Node (frontend build) + Python (FastAPI runtime)
├── render.yaml                 # Render Blueprint configuration
├── backend/
│   ├── app/
│   │   ├── main.py             # FastAPI entrypoint + SPA static file serving
│   │   ├── config.py           # Pydantic settings (.env)
│   │   ├── database.py         # SQLAlchemy engine & session dependency
│   │   ├── models.py           # ORM tables (users, sessions, branches, medicines, batches, logs, transfers, audits)
│   │   ├── schemas.py          # Pydantic request/response schemas
│   │   ├── auth.py             # Google ID token verification, DB sessions, RBAC
│   │   ├── seed.py             # Realistic 6-branch, 12-SKU, 90-day seeder
│   │   ├── routers/            # auth_router.py, inventory_router.py, analytics_router.py
│   │   └── services/           # ml_engine.py, copilot.py
│   ├── tests/test_medicycle.py # Automated pytest suite
│   ├── sample_batches.csv      # Sample CSV for testing bulk import
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── App.tsx             # GoogleOAuthProvider + Landing/Console state
    │   ├── api.ts              # Typed credentialed API client
    │   ├── types.ts            # TypeScript interfaces
    │   └── components/         # LandingPage.tsx, DashboardApp.tsx, GoogleAuthModal.tsx
    └── package.json
```

---

## Running Locally

### 1. Google Cloud OAuth Setup (One-Time)
1. In [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials), create an **OAuth 2.0 Client ID** (**Web application**).
2. Under **Authorised JavaScript origins**, add:
   - `http://localhost:5173`
   - `http://127.0.0.1:8000`
   - Your deployed production origin (e.g., `https://medicycle-gdtj.onrender.com`)
3. Under **Google Auth Platform → Audience**, click **Publish App** (or add team Gmail addresses under **Test users**).

### 2. Configure Environment Files
Copy `backend/.env.example` → `backend/.env` and `frontend/.env.example` → `frontend/.env`, then set:
```env
# backend/.env
DATABASE_URL=sqlite:///./medicycle.db
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
SESSION_SECRET=replace-with-a-long-random-secret
SESSION_COOKIE_SECURE=false
SESSION_COOKIE_SAMESITE=lax
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://127.0.0.1:8000
```
```env
# frontend/.env
VITE_API_BASE_URL=
VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
```

### 3. Run in Development Mode (2 Terminals)

**Terminal 1 — Backend (FastAPI + Auto-Seed):**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```
Swagger API docs are served at `http://127.0.0.1:8000/docs`.

**Terminal 2 — Frontend (Vite Dev Server):**
```powershell
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`**.

*(Alternatively, after running `npm run build` inside `frontend/`, FastAPI automatically serves `frontend/dist` directly on **`http://127.0.0.1:8000`** with only Terminal 1 running.)*

---

## Deploying to Render (Docker Web Service)

1. Push the repository to GitHub.
2. In Render Dashboard, create a **New Web Service** connected to your repository with **Language = `Docker`** (or use **Blueprint** with `render.yaml`).
3. Set these Environment Variables in Render:
   - `GOOGLE_CLIENT_ID` = your Google OAuth Web Client ID
   - `SESSION_SECRET` = strong random string
   - `SESSION_COOKIE_SECURE` = `true`
   - `SESSION_COOKIE_SAMESITE` = `lax`
   - `CORS_ORIGINS` = `*`
   - Optional: `DATABASE_URL` (PostgreSQL connection string) & `GEMINI_API_KEY`
4. After deployment, add your live `https://<your-service>.onrender.com` URL to **Authorised JavaScript origins** in Google Cloud Console.

---

## Automated Tests & Build Verification

```powershell
# Backend tests (auth, RBAC, FEFO dispensing, ML forecast, LP transfers, Copilot)
cd backend
.\.venv\Scripts\python -m pytest -v

# Frontend TypeScript check & production build
cd frontend
npm run build
```

---

## API Reference Summary

| Endpoint | Auth | Description |
| :--- | :--- | :--- |
| `GET /api/health` | Public | Health check |
| `GET /api/auth/config` | Public | Returns Google OAuth client configuration status |
| `POST /api/auth/google` | Public | Verifies Google ID token and sets `HttpOnly` session cookie |
| `GET /api/auth/me` / `POST /api/auth/logout` | User | Fetch current profile / revoke session |
| `GET /api/auth/users` / `PATCH /api/auth/users/{id}` | Admin | List users and assign RBAC roles & branches |
| `GET /api/analytics/public-impact` | Public | Live DB metrics, branch coords, and top LP routes for landing page |
| `GET /api/analytics/dashboard` | User | KPIs, expiry horizon, category risk, demand curve, savings, audits |
| `GET /api/analytics/forecast` | User | 30-day history + 14-day Ridge forecast for a medicine & branch |
| `GET /api/batches`, `POST`, `PATCH`, `DELETE` | Role-based | Batch CRUD enriched with live ML risk scores |
| `POST /api/dispense` | User | Atomic strict **FEFO** dispensing across earliest-expiring batches |
| `POST /api/batches/import-csv`, `GET /api/batches/export-csv` | Pharmacist+ / User | Bulk CSV upload and ML-enriched CSV report export |
| `GET /api/transfers`, `POST /api/transfers/execute` | User / Pharmacist+ | SciPy LP recommendations and atomic transfer execution |
| `POST /api/copilot/query` | User | Natural-language AI Copilot over live SQL & ML results |

---

## Team Contributors & SDLC Ownership

| Member | GitHub | SDLC Phases & Module Ownership |
| :--- | :--- | :--- |
| **Tisha Sarkar** | `TishaSarkar541` | **Planning, Frontend Core & Release:** Repo scaffolding, Vite/Tailwind theme, Clinical Landing Page, Live Network Map, 5-slide PPTX, Viva Q&A, Screenshots |
| **Samruddhi More** | `samruddhimore27` | **Requirements, AI/ML & Analytics UI:** IEEE-830 SRS, Ridge Demand Forecaster, Expiry Risk Scoring, SciPy LP Optimizer, Grounded Copilot, Dashboard Charts UI |
| **Akshaya Cheruku** | `Akshayacheruku04` | **Backend Architecture, Inventory & QA Testing:** FastAPI/SQLAlchemy config, 90-day Clinical Seeder, Batch CRUD, Strict FEFO Dispensing, CSV I/O, `pytest` Suite |
| **Yashitha Chalicheemala** | `yashithac618` | **Data Modeling, Auth/Security & Deployment:** ORM Models, Pydantic Schemas, Google OAuth 2.0 + HttpOnly RBAC, Auth UI/API Client, Multi-stage Docker & Render |
