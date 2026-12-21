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
  Official: "bg-[#ECF5F1] text-[#1E6B52] border-[#1E6B52]/20",
  Government: "bg-[#EDF3F5] text-[#0F4C5C] border-[#0F4C5C]/20",
  "Bank Schedule": "bg-slate-100 text-slate-700 border-slate-900/15",
  "Alumni Verified": "bg-[#ECF5F1] text-[#1E6B52] border-[#1E6B52]/20",
  Estimate: "bg-[#FAF5E8] text-[#8C6112] border-[#8C6112]/25",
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
        className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium tc-transition hover:opacity-85 ${CONFIDENCE_STYLE[confidenceLevel]}`}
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
        <div className="absolute left-0 top-full z-50 mt-1.5 w-72 rounded-md border border-slate-900/15 bg-white p-3 text-left shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Source Provenance
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] text-slate-400 hover:text-slate-700"
            >
              Close
            </button>
          </div>
          <p className="mt-1.5 text-xs font-medium text-slate-900 leading-snug">
            {sourceName}
          </p>
          <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500 tabular-nums">
            <span>{confidenceLevel}</span>
            <span>·</span>
            <span>Updated {lastUpdated}</span>
          </div>
          {verificationStatus && (
            <p className="mt-1.5 rounded border border-slate-900/10 bg-[#F6F7F5] px-2 py-1 text-[10px] text-slate-600">
              {verificationStatus}
            </p>
          )}
          {methodologyNote && (
            <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
              {methodologyNote}
            </p>
          )}
          <a
            href={sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#1B4332] hover:underline"
          >
            <span>Open official source</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}
    </div>
  );
}
