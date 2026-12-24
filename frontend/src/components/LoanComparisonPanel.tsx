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
      <div className="rounded-2xl border border-[#1E4D3B]/25 bg-[#E7F2EC]/75 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1E4D3B]" />
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#1E4D3B]">
                Zero Paid-Placement Policy
              </h2>
              <p className="mt-1 max-w-4xl text-xs leading-relaxed text-[#2D4A3C]">
                {zero_paid_placement_policy}
              </p>
            </div>
          </div>
          <span className="rounded-full border border-[#1E4D3B]/25 bg-white px-3 py-1 text-[11px] font-medium text-[#1E4D3B] tabular-nums">
            {ranked_loans.length} offers ranked
          </span>
        </div>
      </div>

      <div className="ledger-card p-5">
        <div>
          <h3 className="font-serif text-lg font-semibold text-[#231811]">
            Commission-Free Loan Comparison
          </h3>
          <p className="mt-0.5 text-xs text-[#5E4B3B]">
            Principal: <span className="font-semibold text-[#231811] tabular-nums">{formatInrCompact(analysis.loan_amount_inr)}</span> · Tenure: up to <span className="font-semibold text-[#231811] tabular-nums">{analysis.tenure_years} yrs</span> · Sorted strictly ascending by <span className="font-semibold text-[#1E4D3B]">Total Lifetime Repayment</span>.
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#705236]/20 text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
                <th className="py-2.5 pr-2">Rank</th>
                <th className="py-2.5 px-2">Lender &amp; Terms</th>
                <th className="py-2.5 px-2 text-right">Rate</th>
                <th className="py-2.5 px-2 text-right">Fee</th>
                <th className="py-2.5 px-2">Moratorium</th>
                <th className="py-2.5 px-2 text-right">Morat. Int.</th>
                <th className="py-2.5 px-2 text-right">Monthly EMI</th>
                <th className="py-2.5 px-2 text-right">Lifetime Total</th>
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
                    className={`cursor-pointer border-b border-[#705236]/10 align-top tc-transition ${
                      isSelected ? "bg-[#E7F2EC]/75" : "hover:bg-[#F5EFE4]/70"
                    }`}
                  >
                    <td className="py-3 pr-2 tabular-nums">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                          item.is_best_value
                            ? "bg-[#1E4D3B] text-[#FDF8EE]"
                            : "border border-[#705236]/25 bg-white text-[#493829]"
                        }`}
                      >
                        {item.rank}
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-[#231811]">{item.product.lender_name}</span>
                        {isSelected && (
                          <span className="rounded-full border border-[#1E4D3B]/35 bg-white px-2 py-0.5 text-[10px] font-medium text-[#1E4D3B]">
                            Active
                          </span>
                        )}
                        {item.product.currency_code !== "INR" && (
                          <span className="rounded-full border border-[#A67322]/32 bg-[#FBF1DE] px-2 py-0.5 text-[10px] font-medium text-[#7A4F12]">
                            {item.product.currency_code}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#5E4B3B]">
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
                    <td className="py-3 px-2 text-right font-semibold text-[#231811] tabular-nums whitespace-nowrap">
                      {item.product.base_interest_rate_pct.toFixed(2)}%
                    </td>
                    <td className="py-3 px-2 text-right text-[#5E4B3B] tabular-nums whitespace-nowrap">
                      {formatInrCompact(item.processing_fee_inr)}
                    </td>
                    <td className="py-3 px-2 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${
                          item.product.moratorium_interest_mode === "simple"
                            ? "border-[#1A4D38]/28 bg-[#E7F2EC] text-[#1A4D38]"
                            : "border-[#A67322]/32 bg-[#FBF1DE] text-[#7A4F12]"
                        }`}
                      >
                        {item.product.moratorium_interest_mode}
                      </span>
                      <p className="mt-0.5 text-[10px] text-[#7D6B5A] tabular-nums">
                        {item.moratorium_total_months} mo ({item.product.moratorium_grace_months}m grace)
                      </p>
                    </td>
                    <td className="py-3 px-2 text-right text-[#493829] tabular-nums whitespace-nowrap">
                      {formatInrCompact(item.moratorium_interest_inr)}
                    </td>
                    <td className="py-3 px-2 text-right font-semibold text-[#231811] tabular-nums whitespace-nowrap">
                      {formatInrFull(item.monthly_emi_inr)}
                    </td>
                    <td className="py-3 px-2 text-right font-bold text-[#1E4D3B] tabular-nums whitespace-nowrap">
                      {formatInrCompact(item.total_lifetime_repayment_inr)}
                    </td>
                    <td className="py-3 pl-2 text-right tabular-nums whitespace-nowrap">
                      {item.is_best_value ? (
                        <span className="font-semibold text-[#1A4D38]">Lowest</span>
                      ) : (
                        <span className="text-[#7C2323]">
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

        <div className="mt-4 rounded-xl border border-[#705236]/15 bg-[#F5EFE4]/80 px-4 py-2.5 text-[11px] leading-relaxed text-[#5E4B3B]">
          <strong className="text-[#231811]">Why headline rate isn&apos;t enough:</strong>{" "}
          A slightly lower rate with a longer grace period or monthly compounding moratorium can cost lakhs more over the lifetime of the loan.{" "}
          {selected_loan.fx_exposure_note && (
            <span className="font-medium text-[#7A4F12]">{selected_loan.fx_exposure_note}</span>
          )}
        </div>
      </div>

      {/* Quarantined Sponsored Drawer */}
      <div className="ledger-card border-dashed border-[#8C5E35]/35">
        <button
          type="button"
          onClick={() => setShowSponsored((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-[#8C5E35]" />
            <span className="text-xs font-semibold text-[#493829]">
              Sponsored / Partner Offers — Excluded from Ranking ({sponsored_loans.length})
            </span>
            <span className="rounded-full border border-[#A67322]/32 bg-[#FBF1DE] px-2 py-0.5 text-[10px] font-medium text-[#7A4F12]">
              Quarantined
            </span>
          </div>
          {showSponsored ? (
            <ChevronUp className="h-4 w-4 text-[#8C5E35]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#8C5E35]" />
          )}
        </button>

        {showSponsored && (
          <div className="border-t border-[#705236]/15 px-5 py-4 space-y-3">
            {sponsored_loans.map((s) => (
              <div
                key={s.product.id}
                className="rounded-xl border border-[#A67322]/30 bg-[#FBF1DE]/65 p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#231811]">
                      {s.product.lender_name} — {s.product.product_name}
                    </p>
                    <p className="mt-1 text-[11px] text-[#7A4F12]">
                      {s.product.sponsorship_disclosure}
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-bold text-[#231811]">
                      {formatInrCompact(s.total_lifetime_repayment_inr)}
                    </p>
                    <p className="text-[11px] text-[#7C2323]">
                      +{formatInrCompact(s.difference_vs_cheapest_inr)} vs #1
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
