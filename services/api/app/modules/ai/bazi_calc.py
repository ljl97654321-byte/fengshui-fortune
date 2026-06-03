"""Bazi calculation wrapper that calls the installed bazi-skill Python script.

This module wraps the calculate_bazi.py script from ~/.claude/skills/bazi-skill/
to produce structured bazi chart data for report generation.

All skill paths and prompt templates remain server-side only.
"""

from __future__ import annotations

import json
import subprocess
import sys
from datetime import date, time
from pathlib import Path
from typing import Any, Optional

from ...config import BAZI_SKILL_DIR


def _find_python() -> str:
    """Find the Python interpreter, preferring the skill's venv."""
    skill_dir = Path(BAZI_SKILL_DIR)
    venv_python = skill_dir / ".venv" / "bin" / "python"
    # Windows venv path
    if sys.platform == "win32":
        venv_python = skill_dir / ".venv" / "Scripts" / "python.exe"
    if venv_python.exists():
        return str(venv_python)
    return sys.executable


def calculate_bazi_chart(
    *,
    birth_date: date,
    birth_time: time,
    gender: str,  # 'male' -> 'M', 'female' -> 'F'
    birthplace: str,
    calendar_type: str = "gregorian",
    name: Optional[str] = None,
) -> dict[str, Any]:
    """Run the bazi-skill calculate_bazi.py script and return structured chart data.

    Returns the JSON output from the script, or a fallback minimal result
    if the script cannot be executed.
    """
    skill_dir = Path(BAZI_SKILL_DIR)
    script = skill_dir / "calculate_bazi.py"
    python = _find_python()

    gender_code = "M" if gender == "male" else "F"

    params = {
        "year": birth_date.year,
        "month": birth_date.month,
        "day": birth_date.day,
        "hour": birth_time.hour,
        "minute": birth_time.minute,
        "gender": gender_code,
        "birth_place": birthplace,
        "calendar_type": calendar_type,
    }

    # Try running the script
    if script.exists():
        try:
            result = subprocess.run(
                [python, str(script), "--json", json.dumps(params)],
                capture_output=True,
                text=True,
                timeout=30,
                cwd=str(skill_dir),
            )
            if result.returncode == 0 and result.stdout.strip():
                return json.loads(result.stdout)
        except (subprocess.TimeoutExpired, json.JSONDecodeError, OSError):
            pass

    # Fallback: generate a basic structure using the params
    return _fallback_bazi_chart(params)


def _fallback_bazi_chart(params: dict) -> dict:
    """Minimal fallback when the bazi script is unavailable."""
    return {
        "input": params,
        "status": "fallback",
        "note": "Bazi calculation script not available. Using basic reference data.",
        "chart": {
            "year_pillar": {"stem": "—", "branch": "—"},
            "month_pillar": {"stem": "—", "branch": "—"},
            "day_pillar": {"stem": "—", "branch": "—"},
            "hour_pillar": {"stem": "—", "branch": "—"},
        },
    }


def calculate_chenggu_weight(
    birth_year: int,
    birth_month: int,
    birth_day: int,
) -> Optional[dict]:
    """Calculate Cheng Gu (称骨) bone weight from lookup tables.

    Uses the lookup tables from the installed yuan skill references.
    """
    from ...config import CHENGGU_LOOKUP_PATH

    lookup_path = Path(CHENGGU_LOOKUP_PATH)
    if not lookup_path.exists():
        return None

    try:
        tables = json.loads(lookup_path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return None

    # Simple lookup — would need full sexagenary cycle calculation for real use
    return {
        "status": "reference_available",
        "lookup_path": str(lookup_path),
        "note": "Full chenggu calculation requires sexagenary year stem-branch mapping.",
    }
