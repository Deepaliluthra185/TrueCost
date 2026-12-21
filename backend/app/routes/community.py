"""Community & Alumni submission and separated Q&A board endpoints."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from app.repository import TrueCostRepository
from app.routes.catalog import get_repo
from app.schemas import (
    AlumniSubmissionCreate,
    AlumniSubmissionRecord,
    CommunityPostCreate,
    CommunityPostRecord,
)

router = APIRouter(prefix="/api/alumni", tags=["community"])


@router.get("/submissions", response_model=list[AlumniSubmissionRecord])
def list_submissions(
    country_code: Optional[str] = Query(default=None),
    repo: TrueCostRepository = Depends(get_repo),
) -> list[AlumniSubmissionRecord]:
    return repo.list_alumni_submissions(country_code=country_code)


@router.post("/submissions", response_model=AlumniSubmissionRecord, status_code=201)
def create_submission(
    payload: AlumniSubmissionCreate,
    repo: TrueCostRepository = Depends(get_repo),
) -> AlumniSubmissionRecord:
    try:
        return repo.create_alumni_submission(payload)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/qa", response_model=list[CommunityPostRecord])
def list_qa_posts(
    category: Optional[str] = Query(default=None),
    repo: TrueCostRepository = Depends(get_repo),
) -> list[CommunityPostRecord]:
    if category and category not in ("alumni_qa", "consultant_pitch"):
        raise HTTPException(status_code=400, detail="Invalid category filter.")
    return repo.list_community_posts(category=category)


@router.post("/qa", response_model=CommunityPostRecord, status_code=201)
def create_qa_post(
    payload: CommunityPostCreate,
    repo: TrueCostRepository = Depends(get_repo),
) -> CommunityPostRecord:
    return repo.create_community_post(payload)
