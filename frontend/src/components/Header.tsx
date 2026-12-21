"use client";

import { BookOpen, MessageSquareText, Users } from "lucide-react";

export type WorkspaceSection = "decision" | "community";

interface HeaderProps {
  activeSection: WorkspaceSection;
  onChangeSection: (section: WorkspaceSection) => void;
  onOpenVed: () => void;
  vedOpen: boolean;
}

export function Header({
  activeSection,
  onChangeSection,
  onOpenVed,
  vedOpen,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-900/10 bg-[#F5F6F3]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <button
          type="button"
          onClick={() => onChangeSection("decision")}
          className="flex shrink-0 items-center gap-2.5 text-left"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1B4332] text-white">
            <BookOpen className="h-4 w-4" />
          </div>
          <div>
            <span className="block font-serif text-lg font-semibold leading-tight tracking-tight text-slate-900">
              TrueCost
            </span>
            <p className="hidden text-[11px] leading-tight text-slate-500 md:block">
              Cost-First Study Abroad &amp; Loan Planner
            </p>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-2.5">
          <nav
            aria-label="Primary navigation"
            className="inline-flex shrink-0 items-center gap-0.5 rounded-xl border border-slate-900/10 bg-white/80 p-1 backdrop-blur-sm"
          >
            <button
              type="button"
              onClick={() => onChangeSection("decision")}
              className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium tc-transition ${
                activeSection === "decision"
                  ? "bg-[#1B4332] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Planner
            </button>
            <button
              type="button"
              onClick={() => onChangeSection("community")}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium tc-transition ${
                activeSection === "community"
                  ? "bg-[#1B4332] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span>Alumni &amp; Q&amp;A</span>
            </button>
          </nav>

          <button
            type="button"
            onClick={onOpenVed}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-medium tc-transition ${
              vedOpen
                ? "border-[#0F4C5C] bg-[#0F4C5C] text-white"
                : "border-slate-900/15 bg-white/90 text-slate-800 hover:border-[#0F4C5C]/40 hover:text-[#0F4C5C]"
            }`}
          >
            <MessageSquareText className="h-3.5 w-3.5 shrink-0" />
            <span>Ask Ved</span>
          </button>
        </div>
      </div>
    </header>
  );
}
