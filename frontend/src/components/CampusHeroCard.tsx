"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ExternalLink, Info, MapPin } from "lucide-react";
import type { AnalyzeResponse } from "@/lib/types";

interface CampusHeroCardProps {
  analysis: AnalyzeResponse;
  onOpenSources: () => void;
}

function ArchitecturalFallback({
  universityName,
  city,
  countryName,
}: {
  universityName: string;
  city: string;
  countryName: string;
}) {
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#EDF2EE] via-[#E9EFF1] to-[#E5EAE7] p-5">
      {/* Subtle inline architectural line art */}
      <svg
        viewBox="0 0 360 180"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-36 w-full opacity-25 text-[#1B4332]"
        fill="none"
        aria-hidden="true"
      >
        <path d="M0 165 H360" stroke="currentColor" strokeWidth="1" />
        <path d="M35 165 V95 L80 68 L125 95 V165" stroke="currentColor" strokeWidth="1.2" />
        <path d="M52 165 V112 M68 165 V112 M92 165 V112 M108 165 V112" stroke="currentColor" strokeWidth="0.9" />
        <rect x="145" y="55" width="90" height="110" stroke="currentColor" strokeWidth="1.2" />
        <path d="M165 55 V40 H215 V55" stroke="currentColor" strokeWidth="1.1" />
        <path d="M190 24 V40" stroke="currentColor" strokeWidth="1.1" />
        {[76, 98, 120, 142].map((y) => (
          <g key={y}>
            <rect x="160" y={y} width="12" height="14" stroke="currentColor" strokeWidth="0.8" />
            <rect x="184" y={y} width="12" height="14" stroke="currentColor" strokeWidth="0.8" />
            <rect x="208" y={y} width="12" height="14" stroke="currentColor" strokeWidth="0.8" />
          </g>
        ))}
        <path d="M250 165 V105 H325 V165" stroke="currentColor" strokeWidth="1.2" />
        <path d="M268 105 V86 H307 V105" stroke="currentColor" strokeWidth="1" />
        <path d="M270 125 H305 M270 142 H305" stroke="currentColor" strokeWidth="0.8" />
      </svg>

      <div className="relative z-10">
        <span className="inline-block rounded-full border border-[#1B4332]/20 bg-white/75 px-2.5 py-0.5 text-[10px] font-medium text-[#1B4332]">
          {city}, {countryName}
        </span>
      </div>
      <div className="relative z-10">
        <p className="font-serif text-base font-medium leading-snug text-slate-800">
          {universityName}
        </p>
        <p className="mt-0.5 text-[10px] text-slate-500">
          Architectural placeholder (no mismatched photo shown)
        </p>
      </div>
    </div>
  );
}

export function CampusHeroCard({ analysis, onOpenSources }: CampusHeroCardProps) {
  const { program, country, warnings } = analysis;
  // Strict per-university photo hygiene: only display a photo if attached to THIS exact program ID
  const exactPhoto = program.campus_image_path || null;
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [exactPhoto, program.id]);

  const visaFactor = analysis.risk_assessment.factors.find((f) => f.key === "work_visa");

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-slate-900/10 bg-white/85">
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="relative h-48 w-full overflow-hidden md:col-span-5 md:h-auto md:min-h-[205px]">
            {exactPhoto && !imgFailed ? (
              <>
                <img
                  src={exactPhoto}
                  alt={program.university_name}
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover object-center"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/70 via-slate-950/30 to-transparent px-3.5 py-2">
                  <p className="text-[10px] text-white/95">
                    {program.campus_image_credit || `${program.university_name} — Wikimedia Commons`}
                  </p>
                </div>
              </>
            ) : (
              <ArchitecturalFallback
                universityName={program.university_name}
                city={program.city}
                countryName={country.name}
              />
            )}
          </div>

          <div className="flex flex-col justify-between p-5 md:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide">
                <span className="rounded-md bg-[#1B4332]/10 px-2 py-0.5 text-[#1B4332]">
                  {program.degree_level}
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
                  {program.field_category}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 ${
                    program.is_stem
                      ? "bg-[#EDF3F5] text-[#0F4C5C]"
                      : "bg-[#FAF5E8] text-[#8C6112]"
                  }`}
                >
                  {program.is_stem ? "STEM" : "Non-STEM"}
                </span>
              </div>

              <h3 className="mt-2 font-serif text-xl font-medium tracking-tight text-slate-900 sm:text-2xl">
                {program.university_name}
              </h3>
              <p className="mt-0.5 text-sm font-medium text-slate-700">
                {program.course_name}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {program.city}, {country.name}
                </span>
                <span className="tabular-nums">{program.duration_months} months</span>
                <span className="tabular-nums">
                  {visaFactor?.raw_metric_label || `${country.post_study_work_visa_months} mo`} work visa
                </span>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                {program.job_market_outlook_note}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/8 pt-3 text-[11px]">
              <button
                type="button"
                onClick={onOpenSources}
                className="font-medium text-[#0F4C5C] hover:underline"
              >
                Sources &amp; methodology ({program.last_updated})
              </button>
              <a
                href={program.source_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900"
              >
                <span>University fee page</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="space-y-1.5">
          {warnings.map((w) => (
            <div
              key={w.code}
              className={`flex items-start gap-2 rounded-xl border px-3.5 py-2 text-xs ${
                w.severity === "critical"
                  ? "border-[#8F2D2D]/25 bg-[#F9EFEF] text-[#8F2D2D]"
                  : w.severity === "warning"
                  ? "border-[#8C6112]/25 bg-[#FAF5E8] text-[#8C6112]"
                  : "border-[#0F4C5C]/20 bg-[#EDF3F5]/80 text-[#0F4C5C]"
              }`}
            >
              {w.severity === "info" ? (
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              )}
              <span>{w.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
