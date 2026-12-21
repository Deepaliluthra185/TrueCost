"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  formatInrCompact,
  formatInrFull,
  formatLocal,
  formatMonthsAsYears,
} from "@/lib/format";
import type { AnalyzeResponse } from "@/lib/types";

interface RoiStressPanelProps {
  analysis: AnalyzeResponse;
  emergencyReserveInr: number;
  onChangeEmergencyReserve: (inr: number) => void;
}

export function RoiStressPanel({
  analysis,
  emergencyReserveInr,
  onChangeEmergencyReserve,
}: RoiStressPanelProps) {
  const { trajectories, stress_test, country, selected_loan } = analysis;

  // Build unified 10-year chart dataset comparing Best / Likely / Worst cumulative surplus
  const years = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const surplusChartData = years.map((yr) => {
    const row: Record<string, number | string> = { year: `Yr ${yr}` };
    for (const t of trajectories) {
      const pt = t.trajectory_10y.find((p) => p.year === yr);
      if (pt) {
        row[t.scenario] = pt.cumulative_surplus_inr;
      }
    }
    return row;
  });

  const stressChartData = stress_test.months.map((m) => ({
    label: m.label,
    remaining: Math.round(m.remaining_reserve_inr),
    outflow: Math.round(m.total_outflow_inr),
    status: m.status,
  }));

  const isDepleted = stress_test.reserve_depletion_month !== null;

  return (
    <div className="tc-panel-enter space-y-5">
      {/* Career Trajectory Summary Cards */}
      <div className="ledger-card rounded-lg p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-medium text-slate-900">
              ROI &amp; Payback Simulator (Best / Likely / Worst)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Driven by active lender: <span className="font-medium text-slate-800">{selected_loan.product.lender_name}</span> ({formatInrFull(selected_loan.monthly_emi_inr)}/mo EMI) · Est. effective tax rate: {(country.effective_tax_rate * 100).toFixed(0)}%.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {trajectories.map((t) => {
            const borderTone =
              t.scenario === "Best"
                ? "border-[#1E6B52]/25 bg-[#ECF5F1]/45"
                : t.scenario === "Likely"
                ? "border-[#0F4C5C]/25 bg-[#EDF3F5]/50"
                : "border-[#8C6112]/25 bg-[#FAF5E8]/55";
            const badgeTone =
              t.scenario === "Best"
                ? "text-[#1E6B52]"
                : t.scenario === "Likely"
                ? "text-[#0F4C5C]"
                : "text-[#8C6112]";
            return (
              <div key={t.scenario} className={`rounded-md border p-4 ${borderTone}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold uppercase tracking-wide ${badgeTone}`}>
                    {t.scenario} Case
                  </span>
                  <span className="text-[11px] font-medium text-slate-600 tabular-nums">
                    {formatLocal(t.annual_gross_local, country.currency_symbol)}/yr
                  </span>
                </div>
                <p className="mt-2 text-lg font-semibold text-slate-900 tabular-nums">
                  {formatInrCompact(t.monthly_net_income_inr)}
                  <span className="text-xs font-normal text-slate-500"> /mo net</span>
                </p>
                <div className="mt-2.5 space-y-1 border-t border-slate-900/10 pt-2.5 text-[11px] text-slate-600 tabular-nums">
                  <div className="flex justify-between">
                    <span>Net Surplus (Pre-EMI)</span>
                    <span className="font-semibold text-slate-900">
                      {formatInrCompact(t.annual_net_disposable_surplus_inr)}/yr
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>EMI / Net Take-Home</span>
                    <span className="font-semibold text-slate-900">{t.emi_to_net_salary_pct.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Post-EMI Monthly Cashflow</span>
                    <span
                      className={`font-semibold ${
                        t.monthly_surplus_after_emi_inr >= 0 ? "text-[#1E6B52]" : "text-[#8F2D2D]"
                      }`}
                    >
                      {formatInrCompact(t.monthly_surplus_after_emi_inr)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total-Cost Payback</span>
                    <span className="font-semibold text-slate-900">
                      {t.total_cost_payback_years !== null
                        ? `${t.total_cost_payback_years.toFixed(1)} yrs`
                        : "No surplus"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Loan Payoff (Accel.)</span>
                    <span className="text-slate-700">
                      {formatMonthsAsYears(t.accelerated_payback_months)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={surplusChartData} margin={{ top: 8, right: 20, bottom: 4, left: 4 }}>
              <CartesianGrid strokeDasharray="2 2" stroke="#E2E8F0" />
              <XAxis
                dataKey="year"
                tick={{ fill: "#64748B", fontSize: 11 }}
                axisLine={{ stroke: "#CBD5E1" }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatInrCompact(v)}
                tick={{ fill: "#64748B", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value: number, name: string) => [formatInrCompact(value), `${name} Surplus`]}
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid rgba(15,23,42,0.12)",
                  borderRadius: "6px",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "11px" }} />
              <ReferenceLine y={0} stroke="#94A3B8" strokeDasharray="3 3" />
              <Line type="monotone" dataKey="Best" stroke="#1E6B52" strokeWidth={2.2} dot={{ r: 2.5 }} />
              <Line type="monotone" dataKey="Likely" stroke="#0F4C5C" strokeWidth={2.2} dot={{ r: 2.5 }} />
              <Line type="monotone" dataKey="Worst" stroke="#9A6B16" strokeWidth={2} strokeDasharray="4 3" dot={{ r: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-[11px] text-slate-500">
          Cumulative post-tax, post-living, post-EMI surplus across Years 1–10. Accelerated payback assumes 65% of positive monthly surplus is directed toward extra principal repayment.
        </p>
      </div>

      {/* 6-Month Post-Graduation Unemployment Stress Test (M1–M6) */}
      <div className="ledger-card rounded-lg p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-serif text-xl font-medium text-slate-900">
              6-Month Unemployment Stress Test (M1–M6)
            </h3>
            <p className="mt-1 text-xs text-slate-500">{stress_test.methodology_note}</p>
          </div>

          <div className="flex items-center gap-2 rounded-md border border-slate-900/15 bg-white px-3 py-2">
            <label className="text-[11px] font-medium text-slate-600 whitespace-nowrap">
              Emergency Reserve (₹):
            </label>
            <input
              type="number"
              min={0}
              max={10000000}
              step={50000}
              value={emergencyReserveInr}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isNaN(v) && v >= 0) onChangeEmergencyReserve(v);
              }}
              className="w-28 bg-transparent text-right text-xs font-semibold text-slate-900 tabular-nums outline-none"
            />
          </div>
        </div>

        {/* Status Callout */}
        <div
          className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3 text-xs ${
            isDepleted
              ? "border-[#8F2D2D]/25 bg-[#F9EFEF] text-[#8F2D2D]"
              : "border-[#1E6B52]/25 bg-[#ECF5F1] text-[#1E6B52]"
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            {isDepleted ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>
              {isDepleted
                ? `Reserve depletes in M${stress_test.reserve_depletion_month}. Shortfall over 6 months: ${formatInrCompact(stress_test.shortfall_inr)}.`
                : `Reserve survives all 6 unemployed months with ${formatInrCompact(stress_test.months[5].remaining_reserve_inr)} remaining.`}
            </span>
          </div>
          <span className="tabular-nums font-semibold">
            Recommended 6m Buffer: {formatInrCompact(stress_test.recommended_6m_buffer_inr)}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="h-[240px] w-full lg:col-span-6">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stressChartData} margin={{ top: 8, right: 16, bottom: 4, left: 4 }}>
                <CartesianGrid strokeDasharray="2 2" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fill: "#475569", fontSize: 11 }} axisLine={{ stroke: "#CBD5E1" }} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatInrCompact(v)}
                  tick={{ fill: "#64748B", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v: number) => [formatInrFull(v), "Remaining Reserve"]}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid rgba(15,23,42,0.12)",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                />
                <ReferenceLine y={0} stroke="#8F2D2D" strokeWidth={1.5} />
                <Area
                  type="monotone"
                  dataKey="remaining"
                  stroke={isDepleted ? "#8F2D2D" : "#1B4332"}
                  fill={isDepleted ? "#8F2D2D" : "#1B4332"}
                  fillOpacity={0.12}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto lg:col-span-6">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-900/10 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-2">Month</th>
                  <th className="py-2 px-2 text-right">Living</th>
                  <th className="py-2 px-2 text-right">Loan EMI</th>
                  <th className="py-2 px-2 text-right">Remaining</th>
                  <th className="py-2 pl-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {stress_test.months.map((m) => (
                  <tr key={m.month} className="border-b border-slate-900/5 tabular-nums">
                    <td className="py-2.5 pr-2 font-semibold text-slate-900">{m.label}</td>
                    <td className="py-2.5 px-2 text-right text-slate-600">
                      {formatInrCompact(m.living_cost_inr)}
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-600">
                      {formatInrCompact(m.loan_obligation_inr)}
                    </td>
                    <td
                      className={`py-2.5 px-2 text-right font-semibold ${
                        m.remaining_reserve_inr < 0 ? "text-[#8F2D2D]" : "text-slate-900"
                      }`}
                    >
                      {formatInrCompact(m.remaining_reserve_inr)}
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      <span
                        className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                          m.status === "Covered"
                            ? "border-[#1E6B52]/20 bg-[#ECF5F1] text-[#1E6B52]"
                            : m.status === "Low Buffer"
                            ? "border-[#8C6112]/25 bg-[#FAF5E8] text-[#8C6112]"
                            : "border-[#8F2D2D]/25 bg-[#F9EFEF] text-[#8F2D2D]"
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
