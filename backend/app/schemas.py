"""Pydantic v2 contracts for TrueCost API."""

from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field

ConfidenceLevel = Literal[
    "Official", "Government", "Bank Schedule", "Alumni Verified", "Estimate"
]
LenderType = Literal["Public Bank", "Private Bank", "NBFC", "International Lender"]
DegreeLevel = Literal["Bachelors", "Masters", "MBA / PG", "Diploma / Other"]
FieldCategory = Literal[
    "Computer Science & AI",
    "Engineering (Other)",
    "Data & Analytics",
    "MBA & Management",
    "Finance, Accounting & B.Com / Econ",
    "Public Policy & Law",
    "Health & Biosciences",
]
FxScenario = Literal["base", "inr_plus_5", "inr_plus_10"]
StayMode = Literal["dorm", "shared", "studio", "homestay"]
RiskLevel = Literal["Green", "Yellow", "Red"]
LanguageCode = Literal["en", "hi", "pa"]


class OriginRecord(BaseModel):
    code: str
    name: str
    currency_code: str
    currency_symbol: str
    usd_to_home: float
    notes: str
    source_name: str
    source_url: str
    last_updated: str
    confidence_level: ConfidenceLevel


class ScholarshipRecord(BaseModel):
    id: str
    country_code: str
    category: Literal["Merit", "Need-Based", "Government", "University"]
    name: str
    provider: str
    degree_levels: list[DegreeLevel]
    field_categories: list[FieldCategory]
    award_min_usd: float
    award_max_usd: float
    award_display: str
    eligibility: str
    deadline_note: str
    source_name: str
    source_url: str
    last_updated: str
    confidence_level: ConfidenceLevel
    methodology_note: str


class ProvenanceMeta(BaseModel):
    source_name: str
    source_url: str
    last_updated: str
    confidence_level: ConfidenceLevel
    methodology_note: str
    verification_status: str = "Seeded Reference — Verify Before Production"


class CountryRecord(ProvenanceMeta):
    code: str
    name: str
    currency_code: str
    currency_symbol: str
    inr_per_unit: float
    post_study_work_visa_months: int
    visa_program_name: str
    effective_tax_rate: float
    annual_wage_growth: float
    annual_living_inflation: float
    campus_image_path: Optional[str] = None
    work_permit_notes: str


class ProgramRecord(ProvenanceMeta):
    id: str
    country_code: str
    university_name: str
    city: str
    course_name: str
    degree_level: DegreeLevel = "Masters"
    field_category: FieldCategory = "Computer Science & AI"
    stem_field: str
    is_stem: bool = True
    duration_months: int
    tuition_total_local: float
    mandatory_fees_local: float
    health_insurance_annual_local: float
    living_monthly_local: float
    visa_and_flights_local: float
    housing_deposit_local: float
    one_time_setup_local: float
    salary_worst_local: float
    salary_likely_local: float
    salary_best_local: float
    job_market_strength_score: float
    job_market_outlook_note: str
    labor_source_name: str
    labor_source_url: str
    labor_last_updated: str
    labor_confidence_level: ConfidenceLevel
    living_source_name: str
    living_source_url: str
    living_last_updated: str
    living_confidence_level: ConfidenceLevel
    campus_image_path: Optional[str] = None
    campus_image_credit: Optional[str] = None


class CustomProgramInput(BaseModel):
    country_code: str
    university_name: str = Field(..., min_length=2, max_length=160)
    city: str = Field(default="Custom City", min_length=2, max_length=80)
    course_name: str = Field(..., min_length=2, max_length=160)
    degree_level: DegreeLevel = "Masters"
    field_category: FieldCategory = "Computer Science & AI"
    is_stem: bool = False
    duration_months: int = Field(..., ge=6, le=60)
    tuition_total_local: float = Field(..., ge=0, le=1_000_000)
    mandatory_fees_local: float = Field(default=1500, ge=0, le=200_000)
    health_insurance_annual_local: float = Field(default=1200, ge=0, le=50_000)
    living_monthly_local: float = Field(..., ge=0, le=25_000)
    visa_and_flights_local: float = Field(default=2000, ge=0, le=50_000)
    housing_deposit_local: float = Field(default=1500, ge=0, le=50_000)
    one_time_setup_local: float = Field(default=1500, ge=0, le=50_000)
    salary_worst_local: float = Field(..., gt=0, le=2_000_000)
    salary_likely_local: float = Field(..., gt=0, le=2_000_000)
    salary_best_local: float = Field(..., gt=0, le=2_000_000)


class LoanProductRecord(ProvenanceMeta):
    id: str
    lender_name: str
    product_name: str
    lender_type: LenderType
    currency_code: str
    base_interest_rate_pct: float
    processing_fee_pct: float
    processing_fee_flat_inr: float
    collateral_required: bool
    collateral_note: str
    max_tenure_years: int
    moratorium_grace_months: int
    moratorium_interest_mode: Literal["simple", "compound"]
    partial_interest_during_study: bool
    tax_benefit_section_80e: bool
    countries_supported: list[str]
    is_sponsored: bool = False
    sponsorship_disclosure: Optional[str] = None


class AnalyzeRequest(BaseModel):
    program_id: Optional[str] = None
    custom_program: Optional[CustomProgramInput] = None
    origin_code: str = "IND"
    stay_mode: StayMode = "shared"
    scholarship_offset_local: float = Field(default=0.0, ge=0, le=500_000)
    loan_amount_inr: float = Field(..., ge=0, le=50_000_000)
    tenure_years: int = Field(default=10, ge=1, le=20)
    lender_type_filter: Optional[LenderType] = None
    selected_lender_id: Optional[str] = None
    fx_scenario: FxScenario = "base"
    emergency_reserve_inr: float = Field(default=800_000, ge=0, le=50_000_000)
    monthly_living_override_local: Optional[float] = Field(default=None, ge=0, le=20_000)


class StayModeOption(BaseModel):
    key: StayMode
    label: str
    rent_multiplier: float
    deposit_multiplier: float
    monthly_utilities_commute_local: float
    monthly_total_local: float
    deposit_local: float
    assumptions_note: str


class YearlyCostRow(BaseModel):
    year: int
    months: int
    tuition_local: float
    mandatory_fees_local: float
    health_insurance_local: float
    stay_and_living_local: float
    visa_flights_local: float
    housing_deposit_local: float
    setup_local: float
    year_total_local: float
    year_total_inr: float
    year_total_home: float


class SimilarProgramCard(BaseModel):
    id: str
    university_name: str
    city: str
    country_code: str
    course_name: str
    degree_level: DegreeLevel
    field_category: FieldCategory
    duration_months: int
    match_reason: str
    estimated_total_local: float
    estimated_total_home: float
    campus_image_path: Optional[str] = None


class LoanProcessStep(BaseModel):
    step: int
    title: str
    duration_note: str
    summary: str


class SanityWarning(BaseModel):
    code: str
    severity: Literal["info", "warning", "critical"]
    message: str


class CostLineItem(BaseModel):
    key: str
    label: str
    amount_local: float
    amount_inr_base: float
    amount_inr_scenario: float
    share_pct: float
    note: str
    source_name: str
    source_url: str
    last_updated: str
    confidence_level: ConfidenceLevel


class FxScenarioSummary(BaseModel):
    scenario: FxScenario
    label: str
    fx_multiplier: float
    inr_per_unit: float
    total_cost_inr: float
    delta_vs_base_inr: float


class TrueCostBreakdown(BaseModel):
    currency_code: str
    currency_symbol: str
    duration_months: int
    base_inr_per_unit: float
    active_inr_per_unit: float
    active_scenario: FxScenario
    total_local: float
    total_inr_base: float
    total_inr_active: float
    line_items: list[CostLineItem]
    fx_scenarios: list[FxScenarioSummary]
    refundable_deposit_note: str


class LoanCalculationResult(BaseModel):
    rank: Optional[int] = None
    product: LoanProductRecord
    effective_tenure_years: int
    principal_inr: float
    processing_fee_inr: float
    moratorium_total_months: int
    moratorium_interest_inr: float
    repayment_principal_inr: float
    monthly_emi_inr: float
    total_emi_interest_inr: float
    total_lifetime_repayment_inr: float
    fx_exposure_note: Optional[str] = None
    difference_vs_cheapest_inr: float = 0.0
    is_best_value: bool = False


class TrajectoryPoint(BaseModel):
    year: int
    remaining_loan_inr: float
    cumulative_gross_income_inr: float
    cumulative_net_income_inr: float
    cumulative_surplus_inr: float


class CareerTrajectory(BaseModel):
    scenario: Literal["Best", "Likely", "Worst"]
    annual_gross_local: float
    annual_gross_inr: float
    monthly_net_income_inr: float
    monthly_living_postgrad_inr: float
    monthly_net_disposable_surplus_inr: float
    annual_net_disposable_surplus_inr: float
    monthly_emi_inr: float
    monthly_surplus_after_emi_inr: float
    emi_to_net_salary_pct: float
    emi_to_gross_salary_pct: float
    total_cost_payback_years: Optional[float]
    scheduled_payback_months: int
    accelerated_payback_months: Optional[int]
    debt_free_reachable_in_15y: bool
    trajectory_10y: list[TrajectoryPoint]


class StressTestMonth(BaseModel):
    month: int
    label: str
    living_cost_inr: float
    loan_obligation_inr: float
    total_outflow_inr: float
    remaining_reserve_inr: float
    status: Literal["Covered", "Low Buffer", "Depleted"]


class StressTestResult(BaseModel):
    starting_reserve_inr: float
    monthly_living_inr: float
    monthly_loan_obligation_inr: float
    recommended_6m_buffer_inr: float
    total_6m_burn_inr: float
    shortfall_inr: float
    reserve_depletion_month: Optional[int]
    months: list[StressTestMonth]
    methodology_note: str


class RiskFactor(BaseModel):
    key: str
    label: str
    weight_pct: float
    raw_metric_label: str
    score_0_to_100: float
    status: RiskLevel
    reasoning: str
    source_name: str
    source_url: str
    last_updated: str
    confidence_level: ConfidenceLevel


class RiskAssessment(BaseModel):
    overall_score: float
    overall_level: RiskLevel
    headline: str
    summary: str
    guardrail_triggered: Optional[str] = None
    factors: list[RiskFactor]


class KpiSummary(BaseModel):
    total_real_cost_inr: float
    total_real_cost_local: float
    total_cost_with_interest_inr: float
    equity_upfront_inr: float
    currency_symbol: str
    monthly_emi_inr: float
    salary_p25_annual_local: float
    salary_median_annual_local: float
    salary_p75_annual_local: float
    expected_salary_annual_inr: float
    expected_salary_annual_local: float
    annual_net_disposable_surplus_inr: float
    payback_years_likely: Optional[float]
    payback_months_likely: Optional[int]
    risk_score: float
    risk_level: RiskLevel
    recommended_lender_name: str
    lowest_lifetime_repayment_inr: float


class AnalyzeResponse(BaseModel):
    program: ProgramRecord
    country: CountryRecord
    loan_amount_inr: float
    tenure_years: int
    fx_scenario: FxScenario
    kpis: KpiSummary
    true_cost: TrueCostBreakdown
    selected_loan: LoanCalculationResult
    ranked_loans: list[LoanCalculationResult]
    sponsored_loans: list[LoanCalculationResult]
    zero_paid_placement_policy: str
    trajectories: list[CareerTrajectory]
    stress_test: StressTestResult
    risk_assessment: RiskAssessment
    warnings: list[SanityWarning] = []
    citations: list[dict]
    # Cost-first 9-step extensions
    origin: OriginRecord
    stay_mode: StayMode
    stay_mode_options: list[StayModeOption] = []
    home_per_local_base: float = 1.0
    home_per_local_active: float = 1.0
    total_cost_home_base: float = 0.0
    total_cost_home_active: float = 0.0
    scholarship_offset_local: float = 0.0
    funding_gap_local: float = 0.0
    funding_gap_inr: float = 0.0
    funding_gap_home: float = 0.0
    yearly_breakdown: list[YearlyCostRow] = []
    relevant_scholarships: list[ScholarshipRecord] = []
    similar_programs: list[SimilarProgramCard] = []
    loan_process_steps: list[LoanProcessStep] = []


class AlumniSubmissionCreate(BaseModel):
    country_code: str = Field(..., min_length=3, max_length=3)
    university_name: str = Field(..., min_length=2, max_length=160)
    course_name: str = Field(..., min_length=2, max_length=160)
    graduation_year: int = Field(..., ge=2015, le=2030)
    actual_tuition_total_local: float = Field(..., ge=0, le=500_000)
    actual_monthly_living_local: float = Field(..., ge=0, le=20_000)
    starting_salary_annual_local: Optional[float] = Field(default=None, ge=0, le=1_000_000)
    months_to_first_job: Optional[int] = Field(default=None, ge=0, le=36)
    lender_used: Optional[str] = Field(default=None, max_length=120)
    notes: Optional[str] = Field(default=None, max_length=800)


class AlumniSubmissionRecord(BaseModel):
    id: str
    country_code: str
    university_name: str
    course_name: str
    graduation_year: int
    actual_tuition_total_local: float
    actual_monthly_living_local: float
    starting_salary_annual_local: Optional[float]
    months_to_first_job: Optional[int]
    lender_used: Optional[str]
    notes: Optional[str]
    moderation_status: Literal["pending", "verified", "rejected"]
    verification_tag: str
    source_name: str
    source_url: str
    last_updated: str
    confidence_level: ConfidenceLevel
    methodology_note: str


class CommunityPostCreate(BaseModel):
    category: Literal["alumni_qa", "consultant_pitch"] = "alumni_qa"
    country_code: Optional[str] = None
    author_label: str = Field(default="Anonymous Student", min_length=2, max_length=80)
    title: str = Field(..., min_length=5, max_length=180)
    body: str = Field(..., min_length=10, max_length=2000)
    has_commercial_disclosure: bool = False


class CommunityPostRecord(BaseModel):
    id: str
    category: Literal["alumni_qa", "consultant_pitch"]
    country_code: Optional[str]
    author_label: str
    title: str
    body: str
    is_verified_alumni: bool
    has_commercial_disclosure: bool
    reply_count: int
    helpful_count: int
    source_name: str
    source_url: str
    last_updated: str
    confidence_level: ConfidenceLevel
    methodology_note: str


class VedChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1500)
    language: Optional[Literal["auto", "en", "hi", "pa"]] = "auto"
    active_program_id: Optional[str] = None
    loan_amount_inr: Optional[float] = Field(default=None, ge=0, le=50_000_000)
    tenure_years: Optional[int] = Field(default=10, ge=1, le=20)
    fx_scenario: FxScenario = "base"


class VedCitation(BaseModel):
    label: str
    source_name: str
    source_url: str
    last_updated: str
    confidence_level: str


class VedChatResponse(BaseModel):
    reply: str
    detected_language: LanguageCode
    mode: Literal["llm_rag", "deterministic_rag"]
    citations: list[VedCitation]
    disclaimer: str
    refused_ungrounded: bool = False
