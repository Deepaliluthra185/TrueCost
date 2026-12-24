"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Cpu,
  GraduationCap,
  HeartPulse,
  Landmark,
  LineChart,
  Pause,
  Play,
  Scale,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  countryFlagLabel,
  FIELD_CATEGORIES,
  formatHomeCurrency,
  formatLocalCompact,
} from "@/lib/format";
import type {
  CatalogResponse,
  CountryRecord,
  FieldCategory,
  OriginRecord,
  ProgramRecord,
} from "@/lib/types";

interface HeroShowcaseProps {
  catalog: CatalogResponse;
  origin: OriginRecord;
  onSelectProgram: (program: ProgramRecord) => void;
  onSelectDiscipline: (field: FieldCategory) => void;
  onStartPlanner: () => void;
}

// 11 exact university-matched Wikimedia Commons campus photos
const FEATURED_IDS = [
  "usa-gatech-mscs",
  "deu-tum-mscs",
  "can-utoronto-meng",
  "gbr-imperial-msc-cs",
  "aus-unimelb-mcs",
  "irl-tcd-msc-ds",
  "usa-uiuc-bs-cs",
  "deu-rwth-msmech",
  "can-ubc-bcom",
  "gbr-oxford-mpp",
  "aus-usyd-health",
];

const DISCIPLINE_ICONS: Record<FieldCategory, React.ComponentType<{ className?: string }>> = {
  "Computer Science & AI": Cpu,
  "Engineering (Other)": Wrench,
  "Data & Analytics": LineChart,
  "MBA & Management": GraduationCap,
  "Finance, Accounting & B.Com / Econ": Landmark,
  "Public Policy & Law": Scale,
  "Health & Biosciences": HeartPulse,
};

export function HeroShowcase({
  catalog,
  origin,
  onSelectProgram,
  onSelectDiscipline,
  onStartPlanner,
}: HeroShowcaseProps) {
  const featuredPrograms = FEATURED_IDS.map((id) =>
    catalog.programs.find((p) => p.id === id)
  ).filter((p): p is ProgramRecord => Boolean(p));

  const [activeIdx, setActiveIdx] = useState(2);
  const [paused, setPaused] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [activeDiscipline, setActiveDiscipline] = useState<FieldCategory>("Computer Science & AI");

  // Smooth automatic rotation every 3.2 seconds (pauses on hover or toggle)
  useEffect(() => {
    if (!autoPlay || paused || featuredPrograms.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % featuredPrograms.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [autoPlay, paused, featuredPrograms.length]);

  const countryFor = (code: string): CountryRecord | undefined =>
    catalog.countries.find((c) => c.code === code);

  const estimateTotalLocal = (p: ProgramRecord) =>
    p.tuition_total_local +
    p.mandatory_fees_local +
    p.health_insurance_annual_local * (p.duration_months / 12) +
    p.living_monthly_local * p.duration_months +
    p.visa_and_flights_local +
    p.housing_deposit_local +
    p.one_time_setup_local;

  const estimateHome = (p: ProgramRecord) => {
    const c = countryFor(p.country_code);
    if (!c) return 0;
    const usdPerLocal = c.inr_per_unit / 84.5;
    return estimateTotalLocal(p) * usdPerLocal * origin.usd_to_home;
  };

  const rotate = (delta: number) => {
    setActiveIdx((prev) => (prev + delta + featuredPrograms.length) % featuredPrograms.length);
  };

  const centerProgram = featuredPrograms[activeIdx] || featuredPrograms[0];
  // Distinct photos for Explore 3-up cards & Bento gallery
  const byId = (id: string) => featuredPrograms.find((p) => p.id === id);
  const exploreCards = [
    byId("usa-uiuc-bs-cs"),
    byId("deu-tum-mscs"),
    byId("gbr-imperial-msc-cs"),
  ].filter((p): p is ProgramRecord => Boolean(p));

  const bentoTor = byId("can-ubc-bcom") || featuredPrograms[2];
  const bentoOxf = byId("gbr-oxford-mpp") || featuredPrograms[3];
  const bentoMel = byId("aus-unimelb-mcs") || featuredPrograms[4];
  const bentoRwth = byId("deu-rwth-msmech") || featuredPrograms[1];

  return (
    <div className="space-y-20 pb-8">
      {/* 1. HERO + SYMMETRIC 11-CAMPUS AUTO-ROTATING ARCHED FAN CAROUSEL */}
      <section className="relative pt-8 pb-6 text-center">
        <div
          aria-hidden="true"
          className="tc-glow-orb pointer-events-none absolute left-1/2 top-16 -z-10 h-[360px] w-[760px] -translate-x-1/2 rounded-full bg-[#1E4D3B]/10 blur-[110px]"
        />
        <Sparkles
          aria-hidden="true"
          className="tc-twinkle pointer-events-none absolute left-[12%] top-16 hidden h-5 w-5 text-[#B88B3A]/70 md:block"
        />
        <Sparkles
          aria-hidden="true"
          className="tc-twinkle pointer-events-none absolute right-[14%] top-28 hidden h-4 w-4 text-[#1E4D3B]/55 md:block"
          style={{ animationDelay: "1.4s" }}
        />

        <div className="tc-panel-enter inline-flex items-center gap-2 rounded-full border border-[#8C5E35]/28 bg-[#FFFCF5]/85 px-4 py-1 text-[11px] font-medium text-[#5E4B3B] shadow-sm">
          <ShieldCheck className="h-3.5 w-3.5 text-[#1E4D3B]" />
          <span>Zero Paid Placement · Source-Cited Education Finance</span>
        </div>

        <div className="tc-panel-enter mx-auto mt-5 flex justify-center">
          <img
            src="/truecost-mark.png"
            alt="TrueCost"
            className="h-14 w-14 object-contain opacity-95 sm:h-16 sm:w-16"
          />
        </div>

        <h1 className="tc-panel-enter mx-auto mt-3 max-w-3xl font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-[#231811] sm:text-5xl lg:text-[56px]">
          Plan Your Real Cost
          <span className="mt-1 block brand-text">Study Abroad</span>
        </h1>

        <p className="tc-panel-enter mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#5E4B3B] sm:text-base">
          Compare verified year-by-year tuition, stay modes, scholarships, and commission-free
          education loans across {catalog.countries.length} destinations—powered by deterministic math and Ved.
        </p>

        {/* Symmetric 7-visible Arched Fan Carousel cycling smoothly through all 11 campuses */}
        <div
          className="relative z-0 isolate mx-auto mt-12 h-[315px] w-full max-w-[1200px] overflow-x-clip sm:h-[345px]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="relative flex h-full items-center justify-center">
            {featuredPrograms.map((p, idx) => {
              const total = featuredPrograms.length;
              let offset = idx - activeIdx;
              if (offset > total / 2) offset -= total;
              if (offset < -total / 2) offset += total;
              const abs = Math.abs(offset);
              const isCenter = offset === 0;
              const hidden = abs > 3;
              const translateX = offset * 156;
              const translateY = abs * abs * 13;
              const rotateDeg = offset * 6.5;
              const scale = isCenter
                ? 1.08
                : abs === 1
                ? 0.92
                : abs === 2
                ? 0.8
                : abs === 3
                ? 0.69
                : 0.55;
              const opacity = hidden ? 0 : isCenter ? 1 : 0.92 - abs * 0.14;
              const zIndex = hidden ? 0 : 20 - abs * 3;
              const c = countryFor(p.country_code);

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => (isCenter ? onSelectProgram(p) : setActiveIdx(idx))}
                  tabIndex={hidden ? -1 : 0}
                  aria-hidden={hidden}
                  className="group absolute w-[200px] overflow-hidden rounded-2xl border text-left transition-all duration-700 ease-out sm:w-[228px]"
                  style={{
                    transform: `translateX(${translateX}px) translateY(${translateY}px) rotate(${rotateDeg}deg) scale(${scale})`,
                    opacity,
                    zIndex,
                    pointerEvents: hidden ? "none" : "auto",
                    borderColor: isCenter
                      ? "rgba(30, 77, 59, 0.78)"
                      : "rgba(112, 82, 54, 0.25)",
                    boxShadow: isCenter
                      ? "0 28px 60px -18px rgba(30, 77, 59, 0.45), 0 0 0 2px rgba(184, 139, 58, 0.42)"
                      : "0 18px 36px -20px rgba(35, 24, 17, 0.35)",
                    background: "#231811",
                  }}
                >
                  <div className="relative h-[225px] w-full overflow-hidden sm:h-[250px]">
                    <img
                      src={p.campus_image_path || ""}
                      alt={p.university_name}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1A120C]/90 via-[#1A120C]/20 to-transparent" />
                    <span className="absolute left-3 top-3 rounded-full border border-[#E6D6BC]/35 bg-[#1A120C]/65 px-2.5 py-0.5 text-[10px] font-semibold text-[#F7F2E8] backdrop-blur-md">
                      {countryFlagLabel(p.country_code)} · {c?.currency_code}
                    </span>
                    <div className="absolute inset-x-3 bottom-3">
                      <p className="truncate text-xs font-semibold text-[#FDFBF7]">
                        {p.university_name}
                      </p>
                      <p className="truncate text-[10px] text-[#E3D5BE]">{p.course_name}</p>
                      {isCenter && (
                        <div className="mt-2 flex items-center justify-between text-[10px]">
                          <span className="font-semibold text-[#E8C87A] tabular-nums">
                            {formatHomeCurrency(
                              estimateHome(p),
                              origin.currency_code,
                              origin.currency_symbol
                            )}
                          </span>
                          <span className="rounded-full border border-[#B88B3A]/45 bg-[#1E4D3B] px-2.5 py-0.5 font-medium text-[#FDF8EE]">
                            Load Plan
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Carousel Controls, Auto-Rotate Toggle & Dot Indicators */}
        <div className="mt-2 flex flex-col items-center gap-3">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => rotate(-1)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#705236]/25 bg-[#FFFCF5] text-[#231811] shadow-sm tc-transition hover:border-[#1E4D3B] hover:bg-[#1E4D3B] hover:text-[#FDF8EE]"
              aria-label="Previous campus"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex -space-x-2">
                {featuredPrograms.slice(0, 4).map((fp) => (
                  <img
                    key={fp.id}
                    src={fp.campus_image_path || ""}
                    alt={fp.university_name}
                    className="h-7 w-7 rounded-full border-2 border-[#F7F2E8] object-cover"
                  />
                ))}
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-[#231811] tabular-nums">
                  {catalog.countries.length} Countries · {catalog.programs.length} Programs
                </p>
                <p className="max-w-[230px] truncate text-[10px] text-[#7D6B5A]">
                  {centerProgram?.campus_image_credit?.split(" — ")[0]}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => rotate(1)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#705236]/25 bg-[#FFFCF5] text-[#231811] shadow-sm tc-transition hover:border-[#1E4D3B] hover:bg-[#1E4D3B] hover:text-[#FDF8EE]"
              aria-label="Next campus"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setAutoPlay((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#705236]/22 bg-[#FFFCF5] text-[#5E4B3B] shadow-sm tc-transition hover:border-[#1E4D3B] hover:text-[#1E4D3B]"
              aria-label={autoPlay ? "Pause auto-rotation" : "Resume auto-rotation"}
              title={autoPlay ? "Pause auto-rotation" : "Resume auto-rotation"}
            >
              {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
          </div>

          {/* 11 Interactive Campus Dots */}
          <div className="flex items-center gap-1.5">
            {featuredPrograms.map((fp, i) => (
              <button
                key={fp.id}
                type="button"
                onClick={() => setActiveIdx(i)}
                aria-label={`View ${fp.university_name}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === activeIdx
                    ? "w-6 bg-[#1E4D3B]"
                    : "w-1.5 bg-[#705236]/25 hover:bg-[#8C5E35]/60"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={onStartPlanner}
            className="brand-btn mt-1 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold"
          >
            <span>Start 9-Step Cost Planner</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* 2. EXPLORE FEATURED PROGRAMS (3-Up Grid with fresh distinct campus photos) */}
      <section className="space-y-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#231811] sm:text-4xl">
            Explore <span className="brand-text">Programs</span>
          </h2>
          <button
            type="button"
            onClick={onStartPlanner}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E4D3B] hover:text-[#8C5E35] tc-transition"
          >
            <span>Browse all {catalog.programs.length} programs</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {exploreCards.map((p) => {
            const c = countryFor(p.country_code);
            return (
              <article
                key={p.id}
                className="ledger-card brand-card-hover flex flex-col overflow-hidden p-4"
              >
                <div className="flex items-center gap-2.5 pb-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#8C5E35]/30 bg-[#EFE7D8] text-[10px] font-bold text-[#5E4B3B]">
                    {countryFlagLabel(p.country_code)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
                      {c?.name} · {p.degree_level}
                    </p>
                    <p className="truncate text-xs font-semibold text-[#231811]">
                      {p.university_name}
                    </p>
                  </div>
                </div>

                <div className="relative h-52 w-full overflow-hidden rounded-xl border border-[#705236]/20">
                  <img
                    src={p.campus_image_path || ""}
                    alt={p.university_name}
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1E150F]/70 via-transparent to-transparent" />
                  <span className="absolute bottom-2.5 left-2.5 rounded-full border border-white/25 bg-[#1E150F]/65 px-2.5 py-0.5 text-[10px] text-[#FDF8EE] backdrop-blur-md">
                    {p.duration_months} mo · {p.city}
                  </span>
                </div>

                <div className="mt-4 flex flex-1 flex-col justify-between gap-4">
                  <h3 className="text-sm font-semibold text-[#231811]">{p.course_name}</h3>
                  <div className="flex items-center justify-between border-t border-[#705236]/15 pt-3">
                    <div className="tabular-nums">
                      <p className="text-[10px] text-[#7D6B5A]">Est. Total Cost</p>
                      <p className="text-sm font-bold text-[#231811]">
                        {formatHomeCurrency(
                          estimateHome(p),
                          origin.currency_code,
                          origin.currency_symbol
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectProgram(p)}
                      className="brand-btn rounded-full px-4 py-1.5 text-xs font-semibold"
                    >
                      Plan
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. SOME REASONS TO CHOOSE TRUECOST + BIG FOREST/BRONZE STATS */}
      <section className="ledger-surface p-7 sm:p-10 space-y-8">
        <div className="text-center">
          <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#231811] sm:text-3xl">
            Some reasons to <span className="brand-text">Choose TrueCost</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 text-left md:grid-cols-3">
          {[
            {
              title: "Deterministic Financial Math",
              desc: "Every tuition sum, moratorium interest curve, EMI, and payback ratio runs in pure Python—never guessed by an AI prompt.",
            },
            {
              title: "Zero Paid-Placement Policy",
              desc: "Loans rank strictly by lowest total lifetime repayment in your currency. Sponsored disclosures remain strictly quarantined.",
            },
            {
              title: "Cited Sources & Multilingual Ved",
              desc: "Every fee, visa rule, and scholarship links to an official portal. Ved explains trade-offs in English, Hindi, and Punjabi.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-[#705236]/16 bg-[#FFFCF5]/75 p-5"
            >
              <h3 className="text-sm font-semibold text-[#231811]">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5E4B3B]">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-6 border-t border-[#705236]/15 pt-8 text-center lg:grid-cols-4">
          {[
            { value: String(catalog.countries.length), label: "Launch Countries" },
            { value: String(catalog.programs.length), label: "Degree Programs" },
            { value: String(catalog.scholarships.length), label: "Cited Scholarships" },
            { value: "0%", label: "Paid Placements" },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="brand-text font-serif text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">
                {stat.value}
              </p>
              <p className="mt-1 text-xs font-medium text-[#5E4B3B]">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. ASYMMETRIC BENTO DESTINATION GALLERY */}
      <section className="space-y-6">
        <div className="text-center">
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#231811] sm:text-4xl">
            Global <span className="brand-text">Destinations</span>
          </h2>
          <p className="mt-2 text-xs text-[#5E4B3B]">
            Click any campus card to load real tuition, stay modes, scholarships, and visa timelines directly into the planner.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {bentoTor && (
            <button
              type="button"
              onClick={() => onSelectProgram(bentoTor)}
              className="group relative h-[280px] overflow-hidden rounded-2xl border border-[#705236]/25 text-left md:col-span-7 brand-card-hover"
            >
              <img
                src={bentoTor.campus_image_path || ""}
                alt={bentoTor.university_name}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-[#1B130D]/90 via-[#1E4D3B]/35 to-transparent" />
              <div className="absolute inset-x-6 bottom-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="rounded-full border border-[#E8C87A]/40 bg-[#1E4D3B]/80 px-2.5 py-0.5 text-[10px] font-semibold text-[#FDF8EE]">
                    Canada · 36-mo PGWP
                  </span>
                  <h3 className="mt-2 font-serif text-2xl font-semibold text-[#FDFBF7]">
                    {bentoTor.university_name}
                  </h3>
                  <p className="text-xs text-[#E8DEC8]">{bentoTor.course_name}</p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-[10px] text-[#E8DEC8]">Est. Total</p>
                  <p className="text-xl font-bold text-[#F3D792]">
                    {formatHomeCurrency(
                      estimateHome(bentoTor),
                      origin.currency_code,
                      origin.currency_symbol
                    )}
                  </p>
                </div>
              </div>
            </button>
          )}

          {bentoOxf && (
            <button
              type="button"
              onClick={() => onSelectProgram(bentoOxf)}
              className="group relative h-[280px] overflow-hidden rounded-2xl border border-[#705236]/25 text-left md:col-span-5 brand-card-hover"
            >
              <img
                src={bentoOxf.campus_image_path || ""}
                alt={bentoOxf.university_name}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1B130D]/90 via-[#1B130D]/30 to-transparent" />
              <div className="absolute inset-x-5 bottom-5">
                <span className="rounded-full border border-[#E8C87A]/40 bg-[#8C5E35]/85 px-2.5 py-0.5 text-[10px] font-semibold text-[#FDF8EE]">
                  UK · 24-mo Graduate Route
                </span>
                <h3 className="mt-2 font-serif text-lg font-semibold text-[#FDFBF7]">
                  {bentoOxf.university_name}
                </h3>
                <p className="text-xs text-[#E8DEC8]">
                  {formatLocalCompact(estimateTotalLocal(bentoOxf), "£")} total · 12 mo
                </p>
              </div>
            </button>
          )}

          {bentoMel && (
            <button
              type="button"
              onClick={() => onSelectProgram(bentoMel)}
              className="group relative h-[210px] overflow-hidden rounded-2xl border border-[#705236]/25 text-left md:col-span-5 brand-card-hover"
            >
              <img
                src={bentoMel.campus_image_path || ""}
                alt={bentoMel.university_name}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1B130D]/88 via-transparent to-transparent" />
              <div className="absolute inset-x-5 bottom-4">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E8C87A]">
                  Australia · Subclass 485
                </span>
                <h3 className="font-serif text-base font-semibold text-[#FDFBF7]">
                  {bentoMel.university_name}
                </h3>
              </div>
            </button>
          )}

          {bentoRwth && (
            <button
              type="button"
              onClick={() => onSelectProgram(bentoRwth)}
              className="group relative h-[210px] overflow-hidden rounded-2xl border border-[#705236]/25 text-left md:col-span-7 brand-card-hover"
            >
              <img
                src={bentoRwth.campus_image_path || ""}
                alt={bentoRwth.university_name}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-[#1B130D]/90 via-[#1E4D3B]/30 to-transparent" />
              <div className="absolute inset-x-6 bottom-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E8C87A]">
                    Germany · Tuition-Free Public Route
                  </span>
                  <h3 className="font-serif text-lg font-semibold text-[#FDFBF7]">
                    {bentoRwth.university_name}
                  </h3>
                </div>
                <span className="rounded-full border border-[#E8C87A]/40 bg-[#1E4D3B]/85 px-3 py-1 text-xs font-semibold text-[#FDF8EE] tabular-nums">
                  {formatHomeCurrency(
                    estimateHome(bentoRwth),
                    origin.currency_code,
                    origin.currency_symbol
                  )}
                </span>
              </div>
            </button>
          )}
        </div>
      </section>

      {/* 5. CATEGORY PILLS */}
      <section className="space-y-4">
        <h2 className="font-serif text-xl font-semibold text-[#231811]">
          Top <span className="brand-text">Disciplines</span> we cover
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FIELD_CATEGORIES.map((field) => {
            const Icon = DISCIPLINE_ICONS[field];
            const active = activeDiscipline === field;
            return (
              <button
                key={field}
                type="button"
                onClick={() => {
                  setActiveDiscipline(field);
                  onSelectDiscipline(field);
                }}
                className={`flex items-center gap-3 rounded-full border px-4 py-2.5 text-left text-xs font-medium tc-transition ${
                  active
                    ? "border-[#1E4D3B] bg-gradient-to-r from-[#1E4D3B] to-[#2C644E] text-[#FDF8EE] shadow-md"
                    : "border-[#705236]/20 bg-[#FFFCF5]/85 text-[#493829] hover:border-[#1E4D3B]/50 hover:bg-[#E7F2EC]/70 hover:text-[#1E4D3B]"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    active ? "bg-[#F7F2E8] text-[#1E4D3B]" : "bg-[#EFE7D8] text-[#8C5E35]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="truncate">{field}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
