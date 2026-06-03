"""Compliance routes: disclaimer, feedback, privacy."""

import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from ...database import get_db
from ...models import Feedback, User
from ...schemas import DisclaimerResponse, FeedbackCreate, FeedbackResponse
from ..users.router import get_current_user

router = APIRouter(tags=["compliance"])

DISCLAIMER_TEXT = """免责声明

本小程序（知命）提供的所有内容，包括八字测算、每日运势、姻缘合盘等报告，仅供娱乐和传统文化参考，不构成任何形式的现实决策建议。

1. 本内容不构成医学诊断、治疗建议或健康指导。如有健康问题，请咨询专业医疗机构。
2. 本内容不构成法律建议。如有法律问题，请咨询专业律师。
3. 本内容不构成心理咨询或治疗。如有心理健康方面的困扰，请寻求专业心理医生的帮助。
4. 本内容不构成财务或投资建议。投资和财务决策请咨询持牌专业人士。
5. 本内容不构成人生重大决策的依据。升学、就业、婚姻、搬迁等重要决定，请结合自身实际情况和多方建议做出判断。

命理学是中国传统文化的一部分，我们以尊重和传承的态度呈现相关内容，但请理性看待，切勿过度依赖。

用户应基于自身实际情况做出所有重要决策。本平台不对用户基于报告内容做出的任何决定承担法律责任。

如您对本免责声明有任何疑问，请通过意见反馈功能联系我们。"""


@router.get("/compliance/disclaimer", response_model=DisclaimerResponse)
async def get_disclaimer():
    """Return the app's disclaimer text."""
    return DisclaimerResponse(text=DISCLAIMER_TEXT, version="1.0.0")


@router.post("/feedback", response_model=FeedbackResponse, status_code=201)
async def submit_feedback(
    body: FeedbackCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Submit user feedback."""
    fb = Feedback(
        id=str(uuid.uuid4()),
        user_id=user.id,
        content=body.content,
        contact=body.contact,
    )
    db.add(fb)
    await db.commit()
    await db.refresh(fb)
    return FeedbackResponse(
        id=fb.id,
        content=fb.content,
        created_at=fb.created_at,
    )
