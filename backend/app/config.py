"""Environment-driven settings for TrueCost backend."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

def _resolve_root_dir() -> Path:
    here = Path(__file__).resolve()
    # Flat deploy bundle (embarko-app/app/config.py -> embarko-app/)
    if (here.parent.parent / "database" / "seeds").is_dir():
        return here.parent.parent
    # Monorepo layout (truecost/backend/app/config.py -> truecost/)
    return here.parent.parent.parent


ROOT_DIR = _resolve_root_dir()
load_dotenv(ROOT_DIR / ".env")


def _default_sqlite_path() -> Path:
    explicit = os.getenv("LOCAL_SQLITE_PATH")
    if explicit:
        return Path(explicit)
    data_dir = os.getenv("DATA_DIR")
    if data_dir:
        return Path(data_dir) / "truecost_local.db"
    return ROOT_DIR / "database" / "truecost_local.db"


@dataclass(frozen=True)
class Settings:
    api_host: str = os.getenv("API_HOST", "127.0.0.1")
    api_port: int = int(os.getenv("PORT") or os.getenv("API_PORT") or "8000")
    cors_origins: tuple[str, ...] = tuple(
        o.strip()
        for o in os.getenv(
            "CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
        ).split(",")
        if o.strip()
    )
    database_url: str = os.getenv("DATABASE_URL", "")
    local_sqlite_path: Path = _default_sqlite_path()
    seeds_dir: Path = ROOT_DIR / "database" / "seeds"
    llm_provider: str = os.getenv("LLM_PROVIDER", "none").lower()
    llm_api_key: str = os.getenv("LLM_API_KEY", "")
    llm_model: str = os.getenv("LLM_MODEL", "gemini-3.5-flash-lite")
    llm_base_url: str = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1")
    gemini_model: str = os.getenv("GEMINI_MODEL") or os.getenv("LLM_MODEL", "gemini-3.5-flash-lite")
    anthropic_model: str = os.getenv("ANTHROPIC_MODEL", "claude-3-5-sonnet-20241022")


settings = Settings()
