"""Deterministic financial analysis endpoints supporting catalog & manual custom programs."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.finance_engine import (
    build_custom_program_record,
    compute_similar_programs,
    run_full_analysis,
)
from app.repository import TrueCostRepository
from app.routes.catalog import get_repo
from app.schemas import AnalyzeRequest, AnalyzeResponse

router = APIRouter(prefix="/api", tags=["analysis"])


@router.post("/analyze", response_model=AnalyzeResponse)
def analyze_program(
    req: AnalyzeRequest,
    repo: TrueCostRepository = Depends(get_repo),
) -> AnalyzeResponse:
    if req.custom_program is not None:
        country = repo.get_country(req.custom_program.country_code)
        if not country:
            raise HTTPException(
                status_code=404, detail=f"Country '{req.custom_program.country_code}' not found."
            )
        program = build_custom_program_record(req.custom_program, country)
    elif req.program_id:
        program = repo.get_program(req.program_id)
        if not program:
            raise HTTPException(status_code=404, detail=f"Program '{req.program_id}' not found.")
        country = repo.get_country(program.country_code)
        if not country:
            raise HTTPException(status_code=404, detail=f"Country '{program.country_code}' not found.")
    else:
        raise HTTPException(status_code=400, detail="Provide either program_id or custom_program.")

    loans = repo.list_loans(
        country_code=program.country_code,
        include_sponsored=True,
        lender_type=req.lender_type_filter,
    )
    organic = [lp for lp in loans if not lp.is_sponsored]
    if not organic:
        raise HTTPException(
            status_code=404,
            detail=f"No commission-free lenders of type '{req.lender_type_filter}' available for {country.name}.",
        )

    origin = repo.get_origin(req.origin_code)
    scholarships = repo.list_scholarships(
        country_code=program.country_code,
        degree_level=program.degree_level,
    )
    # Include all country scholarships if a degree-specific filter is empty
    if not scholarships:
        scholarships = repo.list_scholarships(country_code=program.country_code)

    all_country_programs = repo.list_programs(country_code=program.country_code)
    result = run_full_analysis(
        program=program,
        country=country,
        loans=loans,
        loan_amount_inr=req.loan_amount_inr,
        tenure_years=req.tenure_years,
        fx_scenario=req.fx_scenario,
        selected_lender_id=req.selected_lender_id,
        emergency_reserve_inr=req.emergency_reserve_inr,
        monthly_living_override_local=req.monthly_living_override_local,
        origin=origin,
        stay_mode=req.stay_mode,
        scholarship_offset_local=req.scholarship_offset_local,
        relevant_scholarships=scholarships,
        all_country_programs=all_country_programs,
    )
    return result
