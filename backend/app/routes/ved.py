"""Ved Multilingual Grounded Assistant endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.repository import TrueCostRepository
from app.routes.catalog import get_repo
from app.schemas import VedChatRequest, VedChatResponse
from app.ved_engine import answer_ved_query

router = APIRouter(prefix="/api/ved", tags=["ved"])


@router.post("/chat", response_model=VedChatResponse)
async def ved_chat(
    req: VedChatRequest,
    repo: TrueCostRepository = Depends(get_repo),
) -> VedChatResponse:
    return await answer_ved_query(req, repo)
