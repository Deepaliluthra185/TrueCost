"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RotateCcw } from "lucide-react";
import { formatInrCompact, formatInrFull, formatLocal } from "@/lib/format";
import type { AnalyzeResponse, FxScenario } from "@/lib/types";
import { ProvenanceBadge } from "./ProvenanceBadge";

interface TrueCostPanelProps {
  analysis: AnalyzeResponse;
  fxScenario: FxScenario;
  monthlyLivingOverride: number | null;
  onChangeFxScenario: (s: FxScenario) => void;
  onChangeMonthlyLiving: (val: number | null) => void;
}

const BAR_COLORS = [
  "#1B4332", // Tuition
  "#2D5A47", // Mandatory fees
  "#0F4C5C", // Health insurance
  "#3B6E7D", // Living
  "#64748B", // Visa/flights
  "#9A6B16", // Deposit
  "#94A3B8", // Setup
];

export function TrueCostPanel({
  analysis,
  fxScenario,
  monthlyLivingOverride,
  onChangeFxScenario,
  onChangeMonthlyLiving,
}: TrueCostPanelProps) {
  const { true_cost, program, country } = analysis;
  const chartData = true_cost.line_items.map((item) => ({
    name: item.label.replace(/ \(.*\)$/, ""),
    amountInr: item.amount_inr_scenario,
    sharePct: item.share_pct,
    local: item.amount_local,
  }));

  const defaultLiving = program.living_monthly_local;
  const effectiveLiving = monthlyLivingOverride ?? defaultLiving;

  return (
    <div className="tc-panel-enter space-y-5">
      {/* Top Scenario Cards */}
      <div className="ledger-card rounded-lg p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-medium text-slate-900">
              True Cost Ledger &amp; FX Sensitivity
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {program.university_name} ({program.city}) · {program.duration_months}-month total budget · Base rate: 1 {country.currency_code} = ₹{true_cost.base_inr_per_unit.toFixed(2)}
            </p>
          </div>
          <div className="inline-flex rounded-md border border-slate-900/10 bg-[#F6F7F5] p-0.5">
            {true_cost.fx_scenarios.map((s) => (
              <button
                key={s.scenario}
                type="button"
                onClick={() => onChangeFxScenario(s.scenario)}
                className={`rounded px-3 py-1.5 text-xs font-medium tc-transition ${
                  fxScenario === s.scenario
                    ? "bg-[#1B4332] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {s.scenario === "base"
                  ? "Base FX"
                  : s.scenario === "inr_plus_5"
                  ? "+5% INR"
                  : "+10% INR"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {true_cost.fx_scenarios.map((s) => {
            const active = s.scenario === fxScenario;
            return (
              <button
                key={s.scenario}
                type="button"
                onClick={() => onChangeFxScenario(s.scenario)}
                className={`rounded-md border p-3.5 text-left tc-transition ${
                  active
                    ? "border-[#1B4332] bg-[#ECF5F1]/60"
                    : "border-slate-900/10 bg-white hover:border-slate-900/20"
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-700">{s.label}</span>
                  <span className="tabular-nums text-slate-500">
                    ₹{s.inr_per_unit.toFixed(2)}/{country.currency_code}
                  </span>
                </div>
                <p className="mt-1.5 text-xl font-semibold text-slate-900 tabular-nums">
                  {formatInrCompact(s.total_cost_inr)}
                </p>
                <p className="mt-0.5 text-[11px] tabular-nums text-slate-500">
                  {s.delta_vs_base_inr === 0
                    ? "Baseline FX reference"
                    : `+${formatInrCompact(s.delta_vs_base_inr)} vs base`}
                </p>
              </button>
            );
          })}
        </div>

        {/* Interactive Monthly Living Cost Assumption */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-900/10 bg-[#F6F7F5] px-3.5 py-2.5">
          <div className="text-xs text-slate-700">
            <span className="font-medium">City living estimate ({program.city}):</span>{" "}
            <span className="tabular-nums font-semibold">
              {formatLocal(effectiveLiving, country.currency_symbol)}/mo
            </span>{" "}
            <span className="text-slate-500">
              (seed baseline: {formatLocal(defaultLiving, country.currency_symbol)}/mo)
            </span>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={Math.round(defaultLiving * 0.7)}
              max={Math.round(defaultLiving * 1.5)}
              step={25}
              value={effectiveLiving}
              onChange={(e) => onChangeMonthlyLiving(Number(e.target.value))}
              className="h-1.5 w-36 accent-[#1B4332]"
              aria-label="Adjust monthly living expense"
            />
            {monthlyLivingOverride !== null && (
              <button
                type="button"
                onClick={() => onChangeMonthlyLiving(null)}
                className="inline-flex items-center gap-1 rounded border border-slate-900/15 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Split: Line-Item Ledger Table + Horizontal Breakdown Chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="ledger-card rounded-lg p-5 lg:col-span-7">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Itemized Budget Ledger
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-900/10 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-3">Cost Component</th>
                  <th className="py-2 px-2 text-right">{country.currency_code}</th>
                  <th className="py-2 px-2 text-right">INR (Active FX)</th>
                  <th className="py-2 pl-2 text-right">Share</th>
                </tr>
              </thead>
              <tbody>
                {true_cost.line_items.map((item) => (
                  <tr
                    key={item.key}
                    className="border-b border-slate-900/5 align-top hover:bg-[#F6F7F5]/60"
                  >
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-slate-900">{item.label}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{item.note}</p>
                      <div className="mt-1.5">
                        <ProvenanceBadge
                          sourceName={item.source_name}
                          sourceUrl={item.source_url}
                          lastUpdated={item.last_updated}
                          confidenceLevel={item.confidence_level}
                          compact
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-medium text-slate-700 tabular-nums whitespace-nowrap">
                      {formatLocal(item.amount_local, country.currency_symbol)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatInrFull(item.amount_inr_scenario)}
                    </td>
                    <td className="py-2.5 pl-2 text-right text-slate-500 tabular-nums whitespace-nowrap">
                      {item.share_pct.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-900/15 text-sm font-semibold text-slate-900">
                  <td className="pt-3 pr-3">Total Real Cost</td>
                  <td className="pt-3 px-2 text-right tabular-nums whitespace-nowrap">
                    {formatLocal(true_cost.total_local, country.currency_symbol)}
                  </td>
                  <td className="pt-3 px-2 text-right tabular-nums whitespace-nowrap">
                    {formatInrCompact(true_cost.total_inr_active)}
                  </td>
                  <td className="pt-3 pl-2 text-right tabular-nums">100.0%</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="mt-3 rounded border border-slate-900/10 bg-[#F6F7F5] px-3 py-2 text-[11px] text-slate-600">
            {true_cost.refundable_deposit_note}
          </p>
        </div>

        <div className="ledger-card rounded-lg p-5 lg:col-span-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Cost Allocation (INR · Active FX)
          </h3>
          <div className="mt-4 h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 20, bottom: 4, left: 4 }}
              >
                <CartesianGrid strokeDasharray="2 2" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatInrCompact(v)}
                  tick={{ fill: "#64748B", fontSize: 10 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={126}
                  tick={{ fill: "#334155", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: number) => [formatInrFull(value), "INR Amount"]}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid rgba(15,23,42,0.12)",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="amountInr" radius={[0, 3, 3, 0]} barSize={20}>
                  {chartData.map((entry, idx) => (
                    <Cell key={entry.name} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            Note: Comparing tuition alone hides housing deposits, mandatory fees, health insurance, and currency risk. Notice how living expenses dominate tuition-free German programs while tuition dominates USA/Canada programs.
          </p>
        </div>
      </div>
    </div>
  );
}
