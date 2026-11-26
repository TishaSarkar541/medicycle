"""MediCycle AI Copilot grounded in live SQLAlchemy DB and ML engine outputs."""

from __future__ import annotations

import json
from typing import Any
from sqlalchemy.orm import Session

from app.config import Settings
from app.models import TransferOrder
from app.services.ml_engine import (
    compute_demand_map,
    compute_redistribution_plan,
    compute_reorder_alerts,
    enrich_batches,
)


def _gather_live_context(db: Session) -> dict[str, Any]:
    demand_map = compute_demand_map(db)
    batches = enrich_batches(db, demand_map=demand_map)
    active = [b for b in batches if b["status"] == "Active"]
    high_risk = [b for b in active if b["risk_tier"] in ("High Risk", "Expired")]
    watch = [b for b in active if b["risk_tier"] == "Watch"]
    reorders = compute_reorder_alerts(db, demand_map=demand_map)
    lp_transfers = compute_redistribution_plan(db, demand_map=demand_map)
    completed_transfers = (
        db.query(TransferOrder).filter(TransferOrder.status == "Completed").all()
    )

    total_at_risk_value = round(sum(b["projected_waste_value"] for b in high_risk), 2)
    completed_savings = round(sum(t.estimated_savings for t in completed_transfers), 2)

    return {
        "summary": {
            "active_batches": len(active),
            "total_units": sum(b["current_quantity"] for b in active),
            "high_risk_batches": len(high_risk),
            "watch_batches": len(watch),
            "projected_waste_value_usd": total_at_risk_value,
            "completed_transfer_savings_usd": completed_savings,
            "pending_lp_recommendations": len(lp_transfers),
            "reorder_alerts_count": len(reorders),
        },
        "high_risk_batches": [
            {
                "batch_number": b["batch_number"],
                "medicine": b["medicine_name"],
                "branch": b["branch_name"],
                "qty": b["current_quantity"],
                "days_to_expiry": b["days_to_expiry"],
                "predicted_daily_demand": b["predicted_daily_demand"],
                "projected_waste_units": b["projected_waste_units"],
                "projected_waste_value": b["projected_waste_value"],
                "risk_score": b["risk_score"],
                "recommended_action": b["recommended_action"],
            }
            for b in sorted(high_risk, key=lambda x: x["days_to_expiry"])[:12]
        ],
        "recommended_transfers": [
            {
                "medicine": t["medicine_name"],
                "from": t["source_branch_name"],
                "to": t["target_branch_name"],
                "qty": t["quantity"],
                "savings": t["estimated_savings"],
                "distance_km": t["distance_km"],
                "rationale": t["ai_rationale"],
            }
            for t in lp_transfers[:8]
        ],
        "reorder_alerts": reorders[:8],
    }


def _structured_analytical_reply(question: str, ctx: dict[str, Any]) -> tuple[str, list[dict]]:
    """Deterministic, live-DB-grounded answer when Gemini API key is not configured."""
    q = question.lower()
    summary = ctx["summary"]

    if any(k in q for k in ("transfer", "redistrib", "move", "balance", "surplus")):
        transfers = ctx["recommended_transfers"]
        if not transfers:
            return (
                "No urgent inter-clinic transfers are currently required—stock velocities across branches align with expiry horizons.",
                [],
            )
        total_pot = sum(t["savings"] for t in transfers)
        lines = [
            f"The linear optimization engine identified **{len(transfers)} high-value redistribution routes** worth **${total_pot:,.2f}** in prevented waste:",
        ]
        for t in transfers[:4]:
            lines.append(
                f"- Move **{t['qty']} units of {t['medicine']}** from **{t['from']}** → **{t['to']}** ({t['distance_km']} km) to recover **${t['savings']:,.2f}**."
            )
        return "\n".join(lines), transfers[:5]

    if any(k in q for k in ("reorder", "low stock", "stockout", "shortage", "order")):
        alerts = ctx["reorder_alerts"]
        if not alerts:
            return (
                "All active medicines currently exceed their safety-stock and lead-time thresholds.",
                [],
            )
        lines = [
            f"Detected **{len(alerts)} medicines below safety stock** based on Ridge regression demand forecasts:"
        ]
        for a in alerts[:4]:
            lines.append(
                f"- **{a['medicine_name']}** at **{a['branch_name']}**: {a['current_stock']} units left (**{a['days_of_cover']} days** cover at {a['predicted_daily_demand']}/day). Recommend ordering **{a['recommended_order_qty']} units**."
            )
        return "\n".join(lines), alerts[:5]

    if any(k in q for k in ("expir", "risk", "waste", "30", "60", "batch", "central")):
        batches = ctx["high_risk_batches"]
        if "central" in q:
            filtered = [b for b in batches if "central" in b["branch"].lower()]
            batches_to_show = filtered or batches
        else:
            batches_to_show = batches

        if not batches_to_show:
            return (
                f"Across **{summary['active_batches']} active batches**, none are currently classified as High Risk.",
                [],
            )
        lines = [
            f"Currently tracking **{summary['high_risk_batches']} High Risk batches** representing **${summary['projected_waste_value_usd']:,.2f}** in projected waste if unaddressed:"
        ]
        for b in batches_to_show[:5]:
            lines.append(
                f"- **{b['medicine']}** (`{b['batch_number']}`) at **{b['branch']}**: **{b['qty']} units**, expires in **{b['days_to_expiry']} days** (burn rate {b['predicted_daily_demand']}/day, projected waste: {b['projected_waste_units']} units / ${b['projected_waste_value']:,.2f})."
            )
        return "\n".join(lines), batches_to_show[:5]

    # General live executive summary
    answer = (
        f"**MediCycle Live Network Snapshot:** Monitoring **{summary['active_batches']} active batches** "
        f"({summary['total_units']:,} units). There are **{summary['high_risk_batches']} High Risk batches** "
        f"(${summary['projected_waste_value_usd']:,.2f} projected waste), **{summary['pending_lp_recommendations']} LP transfer routes** "
        f"ready to execute, and **{summary['reorder_alerts_count']} reorder alerts**. "
        f"Completed transfers have already saved **${summary['completed_transfer_savings_usd']:,.2f}**."
    )
    return answer, ctx["high_risk_batches"][:3]


def answer_copilot_question(
    db: Session,
    question: str,
    settings: Settings,
) -> dict[str, Any]:
    """Answer natural-language inventory queries using live DB & ML state."""
    ctx = _gather_live_context(db)

    if settings.gemini_api_key:
        try:
            from google import genai

            client = genai.Client(api_key=settings.gemini_api_key)
            prompt = (
                "You are MediCycle AI Copilot, a clinical pharmacy inventory optimization assistant.\n"
                "Answer ONLY using the live database and ML telemetry JSON provided below. "
                "Be concise, factual, cite exact batch numbers, branch names, and dollar figures.\n\n"
                f"LIVE_TELEMETRY_JSON:\n{json.dumps(ctx, indent=2)}\n\n"
                f"USER_QUESTION: {question}"
            )
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=prompt,
            )
            if response and response.text:
                return {
                    "answer": response.text.strip(),
                    "engine": "Gemini 2.5 Flash + Live SQL/ML Context",
                    "supporting_records": ctx["high_risk_batches"][:4],
                }
        except Exception:
            # Fall back cleanly to deterministic SQL/ML analytical engine
            pass

    answer, records = _structured_analytical_reply(question, ctx)
    return {
        "answer": answer,
        "engine": "Live SQL + scikit-learn/SciPy Analytical Engine",
        "supporting_records": records,
    }
