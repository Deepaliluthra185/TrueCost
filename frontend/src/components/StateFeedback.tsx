"use client";

import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";

export function LoadingPanel({ label = "Computing deterministic ledger..." }: { label?: string }) {
  return (
    <div className="ledger-card rounded-lg p-6">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-300 border-t-[#1B4332]" />
        <span>{label}</span>
      </div>
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 rounded border border-slate-900/5 bg-slate-100/80" />
        ))}
      </div>
      <div className="mt-4 h-48 rounded border border-slate-900/5 bg-slate-100/60" />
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
    <div className="rounded-lg border border-[#8F2D2D]/25 bg-[#F9EFEF] p-4 text-sm text-[#8F2D2D]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">Unable to load analysis</p>
            <p className="mt-0.5 text-xs text-[#8F2D2D]/90">{message}</p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded border border-[#8F2D2D]/30 bg-white px-3 py-1.5 text-xs font-medium text-[#8F2D2D] tc-transition hover:bg-[#F9EFEF]"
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
    <div className="ledger-card flex flex-col items-center justify-center rounded-lg px-6 py-12 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-900/10 bg-[#F6F7F5] text-slate-500">
        <Inbox className="h-4 w-4" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-slate-500 leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
