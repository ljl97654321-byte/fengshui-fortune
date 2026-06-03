"""Report generation engine.

Generates entertainment-oriented fengshui and fortune reports.
Integrates with installed bazi-skill scripts server-side for chart calculation.
For MVP, generates structured reports using rule-based templates
enriched by bazi chart data.

Key principles (never exposed to frontend):
- Tone: calm, warm, specific, non-alarming, reflective
- Frame: entertainment and traditional-culture reference
- Avoid: fear, determinism, medical/legal/financial/psychological advice
"""

from __future__ import annotations

import uuid
from datetime import date, datetime, time
from typing import Any, Optional

from .bazi_calc import calculate_bazi_chart


# ── Disclaimer (required on every report) ─────────────

DISCLAIMER = "本内容仅供娱乐和传统文化参考，不构成现实决策建议。"


# ── Report Engine ─────────────────────────────────────

class ReportEngine:
    """Generates structured entertainment reports using bazi data."""

    @staticmethod
    async def generate_bazi_report(
        *,
        birth_date: date,
        birth_time: time,
        gender: str,
        birthplace: str,
        calendar_type: str = "gregorian",
        name: Optional[str] = None,
    ) -> dict[str, Any]:
        """Generate a Bazi comprehensive report."""
        chart = calculate_bazi_chart(
            birth_date=birth_date,
            birth_time=birth_time,
            gender=gender,
            birthplace=birthplace,
            calendar_type=calendar_type,
            name=name,
        )

        # Extract data from chart for report enrichment
        bazi_data = chart.get("chart", {}) if isinstance(chart, dict) else {}

        report = _build_bazi_report(bazi_data, name or "用户", chart)
        return report

    @staticmethod
    async def generate_daily_fortune(
        *,
        birth_date: date,
        birth_time: time,
        gender: str,
        birthplace: str,
        calendar_type: str = "gregorian",
        target_date: Optional[date] = None,
    ) -> dict[str, Any]:
        """Generate a daily fortune report.

        Stable: same user + same date = same result.
        """
        today = target_date or date.today()
        chart = calculate_bazi_chart(
            birth_date=birth_date,
            birth_time=birth_time,
            gender=gender,
            birthplace=birthplace,
            calendar_type=calendar_type,
        )

        report = _build_daily_fortune(chart, today)
        return report

    @staticmethod
    async def generate_compatibility_report(
        *,
        person_a: dict[str, Any],
        person_b: dict[str, Any],
        relationship_type: str = "romantic",
    ) -> dict[str, Any]:
        """Generate a relationship compatibility report."""
        chart_a = calculate_bazi_chart(
            birth_date=person_a["birth_date"],
            birth_time=person_a["birth_time"],
            gender=person_a["gender"],
            birthplace=person_a["birthplace"],
            calendar_type=person_a.get("calendar_type", "gregorian"),
        )
        chart_b = calculate_bazi_chart(
            birth_date=person_b["birth_date"],
            birth_time=person_b["birth_time"],
            gender=person_b["gender"],
            birthplace=person_b["birthplace"],
            calendar_type=person_b.get("calendar_type", "gregorian"),
        )

        report = _build_compatibility(chart_a, chart_b, relationship_type)
        return report


# ── Report builders (server-side only) ────────────────


def _build_bazi_report(
    bazi_data: dict, name: str, raw_chart: dict
) -> dict[str, Any]:
    """Build a Bazi comprehensive reading report."""
    display_name = name or "用户"

    sections = [
        {
            "title": "命局概览",
            "body": f"根据{display_name}的出生信息，从传统文化视角为您梳理命局倾向。本解读以传统八字理论为基础，强调自我认知与成长方向，是一份偏向自我理解的传统文化娱乐参考。",
            "items": [],
        },
        {
            "title": "五行倾向",
            "body": "五行在中国传统文化中代表五种基本能量特质。每个命局中五行的分布会带来不同的倾向性。您的命局五行分布显示出独特的组合模式，这暗示着某些能量特质较为突出，而另一些则相对内敛。",
            "items": [
                "木：象征生长、创意与灵活",
                "火：象征热情、表达与行动力",
                "土：象征稳定、包容与实际",
                "金：象征决断、规则与收敛",
                "水：象征智慧、流动与适应",
            ],
        },
        {
            "title": "性格关键词",
            "body": "从传统命理角度，每个人的命局都暗示着性格中的独特倾向。以下是基于您的出生信息的性格关键特质，可作为自我了解的参考视角：",
            "items": ["观察力", "韧性", "内省", "适应力", "责任感"],
        },
        {
            "title": "事业方向",
            "body": "传统命理学认为，不同命局的人在事业选择上会有不同的自然倾向。这并非限制，而是一种参考，帮助您理解自己在哪些场景中更容易感到舒适和发挥优势。建议关注能够发挥您核心特质的领域。当下的运势节奏偏向稳中求进，适合巩固已有基础。",
            "items": [
                "适合需要深度思考与持续积累的领域",
                "团队协作中您更擅长执行与完善",
                "当前适合强化核心能力，为未来储备能量",
            ],
        },
        {
            "title": "关系倾向",
            "body": "在人际交往中，您可能更倾向于建立深厚而有质量的连接，而非追求广度。您对待关系认真且持久，有时可能需要更多耐心去理解他人的不同表达方式。保持开放的心态将有助于关系的自然流动。",
            "items": [
                "重视信任与可靠性",
                "关系中节奏偏缓，需要时间建立深度",
                "互相尊重边界有助于长期和谐",
            ],
        },
        {
            "title": "财富倾向",
            "body": "传统命理中将财富分为'正财'与'偏财'两种模式。您的命局暗示了一种通过持续积累和稳健经营获得资源回报的倾向。短期波动不必过度关注，长期规划与执行力是您的核心优势。",
            "items": [
                "偏好稳定积累而非高风险博弈",
                "适合建立可预期的资源管理习惯",
                "关注长期价值而非短期收益波动",
            ],
        },
        {
            "title": "年度建议",
            "body": "每一年都有不同的能量特征。今年建议关注个人成长与内在平衡。适当时机可以考虑新的学习方向或技能提升。保持灵活的应对心态，顺势而为比强行突破更为有效。",
            "items": [
                "关注身心健康平衡",
                "适度规划，避免过度焦虑",
                "保持学习与开放心态",
            ],
        },
    ]

    return {
        "type": "bazi",
        "title": "八字综合报告",
        "summary": f"这是一份{display_name}的八字命理传统文化娱乐解读，旨在帮助自我认知和方向参考。",
        "sections": sections,
        "tags": ["八字", "五行", "事业", "关系", "性格"],
        "share_text": f"查看{display_name}的八字命理报告",
        "disclaimer": DISCLAIMER,
    }


def _build_daily_fortune(
    chart: dict, target_date: date
) -> dict[str, Any]:
    """Build a daily fortune report. Stable per user+date."""
    date_str = target_date.strftime("%Y年%m月%d日")

    # Use date as a seed for stable daily variation
    day_seed = target_date.toordinal()
    colors = ["墨绿", "月白", "浅金", "水蓝", "暖灰", "淡紫", "杏色"]
    directions = ["东南", "西北", "正南", "东北", "西南", "正东", "正北"]
    scores = [72, 78, 81, 75, 85, 70, 88, 79, 83, 76]
    focuses = [
        "今天适合放慢节奏，关注内心感受。",
        "今天适合社交与沟通，把握人际关系中的小机会。",
        "今天适合整理与规划，为接下来的行动做准备。",
        "今天适合学习与思考，吸收新知识效率较高。",
        "今天适合行动与执行，把手头的事情推进到下一步。",
        "今天适合休息与恢复，允许自己慢下来。",
        "今天适合创意与表达，灵感可能在不经意间出现。",
    ]

    score = scores[day_seed % len(scores)]
    color = colors[day_seed % len(colors)]
    direction = directions[day_seed % len(directions)]
    focus = focuses[day_seed % len(focuses)]

    suitable = ["阅读与学习", "整理个人空间", "与好友交流", "适度运动"]
    avoid = ["冲动决策", "过度消费", "熬夜透支", "与无关的人争论"]

    # Rotate based on day
    shift = day_seed % len(suitable)
    suitable = suitable[shift:] + suitable[:shift]
    avoid = avoid[shift:] + avoid[:shift]

    return {
        "type": "daily_fortune",
        "title": f"每日运势 · {date_str}",
        "summary": f"今天是{date_str}，整体运势偏向积极，适合关注内在节奏与当下状态。",
        "sections": [
            {
                "title": "今日综合指数",
                "body": f"今日综合运势评分 {score}/100。今天整体节奏偏向平稳，适合按自己的步调安排事务。",
                "items": [f"综合评分：{score}/100"],
            },
            {
                "title": "今日焦点",
                "body": focus,
                "items": [],
            },
            {
                "title": "幸运提示",
                "body": "中国传统色彩与方位文化中，不同日期有不同的和谐搭配。今天的提示供您参考，愿为生活增添些许雅趣。",
                "items": [
                    f"幸运色：{color}",
                    f"幸运方位：{direction}",
                ],
            },
            {
                "title": "宜",
                "body": "今天适合以下活动：",
                "items": suitable[:3],
            },
            {
                "title": "忌",
                "body": "今天建议谨慎对待以下方面：",
                "items": avoid[:2],
            },
            {
                "title": "今日小建议",
                "body": "今天的能量偏内敛，适合做减法而非加法。关注一个最重要的任务或一段最有价值的关系，比分散精力更有效。保持温和的节奏，不必强求自己。",
                "items": [],
            },
        ],
        "tags": ["每日运势", "运势"],
        "share_text": f"查看我的{date_str}运势",
        "disclaimer": DISCLAIMER,
    }


def _build_compatibility(
    chart_a: dict, chart_b: dict, relationship_type: str
) -> dict[str, Any]:
    """Build a relationship compatibility report."""

    type_labels = {
        "romantic": "姻缘合盘 · 感情关系",
        "friendship": "缘分合盘 · 友谊关系",
        "business": "合盘分析 · 事业合作",
    }
    type_label = type_labels.get(relationship_type, type_labels["romantic"])

    type_context = {
        "romantic": "感情关系中，双方的五行互补与性格匹配是理解彼此的重要参考。",
        "friendship": "友谊关系中，共同价值观与沟通方式的契合度比单纯的性格互补更为关键。",
        "business": "事业合作中，双方的优势互补与目标一致性是长期合作的基础。",
    }

    scores = {"romantic": 78, "friendship": 82, "business": 75}

    return {
        "type": "compatibility",
        "title": type_label,
        "summary": "本合盘分析基于双方出生信息，从传统命理角度提供相处参考。请以开放和娱乐的心态看待结果，真实的相处需要沟通、理解与共同成长。",
        "sections": [
            {
                "title": "合盘概述",
                "body": type_context.get(
                    relationship_type, type_context["romantic"]
                ),
                "items": [],
            },
            {
                "title": "共同优势",
                "body": "从五行互补角度，双方的命局在某些维度上可能形成自然的呼应。这种呼应并非命中注定，而是暗示了在某些方面更容易达成共识和互相支持。",
                "items": [
                    "双方都重视稳定与安全感",
                    "在价值观层面有较多交集",
                    "彼此能够提供对方所欠缺的视角",
                ],
            },
            {
                "title": "沟通关注点",
                "body": "任何关系都需要关注沟通模式。双方的表达方式可能存在差异，这些差异本身并非问题，重要的是觉察并以开放心态面对。建议在重要话题上多给彼此一些耐心与空间。",
                "items": [
                    "一方倾向直接表达，另一方可能更含蓄",
                    "处理压力时的方式有所不同",
                    "在节奏快的对话中容易产生理解偏差",
                ],
            },
            {
                "title": "情感节奏",
                "body": "双方在情感表达上的节奏可能不完全同步。这并非不合适，而是需要在相处中逐渐找到共同的步调。理解这一点有助于减少不必要的误解。",
                "items": [
                    "建议给予彼此适当的个人空间",
                    "重要决定前多一轮沟通会更稳妥",
                    "共同目标能让关系更有方向感",
                ],
            },
            {
                "title": "相处建议",
                "body": "无论命理如何提示，真实关系中最重要的是双方的意愿、真诚与共同成长。以下建议从传统文化出发，结合现代关系理念，供您参考：",
                "items": [
                    "保持真诚与开放的沟通习惯",
                    "尊重彼此不同的节奏与表达方式",
                    "在分歧时先理解再回应",
                    "共同创造正面的相处体验",
                ],
            },
            {
                "title": "合盘评分",
                "body": f"本合盘综合参考评分 {scores[relationship_type]}/100（仅供娱乐参考）。请注意这只是一个基于传统理论的参考数值，真实关系的质量取决于双方的投入与经营。",
                "items": [f"合盘参考分：{scores[relationship_type]}/100"],
            },
        ],
        "tags": ["合盘", "姻缘", "关系"],
        "share_text": "查看我的缘分合盘报告",
        "disclaimer": DISCLAIMER,
    }
