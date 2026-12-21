"use client";

import { AlertCircle } from "lucide-react";
import {
  countryFlagLabel,
  formatInrCompact,
  formatLocal,
  formatMonthsAsYears,
  getRiskStyles,
} from "@/lib/format";
import type {
  AnalyzeResponse,
  CountryRecord,
  FxScenario,
  LenderType,
  ProgramRecord,
} from "@/lib/types";

interface InputSummaryStripProps {
  countries: CountryRecord[];
  programs: ProgramRecord[];
  selectedCountry: string;
  selectedProgramId: string;
  loanAmountInr: number;
  tenureYears: number;
  lenderTypeFilter: LenderType | "ALL";
  fxScenario: FxScenario;
  analysis: AnalyzeResponse | null;
  loading: boolean;
  onChangeCountry: (code: string) => void;
  onChangeProgram: (id: string) => void;
  onChangeLoanAmount: (inr: number) => void;
  onChangeTenure: (years: number) => void;
  onChangeLenderType: (t: LenderType | "ALL") => void;
  onChangeFxScenario: (s: FxScenario) => void;
}

const LENDER_TYPES: (LenderType | "ALL")[] = [
  "ALL",
  "Public Bank",
  "Private Bank",
  "NBFC",
  "International Lender",
];

export function InputSummaryStrip({
  countries,
  programs,
  selectedCountry,
  selectedProgramId,
  loanAmountInr,
  tenureYears,
  lenderTypeFilter,
  fxScenario,
  analysis,
  loading,
  onChangeCountry,
  onChangeProgram,
  onChangeLoanAmount,
  onChangeTenure,
  onChangeLenderType,
  onChangeFxScenario,
}: InputSummaryStripProps) {
  const filteredPrograms = programs.filter((p) => p.country_code === selectedCountry);
  const riskStyle = analysis ? getRiskStyles(analysis.kpis.risk_level) : null;

  return (
    <section className="ledger-surface rounded-lg p-4 sm:p-5">
      {/* Input Controls Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Country
          </label>
          <select
            value={selectedCountry}
            onChange={(e) => onChangeCountry(e.target.value)}
            className="mt-1 w-full rounded border border-slate-900/15 bg-white px-2.5 py-2 text-xs font-medium text-slate-900 outline-none focus:border-[#1B4332]"
          >
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                [{countryFlagLabel(c.code)}] {c.name} ({c.currency_code})
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Target University &amp; STEM Course
          </label>
          <select
            value={selectedProgramId}
            onChange={(e) => onChangeProgram(e.target.value)}
            className="mt-1 w-full rounded border border-slate-900/15 bg-white px-2.5 py-2 text-xs font-medium text-slate-900 outline-none focus:border-[#1B4332]"
          >
            {filteredPrograms.map((p) => (
              <option key={p.id} value={p.id}>
                {p.university_name} — {p.course_name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Loan Principal (INR)
          </label>
          <div className="mt-1 flex items-center rounded border border-slate-900/15 bg-white px-2.5 py-1.5 focus-within:border-[#1B4332]">
            <span className="text-xs text-slate-400">₹</span>
            <input
              type="number"
              min={0}
              max={25000000}
              step={100000}
              value={loanAmountInr}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isNaN(v) && v >= 0) onChangeLoanAmount(v);
              }}
              className="w-full bg-transparent pl-1 text-xs font-medium text-slate-900 tabular-nums outline-none"
            />
          </div>
          <p className="mt-0.5 text-[10px] text-slate-400 tabular-nums">
            {formatInrCompact(loanAmountInr)}
          </p>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Tenure (Years)
          </label>
          <select
            value={tenureYears}
            onChange={(e) => onChangeTenure(Number(e.target.value))}
            className="mt-1 w-full rounded border border-slate-900/15 bg-white px-2.5 py-2 text-xs font-medium text-slate-900 tabular-nums outline-none focus:border-[#1B4332]"
          >
            {[5, 7, 8, 10, 12, 15].map((y) => (
              <option key={y} value={y}>
                {y} years ({y * 12} EMIs)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Lender Category
          </label>
          <select
            value={lenderTypeFilter}
            onChange={(e) => onChangeLenderType(e.target.value as LenderType | "ALL")}
            className="mt-1 w-full rounded border border-slate-900/15 bg-white px-2.5 py-2 text-xs font-medium text-slate-900 outline-none focus:border-[#1B4332]"
          >
            {LENDER_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === "ALL" ? "All Categories" : t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Instant KPI Strip */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-900/10 pt-4 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded border border-slate-900/10 bg-white/85 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Total Real Cost
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
            {loading || !analysis ? "—" : formatInrCompact(analysis.kpis.total_real_cost_inr)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
            {analysis
              ? `${formatLocal(analysis.kpis.total_real_cost_local, analysis.kpis.currency_symbol)} · ${
                  fxScenario === "base" ? "Base FX" : fxScenario === "inr_plus_5" ? "+5% INR" : "+10% INR"
                }`
              : "Loading..."}
          </p>
        </div>

        <div className="rounded border border-slate-900/10 bg-white/85 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Monthly EMI
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
            {loading || !analysis ? "—" : formatInrCompact(analysis.kpis.monthly_emi_inr)}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-slate-500">
            {analysis ? analysis.selected_loan.product.lender_name : "Loading..."}
          </p>
        </div>

        <div className="rounded border border-slate-900/10 bg-white/85 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Expected Salary (Likely)
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
            {loading || !analysis
              ? "—"
              : `${formatInrCompact(analysis.kpis.expected_salary_annual_inr)}/yr`}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
            {analysis
              ? `${formatLocal(analysis.kpis.expected_salary_annual_local, analysis.kpis.currency_symbol)} gross/yr`
              : "Loading..."}
          </p>
        </div>

        <div className="rounded border border-slate-900/10 bg-white/85 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Payback Time (Accel.)
          </p>
          <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
            {loading || !analysis
              ? "—"
              : formatMonthsAsYears(analysis.kpis.payback_months_likely)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
            {analysis ? `Scheduled: ${analysis.selected_loan.effective_tenure_years} yrs` : "Loading..."}
          </p>
        </div>

        <div
          className={`col-span-2 rounded border px-3 py-2.5 sm:col-span-1 ${
            riskStyle
              ? `${riskStyle.bg} ${riskStyle.border}`
              : "border-slate-900/10 bg-white/85"
          }`}
        >
          <p
            className={`text-[10px] font-semibold uppercase tracking-wider ${
              riskStyle ? riskStyle.fg : "text-slate-500"
            }`}
          >
            Risk Score
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`text-lg font-semibold tabular-nums ${
                riskStyle ? riskStyle.fg : "text-slate-900"
              }`}
            >
              {loading || !analysis ? "—" : `${analysis.kpis.risk_level}`}
            </span>
            {analysis && (
              <span className={`text-xs font-medium tabular-nums ${riskStyle?.fg}`}>
                {analysis.kpis.risk_score}/100
              </span>
            )}
          </div>
          <p className={`mt-0.5 text-[11px] ${riskStyle ? riskStyle.fg : "text-slate-500"}`}>
            {analysis ? riskStyle?.label : "Loading..."}
          </p>
        </div>
      </div>

      {/* Subtle global FX toggle + Seeded data accountability strip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="inline-flex items-center gap-1.5 text-slate-500">
          <AlertCircle className="h-3.5 w-3.5 text-slate-400" />
          <span>
            Reference dataset labeled <strong className="font-medium text-slate-700">Seeded Reference — Verify Before Production</strong>. Every row carries official source links &amp; dates.
          </span>
        </div>

        <div className="inline-flex items-center gap-1 rounded border border-slate-900/10 bg-white p-0.5">
          <span className="px-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            FX
          </span>
          {(
            [
              ["base", "Base"],
              ["inr_plus_5", "+5% INR"],
              ["inr_plus_10", "+10% INR"],
            ] as [FxScenario, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onChangeFxScenario(key)}
              className={`rounded px-2 py-0.5 text-[11px] font-medium tc-transition ${
                fxScenario === key
                  ? "bg-[#0F4C5C] text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
