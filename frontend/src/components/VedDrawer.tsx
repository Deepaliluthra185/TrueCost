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
              <strong key={i} className="font-semibold text-[#231811]">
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
      text: "Hello — I am **Ved**, TrueCost's grounded assistant powered by Gemini + cited RAG data. Switch languages above (**English, Hindi, or Punjabi**) and ask anything about your budget, scholarships, or loan risk.",
      language: "en",
      mode: "deterministic_rag",
      disclaimer:
        "Educational guidance only — not licensed financial, legal, or immigration advice.",
    },
  ]);

  const endRef = useRef<HTMLDivElement>(null);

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
    <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[440px] flex-col border-l border-[#705236]/22 bg-[#F7F2E8]/98 shadow-2xl backdrop-blur-xl tc-panel-enter">
      {/* Header */}
      <div className="border-b border-[#705236]/15 bg-[#FFFCF5] px-4 py-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/truecost-mark.png" alt="TrueCost" className="h-8 w-8 object-contain" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-lg font-semibold text-[#231811]">Ved</h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#1E4D3B]/25 bg-[#E7F2EC] px-2 py-0.5 text-[10px] font-semibold text-[#1E4D3B]">
                  <ShieldCheck className="h-3 w-3" />
                  Grounded RAG
                </span>
              </div>
              {activeProgramLabel && (
                <p className="mt-0.5 max-w-[260px] truncate text-[11px] text-[#7D6B5A]">
                  Context: {activeProgramLabel}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#705236]/20 bg-[#EFE7D8]/70 p-1.5 text-[#5E4B3B] hover:bg-[#1E4D3B] hover:text-white"
            aria-label="Close Ved drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
            Language
          </span>
          <div className="inline-flex rounded-full border border-[#705236]/18 bg-[#EFE7D8]/75 p-0.5 text-[11px]">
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
                className={`rounded-full px-2.5 py-0.5 font-medium tc-transition ${
                  language === code
                    ? "bg-[#1E4D3B] text-[#FDF8EE]"
                    : "text-[#5E4B3B] hover:text-[#231811]"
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
                  ? "border-[#1E4D3B] bg-[#1E4D3B] text-[#FDF8EE]"
                  : m.refused
                  ? "border-[#A67322]/32 bg-[#FBF1DE] text-[#493829]"
                  : "border-[#705236]/16 bg-[#FFFCF5] text-[#493829]"
              }`}
            >
              {m.role === "user" ? m.text : renderRichText(m.text)}

              {m.role === "assistant" && m.citations && m.citations.length > 0 && (
                <div className="mt-2.5 border-t border-[#705236]/15 pt-2 space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8C5E35]">
                    Cited Sources
                  </p>
                  {m.citations.slice(0, 3).map((c) => (
                    <a
                      key={`${c.label}-${c.source_url}`}
                      href={c.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#705236]/14 bg-[#F5EFE4] px-2.5 py-1 text-[10px] text-[#5E4B3B] hover:border-[#1E4D3B]/40 hover:text-[#1E4D3B]"
                    >
                      <span className="truncate">{c.source_name}</span>
                      <span className="flex shrink-0 items-center gap-1 tabular-nums text-[#7D6B5A]">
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
            <div className="flex items-center gap-2 rounded-2xl border border-[#705236]/16 bg-[#FFFCF5] px-3.5 py-2.5 text-xs text-[#5E4B3B]">
              <div className="h-3 w-3 animate-spin rounded-full border-2 border-[#C8BBA4] border-t-[#1E4D3B]" />
              <span>Consulting cited figures...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-[#993333]/30 bg-[#F8EAE8] p-2.5 text-xs text-[#7C2323]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {messages.length <= 1 && (
          <div className="pt-2 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C5E35]">
              Suggested for {activeDegreeLevel}
            </p>
            {starterPrompts.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                className="block w-full rounded-xl border border-[#705236]/18 bg-[#FFFCF5] px-3.5 py-2.5 text-left text-xs text-[#493829] tc-transition hover:border-[#1E4D3B]/50 hover:bg-[#E7F2EC]/70 hover:text-[#1E4D3B]"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <div ref={endRef} />
      </div>

      <div className="border-t border-[#705236]/15 bg-[#FBF1DE]/80 px-4 py-2 text-[10px] leading-snug text-[#7A4F12]">
        <strong>Educational Guidance Only:</strong> Not licensed financial, legal, or immigration advice.
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2 border-t border-[#705236]/15 bg-[#FFFCF5] px-3 py-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask in English, Hindi, or Punjabi..."
          className="flex-1 rounded-full border border-[#705236]/22 bg-[#F5EFE4] px-4 py-2 text-xs text-[#231811] placeholder:text-[#7D6B5A] outline-none focus:border-[#1E4D3B] focus:bg-white"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="brand-btn inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full disabled:opacity-50"
          aria-label="Send message to Ved"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
