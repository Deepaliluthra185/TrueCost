"use client";

import { MessageSquareText, Users } from "lucide-react";
import { ProfileMenu } from "./ProfileMenu";

export type WorkspaceSection = "decision" | "community";

interface HeaderProps {
  activeSection: WorkspaceSection;
  onChangeSection: (section: WorkspaceSection) => void;
  onJumpToPlanner: () => void;
  onOpenVed: () => void;
  onOpenSources?: () => void;
  activeCountryName?: string;
  activeOriginCode?: string;
  activeProgramLabel?: string;
  vedOpen: boolean;
}

export function Header({
  activeSection,
  onChangeSection,
  onJumpToPlanner,
  onOpenVed,
  onOpenSources,
  activeCountryName,
  activeOriginCode,
  activeProgramLabel,
  vedOpen,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#705236]/15 bg-[#F7F2E8]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-5 py-3 sm:px-8">
        {/* TrueCost Eagle Logo + Serif Wordmark */}
        <button
          type="button"
          onClick={() => {
            onChangeSection("decision");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="flex shrink-0 items-center gap-2.5 text-left group"
        >
          <img
            src="/truecost-mark.png"
            alt="TrueCost eagle mark"
            className="h-9 w-9 shrink-0 object-contain tc-transition group-hover:scale-105"
          />
          <div className="leading-tight">
            <span className="block font-serif text-xl font-semibold tracking-tight text-[#231811]">
              TrueCost
            </span>
            <span className="hidden text-[9px] font-medium uppercase tracking-[0.2em] text-[#7D6B5A] sm:block">
              Study Abroad Co-Pilot
            </span>
          </div>
        </button>

        {/* Center Nav Pills */}
        <nav
          aria-label="Primary navigation"
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#705236]/18 bg-[#FFFCF5]/80 p-1 backdrop-blur-md shadow-sm"
        >
          <button
            type="button"
            onClick={() => {
              onChangeSection("decision");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium tc-transition ${
              activeSection === "decision"
                ? "bg-[#1E4D3B] text-[#FDF8EE] shadow-sm"
                : "text-[#5E4B3B] hover:text-[#231811]"
            }`}
          >
            Explore
          </button>
          <button
            type="button"
            onClick={onJumpToPlanner}
            className="hidden shrink-0 items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-[#5E4B3B] tc-transition hover:bg-[#EFE7D8]/70 hover:text-[#231811] sm:inline-flex"
          >
            Planner
          </button>
          <button
            type="button"
            onClick={() => onChangeSection("community")}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium tc-transition ${
              activeSection === "community"
                ? "bg-[#1E4D3B] text-[#FDF8EE] shadow-sm"
                : "text-[#5E4B3B] hover:text-[#231811]"
            }`}
          >
            <Users className="h-3.5 w-3.5 shrink-0" />
            <span>Alumni &amp; Q&amp;A</span>
          </button>
        </nav>

        {/* Right Actions: Ask Ved + User Profile */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenVed}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold tc-transition ${
              vedOpen
                ? "border border-[#8C5E35]/40 bg-[#EFE7D8] text-[#231811]"
                : "brand-btn"
            }`}
          >
            <MessageSquareText className="h-3.5 w-3.5 shrink-0" />
            <span>Ask Ved</span>
          </button>

          <ProfileMenu
            activeCountryName={activeCountryName}
            activeOriginCode={activeOriginCode}
            activeProgramLabel={activeProgramLabel}
            onOpenSources={onOpenSources}
            onOpenVed={onOpenVed}
            onOpenCommunity={() => onChangeSection("community")}
          />
        </div>
      </div>
    </header>
  );
}
