"""Share poster generation routes.

Generates a simple share poster image server-side using Pillow.
In production, this would use a headless browser or canvas service.
"""

import io
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...database import get_db
from ...models import Report, SharePoster, User
from ...schemas import PosterResponse
from ..users.router import get_current_user

router = APIRouter(prefix="/reports", tags=["posters"])

# Path for storing generated poster images
POSTER_DIR = Path(__file__).resolve().parent.parent.parent.parent / "static" / "posters"


@router.post("/{report_id}/poster", response_model=PosterResponse, status_code=201)
async def create_poster(
    report_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generate a share poster for a report."""
    result = await db.execute(
        select(Report).where(
            Report.id == report_id,
            Report.user_id == user.id,
        )
    )
    report = result.scalar_one_or_none()
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found")

    # Generate poster image
    image_bytes = _generate_poster_image(report)

    # Save to static directory
    POSTER_DIR.mkdir(parents=True, exist_ok=True)
    poster_id = str(uuid.uuid4())
    filename = f"{poster_id}.png"
    filepath = POSTER_DIR / filename
    filepath.write_bytes(image_bytes)

    image_url = f"/static/posters/{filename}"

    # Save record
    poster = SharePoster(
        id=poster_id,
        report_id=report_id,
        user_id=user.id,
        image_url=image_url,
    )
    db.add(poster)
    await db.commit()
    await db.refresh(poster)

    return PosterResponse(
        id=poster.id,
        report_id=poster.report_id,
        image_url=poster.image_url,
        created_at=poster.created_at,
    )


@router.get("/{report_id}/poster", response_model=list[PosterResponse])
async def list_posters(
    report_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get posters for a report."""
    result = await db.execute(
        select(SharePoster).where(
            SharePoster.report_id == report_id,
            SharePoster.user_id == user.id,
        )
    )
    posters = result.scalars().all()
    return [
        PosterResponse(
            id=p.id,
            report_id=p.report_id,
            image_url=p.image_url,
            created_at=p.created_at,
        )
        for p in posters
    ]


def _generate_poster_image(report: Report) -> bytes:
    """Generate a simple poster image with Pillow.

    Layout:
    - White background (750 x 1334)
    - Report title
    - Summary excerpt
    - 2-3 highlights
    - Brand: 知命
    - QR placeholder
    - Small disclaimer
    """
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        # Fallback: return a 1-pixel placeholder
        return b"\x89PNG\r\n\x1a\n" + b"\x00" * 100

    width, height = 750, 1334
    img = Image.new("RGB", (width, height), color="#FFFFFF")
    draw = ImageDraw.Draw(img)

    # Try to load a font, fall back to default
    try:
        # Use system font
        title_font = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", 36)
        body_font = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", 24)
        small_font = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", 18)
        brand_font = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", 28)
    except (OSError, IOError):
        title_font = ImageFont.load_default()
        body_font = ImageFont.load_default()
        small_font = ImageFont.load_default()
        brand_font = ImageFont.load_default()

    y = 80

    # Brand
    draw.text((60, y), "知命", fill="#BFA46A", font=brand_font)
    y += 60

    # Divider
    draw.line([(60, y), (width - 60, y)], fill="#E5E7EB", width=1)
    y += 40

    # Title
    draw.text((60, y), report.title, fill="#111111", font=title_font)
    y += 60

    # Summary
    summary = report.summary[:120]
    draw.text((60, y), summary, fill="#6B7280", font=body_font)
    y += 80

    # Highlights from sections
    sections = report.sections or []
    highlights = []
    for s in sections[:3]:
        items = s.get("items", [])
        if items:
            highlights.extend(items[:2])

    for h in highlights[:4]:
        draw.text((80, y), f"· {h}", fill="#111111", font=body_font)
        y += 40

    y += 60

    # QR placeholder
    draw.rectangle([(275, y), (475, y + 200)], outline="#E5E7EB", width=2)
    draw.text(
        (310, y + 80),
        "扫码查看",
        fill="#6B7280",
        font=small_font,
    )
    y += 240

    # Disclaimer
    disclaimer = report.disclaimer or ""
    draw.text((60, y), disclaimer, fill="#9CA3AF", font=small_font)
    y += 40

    # Brand footer
    draw.text(
        (60, height - 80),
        "知命 · 传统文化娱乐参考",
        fill="#BFA46A",
        font=small_font,
    )

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()
