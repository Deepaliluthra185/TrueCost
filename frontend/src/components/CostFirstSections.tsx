"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Building2,
  Check,
  ExternalLink,
  Home,
  MessageSquareText,
  Users,
} from "lucide-react";
import {
  formatHomeCurrency,
  formatHomeFull,
  formatLocal,
  formatLocalCompact,
} from "@/lib/format";
import type {
  AnalyzeResponse,
  FxScenario,
  OriginRecord,
  ScholarshipRecord,
  SimilarProgramCard,
  StayMode,
} from "@/lib/types";
import { ProvenanceBadge } from "./ProvenanceBadge";

export function StepHeader({
  step,
  title,
  subtitle,
}: {
  step: number;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="mb-4">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1B4332] text-[11px] font-semibold text-white tabular-nums">
          {step}
        </span>
        <h2 className="font-serif text-xl font-medium tracking-tight text-slate-900">
          {title}
        </h2>
      </div>
      <p className="mt-1 pl-8 text-xs text-slate-500">{subtitle}</p>
    </div>
  );
}

/* STEP 3 — Accommodation / Stay Mode Selector */
export function StayModeSection({
  analysis,
  stayMode,
  onChangeStayMode,
}: {
  analysis: AnalyzeResponse;
  stayMode: StayMode;
  onChangeStayMode: (m: StayMode) => void;
}) {
  const sym = analysis.country.currency_symbol;
  const homeCode = analysis.origin.currency_code;
  const homeSym = analysis.origin.currency_symbol;
  const rate = analysis.home_per_local_active;

  const iconFor = (k: StayMode) => {
    if (k === "dorm") return Building2;
    if (k === "shared") return Users;
    return Home;
  };

  return (
    <section className="ledger-surface p-5 sm:p-6">
      <StepHeader
        step={3}
        title="Accommodation & Stay Mode"
        subtitle={`Adjust rent, deposit, and utility/commute assumptions in ${analysis.program.city}.`}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {analysis.stay_mode_options.map((opt) => {
          const active = opt.key === stayMode;
          const Icon = iconFor(opt.key);
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => onChangeStayMode(opt.key)}
              className={`flex flex-col justify-between rounded-2xl border p-4 text-left tc-transition ${
                active
                  ? "border-[#1B4332] bg-[#ECF5F1]/75 shadow-sm"
                  : "border-slate-900/10 bg-white/80 hover:border-slate-900/25"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-[#1B4332]" : "text-slate-400"
                    }`}
                  />
                  {active && (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1B4332] text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <p className="mt-2.5 text-xs font-semibold text-slate-900">
                  {opt.label}
                </p>
                <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                  {formatLocal(opt.monthly_total_local, sym)}
                  <span className="text-[11px] font-normal text-slate-500"> /mo</span>
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  ≈ {formatHomeCurrency(opt.monthly_total_local * rate, homeCode, homeSym)}/mo
                </p>
              </div>

              <div className="mt-3 space-y-1 border-t border-slate-900/8 pt-2.5 text-[10px] text-slate-600">
                <div className="flex justify-between tabular-nums">
                  <span>Deposit (Yr 1)</span>
                  <span className="font-medium text-slate-800">
                    {formatLocal(opt.deposit_local, sym)}
                  </span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span>Utilities &amp; transit</span>
                  <span className="font-medium text-slate-800">
                    {formatLocal(opt.monthly_utilities_commute_local, sym)}/mo
                  </span>
                </div>
                <p className="pt-1 leading-snug text-slate-500">{opt.assumptions_note}</p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* STEP 4 — Origin & Currency Selector + FX Depreciation Toggles */
export function OriginCurrencySection({
  origins,
  originCode,
  fxScenario,
  analysis,
  onChangeOrigin,
  onChangeFxScenario,
}: {
  origins: OriginRecord[];
  originCode: string;
  fxScenario: FxScenario;
  analysis: AnalyzeResponse;
  onChangeOrigin: (code: string) => void;
  onChangeFxScenario: (s: FxScenario) => void;
}) {
  const { country, origin } = analysis;

  return (
    <section className="ledger-surface p-5 sm:p-6">
      <StepHeader
        step={4}
        title="Origin & Home Currency"
        subtitle="Where are you coming from? All totals convert into your home currency alongside local currency."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
        <div className="md:col-span-5">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Home Country &amp; Currency
          </label>
          <select
            value={originCode}
            onChange={(e) => onChangeOrigin(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-900/12 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 outline-none focus:border-[#1B4332]"
          >
            {origins.map((o) => (
              <option key={o.code} value={o.code}>
                {o.name} ({o.currency_code} · {o.currency_symbol})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            FX Depreciation Scenario
          </label>
          <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl border border-slate-900/12 bg-slate-100/75 p-1">
            {(
              [
                ["base", "Base FX"],
                ["inr_plus_5", "+5% FX"],
                ["inr_plus_10", "+10% FX"],
              ] as [FxScenario, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onChangeFxScenario(key)}
                className={`rounded-lg py-1.5 text-[11px] font-medium tc-transition ${
                  fxScenario === key
                    ? "bg-[#0F4C5C] text-white"
                    : "text-slate-600 hover:bg-white/80 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-900/10 bg-[#F5F6F3] px-3.5 py-2.5 md:col-span-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Active Cross-Rate
          </p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
            1 {country.currency_code} = {origin.currency_symbol}
            {analysis.home_per_local_active.toFixed(
              analysis.home_per_local_active > 100 ? 0 : 2
            )}{" "}
            {origin.currency_code}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
        <ProvenanceBadge
          sourceName={origin.source_name}
          sourceUrl={origin.source_url}
          lastUpdated={origin.last_updated}
          confidenceLevel={origin.confidence_level}
          methodologyNote={origin.notes}
          compact
        />
        <span>{origin.notes}</span>
      </div>
    </section>
  );
}

/* STEP 5 — Year-by-Year Cost Breakdown + Grand Total */
export function YearByYearCostSection({ analysis }: { analysis: AnalyzeResponse }) {
  const { country, origin, yearly_breakdown, true_cost, program } = analysis;
  const sym = country.currency_symbol;
  const hCode = origin.currency_code;
  const hSym = origin.currency_symbol;

  return (
    <section className="ledger-surface p-5 sm:p-6">
      <StepHeader
        step={5}
        title="Year-by-Year Cost Breakdown & Grand Total"
        subtitle={`${program.duration_months}-month schedule broken into individual academic years (${country.currency_code} & ${hCode}).`}
      />

      <div className="overflow-x-auto rounded-xl border border-slate-900/10 bg-white/90">
        <table className="w-full min-w-[780px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-900/10 bg-[#F5F6F3] text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-3 pl-4 pr-2">Cost Category</th>
              {yearly_breakdown.map((y) => (
                <th key={y.year} className="py-3 px-2 text-right tabular-nums">
                  Year {y.year}
                  <span className="ml-1 font-normal text-slate-400">({y.months}m)</span>
                </th>
              ))}
              <th className="py-3 pl-2 pr-4 text-right">Total ({country.currency_code})</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-900/5 tabular-nums">
            {[
              {
                label: "Tuition Fees",
                getter: (y: (typeof yearly_breakdown)[number]) => y.tuition_local,
                source: {
                  name: program.source_name,
                  url: program.source_url,
                  date: program.last_updated,
                  conf: program.confidence_level,
                },
              },
              {
                label: "Mandatory Fees",
                getter: (y: (typeof yearly_breakdown)[number]) => y.mandatory_fees_local,
                source: {
                  name: program.source_name,
                  url: program.source_url,
                  date: program.last_updated,
                  conf: program.confidence_level,
                },
              },
              {
                label: "Health Insurance",
                getter: (y: (typeof yearly_breakdown)[number]) => y.health_insurance_local,
                source: {
                  name: program.living_source_name,
                  url: program.living_source_url,
                  date: program.living_last_updated,
                  conf: program.living_confidence_level,
                },
              },
              {
                label: "Stay, Utilities & Commute",
                getter: (y: (typeof yearly_breakdown)[number]) => y.stay_and_living_local,
                source: {
                  name: program.living_source_name,
                  url: program.living_source_url,
                  date: program.living_last_updated,
                  conf: program.living_confidence_level,
                },
              },
              {
                label: "Visa & Initial Flights",
                getter: (y: (typeof yearly_breakdown)[number]) => y.visa_flights_local,
                source: {
                  name: program.living_source_name,
                  url: program.living_source_url,
                  date: program.living_last_updated,
                  conf: program.living_confidence_level,
                },
              },
              {
                label: "Housing Deposit (Yr 1)",
                getter: (y: (typeof yearly_breakdown)[number]) => y.housing_deposit_local,
                source: {
                  name: program.living_source_name,
                  url: program.living_source_url,
                  date: program.living_last_updated,
                  conf: program.living_confidence_level,
                },
              },
              {
                label: "One-Time Setup",
                getter: (y: (typeof yearly_breakdown)[number]) => y.setup_local,
                source: {
                  name: program.living_source_name,
                  url: program.living_source_url,
                  date: program.living_last_updated,
                  conf: program.living_confidence_level,
                },
              },
            ].map((row) => {
              const rowTotal = yearly_breakdown.reduce((acc, y) => acc + row.getter(y), 0);
              return (
                <tr key={row.label} className="hover:bg-[#F5F6F3]/60">
                  <td className="py-2.5 pl-4 pr-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-slate-800">{row.label}</span>
                      <ProvenanceBadge
                        sourceName={row.source.name}
                        sourceUrl={row.source.url}
                        lastUpdated={row.source.date}
                        confidenceLevel={row.source.conf}
                        compact
                      />
                    </div>
                  </td>
                  {yearly_breakdown.map((y) => (
                    <td key={y.year} className="py-2.5 px-2 text-right text-slate-700">
                      {row.getter(y) > 0 ? formatLocal(row.getter(y), sym) : "—"}
                    </td>
                  ))}
                  <td className="py-2.5 pl-2 pr-4 text-right font-semibold text-slate-900">
                    {formatLocal(rowTotal, sym)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-900/15 bg-[#ECF5F1]/65 font-semibold text-slate-900 tabular-nums">
              <td className="py-3 pl-4 pr-2">Year Total ({hCode})</td>
              {yearly_breakdown.map((y) => (
                <td key={y.year} className="py-3 px-2 text-right">
                  <div className="text-slate-900">
                    {formatHomeCurrency(y.year_total_home, hCode, hSym)}
                  </div>
                  <div className="text-[10px] font-normal text-slate-500">
                    {formatLocal(y.year_total_local, sym)}
                  </div>
                </td>
              ))}
              <td className="py-3 pl-2 pr-4 text-right">
                <div className="text-sm font-bold text-[#1B4332]">
                  {formatHomeCurrency(analysis.total_cost_home_active, hCode, hSym)}
                </div>
                <div className="text-[10px] font-normal text-slate-600">
                  {formatLocal(true_cost.total_local, sym)}
                </div>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Grand Total Highlight Banner */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1B4332]/20 bg-[#ECF5F1]/60 px-5 py-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1B4332]">
            Grand Total Program Cost ({program.duration_months} Months)
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            Includes housing deposit ({formatLocal(yearly_breakdown[0]?.housing_deposit_local || 0, sym)}),
            typically refundable at lease end.
          </p>
        </div>
        <div className="text-right tabular-nums">
          <p className="text-2xl font-semibold text-[#1B4332]">
            {formatHomeFull(analysis.total_cost_home_active, hCode, hSym)}{" "}
            <span className="text-xs font-medium text-slate-600">{hCode}</span>
          </p>
          <p className="text-xs text-slate-600">
            {formatLocal(true_cost.total_local, sym)} {country.currency_code}
            {analysis.origin.currency_code !== "INR" && (
              <span> · ≈ {formatHomeCurrency(true_cost.total_inr_active, "INR", "₹")}</span>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}

/* STEP 6 — Scholarships, Eligibility & Direct Links */
export function ScholarshipsSection({
  analysis,
  scholarshipOffsetLocal,
  onChangeScholarshipOffset,
}: {
  analysis: AnalyzeResponse;
  scholarshipOffsetLocal: number;
  onChangeScholarshipOffset: (val: number) => void;
}) {
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const { relevant_scholarships, country, origin } = analysis;
  const categories = ["ALL", "Government", "Merit", "Need-Based", "University"];
  const visible =
    categoryFilter === "ALL"
      ? relevant_scholarships
      : relevant_scholarships.filter((s) => s.category === categoryFilter);

  return (
    <section className="ledger-surface p-5 sm:p-6">
      <StepHeader
        step={6}
        title="Scholarships, Eligibility & Official Application Links"
        subtitle={`Verified public awards for ${country.name}. Enter an expected grant below to calculate your net funding gap.`}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-900/10 bg-slate-100/75 p-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium tc-transition ${
                categoryFilter === cat
                  ? "bg-[#1B4332] text-white"
                  : "text-slate-600 hover:bg-white/80 hover:text-slate-900"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-900/12 bg-white px-3 py-1.5 text-xs">
          <span className="text-slate-500">Expected grant ({country.currency_symbol}):</span>
          <input
            type="number"
            min={0}
            max={Math.round(analysis.true_cost.total_local)}
            step={1000}
            value={scholarshipOffsetLocal}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (!Number.isNaN(v) && v >= 0) onChangeScholarshipOffset(v);
            }}
            className="w-24 bg-transparent text-right font-semibold text-slate-900 tabular-nums outline-none"
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {visible.length === 0 ? (
          <p className="col-span-full rounded-xl border border-slate-900/10 bg-white/70 p-4 text-xs text-slate-500">
            No seeded scholarships under &ldquo;{categoryFilter}&rdquo; for {country.name}. Switch to All to inspect other awards.
          </p>
        ) : (
          visible.map((s: ScholarshipRecord) => (
            <article
              key={s.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-900/10 bg-white/85 p-4"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-[#EDF3F5] px-2 py-0.5 text-[10px] font-semibold text-[#0F4C5C]">
                    {s.category}
                  </span>
                  <ProvenanceBadge
                    sourceName={s.source_name}
                    sourceUrl={s.source_url}
                    lastUpdated={s.last_updated}
                    confidenceLevel={s.confidence_level}
                    methodologyNote={s.methodology_note}
                    compact
                  />
                </div>
                <h3 className="mt-2 text-sm font-semibold text-slate-900">{s.name}</h3>
                <p className="text-[11px] text-slate-500">{s.provider}</p>
                <p className="mt-2 inline-block rounded-lg bg-[#ECF5F1] px-2.5 py-1 text-xs font-semibold text-[#1B4332]">
                  {s.award_display}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{s.eligibility}</p>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  <strong className="text-slate-700">Window:</strong> {s.deadline_note}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-900/8 pt-2.5">
                <span className="text-[10px] text-slate-400 tabular-nums">
                  Updated {s.last_updated}
                </span>
                <a
                  href={s.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1B4332] hover:underline"
                >
                  <span>Official application page</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </article>
          ))
        )}
      </div>

      {/* Funding Gap Readout */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-900/10 bg-[#F5F6F3] px-4 py-3 text-xs tabular-nums">
        <span className="text-slate-600">
          Net Funding Gap after expected scholarship grant:
        </span>
        <span className="font-semibold text-slate-900">
          {formatHomeCurrency(analysis.funding_gap_home, origin.currency_code, origin.currency_symbol)}{" "}
          <span className="font-normal text-slate-500">
            ({formatLocal(analysis.funding_gap_local, country.currency_symbol)})
          </span>
        </span>
      </div>
    </section>
  );
}

/* STEP 8 — Similar Recommendations in the Same Area */
export function SimilarProgramsSection({
  analysis,
  onLoadProgram,
}: {
  analysis: AnalyzeResponse;
  onLoadProgram: (programId: string) => void;
}) {
  const { similar_programs, country, origin } = analysis;
  if (!similar_programs || similar_programs.length === 0) return null;

  return (
    <section className="ledger-surface p-5 sm:p-6">
      <StepHeader
        step={8}
        title="Similar Courses & Universities Nearby"
        subtitle={`Comparable options in ${analysis.program.city} or across ${country.name} to benchmark cost & payback.`}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {similar_programs.map((item: SimilarProgramCard) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-900/10 bg-white/85 p-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                  {item.match_reason}
                </span>
                <span className="tabular-nums text-slate-500">{item.duration_months}m</span>
              </div>
              <h3 className="mt-2 text-sm font-semibold text-slate-900">
                {item.university_name}
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">{item.course_name}</p>
              <p className="mt-2.5 text-lg font-semibold text-slate-900 tabular-nums">
                {formatHomeCurrency(
                  item.estimated_total_home,
                  origin.currency_code,
                  origin.currency_symbol
                )}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {formatLocalCompact(item.estimated_total_local, country.currency_symbol)} total ·{" "}
                {item.degree_level}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onLoadProgram(item.id)}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#1B4332]/25 bg-[#ECF5F1]/60 px-3 py-2 text-xs font-medium text-[#1B4332] tc-transition hover:bg-[#1B4332] hover:text-white"
            >
              <span>Load into planner</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

/* STEP 9 — Counselor Handoff ("Talk to Ved") */
export function VedHandoffSection({
  analysis,
  wantsLoan,
  onAskVed,
}: {
  analysis: AnalyzeResponse;
  wantsLoan: boolean;
  onAskVed: (prefilledPrompt: string) => void;
}) {
  const stayLabel =
    analysis.stay_mode_options.find((s) => s.key === analysis.stay_mode)?.label ||
    analysis.stay_mode;

  const prompts = [
    `Summarize my ${analysis.country.name} plan for ${analysis.program.university_name} with ${stayLabel} stay mode and ${wantsLoan ? "loan comparison" : "self-funded"} path.`,
    "Compare Germany vs. Canada vs. UK payback for my degree level",
    wantsLoan
      ? "Explain simple vs. compound moratorium interest on my loan"
      : "Should I consider an education loan or stay self-funded given my 6-month buffer?",
  ];

  return (
    <section className="overflow-hidden rounded-2xl border border-[#0F4C5C]/20 bg-gradient-to-br from-[#EDF3F5]/90 via-white/85 to-[#ECF5F1]/80 p-6 backdrop-blur-md">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-[#0F4C5C]">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0F4C5C] text-[11px] font-semibold text-white">
              9
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Talk to Ved · EN / हिन्दी / ਪੰਜਾਬੀ
            </span>
          </div>
          <h2 className="mt-2 font-serif text-2xl font-medium text-slate-900">
            Need help weighing these numbers?
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Open Ved with your active country ({analysis.country.name}), stay mode ({stayLabel}),
            scholarship offset, and {wantsLoan ? "active loan terms" : "self-funded choice"} already loaded.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onAskVed(prompts[0])}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F4C5C] px-4 py-2.5 text-xs font-medium text-white tc-transition hover:bg-[#0B3B48]"
        >
          <MessageSquareText className="h-4 w-4" />
          <span>Talk to Ved</span>
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-3">
        {prompts.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onAskVed(p)}
            className="rounded-xl border border-slate-900/10 bg-white/90 px-3.5 py-2.5 text-left text-xs text-slate-700 tc-transition hover:border-[#0F4C5C]/40 hover:text-[#0F4C5C]"
          >
            {p}
          </button>
        ))}
      </div>
    </section>
  );
}
