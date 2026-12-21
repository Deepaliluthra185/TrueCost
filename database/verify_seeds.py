"""Automated seed verification script for TrueCost.

Checks every row across countries, programs, loan_products, and alumni_community
to enforce:
1. Required provenance fields (source_name, source_url, last_updated, confidence_level, methodology_note).
2. Valid HTTPS/HTTP source URLs on known real domains (no localhost/example.com placeholders).
3. Valid ISO YYYY-MM-DD dates and allowed enum values.
4. Numeric sanity (no negative costs, salary_worst <= salary_likely <= salary_best, etc.).
5. Zero Paid-Placement segregation invariant (sponsored items require disclosure text).
"""

from __future__ import annotations

import json
import re
import sys
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

SEEDS_DIR = Path(__file__).resolve().parent / "seeds"

ALLOWED_CONFIDENCE = {"Official", "Government", "Bank Schedule", "Alumni Verified", "Estimate"}
ALLOWED_LENDER_TYPES = {"Public Bank", "Private Bank", "NBFC", "International Lender"}
ALLOWED_MORATORIUM = {"simple", "compound"}
ALLOWED_MODERATION = {"pending", "verified", "rejected"}
ALLOWED_POST_CATEGORIES = {"alumni_qa", "consultant_pitch"}
ALLOWED_DEGREE_LEVELS = {"Bachelors", "Masters", "MBA / PG", "Diploma / Other"}
ALLOWED_FIELD_CATEGORIES = {
    "Computer Science & AI",
    "Engineering (Other)",
    "Data & Analytics",
    "MBA & Management",
    "Finance, Accounting & B.Com / Econ",
    "Public Policy & Law",
    "Health & Biosciences",
}

FORBIDDEN_DOMAINS = {"example.com", "example.org", "fake.url", "localhost", "127.0.0.1"}
ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def _check_url(url: str, ctx: str, errors: list[str]) -> None:
    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        errors.append(f"{ctx}: invalid source_url '{url}'")
        return
    host = parsed.netloc.lower().split(":")[0]
    if host in FORBIDDEN_DOMAINS or host.endswith(".example"):
        errors.append(f"{ctx}: forbidden placeholder domain in source_url '{url}'")


def _check_date(value: str, ctx: str, errors: list[str]) -> None:
    if not isinstance(value, str) or not ISO_DATE_RE.match(value):
        errors.append(f"{ctx}: last_updated '{value}' is not ISO YYYY-MM-DD")
        return
    try:
        date.fromisoformat(value)
    except ValueError:
        errors.append(f"{ctx}: invalid calendar date '{value}'")


def _check_provenance(row: dict, ctx: str, errors: list[str], prefix: str = "") -> None:
    for field in ("source_name", "source_url", "last_updated", "confidence_level"):
        key = f"{prefix}{field}"
        if not row.get(key):
            errors.append(f"{ctx}: missing required provenance field '{key}'")
    if row.get(f"{prefix}source_url"):
        _check_url(row[f"{prefix}source_url"], ctx, errors)
    if row.get(f"{prefix}last_updated"):
        _check_date(row[f"{prefix}last_updated"], ctx, errors)
    conf = row.get(f"{prefix}confidence_level")
    if conf and conf not in ALLOWED_CONFIDENCE:
        errors.append(f"{ctx}: invalid confidence_level '{conf}'")
    if not prefix and not row.get("methodology_note"):
        errors.append(f"{ctx}: missing required provenance field 'methodology_note'")


def verify_all(seeds_dir: Path = SEEDS_DIR) -> tuple[list[str], dict[str, int]]:
    errors: list[str] = []
    counts: dict[str, int] = {}

    countries = json.loads((seeds_dir / "countries.json").read_text(encoding="utf-8"))
    programs = json.loads((seeds_dir / "programs.json").read_text(encoding="utf-8"))
    loans = json.loads((seeds_dir / "loan_products.json").read_text(encoding="utf-8"))
    community = json.loads((seeds_dir / "alumni_community.json").read_text(encoding="utf-8"))

    country_codes = set()
    for c in countries:
        ctx = f"countries[{c.get('code')}]"
        _check_provenance(c, ctx, errors)
        code = c.get("code")
        if code in country_codes:
            errors.append(f"{ctx}: duplicate country code")
        country_codes.add(code)
        if c.get("inr_per_unit", 0) <= 0:
            errors.append(f"{ctx}: inr_per_unit must be > 0")
        if not (0 <= c.get("effective_tax_rate", -1) < 0.65):
            errors.append(f"{ctx}: effective_tax_rate out of bounds")
        if c.get("post_study_work_visa_months", -1) < 0:
            errors.append(f"{ctx}: post_study_work_visa_months must be >= 0")

    program_ids = set()
    for p in programs:
        ctx = f"programs[{p.get('id')}]"
        _check_provenance(p, ctx, errors)
        _check_provenance(p, ctx + " (labor)", errors, prefix="labor_")
        _check_provenance(p, ctx + " (living)", errors, prefix="living_")
        if p.get("id") in program_ids:
            errors.append(f"{ctx}: duplicate program id")
        program_ids.add(p.get("id"))
        if p.get("country_code") not in country_codes:
            errors.append(f"{ctx}: unknown country_code '{p.get('country_code')}'")
        if p.get("degree_level") not in ALLOWED_DEGREE_LEVELS:
            errors.append(f"{ctx}: invalid degree_level '{p.get('degree_level')}'")
        if p.get("field_category") not in ALLOWED_FIELD_CATEGORIES:
            errors.append(f"{ctx}: invalid field_category '{p.get('field_category')}'")
        for cost_field in (
            "tuition_total_local",
            "mandatory_fees_local",
            "health_insurance_annual_local",
            "living_monthly_local",
            "visa_and_flights_local",
            "housing_deposit_local",
            "one_time_setup_local",
        ):
            if p.get(cost_field, -1) < 0:
                errors.append(f"{ctx}: negative cost field '{cost_field}'")
        sw, sl, sb = p.get("salary_worst_local", 0), p.get("salary_likely_local", 0), p.get("salary_best_local", 0)
        if not (0 < sw <= sl <= sb):
            errors.append(f"{ctx}: invalid salary ordering ({sw}, {sl}, {sb})")
        if not (0 <= p.get("job_market_strength_score", -1) <= 100):
            errors.append(f"{ctx}: job_market_strength_score must be in [0, 100]")

    loan_ids = set()
    for lp in loans:
        ctx = f"loan_products[{lp.get('id')}]"
        _check_provenance(lp, ctx, errors)
        if lp.get("id") in loan_ids:
            errors.append(f"{ctx}: duplicate loan id")
        loan_ids.add(lp.get("id"))
        if lp.get("lender_type") not in ALLOWED_LENDER_TYPES:
            errors.append(f"{ctx}: invalid lender_type '{lp.get('lender_type')}'")
        if lp.get("moratorium_interest_mode") not in ALLOWED_MORATORIUM:
            errors.append(f"{ctx}: invalid moratorium_interest_mode '{lp.get('moratorium_interest_mode')}'")
        if not (0 < lp.get("base_interest_rate_pct", 0) < 30):
            errors.append(f"{ctx}: base_interest_rate_pct out of bounds")
        if lp.get("is_sponsored"):
            if not lp.get("sponsorship_disclosure"):
                errors.append(f"{ctx}: sponsored product missing sponsorship_disclosure")
        else:
            if lp.get("sponsorship_disclosure") is not None:
                errors.append(f"{ctx}: non-sponsored product must have null sponsorship_disclosure")
        for cc in lp.get("countries_supported", []):
            if cc not in country_codes:
                errors.append(f"{ctx}: unsupported country code '{cc}'")

    for sub in community.get("submissions", []):
        ctx = f"alumni_submissions[{sub.get('id')}]"
        _check_provenance(sub, ctx, errors)
        if sub.get("country_code") not in country_codes:
            errors.append(f"{ctx}: unknown country_code '{sub.get('country_code')}'")
        if sub.get("moderation_status") not in ALLOWED_MODERATION:
            errors.append(f"{ctx}: invalid moderation_status '{sub.get('moderation_status')}'")

    for post in community.get("posts", []):
        ctx = f"community_posts[{post.get('id')}]"
        _check_provenance(post, ctx, errors)
        if post.get("category") not in ALLOWED_POST_CATEGORIES:
            errors.append(f"{ctx}: invalid category '{post.get('category')}'")
        if post.get("category") == "consultant_pitch" and not post.get("has_commercial_disclosure"):
            errors.append(f"{ctx}: consultant_pitch must set has_commercial_disclosure=true")

    counts = {
        "countries": len(countries),
        "programs": len(programs),
        "loan_products": len(loans),
        "loan_products_commission_free": sum(1 for lp in loans if not lp.get("is_sponsored")),
        "loan_products_sponsored_segregated": sum(1 for lp in loans if lp.get("is_sponsored")),
        "alumni_submissions": len(community.get("submissions", [])),
        "community_posts": len(community.get("posts", [])),
    }
    return errors, counts


def main() -> int:
    errors, counts = verify_all()
    print("TrueCost Seed Verification Report")
    print("=" * 36)
    for k, v in counts.items():
        print(f"  {k}: {v}")
    if errors:
        print(f"\nFAILED with {len(errors)} error(s):")
        for e in errors:
            print(f"  - {e}")
        return 1
    print("\nPASSED: All seed records contain valid provenance, URLs, dates, and policy invariants.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
