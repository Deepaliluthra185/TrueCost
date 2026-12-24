from __future__ import annotations

import sys
import tempfile
from pathlib import Path

from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.main import app
from app.repository import TrueCostRepository
from app.routes.catalog import get_repo


def _make_client(tmp_path: Path) -> TestClient:
    temp_repo = TrueCostRepository(sqlite_path=tmp_path / "test_truecost.db")
    app.dependency_overrides[get_repo] = lambda: temp_repo
    return TestClient(app)


def test_health_and_catalog(tmp_path: Path) -> None:
    client = _make_client(tmp_path)
    try:
        r = client.get("/health")
        assert r.status_code == 200
        assert r.json()["status"] == "ok"

        cat = client.get("/api/catalog")
        assert cat.status_code == 200
        data = cat.json()
        assert len(data["countries"]) >= 16
        assert len(data["programs"]) >= 140
        assert all(not x["is_sponsored"] for x in data["lenders_commission_free"])
        assert all(x["is_sponsored"] for x in data["lenders_sponsored_segregated"])
    finally:
        app.dependency_overrides.clear()


def test_analyze_custom_program_manual_entry(tmp_path: Path) -> None:
    client = _make_client(tmp_path)
    try:
        r = client.post(
            "/api/analyze",
            json={
                "custom_program": {
                    "country_code": "AUS",
                    "university_name": "Queensland University of Technology",
                    "city": "Brisbane, QLD",
                    "course_name": "Master of Business (Finance)",
                    "degree_level": "MBA / PG",
                    "field_category": "MBA & Management",
                    "is_stem": False,
                    "duration_months": 18,
                    "tuition_total_local": 52000,
                    "living_monthly_local": 1900,
                    "salary_worst_local": 68000,
                    "salary_likely_local": 86000,
                    "salary_best_local": 108000,
                },
                "loan_amount_inr": 3_000_000,
                "tenure_years": 10,
            },
        )
        assert r.status_code == 200
        body = r.json()
        assert body["program"]["university_name"] == "Queensland University of Technology"
        assert body["country"]["code"] == "AUS"
        assert body["kpis"]["payback_years_likely"] >= 2.0
    finally:
        app.dependency_overrides.clear()


def test_analyze_happy_path_and_404(tmp_path: Path) -> None:
    client = _make_client(tmp_path)
    try:
        r = client.post(
            "/api/analyze",
            json={
                "program_id": "can-uwaterloo-mscs",
                "loan_amount_inr": 4_000_000,
                "tenure_years": 10,
                "fx_scenario": "inr_plus_5",
                "emergency_reserve_inr": 750_000,
            },
        )
        assert r.status_code == 200
        body = r.json()
        assert body["country"]["code"] == "CAN"
        totals = [x["total_lifetime_repayment_inr"] for x in body["ranked_loans"]]
        assert totals == sorted(totals)
        assert body["zero_paid_placement_policy"].startswith("Zero Paid-Placement Policy")

        bad = client.post(
            "/api/analyze",
            json={"program_id": "does-not-exist", "loan_amount_inr": 2_000_000},
        )
        assert bad.status_code == 404
    finally:
        app.dependency_overrides.clear()


def test_community_submission_and_pitch_quarantine(tmp_path: Path) -> None:
    client = _make_client(tmp_path)
    try:
        sub = client.post(
            "/api/alumni/submissions",
            json={
                "country_code": "DEU",
                "university_name": "TU Munich",
                "course_name": "M.Sc. Informatics",
                "graduation_year": 2025,
                "actual_tuition_total_local": 24000,
                "actual_monthly_living_local": 1390,
                "starting_salary_annual_local": 65000,
                "months_to_first_job": 3,
                "notes": "Test anonymous submission",
            },
        )
        assert sub.status_code == 201
        assert sub.json()["moderation_status"] == "pending"

        # Commercial post must be auto-quarantined into consultant_pitch
        pitch = client.post(
            "/api/alumni/qa",
            json={
                "category": "alumni_qa",
                "country_code": "USA",
                "author_label": "Broker Desk",
                "title": "Special loan discount code inside",
                "body": "Contact us for fast sanction using our partner referral code.",
                "has_commercial_disclosure": True,
            },
        )
        assert pitch.status_code == 201
        assert pitch.json()["category"] == "consultant_pitch"
        assert pitch.json()["has_commercial_disclosure"] is True
    finally:
        app.dependency_overrides.clear()
