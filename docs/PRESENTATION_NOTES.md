# MediCycle — 10-Minute Presentation Script & Cross-Questioning Guide

**Live Site:** https://medicycle-gdtj.onrender.com/  
**GitHub:** https://github.com/TishaSarkar541/medicycle  
**Presentation Deck:** [MediCycle_Presentation.pptx](MediCycle_Presentation.pptx)  
**Team:** Tisha Sarkar (`LCB2025053`), Yashitha (`LCB2025026`), Samruddhi More (`LCI2025047`), Akshaya (`LCI2025009`)

---

## 1. 10-Minute Speaking Script (5 Slides = 2 Min / Slide)

### Slide 1 — `01 / PROBLEM`: MediCycle: Eliminating Medicine Expiry Waste (0:00 – 2:00)
* **The Core Problem:** Up to 30% of medicines expire unused in small clinics because static logs cannot predict 14-day demand before expiry dates pass.
* **Financial & Operational Loss:** Discarded batches and disposal fees drain clinic budgets while staff waste hours manually checking shelf dates.
* **Patient Care Gap:** Unbalanced stock causes local shortages in one branch while nearby clinics hold expiring surplus.

### Slide 2 — `02 / APPROACH`: System Approach & Software Engineering Role (2:00 – 4:00)
* **5-Step Pipeline:** `01 Batch Logging` → `02 14-Day Forecast` → `03 Risk Scoring` → `04 Transfer Solver` → `05 FEFO Copilot`.
* **Software Engineering Role:**
  * **Modular 4-Layer Architecture:** Decoupled React UI, Python FastAPI backend, Ridge/SciPy ML engine, and SQLite/PostgreSQL database.
  * **Fail-Safe Data Integrity:** Hard-coded First-Expired-First-Out (FEFO) validation locks out expired batches at the database level.
  * **Security & Automated Testing:** Google OAuth Role-Based Access Control (RBAC) and automated route verification tests (`pytest`).

### Slide 3 — `03 / TRADE-OFFS`: Why This Approach Over Alternatives? (4:00 – 6:00)
* **Key Takeaway:** Lightweight CPU-friendly math and nightly batching deliver clinical reliability without GPU or server overhead.
* **Demand Forecast:** **Ridge Regression** over Deep Learning (LSTM) — runs fast on basic clinic CPUs with small datasets; zero GPU cost.
* **Transfer Planner:** **SciPy HiGHS Solver** over Greedy Manual Rules — mathematically guarantees medicine savings exceed transport cost.
* **Shelf Rotation:** **Automated FEFO** over FIFO / Manual Checks — dispenses earliest-expiring valid stock first; prevents human error.
* **Compute Cycle:** **Nightly Batch Runs** over Real-Time Recalculation — cuts server load while keeping daily clinic forecasts accurate.

### Slide 4 — `04 / INNOVATION`: Innovation: Why Not Just ChatGPT or Spreadsheets? (6:00 – 8:00)
* **Baseline (Generic Inventory Tools):** Static stock counters only, zero 14-day demand prediction, no multi-branch transfer math — reactive tracking only.
* **Unsafe for Math (General AI / ChatGPT):** Hallucinates math, lacks live batch state, cannot enforce database locks, fails in offline environments — unreliable for clinical stock.
* **MediCycle's Hybrid Innovation:** Ridge + SciPy math solvers, grounded Gemini Q&A copilot, offline template fallbacks, and **LLMs never touch stock math** — safe, deterministic & explainable.

### Slide 5 — `05 / OUTCOMES`: Verified Outcomes & Measurable Results (8:00 – 10:00)
* **0% Expired Medicine Dispensed** — hard-locked by FEFO validation.
* **6 Connected Clinic Branches** · **29 Active Batches Across 12 Medicine Types** · **2,437 Dispensing Records Processed**.
* **Production Deployment:** Live deployment on Render (`https://medicycle-gdtj.onrender.com/`) proving lightweight ML, linear optimization, and disciplined Software Engineering prevent avoidable medicine waste.

---

## 2. Cross-Questioning Viva Q&A Bank (For 25 Marks)

1. **"What was the role of Software Engineering in this project? Isn't it just ML?"**  
   *Answer:* ML alone doesn't prevent waste—without Software Engineering (4-layer architecture, database-level FEFO locks blocking expired stock, Google OAuth RBAC, atomic transfer transactions, automated `pytest` route verification, and Docker deployment), predictions cannot safely manage clinical inventory.
2. **"Why Ridge Regression instead of LSTM / Deep Learning, and why SciPy HiGHS instead of greedy rules?"**  
   *Answer:* Clinic datasets are small and tabular, so Ridge runs fast on basic CPUs with zero GPU overhead while resisting overfitting. For transfers, greedy rules can make locally suboptimal choices or ignore transport cost, whereas SciPy HiGHS Linear Programming mathematically guarantees net medicine savings exceed transport cost.
3. **"How is this different from ChatGPT?"**  
   *Answer:* ChatGPT hallucinates arithmetic, lacks live database state, and cannot enforce transaction locks. In MediCycle, LLMs never touch stock math—all forecasts, risk scores, FEFO locks, and transfer quantities are deterministic Ridge/SciPy/SQL outputs, and the Copilot (with offline fallback) only explains verified live telemetry.
4. **"What tool did you use for Software Testing (STT) and when do you stop testing?"**  
   *Answer:* We used **`pytest` + FastAPI `TestClient`** for backend/RBAC/FEFO/ML verification, **`tsc` + `vite build`** for frontend type/bundle verification, and live Render smoke testing. We stop testing when 100% of core functional/RBAC/FEFO/ML tests pass, zero Severity-1/2 defects remain, and production endpoints verify cleanly.
