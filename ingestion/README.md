# TrueCost Ingestion Pipeline

This directory documents and validates how TrueCost ingests verified public data without relying on affiliate brokers or fabricated figures.

## Source Categories
1. **Tuition & Mandatory Fees**: Official university bursar/registrar pages (`.edu`, `.de`, `.ca` portals).
2. **Labor & Salary Benchmarks**: U.S. BLS OOH, Germany Destatis, Statistics Canada.
3. **Visa & Living Floors**: USCIS, U.S. Dept. of State, Auswärtiges Amt (Sperrkonto), DAAD, IRCC.
4. **Lender Schedules**: Public banks (SBI, BoB), private banks (HDFC, ICICI, Axis), NBFCs (Credila, Avanse), international lenders (Prodigy, MPOWER).

## Commands
```bash
python database/verify_seeds.py
python database/generate_seed_sql.py
python ingestion/loader.py
```

## Expanding to New Countries
1. Register the country's official government, labor, visa, and university sources in `ingestion/registry.py`.
2. Append the country record to `database/seeds/countries.json`.
3. Add STEM program records with full provenance metadata to `database/seeds/programs.json`.
4. Add country codes to `countries_supported` on applicable products in `database/seeds/loan_products.json`.
5. Run `python database/verify_seeds.py` and `python database/generate_seed_sql.py`.
