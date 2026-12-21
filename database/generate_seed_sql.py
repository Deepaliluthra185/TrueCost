"""Generates database/seed.sql deterministically from /database/seeds/*.json."""

from __future__ import annotations

import json
from pathlib import Path

BASE = Path(__file__).resolve().parent
SEEDS = BASE / "seeds"
OUT = BASE / "seed.sql"


def sql_val(v) -> str:
    if v is None:
        return "NULL"
    if isinstance(v, bool):
        return "TRUE" if v else "FALSE"
    if isinstance(v, (int, float)):
        return str(v)
    if isinstance(v, list):
        items = ", ".join("'" + str(x).replace("'", "''") + "'" for x in v)
        return f"ARRAY[{items}]::TEXT[]"
    return "'" + str(v).replace("'", "''") + "'"


def build_insert(table: str, row: dict, conflict_col: str = "id") -> str:
    cols = ", ".join(row.keys())
    vals = ", ".join(sql_val(v) for v in row.values())
    updates = ", ".join(f"{k} = EXCLUDED.{k}" for k in row.keys() if k != conflict_col)
    return (
        f"INSERT INTO {table} ({cols}) VALUES ({vals})\n"
        f"ON CONFLICT ({conflict_col}) DO UPDATE SET {updates};"
    )


def main() -> None:
    countries = json.loads((SEEDS / "countries.json").read_text(encoding="utf-8"))
    programs = json.loads((SEEDS / "programs.json").read_text(encoding="utf-8"))
    loans = json.loads((SEEDS / "loan_products.json").read_text(encoding="utf-8"))
    community = json.loads((SEEDS / "alumni_community.json").read_text(encoding="utf-8"))

    lines = [
        "-- TrueCost PostgreSQL / Supabase Seed Script",
        "-- Auto-generated from /database/seeds/*.json via generate_seed_sql.py",
        "-- All rows carry explicit verification metadata ('Seeded Reference — Verify Before Production').",
        "",
        "BEGIN;",
        "",
        "-- 1. Countries",
    ]
    for c in countries:
        lines.append(build_insert("countries", c, conflict_col="code"))
    lines.append("\n-- 2. STEM Programs")
    for p in programs:
        lines.append(build_insert("programs", p, conflict_col="id"))
    lines.append("\n-- 3. Loan Products")
    for lp in loans:
        lines.append(build_insert("loan_products", lp, conflict_col="id"))
    lines.append("\n-- 4. Alumni Submissions")
    for s in community["submissions"]:
        lines.append(build_insert("alumni_submissions", s, conflict_col="id"))
    lines.append("\n-- 5. Community Q&A & Quarantined Pitches")
    for post in community["posts"]:
        lines.append(build_insert("community_posts", post, conflict_col="id"))
    lines.append("\nCOMMIT;\n")

    OUT.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {OUT} ({len(lines)} lines)")


if __name__ == "__main__":
    main()
