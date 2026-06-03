# 知命 — Fengshui Fortune WeChat Mini Program

A clean, Apple-inspired white minimalist WeChat Mini Program for entertainment-oriented fengshui and fortune readings. Built as a traditional-culture entertainment and self-reflection tool.

> **Disclaimer:** All readings are entertainment and traditional-culture reference only. This app does not provide medical, legal, financial, psychological, or life-decision advice.

---

## Project Structure

```
fengshui-fortune/
├── apps/
│   └── wechat-miniapp/          # Native WeChat Mini Program
│       ├── app.json             # App config with tab bar
│       ├── app.js               # App entry, global state
│       ├── app.wxss             # Global design tokens & styles
│       ├── pages/
│       │   ├── home/            # 首页 — Home with module cards
│       │   ├── bazi-form/       # 八字测算 — Bazi reading form
│       │   ├── daily-fortune/   # 每日运势 — Daily fortune
│       │   ├── compatibility-form/ # 姻缘合盘 — Compatibility form
│       │   ├── report-detail/   # 报告详情 — Report detail view
│       │   ├── reports/         # 报告 — Report list with filters
│       │   ├── profile/         # 我的 — Profile & birth data
│       │   └── disclaimer/      # 免责声明 — Legal disclaimer
│       ├── services/
│       │   └── api.js           # Backend API client
│       └── assets/
│           └── icons/           # Tab bar icons (generate with script)
├── services/
│   └── api/                     # FastAPI backend
│       ├── requirements.txt
│       └── app/
│           ├── main.py          # FastAPI application entry
│           ├── config.py        # Configuration
│           ├── database.py      # SQLAlchemy async engine
│           ├── models.py        # ORM models
│           ├── schemas.py       # Pydantic schemas
│           └── modules/
│               ├── users/       # Auth & user endpoints
│               ├── profiles/    # Birth profile CRUD
│               ├── reports/     # Report generation & listing
│               ├── ai/          # Report engine & bazi integration
│               ├── posters/     # Share poster generation
│               └── compliance/  # Disclaimer & feedback
├── scripts/
│   └── generate_icons.py        # Generate tab bar icon PNGs
├── docs/
│   ├── product/                 # Product specs
│   └── design/                  # Visual design docs
└── README.md
```

---

## Screens

| Screen | Description |
|--------|-------------|
| 首页 (Home) | App name 知命, date greeting, three module cards (八字测算, 每日运势, 姻缘合盘), recent report preview |
| 八字测算 (Bazi) | Birth profile form → Bazi comprehensive report with 7 sections |
| 每日运势 (Daily) | Today's fortune with score, focus, lucky color/direction, suitable/avoid actions |
| 姻缘合盘 (Compatibility) | Two-person birth info form → compatibility report with score |
| 报告详情 (Report Detail) | Full report view, share poster button, disclaimer |
| 报告 (Reports) | Filterable report list (全部/八字/每日/合盘) |
| 我的 (Profile) | User info, saved birth profile, report stats, feedback, disclaimer link |
| 免责声明 (Disclaimer) | Full legal disclaimer text |

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Native WeChat Mini Program (WXML / WXSS / JavaScript) |
| Backend | Python 3.11+ with FastAPI |
| Database | SQLite (local dev) / PostgreSQL (production-ready models) |
| ORM | SQLAlchemy 2.0 (async) |
| Bazi Calculation | Installed `~/.claude/skills/bazi-skill/calculate_bazi.py` (server-side only) |
| Reference Data | Installed `~/.claude/skills/yuan/references/` (server-side only) |
| Poster Generation | Pillow (server-side) |

---

## Quick Start

### Prerequisites

- Python 3.11+
- WeChat DevTools ([download](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html))
- Node.js (optional, for any tooling)

### 1. Clone / Navigate to Project

```bash
cd C:\Users\Admin\fengshui-fortune
```

### 2. Backend Setup

```bash
cd services\api

# Create virtual environment
python -m venv .venv
.venv\Scripts\activate   # Windows
# source .venv/bin/activate  # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Start the API server
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`.

API docs: `http://localhost:8000/docs`

### 3. Generate Tab Bar Icons

```bash
cd scripts
python generate_icons.py
```

This creates the 6 PNG icons required by the Mini Program tab bar.

### 4. WeChat Mini Program Setup

1. Open **WeChat DevTools** (微信开发者工具)
2. Click **Import Project** (导入项目)
3. Select directory: `C:\Users\Admin\fengshui-fortune\apps\wechat-miniapp`
4. Set AppID: Use a test AppID (`wx0000000000000000`) or your registered AppID
5. Click **OK**

The Mini Program will launch in the simulator.

### 5. Configure Backend URL

In `apps/wechat-miniapp/app.js`, update `apiBaseUrl` for your environment:

```javascript
globalData: {
  apiBaseUrl: 'http://localhost:8000',  // local dev
  // apiBaseUrl: 'https://your-domain.com',  // production
}
```

In WeChat DevTools: Settings → Project Settings → uncheck "Verify valid domain" for local development.

### 6. Test the Flow

1. The Home page loads and shows three module cards
2. Tap **八字测算** → fill birth info → generate report → view detail
3. Tap **每日运势** → save birth profile → see today's fortune
4. Tap **姻缘合盘** → fill both profiles → view compatibility
5. Go to **报告** tab → see report history with filters
6. Go to **我的** tab → view profile, stats, disclaimer

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check |
| `POST` | `/auth/wechat-login` | WeChat login (mock in dev) |
| `GET` | `/auth/me` | Get current user |
| `PUT` | `/auth/me/profile` | Update user profile |
| `POST` | `/birth-profiles` | Create birth profile |
| `GET` | `/birth-profiles/me` | List my birth profiles |
| `POST` | `/reports/generate` | Generate a report |
| `GET` | `/reports` | List reports (filter: `?type=bazi`) |
| `GET` | `/reports/{id}` | Get report detail |
| `POST` | `/reports/{id}/poster` | Generate share poster |
| `GET` | `/compliance/disclaimer` | Get disclaimer text |
| `POST` | `/feedback` | Submit feedback |

---

## Skill Integration (Server-Side Only)

The backend integrates installed Claude skills for bazi chart calculation:

- **`~/.claude/skills/bazi-skill/calculate_bazi.py`** — Called via subprocess to compute bazi charts from birth data. Returns structured JSON for report enrichment.
- **`~/.claude/skills/yuan/references/`** — Reference data for chenggu (称骨), numerology, ziwei (紫微), western/vedic astrology. Available for future enrichment.

**Important:** These skill paths and scripts run entirely server-side. No raw skill files, private prompts, or internal reasoning are exposed to the WeChat Mini Program frontend.

For MVP, if the bazi Python script is unavailable (missing dependencies), the engine falls back to rule-based templates that still produce polished entertainment reports.

---

## Design System

| Token | Value |
|-------|-------|
| Background | `#FFFFFF` |
| Primary Text | `#111111` |
| Secondary Text | `#6B7280` |
| Divider | `#E5E7EB` |
| Surface | `#F8F8F8` |
| Accent Gold | `#BFA46A` |
| Accent Green | `#6FA89A` |
| Card Radius | 8px |
| Font | System (PingFang SC / Microsoft YaHei) |

---

## Compliance

Every generated report includes:

```
本内容仅供娱乐和传统文化参考，不构成现实决策建议。
```

The app:
- Avoids fear-based or deterministic language
- Does not provide medical, legal, financial, or psychological advice
- Frames all readings as entertainment and traditional-culture reference
- Includes a full disclaimer page accessible from Profile

---

## MVP Scope

### Included
- WeChat login (mock in dev, real in production)
- Birth profile management
- Bazi comprehensive report
- Daily fortune (stable per user per day)
- Relationship compatibility report
- Report history with type filters
- Share poster generation
- Disclaimer and compliance content
- Feedback submission

### Excluded (Phase 2+)
- Paid consultations / membership
- Human consultant marketplace
- WeChat Pay integration
- Native iOS/Android apps
- Real-time chat / consultation booking

---

## Development Notes

- The daily fortune is **stable** — same user on the same day always gets the same result (uses ordinal date as seed).
- The compatibility form saves only Person A's profile; Person B's data is used ephemerally for the report.
- In dev mode, WeChat login accepts any code as an openid (prefixed with `dev_`). Set `WECHAT_APP_ID` and `WECHAT_APP_SECRET` env vars for production.
- Reports are stored in SQLite locally. For production, switch to PostgreSQL by setting `DATABASE_URL`.
- Share posters are rendered server-side with Pillow and served from `/static/posters/`.

---

## Running Tests

```bash
cd services\api
pip install pytest pytest-asyncio httpx
pytest tests/ -v
```

---

## License

Proprietary. All rights reserved.
