"use client";

import { ExternalLink, Info, ShieldCheck } from "lucide-react";
import { useState } from "react";
import type { ConfidenceLevel } from "@/lib/types";

interface ProvenanceBadgeProps {
  sourceName: string;
  sourceUrl: string;
  lastUpdated: string;
  confidenceLevel: ConfidenceLevel;
  methodologyNote?: string;
  verificationStatus?: string;
  compact?: boolean;
}

const CONFIDENCE_STYLE: Record<ConfidenceLevel, string> = {
  Official: "bg-[#E7F2EC] text-[#1A4D38] border-[#1A4D38]/25",
  Government: "bg-[#EFE7D8] text-[#5E4B3B] border-[#8C5E35]/28",
  "Bank Schedule": "bg-[#F5EFE4] text-[#493829] border-[#705236]/22",
  "Alumni Verified": "bg-[#E7F2EC] text-[#1A4D38] border-[#1A4D38]/25",
  Estimate: "bg-[#FBF1DE] text-[#7A4F12] border-[#A67322]/30",
};

export function ProvenanceBadge({
  sourceName,
  sourceUrl,
  lastUpdated,
  confidenceLevel,
  methodologyNote,
  verificationStatus,
  compact = false,
}: ProvenanceBadgeProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium tc-transition hover:opacity-85 ${CONFIDENCE_STYLE[confidenceLevel]}`}
        title={`View source citation: ${sourceName}`}
      >
        <ShieldCheck className="h-3 w-3 shrink-0" />
        <span>{compact ? confidenceLevel : `${confidenceLevel} · ${lastUpdated}`}</span>
        <Info className="h-2.5 w-2.5 opacity-70 shrink-0" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-72 rounded-2xl border border-[#705236]/25 bg-[#FFFCF5] p-3.5 text-left shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
              Source Provenance
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] text-[#7D6B5A] hover:text-[#231811]"
            >
              Close
            </button>
          </div>
          <p className="mt-1.5 text-xs font-semibold text-[#231811] leading-snug">
            {sourceName}
          </p>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-[#5E4B3B] tabular-nums">
            <span>{confidenceLevel}</span>
            <span>·</span>
            <span>Updated {lastUpdated}</span>
          </div>
          {verificationStatus && (
            <p className="mt-2 rounded-lg border border-[#705236]/15 bg-[#F5EFE4] px-2 py-1 text-[10px] text-[#5E4B3B]">
              {verificationStatus}
            </p>
          )}
          {methodologyNote && (
            <p className="mt-2 text-[11px] leading-relaxed text-[#5E4B3B]">
              {methodologyNote}
            </p>
          )}
          <a
            href={sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4D3B] hover:underline"
          >
            <span>Open official source</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}
    </div>
  );
}
