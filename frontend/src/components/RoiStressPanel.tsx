"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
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
      <div className="ledger-card p-5">
        <div>
          <h2 className="font-serif text-lg font-semibold text-[#231811]">
            ROI &amp; Payback Simulator (Best / Likely / Worst)
          </h2>
          <p className="mt-1 text-xs text-[#5E4B3B]">
            Active lender: <span className="font-semibold text-[#231811]">{selected_loan.product.lender_name}</span> ({formatInrFull(selected_loan.monthly_emi_inr)}/mo EMI) · Est. effective tax rate: {(country.effective_tax_rate * 100).toFixed(0)}%.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {trajectories.map((t) => {
            const tone =
              t.scenario === "Best"
                ? "border-[#1A4D38]/28 bg-[#E7F2EC]/70"
                : t.scenario === "Likely"
                ? "border-[#8C5E35]/28 bg-[#EFE7D8]/65"
                : "border-[#A67322]/32 bg-[#FBF1DE]/75";
            const badge =
              t.scenario === "Best"
                ? "text-[#1A4D38]"
                : t.scenario === "Likely"
                ? "text-[#5E4B3B]"
                : "text-[#7A4F12]";
            return (
              <div key={t.scenario} className={`rounded-2xl border p-4 ${tone}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold uppercase tracking-wide ${badge}`}>
                    {t.scenario} Case
                  </span>
                  <span className="text-[11px] font-medium text-[#493829] tabular-nums">
                    {formatLocal(t.annual_gross_local, country.currency_symbol)}/yr
                  </span>
                </div>
                <p className="mt-2 text-lg font-bold text-[#231811] tabular-nums">
                  {formatInrCompact(t.monthly_net_income_inr)}
                  <span className="text-xs font-normal text-[#5E4B3B]"> /mo net</span>
                </p>
                <div className="mt-2.5 space-y-1 border-t border-[#705236]/15 pt-2.5 text-[11px] text-[#5E4B3B] tabular-nums">
                  <div className="flex justify-between">
                    <span>Net Surplus (Pre-EMI)</span>
                    <span className="font-semibold text-[#231811]">
                      {formatInrCompact(t.annual_net_disposable_surplus_inr)}/yr
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>EMI / Net Take-Home</span>
                    <span className="font-semibold text-[#231811]">{t.emi_to_net_salary_pct.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Post-EMI Cashflow</span>
                    <span
                      className={`font-semibold ${
                        t.monthly_surplus_after_emi_inr >= 0 ? "text-[#1A4D38]" : "text-[#7C2323]"
                      }`}
                    >
                      {formatInrCompact(t.monthly_surplus_after_emi_inr)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total-Cost Payback</span>
                    <span className="font-semibold text-[#231811]">
                      {t.total_cost_payback_years !== null
                        ? `${t.total_cost_payback_years.toFixed(1)} yrs`
                        : "No surplus"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Loan Payoff (Accel.)</span>
                    <span className="text-[#493829]">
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
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(112,82,54,0.16)" />
              <XAxis
                dataKey="year"
                tick={{ fill: "#5E4B3B", fontSize: 11 }}
                axisLine={{ stroke: "rgba(112,82,54,0.28)" }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatInrCompact(v)}
                tick={{ fill: "#5E4B3B", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value: number, name: string) => [formatInrCompact(value), `${name} Surplus`]}
                contentStyle={{
                  backgroundColor: "#FFFCF5",
                  border: "1px solid rgba(112,82,54,0.28)",
                  borderRadius: "12px",
                  color: "#231811",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "11px" }} />
              <ReferenceLine y={0} stroke="rgba(112,82,54,0.35)" strokeDasharray="3 3" />
              <Line type="monotone" dataKey="Best" stroke="#1E4D3B" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="Likely" stroke="#8C5E35" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="Worst" stroke="#B88B3A" strokeWidth={2} strokeDasharray="4 3" dot={{ r: 2.5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 6-Month Unemployment Stress Test */}
      <div className="ledger-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#231811]">
              6-Month Unemployment Stress Test (M1–M6)
            </h3>
            <p className="mt-1 text-xs text-[#5E4B3B]">{stress_test.methodology_note}</p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-[#705236]/22 bg-[#FFFCF5] px-4 py-2">
            <label className="text-[11px] font-medium text-[#5E4B3B] whitespace-nowrap">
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
              className="w-28 bg-transparent text-right text-xs font-bold text-[#231811] tabular-nums outline-none"
            />
          </div>
        </div>

        <div
          className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            isDepleted
              ? "border-[#993333]/30 bg-[#F8EAE8] text-[#7C2323]"
              : "border-[#1A4D38]/28 bg-[#E7F2EC] text-[#1A4D38]"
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
                ? `Reserve depletes in M${stress_test.reserve_depletion_month}. Shortfall: ${formatInrCompact(stress_test.shortfall_inr)}.`
                : `Reserve survives all 6 months with ${formatInrCompact(stress_test.months[5].remaining_reserve_inr)} left.`}
            </span>
          </div>
          <span className="tabular-nums font-bold">
            Recommended Buffer: {formatInrCompact(stress_test.recommended_6m_buffer_inr)}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="h-[240px] w-full lg:col-span-6">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stressChartData} margin={{ top: 8, right: 16, bottom: 4, left: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(112,82,54,0.16)" />
                <XAxis dataKey="label" tick={{ fill: "#5E4B3B", fontSize: 11 }} axisLine={{ stroke: "rgba(112,82,54,0.28)" }} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => formatInrCompact(v)}
                  tick={{ fill: "#5E4B3B", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v: number) => [formatInrFull(v), "Remaining Reserve"]}
                  contentStyle={{
                    backgroundColor: "#FFFCF5",
                    border: "1px solid rgba(112,82,54,0.28)",
                    borderRadius: "12px",
                    color: "#231811",
                    fontSize: "12px",
                  }}
                />
                <ReferenceLine y={0} stroke="#9E2A2B" strokeWidth={1.5} />
                <Area
                  type="monotone"
                  dataKey="remaining"
                  stroke={isDepleted ? "#9E2A2B" : "#1E4D3B"}
                  fill={isDepleted ? "#9E2A2B" : "#1E4D3B"}
                  fillOpacity={0.14}
                  strokeWidth={2.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto lg:col-span-6">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#705236]/20 text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
                  <th className="py-2 pr-2">Month</th>
                  <th className="py-2 px-2 text-right">Living</th>
                  <th className="py-2 px-2 text-right">EMI</th>
                  <th className="py-2 px-2 text-right">Remaining</th>
                  <th className="py-2 pl-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {stress_test.months.map((m) => (
                  <tr key={m.month} className="border-b border-[#705236]/10 tabular-nums">
                    <td className="py-2.5 pr-2 font-bold text-[#231811]">{m.label}</td>
                    <td className="py-2.5 px-2 text-right text-[#5E4B3B]">
                      {formatInrCompact(m.living_cost_inr)}
                    </td>
                    <td className="py-2.5 px-2 text-right text-[#5E4B3B]">
                      {formatInrCompact(m.loan_obligation_inr)}
                    </td>
                    <td
                      className={`py-2.5 px-2 text-right font-semibold ${
                        m.remaining_reserve_inr < 0 ? "text-[#7C2323]" : "text-[#231811]"
                      }`}
                    >
                      {formatInrCompact(m.remaining_reserve_inr)}
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                          m.status === "Covered"
                            ? "border-[#1A4D38]/28 bg-[#E7F2EC] text-[#1A4D38]"
                            : m.status === "Low Buffer"
                            ? "border-[#A67322]/32 bg-[#FBF1DE] text-[#7A4F12]"
                            : "border-[#993333]/28 bg-[#F8EAE8] text-[#7C2323]"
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
