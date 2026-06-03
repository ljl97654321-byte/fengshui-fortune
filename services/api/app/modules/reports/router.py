"""Report generation and retrieval routes."""

import uuid
from datetime import date, datetime, time

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...database import get_db
from ...models import AIGenerationLog, BirthProfile, Report, User
from ...schemas import (
    ReportGenerateRequest,
    ReportListItem,
    ReportResponse,
    ReportSection,
)
from ..ai.engine import ReportEngine
from ..users.router import get_current_user

router = APIRouter(prefix="/reports", tags=["reports"])

# Allowed report types
ALLOWED_TYPES = {"bazi", "daily_fortune", "compatibility"}


@router.post("/generate", response_model=ReportResponse, status_code=201)
async def generate_report(
    body: ReportGenerateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generate a new report.

    - bazi: requires a saved birth profile
    - daily_fortune: requires a saved birth profile, uses today's date
    - compatibility: requires a saved birth profile + partner info
    """
    if body.type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Invalid report type")

    # Fetch birth profile
    result = await db.execute(
        select(BirthProfile).where(
            BirthProfile.id == body.birth_profile_id,
            BirthProfile.user_id == user.id,
        )
    )
    profile = result.scalar_one_or_none()
    if profile is None:
        raise HTTPException(status_code=404, detail="Birth profile not found")

    engine = ReportEngine()

    # Generate report based on type
    try:
        if body.type == "bazi":
            report_data = await engine.generate_bazi_report(
                birth_date=profile.birth_date,
                birth_time=profile.birth_time,
                gender=profile.gender,
                birthplace=profile.birthplace,
                calendar_type=profile.calendar_type,
                name=profile.name,
            )
        elif body.type == "daily_fortune":
            # Stable: same user + same date = same result
            # Check if one already exists for today
            today = date.today()
            existing = await db.execute(
                select(Report).where(
                    Report.user_id == user.id,
                    Report.type == "daily_fortune",
                )
            )
            for r in existing.scalars().all():
                import json

                snap = r.input_snapshot or {}
                snap_date = snap.get("target_date")
                if snap_date == str(today):
                    # Return existing report
                    return _report_to_response(r)

            report_data = await engine.generate_daily_fortune(
                birth_date=profile.birth_date,
                birth_time=profile.birth_time,
                gender=profile.gender,
                birthplace=profile.birthplace,
                calendar_type=profile.calendar_type,
                target_date=today,
            )
            report_data["input_snapshot"] = {"target_date": str(today)}
        elif body.type == "compatibility":
            if not all(
                [
                    body.partner_birth_date,
                    body.partner_birth_time,
                    body.partner_gender,
                    body.partner_birthplace,
                ]
            ):
                raise HTTPException(
                    status_code=400,
                    detail="Partner birth info required for compatibility",
                )

            partner_time_parts = body.partner_birth_time.split(":")
            partner_time = time(
                int(partner_time_parts[0]),
                int(partner_time_parts[1]),
                int(partner_time_parts[2]) if len(partner_time_parts) > 2 else 0,
            )

            person_a = {
                "birth_date": profile.birth_date,
                "birth_time": profile.birth_time,
                "gender": profile.gender,
                "birthplace": profile.birthplace,
                "calendar_type": profile.calendar_type,
            }
            person_b = {
                "birth_date": body.partner_birth_date,
                "birth_time": partner_time,
                "gender": body.partner_gender,
                "birthplace": body.partner_birthplace,
                "calendar_type": "gregorian",
            }
            report_data = await engine.generate_compatibility_report(
                person_a=person_a,
                person_b=person_b,
                relationship_type=body.relationship_type or "romantic",
            )
    except Exception as e:
        # Log failure
        log = AIGenerationLog(
            id=str(uuid.uuid4()),
            user_id=user.id,
            report_type=body.type,
            prompt_version=f"{body.type}_v1",
            model_name="rule-engine",
            status="failed",
            error_message=str(e),
        )
        db.add(log)
        await db.commit()
        raise HTTPException(status_code=500, detail=f"Report generation failed: {e}")

    # Save report
    input_snapshot = report_data.pop("input_snapshot", {
        "birth_profile_id": body.birth_profile_id
    })

    report = Report(
        id=str(uuid.uuid4()),
        user_id=user.id,
        type=report_data["type"],
        title=report_data["title"],
        summary=report_data["summary"],
        sections=report_data["sections"],
        tags=report_data["tags"],
        input_snapshot=input_snapshot,
        disclaimer=report_data["disclaimer"],
        share_text=report_data.get("share_text"),
    )
    db.add(report)

    # Log successful generation
    log = AIGenerationLog(
        id=str(uuid.uuid4()),
        report_id=report.id,
        user_id=user.id,
        report_type=body.type,
        prompt_version=f"{body.type}_v1",
        model_name="rule-engine",
        status="success",
    )
    db.add(log)
    await db.commit()
    await db.refresh(report)

    return _report_to_response(report)


@router.get("", response_model=list[ReportListItem])
async def list_reports(
    type: str = Query(default=None, pattern="^(bazi|daily_fortune|compatibility)$"),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List reports for the current user, optionally filtered by type."""
    stmt = select(Report).where(Report.user_id == user.id)
    if type:
        stmt = stmt.where(Report.type == type)
    stmt = stmt.order_by(Report.created_at.desc()).limit(50)

    result = await db.execute(stmt)
    reports = result.scalars().all()
    return [
        ReportListItem(
            id=r.id,
            type=r.type,
            title=r.title,
            summary=r.summary[:100] if r.summary else "",
            tags=r.tags or [],
            created_at=r.created_at,
        )
        for r in reports
    ]


@router.get("/{report_id}", response_model=ReportResponse)
async def get_report(
    report_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a single report by ID."""
    result = await db.execute(
        select(Report).where(
            Report.id == report_id,
            Report.user_id == user.id,
        )
    )
    r = result.scalar_one_or_none()
    if r is None:
        raise HTTPException(status_code=404, detail="Report not found")
    return _report_to_response(r)


def _report_to_response(r: Report) -> ReportResponse:
    sections_data = r.sections or []
    return ReportResponse(
        id=r.id,
        type=r.type,
        title=r.title,
        summary=r.summary,
        sections=[
            ReportSection(
                title=s.get("title", ""),
                body=s.get("body", ""),
                items=s.get("items", []),
            )
            for s in sections_data
        ],
        tags=r.tags or [],
        share_text=r.share_text,
        disclaimer=r.disclaimer,
        created_at=r.created_at,
    )
