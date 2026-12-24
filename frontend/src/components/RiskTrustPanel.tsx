"use client";

import { AlertTriangle, ExternalLink, ShieldCheck } from "lucide-react";
import { getRiskStyles } from "@/lib/format";
import type { AnalyzeResponse } from "@/lib/types";
import { ProvenanceBadge } from "./ProvenanceBadge";

interface RiskTrustPanelProps {
  analysis: AnalyzeResponse;
}

export function RiskTrustPanel({ analysis }: RiskTrustPanelProps) {
  const { risk_assessment, citations } = analysis;
  const overallStyle = getRiskStyles(risk_assessment.overall_level);

  return (
    <div className="tc-panel-enter space-y-5">
      <div className={`rounded-2xl border p-5 ${overallStyle.bg} ${overallStyle.border}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${overallStyle.dot}`} />
              <span className={`text-xs font-semibold uppercase tracking-wider ${overallStyle.fg}`}>
                Deterministic Loan Risk Score — {risk_assessment.overall_level} ({overallStyle.label})
              </span>
            </div>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-[#231811]">
              {risk_assessment.headline}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#493829]">
              {risk_assessment.summary}
            </p>
            {risk_assessment.guardrail_triggered && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#993333]/30 bg-white/80 px-3 py-2 text-xs text-[#7C2323]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{risk_assessment.guardrail_triggered}</span>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#705236]/20 bg-[#FFFCF5]/90 px-5 py-3 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7D6B5A]">
              Composite Score
            </p>
            <p className={`mt-1 text-3xl font-bold tabular-nums ${overallStyle.fg}`}>
              {risk_assessment.overall_score}
              <span className="text-sm font-normal text-[#7D6B5A]">/100</span>
            </p>
            <p className="mt-0.5 text-[10px] text-[#7D6B5A]">Rule-based · Zero LLM math</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {risk_assessment.factors.map((f) => {
          const st = getRiskStyles(f.status);
          return (
            <div key={f.key} className="ledger-card brand-card-hover flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35] tabular-nums">
                    Weight: {f.weight_pct.toFixed(0)}%
                  </span>
                  <h3 className="mt-0.5 text-sm font-bold text-[#231811]">{f.label}</h3>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${st.bg} ${st.fg} ${st.border}`}
                >
                  {f.status}
                </span>
              </div>

              <div className="mt-3 flex items-baseline justify-between border-b border-[#705236]/15 pb-2.5">
                <span className="text-2xl font-bold text-[#231811] tabular-nums">
                  {f.raw_metric_label}
                </span>
                <span className="text-xs text-[#5E4B3B] tabular-nums">
                  {f.score_0_to_100}/100
                </span>
              </div>

              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE7D8]">
                <div
                  className="h-full rounded-full tc-transition"
                  style={{
                    width: `${Math.min(100, Math.max(0, f.score_0_to_100))}%`,
                    backgroundColor:
                      f.status === "Green"
                        ? "#1E6B4B"
                        : f.status === "Yellow"
                        ? "#B8821E"
                        : "#9E2A2B",
                  }}
                />
              </div>

              <p className="mt-3 flex-1 text-xs leading-relaxed text-[#5E4B3B]">{f.reasoning}</p>

              <div className="mt-4 border-t border-[#705236]/15 pt-3">
                <ProvenanceBadge
                  sourceName={f.source_name}
                  sourceUrl={f.source_url}
                  lastUpdated={f.last_updated}
                  confidenceLevel={f.confidence_level}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="ledger-card p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#1E4D3B]" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#231811]">
            Active Calculation Citations &amp; Audit Ledger
          </h3>
        </div>

        <div className="mt-3 divide-y divide-[#705236]/10">
          {citations.map((c) => (
            <div
              key={`${c.label}-${c.source_url}`}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
            >
              <div>
                <span className="font-semibold text-[#231811]">{c.label}</span>
                <span className="mx-2 text-[#C8BBA4]">·</span>
                <span className="text-[#5E4B3B]">{c.source_name}</span>
              </div>
              <div className="flex items-center gap-3 tabular-nums">
                <span className="rounded-full border border-[#705236]/18 bg-[#EFE7D8] px-2 py-0.5 text-[10px] font-medium text-[#5E4B3B]">
                  {c.confidence_level}
                </span>
                <span className="text-[11px] text-[#7D6B5A]">{c.last_updated}</span>
                <a
                  href={c.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4D3B] hover:underline"
                >
                  <span>Source</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
