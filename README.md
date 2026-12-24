# TrueCost

**TrueCost** is a modest, commission-free **Total Cost & Education Loan ROI Co-Pilot** for international STEM students—launching with **USA, Germany, and Canada** and structured cleanly to expand to additional countries and programs.

Every number in the system is produced by a **deterministic Python financial engine** (never delegated to an LLM) and linked to explicit source metadata (`source_name`, `source_url`, `last_updated`, `confidence_level`, and `methodology_note`).

> **Data Accountability Notice:** Initial MVP datasets are marked `Seeded Reference — Verify Before Production` and reference real official domains (university bursar portals, BLS, USCIS, U.S. Dept. of State, Auswärtiges Amt, Destatis, DAAD, IRCC, Statistics Canada, and bank loan schedules). No live scraping or synthetic placeholder URLs are fabricated.

## Monorepo Layout

```text
truecost/
├── database/
│   ├── migrations/001_initial_schema.sql   # PostgreSQL / Supabase schema + RLS policies
│   ├── seeds/                              # Verifiable JSON reference datasets
│   ├── seed.sql                            # Generated SQL seed script
│   ├── generate_seed_sql.py                # Deterministic SQL generator
│   └── verify_seeds.py                     # Automated provenance & policy verifier
├── ingestion/
│   ├── registry.py                         # Authoritative public source registry
│   ├── loader.py                           # Freshness & domain audit loader
│   └── README.md                           # Guide for adding new countries/programs
├── backend/
│   ├── app/
│   │   ├── main.py                         # FastAPI entrypoint
│   │   ├── finance_engine.py               # True Cost, FX, Moratorium, EMI, ROI, M1-M6 Stress Test, Risk Score
│   │   ├── ved_engine.py                   # Multilingual (EN / HI / PA) RAG-grounded assistant
│   │   ├── repository.py                   # Local SQLite mirror (Postgres/Supabase-ready schema parity)
│   │   ├── schemas.py                      # Pydantic v2 contracts
│   │   └── routes/                         # /api/catalog, /api/analyze, /api/alumni/*, /api/ved/chat
│   ├── tests/                              # pytest suite (math, API, Ved, seed verification)
│   └── requirements.txt
└── frontend/
    └── src/
        ├── app/                            # Next.js App Router workspace (editorial alabaster UI)
        ├── components/                     # 5-step flow, Alumni module, Ved slide-over drawer
        └── lib/                            # API client, TS contracts, tabular formatters
```

## Quick Start

### 1. Environment Configuration
Create a local `.env` file (optional) with `LLM_PROVIDER=gemini`, `LLM_MODEL=gemini-3.5-flash-lite`, and `LLM_API_KEY=<your-key>` if enabling live LLM responses for Ved. On Render, set these directly in the service's **Environment** settings.
No API keys are required to run locally:
- Without `DATABASE_URL`, the backend seeds and runs against a local SQLite mirror matching `001_initial_schema.sql`.
- Without `LLM_API_KEY`, **Ved** runs in strict **deterministic RAG-grounded mode** across English, Hindi, and Punjabi. To enable an OpenAI-compatible or Anthropic model, configure `LLM_PROVIDER` and `LLM_API_KEY` in `.env`.

### 2. Verify Seed Data & Registry
```bash
python database/verify_seeds.py
python database/generate_seed_sql.py
python ingestion/loader.py
```

### 3. Run the Backend API (FastAPI)
```bash
pip install -r backend/requirements.txt
uvicorn app.main:app --app-dir backend --reload --port 8000
```
API docs are available at `http://127.0.0.1:8000/docs`.

### 4. Run the Frontend Workspace (Next.js)
```bash
cd frontend
pnpm install
pnpm dev
```
Open `http://localhost:3000`.

### 5. Run Automated Tests
```bash
pytest backend/tests -v
```

## PostgreSQL / Supabase Setup
To deploy against PostgreSQL or Supabase:
1. Run `database/migrations/001_initial_schema.sql`.
2. Run `database/seed.sql`.
3. Set `DATABASE_URL` in `.env`.

## Key Design & Policy Guarantees
- **Zero Paid-Placement Policy**: Core loan comparison ranks strictly ascending by total lifetime repayment (principal + staged moratorium interest + repayment interest + processing fee). Sponsored/affiliate demo records are quarantined in a separate disclosure drawer.
- **Deterministic Risk Scoring**: Weighted Green / Yellow / Red score combining EMI-to-net-salary ratio (45%), STEM field job-market strength (30%), and post-study work visa duration (25%), with an automatic Red guardrail above 55% EMI-to-net-salary.
- **Educational Disclaimer**: Ved and all calculator views explicitly state that outputs are educational guidance only, not licensed financial, legal, or immigration advice.
