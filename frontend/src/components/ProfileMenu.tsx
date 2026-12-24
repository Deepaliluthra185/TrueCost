"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  Check,
  LogOut,
  MessageSquareText,
  ShieldCheck,
  User,
} from "lucide-react";

export interface LocalUserProfile {
  name: string;
  email: string;
  targetIntake: string;
}

interface ProfileMenuProps {
  activeCountryName?: string;
  activeOriginCode?: string;
  activeProgramLabel?: string;
  savedCount?: number;
  onOpenSources?: () => void;
  onOpenVed?: () => void;
  onOpenCommunity?: () => void;
}

const STORAGE_KEY = "truecost_local_profile_v1";

export function ProfileMenu({
  activeCountryName = "Canada",
  activeOriginCode = "INR",
  activeProgramLabel,
  savedCount = 0,
  onOpenSources,
  onOpenVed,
  onOpenCommunity,
}: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [profile, setProfile] = useState<LocalUserProfile | null>(null);
  const [draft, setDraft] = useState<LocalUserProfile>({
    name: "",
    email: "",
    targetIntake: "Fall 2027",
  });
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LocalUserProfile;
        if (parsed?.name) {
          setProfile(parsed);
          setDraft(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
        setEditing(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const initials = profile?.name
    ? profile.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || "")
        .join("")
    : "";

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: LocalUserProfile = {
      name: draft.name.trim() || "Student",
      email: draft.email.trim(),
      targetIntake: draft.targetIntake.trim() || "Fall 2027",
    };
    setProfile(cleaned);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    } catch {
      // ignore storage errors
    }
    setEditing(false);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const handleClear = () => {
    setProfile(null);
    setDraft({ name: "", email: "", targetIntake: "Fall 2027" });
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setEditing(false);
  };

  return (
    <div className="relative shrink-0" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open student profile"
        title={profile ? `${profile.name} (${profile.targetIntake})` : "Student profile"}
        className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border tc-transition ${
          open
            ? "border-[#1E4D3B] bg-[#1E4D3B] text-[#FDF8EE] shadow-sm"
            : profile
            ? "border-[#B88B3A]/60 bg-[#1E4D3B] text-[#FDF8EE] hover:brightness-110"
            : "border-[#705236]/25 bg-[#FFFCF5]/90 text-[#231811] hover:border-[#1E4D3B] hover:bg-[#E7F2EC] hover:text-[#1E4D3B]"
        }`}
      >
        {initials ? (
          <span className="text-[11px] font-bold tracking-tight">{initials}</span>
        ) : (
          <User className="h-4 w-4" />
        )}
        <span
          aria-hidden="true"
          className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#F7F2E8] ${
            profile ? "bg-[#1E6B4B]" : "bg-[#B88B3A]"
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2.5 w-72 overflow-hidden rounded-2xl border border-[#705236]/25 bg-[#FFFCF5]/98 shadow-2xl backdrop-blur-xl tc-panel-enter">
          {/* Header */}
          <div className="border-b border-[#705236]/15 bg-gradient-to-br from-[#EFE7D8]/80 to-[#E7F2EC]/60 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#B88B3A]/45 bg-[#1E4D3B] text-sm font-bold text-[#FDF8EE]">
                {initials || <User className="h-4 w-4" />}
              </div>
              <div className="min-w-0">
                <p className="truncate font-serif text-sm font-semibold text-[#231811]">
                  {profile ? profile.name : "Guest Student"}
                </p>
                <p className="truncate text-[11px] text-[#5E4B3B]">
                  {profile?.email || "Local profile · saved on device"}
                </p>
              </div>
            </div>
            {profile && (
              <p className="mt-2 inline-flex rounded-full border border-[#1E4D3B]/20 bg-[#FFFCF5]/80 px-2.5 py-0.5 text-[10px] font-medium text-[#1E4D3B]">
                Target Intake: {profile.targetIntake}
              </p>
            )}
          </div>

          {/* Edit Form */}
          {editing ? (
            <form onSubmit={handleSave} className="p-4 space-y-2.5">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
                  Your Name
                </label>
                <input
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g., Deepali Luthra"
                  className="mt-1 w-full rounded-lg border border-[#705236]/22 bg-white px-2.5 py-1.5 text-xs text-[#231811] outline-none focus:border-[#1E4D3B]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
                  Email (optional)
                </label>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-lg border border-[#705236]/22 bg-white px-2.5 py-1.5 text-xs text-[#231811] outline-none focus:border-[#1E4D3B]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
                  Target Intake
                </label>
                <select
                  value={draft.targetIntake}
                  onChange={(e) => setDraft({ ...draft, targetIntake: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#705236]/22 bg-white px-2.5 py-1.5 text-xs text-[#231811] outline-none focus:border-[#1E4D3B]"
                >
                  {["Spring 2027", "Fall 2027", "Spring 2028", "Fall 2028"].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-full px-3 py-1 text-[11px] font-medium text-[#5E4B3B] hover:bg-[#EFE7D8]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="brand-btn rounded-full px-3.5 py-1 text-[11px] font-semibold"
                >
                  Save Profile
                </button>
              </div>
            </form>
          ) : (
            <div className="p-3 space-y-2.5">
              {savedToast && (
                <div className="flex items-center gap-1.5 rounded-lg border border-[#1A4D38]/25 bg-[#E7F2EC] px-2.5 py-1.5 text-[11px] font-medium text-[#1A4D38]">
                  <Check className="h-3.5 w-3.5" />
                  <span>Profile saved locally</span>
                </div>
              )}

              {/* Active Plan Snapshot */}
              <div className="rounded-xl border border-[#705236]/14 bg-[#F5EFE4]/75 p-2.5 text-[11px] space-y-1">
                <div className="flex items-center justify-between text-[#5E4B3B]">
                  <span>Destination</span>
                  <span className="font-semibold text-[#231811]">{activeCountryName}</span>
                </div>
                <div className="flex items-center justify-between text-[#5E4B3B]">
                  <span>Home Currency</span>
                  <span className="font-semibold text-[#231811]">{activeOriginCode}</span>
                </div>
                {activeProgramLabel && (
                  <p className="truncate border-t border-[#705236]/10 pt-1 text-[10px] text-[#7D6B5A]">
                    Active: {activeProgramLabel}
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="space-y-1 text-xs">
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left font-medium text-[#231811] tc-transition hover:bg-[#EFE7D8]/75"
                >
                  <User className="h-3.5 w-3.5 text-[#8C5E35]" />
                  <span>{profile ? "Edit Profile & Intake" : "Set Up Student Profile"}</span>
                </button>
                {onOpenCommunity && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onOpenCommunity();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left font-medium text-[#231811] tc-transition hover:bg-[#EFE7D8]/75"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Bookmark className="h-3.5 w-3.5 text-[#8C5E35]" />
                      <span>Alumni &amp; Q&amp;A Board</span>
                    </span>
                    {savedCount > 0 && (
                      <span className="rounded-full bg-[#E7F2EC] px-1.5 py-0.5 text-[10px] font-semibold text-[#1E4D3B] tabular-nums">
                        {savedCount}
                      </span>
                    )}
                  </button>
                )}
                {onOpenVed && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onOpenVed();
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left font-medium text-[#231811] tc-transition hover:bg-[#EFE7D8]/75"
                  >
                    <MessageSquareText className="h-3.5 w-3.5 text-[#1E4D3B]" />
                    <span>Ask Ved (EN / हि / ਪੰ)</span>
                  </button>
                )}
                {onOpenSources && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onOpenSources();
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left font-medium text-[#231811] tc-transition hover:bg-[#EFE7D8]/75"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#1E4D3B]" />
                    <span>Sources &amp; Methodology</span>
                  </button>
                )}
                {profile && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left font-medium text-[#7C2323] tc-transition hover:bg-[#F8EAE8]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Clear Local Profile</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
