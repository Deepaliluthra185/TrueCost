-- TrueCost — PostgreSQL / Supabase Initial Schema
-- Migration: 001_initial_schema.sql
-- Purpose: Commission-free Total Cost & Education Loan ROI Co-Pilot
-- Note: Every analytical entity enforces source provenance columns
--       (source_name, source_url, last_updated, confidence_level, methodology_note).

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enumerations for strict data integrity
DO $$ BEGIN
    CREATE TYPE confidence_level_enum AS ENUM (
        'Official',
        'Government',
        'Bank Schedule',
        'Alumni Verified',
        'Estimate'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE lender_type_enum AS ENUM (
        'Public Bank',
        'Private Bank',
        'NBFC',
        'International Lender'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE moratorium_interest_mode_enum AS ENUM (
        'simple',
        'compound'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE moderation_status_enum AS ENUM (
        'pending',
        'verified',
        'rejected'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE post_category_enum AS ENUM (
        'alumni_qa',
        'consultant_pitch'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 1. Countries (FX, post-study work visa rules, tax/inflation assumptions)
CREATE TABLE IF NOT EXISTS countries (
    code                        TEXT PRIMARY KEY,              -- e.g., 'USA', 'DEU', 'CAN'
    name                        TEXT NOT NULL,
    currency_code               TEXT NOT NULL,                 -- 'USD', 'EUR', 'CAD'
    currency_symbol             TEXT NOT NULL,
    inr_per_unit                NUMERIC(10, 4) NOT NULL CHECK (inr_per_unit > 0),
    post_study_work_visa_months INTEGER NOT NULL CHECK (post_study_work_visa_months >= 0),
    visa_program_name           TEXT NOT NULL,
    effective_tax_rate          NUMERIC(5, 4) NOT NULL CHECK (effective_tax_rate >= 0 AND effective_tax_rate < 0.65),
    annual_wage_growth          NUMERIC(5, 4) NOT NULL DEFAULT 0.04,
    annual_living_inflation     NUMERIC(5, 4) NOT NULL DEFAULT 0.03,
    campus_image_path           TEXT,
    work_permit_notes           TEXT NOT NULL,
    verification_status         TEXT NOT NULL DEFAULT 'Seeded Reference — Verify Before Production',
    source_name                 TEXT NOT NULL,
    source_url                  TEXT NOT NULL CHECK (source_url ~ '^https?://'),
    last_updated                DATE NOT NULL,
    confidence_level            confidence_level_enum NOT NULL,
    methodology_note            TEXT NOT NULL,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Programs (Universities & STEM Courses with itemized Total Cost & labor data)
CREATE TABLE IF NOT EXISTS programs (
    id                          TEXT PRIMARY KEY,
    country_code                TEXT NOT NULL REFERENCES countries(code) ON DELETE RESTRICT,
    university_name             TEXT NOT NULL,
    city                        TEXT NOT NULL,
    course_name                 TEXT NOT NULL,
    degree_level                TEXT NOT NULL CHECK (degree_level IN ('Bachelors', 'Masters', 'MBA / PG', 'Diploma / Other')),
    field_category              TEXT NOT NULL CHECK (field_category IN (
        'Computer Science & AI',
        'Engineering (Other)',
        'Data & Analytics',
        'MBA & Management',
        'Finance, Accounting & B.Com / Econ',
        'Public Policy & Law',
        'Health & Biosciences'
    )),
    stem_field                  TEXT NOT NULL,                 -- Kept for domain specificity / backwards compatibility
    is_stem                     BOOLEAN NOT NULL DEFAULT FALSE,
    duration_months             INTEGER NOT NULL CHECK (duration_months BETWEEN 6 AND 60),
    -- Itemized costs in local country currency
    tuition_total_local         NUMERIC(12, 2) NOT NULL CHECK (tuition_total_local >= 0),
    mandatory_fees_local        NUMERIC(12, 2) NOT NULL CHECK (mandatory_fees_local >= 0),
    health_insurance_annual_local NUMERIC(10, 2) NOT NULL CHECK (health_insurance_annual_local >= 0),
    living_monthly_local        NUMERIC(10, 2) NOT NULL CHECK (living_monthly_local >= 0),
    visa_and_flights_local      NUMERIC(10, 2) NOT NULL CHECK (visa_and_flights_local >= 0),
    housing_deposit_local       NUMERIC(10, 2) NOT NULL CHECK (housing_deposit_local >= 0),
    one_time_setup_local        NUMERIC(10, 2) NOT NULL CHECK (one_time_setup_local >= 0),
    -- Labor market & salary benchmarks (annual gross in local currency)
    salary_worst_local          NUMERIC(12, 2) NOT NULL CHECK (salary_worst_local > 0),
    salary_likely_local         NUMERIC(12, 2) NOT NULL CHECK (salary_likely_local >= salary_worst_local),
    salary_best_local           NUMERIC(12, 2) NOT NULL CHECK (salary_best_local >= salary_likely_local),
    job_market_strength_score   NUMERIC(4, 2) NOT NULL CHECK (job_market_strength_score BETWEEN 0 AND 100),
    job_market_outlook_note     TEXT NOT NULL,
    verification_status         TEXT NOT NULL DEFAULT 'Seeded Reference — Verify Before Production',
    -- Primary tuition provenance
    source_name                 TEXT NOT NULL,
    source_url                  TEXT NOT NULL CHECK (source_url ~ '^https?://'),
    last_updated                DATE NOT NULL,
    confidence_level            confidence_level_enum NOT NULL,
    methodology_note            TEXT NOT NULL,
    -- Labor stats provenance
    labor_source_name           TEXT NOT NULL,
    labor_source_url            TEXT NOT NULL CHECK (labor_source_url ~ '^https?://'),
    labor_last_updated          DATE NOT NULL,
    labor_confidence_level      confidence_level_enum NOT NULL,
    -- Living / visa provenance
    living_source_name          TEXT NOT NULL,
    living_source_url           TEXT NOT NULL CHECK (living_source_url ~ '^https?://'),
    living_last_updated         DATE NOT NULL,
    living_confidence_level     confidence_level_enum NOT NULL,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_programs_country ON programs(country_code);
CREATE INDEX IF NOT EXISTS idx_programs_field ON programs(stem_field);

-- 3. Loan Products (Commission-free core catalog + strictly segregated sponsored flag)
CREATE TABLE IF NOT EXISTS loan_products (
    id                          TEXT PRIMARY KEY,
    lender_name                 TEXT NOT NULL,
    product_name                TEXT NOT NULL,
    lender_type                 lender_type_enum NOT NULL,
    currency_code               TEXT NOT NULL DEFAULT 'INR',   -- 'INR' or 'USD' (for international lenders)
    base_interest_rate_pct      NUMERIC(5, 2) NOT NULL CHECK (base_interest_rate_pct > 0 AND base_interest_rate_pct < 30),
    processing_fee_pct          NUMERIC(5, 2) NOT NULL CHECK (processing_fee_pct >= 0 AND processing_fee_pct <= 10),
    processing_fee_flat_inr     NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (processing_fee_flat_inr >= 0),
    collateral_required         BOOLEAN NOT NULL,
    collateral_note             TEXT NOT NULL,
    max_tenure_years            INTEGER NOT NULL CHECK (max_tenure_years BETWEEN 1 AND 20),
    moratorium_grace_months     INTEGER NOT NULL DEFAULT 6 CHECK (moratorium_grace_months BETWEEN 0 AND 24),
    moratorium_interest_mode    moratorium_interest_mode_enum NOT NULL,
    partial_interest_during_study BOOLEAN NOT NULL DEFAULT FALSE,
    tax_benefit_section_80e     BOOLEAN NOT NULL DEFAULT FALSE,
    countries_supported         TEXT[] NOT NULL,
    -- Strict Zero Paid-Placement segregation
    is_sponsored                BOOLEAN NOT NULL DEFAULT FALSE,
    sponsorship_disclosure      TEXT,
    verification_status         TEXT NOT NULL DEFAULT 'Seeded Reference — Verify Before Production',
    source_name                 TEXT NOT NULL,
    source_url                  TEXT NOT NULL CHECK (source_url ~ '^https?://'),
    last_updated                DATE NOT NULL,
    confidence_level            confidence_level_enum NOT NULL,
    methodology_note            TEXT NOT NULL,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_sponsored_disclosure CHECK (
        (is_sponsored = FALSE AND sponsorship_disclosure IS NULL)
        OR (is_sponsored = TRUE AND sponsorship_disclosure IS NOT NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_loans_sponsored ON loan_products(is_sponsored);
CREATE INDEX IF NOT EXISTS idx_loans_type ON loan_products(lender_type);

-- 4. Alumni Anonymous Cost & Salary Submissions
CREATE TABLE IF NOT EXISTS alumni_submissions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    country_code                TEXT NOT NULL REFERENCES countries(code) ON DELETE RESTRICT,
    university_name             TEXT NOT NULL,
    course_name                 TEXT NOT NULL,
    graduation_year             INTEGER NOT NULL CHECK (graduation_year BETWEEN 2015 AND 2030),
    actual_tuition_total_local  NUMERIC(12, 2) NOT NULL CHECK (actual_tuition_total_local >= 0),
    actual_monthly_living_local NUMERIC(10, 2) NOT NULL CHECK (actual_monthly_living_local >= 0),
    starting_salary_annual_local NUMERIC(12, 2) CHECK (starting_salary_annual_local IS NULL OR starting_salary_annual_local >= 0),
    months_to_first_job         INTEGER CHECK (months_to_first_job IS NULL OR months_to_first_job BETWEEN 0 AND 36),
    lender_used                 TEXT,
    notes                       TEXT,
    moderation_status           moderation_status_enum NOT NULL DEFAULT 'pending',
    verification_tag            TEXT NOT NULL DEFAULT 'Pending Review',
    source_name                 TEXT NOT NULL DEFAULT 'Anonymous Alumni Submission',
    source_url                  TEXT NOT NULL DEFAULT 'https://truecost.local/community',
    last_updated                DATE NOT NULL DEFAULT CURRENT_DATE,
    confidence_level            confidence_level_enum NOT NULL DEFAULT 'Alumni Verified',
    methodology_note            TEXT NOT NULL DEFAULT 'Self-reported anonymous submission; pending document/email moderation if unverified.',
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_alumni_status ON alumni_submissions(moderation_status);
CREATE INDEX IF NOT EXISTS idx_alumni_country ON alumni_submissions(country_code);

-- 5. Community Q&A Board (Separated: Alumni Q&A vs Consultant/Agent Pitches)
CREATE TABLE IF NOT EXISTS community_posts (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category                    post_category_enum NOT NULL,
    country_code                TEXT REFERENCES countries(code) ON DELETE SET NULL,
    author_label                TEXT NOT NULL,                 -- e.g. 'Anonymous MS CS Alumni (2024)'
    title                       TEXT NOT NULL,
    body                        TEXT NOT NULL,
    is_verified_alumni          BOOLEAN NOT NULL DEFAULT FALSE,
    has_commercial_disclosure   BOOLEAN NOT NULL DEFAULT FALSE,
    reply_count                 INTEGER NOT NULL DEFAULT 0,
    helpful_count               INTEGER NOT NULL DEFAULT 0,
    source_name                 TEXT NOT NULL DEFAULT 'TrueCost Community Board',
    source_url                  TEXT NOT NULL DEFAULT 'https://truecost.local/community',
    last_updated                DATE NOT NULL DEFAULT CURRENT_DATE,
    confidence_level            confidence_level_enum NOT NULL DEFAULT 'Alumni Verified',
    methodology_note            TEXT NOT NULL,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_community_category ON community_posts(category);

-- 6. Data Ingestion Audit Log
CREATE TABLE IF NOT EXISTS ingestion_runs (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_key                  TEXT NOT NULL,
    source_domain               TEXT NOT NULL,
    status                      TEXT NOT NULL CHECK (status IN ('loaded', 'skipped', 'failed')),
    records_processed           INTEGER NOT NULL DEFAULT 0,
    notes                       TEXT,
    executed_at                 TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Optional Supabase RLS posture (public read for verified/reference catalog, insert-only for anonymous submissions)
ALTER TABLE countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE loan_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE alumni_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE community_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_countries" ON countries;
CREATE POLICY "public_read_countries" ON countries FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "public_read_programs" ON programs;
CREATE POLICY "public_read_programs" ON programs FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "public_read_loans" ON loan_products;
CREATE POLICY "public_read_loans" ON loan_products FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "public_read_verified_alumni" ON alumni_submissions;
CREATE POLICY "public_read_verified_alumni" ON alumni_submissions FOR SELECT USING (moderation_status IN ('verified', 'pending'));

DROP POLICY IF EXISTS "public_insert_alumni" ON alumni_submissions;
CREATE POLICY "public_insert_alumni" ON alumni_submissions FOR INSERT WITH CHECK (moderation_status = 'pending');

DROP POLICY IF EXISTS "public_read_community" ON community_posts;
CREATE POLICY "public_read_community" ON community_posts FOR SELECT USING (TRUE);
