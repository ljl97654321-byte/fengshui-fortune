"""Birth profile routes."""

import uuid
from datetime import time

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...database import get_db
from ...models import BirthProfile, User
from ...schemas import BirthProfileCreate, BirthProfileResponse
from ..users.router import get_current_user

router = APIRouter(prefix="/birth-profiles", tags=["birth-profiles"])


@router.post("", response_model=BirthProfileResponse, status_code=201)
async def create_birth_profile(
    body: BirthProfileCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Save a birth profile for the current user."""
    # Parse time
    parts = body.birth_time.split(":")
    t = time(int(parts[0]), int(parts[1]), int(parts[2]) if len(parts) > 2 else 0)

    profile = BirthProfile(
        id=str(uuid.uuid4()),
        user_id=user.id,
        name=body.name,
        gender=body.gender,
        birth_date=body.birth_date,
        birth_time=t,
        birthplace=body.birthplace,
        calendar_type=body.calendar_type,
    )
    db.add(profile)
    await db.commit()
    await db.refresh(profile)

    return BirthProfileResponse(
        id=profile.id,
        name=profile.name,
        gender=profile.gender,
        birth_date=profile.birth_date,
        birth_time=str(profile.birth_time),
        birthplace=profile.birthplace,
        calendar_type=profile.calendar_type,
        created_at=profile.created_at,
    )


@router.get("/me", response_model=list[BirthProfileResponse])
async def get_my_profiles(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all birth profiles for the current user."""
    result = await db.execute(
        select(BirthProfile)
        .where(BirthProfile.user_id == user.id)
        .order_by(BirthProfile.created_at.desc())
    )
    profiles = result.scalars().all()
    return [
        BirthProfileResponse(
            id=p.id,
            name=p.name,
            gender=p.gender,
            birth_date=p.birth_date,
            birth_time=str(p.birth_time),
            birthplace=p.birthplace,
            calendar_type=p.calendar_type,
            created_at=p.created_at,
        )
        for p in profiles
    ]


@router.get("/{profile_id}", response_model=BirthProfileResponse)
async def get_birth_profile(
    profile_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(BirthProfile).where(
            BirthProfile.id == profile_id,
            BirthProfile.user_id == user.id,
        )
    )
    p = result.scalar_one_or_none()
    if p is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    return BirthProfileResponse(
        id=p.id,
        name=p.name,
        gender=p.gender,
        birth_date=p.birth_date,
        birth_time=str(p.birth_time),
        birthplace=p.birthplace,
        calendar_type=p.calendar_type,
        created_at=p.created_at,
    )
