"use client";

import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";

export function LoadingPanel({ label = "Computing deterministic ledger..." }: { label?: string }) {
  return (
    <div className="ledger-card p-6">
      <div className="flex items-center gap-2 text-xs font-medium text-[#5E4B3B]">
        <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#C8BBA4] border-t-[#1E4D3B]" />
        <span>{label}</span>
      </div>
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl border border-[#705236]/12 bg-[#EFE7D8]/70" />
        ))}
      </div>
      <div className="mt-4 h-44 animate-pulse rounded-xl border border-[#705236]/12 bg-[#EFE7D8]/55" />
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-[#993333]/30 bg-[#F8EAE8] p-4 text-sm text-[#7C2323]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Unable to load analysis</p>
            <p className="mt-0.5 text-xs text-[#7C2323]/90">{message}</p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#993333]/35 bg-white px-3.5 py-1.5 text-xs font-medium text-[#7C2323] tc-transition hover:bg-[#F8EAE8]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="ledger-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#705236]/20 bg-[#EFE7D8] text-[#5E4B3B]">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-[#231811]">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-[#5E4B3B] leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
