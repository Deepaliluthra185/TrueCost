"""Deterministic Financial, Amortization, Depreciation, Stress-Test & Risk Engine.

Zero LLM calls happen here. Every calculation is pure, auditable, reproducible Python math.
Includes explicit sanity guards to prevent impossible payback ratios or unflagged over-borrowing.
"""

from __future__ import annotations

import math
from datetime import date
from typing import Optional

from app.schemas import (
    AnalyzeResponse,
    CareerTrajectory,
    CostLineItem,
    CountryRecord,
    CustomProgramInput,
    FxScenario,
    FxScenarioSummary,
    KpiSummary,
    LoanCalculationResult,
    LoanProcessStep,
    LoanProductRecord,
    OriginRecord,
    ProgramRecord,
    RiskAssessment,
    RiskFactor,
    RiskLevel,
    SanityWarning,
    ScholarshipRecord,
    SimilarProgramCard,
    StayMode,
    StayModeOption,
    StressTestMonth,
    StressTestResult,
    TrajectoryPoint,
    TrueCostBreakdown,
    YearlyCostRow,
)

USD_TO_INR_ANCHOR = 84.5

STAY_MODE_CONFIG: dict[StayMode, tuple[str, float, float, float, str]] = {
    "dorm": (
        "On-Campus Dorm / Residence",
        0.96,
        0.50,
        0.02,
        "Utilities & campus Wi-Fi usually bundled; short walk reduces transit spend; deposit lower.",
    ),
    "shared": (
        "Shared Off-Campus Apartment",
        1.00,
        1.00,
        0.10,
        "Baseline shared flat rent + split utilities & monthly public transit pass + standard deposit.",
    ),
    "studio": (
        "Private Studio Apartment",
        1.52,
        1.50,
        0.14,
        "Solo apartment rent + full utilities/internet + higher security deposit & commute allowance.",
    ),
    "homestay": (
        "Homestay / Living with Relatives",
        0.38,
        0.15,
        0.08,
        "Minimal rent contribution (food/household share) + transit pass; minimal deposit.",
    ),
}

LOAN_PROCESS_STEPS: list[LoanProcessStep] = [
    LoanProcessStep(
        step=1,
        title="Sanction Letter & Eligibility",
        duration_note="Week 1–2",
        summary="Submit admission offer, co-applicant income proofs/ITRs, academic transcripts, and KYC to lock an official sanction letter for visa filing.",
    ),
    LoanProcessStep(
        step=2,
        title="Collateral & Margin Verification",
        duration_note="Week 2–4",
        summary="For secured public-bank loans, complete legal & property valuation and confirm student margin (typically 5–15% self-funded share).",
    ),
    LoanProcessStep(
        step=3,
        title="Visa & Tranched Disbursement",
        duration_note="Pre-departure & each term",
        summary="Loans disburse semester-by-semester directly to the university bursar (or blocked account/GIC) so interest accrues only on released funds.",
    ),
    LoanProcessStep(
        step=4,
        title="Moratorium / Grace Period",
        duration_note="Course + 6–12 mo",
        summary="No full EMI is required during study + grace. Verify whether unpaid interest is simple or compounded monthly; small partial payments cut lifetime cost.",
    ),
    LoanProcessStep(
        step=5,
        title="Repayment & Prepayment",
        duration_note="Post-grace tenure",
        summary="Standard reducing-balance EMIs begin after moratorium. Direct bonuses or surplus income toward principal early — Indian education loans carry zero prepayment penalty.",
    ),
]


def _default_origin_ind() -> OriginRecord:
    return OriginRecord(
        code="IND",
        name="India",
        currency_code="INR",
        currency_symbol="₹",
        usd_to_home=USD_TO_INR_ANCHOR,
        notes="Default Indian Rupee baseline.",
        source_name="Reserve Bank of India (RBI)",
        source_url="https://www.rbi.org.in/",
        last_updated="2026-01-15",
        confidence_level="Government",
    )


def build_stay_mode_options(
    program: ProgramRecord, monthly_living_override_local: Optional[float] = None
) -> list[StayModeOption]:
    base_monthly = (
        monthly_living_override_local
        if monthly_living_override_local is not None
        else program.living_monthly_local
    )
    opts: list[StayModeOption] = []
    for key, (label, rent_m, dep_m, util_share, note) in STAY_MODE_CONFIG.items():
        util_amt = round(base_monthly * util_share, 2)
        monthly_total = round(base_monthly * rent_m + util_amt, 2)
        deposit = round(program.housing_deposit_local * dep_m, 2)
        opts.append(
            StayModeOption(
                key=key,
                label=label,
                rent_multiplier=rent_m,
                deposit_multiplier=dep_m,
                monthly_utilities_commute_local=util_amt,
                monthly_total_local=monthly_total,
                deposit_local=deposit,
                assumptions_note=note,
            )
        )
    return opts


def compute_yearly_breakdown(
    program: ProgramRecord,
    stay_option: StayModeOption,
    inr_per_local_active: float,
    home_per_local_active: float,
) -> list[YearlyCostRow]:
    """Builds exact Year 1..Year N breakdown summing to the program Grand Total."""
    remaining_months = program.duration_months
    num_years = max(1, math.ceil(program.duration_months / 12))
    rows: list[YearlyCostRow] = []

    for yr in range(1, num_years + 1):
        months_in_year = min(12, remaining_months)
        remaining_months -= months_in_year
        fraction = months_in_year / program.duration_months

        tuition_y = round(program.tuition_total_local * fraction, 2)
        fees_y = round(program.mandatory_fees_local * fraction, 2)
        health_y = round(program.health_insurance_annual_local * (months_in_year / 12.0), 2)
        stay_y = round(stay_option.monthly_total_local * months_in_year, 2)
        visa_y = round(program.visa_and_flights_local if yr == 1 else 0.0, 2)
        dep_y = round(stay_option.deposit_local if yr == 1 else 0.0, 2)
        setup_y = round(program.one_time_setup_local if yr == 1 else 0.0, 2)

        total_y = round(tuition_y + fees_y + health_y + stay_y + visa_y + dep_y + setup_y, 2)
        rows.append(
            YearlyCostRow(
                year=yr,
                months=months_in_year,
                tuition_local=tuition_y,
                mandatory_fees_local=fees_y,
                health_insurance_local=health_y,
                stay_and_living_local=stay_y,
                visa_flights_local=visa_y,
                housing_deposit_local=dep_y,
                setup_local=setup_y,
                year_total_local=total_y,
                year_total_inr=round(total_y * inr_per_local_active, 2),
                year_total_home=round(total_y * home_per_local_active, 2),
            )
        )
    return rows


def compute_similar_programs(
    active: ProgramRecord,
    country: CountryRecord,
    all_country_programs: list[ProgramRecord],
    stay_mode: StayMode,
    home_per_local_active: float,
    limit: int = 3,
) -> list[SimilarProgramCard]:
    """Finds comparable programs in the same city, field, or country."""
    candidates = [p for p in all_country_programs if p.id != active.id]

    def rank_key(p: ProgramRecord) -> tuple[int, int, int, float]:
        same_city = 0 if p.city.lower() == active.city.lower() else 1
        same_field = 0 if p.field_category == active.field_category else 1
        same_deg = 0 if p.degree_level == active.degree_level else 1
        return (same_city, same_field, same_deg, abs(p.tuition_total_local - active.tuition_total_local))

    candidates.sort(key=rank_key)
    cards: list[SimilarProgramCard] = []
    for p in candidates[:limit]:
        opts = build_stay_mode_options(p)
        chosen = next(o for o in opts if o.key == stay_mode)
        total_local = (
            p.tuition_total_local
            + p.mandatory_fees_local
            + p.health_insurance_annual_local * (p.duration_months / 12.0)
            + chosen.monthly_total_local * p.duration_months
            + p.visa_and_flights_local
            + chosen.deposit_local
            + p.one_time_setup_local
        )
        if p.city.lower() == active.city.lower():
            reason = f"Same city ({p.city})"
        elif p.field_category == active.field_category:
            reason = f"Same discipline in {country.name}"
        elif p.degree_level == active.degree_level:
            reason = f"Same degree level in {country.name}"
        else:
            reason = f"Alternative in {country.name}"
        cards.append(
            SimilarProgramCard(
                id=p.id,
                university_name=p.university_name,
                city=p.city,
                country_code=p.country_code,
                course_name=p.course_name,
                degree_level=p.degree_level,
                field_category=p.field_category,
                duration_months=p.duration_months,
                match_reason=reason,
                estimated_total_local=round(total_local, 2),
                estimated_total_home=round(total_local * home_per_local_active, 2),
                campus_image_path=p.campus_image_path,
            )
        )
    return cards

ZERO_PAID_PLACEMENT_POLICY = (
    "Zero Paid-Placement Policy: The main loan table is ranked strictly in ascending order "
    "of total lifetime repayment in INR (principal + moratorium interest + repayment interest "
    "+ processing fee). No lender can pay to alter rank, hide fees, or appear above a cheaper offer. "
    "Sponsored/partner listings, when shown, are quarantined in a separate disclosure drawer."
)

FX_SCENARIO_CONFIG: dict[FxScenario, tuple[str, float]] = {
    "base": ("Base FX (0% INR depreciation)", 1.00),
    "inr_plus_5": ("+5% INR depreciation", 1.05),
    "inr_plus_10": ("+10% INR depreciation", 1.10),
}


def build_custom_program_record(custom: CustomProgramInput, country: CountryRecord) -> ProgramRecord:
    """Builds a normalized ProgramRecord from manual user entry."""
    sw = min(custom.salary_worst_local, custom.salary_likely_local)
    sb = max(custom.salary_best_local, custom.salary_likely_local)
    today = date.today().isoformat()
    return ProgramRecord(
        id="custom-user-program",
        country_code=country.code,
        university_name=custom.university_name.strip(),
        city=custom.city.strip(),
        course_name=custom.course_name.strip(),
        degree_level=custom.degree_level,
        field_category=custom.field_category,
        stem_field=custom.field_category,
        is_stem=custom.is_stem,
        duration_months=custom.duration_months,
        tuition_total_local=custom.tuition_total_local,
        mandatory_fees_local=custom.mandatory_fees_local,
        health_insurance_annual_local=custom.health_insurance_annual_local,
        living_monthly_local=custom.living_monthly_local,
        visa_and_flights_local=custom.visa_and_flights_local,
        housing_deposit_local=custom.housing_deposit_local,
        one_time_setup_local=custom.one_time_setup_local,
        salary_worst_local=sw,
        salary_likely_local=custom.salary_likely_local,
        salary_best_local=sb,
        job_market_strength_score=65.0,
        job_market_outlook_note="User-entered custom program — verify local hiring demand against official labor statistics.",
        verification_status="Custom User Input",
        source_name="Manual Entry (User Provided)",
        source_url=country.source_url,
        last_updated=today,
        confidence_level="Estimate",
        methodology_note="Costs and salary range were entered manually by the user for scenario modeling.",
        labor_source_name="Manual Entry (User Provided)",
        labor_source_url=country.source_url,
        labor_last_updated=today,
        labor_confidence_level="Estimate",
        living_source_name="Manual Entry (User Provided)",
        living_source_url=country.source_url,
        living_last_updated=today,
        living_confidence_level="Estimate",
    )


def effective_visa_months(program: ProgramRecord, country: CountryRecord) -> tuple[int, str]:
    """Adjusts post-study work visa runway honestly for non-STEM USA / Ireland degree rules."""
    if country.code == "USA" and not program.is_stem:
        return 12, "F-1 OPT (12 mo standard — non-STEM track)"
    if country.code == "IRL" and program.degree_level == "Bachelors":
        return 12, "Stamp 1G (12 mo Level 8 Bachelor's)"
    return country.post_study_work_visa_months, country.visa_program_name


def compute_true_cost(
    program: ProgramRecord,
    country: CountryRecord,
    fx_scenario: FxScenario = "base",
    monthly_living_override_local: Optional[float] = None,
) -> TrueCostBreakdown:
    """Computes itemized True Cost in local currency and INR across FX depreciation scenarios."""
    living_monthly = (
        monthly_living_override_local
        if monthly_living_override_local is not None
        else program.living_monthly_local
    )
    duration_years = program.duration_months / 12.0
    health_total_local = program.health_insurance_annual_local * duration_years
    living_total_local = living_monthly * program.duration_months

    raw_items = [
        (
            "tuition",
            "Tuition Fees",
            program.tuition_total_local,
            "Full program nonresident/international tuition.",
            program.source_name,
            program.source_url,
            program.last_updated,
            program.confidence_level,
        ),
        (
            "mandatory_fees",
            "Mandatory University Fees",
            program.mandatory_fees_local,
            "Student union, transit pass, registration & campus levies.",
            program.source_name,
            program.source_url,
            program.last_updated,
            program.confidence_level,
        ),
        (
            "health_insurance",
            "Health Insurance / Surcharge",
            health_total_local,
            f"Statutory/campus plan across {program.duration_months} months.",
            program.living_source_name,
            program.living_source_url,
            program.living_last_updated,
            program.living_confidence_level,
        ),
        (
            "living",
            f"Living Expenses ({program.city})",
            living_total_local,
            f"{country.currency_symbol}{living_monthly:,.0f}/month × {program.duration_months} months (rent, food, utilities, local transit).",
            program.living_source_name,
            program.living_source_url,
            program.living_last_updated,
            program.living_confidence_level,
        ),
        (
            "visa_flights",
            "Visa & Initial Flights",
            program.visa_and_flights_local,
            "Visa application, biometrics, required student levies & one-way travel.",
            program.living_source_name,
            program.living_source_url,
            program.living_last_updated,
            program.living_confidence_level,
        ),
        (
            "housing_deposit",
            "Housing Security Deposit",
            program.housing_deposit_local,
            "Upfront deposit (typically refundable at lease end, requires day-1 liquidity).",
            program.living_source_name,
            program.living_source_url,
            program.living_last_updated,
            program.living_confidence_level,
        ),
        (
            "setup",
            "One-Time Setup Expenses",
            program.one_time_setup_local,
            "Winter clothing, furnishing, SIM, banking setup & essentials.",
            program.living_source_name,
            program.living_source_url,
            program.living_last_updated,
            program.living_confidence_level,
        ),
    ]

    total_local = sum(item[2] for item in raw_items)
    base_rate = country.inr_per_unit
    _, active_mult = FX_SCENARIO_CONFIG[fx_scenario]
    active_rate = base_rate * active_mult

    total_inr_base = round(total_local * base_rate, 2)
    total_inr_active = round(total_local * active_rate, 2)

    line_items = [
        CostLineItem(
            key=key,
            label=label,
            amount_local=round(amt, 2),
            amount_inr_base=round(amt * base_rate, 2),
            amount_inr_scenario=round(amt * active_rate, 2),
            share_pct=round((amt / total_local * 100.0) if total_local > 0 else 0.0, 1),
            note=note,
            source_name=sname,
            source_url=surl,
            last_updated=sdate,
            confidence_level=sconf,
        )
        for key, label, amt, note, sname, surl, sdate, sconf in raw_items
    ]

    fx_scenarios: list[FxScenarioSummary] = []
    for scen_key, (scen_label, mult) in FX_SCENARIO_CONFIG.items():
        scen_total = round(total_local * base_rate * mult, 2)
        fx_scenarios.append(
            FxScenarioSummary(
                scenario=scen_key,
                label=scen_label,
                fx_multiplier=mult,
                inr_per_unit=round(base_rate * mult, 4),
                total_cost_inr=scen_total,
                delta_vs_base_inr=round(scen_total - total_inr_base, 2),
            )
        )

    return TrueCostBreakdown(
        currency_code=country.currency_code,
        currency_symbol=country.currency_symbol,
        duration_months=program.duration_months,
        base_inr_per_unit=base_rate,
        active_inr_per_unit=round(active_rate, 4),
        active_scenario=fx_scenario,
        total_local=round(total_local, 2),
        total_inr_base=total_inr_base,
        total_inr_active=total_inr_active,
        line_items=line_items,
        fx_scenarios=fx_scenarios,
        refundable_deposit_note=(
            f"Includes {country.currency_symbol}{program.housing_deposit_local:,.0f} "
            f"(₹{program.housing_deposit_local * active_rate:,.0f}) housing deposit, typically "
            "refundable at lease end if undamaged, though required upfront."
        ),
    )


def compute_moratorium_interest(
    principal_inr: float,
    annual_rate_pct: float,
    course_duration_months: int,
    grace_months: int,
    mode: str,
) -> float:
    """Calculates moratorium interest using realistic equal 6-month staged disbursements."""
    if principal_inr <= 0 or annual_rate_pct <= 0:
        return 0.0
    total_months = max(0, course_duration_months + grace_months)
    if total_months == 0:
        return 0.0

    num_tranches = max(1, math.ceil(course_duration_months / 6))
    tranche_amount = principal_inr / num_tranches
    monthly_rate = (annual_rate_pct / 100.0) / 12.0

    disbursed = 0.0
    tranches_released = 0
    accrued_interest = 0.0

    for month in range(total_months):
        if month < course_duration_months and month % 6 == 0 and tranches_released < num_tranches:
            disbursed += tranche_amount
            tranches_released += 1
        if mode == "simple":
            accrued_interest += disbursed * monthly_rate
        elif mode == "compound":
            accrued_interest += (disbursed + accrued_interest) * monthly_rate
        else:
            raise ValueError(f"Unsupported moratorium_interest_mode: {mode}")

    return round(accrued_interest, 2)


def compute_emi(principal: float, annual_rate_pct: float, tenure_months: int) -> float:
    """Standard reducing-balance monthly EMI formula."""
    if principal <= 0 or tenure_months <= 0:
        return 0.0
    monthly_rate = (annual_rate_pct / 100.0) / 12.0
    if monthly_rate == 0:
        return round(principal / tenure_months, 2)
    factor = (1.0 + monthly_rate) ** tenure_months
    emi = principal * monthly_rate * factor / (factor - 1.0)
    return round(emi, 2)


def calculate_loan_offer(
    product: LoanProductRecord,
    loan_amount_inr: float,
    requested_tenure_years: int,
    course_duration_months: int,
    fx_scenario: FxScenario = "base",
) -> LoanCalculationResult:
    """Calculates full lifetime cost of a single loan product including fees, moratorium & FX risk."""
    effective_tenure_years = min(requested_tenure_years, product.max_tenure_years)
    tenure_months = effective_tenure_years * 12

    processing_fee_inr = round(
        loan_amount_inr * (product.processing_fee_pct / 100.0)
        + (product.processing_fee_flat_inr if loan_amount_inr > 0 else 0.0),
        2,
    )
    moratorium_total_months = course_duration_months + product.moratorium_grace_months
    moratorium_interest_inr = compute_moratorium_interest(
        principal_inr=loan_amount_inr,
        annual_rate_pct=product.base_interest_rate_pct,
        course_duration_months=course_duration_months,
        grace_months=product.moratorium_grace_months,
        mode=product.moratorium_interest_mode,
    )
    repayment_principal_inr = round(loan_amount_inr + moratorium_interest_inr, 2)
    monthly_emi_inr = compute_emi(repayment_principal_inr, product.base_interest_rate_pct, tenure_months)
    total_emi_payments_inr = round(monthly_emi_inr * tenure_months, 2)
    total_emi_interest_inr = round(max(0.0, total_emi_payments_inr - repayment_principal_inr), 2)
    total_lifetime_repayment_inr = round(total_emi_payments_inr + processing_fee_inr, 2)

    _, fx_mult = FX_SCENARIO_CONFIG[fx_scenario]
    fx_exposure_note = None
    if product.currency_code != "INR" and loan_amount_inr > 0:
        if fx_mult > 1.0:
            moratorium_interest_inr = round(moratorium_interest_inr * fx_mult, 2)
            repayment_principal_inr = round(repayment_principal_inr * fx_mult, 2)
            monthly_emi_inr = round(monthly_emi_inr * fx_mult, 2)
            total_emi_interest_inr = round(total_emi_interest_inr * fx_mult, 2)
            total_lifetime_repayment_inr = round(total_lifetime_repayment_inr * fx_mult, 2)
            fx_exposure_note = (
                f"{product.currency_code}-denominated loan: repayment in INR rises by "
                f"{int(round((fx_mult - 1) * 100))}% under active depreciation scenario."
            )
        else:
            fx_exposure_note = (
                f"{product.currency_code}-denominated loan: repaid in {product.currency_code} "
                "(natural hedge if earning USD, FX exposure if returning to India)."
            )

    return LoanCalculationResult(
        product=product,
        effective_tenure_years=effective_tenure_years,
        principal_inr=round(loan_amount_inr, 2),
        processing_fee_inr=processing_fee_inr,
        moratorium_total_months=moratorium_total_months,
        moratorium_interest_inr=moratorium_interest_inr,
        repayment_principal_inr=repayment_principal_inr,
        monthly_emi_inr=monthly_emi_inr,
        total_emi_interest_inr=total_emi_interest_inr,
        total_lifetime_repayment_inr=total_lifetime_repayment_inr,
        fx_exposure_note=fx_exposure_note,
    )


def rank_loans_commission_free(
    products: list[LoanProductRecord],
    loan_amount_inr: float,
    tenure_years: int,
    course_duration_months: int,
    fx_scenario: FxScenario = "base",
) -> tuple[list[LoanCalculationResult], list[LoanCalculationResult]]:
    """Splits sponsored items out and ranks commission-free loans strictly by lowest lifetime repayment."""
    organic_products = [p for p in products if not p.is_sponsored]
    sponsored_products = [p for p in products if p.is_sponsored]

    ranked = [
        calculate_loan_offer(p, loan_amount_inr, tenure_years, course_duration_months, fx_scenario)
        for p in organic_products
    ]
    ranked.sort(key=lambda x: (x.total_lifetime_repayment_inr, x.monthly_emi_inr))

    cheapest_total = ranked[0].total_lifetime_repayment_inr if ranked else 0.0
    for idx, item in enumerate(ranked, start=1):
        item.rank = idx
        item.difference_vs_cheapest_inr = round(item.total_lifetime_repayment_inr - cheapest_total, 2)
        item.is_best_value = idx == 1

    sponsored = [
        calculate_loan_offer(p, loan_amount_inr, tenure_years, course_duration_months, fx_scenario)
        for p in sponsored_products
    ]
    for item in sponsored:
        item.rank = None
        item.difference_vs_cheapest_inr = round(item.total_lifetime_repayment_inr - cheapest_total, 2)
        item.is_best_value = False

    return ranked, sponsored


def compute_trajectories(
    program: ProgramRecord,
    country: CountryRecord,
    loan: LoanCalculationResult,
    total_cost_inr_active: float,
    fx_scenario: FxScenario = "base",
    monthly_living_override_local: Optional[float] = None,
) -> list[CareerTrajectory]:
    """Simulates Best (P75), Likely (Median), and Worst (P25) post-grad career trajectories.

    Sanity-checked payback formula:
        total_cost_with_interest_inr = equity_upfront + total_lifetime_loan_repayment
        annual_net_disposable_surplus_inr = max(0, (monthly_net_income - monthly_living) * 12)
        total_cost_payback_years = total_cost_with_interest_inr / annual_net_disposable_surplus_inr
    """
    _, fx_mult = FX_SCENARIO_CONFIG[fx_scenario]
    active_fx = country.inr_per_unit * fx_mult
    living_monthly_local = (
        monthly_living_override_local
        if monthly_living_override_local is not None
        else program.living_monthly_local
    )
    monthly_rate = (loan.product.base_interest_rate_pct / 100.0) / 12.0
    scheduled_months = loan.effective_tenure_years * 12

    equity_upfront_inr = max(0.0, total_cost_inr_active - loan.principal_inr)
    total_cost_with_interest_inr = equity_upfront_inr + loan.total_lifetime_repayment_inr

    cases: list[tuple[str, float, float]] = [
        ("Best", program.salary_best_local, country.annual_wage_growth + 0.015),
        ("Likely", program.salary_likely_local, country.annual_wage_growth),
        ("Worst", program.salary_worst_local, max(0.01, country.annual_wage_growth - 0.02)),
    ]

    results: list[CareerTrajectory] = []
    for label, annual_gross_local, wage_growth in cases:
        annual_gross_inr = annual_gross_local * active_fx
        monthly_gross_inr = annual_gross_inr / 12.0
        monthly_net_inr = monthly_gross_inr * (1.0 - country.effective_tax_rate)
        monthly_living_inr = living_monthly_local * active_fx
        monthly_disposable_surplus = monthly_net_inr - monthly_living_inr
        annual_disposable_surplus = monthly_disposable_surplus * 12.0
        monthly_surplus_after_emi_inr = monthly_disposable_surplus - loan.monthly_emi_inr

        # Sanity-checked total education payback years (never divide by gross pay or <= 0!)
        if total_cost_with_interest_inr <= 0:
            payback_years: Optional[float] = 0.0
        elif annual_disposable_surplus > 0:
            raw_years = total_cost_with_interest_inr / annual_disposable_surplus
            payback_years = round(raw_years, 1) if raw_years <= 25.0 else None
        else:
            payback_years = None

        emi_to_net_pct = (loan.monthly_emi_inr / monthly_net_inr * 100.0) if monthly_net_inr > 0 else 0.0
        emi_to_gross_pct = (loan.monthly_emi_inr / monthly_gross_inr * 100.0) if monthly_gross_inr > 0 else 0.0

        # Accelerated loan payoff using 65% of positive post-living, post-EMI surplus
        balance_sched = loan.repayment_principal_inr
        balance_accel = loan.repayment_principal_inr
        accelerated_payback_months: Optional[int] = 0 if balance_accel <= 0 else None
        cum_gross = 0.0
        cum_net = 0.0
        cum_surplus = 0.0
        points: list[TrajectoryPoint] = []

        for m in range(1, 181):  # up to 15 years
            year_idx = (m - 1) // 12
            cur_gross_m = (annual_gross_inr * ((1.0 + wage_growth) ** year_idx)) / 12.0
            cur_net_m = cur_gross_m * (1.0 - country.effective_tax_rate)
            cur_living_m = monthly_living_inr * ((1.0 + country.annual_living_inflation) ** year_idx)

            cum_gross += cur_gross_m
            cum_net += cur_net_m

            if balance_sched > 0:
                interest_s = balance_sched * monthly_rate
                balance_sched = max(0.0, balance_sched + interest_s - loan.monthly_emi_inr)
                cum_surplus += cur_net_m - cur_living_m - loan.monthly_emi_inr
            else:
                cum_surplus += cur_net_m - cur_living_m

            if balance_accel > 0:
                interest_a = balance_accel * monthly_rate
                extra = max(0.0, (cur_net_m - cur_living_m - loan.monthly_emi_inr) * 0.65)
                balance_accel = max(0.0, balance_accel + interest_a - (loan.monthly_emi_inr + extra))
                if balance_accel <= 0.01 and accelerated_payback_months is None:
                    accelerated_payback_months = m

            if m % 12 == 0 and m <= 120:
                points.append(
                    TrajectoryPoint(
                        year=m // 12,
                        remaining_loan_inr=round(balance_sched, 2),
                        cumulative_gross_income_inr=round(cum_gross, 2),
                        cumulative_net_income_inr=round(cum_net, 2),
                        cumulative_surplus_inr=round(cum_surplus, 2),
                    )
                )

        results.append(
            CareerTrajectory(
                scenario=label,  # type: ignore[arg-type]
                annual_gross_local=round(annual_gross_local, 2),
                annual_gross_inr=round(annual_gross_inr, 2),
                monthly_net_income_inr=round(monthly_net_inr, 2),
                monthly_living_postgrad_inr=round(monthly_living_inr, 2),
                monthly_net_disposable_surplus_inr=round(monthly_disposable_surplus, 2),
                annual_net_disposable_surplus_inr=round(annual_disposable_surplus, 2),
                monthly_emi_inr=round(loan.monthly_emi_inr, 2),
                monthly_surplus_after_emi_inr=round(monthly_surplus_after_emi_inr, 2),
                emi_to_net_salary_pct=round(emi_to_net_pct, 1),
                emi_to_gross_salary_pct=round(emi_to_gross_pct, 1),
                total_cost_payback_years=payback_years,
                scheduled_payback_months=scheduled_months if loan.principal_inr > 0 else 0,
                accelerated_payback_months=accelerated_payback_months,
                debt_free_reachable_in_15y=accelerated_payback_months is not None,
                trajectory_10y=points,
            )
        )
    return results


def compute_stress_test(
    program: ProgramRecord,
    country: CountryRecord,
    loan: LoanCalculationResult,
    emergency_reserve_inr: float,
    fx_scenario: FxScenario = "base",
    monthly_living_override_local: Optional[float] = None,
) -> StressTestResult:
    """6-month post-graduation unemployment stress test (M1–M6)."""
    _, fx_mult = FX_SCENARIO_CONFIG[fx_scenario]
    active_fx = country.inr_per_unit * fx_mult
    living_local = (
        monthly_living_override_local
        if monthly_living_override_local is not None
        else program.living_monthly_local
    )
    monthly_living_inr = round(living_local * active_fx, 2)
    monthly_loan_obligation = round(loan.monthly_emi_inr, 2)
    monthly_burn = monthly_living_inr + monthly_loan_obligation
    total_6m_burn = round(monthly_burn * 6, 2)
    shortfall = round(max(0.0, total_6m_burn - emergency_reserve_inr), 2)

    remaining = emergency_reserve_inr
    depletion_month: Optional[int] = None
    months: list[StressTestMonth] = []

    for m in range(1, 7):
        remaining = remaining - monthly_burn
        if remaining < 0 and depletion_month is None:
            depletion_month = m
        if remaining >= monthly_burn:
            status = "Covered"
        elif remaining > 0:
            status = "Low Buffer"
        else:
            status = "Depleted"
        months.append(
            StressTestMonth(
                month=m,
                label=f"M{m}",
                living_cost_inr=monthly_living_inr,
                loan_obligation_inr=monthly_loan_obligation,
                total_outflow_inr=round(monthly_burn, 2),
                remaining_reserve_inr=round(remaining, 2),
                status=status,  # type: ignore[arg-type]
            )
        )

    return StressTestResult(
        starting_reserve_inr=round(emergency_reserve_inr, 2),
        monthly_living_inr=monthly_living_inr,
        monthly_loan_obligation_inr=monthly_loan_obligation,
        recommended_6m_buffer_inr=total_6m_burn,
        total_6m_burn_inr=total_6m_burn,
        shortfall_inr=shortfall,
        reserve_depletion_month=depletion_month,
        months=months,
        methodology_note=(
            "Models a conservative 6-month job search after graduation assuming zero income "
            "and full post-grace monthly obligations (essential living + full EMI)."
        ),
    )


def _status_from_score(score: float) -> RiskLevel:
    if score >= 70:
        return "Green"
    if score >= 45:
        return "Yellow"
    return "Red"


def compute_risk_assessment(
    program: ProgramRecord,
    country: CountryRecord,
    likely_trajectory: CareerTrajectory,
    loan: LoanCalculationResult,
) -> RiskAssessment:
    """Deterministic Green / Yellow / Red Loan Risk Score with explicit provenance."""
    ratio = likely_trajectory.emi_to_net_salary_pct
    if ratio <= 20:
        emi_score = 95.0
    elif ratio <= 30:
        emi_score = 80.0 - (ratio - 20) * 1.0
    elif ratio <= 45:
        emi_score = 68.0 - (ratio - 30) * 1.6
    elif ratio <= 60:
        emi_score = max(15.0, 42.0 - (ratio - 45) * 1.8)
    else:
        emi_score = max(5.0, 15.0 - (ratio - 60) * 0.5)
    emi_status = _status_from_score(emi_score)
    emi_reason = (
        f"Projected EMI consumes {ratio:.1f}% of estimated monthly take-home pay "
        f"(₹{likely_trajectory.monthly_emi_inr:,.0f} / ₹{likely_trajectory.monthly_net_income_inr:,.0f}). "
        + (
            "Comfortably within the 30% prudent ceiling."
            if ratio <= 30
            else "Above the 30% prudence band; leaves limited shock absorption."
            if ratio <= 45
            else "Heavy fixed debt burden relative to expected post-tax earnings."
        )
    )

    market_score = float(program.job_market_strength_score)
    market_status = _status_from_score(market_score)
    market_reason = f"{program.field_category} strength benchmark: {market_score:.0f}/100. {program.job_market_outlook_note}"

    visa_m, visa_label = effective_visa_months(program, country)
    if visa_m >= 36:
        visa_score = 88.0
    elif visa_m >= 24:
        visa_score = 72.0
    elif visa_m >= 18:
        visa_score = 60.0
    else:
        visa_score = 38.0
    visa_status = _status_from_score(visa_score)
    visa_reason = f"{visa_m} months under {visa_label}. {country.work_permit_notes}"

    overall_score = round(emi_score * 0.45 + market_score * 0.30 + visa_score * 0.25, 1)
    overall_level = _status_from_score(overall_score)
    guardrail_triggered: Optional[str] = None
    if ratio > 55:
        overall_level = "Red"
        guardrail_triggered = (
            f"Hard Affordability Guardrail: EMI-to-net-salary ratio ({ratio:.1f}%) exceeds 55%, "
            "automatically classifying loan risk as Red."
        )
    elif likely_trajectory.annual_net_disposable_surplus_inr <= 0:
        overall_level = "Red"
        guardrail_triggered = (
            "Living-Cost Guardrail: Estimated post-tax salary does not cover baseline monthly living costs."
        )

    headlines = {
        "Green": "Manageable Debt-to-Outcome Profile",
        "Yellow": "Moderate Exposure — Build Cash Buffer & Watch Fees",
        "Red": "High Repayment Risk — Revisit Principal or Program Cost",
    }
    summaries = {
        "Green": (
            f"Likely take-home pay supports the {loan.product.lender_name} EMI with room for living expenses and buffer savings."
        ),
        "Yellow": (
            "Repayment is feasible under the Median trajectory, but slower hiring or INR depreciation would tighten cashflow."
        ),
        "Red": (
            "Fixed monthly debt obligations are high relative to expected net earnings or visa runway. Consider lower-cost programs, scholarships, or smaller principal."
        ),
    }

    factors = [
        RiskFactor(
            key="emi_ratio",
            label="EMI-to-Net-Salary Ratio",
            weight_pct=45.0,
            raw_metric_label=f"{ratio:.1f}%",
            score_0_to_100=round(emi_score, 1),
            status=emi_status,
            reasoning=emi_reason,
            source_name=loan.product.source_name,
            source_url=loan.product.source_url,
            last_updated=loan.product.last_updated,
            confidence_level=loan.product.confidence_level,
        ),
        RiskFactor(
            key="job_market",
            label="Field Job-Market Strength",
            weight_pct=30.0,
            raw_metric_label=f"{market_score:.0f}/100",
            score_0_to_100=round(market_score, 1),
            status=market_status,
            reasoning=market_reason,
            source_name=program.labor_source_name,
            source_url=program.labor_source_url,
            last_updated=program.labor_last_updated,
            confidence_level=program.labor_confidence_level,
        ),
        RiskFactor(
            key="work_visa",
            label="Post-Study Work Visa Runway",
            weight_pct=25.0,
            raw_metric_label=f"{visa_m} months",
            score_0_to_100=round(visa_score, 1),
            status=visa_status,
            reasoning=visa_reason,
            source_name=country.source_name,
            source_url=country.source_url,
            last_updated=country.last_updated,
            confidence_level=country.confidence_level,
        ),
    ]

    return RiskAssessment(
        overall_score=overall_score,
        overall_level=overall_level,
        headline=headlines[overall_level],
        summary=summaries[overall_level],
        guardrail_triggered=guardrail_triggered,
        factors=factors,
    )


def build_sanity_warnings(
    program: ProgramRecord,
    country: CountryRecord,
    true_cost: TrueCostBreakdown,
    selected_loan: LoanCalculationResult,
    likely: CareerTrajectory,
    loan_amount_inr: float,
    fx_scenario: FxScenario,
) -> list[SanityWarning]:
    """Produces transparent, deterministic input & math sanity warnings."""
    warnings: list[SanityWarning] = []

    if loan_amount_inr > true_cost.total_inr_active * 1.01:
        warnings.append(
            SanityWarning(
                code="LOAN_EXCEEDS_COST",
                severity="warning",
                message=(
                    f"Loan principal (₹{loan_amount_inr/100_000:.2f} L) exceeds estimated Total Cost "
                    f"(₹{true_cost.total_inr_active/100_000:.2f} L). Check whether you intend to borrow more than the full program budget."
                ),
            )
        )

    if likely.annual_net_disposable_surplus_inr <= 0:
        warnings.append(
            SanityWarning(
                code="NEGATIVE_DISPOSABLE_SURPLUS",
                severity="critical",
                message=(
                    "Estimated post-tax monthly income does not cover baseline living costs in this city — total payback cannot be reached without higher income or lower rent."
                ),
            )
        )
    elif (
        true_cost.total_inr_active > 0
        and likely.total_cost_payback_years is not None
        and likely.total_cost_payback_years < 1.5
    ):
        warnings.append(
            SanityWarning(
                code="UNUSUALLY_FAST_PAYBACK",
                severity="warning",
                message=(
                    f"Total-cost payback ({likely.total_cost_payback_years:.1f} yrs) is unusually rapid. Verify tuition, living expenses, and post-tax salary assumptions."
                ),
            )
        )

    if program.living_monthly_local <= 0:
        warnings.append(
            SanityWarning(
                code="MISSING_LIVING_COST",
                severity="warning",
                message="Monthly living cost is set to 0 — total budget and payback estimates will be overstated as optimistic.",
            )
        )

    visa_m, _ = effective_visa_months(program, country)
    if visa_m <= 12:
        warnings.append(
            SanityWarning(
                code="SHORT_VISA_RUNWAY",
                severity="info",
                message=(
                    f"This program qualifies for an estimated {visa_m}-month initial post-study work window. Confirm sponsorship timelines early."
                ),
            )
        )

    if selected_loan.product.currency_code != "INR" and fx_scenario != "base":
        warnings.append(
            SanityWarning(
                code="FOREIGN_CURRENCY_LOAN_FX",
                severity="info",
                message=(
                    f"Selected lender ({selected_loan.product.lender_name}) is denominated in {selected_loan.product.currency_code}, so INR depreciation increases lifetime repayment."
                ),
            )
        )

    return warnings


def run_full_analysis(
    program: ProgramRecord,
    country: CountryRecord,
    loans: list[LoanProductRecord],
    loan_amount_inr: float,
    tenure_years: int = 10,
    fx_scenario: FxScenario = "base",
    selected_lender_id: Optional[str] = None,
    emergency_reserve_inr: float = 800_000,
    monthly_living_override_local: Optional[float] = None,
    origin: Optional[OriginRecord] = None,
    stay_mode: StayMode = "shared",
    scholarship_offset_local: float = 0.0,
    relevant_scholarships: Optional[list[ScholarshipRecord]] = None,
    all_country_programs: Optional[list[ProgramRecord]] = None,
) -> AnalyzeResponse:
    """Runs the entire deterministic TrueCost cost-first + optional loan pipeline."""
    active_origin = origin or _default_origin_ind()
    stay_options = build_stay_mode_options(program, monthly_living_override_local)
    active_stay = next((o for o in stay_options if o.key == stay_mode), stay_options[1])

    # Compute effective program clone adjusted for chosen stay mode & deposit
    adjusted_program = program.model_copy(
        update={
            "living_monthly_local": active_stay.monthly_total_local,
            "housing_deposit_local": active_stay.deposit_local,
        }
    )

    _, fx_mult = FX_SCENARIO_CONFIG[fx_scenario]
    home_per_local_base = round((country.inr_per_unit / USD_TO_INR_ANCHOR) * active_origin.usd_to_home, 6)
    home_per_local_active = round(home_per_local_base * fx_mult, 6)
    inr_per_local_active = country.inr_per_unit * fx_mult

    true_cost = compute_true_cost(
        adjusted_program,
        country,
        fx_scenario=fx_scenario,
        monthly_living_override_local=active_stay.monthly_total_local,
    )
    yearly_breakdown = compute_yearly_breakdown(
        program=program,
        stay_option=active_stay,
        inr_per_local_active=inr_per_local_active,
        home_per_local_active=home_per_local_active,
    )

    total_cost_home_base = round(true_cost.total_local * home_per_local_base, 2)
    total_cost_home_active = round(true_cost.total_local * home_per_local_active, 2)

    funding_gap_local = round(max(0.0, true_cost.total_local - scholarship_offset_local), 2)
    funding_gap_inr = round(funding_gap_local * inr_per_local_active, 2)
    funding_gap_home = round(funding_gap_local * home_per_local_active, 2)

    ranked_loans, sponsored_loans = rank_loans_commission_free(
        loans,
        loan_amount_inr=loan_amount_inr,
        tenure_years=tenure_years,
        course_duration_months=program.duration_months,
        fx_scenario=fx_scenario,
    )
    if not ranked_loans:
        raise ValueError(f"No commission-free loan products match filters for {country.code}.")

    selected_loan = ranked_loans[0]
    if selected_lender_id:
        for item in ranked_loans:
            if item.product.id == selected_lender_id:
                selected_loan = item
                break

    trajectories = compute_trajectories(
        adjusted_program,
        country,
        selected_loan,
        total_cost_inr_active=true_cost.total_inr_active,
        fx_scenario=fx_scenario,
        monthly_living_override_local=active_stay.monthly_total_local,
    )
    likely = next(t for t in trajectories if t.scenario == "Likely")
    stress_test = compute_stress_test(
        adjusted_program,
        country,
        selected_loan,
        emergency_reserve_inr=emergency_reserve_inr,
        fx_scenario=fx_scenario,
        monthly_living_override_local=active_stay.monthly_total_local,
    )
    risk = compute_risk_assessment(adjusted_program, country, likely, selected_loan)
    warnings = build_sanity_warnings(
        adjusted_program, country, true_cost, selected_loan, likely, loan_amount_inr, fx_scenario
    )

    similar_programs = compute_similar_programs(
        active=program,
        country=country,
        all_country_programs=all_country_programs or [],
        stay_mode=stay_mode,
        home_per_local_active=home_per_local_active,
    )

    equity_upfront_inr = round(max(0.0, true_cost.total_inr_active - loan_amount_inr), 2)
    total_cost_with_interest_inr = round(equity_upfront_inr + selected_loan.total_lifetime_repayment_inr, 2)

    kpis = KpiSummary(
        total_real_cost_inr=true_cost.total_inr_active,
        total_real_cost_local=true_cost.total_local,
        total_cost_with_interest_inr=total_cost_with_interest_inr,
        equity_upfront_inr=equity_upfront_inr,
        currency_symbol=country.currency_symbol,
        monthly_emi_inr=selected_loan.monthly_emi_inr,
        salary_p25_annual_local=program.salary_worst_local,
        salary_median_annual_local=program.salary_likely_local,
        salary_p75_annual_local=program.salary_best_local,
        expected_salary_annual_inr=likely.annual_gross_inr,
        expected_salary_annual_local=likely.annual_gross_local,
        annual_net_disposable_surplus_inr=likely.annual_net_disposable_surplus_inr,
        payback_years_likely=likely.total_cost_payback_years,
        payback_months_likely=likely.accelerated_payback_months,
        risk_score=risk.overall_score,
        risk_level=risk.overall_level,
        recommended_lender_name=ranked_loans[0].product.lender_name,
        lowest_lifetime_repayment_inr=ranked_loans[0].total_lifetime_repayment_inr,
    )

    citations = [
        {
            "label": "Program Tuition & Fees",
            "source_name": program.source_name,
            "source_url": program.source_url,
            "last_updated": program.last_updated,
            "confidence_level": program.confidence_level,
        },
        {
            "label": "Labor & Salary Benchmarks",
            "source_name": program.labor_source_name,
            "source_url": program.labor_source_url,
            "last_updated": program.labor_last_updated,
            "confidence_level": program.labor_confidence_level,
        },
        {
            "label": "Living Costs & Student Visa",
            "source_name": program.living_source_name,
            "source_url": program.living_source_url,
            "last_updated": program.living_last_updated,
            "confidence_level": program.living_confidence_level,
        },
        {
            "label": "Post-Study Work Visa Policy",
            "source_name": country.source_name,
            "source_url": country.source_url,
            "last_updated": country.last_updated,
            "confidence_level": country.confidence_level,
        },
        {
            "label": f"Selected Loan Schedule ({selected_loan.product.lender_name})",
            "source_name": selected_loan.product.source_name,
            "source_url": selected_loan.product.source_url,
            "last_updated": selected_loan.product.last_updated,
            "confidence_level": selected_loan.product.confidence_level,
        },
    ]

    return AnalyzeResponse(
        program=program,
        country=country,
        loan_amount_inr=round(loan_amount_inr, 2),
        tenure_years=tenure_years,
        fx_scenario=fx_scenario,
        kpis=kpis,
        true_cost=true_cost,
        selected_loan=selected_loan,
        ranked_loans=ranked_loans,
        sponsored_loans=sponsored_loans,
        zero_paid_placement_policy=ZERO_PAID_PLACEMENT_POLICY,
        trajectories=trajectories,
        stress_test=stress_test,
        risk_assessment=risk,
        warnings=warnings,
        citations=citations,
        origin=active_origin,
        stay_mode=stay_mode,
        stay_mode_options=stay_options,
        home_per_local_base=home_per_local_base,
        home_per_local_active=home_per_local_active,
        total_cost_home_base=total_cost_home_base,
        total_cost_home_active=total_cost_home_active,
        scholarship_offset_local=round(scholarship_offset_local, 2),
        funding_gap_local=funding_gap_local,
        funding_gap_inr=funding_gap_inr,
        funding_gap_home=funding_gap_home,
        yearly_breakdown=yearly_breakdown,
        relevant_scholarships=relevant_scholarships or [],
        similar_programs=similar_programs,
        loan_process_steps=LOAN_PROCESS_STEPS,
    )
