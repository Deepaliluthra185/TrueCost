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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#231811]/45 p-4 backdrop-blur-sm">
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#705236]/25 bg-[#FFFCF5] p-6 shadow-2xl tc-panel-enter">
        <div className="flex items-start justify-between gap-4 border-b border-[#705236]/15 pb-4">
          <div className="flex items-center gap-3">
            <img src="/truecost-mark.png" alt="TrueCost" className="h-9 w-9 object-contain" />
            <div>
              <div className="flex items-center gap-1.5 text-[#1E4D3B]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="text-[10px] font-semibold uppercase tracking-wider">
                  Sources &amp; Methodology
                </span>
              </div>
              <h2 className="font-serif text-xl font-semibold text-[#231811]">
                Data Provenance &amp; Calculation Rules
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#705236]/20 bg-[#EFE7D8]/70 p-1.5 text-[#5E4B3B] hover:bg-[#1E4D3B] hover:text-white"
            aria-label="Close sources modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs text-[#5E4B3B] leading-relaxed">
          <div className="rounded-xl border border-[#705236]/18 bg-[#F5EFE4] p-4">
            <p className="font-semibold text-[#231811]">Verification Posture</p>
            <p className="mt-1">
              Reference figures are labeled{" "}
              <span className="font-semibold text-[#231811]">
                Seeded Reference — Verify Before Production
              </span>
              . All URLs point directly to official university bursar schedules, national
              statistics offices, immigration ministries, and published bank schedules.
            </p>
          </div>

          <div className="rounded-xl border border-[#705236]/18 bg-[#F5EFE4] p-4 space-y-1.5">
            <p className="font-semibold text-[#231811]">Deterministic Financial Math</p>
            <p>
              <strong className="text-[#231811]">Payback Years:</strong>{" "}
              <code className="rounded bg-[#FFFCF5] px-1.5 py-0.5 text-[11px] text-[#1E4D3B]">
                (Equity Upfront + Lifetime Loan Repayment) ÷ Annual Net Disposable Surplus
              </code>
            </p>
            <p>
              <strong className="text-[#231811]">Moratorium Interest:</strong> Equal 6-month staged tuition disbursements; simple vs. compound rules follow lender schedules.
            </p>
            <p>
              <strong className="text-[#231811]">Zero Paid-Placement Policy:</strong> Loans rank strictly ascending by total lifetime repayment. Sponsored disclosures are quarantined separately.
            </p>
          </div>

          {citations.length > 0 && (
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#8C5E35]">
                Active Program Citations
              </h3>
              <div className="mt-2 divide-y divide-[#705236]/15 rounded-xl border border-[#705236]/18 bg-white/70">
                {citations.map((c) => (
                  <div
                    key={`${c.label}-${c.source_url}`}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="font-semibold text-[#231811]">{c.label}</p>
                      <p className="text-[11px] text-[#7D6B5A]">
                        {c.source_name} · {c.confidence_level} · {c.last_updated}
                      </p>
                    </div>
                    <a
                      href={c.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4D3B] hover:underline"
                    >
                      Official link <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {countryCode && CAMPUS_PHOTO_CREDITS[countryCode] && (
            <div className="text-[11px] text-[#7D6B5A]">
              <strong className="text-[#231811]">Campus Photo Credit:</strong>{" "}
              {CAMPUS_PHOTO_CREDITS[countryCode]} (verified local copy).
            </div>
          )}

          <p className="border-t border-[#705236]/15 pt-3 text-[11px] text-[#7D6B5A]">
            Educational guidance only — not licensed financial, legal, or immigration advice.
          </p>
        </div>
      </div>
    </div>
  );
}
