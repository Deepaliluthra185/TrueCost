"""Data repository layer for TrueCost.

Uses a zero-config local SQLite mirror seeded automatically from /database/seeds/*.json
so the app runs cleanly out of the box while preserving 100% schema parity with the
PostgreSQL / Supabase migration in /database/migrations/001_initial_schema.sql.
"""

from __future__ import annotations

import json
import sqlite3
import uuid
from datetime import date
from pathlib import Path
from typing import Optional

from app.config import settings
from app.schemas import (
    AlumniSubmissionCreate,
    AlumniSubmissionRecord,
    CommunityPostCreate,
    CommunityPostRecord,
    CountryRecord,
    LoanProductRecord,
    OriginRecord,
    ProgramRecord,
    ScholarshipRecord,
)


class TrueCostRepository:
    def __init__(self, sqlite_path: Optional[Path] = None, seeds_dir: Optional[Path] = None) -> None:
        self.sqlite_path = sqlite_path or settings.local_sqlite_path
        self.seeds_dir = seeds_dir or settings.seeds_dir
        self._init_and_seed()

    def _connect(self) -> sqlite3.Connection:
        self.sqlite_path.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(str(self.sqlite_path))
        conn.row_factory = sqlite3.Row
        return conn

    def _init_and_seed(self) -> None:
        with self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS countries (
                    code TEXT PRIMARY KEY,
                    payload TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS programs (
                    id TEXT PRIMARY KEY,
                    country_code TEXT NOT NULL,
                    payload TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS loan_products (
                    id TEXT PRIMARY KEY,
                    is_sponsored INTEGER NOT NULL DEFAULT 0,
                    payload TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS alumni_submissions (
                    id TEXT PRIMARY KEY,
                    country_code TEXT NOT NULL,
                    moderation_status TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    payload TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS community_posts (
                    id TEXT PRIMARY KEY,
                    category TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    payload TEXT NOT NULL
                );
                """
            )
            # Idempotent seed refresh for reference catalog tables
            countries = json.loads((self.seeds_dir / "countries.json").read_text(encoding="utf-8"))
            for row in countries:
                conn.execute(
                    "INSERT OR REPLACE INTO countries (code, payload) VALUES (?, ?)",
                    (row["code"], json.dumps(row)),
                )

            programs = json.loads((self.seeds_dir / "programs.json").read_text(encoding="utf-8"))
            for row in programs:
                conn.execute(
                    "INSERT OR REPLACE INTO programs (id, country_code, payload) VALUES (?, ?, ?)",
                    (row["id"], row["country_code"], json.dumps(row)),
                )

            loans = json.loads((self.seeds_dir / "loan_products.json").read_text(encoding="utf-8"))
            for row in loans:
                conn.execute(
                    "INSERT OR REPLACE INTO loan_products (id, is_sponsored, payload) VALUES (?, ?, ?)",
                    (row["id"], 1 if row.get("is_sponsored") else 0, json.dumps(row)),
                )

            # Seed community tables only if empty so user submissions persist across restarts
            sub_count = conn.execute("SELECT COUNT(*) FROM alumni_submissions").fetchone()[0]
            if sub_count == 0:
                community = json.loads(
                    (self.seeds_dir / "alumni_community.json").read_text(encoding="utf-8")
                )
                for row in community["submissions"]:
                    conn.execute(
                        "INSERT INTO alumni_submissions (id, country_code, moderation_status, created_at, payload) VALUES (?, ?, ?, ?, ?)",
                        (row["id"], row["country_code"], row["moderation_status"], row["last_updated"], json.dumps(row)),
                    )

            post_count = conn.execute("SELECT COUNT(*) FROM community_posts").fetchone()[0]
            if post_count == 0:
                community = json.loads(
                    (self.seeds_dir / "alumni_community.json").read_text(encoding="utf-8")
                )
                for row in community["posts"]:
                    conn.execute(
                        "INSERT INTO community_posts (id, category, created_at, payload) VALUES (?, ?, ?, ?)",
                        (row["id"], row["category"], row["last_updated"], json.dumps(row)),
                    )
            conn.commit()

    def list_countries(self) -> list[CountryRecord]:
        with self._connect() as conn:
            rows = conn.execute("SELECT payload FROM countries ORDER BY code").fetchall()
        return [CountryRecord(**json.loads(r["payload"])) for r in rows]

    def list_origins(self) -> list[OriginRecord]:
        path = self.seeds_dir / "origins.json"
        if not path.exists():
            return []
        return [OriginRecord(**row) for row in json.loads(path.read_text(encoding="utf-8"))]

    def get_origin(self, code: str) -> OriginRecord:
        origins = self.list_origins()
        for o in origins:
            if o.code.upper() == code.upper():
                return o
        return origins[0]

    def list_scholarships(
        self,
        country_code: Optional[str] = None,
        degree_level: Optional[str] = None,
        field_category: Optional[str] = None,
    ) -> list[ScholarshipRecord]:
        path = self.seeds_dir / "scholarships.json"
        if not path.exists():
            return []
        rows = [ScholarshipRecord(**r) for r in json.loads(path.read_text(encoding="utf-8"))]
        out: list[ScholarshipRecord] = []
        for s in rows:
            if country_code and s.country_code != country_code.upper():
                continue
            if degree_level and degree_level not in s.degree_levels:
                continue
            if field_category and field_category not in s.field_categories:
                continue
            out.append(s)
        return out

    def get_country(self, code: str) -> Optional[CountryRecord]:
        with self._connect() as conn:
            row = conn.execute("SELECT payload FROM countries WHERE code = ?", (code.upper(),)).fetchone()
        return CountryRecord(**json.loads(row["payload"])) if row else None

    def list_programs(self, country_code: Optional[str] = None) -> list[ProgramRecord]:
        with self._connect() as conn:
            if country_code:
                rows = conn.execute(
                    "SELECT payload FROM programs WHERE country_code = ? ORDER BY id",
                    (country_code.upper(),),
                ).fetchall()
            else:
                rows = conn.execute("SELECT payload FROM programs ORDER BY country_code, id").fetchall()
        return [ProgramRecord(**json.loads(r["payload"])) for r in rows]

    def get_program(self, program_id: str) -> Optional[ProgramRecord]:
        with self._connect() as conn:
            row = conn.execute("SELECT payload FROM programs WHERE id = ?", (program_id,)).fetchone()
        return ProgramRecord(**json.loads(row["payload"])) if row else None

    def list_loans(
        self,
        country_code: Optional[str] = None,
        include_sponsored: bool = True,
        lender_type: Optional[str] = None,
    ) -> list[LoanProductRecord]:
        with self._connect() as conn:
            rows = conn.execute("SELECT payload FROM loan_products ORDER BY id").fetchall()
        products = [LoanProductRecord(**json.loads(r["payload"])) for r in rows]
        result: list[LoanProductRecord] = []
        for lp in products:
            if not include_sponsored and lp.is_sponsored:
                continue
            if country_code and country_code.upper() not in lp.countries_supported:
                continue
            if lender_type and lp.lender_type != lender_type:
                continue
            result.append(lp)
        return result

    def list_alumni_submissions(self, country_code: Optional[str] = None) -> list[AlumniSubmissionRecord]:
        with self._connect() as conn:
            if country_code:
                rows = conn.execute(
                    "SELECT payload FROM alumni_submissions WHERE country_code = ? ORDER BY created_at DESC",
                    (country_code.upper(),),
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT payload FROM alumni_submissions ORDER BY created_at DESC"
                ).fetchall()
        return [AlumniSubmissionRecord(**json.loads(r["payload"])) for r in rows]

    def create_alumni_submission(self, payload: AlumniSubmissionCreate) -> AlumniSubmissionRecord:
        country = self.get_country(payload.country_code)
        if not country:
            raise ValueError(f"Unsupported country code: {payload.country_code}")
        rec = AlumniSubmissionRecord(
            id=str(uuid.uuid4()),
            country_code=payload.country_code.upper(),
            university_name=payload.university_name.strip(),
            course_name=payload.course_name.strip(),
            graduation_year=payload.graduation_year,
            actual_tuition_total_local=round(payload.actual_tuition_total_local, 2),
            actual_monthly_living_local=round(payload.actual_monthly_living_local, 2),
            starting_salary_annual_local=(
                round(payload.starting_salary_annual_local, 2)
                if payload.starting_salary_annual_local is not None
                else None
            ),
            months_to_first_job=payload.months_to_first_job,
            lender_used=payload.lender_used.strip() if payload.lender_used else None,
            notes=payload.notes.strip() if payload.notes else None,
            moderation_status="pending",
            verification_tag="Pending Verification",
            source_name="Anonymous Alumni Submission (Unverified)",
            source_url=country.source_url,
            last_updated=date.today().isoformat(),
            confidence_level="Estimate",
            methodology_note="Self-reported anonymous submission awaiting moderator verification of redacted fee receipt or offer letter.",
        )
        with self._connect() as conn:
            conn.execute(
                "INSERT INTO alumni_submissions (id, country_code, moderation_status, created_at, payload) VALUES (?, ?, ?, ?, ?)",
                (rec.id, rec.country_code, rec.moderation_status, rec.last_updated, rec.model_dump_json()),
            )
            conn.commit()
        return rec

    def list_community_posts(self, category: Optional[str] = None) -> list[CommunityPostRecord]:
        with self._connect() as conn:
            if category:
                rows = conn.execute(
                    "SELECT payload FROM community_posts WHERE category = ? ORDER BY created_at DESC",
                    (category,),
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT payload FROM community_posts ORDER BY created_at DESC"
                ).fetchall()
        return [CommunityPostRecord(**json.loads(r["payload"])) for r in rows]

    def create_community_post(self, payload: CommunityPostCreate) -> CommunityPostRecord:
        country_url = "https://www.uscis.gov/"
        if payload.country_code:
            country = self.get_country(payload.country_code)
            if country:
                country_url = country.source_url
        is_pitch = payload.category == "consultant_pitch" or payload.has_commercial_disclosure
        final_category = "consultant_pitch" if is_pitch else "alumni_qa"
        rec = CommunityPostRecord(
            id=str(uuid.uuid4()),
            category=final_category,
            country_code=payload.country_code.upper() if payload.country_code else None,
            author_label=payload.author_label.strip(),
            title=payload.title.strip(),
            body=payload.body.strip(),
            is_verified_alumni=False,
            has_commercial_disclosure=is_pitch,
            reply_count=0,
            helpful_count=0,
            source_name=(
                "TrueCost Moderation Quarantine Log" if is_pitch else "TrueCost Alumni Q&A Board"
            ),
            source_url=country_url,
            last_updated=date.today().isoformat(),
            confidence_level="Estimate" if is_pitch else "Alumni Verified",
            methodology_note=(
                "Commercial disclosure flagged — quarantined separately from Alumni Q&A."
                if is_pitch
                else "Unverified peer question/post; referral links and paid pitches are strictly prohibited."
            ),
        )
        with self._connect() as conn:
            conn.execute(
                "INSERT INTO community_posts (id, category, created_at, payload) VALUES (?, ?, ?, ?)",
                (rec.id, rec.category, rec.last_updated, rec.model_dump_json()),
            )
            conn.commit()
        return rec
