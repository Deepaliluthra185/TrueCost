export type ConfidenceLevel =
  | "Official"
  | "Government"
  | "Bank Schedule"
  | "Alumni Verified"
  | "Estimate";

export type LenderType =
  | "Public Bank"
  | "Private Bank"
  | "NBFC"
  | "International Lender";

export type DegreeLevel =
  | "Bachelors"
  | "Masters"
  | "MBA / PG"
  | "Diploma / Other";

export type FieldCategory =
  | "Computer Science & AI"
  | "Engineering (Other)"
  | "Data & Analytics"
  | "MBA & Management"
  | "Finance, Accounting & B.Com / Econ"
  | "Public Policy & Law"
  | "Health & Biosciences";

export type FxScenario = "base" | "inr_plus_5" | "inr_plus_10";
export type StayMode = "dorm" | "shared" | "studio" | "homestay";
export type RiskLevel = "Green" | "Yellow" | "Red";
export type LanguageCode = "en" | "hi" | "pa";

export interface OriginRecord {
  code: string;
  name: string;
  currency_code: string;
  currency_symbol: string;
  usd_to_home: number;
  notes: string;
  source_name: string;
  source_url: string;
  last_updated: string;
  confidence_level: ConfidenceLevel;
}

export interface ScholarshipRecord {
  id: string;
  country_code: string;
  category: "Merit" | "Need-Based" | "Government" | "University";
  name: string;
  provider: string;
  degree_levels: DegreeLevel[];
  field_categories: FieldCategory[];
  award_min_usd: number;
  award_max_usd: number;
  award_display: string;
  eligibility: string;
  deadline_note: string;
  source_name: string;
  source_url: string;
  last_updated: string;
  confidence_level: ConfidenceLevel;
  methodology_note: string;
}

export interface StayModeOption {
  key: StayMode;
  label: string;
  rent_multiplier: number;
  deposit_multiplier: number;
  monthly_utilities_commute_local: number;
  monthly_total_local: number;
  deposit_local: number;
  assumptions_note: string;
}

export interface YearlyCostRow {
  year: number;
  months: number;
  tuition_local: number;
  mandatory_fees_local: number;
  health_insurance_local: number;
  stay_and_living_local: number;
  visa_flights_local: number;
  housing_deposit_local: number;
  setup_local: number;
  year_total_local: number;
  year_total_inr: number;
  year_total_home: number;
}

export interface SimilarProgramCard {
  id: string;
  university_name: string;
  city: string;
  country_code: string;
  course_name: string;
  degree_level: DegreeLevel;
  field_category: FieldCategory;
  duration_months: number;
  match_reason: string;
  estimated_total_local: number;
  estimated_total_home: number;
  campus_image_path?: string | null;
}

export interface LoanProcessStep {
  step: number;
  title: string;
  duration_note: string;
  summary: string;
}

export interface ProvenanceMeta {
  source_name: string;
  source_url: string;
  last_updated: string;
  confidence_level: ConfidenceLevel;
  methodology_note: string;
  verification_status: string;
}

export interface CountryRecord extends ProvenanceMeta {
  code: string;
  name: string;
  currency_code: string;
  currency_symbol: string;
  inr_per_unit: number;
  post_study_work_visa_months: number;
  visa_program_name: string;
  effective_tax_rate: number;
  annual_wage_growth: number;
  annual_living_inflation: number;
  campus_image_path?: string | null;
  work_permit_notes: string;
}

export interface ProgramRecord extends ProvenanceMeta {
  id: string;
  country_code: string;
  university_name: string;
  city: string;
  course_name: string;
  degree_level: DegreeLevel;
  field_category: FieldCategory;
  stem_field: string;
  is_stem: boolean;
  duration_months: number;
  tuition_total_local: number;
  mandatory_fees_local: number;
  health_insurance_annual_local: number;
  living_monthly_local: number;
  visa_and_flights_local: number;
  housing_deposit_local: number;
  one_time_setup_local: number;
  salary_worst_local: number;
  salary_likely_local: number;
  salary_best_local: number;
  job_market_strength_score: number;
  job_market_outlook_note: string;
  labor_source_name: string;
  labor_source_url: string;
  labor_last_updated: string;
  labor_confidence_level: ConfidenceLevel;
  living_source_name: string;
  living_source_url: string;
  living_last_updated: string;
  living_confidence_level: ConfidenceLevel;
  campus_image_path?: string | null;
  campus_image_credit?: string | null;
}

export interface CustomProgramInput {
  country_code: string;
  university_name: string;
  city: string;
  course_name: string;
  degree_level: DegreeLevel;
  field_category: FieldCategory;
  is_stem: boolean;
  duration_months: number;
  tuition_total_local: number;
  mandatory_fees_local: number;
  health_insurance_annual_local: number;
  living_monthly_local: number;
  visa_and_flights_local: number;
  housing_deposit_local: number;
  one_time_setup_local: number;
  salary_worst_local: number;
  salary_likely_local: number;
  salary_best_local: number;
}

export interface LoanProductRecord extends ProvenanceMeta {
  id: string;
  lender_name: string;
  product_name: string;
  lender_type: LenderType;
  currency_code: string;
  base_interest_rate_pct: number;
  processing_fee_pct: number;
  processing_fee_flat_inr: number;
  collateral_required: boolean;
  collateral_note: string;
  max_tenure_years: number;
  moratorium_grace_months: number;
  moratorium_interest_mode: "simple" | "compound";
  partial_interest_during_study: boolean;
  tax_benefit_section_80e: boolean;
  countries_supported: string[];
  is_sponsored: boolean;
  sponsorship_disclosure: string | null;
}

export interface CatalogResponse {
  countries: CountryRecord[];
  origins: OriginRecord[];
  programs: ProgramRecord[];
  scholarships: ScholarshipRecord[];
  lenders_commission_free: LoanProductRecord[];
  lenders_sponsored_segregated: LoanProductRecord[];
}

export interface SanityWarning {
  code: string;
  severity: "info" | "warning" | "critical";
  message: string;
}

export interface CostLineItem {
  key: string;
  label: string;
  amount_local: number;
  amount_inr_base: number;
  amount_inr_scenario: number;
  share_pct: number;
  note: string;
  source_name: string;
  source_url: string;
  last_updated: string;
  confidence_level: ConfidenceLevel;
}

export interface FxScenarioSummary {
  scenario: FxScenario;
  label: string;
  fx_multiplier: number;
  inr_per_unit: number;
  total_cost_inr: number;
  delta_vs_base_inr: number;
}

export interface TrueCostBreakdown {
  currency_code: string;
  currency_symbol: string;
  duration_months: number;
  base_inr_per_unit: number;
  active_inr_per_unit: number;
  active_scenario: FxScenario;
  total_local: number;
  total_inr_base: number;
  total_inr_active: number;
  line_items: CostLineItem[];
  fx_scenarios: FxScenarioSummary[];
  refundable_deposit_note: string;
}

export interface LoanCalculationResult {
  rank: number | null;
  product: LoanProductRecord;
  effective_tenure_years: number;
  principal_inr: number;
  processing_fee_inr: number;
  moratorium_total_months: number;
  moratorium_interest_inr: number;
  repayment_principal_inr: number;
  monthly_emi_inr: number;
  total_emi_interest_inr: number;
  total_lifetime_repayment_inr: number;
  fx_exposure_note: string | null;
  difference_vs_cheapest_inr: number;
  is_best_value: boolean;
}

export interface TrajectoryPoint {
  year: number;
  remaining_loan_inr: number;
  cumulative_gross_income_inr: number;
  cumulative_net_income_inr: number;
  cumulative_surplus_inr: number;
}

export interface CareerTrajectory {
  scenario: "Best" | "Likely" | "Worst";
  annual_gross_local: number;
  annual_gross_inr: number;
  monthly_net_income_inr: number;
  monthly_living_postgrad_inr: number;
  monthly_net_disposable_surplus_inr: number;
  annual_net_disposable_surplus_inr: number;
  monthly_emi_inr: number;
  monthly_surplus_after_emi_inr: number;
  emi_to_net_salary_pct: number;
  emi_to_gross_salary_pct: number;
  total_cost_payback_years: number | null;
  scheduled_payback_months: number;
  accelerated_payback_months: number | null;
  debt_free_reachable_in_15y: boolean;
  trajectory_10y: TrajectoryPoint[];
}

export interface StressTestMonth {
  month: number;
  label: string;
  living_cost_inr: number;
  loan_obligation_inr: number;
  total_outflow_inr: number;
  remaining_reserve_inr: number;
  status: "Covered" | "Low Buffer" | "Depleted";
}

export interface StressTestResult {
  starting_reserve_inr: number;
  monthly_living_inr: number;
  monthly_loan_obligation_inr: number;
  recommended_6m_buffer_inr: number;
  total_6m_burn_inr: number;
  shortfall_inr: number;
  reserve_depletion_month: number | null;
  months: StressTestMonth[];
  methodology_note: string;
}

export interface RiskFactor {
  key: string;
  label: string;
  weight_pct: number;
  raw_metric_label: string;
  score_0_to_100: number;
  status: RiskLevel;
  reasoning: string;
  source_name: string;
  source_url: string;
  last_updated: string;
  confidence_level: ConfidenceLevel;
}

export interface RiskAssessment {
  overall_score: number;
  overall_level: RiskLevel;
  headline: string;
  summary: string;
  guardrail_triggered: string | null;
  factors: RiskFactor[];
}

export interface KpiSummary {
  total_real_cost_inr: number;
  total_real_cost_local: number;
  total_cost_with_interest_inr: number;
  equity_upfront_inr: number;
  currency_symbol: string;
  monthly_emi_inr: number;
  salary_p25_annual_local: number;
  salary_median_annual_local: number;
  salary_p75_annual_local: number;
  expected_salary_annual_inr: number;
  expected_salary_annual_local: number;
  annual_net_disposable_surplus_inr: number;
  payback_years_likely: number | null;
  payback_months_likely: number | null;
  risk_score: number;
  risk_level: RiskLevel;
  recommended_lender_name: string;
  lowest_lifetime_repayment_inr: number;
}

export interface CitationItem {
  label: string;
  source_name: string;
  source_url: string;
  last_updated: string;
  confidence_level: ConfidenceLevel;
}

export interface AnalyzeResponse {
  program: ProgramRecord;
  country: CountryRecord;
  loan_amount_inr: number;
  tenure_years: number;
  fx_scenario: FxScenario;
  kpis: KpiSummary;
  true_cost: TrueCostBreakdown;
  selected_loan: LoanCalculationResult;
  ranked_loans: LoanCalculationResult[];
  sponsored_loans: LoanCalculationResult[];
  zero_paid_placement_policy: string;
  trajectories: CareerTrajectory[];
  stress_test: StressTestResult;
  risk_assessment: RiskAssessment;
  warnings: SanityWarning[];
  citations: CitationItem[];
  origin: OriginRecord;
  stay_mode: StayMode;
  stay_mode_options: StayModeOption[];
  home_per_local_base: number;
  home_per_local_active: number;
  total_cost_home_base: number;
  total_cost_home_active: number;
  scholarship_offset_local: number;
  funding_gap_local: number;
  funding_gap_inr: number;
  funding_gap_home: number;
  yearly_breakdown: YearlyCostRow[];
  relevant_scholarships: ScholarshipRecord[];
  similar_programs: SimilarProgramCard[];
  loan_process_steps: LoanProcessStep[];
}

export interface AlumniSubmissionRecord {
  id: string;
  country_code: string;
  university_name: string;
  course_name: string;
  graduation_year: number;
  actual_tuition_total_local: number;
  actual_monthly_living_local: number;
  starting_salary_annual_local: number | null;
  months_to_first_job: number | null;
  lender_used: string | null;
  notes: string | null;
  moderation_status: "pending" | "verified" | "rejected";
  verification_tag: string;
  source_name: string;
  source_url: string;
  last_updated: string;
  confidence_level: ConfidenceLevel;
  methodology_note: string;
}

export interface CommunityPostRecord {
  id: string;
  category: "alumni_qa" | "consultant_pitch";
  country_code: string | null;
  author_label: string;
  title: string;
  body: string;
  is_verified_alumni: boolean;
  has_commercial_disclosure: boolean;
  reply_count: number;
  helpful_count: number;
  source_name: string;
  source_url: string;
  last_updated: string;
  confidence_level: ConfidenceLevel;
  methodology_note: string;
}

export interface VedCitation {
  label: string;
  source_name: string;
  source_url: string;
  last_updated: string;
  confidence_level: string;
}

export interface VedChatResponse {
  reply: string;
  detected_language: LanguageCode;
  mode: "llm_rag" | "deterministic_rag";
  citations: VedCitation[];
  disclaimer: string;
  refused_ungrounded: boolean;
}
