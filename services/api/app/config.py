"""Application configuration."""

import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent.parent

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    f"sqlite+aiosqlite:///{PROJECT_ROOT / 'fengshui.db'}",
)

SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 30  # 30 days

# WeChat Mini Program config
WECHAT_APP_ID = os.getenv("WECHAT_APP_ID", "")
WECHAT_APP_SECRET = os.getenv("WECHAT_APP_SECRET", "")

# Skill paths for bazi calculation
BAZI_SKILL_DIR = os.getenv(
    "BAZI_SKILL_DIR",
    str(Path.home() / ".claude" / "skills" / "bazi-skill"),
)
CHENGGU_LOOKUP_PATH = os.getenv(
    "CHENGGU_LOOKUP_PATH",
    str(
        Path.home()
        / ".claude"
        / "skills"
        / "yuan"
        / "references"
        / "chenggu"
        / "references"
        / "lookup_tables.json"
    ),
)

# AI model config (for report generation via Claude API or similar)
AI_MODEL_NAME = os.getenv("AI_MODEL_NAME", "claude-sonnet-4-6")
AI_MAX_TOKENS = int(os.getenv("AI_MAX_TOKENS", "4096"))

# CORS
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "*").split(",")
