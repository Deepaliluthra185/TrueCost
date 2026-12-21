"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Lock, ShieldCheck } from "lucide-react";
import { formatInrCompact, formatInrFull } from "@/lib/format";
import type { AnalyzeResponse } from "@/lib/types";
import { ProvenanceBadge } from "./ProvenanceBadge";

interface LoanComparisonPanelProps {
  analysis: AnalyzeResponse;
  onSelectLender: (lenderId: string) => void;
}

export function LoanComparisonPanel({
  analysis,
  onSelectLender,
}: LoanComparisonPanelProps) {
  const [showSponsored, setShowSponsored] = useState(false);
  const { ranked_loans, sponsored_loans, selected_loan, zero_paid_placement_policy } = analysis;

  return (
    <div className="tc-panel-enter space-y-5">
      {/* Zero Paid-Placement Policy Banner */}
      <div className="rounded-lg border border-[#1B4332]/20 bg-[#ECF5F1]/65 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                Zero Paid-Placement Policy
              </h2>
              <p className="mt-1 max-w-4xl text-xs leading-relaxed text-[#1B4332]/90">
                {zero_paid_placement_policy}
              </p>
            </div>
          </div>
          <span className="rounded border border-[#1B4332]/25 bg-white px-2.5 py-1 text-[11px] font-medium text-[#1B4332] tabular-nums">
            {ranked_loans.length} commission-free offers ranked
          </span>
        </div>
      </div>

      {/* Strictly Ranked Commission-Free Table */}
      <div className="ledger-card rounded-lg p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl font-medium text-slate-900">
              Commission-Free Loan Comparison
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Principal: <span className="font-medium text-slate-800 tabular-nums">{formatInrCompact(analysis.loan_amount_inr)}</span> · Tenure: up to <span className="font-medium text-slate-800 tabular-nums">{analysis.tenure_years} yrs</span> · Sorted strictly ascending by <span className="font-medium text-slate-800">Total Lifetime Repayment</span>. Click any row to drive Step 4 &amp; Step 5.
            </p>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-900/10 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-2">Rank</th>
                <th className="py-2.5 px-2">Lender &amp; Terms</th>
                <th className="py-2.5 px-2 text-right">Rate</th>
                <th className="py-2.5 px-2 text-right">Fee</th>
                <th className="py-2.5 px-2">Moratorium</th>
                <th className="py-2.5 px-2 text-right">Morat. Interest</th>
                <th className="py-2.5 px-2 text-right">Monthly EMI</th>
                <th className="py-2.5 px-2 text-right">Lifetime Repayment</th>
                <th className="py-2.5 pl-2 text-right">vs #1</th>
              </tr>
            </thead>
            <tbody>
              {ranked_loans.map((item) => {
                const isSelected = item.product.id === selected_loan.product.id;
                return (
                  <tr
                    key={item.product.id}
                    onClick={() => onSelectLender(item.product.id)}
                    className={`cursor-pointer border-b border-slate-900/5 align-top tc-transition ${
                      isSelected
                        ? "bg-[#ECF5F1]/65"
                        : "hover:bg-[#F6F7F5]"
                    }`}
                  >
                    <td className="py-3 pr-2 tabular-nums">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded text-[11px] font-semibold ${
                          item.is_best_value
                            ? "bg-[#1B4332] text-white"
                            : "border border-slate-900/10 bg-white text-slate-700"
                        }`}
                      >
                        {item.rank}
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-slate-900">
                          {item.product.lender_name}
                        </span>
                        {isSelected && (
                          <span className="rounded border border-[#1B4332]/30 bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#1B4332]">
                            Active
                          </span>
                        )}
                        {item.product.currency_code !== "INR" && (
                          <span className="rounded border border-[#8C6112]/25 bg-[#FAF5E8] px-1.5 py-0.5 text-[10px] font-medium text-[#8C6112]">
                            {item.product.currency_code} Loan
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {item.product.product_name} · {item.product.lender_type} ·{" "}
                        {item.product.collateral_required ? "Collateral req." : "Unsecured opt."}
                      </p>
                      <div className="mt-1.5">
                        <ProvenanceBadge
                          sourceName={item.product.source_name}
                          sourceUrl={item.product.source_url}
                          lastUpdated={item.product.last_updated}
                          confidenceLevel={item.product.confidence_level}
                          methodologyNote={item.product.methodology_note}
                          verificationStatus={item.product.verification_status}
                          compact
                        />
                      </div>
                    </td>
                    <td className="py-3 px-2 text-right font-medium text-slate-800 tabular-nums whitespace-nowrap">
                      {item.product.base_interest_rate_pct.toFixed(2)}%
                    </td>
                    <td className="py-3 px-2 text-right text-slate-600 tabular-nums whitespace-nowrap">
                      {formatInrCompact(item.processing_fee_inr)}
                    </td>
                    <td className="py-3 px-2 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] font-medium capitalize ${
                          item.product.moratorium_interest_mode === "simple"
                            ? "border-[#1E6B52]/20 bg-[#ECF5F1] text-[#1E6B52]"
                            : "border-[#8C6112]/25 bg-[#FAF5E8] text-[#8C6112]"
                        }`}
                      >
                        {item.product.moratorium_interest_mode}
                      </span>
                      <p className="mt-0.5 text-[10px] text-slate-500 tabular-nums">
                        {item.moratorium_total_months} mo ({item.product.moratorium_grace_months}m grace)
                      </p>
                    </td>
                    <td className="py-3 px-2 text-right text-slate-700 tabular-nums whitespace-nowrap">
                      {formatInrCompact(item.moratorium_interest_inr)}
                    </td>
                    <td className="py-3 px-2 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      {formatInrFull(item.monthly_emi_inr)}
                    </td>
                    <td className="py-3 px-2 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatInrCompact(item.total_lifetime_repayment_inr)}
                    </td>
                    <td className="py-3 pl-2 text-right tabular-nums whitespace-nowrap">
                      {item.is_best_value ? (
                        <span className="font-semibold text-[#1E6B52]">Lowest</span>
                      ) : (
                        <span className="text-[#8F2D2D]">
                          +{formatInrCompact(item.difference_vs_cheapest_inr)}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Highlighted note on selected loan's moratorium mechanics */}
        <div className="mt-4 rounded-md border border-slate-900/10 bg-[#F6F7F5] px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600">
          <strong className="text-slate-800">Why headline rate isn&apos;t enough:</strong>{" "}
          A lender with a slightly lower interest rate but a longer grace period or monthly compounding moratorium can cost lakhs more over the lifetime of the loan.{" "}
          {selected_loan.fx_exposure_note ? (
            <span className="font-medium text-[#8C6112]">{selected_loan.fx_exposure_note}</span>
          ) : null}
        </div>
      </div>

      {/* Segregated Sponsored / Affiliate Disclosure Drawer */}
      <div className="ledger-card rounded-lg border-dashed border-slate-900/20">
        <button
          type="button"
          onClick={() => setShowSponsored((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left"
        >
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-xs font-semibold text-slate-700">
              Sponsored / Partner Offers — Excluded from Ranking ({sponsored_loans.length})
            </span>
            <span className="rounded border border-slate-900/15 bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
              Quarantined Drawer
            </span>
          </div>
          {showSponsored ? (
            <ChevronUp className="h-4 w-4 text-slate-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" />
          )}
        </button>

        {showSponsored && (
          <div className="border-t border-slate-900/10 px-5 py-4 space-y-3">
            <p className="text-[11px] text-slate-500">
              These listings are strictly separated from TrueCost&apos;s commission-free ranking. Any commercial relationship is disclosed verbatim below.
            </p>
            {sponsored_loans.length === 0 ? (
              <p className="text-xs text-slate-500">No sponsored listings configured.</p>
            ) : (
              sponsored_loans.map((s) => (
                <div
                  key={s.product.id}
                  className="rounded-md border border-[#8C6112]/25 bg-[#FAF5E8]/55 p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {s.product.lender_name} — {s.product.product_name}
                      </p>
                      <p className="mt-1 text-[11px] text-[#8C6112]">
                        {s.product.sponsorship_disclosure}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-semibold text-slate-900">
                        {formatInrCompact(s.total_lifetime_repayment_inr)}
                      </p>
                      <p className="text-[11px] text-[#8F2D2D]">
                        +{formatInrCompact(s.difference_vs_cheapest_inr)} vs Rank #1
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
