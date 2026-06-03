"""Fengshui Fortune API — FastAPI application.

WeChat Mini Program backend for entertainment-oriented
fengshui and fortune readings.

Start with:
    uvicorn app.main:app --reload --port 8000
"""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import CORS_ORIGINS
from .database import create_tables
from .modules import (
    compliance,
    posters,
    profiles,
    reports,
    users,
)

# Ensure static directory exists
STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
STATIC_DIR.mkdir(exist_ok=True)
(STATIC_DIR / "posters").mkdir(exist_ok=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan: create tables on startup."""
    await create_tables()
    yield


app = FastAPI(
    title="Fengshui Fortune API",
    description="知命 — Traditional culture entertainment and self-reflection tool",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files (posters)
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

# Routers
app.include_router(users.router)
app.include_router(profiles.router)
app.include_router(reports.router)
app.include_router(posters.router)
app.include_router(compliance.router)


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "ok",
        "app": "fengshui-fortune-api",
        "version": "1.0.0",
    }
