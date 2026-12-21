"use client";

import { ExternalLink, ShieldCheck, X } from "lucide-react";
import { CAMPUS_PHOTO_CREDITS } from "@/lib/format";
import type { CitationItem } from "@/lib/types";

interface SourcesModalProps {
  open: boolean;
  onClose: () => void;
  citations: CitationItem[];
  countryCode?: string;
}

export function SourcesModal({
  open,
  onClose,
  citations,
  countryCode,
}: SourcesModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-sm">
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-900/15 bg-white p-6 shadow-xl tc-panel-enter">
        <div className="flex items-start justify-between gap-4 border-b border-slate-900/10 pb-4">
          <div>
            <div className="flex items-center gap-2 text-[#1B4332]">
              <ShieldCheck className="h-4 w-4" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">
                Sources &amp; Methodology
              </span>
            </div>
            <h2 className="mt-1 font-serif text-xl font-medium text-slate-900">
              Data Provenance &amp; Calculation Rules
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-900/10 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            aria-label="Close sources modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs text-slate-600 leading-relaxed">
          <div className="rounded-xl border border-slate-900/10 bg-[#F5F6F3] p-4">
            <p className="font-semibold text-slate-900">Verification Posture</p>
            <p className="mt-1">
              Initial reference figures are labeled{" "}
              <span className="font-medium text-slate-800">
                Seeded Reference — Verify Before Production
              </span>
              . All URLs point directly to official university bursar schedules, national
              statistics offices, immigration ministries, and published bank schedules.
            </p>
          </div>

          <div className="rounded-xl border border-slate-900/10 bg-[#F5F6F3] p-4 space-y-1.5">
            <p className="font-semibold text-slate-900">Deterministic Financial Math</p>
            <p>
              <strong>Payback Years:</strong>{" "}
              <code className="rounded bg-white px-1.5 py-0.5 text-[11px]">
                (Equity Upfront + Lifetime Loan Repayment) ÷ Annual Net Disposable Surplus
              </code>
              , where net disposable surplus equals post-tax take-home pay minus essential
              city living costs (never raw gross salary).
            </p>
            <p>
              <strong>Moratorium Interest:</strong> Modeled across equal 6-month staged
              tuition disbursements. Simple vs. compound rules follow each lender&apos;s
              published schedule.
            </p>
            <p>
              <strong>Zero Paid-Placement Policy:</strong> Loans are ranked strictly
              ascending by total lifetime repayment in INR. Sponsored disclosures are
              quarantined in a separate drawer.
            </p>
          </div>

          {citations.length > 0 && (
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Active Program Citations
              </h3>
              <div className="mt-2 divide-y divide-slate-900/5 rounded-xl border border-slate-900/10">
                {citations.map((c) => (
                  <div
                    key={`${c.label}-${c.source_url}`}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{c.label}</p>
                      <p className="text-[11px] text-slate-500">
                        {c.source_name} · {c.confidence_level} · {c.last_updated}
                      </p>
                    </div>
                    <a
                      href={c.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1B4332] hover:underline"
                    >
                      Official link <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {countryCode && CAMPUS_PHOTO_CREDITS[countryCode] && (
            <div className="text-[11px] text-slate-500">
              <strong className="text-slate-700">Reference Campus Photography:</strong>{" "}
              {CAMPUS_PHOTO_CREDITS[countryCode]} (local cached copy with fallback).
            </div>
          )}

          <p className="border-t border-slate-900/10 pt-3 text-[11px] text-slate-500">
            Educational guidance only — not licensed financial, legal, or immigration advice.
          </p>
        </div>
      </div>
    </div>
  );
}
