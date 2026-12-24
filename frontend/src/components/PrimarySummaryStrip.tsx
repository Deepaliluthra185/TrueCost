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
    <section className="rounded-2xl border border-[#705236]/20 bg-gradient-to-r from-[#FFFCF5] via-[#FBF6EC] to-[#EFF5F1] p-5 shadow-sm">
      <div className="grid grid-cols-2 gap-4 divide-[#705236]/15 sm:grid-cols-3 lg:grid-cols-5 lg:divide-x">
        <div className="lg:pr-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
            Total Cost
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[#231811] tabular-nums">
            {formatInrCompact(kpis.total_real_cost_inr)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#5E4B3B] tabular-nums">
            {formatInrCompact(kpis.total_cost_with_interest_inr)} incl. loan interest
          </p>
        </div>

        <div className="lg:px-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
            Monthly EMI
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight brand-text tabular-nums">
            {formatInrCompact(kpis.monthly_emi_inr)}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[#5E4B3B]">
            {selected_loan.product.lender_name}
          </p>
        </div>

        <div className="col-span-2 sm:col-span-1 lg:px-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
            Salary Range (P25–P75)
          </p>
          <p className="mt-1 text-xl font-bold tracking-tight text-[#231811] tabular-nums">
            {formatLocalCompact(kpis.salary_p25_annual_local, country.currency_symbol)}–
            {formatLocalCompact(kpis.salary_p75_annual_local, country.currency_symbol)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#5E4B3B] tabular-nums">
            Med {formatLocalCompact(kpis.salary_median_annual_local, country.currency_symbol)} ·{" "}
            <span className="font-semibold text-[#1E4D3B]">
              {formatInrCompact(kpis.annual_net_disposable_surplus_inr)}/yr net surplus
            </span>
          </p>
        </div>

        <div className="lg:px-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
            Payback Years
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-[#231811] tabular-nums">
            {paybackDisplay}
          </p>
          <p className="mt-0.5 text-[11px] text-[#5E4B3B]">
            Total cost+int ÷ net surplus
          </p>
        </div>

        <div className="flex flex-col justify-center lg:pl-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
            Risk Score
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${rs.bg} ${rs.fg} ${rs.border}`}
            >
              <span className={`h-2 w-2 rounded-full ${rs.dot}`} />
              {kpis.risk_level}
            </span>
            <span className="text-sm font-bold text-[#231811] tabular-nums">
              {kpis.risk_score}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#5E4B3B]">{rs.label}</p>
        </div>
      </div>
    </section>
  );
}
