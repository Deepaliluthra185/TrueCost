"use client";

export type StepKey = "overview" | "cost" | "loans" | "roi" | "risk";

interface StepNavProps {
  activeStep: StepKey;
  onSelectStep: (step: StepKey) => void;
}

const STEPS: { key: StepKey; number: string; title: string; subtitle: string }[] = [
  { key: "overview", number: "01", title: "Summary", subtitle: "Inputs & KPIs" },
  { key: "cost", number: "02", title: "True Cost", subtitle: "Line items & FX" },
  { key: "loans", number: "03", title: "Loan Compare", subtitle: "Lowest lifetime cost" },
  { key: "roi", number: "04", title: "ROI & Stress Test", subtitle: "Trajectories & M1–M6" },
  { key: "risk", number: "05", title: "Risk & Trust", subtitle: "Score & citations" },
];

export function StepNav({ activeStep, onSelectStep }: StepNavProps) {
  return (
    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
      {STEPS.map((step) => {
        const active = step.key === activeStep;
        return (
          <button
            key={step.key}
            type="button"
            onClick={() => onSelectStep(step.key)}
            className={`group rounded-md border px-3 py-2.5 text-left tc-transition ${
              active
                ? "border-[#1B4332] bg-[#1B4332] text-white"
                : "border-slate-900/10 bg-white/80 text-slate-700 hover:border-slate-900/25 hover:bg-white"
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`text-[10px] font-semibold tabular-nums ${
                  active ? "text-white/75" : "text-slate-400"
                }`}
              >
                {step.number}
              </span>
              <span className="text-xs font-semibold tracking-tight">{step.title}</span>
            </div>
            <p
              className={`mt-0.5 text-[11px] ${
                active ? "text-white/80" : "text-slate-500"
              }`}
            >
              {step.subtitle}
            </p>
          </button>
        );
      })}
    </div>
  );
}
