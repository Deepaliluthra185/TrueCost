"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, PenLine, Search, X } from "lucide-react";
import { fetchCatalog, runAnalysis } from "@/lib/api";
import {
  countryFlagLabel,
  DEGREE_LEVELS,
  FIELD_CATEGORIES,
  formatInrCompact,
  formatLocalCompact,
} from "@/lib/format";
import type {
  AnalyzeResponse,
  CatalogResponse,
  CustomProgramInput,
  DegreeLevel,
  FieldCategory,
  FxScenario,
  LenderType,
  ProgramRecord,
  StayMode,
} from "@/lib/types";
import { CampusHeroCard } from "@/components/CampusHeroCard";
import { CommunityPanel } from "@/components/CommunityPanel";
import {
  OriginCurrencySection,
  ScholarshipsSection,
  SimilarProgramsSection,
  StayModeSection,
  StepHeader,
  VedHandoffSection,
  YearByYearCostSection,
} from "@/components/CostFirstSections";
import { Header, type WorkspaceSection } from "@/components/Header";
import { HeroShowcase } from "@/components/HeroShowcase";
import { LoanComparisonPanel } from "@/components/LoanComparisonPanel";
import { PrimarySummaryStrip } from "@/components/PrimarySummaryStrip";
import { RiskTrustPanel } from "@/components/RiskTrustPanel";
import { RoiStressPanel } from "@/components/RoiStressPanel";
import { SourcesModal } from "@/components/SourcesModal";
import { EmptyState, ErrorBanner, LoadingPanel } from "@/components/StateFeedback";
import { VedDrawer } from "@/components/VedDrawer";

const DEFAULT_CUSTOM_PROGRAM: CustomProgramInput = {
  country_code: "CAN",
  university_name: "My Target University",
  city: "Toronto, ON",
  course_name: "Master of Science",
  degree_level: "Masters",
  field_category: "Computer Science & AI",
  is_stem: true,
  duration_months: 24,
  tuition_total_local: 48000,
  mandatory_fees_local: 2400,
  health_insurance_annual_local: 900,
  living_monthly_local: 1850,
  visa_and_flights_local: 2200,
  housing_deposit_local: 1850,
  one_time_setup_local: 1600,
  salary_worst_local: 70000,
  salary_likely_local: 90000,
  salary_best_local: 115000,
};

const LENDER_TYPES: (LenderType | "ALL")[] = [
  "ALL",
  "Public Bank",
  "Private Bank",
  "NBFC",
  "International Lender",
];

export default function TrueCostWorkspace() {
  const plannerRef = useRef<HTMLDivElement>(null);
  const comboRef = useRef<HTMLDivElement>(null);

  const [section, setSection] = useState<WorkspaceSection>("decision");
  const [vedOpen, setVedOpen] = useState(false);
  const [pendingVedPrompt, setPendingVedPrompt] = useState<string | null>(null);
  const [sourcesOpen, setSourcesOpen] = useState(false);

  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [selectedCountry, setSelectedCountry] = useState("CAN");
  const [selectedDegree, setSelectedDegree] = useState<DegreeLevel | "ALL">("Masters");
  const [selectedField, setSelectedField] = useState<FieldCategory | "ALL">("ALL");
  const [selectedProgramId, setSelectedProgramId] = useState<string | null>("can-utoronto-meng");
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customProgram, setCustomProgram] = useState<CustomProgramInput>(DEFAULT_CUSTOM_PROGRAM);
  const [comboOpen, setComboOpen] = useState(false);
  const [programQuery, setProgramQuery] = useState("");

  const [stayMode, setStayMode] = useState<StayMode>("shared");
  const [originCode, setOriginCode] = useState("IND");
  const [fxScenario, setFxScenario] = useState<FxScenario>("base");

  const [scholarshipOffsetLocal, setScholarshipOffsetLocal] = useState(0);
  const [wantsLoan, setWantsLoan] = useState(false);
  const [loanAmountInr, setLoanAmountInr] = useState(4_500_000);
  const [loanManuallyEdited, setLoanManuallyEdited] = useState(false);
  const [tenureYears, setTenureYears] = useState(10);
  const [lenderTypeFilter, setLenderTypeFilter] = useState<LenderType | "ALL">("ALL");
  const [selectedLenderId, setSelectedLenderId] = useState<string | null>(null);
  const [emergencyReserveInr, setEmergencyReserveInr] = useState(800_000);

  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (comboRef.current && !comboRef.current.contains(e.target as Node)) {
        setComboOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const loadCatalog = async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const data = await fetchCatalog();
      setCatalog(data);
    } catch (err) {
      setCatalogError(
        err instanceof Error
          ? `${err.message}. Ensure the FastAPI backend is running.`
          : "Failed to load TrueCost catalog."
      );
    } finally {
      setCatalogLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  const executeAnalysis = async () => {
    if (!catalog) return;
    if (!isCustomMode && !selectedProgramId) return;
    setAnalysisError(null);
    try {
      const resp = await runAnalysis({
        program_id: isCustomMode ? null : selectedProgramId,
        custom_program: isCustomMode
          ? { ...customProgram, country_code: selectedCountry }
          : null,
        origin_code: originCode,
        stay_mode: stayMode,
        scholarship_offset_local: scholarshipOffsetLocal,
        loan_amount_inr: wantsLoan ? loanAmountInr : 0,
        tenure_years: tenureYears,
        lender_type_filter: lenderTypeFilter === "ALL" ? null : lenderTypeFilter,
        selected_lender_id: selectedLenderId,
        fx_scenario: fxScenario,
        emergency_reserve_inr: emergencyReserveInr,
      });
      setAnalysis(resp);
      if (!loanManuallyEdited && wantsLoan) {
        const roundedGap = Math.max(0, Math.round(resp.funding_gap_inr / 50_000) * 50_000);
        if (Math.abs(roundedGap - loanAmountInr) > 50_000) {
          setLoanAmountInr(roundedGap);
        }
      }
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : "Failed to run analysis.");
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      executeAnalysis();
    }, 140);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    catalog,
    selectedCountry,
    selectedProgramId,
    isCustomMode,
    customProgram,
    originCode,
    stayMode,
    scholarshipOffsetLocal,
    wantsLoan,
    loanAmountInr,
    tenureYears,
    lenderTypeFilter,
    selectedLenderId,
    fxScenario,
    emergencyReserveInr,
  ]);

  const activeCountry = useMemo(
    () => catalog?.countries.find((c) => c.code === selectedCountry) || null,
    [catalog, selectedCountry]
  );

  const activeOrigin = useMemo(
    () =>
      catalog?.origins.find((o) => o.code === originCode) ||
      catalog?.origins[0] || {
        code: "IND",
        name: "India",
        currency_code: "INR",
        currency_symbol: "₹",
        usd_to_home: 84.5,
        notes: "",
        source_name: "RBI",
        source_url: "https://www.rbi.org.in/",
        last_updated: "2026-01-15",
        confidence_level: "Government" as const,
      },
    [catalog, originCode]
  );

  const countryPrograms = useMemo(
    () => catalog?.programs.filter((p) => p.country_code === selectedCountry) || [],
    [catalog, selectedCountry]
  );

  const filteredPrograms = useMemo(() => {
    return countryPrograms.filter((p) => {
      const degOk = selectedDegree === "ALL" || p.degree_level === selectedDegree;
      const fldOk = selectedField === "ALL" || p.field_category === selectedField;
      return degOk && fldOk;
    });
  }, [countryPrograms, selectedDegree, selectedField]);

  const searchedPrograms = useMemo(() => {
    const q = programQuery.trim().toLowerCase();
    const pool = filteredPrograms.length > 0 ? filteredPrograms : countryPrograms;
    if (!q) return pool;
    return pool.filter(
      (p) =>
        p.university_name.toLowerCase().includes(q) ||
        p.course_name.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q)
    );
  }, [filteredPrograms, countryPrograms, programQuery]);

  const activeProgram = useMemo(
    () => catalog?.programs.find((p) => p.id === selectedProgramId) || null,
    [catalog, selectedProgramId]
  );

  const scrollToPlanner = () => {
    setSection("decision");
    setTimeout(() => {
      plannerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const pickBestProgramForFilters = (
    countryCode: string,
    deg: DegreeLevel | "ALL",
    field: FieldCategory | "ALL"
  ) => {
    if (!catalog) return;
    const exact = catalog.programs.find(
      (p) =>
        p.country_code === countryCode &&
        (deg === "ALL" || p.degree_level === deg) &&
        (field === "ALL" || p.field_category === field)
    );
    const fallback = catalog.programs.find((p) => p.country_code === countryCode);
    const chosen = exact || fallback;
    if (chosen) {
      setSelectedProgramId(chosen.id);
      setIsCustomMode(false);
      setScholarshipOffsetLocal(0);
      setLoanManuallyEdited(false);
    }
  };

  const handleLoadProgram = (p: ProgramRecord | string) => {
    const target =
      typeof p === "string" ? catalog?.programs.find((x) => x.id === p) : p;
    if (!target) return;
    setSelectedCountry(target.country_code);
    setSelectedDegree(target.degree_level);
    setSelectedField(target.field_category);
    setSelectedProgramId(target.id);
    setIsCustomMode(false);
    setScholarshipOffsetLocal(0);
    setLoanManuallyEdited(false);
    scrollToPlanner();
  };

  const handleSelectDiscipline = (field: FieldCategory) => {
    setSelectedField(field);
    setSelectedDegree("ALL");
    const match =
      catalog?.programs.find((p) => p.field_category === field) || null;
    if (match) {
      setSelectedCountry(match.country_code);
      setSelectedProgramId(match.id);
    }
    scrollToPlanner();
  };

  const handleToggleLoan = (enable: boolean) => {
    setWantsLoan(enable);
    if (enable && analysis && !loanManuallyEdited) {
      const gap = Math.max(0, Math.round(analysis.funding_gap_inr / 50_000) * 50_000);
      setLoanAmountInr(gap);
    }
  };

  const handleAskVedWithPrompt = (prompt: string) => {
    setPendingVedPrompt(prompt);
    setVedOpen(true);
  };

  const sym = activeCountry?.currency_symbol || "$";

  return (
    <div className="min-h-screen">
      <Header
        activeSection={section}
        onChangeSection={setSection}
        onJumpToPlanner={scrollToPlanner}
        onOpenVed={() => setVedOpen((v) => !v)}
        onOpenSources={() => setSourcesOpen(true)}
        activeCountryName={activeCountry?.name}
        activeOriginCode={activeOrigin.currency_code}
        activeProgramLabel={
          analysis ? `${analysis.program.university_name}` : undefined
        }
        vedOpen={vedOpen}
      />

      <main className="mx-auto max-w-[1240px] px-5 py-6 sm:px-8 space-y-10">
        {catalogLoading ? (
          <LoadingPanel label="Loading TrueCost destinations & programs..." />
        ) : catalogError ? (
          <ErrorBanner message={catalogError} onRetry={loadCatalog} />
        ) : !catalog || catalog.programs.length === 0 ? (
          <EmptyState
            title="No programs loaded"
            description="Run database seed verification to populate countries and degree programs."
          />
        ) : section === "community" ? (
          <CommunityPanel countries={catalog.countries} />
        ) : (
          <>
            <HeroShowcase
              catalog={catalog}
              origin={activeOrigin}
              onSelectProgram={handleLoadProgram}
              onSelectDiscipline={handleSelectDiscipline}
              onStartPlanner={scrollToPlanner}
            />

            <div
              ref={plannerRef}
              className="scroll-mt-24 border-t border-[#705236]/18 pt-12 space-y-6"
            >
              <div className="text-center">
                <span className="inline-flex rounded-full border border-[#8C5E35]/28 bg-[#EFE7D8] px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#5E4B3B]">
                  Interactive 9-Step Planner
                </span>
                <h2 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-[#231811] sm:text-4xl">
                  Calculate Your <span className="brand-text">True Cost</span>
                </h2>
                <p className="mx-auto mt-2 max-w-xl text-xs text-[#5E4B3B] sm:text-sm">
                  Start with destination, degree, stay mode, and scholarships. Only compare loans in Step 7 if you need financing.
                </p>
              </div>

              {/* STEP 1 */}
              <section className="ledger-surface p-5 sm:p-6">
                <StepHeader
                  step={1}
                  title="Destination Country"
                  subtitle="Choose where you plan to study. Visa rules, fees, and scholarships adjust automatically."
                />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
                  <div className="md:col-span-5">
                    <select
                      value={selectedCountry}
                      onChange={(e) => {
                        const code = e.target.value;
                        setSelectedCountry(code);
                        setSelectedLenderId(null);
                        setCustomProgram((prev) => ({ ...prev, country_code: code }));
                        pickBestProgramForFilters(code, selectedDegree, selectedField);
                      }}
                      className="w-full rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3.5 py-2.5 text-sm font-medium text-[#231811] outline-none focus:border-[#1E4D3B]"
                    >
                      {catalog.countries.map((c) => (
                        <option key={c.code} value={c.code}>
                          [{countryFlagLabel(c.code)}] {c.name} ({c.currency_code})
                        </option>
                      ))}
                    </select>
                  </div>
                  {activeCountry && (
                    <p className="text-xs leading-relaxed text-[#5E4B3B] md:col-span-7">
                      <strong className="text-[#231811]">{activeCountry.visa_program_name}:</strong>{" "}
                      {activeCountry.work_permit_notes}
                    </p>
                  )}
                </div>
              </section>

              {/* STEP 2 */}
              <section className="ledger-surface p-5 sm:p-6 space-y-5">
                <StepHeader
                  step={2}
                  title="Degree, Discipline & University"
                  subtitle="Filter by level and field, search programs, or enter your school manually."
                />

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
                      Degree Level
                    </label>
                    <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl border border-[#705236]/18 bg-[#EFE7D8]/75 p-1 sm:grid-cols-4">
                      {DEGREE_LEVELS.map((deg) => {
                        const active = selectedDegree === deg;
                        return (
                          <button
                            key={deg}
                            type="button"
                            onClick={() => {
                              const next = active ? "ALL" : deg;
                              setSelectedDegree(next);
                              pickBestProgramForFilters(selectedCountry, next, selectedField);
                            }}
                            className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold tc-transition whitespace-nowrap ${
                              active
                                ? "bg-[#1E4D3B] text-[#FDF8EE] shadow-sm"
                                : "text-[#5E4B3B] hover:bg-[#FFFCF5] hover:text-[#231811]"
                            }`}
                          >
                            {deg === "Diploma / Other" ? "Diploma" : deg}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-3">
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
                      Discipline
                    </label>
                    <select
                      value={selectedField}
                      onChange={(e) => {
                        const next = e.target.value as FieldCategory | "ALL";
                        setSelectedField(next);
                        pickBestProgramForFilters(selectedCountry, selectedDegree, next);
                      }}
                      className="mt-1.5 w-full rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-xs font-medium text-[#231811] outline-none focus:border-[#1E4D3B]"
                    >
                      <option value="ALL">All Disciplines</option>
                      {FIELD_CATEGORIES.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="relative lg:col-span-4" ref={comboRef}>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
                      University &amp; Course
                    </label>
                    <button
                      type="button"
                      onClick={() => setComboOpen((v) => !v)}
                      className="mt-1.5 flex w-full items-center justify-between gap-2 rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-left text-xs font-medium text-[#231811] tc-transition hover:border-[#1E4D3B]/50"
                    >
                      <span className="truncate">
                        {isCustomMode
                          ? `Custom: ${customProgram.university_name}`
                          : activeProgram
                          ? `${activeProgram.university_name} — ${activeProgram.course_name}`
                          : "Select university & course..."}
                      </span>
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#8C5E35]" />
                    </button>

                    {comboOpen && (
                      <div className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-2xl border border-[#705236]/25 bg-[#FFFCF5] shadow-2xl">
                        <div className="flex items-center gap-2 border-b border-[#705236]/15 px-3 py-2">
                          <Search className="h-3.5 w-3.5 text-[#8C5E35]" />
                          <input
                            autoFocus
                            value={programQuery}
                            onChange={(e) => setProgramQuery(e.target.value)}
                            placeholder="Search university or course..."
                            className="w-full bg-transparent text-xs text-[#231811] placeholder:text-[#7D6B5A] outline-none"
                          />
                          {programQuery && (
                            <button
                              type="button"
                              onClick={() => setProgramQuery("")}
                              className="text-[#7D6B5A] hover:text-[#231811]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center justify-between border-b border-[#705236]/10 bg-[#F5EFE4]/60 px-3 py-1 text-[10px] font-medium text-[#7D6B5A]">
                          <span>
                            {searchedPrograms.length} program{searchedPrograms.length === 1 ? "" : "s"} in {activeCountry?.name || selectedCountry}
                          </span>
                          <span>{catalog.programs.length} global</span>
                        </div>
                        <div className="max-h-60 overflow-y-auto py-1">
                          {searchedPrograms.length === 0 && (
                            <p className="px-3 py-4 text-center text-xs text-[#7D6B5A]">
                              No matching universities found. Try clearing filters or enter manually below.
                            </p>
                          )}
                          {searchedPrograms.map((p) => {
                            const isSelected = !isCustomMode && p.id === selectedProgramId;
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  setIsCustomMode(false);
                                  setSelectedProgramId(p.id);
                                  setScholarshipOffsetLocal(0);
                                  setLoanManuallyEdited(false);
                                  setComboOpen(false);
                                  setProgramQuery("");
                                }}
                                className={`flex w-full items-start justify-between gap-2 px-3 py-2 text-left text-xs tc-transition ${
                                  isSelected ? "bg-[#E7F2EC]" : "hover:bg-[#F5EFE4]"
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1">
                                    {isSelected && <Check className="h-3 w-3 shrink-0 text-[#1E4D3B]" />}
                                    <span className="truncate font-semibold text-[#231811]">
                                      {p.university_name}
                                    </span>
                                  </div>
                                  <p className="truncate text-[11px] text-[#5E4B3B]">
                                    {p.course_name} · {p.city}
                                  </p>
                                </div>
                                <span className="shrink-0 text-[10px] tabular-nums text-[#8C5E35]">
                                  {formatLocalCompact(p.tuition_total_local, sym)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        <div className="border-t border-[#705236]/15 bg-[#EFE7D8]/60 p-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setIsCustomMode(true);
                              setComboOpen(false);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-[#1E4D3B] hover:bg-white"
                          >
                            <PenLine className="h-3.5 w-3.5" />
                            <span>Custom / Enter Manually</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {isCustomMode && (
                  <div className="rounded-xl border border-[#1E4D3B]/25 bg-[#E7F2EC]/55 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#1E4D3B]">
                        Manual Program Entry ({activeCountry?.name})
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsCustomMode(false)}
                        className="text-[11px] font-medium text-[#5E4B3B] hover:underline"
                      >
                        Back to catalog
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <input
                        value={customProgram.university_name}
                        onChange={(e) =>
                          setCustomProgram({ ...customProgram, university_name: e.target.value })
                        }
                        placeholder="University name"
                        className="rounded-lg border border-[#705236]/22 bg-[#FFFCF5] px-2.5 py-1.5 text-xs text-[#231811] outline-none"
                      />
                      <input
                        value={customProgram.course_name}
                        onChange={(e) =>
                          setCustomProgram({ ...customProgram, course_name: e.target.value })
                        }
                        placeholder="Course name"
                        className="rounded-lg border border-[#705236]/22 bg-[#FFFCF5] px-2.5 py-1.5 text-xs text-[#231811] outline-none"
                      />
                      <input
                        type="number"
                        min={0}
                        value={customProgram.tuition_total_local}
                        onChange={(e) =>
                          setCustomProgram({
                            ...customProgram,
                            tuition_total_local: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        placeholder={`Total Tuition (${sym})`}
                        className="rounded-lg border border-[#705236]/22 bg-[#FFFCF5] px-2.5 py-1.5 text-xs text-[#231811] tabular-nums outline-none"
                      />
                      <input
                        type="number"
                        min={6}
                        max={60}
                        value={customProgram.duration_months}
                        onChange={(e) =>
                          setCustomProgram({
                            ...customProgram,
                            duration_months: Math.max(6, Number(e.target.value) || 12),
                          })
                        }
                        placeholder="Duration (months)"
                        className="rounded-lg border border-[#705236]/22 bg-[#FFFCF5] px-2.5 py-1.5 text-xs text-[#231811] tabular-nums outline-none"
                      />
                    </div>
                  </div>
                )}

                {analysis && (
                  <CampusHeroCard
                    analysis={analysis}
                    onOpenSources={() => setSourcesOpen(true)}
                  />
                )}
              </section>

              {analysisError && <ErrorBanner message={analysisError} onRetry={executeAnalysis} />}
              {!analysis && !analysisError && <LoadingPanel label="Calculating year-by-year costs..." />}

              {analysis && (
                <>
                  <StayModeSection
                    analysis={analysis}
                    stayMode={stayMode}
                    onChangeStayMode={setStayMode}
                  />

                  <OriginCurrencySection
                    origins={catalog.origins}
                    originCode={originCode}
                    fxScenario={fxScenario}
                    analysis={analysis}
                    onChangeOrigin={setOriginCode}
                    onChangeFxScenario={setFxScenario}
                  />

                  <YearByYearCostSection analysis={analysis} />

                  <ScholarshipsSection
                    analysis={analysis}
                    scholarshipOffsetLocal={scholarshipOffsetLocal}
                    onChangeScholarshipOffset={setScholarshipOffsetLocal}
                  />

                  {/* STEP 7 — Optional Loan Decision & Process */}
                  <section className="ledger-surface p-5 sm:p-6 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <StepHeader
                        step={7}
                        title="Do you want to take an education loan?"
                        subtitle="Optional. Keep costs self-funded, or toggle Yes to compare lenders, EMI, stress test, and loan stages."
                      />

                      <div className="inline-flex rounded-full border border-[#705236]/20 bg-[#EFE7D8]/75 p-1">
                        <button
                          type="button"
                          onClick={() => handleToggleLoan(false)}
                          className={`rounded-full px-4 py-1.5 text-xs font-semibold tc-transition ${
                            !wantsLoan
                              ? "bg-[#FFFCF5] text-[#231811] shadow-sm"
                              : "text-[#5E4B3B] hover:text-[#231811]"
                          }`}
                        >
                          No — Self-Funded
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleLoan(true)}
                          className={`rounded-full px-4 py-1.5 text-xs font-semibold tc-transition ${
                            wantsLoan
                              ? "bg-[#1E4D3B] text-[#FDF8EE] shadow-sm"
                              : "text-[#5E4B3B] hover:text-[#231811]"
                          }`}
                        >
                          Yes — Compare Loans
                        </button>
                      </div>
                    </div>

                    {!wantsLoan ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#705236]/18 bg-[#F5EFE4]/75 p-4 text-xs text-[#5E4B3B]">
                        <span>
                          No loan modeled. Net funding gap after scholarships:{" "}
                          <strong className="text-[#231811] tabular-nums">
                            {formatInrCompact(analysis.funding_gap_inr)}
                          </strong>{" "}
                          ({formatLocalCompact(analysis.funding_gap_local, analysis.country.currency_symbol)}).
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleLoan(true)}
                          className="brand-btn rounded-full px-4 py-1.5 text-xs font-semibold"
                        >
                          Compare loans →
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-5 tc-panel-enter">
                        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#705236]/18 bg-[#F5EFE4]/70 p-4 sm:grid-cols-3">
                          <div>
                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
                              Loan Principal (INR)
                            </label>
                            <div className="mt-1 flex items-center rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-1.5">
                              <span className="text-xs text-[#8C5E35]">₹</span>
                              <input
                                type="number"
                                min={0}
                                max={30000000}
                                step={50000}
                                value={loanAmountInr}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  if (!Number.isNaN(v) && v >= 0) {
                                    setLoanManuallyEdited(true);
                                    setLoanAmountInr(v);
                                  }
                                }}
                                className="w-full bg-transparent pl-1 text-xs font-bold text-[#231811] tabular-nums outline-none"
                              />
                            </div>
                            <p className="mt-0.5 text-[10px] text-[#7D6B5A] tabular-nums">
                              {formatInrCompact(loanAmountInr)} (gap pre-fill: {formatInrCompact(analysis.funding_gap_inr)})
                            </p>
                          </div>

                          <div>
                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
                              Repayment Tenure
                            </label>
                            <select
                              value={tenureYears}
                              onChange={(e) => setTenureYears(Number(e.target.value))}
                              className="mt-1 w-full rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-xs font-medium text-[#231811] outline-none"
                            >
                              {[5, 7, 8, 10, 12, 15].map((y) => (
                                <option key={y} value={y}>
                                  {y} years ({y * 12} EMIs)
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
                              Lender Type
                            </label>
                            <select
                              value={lenderTypeFilter}
                              onChange={(e) => {
                                setLenderTypeFilter(e.target.value as LenderType | "ALL");
                                setSelectedLenderId(null);
                              }}
                              className="mt-1 w-full rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2 text-xs font-medium text-[#231811] outline-none"
                            >
                              {LENDER_TYPES.map((t) => (
                                <option key={t} value={t}>
                                  {t === "ALL" ? "All Categories" : t}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <PrimarySummaryStrip analysis={analysis} />

                        <LoanComparisonPanel
                          analysis={analysis}
                          onSelectLender={(id) => setSelectedLenderId(id)}
                        />

                        <div className="ledger-card p-5">
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8C5E35]">
                            Step-by-Step Education Loan Process
                          </h3>
                          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-5">
                            {analysis.loan_process_steps.map((st) => (
                              <div
                                key={st.step}
                                className="rounded-xl border border-[#705236]/16 bg-[#F5EFE4]/75 p-3.5"
                              >
                                <div className="flex items-center justify-between text-[10px]">
                                  <span className="font-bold text-[#1E4D3B]">
                                    Stage {st.step}
                                  </span>
                                  <span className="text-[#7D6B5A]">{st.duration_note}</span>
                                </div>
                                <p className="mt-1.5 text-xs font-semibold text-[#231811]">
                                  {st.title}
                                </p>
                                <p className="mt-1 text-[11px] leading-relaxed text-[#5E4B3B]">
                                  {st.summary}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>

                        <RoiStressPanel
                          analysis={analysis}
                          emergencyReserveInr={emergencyReserveInr}
                          onChangeEmergencyReserve={setEmergencyReserveInr}
                        />
                        <RiskTrustPanel analysis={analysis} />
                      </div>
                    )}
                  </section>

                  <SimilarProgramsSection
                    analysis={analysis}
                    onLoadProgram={handleLoadProgram}
                  />

                  <VedHandoffSection
                    analysis={analysis}
                    wantsLoan={wantsLoan}
                    onAskVed={handleAskVedWithPrompt}
                  />
                </>
              )}
            </div>
          </>
        )}
      </main>

      <footer className="mt-16 border-t border-[#705236]/18 bg-[#EFE7D8]/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-5 py-5 text-[11px] text-[#5E4B3B] sm:px-8">
          <div className="flex items-center gap-2.5">
            <img src="/truecost-mark.png" alt="TrueCost" className="h-6 w-6 object-contain" />
            <span>
              TrueCost · Study Abroad Co-Pilot · Zero Paid-Placement Policy · Educational guidance only
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSourcesOpen(true)}
            className="rounded-full border border-[#705236]/25 bg-[#FFFCF5] px-3.5 py-1 text-[11px] font-medium text-[#231811] tc-transition hover:border-[#1E4D3B] hover:text-[#1E4D3B]"
          >
            Sources &amp; methodology
          </button>
        </div>
      </footer>

      <SourcesModal
        open={sourcesOpen}
        onClose={() => setSourcesOpen(false)}
        citations={analysis?.citations || []}
        countryCode={analysis?.country.code}
      />

      <VedDrawer
        open={vedOpen}
        onClose={() => setVedOpen(false)}
        activeProgramId={isCustomMode ? null : selectedProgramId}
        activeProgramLabel={
          analysis ? `${analysis.program.university_name} (${analysis.program.course_name})` : undefined
        }
        activeDegreeLevel={analysis?.program.degree_level}
        loanAmountInr={wantsLoan ? loanAmountInr : 0}
        tenureYears={tenureYears}
        fxScenario={fxScenario}
        pendingPrompt={pendingVedPrompt}
        onConsumePendingPrompt={() => setPendingVedPrompt(null)}
      />
    </div>
  );
}
