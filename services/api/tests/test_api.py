"""Basic API tests using FastAPI TestClient."""

import pytest
from httpx import ASGITransport, AsyncClient

from ..app.main import app


@pytest.fixture
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.mark.asyncio
async def test_health_check(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"


@pytest.mark.asyncio
async def test_disclaimer(client):
    resp = await client.get("/compliance/disclaimer")
    assert resp.status_code == 200
    data = resp.json()
    assert "免责声明" in data["text"]
    assert data["version"] == "1.0.0"


@pytest.mark.asyncio
async def test_wechat_login_mock(client):
    """Test that mock WeChat login works in dev mode."""
    resp = await client.post("/auth/wechat-login", json={"code": "test_code_123"})
    assert resp.status_code == 200
    data = resp.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
