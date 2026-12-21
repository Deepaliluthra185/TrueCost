"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ExternalLink, Send, ShieldCheck, X } from "lucide-react";
import { sendVedMessage } from "@/lib/api";
import type {
  DegreeLevel,
  FxScenario,
  LanguageCode,
  VedCitation,
} from "@/lib/types";

interface VedMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  language?: LanguageCode;
  mode?: "llm_rag" | "deterministic_rag";
  citations?: VedCitation[];
  disclaimer?: string;
  refused?: boolean;
}

interface VedDrawerProps {
  open: boolean;
  onClose: () => void;
  activeProgramId: string | null;
  activeProgramLabel?: string;
  activeDegreeLevel?: DegreeLevel;
  loanAmountInr: number;
  tenureYears: number;
  fxScenario: FxScenario;
  pendingPrompt?: string | null;
  onConsumePendingPrompt?: () => void;
}

function renderRichText(text: string) {
  return text.split("\n").map((line, idx) => {
    const parts = line.split(/(\*\*.*?\*\*)/g);
    return (
      <p key={idx} className={idx > 0 ? "mt-1.5" : ""}>
        {parts.map((part, i) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return (
              <strong key={i} className="font-semibold text-slate-900">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={i}>{part}</span>;
        })}
      </p>
    );
  });
}

export function VedDrawer({
  open,
  onClose,
  activeProgramId,
  activeProgramLabel,
  activeDegreeLevel = "Masters",
  loanAmountInr,
  tenureYears,
  fxScenario,
  pendingPrompt,
  onConsumePendingPrompt,
}: VedDrawerProps) {
  const [language, setLanguage] = useState<"auto" | "en" | "hi" | "pa">("auto");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<VedMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hello — I am **Ved**, TrueCost's grounded assistant. Switch languages above (**English, Hindi, or Punjabi**) and ask anything about your active budget, repayment mechanics, or country trade-offs.",
      language: "en",
      mode: "deterministic_rag",
      disclaimer:
        "Educational guidance only — not licensed financial, legal, or immigration advice.",
    },
  ]);

  const endRef = useRef<HTMLDivElement>(null);

  // 3 grounded starter prompts tailored to the selected degree level
  const starterPrompts = useMemo(() => {
    if (activeDegreeLevel === "MBA / PG") {
      return [
        "Compare MBA payback vs. a STEM MS in the database",
        "Explain simple vs. compound moratorium interest on my loan",
        "Summarize my 6-month job-search buffer & risk score",
      ];
    }
    if (activeDegreeLevel === "Bachelors") {
      return [
        "Compare Germany vs. Canada for total undergraduate debt",
        "How does moratorium interest add up during a 3–4 year degree?",
        "What 6-month reserve should I hold after graduation?",
      ];
    }
    if (activeDegreeLevel === "Diploma / Other") {
      return [
        "Compare Canada vs. Ireland post-study work rules",
        "Explain simple vs. compound moratorium interest on my loan",
        "Summarize my active risk score & 6-month stress test",
      ];
    }
    return [
      "Compare MBA vs. STEM Master's payback in TrueCost",
      "Explain simple vs. compound moratorium interest on my loan",
      "Summarize my 6-month job-search buffer & risk score",
    ];
  }, [activeDegreeLevel]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  useEffect(() => {
    if (open && pendingPrompt && !loading) {
      const toSend = pendingPrompt;
      onConsumePendingPrompt?.();
      handleSend(toSend);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pendingPrompt]);

  if (!open) return null;

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || loading) return;
    setInput("");
    setError(null);
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", text }]);
    setLoading(true);

    try {
      const resp = await sendVedMessage({
        message: text,
        language,
        active_program_id: activeProgramId,
        loan_amount_inr: loanAmountInr,
        tenure_years: tenureYears,
        fx_scenario: fxScenario,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: resp.reply,
          language: resp.detected_language,
          mode: resp.mode,
          citations: resp.citations,
          disclaimer: resp.disclaimer,
          refused: resp.refused_ungrounded,
        },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reach Ved API.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[430px] flex-col border-l border-slate-900/12 bg-[#F5F6F3]/95 shadow-xl backdrop-blur-md tc-panel-enter">
      {/* Clean Header + Language Switcher */}
      <div className="border-b border-slate-900/10 bg-white/90 px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-serif text-lg font-medium text-slate-900">Ved</h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#0F4C5C]/20 bg-[#EDF3F5] px-2 py-0.5 text-[10px] font-medium text-[#0F4C5C]">
                <ShieldCheck className="h-3 w-3" />
                Grounded
              </span>
            </div>
            {activeProgramLabel && (
              <p className="mt-0.5 truncate max-w-[290px] text-[11px] text-slate-500">
                Context: {activeProgramLabel}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-900/10 bg-white p-1.5 text-slate-500 hover:text-slate-900"
            aria-label="Close Ved drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Language
          </span>
          <div className="inline-flex rounded-lg border border-slate-900/10 bg-[#F5F6F3] p-0.5 text-[11px]">
            {(
              [
                ["auto", "Auto"],
                ["en", "English"],
                ["hi", "हिन्दी"],
                ["pa", "ਪੰਜਾਬੀ"],
              ] as ["auto" | "en" | "hi" | "pa", string][]
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => setLanguage(code)}
                className={`rounded-md px-2.5 py-0.5 font-medium tc-transition ${
                  language === code
                    ? "bg-[#0F4C5C] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
        {messages.map((m) => (
          <div
            key={m.id}
            className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
          >
            <div
              className={`max-w-[92%] rounded-2xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                m.role === "user"
                  ? "border-[#1B4332] bg-[#1B4332] text-white"
                  : m.refused
                  ? "border-[#8C6112]/30 bg-[#FAF5E8] text-slate-800"
                  : "border-slate-900/10 bg-white text-slate-700"
              }`}
            >
              {m.role === "user" ? m.text : renderRichText(m.text)}

              {m.role === "assistant" && m.citations && m.citations.length > 0 && (
                <div className="mt-2.5 border-t border-slate-900/10 pt-2 space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Cited Sources
                  </p>
                  {m.citations.slice(0, 3).map((c) => (
                    <a
                      key={`${c.label}-${c.source_url}`}
                      href={c.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-2 rounded-lg bg-[#F5F6F3] px-2 py-1 text-[10px] text-slate-600 hover:text-[#1B4332]"
                    >
                      <span className="truncate">{c.source_name}</span>
                      <span className="flex shrink-0 items-center gap-1 tabular-nums text-slate-400">
                        {c.last_updated}
                        <ExternalLink className="h-2.5 w-2.5" />
                      </span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl border border-slate-900/10 bg-white px-3.5 py-2.5 text-xs text-slate-500">
              Retrieving cited figures...
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-[#8F2D2D]/25 bg-[#F9EFEF] p-2.5 text-xs text-[#8F2D2D]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 3 Grounded Degree-Tailored Starter Prompts */}
        {messages.length <= 1 && (
          <div className="pt-2 space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Suggested for {activeDegreeLevel}
            </p>
            {starterPrompts.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                className="block w-full rounded-xl border border-slate-900/10 bg-white px-3.5 py-2.5 text-left text-xs text-slate-700 tc-transition hover:border-[#0F4C5C]/40 hover:text-[#0F4C5C]"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Persistent Disclaimer */}
      <div className="border-t border-slate-900/10 bg-[#FAF5E8]/65 px-4 py-2 text-[10px] leading-snug text-[#8C6112]">
        <strong>Educational Guidance Only:</strong> Not licensed financial, legal, or immigration advice.
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2 border-t border-slate-900/10 bg-white px-3 py-2.5"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask in English, Hindi, or Punjabi..."
          className="flex-1 rounded-xl border border-slate-900/15 bg-[#F5F6F3] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0F4C5C] focus:bg-white"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center justify-center rounded-xl bg-[#0F4C5C] p-2 text-white tc-transition hover:bg-[#0B3B48] disabled:opacity-50"
          aria-label="Send message to Ved"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
