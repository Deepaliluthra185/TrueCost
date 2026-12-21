from __future__ import annotations

import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.repository import TrueCostRepository
from app.schemas import VedChatRequest
from app.ved_engine import answer_ved_query, detect_language


def test_detect_language_english_hindi_punjabi() -> None:
    assert detect_language("Compare Germany vs Canada") == "en"
    assert detect_language("जर्मनी बनाम कनाडा कौन बेहतर है?") == "hi"
    assert detect_language("ਜਰਮਨੀ ਬਨਾਮ ਕੈਨੇਡਾ ਦੀ ਤੁਲਨਾ ਦੱਸੋ") == "pa"
    assert detect_language("Compare Germany vs Canada", explicit="pa") == "pa"


@pytest.mark.asyncio
async def test_ved_comparison_citations_and_disclaimer() -> None:
    repo = TrueCostRepository()
    resp = await answer_ved_query(
        VedChatRequest(
            message="Can I afford an MS in Germany vs. Canada?",
            language="en",
            active_program_id="deu-tum-mscs",
            loan_amount_inr=3_500_000,
            tenure_years=10,
        ),
        repo,
    )
    assert resp.detected_language == "en"
    assert "Germany" in resp.reply and "Canada" in resp.reply
    assert len(resp.citations) >= 2
    assert all(c.source_url.startswith("http") and c.last_updated for c in resp.citations)
    assert "not licensed financial" in resp.disclaimer.lower()
    assert resp.refused_ungrounded is False


@pytest.mark.asyncio
async def test_ved_hindi_and_punjabi_responses() -> None:
    repo = TrueCostRepository()
    hi = await answer_ved_query(
        VedChatRequest(
            message="मोरेटोरियम ब्याज कैसे काम करता है?",
            language="auto",
            active_program_id="usa-asu-mscs",
            loan_amount_inr=4_000_000,
        ),
        repo,
    )
    assert hi.detected_language == "hi"
    assert "मोरेटोरियम" in hi.reply
    assert "लाइसेंस प्राप्त वित्तीय" in hi.disclaimer

    pa = await answer_ved_query(
        VedChatRequest(
            message="ਮੋਰੇਟੋਰੀਅਮ ਵਿਆਜ ਕਿਵੇਂ ਕੰਮ ਕਰਦਾ ਹੈ?",
            language="auto",
            active_program_id="usa-asu-mscs",
            loan_amount_inr=4_000_000,
        ),
        repo,
    )
    assert pa.detected_language == "pa"
    assert "ਮੋਰੇਟੋਰੀਅਮ" in pa.reply
    assert "ਲਾਇਸੰਸਸ਼ੁਦਾ ਵਿੱਤੀ" in pa.disclaimer


@pytest.mark.asyncio
async def test_ved_refuses_ungrounded_speculation() -> None:
    repo = TrueCostRepository()
    resp = await answer_ved_query(
        VedChatRequest(
            message="Give me a crypto tip and guaranteed visa hack",
            language="en",
            active_program_id="usa-asu-mscs",
        ),
        repo,
    )
    assert resp.refused_ungrounded is True
    assert "cannot provide figures" in resp.reply.lower()
