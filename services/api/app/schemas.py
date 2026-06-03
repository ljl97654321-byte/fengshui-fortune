"""Pydantic schemas for API request/response validation."""

from datetime import date, datetime, time
from typing import List, Optional

from pydantic import BaseModel, Field


# ── Auth ──────────────────────────────────────────────

class WeChatLoginRequest(BaseModel):
    code: str = Field(..., description="WeChat wx.login() code")


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ── User / Profile ────────────────────────────────────

class UserProfile(BaseModel):
    nickname: Optional[str] = None
    avatar_url: Optional[str] = None


class UserResponse(BaseModel):
    id: str
    wechat_openid: str
    nickname: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: datetime


# ── Birth Profile ─────────────────────────────────────

class BirthProfileCreate(BaseModel):
    name: Optional[str] = None
    gender: str = Field(..., pattern="^(male|female|other)$")
    birth_date: date
    birth_time: str = Field(..., description="ISO time, e.g. '14:30:00'")
    birthplace: str = Field(..., min_length=1)
    calendar_type: str = Field(default="gregorian", pattern="^(gregorian|lunar)$")


class BirthProfileResponse(BaseModel):
    id: str
    name: Optional[str] = None
    gender: str
    birth_date: date
    birth_time: str
    birthplace: str
    calendar_type: str
    created_at: datetime


# ── Report ────────────────────────────────────────────

class ReportSection(BaseModel):
    title: str
    body: str
    items: List[str] = []


class ReportGenerateRequest(BaseModel):
    type: str = Field(..., pattern="^(bazi|daily_fortune|compatibility)$")
    birth_profile_id: str
    # For compatibility: person B's info
    partner_birth_date: Optional[date] = None
    partner_birth_time: Optional[str] = None
    partner_gender: Optional[str] = None
    partner_birthplace: Optional[str] = None
    relationship_type: Optional[str] = Field(
        default=None, pattern="^(romantic|friendship|business)$"
    )


class ReportResponse(BaseModel):
    id: str
    type: str
    title: str
    summary: str
    sections: List[ReportSection]
    tags: List[str] = []
    share_text: Optional[str] = None
    disclaimer: str
    created_at: datetime


class ReportListItem(BaseModel):
    id: str
    type: str
    title: str
    summary: str
    tags: List[str] = []
    created_at: datetime


# ── Poster ────────────────────────────────────────────

class PosterResponse(BaseModel):
    id: str
    report_id: str
    image_url: str
    created_at: datetime


# ── Compliance ────────────────────────────────────────

class DisclaimerResponse(BaseModel):
    text: str
    version: str


# ── Feedback ──────────────────────────────────────────

class FeedbackCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)
    contact: Optional[str] = None


class FeedbackResponse(BaseModel):
    id: str
    content: str
    created_at: datetime
