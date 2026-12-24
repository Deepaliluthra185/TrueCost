from __future__ import annotations

import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.finance_engine import (
    calculate_loan_offer,
    compute_emi,
    compute_moratorium_interest,
    compute_risk_assessment,
    compute_stress_test,
    compute_trajectories,
    compute_true_cost,
    rank_loans_commission_free,
    run_full_analysis,
)
from app.repository import TrueCostRepository


def _get_repo() -> TrueCostRepository:
    return TrueCostRepository()


def test_compute_emi_matches_standard_formula() -> None:
    principal = 5_000_000.0
    rate = 10.5
    months = 120
    emi = compute_emi(principal, rate, months)
    r = rate / 100.0 / 12.0
    expected = principal * r * ((1 + r) ** months) / (((1 + r) ** months) - 1)
    assert math.isclose(emi, expected, abs_tol=0.05)


def test_compute_emi_zero_rate_and_zero_principal() -> None:
    assert compute_emi(1_200_000, 0.0, 12) == 100_000.0
    assert compute_emi(0.0, 10.5, 120) == 0.0


def test_compound_moratorium_strictly_exceeds_simple() -> None:
    simple_int = compute_moratorium_interest(4_500_000, 11.5, 24, 6, "simple")
    compound_int = compute_moratorium_interest(4_500_000, 11.5, 24, 6, "compound")
    assert simple_int > 0
    assert compound_int > simple_int
    # Sanity: compound spread should be material over 30 months at 11.5%
    assert (compound_int - simple_int) > 50_000


def test_fx_depreciation_scenarios_scale_linearly() -> None:
    repo = _get_repo()
    program = repo.get_program("usa-asu-mscs")
    country = repo.get_country("USA")
    assert program and country

    base = compute_true_cost(program, country, fx_scenario="base")
    p5 = compute_true_cost(program, country, fx_scenario="inr_plus_5")
    p10 = compute_true_cost(program, country, fx_scenario="inr_plus_10")

    assert math.isclose(p5.total_inr_active, base.total_inr_base * 1.05, rel_tol=1e-4)
    assert math.isclose(p10.total_inr_active, base.total_inr_base * 1.10, rel_tol=1e-4)
    assert len(base.line_items) == 7
    assert math.isclose(sum(i.amount_local for i in base.line_items), base.total_local, abs_tol=0.05)


def test_usd_loan_carries_fx_depreciation_exposure() -> None:
    repo = _get_repo()
    prodigy = next(lp for lp in repo.list_loans() if lp.id == "prodigy-usd-global")
    sbi = next(lp for lp in repo.list_loans() if lp.id == "sbi-global-ed-vantage")

    prodigy_base = calculate_loan_offer(prodigy, 4_000_000, 10, 24, fx_scenario="base")
    prodigy_p10 = calculate_loan_offer(prodigy, 4_000_000, 10, 24, fx_scenario="inr_plus_10")
    assert math.isclose(
        prodigy_p10.total_lifetime_repayment_inr,
        prodigy_base.total_lifetime_repayment_inr * 1.10,
        rel_tol=1e-3,
    )

    sbi_base = calculate_loan_offer(sbi, 4_000_000, 10, 24, fx_scenario="base")
    sbi_p10 = calculate_loan_offer(sbi, 4_000_000, 10, 24, fx_scenario="inr_plus_10")
    assert math.isclose(
        sbi_p10.total_lifetime_repayment_inr,
        sbi_base.total_lifetime_repayment_inr,
        abs_tol=0.01,
    )


def test_commission_free_ranking_is_strictly_ascending_and_segregates_sponsored() -> None:
    repo = _get_repo()
    loans = repo.list_loans(country_code="USA", include_sponsored=True)
    ranked, sponsored = rank_loans_commission_free(loans, 4_500_000, 10, 24)

    assert len(ranked) >= 5
    assert all(not r.product.is_sponsored for r in ranked)
    assert all(s.product.is_sponsored and s.rank is None for s in sponsored)

    totals = [r.total_lifetime_repayment_inr for r in ranked]
    assert totals == sorted(totals)
    assert ranked[0].is_best_value is True
    assert ranked[0].difference_vs_cheapest_inr == 0.0
    assert all(r.difference_vs_cheapest_inr >= 0 for r in ranked)


def test_trajectories_and_stress_test_depletion() -> None:
    repo = _get_repo()
    program = repo.get_program("deu-tuberlin-mscs")
    country = repo.get_country("DEU")
    loans = repo.list_loans("DEU", include_sponsored=False)
    assert program and country and loans

    ranked, _ = rank_loans_commission_free(loans, 2_500_000, 10, program.duration_months)
    tc = compute_true_cost(program, country, fx_scenario="base")
    trajectories = compute_trajectories(program, country, ranked[0], total_cost_inr_active=tc.total_inr_active, fx_scenario="base")
    assert [t.scenario for t in trajectories] == ["Best", "Likely", "Worst"]
    assert trajectories[0].annual_gross_inr > trajectories[1].annual_gross_inr > trajectories[2].annual_gross_inr
    assert len(trajectories[1].trajectory_10y) == 10

    low_buf = compute_stress_test(program, country, ranked[0], emergency_reserve_inr=200_000)
    assert len(low_buf.months) == 6
    assert low_buf.reserve_depletion_month is not None
    assert low_buf.shortfall_inr > 0

    high_buf = compute_stress_test(program, country, ranked[0], emergency_reserve_inr=2_500_000)
    assert high_buf.reserve_depletion_month is None
    assert high_buf.shortfall_inr == 0.0


def test_payback_sanity_formula_and_no_subyear_illusion() -> None:
    repo = _get_repo()
    program = repo.get_program("gbr-imperial-msc-cs")
    country = repo.get_country("GBR")
    loans = repo.list_loans("GBR", include_sponsored=True)
    assert program and country

    res = run_full_analysis(program, country, loans, loan_amount_inr=4_500_000, tenure_years=10)
    likely = next(t for t in res.trajectories if t.scenario == "Likely")
    expected_years = round(res.kpis.total_cost_with_interest_inr / likely.annual_net_disposable_surplus_inr, 1)
    assert math.isclose(res.kpis.payback_years_likely or 0, expected_years, abs_tol=0.1)
    # A ₹73L+ program must never report an impossible sub-year payback
    assert (res.kpis.payback_years_likely or 0) >= 2.5


def test_sanity_warnings_flag_overborrowing_and_non_stem_opt() -> None:
    repo = _get_repo()
    program = repo.get_program("usa-georgetown-mpp")  # non-STEM USA program
    country = repo.get_country("USA")
    loans = repo.list_loans("USA", include_sponsored=True)
    assert program and country

    res = run_full_analysis(program, country, loans, loan_amount_inr=25_000_000, tenure_years=10)
    codes = {w.code for w in res.warnings}
    assert "LOAN_EXCEEDS_COST" in codes
    assert "SHORT_VISA_RUNWAY" in codes
    visa_factor = next(f for f in res.risk_assessment.factors if f.key == "work_visa")
    assert visa_factor.raw_metric_label == "12 months"


def test_yearly_breakdown_sums_exact_and_stay_modes_ordered() -> None:
    repo = _get_repo()
    program = repo.get_program("usa-uiuc-bs-cs")
    country = repo.get_country("USA")
    origin = repo.get_origin("NGA")
    loans = repo.list_loans("USA", include_sponsored=True)
    assert program and country

    res = run_full_analysis(
        program,
        country,
        loans,
        loan_amount_inr=0,
        tenure_years=10,
        origin=origin,
        stay_mode="studio",
        scholarship_offset_local=15_000,
        relevant_scholarships=repo.list_scholarships("USA", program.degree_level),
        all_country_programs=repo.list_programs("USA"),
    )
    assert len(res.yearly_breakdown) == 4
    assert math.isclose(
        sum(y.year_total_local for y in res.yearly_breakdown),
        res.true_cost.total_local,
        abs_tol=0.1,
    )
    assert res.origin.currency_code == "NGN"
    assert res.funding_gap_local < res.true_cost.total_local
    opts = {o.key: o.monthly_total_local for o in res.stay_mode_options}
    assert opts["homestay"] < opts["shared"] < opts["studio"]
    assert len(res.loan_process_steps) == 5
    assert len(res.similar_programs) == 3


def test_campus_photos_are_mapped_per_exact_university_id() -> None:
    repo = _get_repo()
    programs = repo.list_programs()
    with_photos = {p.id: p.campus_image_path for p in programs if p.campus_image_path}
    assert with_photos == {
        "usa-gatech-mscs": "/campuses/usa.jpg",
        "usa-uiuc-bs-cs": "/campuses/uiuc.jpg",
        "deu-rwth-msmech": "/campuses/deu.jpg",
        "deu-tum-mscs": "/campuses/tum.jpg",
        "can-utoronto-meng": "/campuses/can.jpg",
        "can-ubc-bcom": "/campuses/ubc.jpg",
        "gbr-oxford-mpp": "/campuses/gbr.jpg",
        "gbr-imperial-msc-cs": "/campuses/imperial.jpg",
        "aus-usyd-health": "/campuses/aus.jpg",
        "aus-unimelb-mcs": "/campuses/melbourne.jpg",
        "irl-tcd-msc-ds": "/campuses/irl.jpg",
    }


def test_risk_assessment_hard_guardrail_triggers_red() -> None:
    repo = _get_repo()
    program = repo.get_program("deu-tuberlin-mscs")
    country = repo.get_country("DEU")
    loans = repo.list_loans("DEU", include_sponsored=True)
    assert program and country

    # Extreme loan principal relative to entry-level Berlin salary must force Red
    result = run_full_analysis(program, country, loans, loan_amount_inr=16_000_000, tenure_years=10)
    assert result.risk_assessment.overall_level == "Red"
    assert result.risk_assessment.guardrail_triggered is not None
    assert len(result.risk_assessment.factors) == 3
