"use client";

import {
  formatInrCompact,
  formatLocalCompact,
  getRiskStyles,
} from "@/lib/format";
import type { AnalyzeResponse } from "@/lib/types";

interface PrimarySummaryStripProps {
  analysis: AnalyzeResponse;
}

export function PrimarySummaryStrip({ analysis }: PrimarySummaryStripProps) {
  const { kpis, country, selected_loan } = analysis;
  const rs = getRiskStyles(kpis.risk_level);

  const paybackDisplay =
    kpis.payback_years_likely !== null
      ? `${kpis.payback_years_likely.toFixed(1)} yrs`
      : "No surplus";

  return (
    <section className="ledger-surface p-4 sm:p-5">
      <div className="grid grid-cols-2 gap-4 divide-slate-900/10 sm:grid-cols-3 lg:grid-cols-5 lg:divide-x">
        {/* 1. Total Cost */}
        <div className="lg:pr-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Total Cost
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {formatInrCompact(kpis.total_real_cost_inr)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
            {formatInrCompact(kpis.total_cost_with_interest_inr)} incl. loan interest
          </p>
        </div>

        {/* 2. Monthly EMI */}
        <div className="lg:px-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Monthly EMI
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {formatInrCompact(kpis.monthly_emi_inr)}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-slate-500">
            {selected_loan.product.lender_name}
          </p>
        </div>

        {/* 3. Starting Salary Range (P25–P75) + Net Surplus */}
        <div className="col-span-2 sm:col-span-1 lg:px-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Salary Range (P25–P75)
          </p>
          <p className="mt-1 text-xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {formatLocalCompact(kpis.salary_p25_annual_local, country.currency_symbol)}–
            {formatLocalCompact(kpis.salary_p75_annual_local, country.currency_symbol)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
            Med {formatLocalCompact(kpis.salary_median_annual_local, country.currency_symbol)} ·{" "}
            <span className="font-medium text-slate-700">
              {formatInrCompact(kpis.annual_net_disposable_surplus_inr)}/yr net surplus
            </span>
          </p>
        </div>

        {/* 4. Total Education Payback Years */}
        <div className="lg:px-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Payback Years
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {paybackDisplay}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Total cost+int ÷ net surplus
          </p>
        </div>

        {/* 5. Risk Badge */}
        <div className="flex flex-col justify-center lg:pl-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Risk Score
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${rs.bg} ${rs.fg} ${rs.border}`}
            >
              <span className={`h-2 w-2 rounded-full ${rs.dot}`} />
              {kpis.risk_level}
            </span>
            <span className="text-sm font-semibold text-slate-700 tabular-nums">
              {kpis.risk_score}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">{rs.label}</p>
        </div>
      </div>
    </section>
  );
}
