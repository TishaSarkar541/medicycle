# SOFTWARE REQUIREMENTS SPECIFICATION

## MediCycle
**An AI-Powered Medicine Expiry and Multi-Branch Inventory Optimization System**

---

| Field | Details |
| :--- | :--- |
| **Submitted by** | Tisha Sarkar, Yashitha, Samruddhi More, Akshaya |
| **Roll Numbers** | LCB2025053, LCB2025026, LCI2025047, LCI2025009 |
| **Course** | Software Engineering |
| **Institution** | Indian Institute of Information Technology, Lucknow |
| **Submitted to** | Dr. Sushil Kumar Tiwari |
| **Repository** | https://github.com/TishaSarkar541/medicycle |
| **Live Deployment** | https://medicycle-gdtj.onrender.com/ |
| **Date** | November 2026 |

---

## Contents

1. [Introduction](#1-introduction)
   - [1.1 Purpose](#11-purpose)
   - [1.2 Scope](#12-scope)
   - [1.3 Intended Audience](#13-intended-audience)
   - [1.4 Definitions and Abbreviations](#14-definitions-and-abbreviations)
   - [1.5 References](#15-references)
2. [Overall Description](#2-overall-description)
   - [2.1 Product Perspective](#21-product-perspective)
   - [2.2 Product Functions](#22-product-functions)
   - [2.3 User Classes and Responsibilities](#23-user-classes-and-responsibilities)
   - [2.4 Operating Environment](#24-operating-environment)
   - [2.5 Design Constraints and Dependencies](#25-design-constraints-and-dependencies)
3. [System Features and Functional Requirements](#3-system-features-and-functional-requirements)
   - [3.1 Authentication and Access Control](#31-authentication-and-access-control)
   - [3.2 Inventory Management and Dispensing](#32-inventory-management-and-dispensing)
   - [3.3 Predictive Analytics and Risk Optimization](#33-predictive-analytics-and-risk-optimization)
   - [3.4 Conversational Intelligence](#34-conversational-intelligence)
   - [3.5 Functional Requirements Summary](#35-functional-requirements-summary)
4. [Non-Functional and Interface Requirements](#4-non-functional-and-interface-requirements)
   - [4.1 Performance Requirements](#41-performance-requirements)
   - [4.2 Reliability and Data Integrity Requirements](#42-reliability-and-data-integrity-requirements)
   - [4.3 Security and Privacy Requirements](#43-security-and-privacy-requirements)
   - [4.4 Usability and Maintainability](#44-usability-and-maintainability)
   - [4.5 Portability and Scalability](#45-portability-and-scalability)
   - [4.6 Hardware and Software Interfaces](#46-hardware-and-software-interfaces)
5. [System Architecture and Use Case Model](#5-system-architecture-and-use-case-model)
   - [5.1 Architectural Overview](#51-architectural-overview)
   - [5.2 Primary Use Cases](#52-primary-use-cases)
6. [Data Requirements and Software Testing](#6-data-requirements-and-software-testing)
   - [6.1 Relational Data Model](#61-relational-data-model)
   - [6.2 Software Testing Tools (STT)](#62-software-testing-tools-stt)
   - [6.3 Stopping Criteria (When to Stop Testing)](#63-stopping-criteria-when-to-stop-testing)
7. [Limitations, Risks, and Traceability](#7-limitations-risks-and-traceability)
   - [7.1 Current Limitations and Future Enhancements](#71-current-limitations-and-future-enhancements)
   - [7.2 Requirements Traceability Matrix](#72-requirements-traceability-matrix)

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) defines the functional requirements, non-functional constraints, system interfaces, layered architecture, relational data model, and software testing criteria for **MediCycle**. It serves as a technical reference for developers, testers, clinical pharmacy operators, and academic evaluators.

### 1.2 Scope
MediCycle is a full-stack web and analytical inventory management system designed to reduce pharmaceutical expiry waste and prevent localized stockouts across multi-branch clinic and pharmacy networks. The system provides:

1. Batch-level medicine inventory tracking with expiration validation and CSV bulk import/export.
2. Automated First-Expired, First-Out (FEFO) stock allocation and atomic dispensing.
3. Machine-learning demand forecasting per SKU and branch using Ridge Regression trained on historical dispensing logs.
4. Dynamic expiry risk scoring (0–100 scale) and automated Over-the-Counter (OTC) markdown recommendations.
5. Inter-branch stock redistribution optimization formulated as a constrained Linear Programming (LP) problem using SciPy.
6. Safety-stock and lead-time reorder alerting.
7. Role-Based Access Control (RBAC) backed by Google OAuth 2.0 and revocable HMAC-SHA256 session cookies.
8. A grounded AI Copilot that answers operational queries strictly from live relational database records and ML outputs.

### 1.3 Intended Audience
* **Academic Evaluators:** Review requirements completeness, architectural rigor, and testing verification.
* **Software Developers:** Maintain, debug, and extend backend services, ML pipelines, and frontend views.
* **Pharmacists and Clinic Staff:** Manage medicine batches, dispense stock, and execute branch transfers.
* **System Administrators:** Configure OAuth credentials, database connections, and branch role assignments.

### 1.4 Definitions and Abbreviations

| Term | Definition |
| :--- | :--- |
| **FEFO** | First-Expired, First-Out; inventory dispensing order prioritizing batches with the earliest expiration date. |
| **SKU** | Stock Keeping Unit; unique identifier representing a specific medicine formulation and dosage. |
| **LP** | Linear Programming; mathematical optimization method used to compute cost-effective branch transfers. |
| **RBAC** | Role-Based Access Control; restricting system actions based on authenticated user roles. |
| **OTC** | Over-the-Counter; non-prescription medicines eligible for automated promotional markdowns. |
| **HMAC** | Hash-based Message Authentication Code used for signing session tokens. |
| **CRUD** | Create, Read, Update, and Delete database operations. |

### 1.5 References
1. IEEE Std 830-1998, *Recommended Practice for Software Requirements Specifications*.
2. ISO/IEC/IEEE 29148:2018, *Systems and software engineering — Life cycle processes — Requirements engineering*.
3. FastAPI, SQLAlchemy, Scikit-Learn, and SciPy official technical documentation.
4. MediCycle source repository: https://github.com/TishaSarkar541/medicycle.

---

## 2. Overall Description

### 2.1 Product Perspective
MediCycle is a standalone client-server web application composed of a React/TypeScript single-page frontend, a FastAPI Python backend, an embedded machine-learning and linear optimization engine, and a relational database (SQLite for local/demo execution and PostgreSQL for production deployment). Unlike legacy standalone pharmacy trackers that rely on static reorder thresholds, MediCycle couples real-time batch telemetry across all network branches with predictive analytics.

### 2.2 Product Functions
* **Authentication & Session Management:** Passwordless sign-in via Google ID token verification and server-side session revocation.
* **Batch Inventory Ledger:** Tracking manufacturing dates, expiry dates, unit costs, quantities, and status (`Active`, `Depleted`, `Expired`).
* **FEFO Dispensing Engine:** Multi-batch deduction ordered chronologically by `expiry_date` within a single atomic transaction.
* **Demand Forecasting:** 14-day SKU demand projection derived from 90-day rolling dispensing windows and weekday seasonality.
* **Expiry Risk & Markdowns:** Calculation of projected unsellable units before expiry and tiered 15%–30% discount suggestions.
* **LP Redistribution:** Automated matching of surplus near-expiry branches with high-demand deficit branches.
* **AI Operational Copilot:** Natural-language querying constrained to verified database and ML model outputs.

### 2.3 User Classes and Responsibilities

| User Role | Responsibilities and Access Privileges |
| :--- | :--- |
| **Public Visitor** | Views the landing page, live network impact metrics (`/api/analytics/public-impact`), and inter-branch redistribution map without authentication. |
| **Partner Clinic** | Views branch dashboards, demand forecasts, and transfer proposals; adds new medicine batches; executes FEFO dispensing; queries the AI Copilot. |
| **Pharmacist** | Holds all Partner Clinic permissions plus editing existing batch attributes, performing bulk CSV imports, and executing LP redistribution transfers. |
| **Admin** | Full administrative authority including deleting batch records, managing Google OAuth user accounts, and assigning user roles and branches. |

### 2.4 Operating Environment
* **Backend Runtime:** Python 3.11+, FastAPI, Uvicorn, SQLAlchemy ORM, Pydantic v2.
* **Analytics & Optimization:** NumPy, Pandas, Scikit-Learn (Ridge Regression), SciPy (`linprog`).
* **Frontend Runtime:** React 18, TypeScript, Vite, Tailwind CSS, Recharts.
* **Database:** SQLite (development/testing) or PostgreSQL via `DATABASE_URL` (production).
* **Deployment:** Multi-stage Docker container hosted on Render; accessible via modern desktop and mobile browsers.

### 2.5 Design Constraints and Dependencies
1. All inventory metrics, risk tiers, forecasts, and transfer routes must be computed dynamically from live relational database records without hardcoded values.
2. Multi-batch dispensing and inter-branch transfers must execute atomically; partial writes are prohibited.
3. Valid Google OAuth 2.0 Client ID credentials are required for user authentication flows.
4. Reliable 14-day demand forecasting requires historical dispensing log entries per branch-SKU pair.

---

## 3. System Features and Functional Requirements

### 3.1 Authentication and Access Control

#### 3.1.1 FR-01: Google OAuth 2.0 and Session Management
The system shall authenticate users via Google Sign-In and enforce Role-Based Access Control across all protected endpoints.
* **Processing:** Verify the submitted Google ID token server-side using `google-auth`; create or look up the user record; generate a cryptographic session token signed with HMAC-SHA256; store the session hash in the database to support explicit logout revocation.
* **Output:** An `HttpOnly`, `SameSite` session cookie and authenticated user profile payload containing role and assigned branch.

### 3.2 Inventory Management and Dispensing

#### 3.2.1 FR-02: Batch CRUD and CSV I/O
The system shall allow authorized users to create, read, update, delete, import, and export medicine batch records.
* **Processing:** Enforce validation rules (`expiry_date > manufacture_date`, non-negative quantities and unit costs). Parse uploaded CSV files row-by-row with validation error reporting, and stream credentialed CSV inventory reports on export.
* **Output:** Persisted `Batch` records, JSON import summary, or downloadable CSV file.

#### 3.2.2 FR-03: Strict FEFO Dispensing
The system shall dispense requested medicine quantities strictly in First-Expired, First-Out order.
* **Processing:** Query all `Active`, non-expired batches (`expiry_date >= current_date`) for the target branch and SKU ordered by `expiry_date ASC`. Deduct quantities sequentially across batches within a single database transaction. Transition batch status to `Depleted` when remaining quantity reaches zero, and record an `AuditLog` entry.
* **Output:** Dispensing receipt detailing exact quantities deducted per batch ID, or HTTP 400/409 if aggregate available stock is insufficient.

### 3.3 Predictive Analytics and Risk Optimization

#### 3.3.1 FR-04: Ridge Regression Demand Forecasting
The system shall forecast 14-day medicine consumption per branch and SKU.
* **Processing:** Extract 90-day daily dispensing time series; engineer features comprising linear time trend, 7-day rolling mean, 14-day rolling mean, and cyclical weekday encoding ($\sin(2\pi d/7), \cos(2\pi d/7)$). Fit an $L_2$-regularized Ridge Regression model and generate a 14-day daily forecast vector alongside validation accuracy metrics (MAE / $R^2$).
* **Output:** JSON forecast series, predicted 14-day total demand, and model accuracy score.

#### 3.3.2 FR-05: Expiry Risk Scoring and OTC Markdowns
The system shall quantify expiration risk for every active batch and suggest clearance markdowns where applicable.
* **Processing:** Compare batch days-to-expiry against forecasted daily consumption rate to compute `projected_waste_units` and a normalized `risk_score` $\in [0, 100]$. Classify batches into `Safe`, `Watch`, `High Risk`, or `Expired`. For OTC medicines in `Watch` or `High Risk` tiers, compute a tiered discount recommendation between 15% and 30%.
* **Output:** Batch risk score, risk tier, projected financial loss, and recommended OTC markdown percentage.

#### 3.3.3 FR-06: LP Redistribution Optimization and Atomic Execution
The system shall compute optimal stock transfers between branches and execute approved transfers atomically.
* **Processing:** Formulate a Linear Program maximizing net recovered value (prevented expiry value minus inter-branch transport cost) subject to donor surplus bounds, recipient demand capacity, and minimum shelf-life constraints. Upon Pharmacist/Admin approval, decrement the donor batch, credit or create the recipient batch, and log the transfer in a single transaction.
* **Output:** Ranked list of recommended transfer routes with net savings and updated branch inventory states.

#### 3.3.4 FR-07: Safety-Stock Reorder Alerts
The system shall continuously monitor inventory coverage against supplier lead times.
* **Processing:** Calculate `days_of_cover` from current non-expired stock divided by forecasted daily demand. Flag any SKU where `days_of_cover < safety_stock_days + lead_time_days`.
* **Output:** Prioritized reorder alert list specifying deficit units and urgency level.

### 3.4 Conversational Intelligence

#### 3.4.1 FR-08: Grounded AI Copilot
The system shall provide a natural-language assistant grounded strictly in live SQL and ML outputs.
* **Processing:** Retrieve live branch inventory, risk summaries, forecast metrics, and LP transfer proposals from the database/ML layer, inject them as structured context into Gemini 2.5 Flash (with a deterministic SQL/ML fallback engine when offline or unconfigured), and return factual answers without fabricating unverified stock figures.
* **Output:** Natural-language operational response citing live batch IDs, SKUs, and metrics.

### 3.5 Functional Requirements Summary

| ID | Requirement | Primary Output |
| :--- | :--- | :--- |
| **FR-01** | Google OAuth 2.0 & Sessions | Verified user session and `HttpOnly` cookie |
| **FR-02** | Batch CRUD & CSV I/O | Validated batch records and CSV reports |
| **FR-03** | Strict FEFO Dispensing | Atomic batch deductions and audit logs |
| **FR-04** | Ridge Demand Forecasting | 14-day SKU demand series and accuracy |
| **FR-05** | Expiry Risk & Markdowns | 0–100 risk score, tier, and 15–30% OTC discount |
| **FR-06** | LP Redistribution | Optimal transfer plan and atomic stock move |
| **FR-07** | Safety-Stock Alerts | Low-cover SKU reorder notifications |
| **FR-08** | Grounded AI Copilot | SQL/ML-grounded natural language responses |

---

## 4. Non-Functional and Interface Requirements

### 4.1 Performance Requirements
* **NFR-01:** Standard inventory read and FEFO dispensing API endpoints shall respond within 300 ms under nominal multi-branch load.
* **NFR-02:** Ridge Regression forecasting and SciPy LP redistribution solves across active network SKUs shall complete within 2.0 seconds per optimization cycle.

### 4.2 Reliability and Data Integrity Requirements
* **NFR-03:** All multi-record mutations (FEFO dispensing across multiple batches, inter-branch transfers, and bulk CSV imports) shall execute within ACID-compliant SQLAlchemy transactions with automatic rollback on exception.
* **NFR-04:** If the external Gemini API is unreachable or unconfigured, the AI Copilot shall degrade gracefully to a deterministic SQL/ML query engine without returning HTTP 500 errors.

### 4.3 Security and Privacy Requirements
* **NFR-05:** No plaintext passwords shall be stored; authentication relies exclusively on Google OAuth 2.0 ID token verification.
* **NFR-06:** Session identifiers shall be stored hashed (HMAC-SHA256) and transmitted via `HttpOnly` cookies to mitigate XSS token theft.
* **NFR-07:** Every mutating API endpoint shall enforce server-side role verification (`Partner Clinic`, `Pharmacist`, `Admin`) and validate payloads via Pydantic schemas.

### 4.4 Usability and Maintainability
* **NFR-08:** The web interface shall visually distinguish risk tiers (`Safe`, `Watch`, `High Risk`, `Expired`) using accessible status badges and interactive charts.
* **NFR-09:** Backend business logic shall maintain strict modular separation between API routers, SQLAlchemy models, ML/LP optimization services, and authentication middleware.

### 4.5 Portability and Scalability
* **NFR-10:** The application shall be packaged as a multi-stage Docker image capable of running identically on local developer machines and cloud container platforms (Render).
* **NFR-11:** Database connectivity shall switch seamlessly between SQLite and PostgreSQL via the `DATABASE_URL` environment variable.

### 4.6 Hardware and Software Interfaces

| Component | Technology / Interface Purpose |
| :--- | :--- |
| **Frontend UI** | React, TypeScript, Vite, Tailwind CSS (responsive desktop/mobile web) |
| **Backend API** | Python 3.11+, FastAPI, Uvicorn RESTful JSON over HTTPS |
| **Persistence** | SQLAlchemy ORM interfacing with SQLite or PostgreSQL |
| **ML & Solver** | Scikit-Learn (Ridge Regression) and SciPy (`optimize.linprog`) |
| **Identity** | Google Identity Services (OAuth 2.0 ID Token verification) |
| **AI Engine** | Google GenAI SDK (Gemini 2.5 Flash) with SQL/ML fallback |

---

## 5. System Architecture and Use Case Model

### 5.1 Architectural Overview
MediCycle employs a four-tier layered architecture:

1. **Presentation Layer (`React + TypeScript`):** Renders public telemetry, branch dashboards, batch ledgers, forecast charts, LP transfer maps, and the AI Copilot drawer.
2. **API & Security Gateway Layer (`FastAPI + Pydantic + RBAC`):** Validates incoming HTTP requests, verifies HMAC-SHA256 session cookies, and enforces role permissions.
3. **Domain & Optimization Engine:** Encapsulates the FEFO allocator, Ridge Regression forecaster, Expiry Risk scorer, SciPy LP solver, and Copilot context builder.
4. **Relational Persistence Layer (`SQLAlchemy`):** Manages transactional storage across `Branches`, `Users`, `Sessions`, `Medicines`, `Batches`, `DispensingLogs`, `Transfers`, and `AuditLogs`.

```mermaid
flowchart TB
  subgraph L1["1. Presentation Layer"]
    UI["React + TypeScript SPA\nDashboards, Batch Ledger, Forecast Charts, Redistribution Map"]
    CopilotUI["Grounded AI Copilot Drawer\nNatural Language Queries & Live Telemetry"]
  end

  subgraph L2["2. API & Security Gateway Layer"]
    API["FastAPI REST Backend + RBAC Middleware\nGoogle OAuth 2.0 Verification, HMAC-SHA256 HttpOnly Sessions, Pydantic Validation"]
  end

  subgraph L3["3. Domain & Optimization Engine"]
    FEFO["FEFO Dispensing & Inventory\nChronological Expiry Allocation, CSV I/O, Reorder Alerts"]
    ML["ML Forecasting & Risk Scorer\nRidge Regression 14d Forecast, 0-100 Risk Score, OTC Markdowns"]
    LP["SciPy LP Redistribution & Copilot\nLinear Programming Transfer Solver & Gemini 2.5 Flash / SQL Engine"]
  end

  subgraph L4["4. Relational Persistence Layer"]
    DB["SQLAlchemy ORM (SQLite / PostgreSQL)\nBranches, Users, Sessions, Medicines, Batches, DispensingLogs, Transfers, AuditLogs"]
  end

  subgraph L5["Supporting Testing & Deployment"]
    QA["pytest + FastAPI TestClient | TypeScript + Vite Build | Multi-Stage Docker (Render)"]
  end

  L1 --> API
  API --> FEFO
  API --> ML
  API --> LP
  FEFO --> DB
  ML --> DB
  LP --> DB
  QA -.-> DB
```
*Figure 1: System Architecture of MediCycle*

### 5.2 Primary Use Cases

#### 5.2.1 UC-01: Dispense Medicine via FEFO
* **Primary Actor:** Partner Clinic / Pharmacist
* **Preconditions:** User is authenticated and target branch holds active stock for the requested SKU.
* **Main Flow:**
  1. User submits SKU ID and required unit quantity for dispensing.
  2. System retrieves non-expired batches sorted by `expiry_date ASC`.
  3. System deducts units across batches until the requested quantity is satisfied, marking exhausted batches as `Depleted`.
  4. System writes dispensing and audit logs and commits the transaction.
* **Alternative Flow:** If total non-expired stock is less than requested units, the transaction is aborted and an insufficient-stock error is returned.

#### 5.2.2 UC-02: Execute LP Inter-Branch Redistribution
* **Primary Actor:** Pharmacist / Admin
* **Preconditions:** At least one branch has near-expiry surplus stock and another branch exhibits predicted demand deficit.
* **Main Flow:**
  1. User requests LP redistribution recommendations.
  2. Solver evaluates expiry risk, demand forecasts, and transport costs to output optimal transfer pairs.
  3. Pharmacist approves a recommended transfer route.
  4. System atomically decrements donor batch quantity, adds inventory to the recipient branch, and logs the transfer.

#### 5.2.3 UC-03: Query Grounded AI Copilot
* **Primary Actor:** Partner Clinic / Pharmacist / Admin
* **Main Flow:**
  1. User enters a natural-language question regarding stock risk, forecasts, or transfers.
  2. System queries current SQL tables and ML summaries for the user's scope.
  3. Copilot synthesizes a grounded answer referencing actual batch numbers and metrics.

---

## 6. Data Requirements and Software Testing

### 6.1 Relational Data Model

| Entity Table | Key Attributes |
| :--- | :--- |
| `branches` | `id`, `name`, `city`, `latitude`, `longitude` |
| `users` | `id`, `email`, `name`, `role`, `branch_id`, `google_sub` |
| `sessions` | `id`, `user_id`, `token_hash`, `expires_at`, `revoked` |
| `medicines` | `sku`, `name`, `category`, `is_otc`, `safety_stock_days`, `lead_time_days` |
| `batches` | `id`, `branch_id`, `sku`, `batch_no`, `mfg_date`, `expiry_date`, `qty`, `unit_cost`, `status` |
| `dispensing_logs` | `id`, `branch_id`, `sku`, `batch_id`, `qty_dispensed`, `dispensed_at` |
| `audit_logs` | `id`, `user_id`, `action`, `entity_type`, `entity_id`, `details`, `timestamp` |

### 6.2 Software Testing Tools (STT)
* **Backend & ML Verification:** `pytest` with FastAPI `TestClient` covering authentication RBAC rules, batch validation, FEFO multi-batch deduction, Ridge Regression forecasting shapes/metrics, SciPy LP transfer constraints, and Copilot grounding.
* **Frontend Verification:** TypeScript static type-checking (`tsc --noEmit` / `tsc -b`) and Vite production bundling (`vite build`).
* **End-to-End Deployment Verification:** Live browser and API health verification on the deployed Render environment (https://medicycle-gdtj.onrender.com/).

### 6.3 Stopping Criteria (When to Stop Testing)
Testing for the release milestone is concluded when all of the following criteria are satisfied:

1. **100% Core Test Pass Rate:** All automated `pytest` unit and integration test suites pass with zero failures.
2. **Clean Frontend Build:** `tsc` and `vite build` complete with zero compilation or type errors.
3. **Defect Closure:** All Severity-1 (critical/data-corruption) and Severity-2 (major functional/RBAC) defects are resolved and regression-tested.
4. **Live Telemetry Verification:** Deployed public and authenticated endpoints return verified HTTP 200 responses backed by live database records.

---

## 7. Limitations, Risks, and Traceability

### 7.1 Current Limitations and Future Enhancements
* **Cold-Start Forecasting:** Newly onboarded medicines with fewer than 14 days of dispensing history rely on baseline moving averages until sufficient 90-day log depth accumulates.
* **Future Enhancements:** Integration with barcode/QR batch scanners at pharmacy counters, automated supplier purchase-order generation, and multi-hop courier routing optimization.

### 7.2 Requirements Traceability Matrix

| Req ID | System Module | Verification Method |
| :--- | :--- | :--- |
| **FR-01** | Auth Router & Session Middleware | Google token mock & RBAC permission tests (`pytest`) |
| **FR-02** | Inventory Router & CSV Parser | Date validation & CSV import/export integration tests |
| **FR-03** | FEFO Dispensing Service | Multi-batch chronological deduction & depletion tests |
| **FR-04** | Ridge Forecasting Service | 90-day feature pipeline & 14-day forecast output assertions |
| **FR-05** | Expiry Risk & Markdown Engine | Risk score bounds & OTC discount tier unit tests |
| **FR-06** | SciPy LP Redistribution Solver | Constraint satisfaction & atomic transfer rollback tests |
| **FR-07** | Reorder Alert Monitor | Lead-time & safety-stock threshold boundary tests |
| **FR-08** | Grounded AI Copilot Service | Live SQL/ML context injection & fallback verification tests |
