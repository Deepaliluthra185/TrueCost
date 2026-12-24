from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from database.verify_seeds import verify_all
from ingestion.loader import run_audit


def test_seed_verification_passes_with_zero_errors() -> None:
    errors, counts = verify_all()
    assert errors == [], f"Seed verification failed: {errors}"
    assert counts["countries"] >= 16
    assert counts["programs"] >= 140
    assert counts["loan_products_commission_free"] >= 9
    assert counts["loan_products_sponsored_segregated"] == 1


def test_ingestion_audit_covers_all_core_domains() -> None:
    report = run_audit()
    assert report["status"] == "ok"
    assert report["validation_errors"] == []
    assert report["domains_outside_core_registry"] == []
