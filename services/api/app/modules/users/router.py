"""User auth and profile routes."""

import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...config import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    ALGORITHM,
    SECRET_KEY,
    WECHAT_APP_ID,
    WECHAT_APP_SECRET,
)
from ...database import get_db
from ...models import User
from ...schemas import TokenResponse, UserResponse, UserProfile, WeChatLoginRequest
from jose import jwt

router = APIRouter(prefix="/auth", tags=["auth"])

_bearer_scheme = HTTPBearer(auto_error=False)


def _create_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {"sub": user_id, "exp": expire}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(_bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Extract current user from Bearer token. Used as a FastAPI dependency."""
    if credentials is None:
        raise HTTPException(status_code=401, detail="Not authenticated")

    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return user


@router.post("/wechat-login", response_model=TokenResponse)
async def wechat_login(req: WeChatLoginRequest, db: AsyncSession = Depends(get_db)):
    """Mock WeChat login for local development.

    In production, this exchanges the WeChat code for an openid via:
    https://api.weixin.qq.com/sns/jscode2session
    """
    if WECHAT_APP_ID and WECHAT_APP_SECRET:
        import httpx

        async with httpx.AsyncClient() as client:
            resp = await client.get(
                "https://api.weixin.qq.com/sns/jscode2session",
                params={
                    "appid": WECHAT_APP_ID,
                    "secret": WECHAT_APP_SECRET,
                    "js_code": req.code,
                    "grant_type": "authorization_code",
                },
            )
            data = resp.json()
            openid = data.get("openid")
            if not openid:
                raise HTTPException(status_code=400, detail="WeChat login failed")
    else:
        # Dev mode: use code directly as openid
        openid = f"dev_{req.code}" if not req.code.startswith("dev_") else req.code

    # Upsert user
    result = await db.execute(
        select(User).where(User.wechat_openid == openid)
    )
    user = result.scalar_one_or_none()
    if user is None:
        user = User(
            id=str(uuid.uuid4()),
            wechat_openid=openid,
            nickname=None,
            avatar_url=None,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)

    token = _create_token(user.id)
    return TokenResponse(access_token=token)


@router.get("/me", response_model=UserResponse)
async def get_me(user: User = Depends(get_current_user)):
    return user


@router.put("/me/profile", response_model=UserResponse)
async def update_profile(
    profile: UserProfile,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if profile.nickname is not None:
        user.nickname = profile.nickname
    if profile.avatar_url is not None:
        user.avatar_url = profile.avatar_url
    await db.commit()
    await db.refresh(user)
    return user
