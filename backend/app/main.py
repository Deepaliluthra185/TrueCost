"""TrueCost FastAPI Application Entrypoint."""

from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.routes import analyze, catalog, community, ved

app = FastAPI(
    title="TrueCost API",
    description=(
        "Commission-free Total Cost & Education Loan ROI Co-Pilot for international students. "
        "All financial math is strictly deterministic and source-cited."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(catalog.router)
app.include_router(analyze.router)
app.include_router(community.router)
app.include_router(ved.router)


@app.get("/health", tags=["health"])
def health_check() -> dict:
    llm_active = bool(settings.llm_api_key and settings.llm_provider != "none")
    return {
        "status": "ok",
        "service": "truecost-api",
        "llm_mode": "llm_rag" if llm_active else "deterministic_rag",
        "llm_provider": settings.llm_provider if llm_active else "none",
    }


# Serve static Next.js export on single-process deployments (e.g., Embarko)
_STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
if _STATIC_DIR.is_dir():
    app.mount("/", StaticFiles(directory=str(_STATIC_DIR), html=True), name="static")
