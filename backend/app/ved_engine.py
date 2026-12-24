"""Ved — Multilingual (English / Hindi / Punjabi) Grounded Query Assistant.

Strictly grounded over TrueCost's deterministic calculations and cited database records:
- Never invents tuition, rate, visa, or salary figures outside retrieved context.
- Supports optional OpenAI-compatible or Anthropic LLM provider via environment config.
- Falls back cleanly to a deterministic, citation-backed RAG responder when no API key is set.
- Always attaches the persistent educational guidance disclaimer.
"""

from __future__ import annotations

import json
import re
from typing import Optional

import httpx

from app.config import settings
from app.finance_engine import compute_true_cost, rank_loans_commission_free, run_full_analysis
from app.repository import TrueCostRepository
from app.schemas import AnalyzeResponse, LanguageCode, VedChatRequest, VedChatResponse, VedCitation

DISCLAIMERS: dict[LanguageCode, str] = {
    "en": "Educational guidance only — not licensed financial, legal, or immigration advice. Verify live fees, FX rates, and bank sanction terms directly on official sources.",
    "hi": "केवल शैक्षिक मार्गदर्शन — यह लाइसेंस प्राप्त वित्तीय, कानूनी या इमिग्रेशन सलाह नहीं है। कृपया नवीनतम फीस, विनिमय दरें और बैंक शर्तें आधिकारिक स्रोतों पर सत्यापित करें।",
    "pa": "ਸਿਰਫ਼ ਵਿਦਿਅਕ ਮਾਰਗਦਰਸ਼ਨ — ਇਹ ਲਾਇਸੰਸਸ਼ੁਦਾ ਵਿੱਤੀ, ਕਾਨੂੰਨੀ ਜਾਂ ਇਮੀਗ੍ਰੇਸ਼ਨ ਸਲਾਹ ਨਹੀਂ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਤਾਜ਼ਾ ਫੀਸਾਂ, ਐਕਸਚੇਂਜ ਦਰਾਂ ਅਤੇ ਬੈਂਕ ਸ਼ਰਤਾਂ ਅਧਿਕਾਰਤ ਸਰੋਤਾਂ ਤੋਂ ਜਾਂਚੋ।",
}

OUT_OF_SCOPE_PATTERNS = re.compile(
    r"\b(stock|crypto|bitcoin|mutual fund|guaranteed visa|guarantee job|secret scholarship|insider tip|lottery odds|hack)\b",
    re.IGNORECASE,
)


def detect_language(text: str, explicit: Optional[str] = "auto") -> LanguageCode:
    if explicit in ("en", "hi", "pa"):
        return explicit  # type: ignore[return-value]
    # Gurmukhi Unicode range (U+0A00–U+0A7F) -> Punjabi
    if re.search(r"[\u0A00-\u0A7F]", text):
        return "pa"
    # Devanagari Unicode range (U+0900–U+097F) -> Hindi
    if re.search(r"[\u0900-\u097F]", text):
        return "hi"
    lower = text.lower()
    if any(w in lower for w in ("kya ", "kitna", "mera ", "behtar", "karz", "byaj", "hindi")):
        return "hi"
    if any(w in lower for w in ("kinna", "tuhada", "punjabi", "kida", "vasda", "karja")):
        return "pa"
    return "en"


def _fmt_inr(amount: float) -> str:
    if abs(amount) >= 10_000_000:
        return f"₹{amount / 10_000_000:.2f} Cr"
    if abs(amount) >= 100_000:
        return f"₹{amount / 100_000:.2f} L"
    return f"₹{amount:,.0f}"


def _build_country_comparison_summary(
    repo: TrueCostRepository, code_a: str, code_b: str, loan_amount_inr: float, tenure_years: int
) -> tuple[dict, dict]:
    def summarize(code: str) -> dict:
        country = repo.get_country(code)
        programs = repo.list_programs(code)
        loans = repo.list_loans(code, include_sponsored=False)
        assert country and programs and loans
        costs = [compute_true_cost(p, country) for p in programs]
        avg_cost = sum(c.total_inr_base for c in costs) / len(costs)
        min_cost = min(c.total_inr_base for c in costs)
        max_cost = max(c.total_inr_base for c in costs)
        avg_salary_inr = (
            sum(p.salary_likely_local * country.inr_per_unit for p in programs) / len(programs)
        )
        ranked, _ = rank_loans_commission_free(
            loans, loan_amount_inr=loan_amount_inr, tenure_years=tenure_years, course_duration_months=24
        )
        return {
            "code": code,
            "name": country.name,
            "avg_cost_inr": avg_cost,
            "min_cost_inr": min_cost,
            "max_cost_inr": max_cost,
            "avg_salary_inr": avg_salary_inr,
            "visa_months": country.post_study_work_visa_months,
            "visa_name": country.visa_program_name,
            "cheapest_lender": ranked[0].product.lender_name,
            "cheapest_emi_inr": ranked[0].monthly_emi_inr,
            "source_name": country.source_name,
            "source_url": country.source_url,
            "last_updated": country.last_updated,
            "confidence_level": country.confidence_level,
        }

    return summarize(code_a), summarize(code_b)


def _deterministic_reply(
    query: str,
    lang: LanguageCode,
    repo: TrueCostRepository,
    active_analysis: Optional[AnalyzeResponse],
    loan_amount_inr: float,
    tenure_years: int,
) -> tuple[str, list[VedCitation], bool]:
    lower = query.lower()
    citations: list[VedCitation] = []

    if active_analysis:
        for c in active_analysis.citations:
            citations.append(
                VedCitation(
                    label=c["label"],
                    source_name=c["source_name"],
                    source_url=c["source_url"],
                    last_updated=c["last_updated"],
                    confidence_level=c["confidence_level"],
                )
            )

    # Guardrail: Refuse ungrounded / non-database predictions or non-education advice
    if OUT_OF_SCOPE_PATTERNS.search(query):
        refusals = {
            "en": (
                "I cannot provide figures or predictions outside TrueCost's verified/seeded education "
                "cost, labor, visa, and lender database. Please ask about program costs, loan EMI/moratorium "
                "mechanics, or USA/Germany/Canada comparisons grounded in the cited dataset."
            ),
            "hi": (
                "मैं TrueCost के सत्यापित/सीडेड शिक्षा लागत, वेतन, वीज़ा और ऋण डेटाबेस के बाहर कोई आंकड़े या "
                "भविष्यवाणी नहीं दे सकता। कृपया प्रोग्राम लागत, EMI/मोरेटोरियम या USA/जर्मनी/कनाडा की तुलना के बारे में पूछें।"
            ),
            "pa": (
                "ਮੈਂ TrueCost ਦੇ ਤਸਦੀਕ/ਸੀਡ ਕੀਤੇ ਸਿੱਖਿਆ ਖਰਚ, ਤਨਖਾਹ, ਵੀਜ਼ਾ ਅਤੇ ਲੋਨ ਡੇਟਾਬੇਸ ਤੋਂ ਬਾਹਰ ਕੋਈ ਅੰਕੜੇ ਜਾਂ "
                "ਭਵਿੱਖਬਾਣੀ ਨਹੀਂ ਦੇ ਸਕਦਾ। ਕਿਰਪਾ ਕਰਕੇ ਪ੍ਰੋਗਰਾਮ ਖਰਚ, EMI/ਮੋਰੇਟੋਰੀਅਮ ਜਾਂ USA/ਜਰਮਨੀ/ਕੈਨੇਡਾ ਤੁਲਨਾ ਬਾਰੇ ਪੁੱਛੋ।"
            ),
        }
        return refusals[lang], citations[:3], True

    # 1. Country comparison queries across all 16 supported countries
    mentioned = []
    if any(k in lower for k in ("usa", "us ", "united states", "america", "अमेरिका", "ਅਮਰੀਕਾ")):
        mentioned.append("USA")
    if any(k in lower for k in ("germany", "german", "deu", "जर्मनी", "ਜਰਮਨੀ")):
        mentioned.append("DEU")
    if any(k in lower for k in ("canada", "canadian", "कनाडा", "ਕੈਨੇਡਾ")):
        mentioned.append("CAN")
    if any(k in lower for k in ("uk", "united kingdom", "britain", "london", "gbr", "यूके", "ਯੂਕੇ")):
        mentioned.append("GBR")
    if any(k in lower for k in ("australia", "sydney", "melbourne", "aus", "ऑस्ट्रेलिया", "ਆਸਟ੍ਰੇਲੀਆ")):
        mentioned.append("AUS")
    if any(k in lower for k in ("ireland", "dublin", "irl", "आयरलैंड", "ਆਇਰਲੈਂਡ")):
        mentioned.append("IRL")
    if any(k in lower for k in ("netherlands", "holland", "dutch", "amsterdam", "delft", "nld")):
        mentioned.append("NLD")
    if any(k in lower for k in ("france", "french", "paris", "fra")):
        mentioned.append("FRA")
    if any(k in lower for k in ("singapore", "sgp", "nus", "ntu")):
        mentioned.append("SGP")
    if any(k in lower for k in ("new zealand", "auckland", "nzl")):
        mentioned.append("NZL")
    if any(k in lower for k in ("switzerland", "swiss", "zurich", "eth", "epfl", "che")):
        mentioned.append("CHE")
    if any(k in lower for k in ("sweden", "swedish", "stockholm", "kth", "swe")):
        mentioned.append("SWE")
    if any(k in lower for k in ("italy", "italian", "milan", "turin", "ita", "polimi")):
        mentioned.append("ITA")
    if any(k in lower for k in ("japan", "japanese", "tokyo", "kyoto", "jpn")):
        mentioned.append("JPN")
    if any(k in lower for k in ("korea", "korean", "seoul", "kaist", "kor")):
        mentioned.append("KOR")
    if any(k in lower for k in ("uae", "dubai", "abu dhabi", "emirates", "are")):
        mentioned.append("ARE")

    if len(mentioned) >= 2:
        a, b = _build_country_comparison_summary(repo, mentioned[0], mentioned[1], loan_amount_inr, tenure_years)
        comp_citations = [
            VedCitation(
                label=f"{a['name']} Official Visa & Macro Reference",
                source_name=a["source_name"],
                source_url=a["source_url"],
                last_updated=a["last_updated"],
                confidence_level=a["confidence_level"],
            ),
            VedCitation(
                label=f"{b['name']} Official Visa & Macro Reference",
                source_name=b["source_name"],
                source_url=b["source_url"],
                last_updated=b["last_updated"],
                confidence_level=b["confidence_level"],
            ),
        ]
        citations = comp_citations + citations[:2]
        if lang == "hi":
            reply = (
                f"**{a['name']} बनाम {b['name']} (डेटाबेस-आधारित तुलना)**\n\n"
                f"• **{a['name']}**: औसत कुल लागत **{_fmt_inr(a['avg_cost_inr'])}** (रेंज {_fmt_inr(a['min_cost_inr'])}–{_fmt_inr(a['max_cost_inr'])}), "
                f"अपेक्षित प्रारंभिक वेतन ~{_fmt_inr(a['avg_salary_inr'])}/वर्ष, पोस्ट-स्टडी वीज़ा **{a['visa_months']} माह** ({a['visa_name']})।\n"
                f"• **{b['name']}**: औसत कुल लागत **{_fmt_inr(b['avg_cost_inr'])}** (रेंज {_fmt_inr(b['min_cost_inr'])}–{_fmt_inr(b['max_cost_inr'])}), "
                f"अपेक्षित प्रारंभिक वेतन ~{_fmt_inr(b['avg_salary_inr'])}/वर्ष, पोस्ट-स्टडी वीज़ा **{b['visa_months']} माह** ({b['visa_name']})।\n\n"
                f"{_fmt_inr(loan_amount_inr)} के ऋण ({tenure_years} वर्ष) पर सबसे कम आजीवन भुगतान वाला विकल्प: "
                f"{a['cheapest_lender']} (~{_fmt_inr(a['cheapest_emi_inr'])}/माह EMI)। सभी आंकड़े नीचे दिए गए स्रोतों से संदर्भित हैं।"
            )
        elif lang == "pa":
            reply = (
                f"**{a['name']} ਬਨਾਮ {b['name']} (ਡੇਟਾਬੇਸ-ਆਧਾਰਿਤ ਤੁਲਨਾ)**\n\n"
                f"• **{a['name']}**: ਔਸਤ ਕੁੱਲ ਖਰਚ **{_fmt_inr(a['avg_cost_inr'])}** (ਰੇਂਜ {_fmt_inr(a['min_cost_inr'])}–{_fmt_inr(a['max_cost_inr'])}), "
                f"ਅਨੁਮਾਨਿਤ ਸ਼ੁਰੂਆਤੀ ਤਨਖਾਹ ~{_fmt_inr(a['avg_salary_inr'])}/ਸਾਲ, ਪੋਸਟ-ਸਟੱਡੀ ਵੀਜ਼ਾ **{a['visa_months']} ਮਹੀਨੇ** ({a['visa_name']})।\n"
                f"• **{b['name']}**: ਔਸਤ ਕੁੱਲ ਖਰਚ **{_fmt_inr(b['avg_cost_inr'])}** (ਰੇਂਜ {_fmt_inr(b['min_cost_inr'])}–{_fmt_inr(b['max_cost_inr'])}), "
                f"ਅਨੁਮਾਨਿਤ ਸ਼ੁਰੂਆਤੀ ਤਨਖਾਹ ~{_fmt_inr(b['avg_salary_inr'])}/ਸਾਲ, ਪੋਸਟ-ਸਟੱਡੀ ਵੀਜ਼ਾ **{b['visa_months']} ਮਹੀਨੇ** ({b['visa_name']})।\n\n"
                f"{_fmt_inr(loan_amount_inr)} ਦੇ ਲੋਨ ({tenure_years} ਸਾਲ) 'ਤੇ ਸਭ ਤੋਂ ਘੱਟ ਕੁੱਲ ਵਾਪਸੀ ਵਾਲਾ ਵਿਕਲਪ: "
                f"{a['cheapest_lender']} (~{_fmt_inr(a['cheapest_emi_inr'])}/ਮਹੀਨਾ EMI)।"
            )
        else:
            reply = (
                f"**{a['name']} vs. {b['name']} — Seeded Reference Comparison**\n\n"
                f"• **{a['name']}**: Avg total cost **{_fmt_inr(a['avg_cost_inr'])}** "
                f"(range {_fmt_inr(a['min_cost_inr'])}–{_fmt_inr(a['max_cost_inr'])}), avg Likely gross salary "
                f"**{_fmt_inr(a['avg_salary_inr'])}/yr**, post-study work runway **{a['visa_months']} months** ({a['visa_name']}).\n"
                f"• **{b['name']}**: Avg total cost **{_fmt_inr(b['avg_cost_inr'])}** "
                f"(range {_fmt_inr(b['min_cost_inr'])}–{_fmt_inr(b['max_cost_inr'])}), avg Likely gross salary "
                f"**{_fmt_inr(b['avg_salary_inr'])}/yr**, post-study work runway **{b['visa_months']} months** ({b['visa_name']}).\n\n"
                f"On a **{_fmt_inr(loan_amount_inr)}** loan ({tenure_years}-yr tenure), the lowest-repayment lender starts near "
                f"**{a['cheapest_lender']}** (~{_fmt_inr(a['cheapest_emi_inr'])}/mo EMI). Lower debt usually yields shorter stress-test burn even where headline salaries are lower."
            )
        return reply, citations, False

    # 2. Moratorium / Simple vs Compound Interest / EMI mechanics
    if any(k in lower for k in ("moratorium", "simple", "compound", "emi", "मोरेटोरियम", "ब्याज", "ਮੋਰੇਟੋਰੀਅਮ", "ਵਿਆਜ")):
        if active_analysis:
            sel = active_analysis.selected_loan
            simple_loans = [l for l in active_analysis.ranked_loans if l.product.moratorium_interest_mode == "simple"]
            comp_loans = [l for l in active_analysis.ranked_loans if l.product.moratorium_interest_mode == "compound"]
            compare_note = ""
            if simple_loans and comp_loans:
                diff = comp_loans[0].moratorium_interest_inr - simple_loans[0].moratorium_interest_inr
                compare_note = (
                    f" In your current calculation, **{simple_loans[0].product.lender_name}** (simple) accrues "
                    f"**{_fmt_inr(simple_loans[0].moratorium_interest_inr)}** during moratorium vs. "
                    f"**{comp_loans[0].product.lender_name}** (compound) at **{_fmt_inr(comp_loans[0].moratorium_interest_inr)}** "
                    f"(a difference of {_fmt_inr(abs(diff))})."
                )
            if lang == "hi":
                reply = (
                    f"**मोरेटोरियम और EMI की कार्यप्रणाली**\n\n"
                    f"• **साधारण ब्याज (Simple Interest)**: पढ़ाई और ग्रेस अवधि ({sel.moratorium_total_months} माह) के दौरान ब्याज केवल निकाली गई मूल राशि (disbursed principal) पर लगता है।\n"
                    f"• **चक्रवृद्धि ब्याज (Compound Interest)**: बिना चुकाए गए ब्याज को हर महीने मूलधन में जोड़ा जाता है, जिससे EMI शुरू होने पर अधिक मूलधन पर ब्याज लगता है।\n"
                    f"• **आपका चयनित ऋण ({sel.product.lender_name})**: मोरेटोरियम ब्याज **{_fmt_inr(sel.moratorium_interest_inr)}**, कुल पुनर्भुगतान मूलधन **{_fmt_inr(sel.repayment_principal_inr)}**, मासिक EMI **{_fmt_inr(sel.monthly_emi_inr)}**।"
                )
            elif lang == "pa":
                reply = (
                    f"**ਮੋਰੇਟੋਰੀਅਮ ਅਤੇ EMI ਕਿਵੇਂ ਕੰਮ ਕਰਦੇ ਹਨ**\n\n"
                    f"• **ਸਧਾਰਨ ਵਿਆਜ (Simple Interest)**: ਪੜ੍ਹਾਈ ਅਤੇ ਗ੍ਰੇਸ ਸਮੇਂ ({sel.moratorium_total_months} ਮਹੀਨੇ) ਦੌਰਾਨ ਵਿਆਜ ਸਿਰਫ਼ ਜਾਰੀ ਕੀਤੀ ਮੂਲ ਰਕਮ 'ਤੇ ਲੱਗਦਾ ਹੈ।\n"
                    f"• **ਚੱਕਰਵਰਤੀ ਵਿਆਜ (Compound Interest)**: ਨਾ ਚੁਕਾਇਆ ਵਿਆਜ ਹਰ ਮਹੀਨੇ ਮੂਲ ਵਿੱਚ ਜੁੜਦਾ ਰਹਿੰਦਾ ਹੈ, ਜਿਸ ਨਾਲ ਕੁੱਲ ਵਾਪਸੀ ਵਧ ਜਾਂਦੀ ਹੈ।\n"
                    f"• **ਤੁਹਾਡਾ ਚੁਣਿਆ ਲੋਨ ({sel.product.lender_name})**: ਮੋਰੇਟੋਰੀਅਮ ਵਿਆਜ **{_fmt_inr(sel.moratorium_interest_inr)}**, ਕੁੱਲ EMI ਮੂਲ **{_fmt_inr(sel.repayment_principal_inr)}**, ਮਹੀਨਾਵਾਰ EMI **{_fmt_inr(sel.monthly_emi_inr)}**।"
                )
            else:
                reply = (
                    f"**How Moratorium Interest & EMI Work on Your Active Plan**\n\n"
                    f"TrueCost models staged 6-month tuition disbursements across your **{sel.moratorium_total_months}-month** moratorium "
                    f"(course duration + grace period). Under **simple interest**, unpaid interest accrues only on disbursed principal. "
                    f"Under **compound interest**, unpaid interest is capitalized monthly so interest earns interest.\n\n"
                    f"For your selected lender (**{sel.product.lender_name}**, `{sel.product.moratorium_interest_mode}` mode at {sel.product.base_interest_rate_pct}%): "
                    f"moratorium interest is **{_fmt_inr(sel.moratorium_interest_inr)}**, repayment principal becomes **{_fmt_inr(sel.repayment_principal_inr)}**, "
                    f"and monthly EMI is **{_fmt_inr(sel.monthly_emi_inr)}** (total lifetime repayment: **{_fmt_inr(sel.total_lifetime_repayment_inr)}**).{compare_note}"
                )
            return reply, citations, False

    # 2b. Degree comparison query (MBA vs MS / Masters payback)
    if ("mba" in lower and ("ms" in lower or "master" in lower or "m.sc" in lower)):
        all_progs = repo.list_programs()
        mbas = [p for p in all_progs if p.degree_level == "MBA / PG"]
        masters = [p for p in all_progs if p.degree_level == "Masters" and p.is_stem]
        def _avg_payback(progs):
            vals = []
            for p in progs:
                c = repo.get_country(p.country_code)
                if not c:
                    continue
                tc = compute_true_cost(p, c)
                net_yr = (p.salary_likely_local * c.inr_per_unit * (1 - c.effective_tax_rate)) - (p.living_monthly_local * c.inr_per_unit * 12)
                if net_yr > 0:
                    vals.append((tc.total_inr_base, p.salary_likely_local * c.inr_per_unit, tc.total_inr_base / net_yr))
            return (
                sum(v[0] for v in vals) / len(vals),
                sum(v[1] for v in vals) / len(vals),
                sum(v[2] for v in vals) / len(vals),
            )
        mba_cost, mba_sal, mba_pb = _avg_payback(mbas)
        ms_cost, ms_sal, ms_pb = _avg_payback(masters)
        reply = (
            f"**MBA / PG vs. STEM Master's — Database Payback Snapshot**\n\n"
            f"• **MBA / PG ({len(mbas)} seeded programs)**: Avg Total Cost **{_fmt_inr(mba_cost)}**, avg Median gross salary **{_fmt_inr(mba_sal)}/yr**, avg base payback **~{mba_pb:.1f} yrs** (net post-tax, post-living surplus basis).\n"
            f"• **STEM Master's ({len(masters)} seeded programs)**: Avg Total Cost **{_fmt_inr(ms_cost)}**, avg Median gross salary **{_fmt_inr(ms_sal)}/yr**, avg base payback **~{ms_pb:.1f} yrs**.\n\n"
            f"MBAs command higher gross pay ceilings but often carry higher sticker tuition and shorter non-STEM visa runways (e.g., 12 mo OPT in the US unless STEM-designated)."
        )
        return reply, citations[:4], False

    # 3. Default / Active Calculation Summary (Affordability, Risk, Stress Test, Best Lender)
    if active_analysis:
        k = active_analysis.kpis
        risk = active_analysis.risk_assessment
        st = active_analysis.stress_test
        top = active_analysis.ranked_loans[0]
        if lang == "hi":
            reply = (
                f"**{active_analysis.program.university_name} ({active_analysis.country.name}) — त्वरित निष्कर्ष**\n\n"
                f"• **कुल वास्तविक लागत**: {_fmt_inr(k.total_real_cost_inr)} ({k.currency_symbol}{k.total_real_cost_local:,.0f})\n"
                f"• **सबसे किफायती ऋण (कमीशन-मुक्त रैंक #1)**: {top.product.lender_name} — कुल आजीवन भुगतान {_fmt_inr(top.total_lifetime_repayment_inr)}, EMI {_fmt_inr(top.monthly_emi_inr)}/माह\n"
                f"• **जोखिम स्कोर**: **{k.risk_level} ({k.risk_score}/100)** — {risk.headline}\n"
                f"• **6-माह बेरोज़गारी स्ट्रेस टेस्ट**: अनुशंसित बफर {_fmt_inr(st.recommended_6m_buffer_inr)}"
                + (f", कमी {_fmt_inr(st.shortfall_inr)} (माह M{st.reserve_depletion_month} में रिज़र्व समाप्त)।" if st.shortfall_inr > 0 else " — वर्तमान रिज़र्व पर्याप्त है।")
            )
        elif lang == "pa":
            reply = (
                f"**{active_analysis.program.university_name} ({active_analysis.country.name}) — ਤੁਰੰਤ ਸਾਰ**\n\n"
                f"• **ਕੁੱਲ ਅਸਲ ਖਰਚ**: {_fmt_inr(k.total_real_cost_inr)} ({k.currency_symbol}{k.total_real_cost_local:,.0f})\n"
                f"• **ਸਭ ਤੋਂ ਸਸਤਾ ਲੋਨ (ਕਮਿਸ਼ਨ-ਮੁਕਤ ਰੈਂਕ #1)**: {top.product.lender_name} — ਕੁੱਲ ਵਾਪਸੀ {_fmt_inr(top.total_lifetime_repayment_inr)}, EMI {_fmt_inr(top.monthly_emi_inr)}/ਮਹੀਨਾ\n"
                f"• **ਜੋਖਮ ਸਕੋਰ**: **{k.risk_level} ({k.risk_score}/100)** — {risk.headline}\n"
                f"• **6-ਮਹੀਨੇ ਦਾ ਸਟ੍ਰੈਸ ਟੈਸਟ**: ਲੋੜੀਂਦਾ ਬਫ਼ਰ {_fmt_inr(st.recommended_6m_buffer_inr)}"
                + (f", ਕਮੀ {_fmt_inr(st.shortfall_inr)} (M{st.reserve_depletion_month} ਵਿੱਚ ਬਫ਼ਰ ਖਤਮ)।" if st.shortfall_inr > 0 else " — ਮੌਜੂਦਾ ਬਫ਼ਰ ਕਾਫ਼ੀ ਹੈ।")
            )
        else:
            reply = (
                f"**Active Workspace Summary — {active_analysis.program.university_name} ({active_analysis.program.course_name})**\n\n"
                f"• **Total Real Cost**: {_fmt_inr(k.total_real_cost_inr)} ({k.currency_symbol}{k.total_real_cost_local:,.0f}) under `{active_analysis.fx_scenario}` FX.\n"
                f"• **Lowest-Cost Lender (Rank #1, Commission-Free)**: **{top.product.lender_name}** at {_fmt_inr(top.total_lifetime_repayment_inr)} total lifetime repayment ({_fmt_inr(top.monthly_emi_inr)}/mo EMI).\n"
                f"• **Risk Score**: **{k.risk_level} ({k.risk_score}/100)** — {risk.headline}. {risk.summary}\n"
                f"• **6-Month Stress Test (M1–M6)**: Recommended reserve is {_fmt_inr(st.recommended_6m_buffer_inr)} "
                + (
                    f"(shortfall of {_fmt_inr(st.shortfall_inr)}; reserve depletes in **M{st.reserve_depletion_month}**)."
                    if st.shortfall_inr > 0
                    else "(fully covered by your current emergency reserve)."
                )
            )
        return reply, citations, False

    return (
        "I am Ved, TrueCost's grounded assistant. Select a university program in Step 1 or ask me to compare USA, Germany, and Canada, or explain moratorium & EMI math.",
        citations,
        False,
    )


async def _call_llm_provider(
    system_prompt: str, user_message: str
) -> Optional[str]:
    if not settings.llm_api_key or settings.llm_provider in ("none", ""):
        return None
    try:
        if settings.llm_provider == "gemini":
            # Native Google Gemini REST API (key sent via header, never in URL logs)
            url = (
                "https://generativelanguage.googleapis.com/v1beta/models/"
                f"{settings.gemini_model}:generateContent"
            )
            async with httpx.AsyncClient(timeout=25.0) as client:
                resp = await client.post(
                    url,
                    headers={
                        "x-goog-api-key": settings.llm_api_key,
                        "content-type": "application/json",
                    },
                    json={
                        "systemInstruction": {"parts": [{"text": system_prompt}]},
                        "contents": [{"role": "user", "parts": [{"text": user_message}]}],
                        "generationConfig": {"temperature": 0.1, "maxOutputTokens": 600},
                    },
                )
                resp.raise_for_status()
                data = resp.json()
                candidates = data.get("candidates") or []
                if candidates:
                    parts = candidates[0].get("content", {}).get("parts") or []
                    text = "".join(p.get("text", "") for p in parts).strip()
                    if text:
                        return text
                return None
        elif settings.llm_provider == "anthropic":
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(
                    "https://api.anthropic.com/v1/messages",
                    headers={
                        "x-api-key": settings.llm_api_key,
                        "anthropic-version": "2023-06-01",
                        "content-type": "application/json",
                    },
                    json={
                        "model": settings.anthropic_model,
                        "max_tokens": 500,
                        "system": system_prompt,
                        "messages": [{"role": "user", "content": user_message}],
                    },
                )
                resp.raise_for_status()
                data = resp.json()
                return data["content"][0]["text"]
        else:
            # OpenAI-compatible chat completions endpoint
            url = settings.llm_base_url.rstrip("/") + "/chat/completions"
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(
                    url,
                    headers={
                        "Authorization": f"Bearer {settings.llm_api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": settings.llm_model,
                        "temperature": 0.1,
                        "max_tokens": 500,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_message},
                        ],
                    },
                )
                resp.raise_for_status()
                data = resp.json()
                return data["choices"][0]["message"]["content"]
    except Exception:
        return None


async def answer_ved_query(
    req: VedChatRequest, repo: TrueCostRepository
) -> VedChatResponse:
    lang = detect_language(req.message, req.language)
    loan_amt = req.loan_amount_inr if req.loan_amount_inr is not None else 4_500_000.0
    tenure = req.tenure_years or 10

    active_analysis: Optional[AnalyzeResponse] = None
    if req.active_program_id:
        program = repo.get_program(req.active_program_id)
        if program:
            country = repo.get_country(program.country_code)
            loans = repo.list_loans(program.country_code, include_sponsored=True)
            if country and loans:
                active_analysis = run_full_analysis(
                    program=program,
                    country=country,
                    loans=loans,
                    loan_amount_inr=loan_amt,
                    tenure_years=tenure,
                    fx_scenario=req.fx_scenario,
                )

    det_reply, citations, refused = _deterministic_reply(
        query=req.message,
        lang=lang,
        repo=repo,
        active_analysis=active_analysis,
        loan_amount_inr=loan_amt,
        tenure_years=tenure,
    )

    if refused or not settings.llm_api_key or settings.llm_provider in ("none", ""):
        return VedChatResponse(
            reply=det_reply,
            detected_language=lang,
            mode="deterministic_rag",
            citations=citations,
            disclaimer=DISCLAIMERS[lang],
            refused_ungrounded=refused,
        )

    # If an LLM API key is configured, strictly ground the LLM in the retrieved JSON context.
    lang_names = {"en": "English", "hi": "Hindi (Devanagari)", "pa": "Punjabi (Gurmukhi)"}
    context_blob = {
        "active_analysis": active_analysis.model_dump() if active_analysis else None,
        "deterministic_baseline": det_reply,
        "citations": [c.model_dump() for c in citations],
    }
    system_prompt = (
        f"You are Ved, TrueCost's calm, modest, commission-free education loan co-pilot. "
        f"Respond strictly in {lang_names[lang]}. "
        "CRITICAL RULES: "
        "1. NEVER invent, extrapolate, or guess any currency figure, interest rate, visa rule, or salary outside the provided JSON context. "
        "2. If a user asks for data not in context, politely refuse and state what is missing. "
        "3. Cite source_name and last_updated dates explicitly. "
        "4. Maintain a sober, institutional tone with no hype or filler.\n\n"
        f"VERIFIED/SEEDED CONTEXT:\n{json.dumps(context_blob, default=str)[:12000]}"
    )

    llm_text = await _call_llm_provider(system_prompt, req.message)
    if llm_text:
        return VedChatResponse(
            reply=llm_text,
            detected_language=lang,
            mode="llm_rag",
            citations=citations,
            disclaimer=DISCLAIMERS[lang],
            refused_ungrounded=False,
        )

    return VedChatResponse(
        reply=det_reply,
        detected_language=lang,
        mode="deterministic_rag",
        citations=citations,
        disclaimer=DISCLAIMERS[lang],
        refused_ungrounded=False,
    )
