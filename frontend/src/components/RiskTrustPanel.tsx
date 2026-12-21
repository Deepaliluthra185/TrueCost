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
      {/* Deterministic Overall Score Banner */}
      <div className={`rounded-lg border p-5 ${overallStyle.bg} ${overallStyle.border}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${overallStyle.dot}`} />
              <span className={`text-xs font-semibold uppercase tracking-wider ${overallStyle.fg}`}>
                Deterministic Loan Risk Score — {risk_assessment.overall_level} ({overallStyle.label})
              </span>
            </div>
            <h2 className="mt-2 font-serif text-2xl font-medium text-slate-900">
              {risk_assessment.headline}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
              {risk_assessment.summary}
            </p>
            {risk_assessment.guardrail_triggered && (
              <div className="mt-3 flex items-start gap-2 rounded border border-[#8F2D2D]/30 bg-white/80 px-3 py-2 text-xs text-[#8F2D2D]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{risk_assessment.guardrail_triggered}</span>
              </div>
            )}
          </div>

          <div className="rounded-md border border-slate-900/10 bg-white/85 px-5 py-3 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Composite Score
            </p>
            <p className={`mt-1 text-3xl font-semibold tabular-nums ${overallStyle.fg}`}>
              {risk_assessment.overall_score}
              <span className="text-sm font-normal text-slate-400">/100</span>
            </p>
            <p className="mt-0.5 text-[10px] text-slate-500">Rule-based · Zero LLM math</p>
          </div>
        </div>
      </div>

      {/* Factor Breakdown Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {risk_assessment.factors.map((f) => {
          const st = getRiskStyles(f.status);
          return (
            <div key={f.key} className="ledger-card flex flex-col rounded-lg p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 tabular-nums">
                    Weight: {f.weight_pct.toFixed(0)}%
                  </span>
                  <h3 className="mt-0.5 text-sm font-semibold text-slate-900">{f.label}</h3>
                </div>
                <span
                  className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${st.bg} ${st.fg} ${st.border}`}
                >
                  {f.status}
                </span>
              </div>

              <div className="mt-3 flex items-baseline justify-between border-b border-slate-900/10 pb-2.5">
                <span className="text-2xl font-semibold text-slate-900 tabular-nums">
                  {f.raw_metric_label}
                </span>
                <span className="text-xs text-slate-500 tabular-nums">
                  Sub-score: {f.score_0_to_100}/100
                </span>
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full tc-transition"
                  style={{
                    width: `${Math.min(100, Math.max(0, f.score_0_to_100))}%`,
                    backgroundColor:
                      f.status === "Green"
                        ? "#1E6B52"
                        : f.status === "Yellow"
                        ? "#9A6B16"
                        : "#8F2D2D",
                  }}
                />
              </div>

              <p className="mt-3 flex-1 text-xs leading-relaxed text-slate-600">{f.reasoning}</p>

              <div className="mt-4 pt-3 border-t border-slate-900/5">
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

      {/* Audit & Trust Layer Citation Ledger */}
      <div className="ledger-card rounded-lg p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#1B4332]" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
            Active Calculation Citations &amp; Audit Ledger
          </h3>
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          Every figure in your active analysis traces back to an institutional source domain, timestamp, and confidence tier. Seeded reference values are marked explicitly so you can verify live term changes before committing.
        </p>

        <div className="mt-3 divide-y divide-slate-900/5">
          {citations.map((c) => (
            <div
              key={`${c.label}-${c.source_url}`}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
            >
              <div>
                <span className="font-medium text-slate-900">{c.label}</span>
                <span className="mx-2 text-slate-300">·</span>
                <span className="text-slate-600">{c.source_name}</span>
              </div>
              <div className="flex items-center gap-3 tabular-nums">
                <span className="rounded border border-slate-900/10 bg-[#F6F7F5] px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                  {c.confidence_level}
                </span>
                <span className="text-[11px] text-slate-500">{c.last_updated}</span>
                <a
                  href={c.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1B4332] hover:underline"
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
