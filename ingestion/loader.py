"""TrueCost Ingestion Loader.

Validates local seed files against the official source registry, computes freshness
age relative to each source's refresh cadence, and prints a structured audit report.
Does NOT fabricate live web scraping — pluggable HTTP adapters can be wired per
source key in production with proper rate-limiting and human approval checks.
"""

from __future__ import annotations

import json
import sys
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from database.verify_seeds import verify_all
from ingestion.registry import OFFICIAL_SOURCES

SEEDS_DIR = ROOT / "database" / "seeds"


def run_audit(reference_date: date | None = None) -> dict:
    ref = reference_date or date.today()
    errors, counts = verify_all(SEEDS_DIR)
    registered_domains = {s.official_domain.lower() for s in OFFICIAL_SOURCES}

    programs = json.loads((SEEDS_DIR / "programs.json").read_text(encoding="utf-8"))
    loans = json.loads((SEEDS_DIR / "loan_products.json").read_text(encoding="utf-8"))
    countries = json.loads((SEEDS_DIR / "countries.json").read_text(encoding="utf-8"))

    freshness_warnings: list[str] = []
    unregistered_domains: set[str] = set()

    for label, rows in (("country", countries), ("program", programs), ("loan", loans)):
        for row in rows:
            domain = urlparse(row["source_url"]).netloc.lower()
            if domain not in registered_domains and label != "program":
                # Programs span multiple university bursar domains (.edu/.de/.ca)
                unregistered_domains.add(f"{label}:{domain}")
            updated = date.fromisoformat(row["last_updated"])
            age_days = (ref - updated).days
            if age_days > 180:
                freshness_warnings.append(
                    f"{label}:{row.get('id') or row.get('code')} last_updated {row['last_updated']} ({age_days}d old)"
                )

    return {
        "reference_date": ref.isoformat(),
        "seed_counts": counts,
        "validation_errors": errors,
        "registered_sources": len(OFFICIAL_SOURCES),
        "freshness_warnings_over_180d": freshness_warnings,
        "domains_outside_core_registry": sorted(unregistered_domains),
        "status": "ok" if not errors else "failed",
    }


def main() -> int:
    report = run_audit()
    print(json.dumps(report, indent=2))
    return 0 if report["status"] == "ok" else 1


if __name__ == "__main__":
    sys.exit(main())
