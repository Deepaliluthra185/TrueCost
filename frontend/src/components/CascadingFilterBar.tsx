"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, PenLine, Search, X } from "lucide-react";
import {
  countryFlagLabel,
  DEGREE_LEVELS,
  FIELD_CATEGORIES,
  formatInrCompact,
  formatLocalCompact,
} from "@/lib/format";
import type {
  CountryRecord,
  CustomProgramInput,
  DegreeLevel,
  FieldCategory,
  LenderType,
  ProgramRecord,
} from "@/lib/types";

interface CascadingFilterBarProps {
  countries: CountryRecord[];
  programs: ProgramRecord[];
  selectedCountry: string;
  selectedDegree: DegreeLevel | "ALL";
  selectedField: FieldCategory | "ALL";
  selectedProgramId: string | null;
  isCustomMode: boolean;
  customProgram: CustomProgramInput;
  loanAmountInr: number;
  tenureYears: number;
  lenderTypeFilter: LenderType | "ALL";
  onChangeCountry: (code: string) => void;
  onChangeDegree: (deg: DegreeLevel | "ALL") => void;
  onChangeField: (field: FieldCategory | "ALL") => void;
  onSelectProgram: (id: string) => void;
  onToggleCustomMode: (enabled: boolean) => void;
  onChangeCustomProgram: (next: CustomProgramInput) => void;
  onChangeLoanAmount: (inr: number) => void;
  onChangeTenure: (years: number) => void;
  onChangeLenderType: (t: LenderType | "ALL") => void;
}

const LENDER_TYPES: (LenderType | "ALL")[] = [
  "ALL",
  "Public Bank",
  "Private Bank",
  "NBFC",
  "International Lender",
];

export function CascadingFilterBar({
  countries,
  programs,
  selectedCountry,
  selectedDegree,
  selectedField,
  selectedProgramId,
  isCustomMode,
  customProgram,
  loanAmountInr,
  tenureYears,
  lenderTypeFilter,
  onChangeCountry,
  onChangeDegree,
  onChangeField,
  onSelectProgram,
  onToggleCustomMode,
  onChangeCustomProgram,
  onChangeLoanAmount,
  onChangeTenure,
  onChangeLenderType,
}: CascadingFilterBarProps) {
  const [comboOpen, setComboOpen] = useState(false);
  const [query, setQuery] = useState("");
  const comboRef = useRef<HTMLDivElement>(null);

  const country = countries.find((c) => c.code === selectedCountry);
  const sym = country?.currency_symbol || "$";

  // Close searchable combobox on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (comboRef.current && !comboRef.current.contains(e.target as Node)) {
        setComboOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const countryPrograms = useMemo(
    () => programs.filter((p) => p.country_code === selectedCountry),
    [programs, selectedCountry]
  );

  // Programs matching Degree + Field cascade
  const filteredPrograms = useMemo(() => {
    return countryPrograms.filter((p) => {
      const degOk = selectedDegree === "ALL" || p.degree_level === selectedDegree;
      const fldOk = selectedField === "ALL" || p.field_category === selectedField;
      return degOk && fldOk;
    });
  }, [countryPrograms, selectedDegree, selectedField]);

  // Further narrow inside searchable combobox
  const searchedPrograms = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = filteredPrograms.length > 0 ? filteredPrograms : countryPrograms;
    if (!q) return pool;
    return pool.filter(
      (p) =>
        p.university_name.toLowerCase().includes(q) ||
        p.course_name.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.field_category.toLowerCase().includes(q)
    );
  }, [filteredPrograms, countryPrograms, query]);

  const activeProgram = useMemo(
    () => programs.find((p) => p.id === selectedProgramId) || null,
    [programs, selectedProgramId]
  );

  const comboLabel = isCustomMode
    ? `Custom: ${customProgram.university_name || "Enter manually"}`
    : activeProgram
    ? `${activeProgram.university_name} — ${activeProgram.course_name}`
    : "Select a university & program...";

  // Available counts per degree inside selected country so users see coverage transparently
  const countForDegree = (deg: DegreeLevel) =>
    countryPrograms.filter((p) => p.degree_level === deg).length;

  return (
    <section className="ledger-surface p-5 sm:p-6 space-y-5">
      {/* 4-Step Cascading Filter Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Step 1: Country */}
        <div className="lg:col-span-3">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            1. Country
          </label>
          <select
            value={selectedCountry}
            onChange={(e) => onChangeCountry(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-900/12 bg-white/90 px-3 py-2.5 text-xs font-medium text-slate-900 outline-none tc-transition focus:border-[#1B4332]"
          >
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                [{countryFlagLabel(c.code)}] {c.name} ({c.currency_code})
              </option>
            ))}
          </select>
        </div>

        {/* Step 2: Degree Level Segmented Control */}
        <div className="lg:col-span-5">
          <div className="flex items-center justify-between">
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              2. Degree Level
            </label>
            {selectedDegree !== "ALL" && (
              <button
                type="button"
                onClick={() => onChangeDegree("ALL")}
                className="text-[10px] font-medium text-[#0F4C5C] hover:underline"
              >
                Show all
              </button>
            )}
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl border border-slate-900/12 bg-slate-100/70 p-1 sm:grid-cols-4">
            {DEGREE_LEVELS.map((deg) => {
              const active = selectedDegree === deg;
              const cnt = countForDegree(deg);
              return (
                <button
                  key={deg}
                  type="button"
                  onClick={() => onChangeDegree(active ? "ALL" : deg)}
                  className={`rounded-lg px-2 py-1.5 text-[11px] font-medium tc-transition whitespace-nowrap ${
                    active
                      ? "bg-[#1B4332] text-white shadow-sm"
                      : "text-slate-600 hover:bg-white/80 hover:text-slate-900"
                  }`}
                  title={`${cnt} seeded program${cnt === 1 ? "" : "s"} in ${selectedCountry}`}
                >
                  {deg === "Diploma / Other" ? "Diploma" : deg}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: Field / Discipline */}
        <div className="lg:col-span-4">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            3. Field / Discipline
          </label>
          <select
            value={selectedField}
            onChange={(e) => onChangeField(e.target.value as FieldCategory | "ALL")}
            className="mt-1.5 w-full rounded-xl border border-slate-900/12 bg-white/90 px-3 py-2.5 text-xs font-medium text-slate-900 outline-none tc-transition focus:border-[#1B4332]"
          >
            <option value="ALL">All Disciplines (STEM &amp; Non-STEM)</option>
            {FIELD_CATEGORIES.map((field) => (
              <option key={field} value={field}>
                {field}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Step 4: Searchable University & Program Combobox + Financing Row */}
      <div className="grid grid-cols-1 gap-4 border-t border-slate-900/8 pt-4 lg:grid-cols-12">
        <div className="relative lg:col-span-6" ref={comboRef}>
          <div className="flex items-center justify-between">
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              4. University &amp; Program
            </label>
            <span className="text-[10px] text-slate-400 tabular-nums">
              {filteredPrograms.length > 0
                ? `${filteredPrograms.length} match${filteredPrograms.length === 1 ? "" : "es"}`
                : `Showing all ${countryPrograms.length} in ${selectedCountry}`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setComboOpen((v) => !v)}
            className="mt-1.5 flex w-full items-center justify-between gap-2 rounded-xl border border-slate-900/12 bg-white/90 px-3 py-2.5 text-left text-xs font-medium text-slate-900 tc-transition hover:border-[#1B4332]/40 focus:border-[#1B4332]"
          >
            <span className="truncate">{comboLabel}</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
          </button>

          {comboOpen && (
            <div className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-2xl border border-slate-900/15 bg-white shadow-lg">
              <div className="flex items-center gap-2 border-b border-slate-900/10 px-3 py-2">
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search university, city, or course..."
                  className="w-full bg-transparent text-xs text-slate-900 outline-none placeholder:text-slate-400"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="max-h-64 overflow-y-auto py-1">
                {filteredPrograms.length === 0 && (
                  <p className="px-3 py-1.5 text-[11px] text-[#8C6112] bg-[#FAF5E8]/70">
                    No exact match for that degree/field in {selectedCountry} yet — showing other programs below or enter manually.
                  </p>
                )}
                {searchedPrograms.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-slate-500">
                    No programs matched &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  searchedPrograms.map((p) => {
                    const selected = !isCustomMode && p.id === selectedProgramId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onToggleCustomMode(false);
                          onSelectProgram(p.id);
                          setComboOpen(false);
                          setQuery("");
                        }}
                        className={`flex w-full items-start justify-between gap-3 px-3.5 py-2.5 text-left text-xs tc-transition ${
                          selected ? "bg-[#ECF5F1]/75" : "hover:bg-[#F5F6F3]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#1B4332]" />}
                            <span className="truncate font-semibold text-slate-900">
                              {p.university_name}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-slate-600">
                            {p.course_name} · {p.city}
                          </p>
                        </div>
                        <div className="shrink-0 text-right tabular-nums">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                            {p.degree_level}
                          </span>
                          <p className="mt-0.5 text-[10px] text-slate-500">
                            {formatLocalCompact(p.tuition_total_local, sym)} tuition · {p.duration_months}m
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="border-t border-slate-900/10 bg-[#F5F6F3] p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onToggleCustomMode(true);
                    setComboOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#1B4332] tc-transition hover:bg-white"
                >
                  <PenLine className="h-3.5 w-3.5" />
                  <span>Custom / Enter Manually (school not listed)</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Loan Principal (INR)
          </label>
          <div className="mt-1.5 flex items-center rounded-xl border border-slate-900/12 bg-white/90 px-3 py-2 focus-within:border-[#1B4332]">
            <span className="text-xs text-slate-400">₹</span>
            <input
              type="number"
              min={0}
              max={30000000}
              step={100000}
              value={loanAmountInr}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isNaN(v) && v >= 0) onChangeLoanAmount(v);
              }}
              className="w-full bg-transparent pl-1 text-xs font-medium text-slate-900 tabular-nums outline-none"
            />
          </div>
          <p className="mt-0.5 text-[10px] text-slate-400 tabular-nums">
            {formatInrCompact(loanAmountInr)}
          </p>
        </div>

        <div className="lg:col-span-2">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Repayment Tenure
          </label>
          <select
            value={tenureYears}
            onChange={(e) => onChangeTenure(Number(e.target.value))}
            className="mt-1.5 w-full rounded-xl border border-slate-900/12 bg-white/90 px-3 py-2.5 text-xs font-medium text-slate-900 tabular-nums outline-none focus:border-[#1B4332]"
          >
            {[5, 7, 8, 10, 12, 15].map((y) => (
              <option key={y} value={y}>
                {y} yrs ({y * 12} EMIs)
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Lender Type
          </label>
          <select
            value={lenderTypeFilter}
            onChange={(e) => onChangeLenderType(e.target.value as LenderType | "ALL")}
            className="mt-1.5 w-full rounded-xl border border-slate-900/12 bg-white/90 px-3 py-2.5 text-xs font-medium text-slate-900 outline-none focus:border-[#1B4332]"
          >
            {LENDER_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === "ALL" ? "All Lenders" : t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Inline Manual Custom Program Panel */}
      {isCustomMode && (
        <div className="rounded-xl border border-[#1B4332]/20 bg-[#ECF5F1]/45 p-4 space-y-3 tc-panel-enter">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-[#1B4332]">
                Custom University &amp; Program Entry ({country?.name || selectedCountry})
              </h3>
              <p className="text-[11px] text-slate-600">
                Enter figures in {country?.currency_code || "local currency"} ({sym}). The exact same deterministic engine &amp; sanity guards run live.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggleCustomMode(false)}
              className="text-[11px] font-medium text-slate-600 hover:text-slate-900"
            >
              Switch back to catalog
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              value={customProgram.university_name}
              onChange={(e) =>
                onChangeCustomProgram({ ...customProgram, university_name: e.target.value })
              }
              placeholder="University name"
              className="rounded-lg border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#1B4332]"
            />
            <input
              value={customProgram.course_name}
              onChange={(e) =>
                onChangeCustomProgram({ ...customProgram, course_name: e.target.value })
              }
              placeholder="Course name"
              className="rounded-lg border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#1B4332]"
            />
            <input
              value={customProgram.city}
              onChange={(e) =>
                onChangeCustomProgram({ ...customProgram, city: e.target.value })
              }
              placeholder="City"
              className="rounded-lg border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#1B4332]"
            />
            <label className="flex items-center gap-2 rounded-lg border border-slate-900/10 bg-white px-2.5 py-1.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={customProgram.is_stem}
                onChange={(e) =>
                  onChangeCustomProgram({ ...customProgram, is_stem: e.target.checked })
                }
              />
              <span>STEM-designated (OPT ext.)</span>
            </label>

            <div>
              <span className="text-[10px] text-slate-500">Duration (months)</span>
              <input
                type="number"
                min={6}
                max={60}
                value={customProgram.duration_months}
                onChange={(e) =>
                  onChangeCustomProgram({
                    ...customProgram,
                    duration_months: Math.max(6, Number(e.target.value) || 12),
                  })
                }
                className="mt-0.5 w-full rounded-lg border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs tabular-nums outline-none"
              />
            </div>
            <div>
              <span className="text-[10px] text-slate-500">Total Tuition ({sym})</span>
              <input
                type="number"
                min={0}
                value={customProgram.tuition_total_local}
                onChange={(e) =>
                  onChangeCustomProgram({
                    ...customProgram,
                    tuition_total_local: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="mt-0.5 w-full rounded-lg border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs tabular-nums outline-none"
              />
            </div>
            <div>
              <span className="text-[10px] text-slate-500">Monthly Living ({sym})</span>
              <input
                type="number"
                min={0}
                value={customProgram.living_monthly_local}
                onChange={(e) =>
                  onChangeCustomProgram({
                    ...customProgram,
                    living_monthly_local: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="mt-0.5 w-full rounded-lg border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs tabular-nums outline-none"
              />
            </div>
            <div>
              <span className="text-[10px] text-slate-500">Expected Median Salary/yr ({sym})</span>
              <input
                type="number"
                min={1000}
                value={customProgram.salary_likely_local}
                onChange={(e) => {
                  const med = Math.max(1000, Number(e.target.value) || 1000);
                  onChangeCustomProgram({
                    ...customProgram,
                    salary_likely_local: med,
                    salary_worst_local: Math.round(med * 0.78),
                    salary_best_local: Math.round(med * 1.25),
                  });
                }}
                className="mt-0.5 w-full rounded-lg border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs tabular-nums outline-none"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
