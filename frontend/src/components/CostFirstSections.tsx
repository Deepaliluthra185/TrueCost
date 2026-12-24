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
    <div className="mb-5">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#28614A] to-[#173B2D] text-[11px] font-bold text-[#FDF8EE] shadow-sm border border-[#B88B3A]/40 tabular-nums">
          {step}
        </span>
        <h2 className="font-serif text-xl font-semibold tracking-tight text-[#231811]">
          {title}
        </h2>
      </div>
      <p className="mt-1 pl-9 text-xs text-[#5E4B3B]">{subtitle}</p>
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

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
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
                  ? "border-[#1E4D3B] bg-[#E7F2EC]/80 shadow-sm"
                  : "border-[#705236]/16 bg-[#FFFCF5]/80 hover:border-[#1E4D3B]/45 hover:bg-white"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-[#1E4D3B]" : "text-[#8C5E35]"
                    }`}
                  />
                  {active && (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1E4D3B] text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <p className="mt-2.5 text-xs font-semibold text-[#231811]">{opt.label}</p>
                <p className="mt-1 text-lg font-bold text-[#231811] tabular-nums">
                  {formatLocal(opt.monthly_total_local, sym)}
                  <span className="text-[11px] font-normal text-[#7D6B5A]"> /mo</span>
                </p>
                <p className="text-[11px] font-medium text-[#1E4D3B] tabular-nums">
                  ≈ {formatHomeCurrency(opt.monthly_total_local * rate, homeCode, homeSym)}/mo
                </p>
              </div>

              <div className="mt-3 space-y-1 border-t border-[#705236]/15 pt-2.5 text-[10px] text-[#5E4B3B]">
                <div className="flex justify-between tabular-nums">
                  <span>Deposit (Yr 1)</span>
                  <span className="font-semibold text-[#231811]">
                    {formatLocal(opt.deposit_local, sym)}
                  </span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span>Utilities &amp; transit</span>
                  <span className="font-semibold text-[#231811]">
                    {formatLocal(opt.monthly_utilities_commute_local, sym)}/mo
                  </span>
                </div>
                <p className="pt-1 leading-snug text-[#7D6B5A]">{opt.assumptions_note}</p>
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
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
            Home Country &amp; Currency
          </label>
          <select
            value={originCode}
            onChange={(e) => onChangeOrigin(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#705236]/22 bg-[#FFFCF5] px-3 py-2.5 text-xs font-medium text-[#231811] outline-none focus:border-[#1E4D3B]"
          >
            {origins.map((o) => (
              <option key={o.code} value={o.code}>
                {o.name} ({o.currency_code} · {o.currency_symbol})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
            FX Depreciation Scenario
          </label>
          <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl border border-[#705236]/18 bg-[#EFE7D8]/75 p-1">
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
                className={`rounded-lg py-1.5 text-[11px] font-semibold tc-transition ${
                  fxScenario === key
                    ? "bg-[#1E4D3B] text-[#FDF8EE] shadow-sm"
                    : "text-[#5E4B3B] hover:bg-[#FFFCF5]/80 hover:text-[#231811]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#1E4D3B]/22 bg-[#E7F2EC]/75 px-3.5 py-2.5 md:col-span-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1E4D3B]">
            Active Cross-Rate
          </p>
          <p className="mt-0.5 text-sm font-bold text-[#231811] tabular-nums">
            1 {country.currency_code} = {origin.currency_symbol}
            {analysis.home_per_local_active.toFixed(
              analysis.home_per_local_active > 100 ? 0 : 2
            )}{" "}
            {origin.currency_code}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-[#5E4B3B]">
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

      <div className="overflow-x-auto rounded-2xl border border-[#705236]/18 bg-[#FFFCF5]/90">
        <table className="w-full min-w-[780px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#705236]/18 bg-[#EFE7D8]/75 text-[10px] font-semibold uppercase tracking-wider text-[#5E4B3B]">
              <th className="py-3 pl-4 pr-2">Cost Category</th>
              {yearly_breakdown.map((y) => (
                <th key={y.year} className="py-3 px-2 text-right tabular-nums">
                  Year {y.year}
                  <span className="ml-1 font-normal text-[#7D6B5A]">({y.months}m)</span>
                </th>
              ))}
              <th className="py-3 pl-2 pr-4 text-right">Total ({country.currency_code})</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#705236]/10 tabular-nums">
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
                <tr key={row.label} className="hover:bg-[#F5EFE4]/60">
                  <td className="py-2.5 pl-4 pr-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-[#231811]">{row.label}</span>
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
                    <td key={y.year} className="py-2.5 px-2 text-right text-[#493829]">
                      {row.getter(y) > 0 ? formatLocal(row.getter(y), sym) : "—"}
                    </td>
                  ))}
                  <td className="py-2.5 pl-2 pr-4 text-right font-semibold text-[#231811]">
                    {formatLocal(rowTotal, sym)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-[#705236]/22 bg-[#E7F2EC]/70 font-semibold text-[#231811] tabular-nums">
              <td className="py-3 pl-4 pr-2">Year Total ({hCode})</td>
              {yearly_breakdown.map((y) => (
                <td key={y.year} className="py-3 px-2 text-right">
                  <div className="text-[#231811]">
                    {formatHomeCurrency(y.year_total_home, hCode, hSym)}
                  </div>
                  <div className="text-[10px] font-normal text-[#5E4B3B]">
                    {formatLocal(y.year_total_local, sym)}
                  </div>
                </td>
              ))}
              <td className="py-3 pl-2 pr-4 text-right">
                <div className="text-sm font-bold text-[#1E4D3B]">
                  {formatHomeCurrency(analysis.total_cost_home_active, hCode, hSym)}
                </div>
                <div className="text-[10px] font-normal text-[#5E4B3B]">
                  {formatLocal(true_cost.total_local, sym)}
                </div>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Grand Total Highlight Banner */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1E4D3B]/30 bg-gradient-to-r from-[#1E4D3B] via-[#245743] to-[#3B4C38] px-6 py-4 text-[#FDF8EE]">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#E8C87A]">
            Grand Total Program Cost ({program.duration_months} Months)
          </p>
          <p className="mt-0.5 text-xs text-[#E8E2D4]">
            Includes housing deposit ({formatLocal(yearly_breakdown[0]?.housing_deposit_local || 0, sym)}), typically refundable at lease end.
          </p>
        </div>
        <div className="text-right tabular-nums">
          <p className="font-serif text-2xl font-bold text-white sm:text-3xl">
            {formatHomeFull(analysis.total_cost_home_active, hCode, hSym)}{" "}
            <span className="font-sans text-xs font-medium text-[#E8C87A]">{hCode}</span>
          </p>
          <p className="text-xs text-[#E8E2D4]">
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
        <div className="flex flex-wrap gap-1 rounded-full border border-[#705236]/18 bg-[#EFE7D8]/75 p-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full px-3 py-1 text-[11px] font-medium tc-transition ${
                categoryFilter === cat
                  ? "bg-[#1E4D3B] text-[#FDF8EE] shadow-sm"
                  : "text-[#5E4B3B] hover:bg-[#FFFCF5] hover:text-[#231811]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 rounded-full border border-[#705236]/22 bg-[#FFFCF5] px-4 py-1.5 text-xs">
          <span className="text-[#5E4B3B]">Expected grant ({country.currency_symbol}):</span>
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
            className="w-24 bg-transparent text-right font-semibold text-[#231811] tabular-nums outline-none"
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {visible.length === 0 ? (
          <p className="col-span-full rounded-xl border border-[#705236]/15 bg-[#FFFCF5]/70 p-4 text-xs text-[#5E4B3B]">
            No seeded scholarships under &ldquo;{categoryFilter}&rdquo; for {country.name}. Switch to All to inspect other awards.
          </p>
        ) : (
          visible.map((s: ScholarshipRecord) => (
            <article
              key={s.id}
              className="ledger-card brand-card-hover flex flex-col justify-between p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full border border-[#8C5E35]/28 bg-[#EFE7D8] px-2.5 py-0.5 text-[10px] font-semibold text-[#5E4B3B]">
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
                <h3 className="mt-2.5 text-sm font-bold text-[#231811]">{s.name}</h3>
                <p className="text-[11px] text-[#7D6B5A]">{s.provider}</p>
                <p className="mt-2.5 inline-block rounded-lg border border-[#1E4D3B]/25 bg-[#E7F2EC] px-2.5 py-1 text-xs font-semibold text-[#1E4D3B]">
                  {s.award_display}
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-[#5E4B3B]">{s.eligibility}</p>
                <p className="mt-1.5 text-[11px] text-[#7D6B5A]">
                  <strong className="text-[#231811]">Window:</strong> {s.deadline_note}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#705236]/15 pt-3">
                <span className="text-[10px] text-[#7D6B5A] tabular-nums">
                  Updated {s.last_updated}
                </span>
                <a
                  href={s.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E4D3B] hover:underline"
                >
                  <span>Official link</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </article>
          ))
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#705236]/18 bg-[#EFE7D8]/60 px-4 py-3 text-xs tabular-nums">
        <span className="text-[#5E4B3B]">
          Net Funding Gap after expected scholarship grant:
        </span>
        <span className="font-bold text-[#231811]">
          {formatHomeCurrency(analysis.funding_gap_home, origin.currency_code, origin.currency_symbol)}{" "}
          <span className="font-normal text-[#5E4B3B]">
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
            className="ledger-card brand-card-hover flex flex-col justify-between p-4"
          >
            <div>
              {item.campus_image_path && (
                <div className="mb-3 h-32 w-full overflow-hidden rounded-xl border border-[#705236]/20">
                  <img
                    src={item.campus_image_path}
                    alt={item.university_name}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="rounded-full border border-[#8C5E35]/25 bg-[#EFE7D8] px-2 py-0.5 font-medium text-[#5E4B3B]">
                  {item.match_reason}
                </span>
                <span className="tabular-nums text-[#7D6B5A]">{item.duration_months}m</span>
              </div>
              <h3 className="mt-2 font-serif text-base font-semibold text-[#231811]">
                {item.university_name}
              </h3>
              <p className="mt-0.5 text-xs text-[#5E4B3B]">{item.course_name}</p>
              <p className="mt-2.5 text-lg font-bold brand-text tabular-nums">
                {formatHomeCurrency(
                  item.estimated_total_home,
                  origin.currency_code,
                  origin.currency_symbol
                )}
              </p>
              <p className="text-[11px] text-[#7D6B5A] tabular-nums">
                {formatLocalCompact(item.estimated_total_local, country.currency_symbol)} total ·{" "}
                {item.degree_level}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onLoadProgram(item.id)}
              className="brand-btn mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold"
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
    <section className="relative overflow-hidden rounded-3xl border border-[#8C5E35]/28 bg-gradient-to-br from-[#EFE7D8] via-[#FFFCF5] to-[#E7F2EC] p-7 shadow-sm">
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-[#1E4D3B]">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1E4D3B] text-[11px] font-bold text-[#FDF8EE]">
              9
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Talk to Ved · EN / हिन्दी / ਪੰਜਾਬੀ
            </span>
          </div>
          <h2 className="mt-2.5 font-serif text-2xl font-semibold tracking-tight text-[#231811] sm:text-3xl">
            Need help weighing <span className="brand-text">these numbers?</span>
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#5E4B3B]">
            Open Ved with your active country ({analysis.country.name}), stay mode ({stayLabel}),
            scholarship offset, and {wantsLoan ? "active loan terms" : "self-funded choice"} already loaded.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onAskVed(prompts[0])}
          className="brand-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
        >
          <MessageSquareText className="h-4 w-4" />
          <span>Talk to Ved</span>
        </button>
      </div>

      <div className="relative mt-5 grid grid-cols-1 gap-2.5 md:grid-cols-3">
        {prompts.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onAskVed(p)}
            className="rounded-2xl border border-[#705236]/20 bg-[#FFFCF5]/90 px-4 py-3 text-left text-xs text-[#493829] tc-transition hover:border-[#1E4D3B]/55 hover:bg-[#E7F2EC]/70 hover:text-[#1E4D3B]"
          >
            {p}
          </button>
        ))}
      </div>
    </section>
  );
}
