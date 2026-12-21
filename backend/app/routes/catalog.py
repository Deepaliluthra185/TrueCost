"""Catalog endpoints: countries, STEM programs, and lenders."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.repository import TrueCostRepository

router = APIRouter(prefix="/api", tags=["catalog"])


def get_repo() -> TrueCostRepository:
    return TrueCostRepository()


@router.get("/catalog")
def get_catalog(repo: TrueCostRepository = Depends(get_repo)) -> dict:
    return {
        "countries": [c.model_dump() for c in repo.list_countries()],
        "origins": [o.model_dump() for o in repo.list_origins()],
        "programs": [p.model_dump() for p in repo.list_programs()],
        "scholarships": [s.model_dump() for s in repo.list_scholarships()],
        "lenders_commission_free": [
            lp.model_dump() for lp in repo.list_loans(include_sponsored=False)
        ],
        "lenders_sponsored_segregated": [
            lp.model_dump() for lp in repo.list_loans(include_sponsored=True) if lp.is_sponsored
        ],
    }


@router.get("/countries")
def list_countries(repo: TrueCostRepository = Depends(get_repo)) -> list[dict]:
    return [c.model_dump() for c in repo.list_countries()]


@router.get("/programs")
def list_programs(
    country_code: Optional[str] = Query(default=None),
    repo: TrueCostRepository = Depends(get_repo),
) -> list[dict]:
    return [p.model_dump() for p in repo.list_programs(country_code=country_code)]


@router.get("/lenders")
def list_lenders(
    country_code: Optional[str] = Query(default=None),
    lender_type: Optional[str] = Query(default=None),
    include_sponsored: bool = Query(default=False),
    repo: TrueCostRepository = Depends(get_repo),
) -> list[dict]:
    return [
        lp.model_dump()
        for lp in repo.list_loans(
            country_code=country_code,
            include_sponsored=include_sponsored,
            lender_type=lender_type,
        )
    ]
