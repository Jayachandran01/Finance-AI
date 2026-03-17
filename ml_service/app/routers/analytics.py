# ml_service/app/routers/analytics.py
"""
Analytics endpoints for spending pattern analysis.
These endpoints work independently of the Node.js backend
and are called by Node.js to offload computation.
"""
import logging
from datetime import datetime, timedelta
from typing import List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

import numpy as np
import pandas as pd

logger = logging.getLogger("financeai.ml")
router = APIRouter(prefix="/analytics", tags=["Analytics"])


class SpendingDataPoint(BaseModel):
    category: str
    amount: float
    date: str


class AnomalyRequest(BaseModel):
    """Request for anomaly detection in spending."""
    daily_data: List[dict]
    sensitivity: float = 2.0  # Standard deviations threshold


class AnomalyResponse(BaseModel):
    anomalies: List[dict]
    total_anomalies: int
    mean_daily_spend: float
    std_daily_spend: float


@router.post("/anomalies", summary="Detect spending anomalies using Z-score")
async def detect_anomalies(payload: AnomalyRequest):
    """
    Detects unusual spending days using Z-score analysis.
    A day is flagged as anomalous if its spending is more than
    `sensitivity` standard deviations above the mean.
    """
    if not payload.daily_data:
        raise HTTPException(status_code=422, detail="No data provided")

    try:
        amounts = [float(d.get("total", 0)) for d in payload.daily_data]
        dates = [d.get("date", "") for d in payload.daily_data]

        mean = float(np.mean(amounts))
        std = float(np.std(amounts))

        anomalies = []
        for i, (date, amount) in enumerate(zip(dates, amounts)):
            if std > 0:
                z_score = (amount - mean) / std
                if z_score > payload.sensitivity:
                    anomalies.append({
                        "date": date,
                        "amount": round(amount, 2),
                        "z_score": round(z_score, 2),
                        "excess_amount": round(amount - mean, 2),
                        "severity": "high" if z_score > 3 else "medium",
                    })

        return {
            "success": True,
            "anomalies": anomalies,
            "total_anomalies": len(anomalies),
            "mean_daily_spend": round(mean, 2),
            "std_daily_spend": round(std, 2),
            "threshold_amount": round(mean + payload.sensitivity * std, 2),
        }

    except Exception as e:
        logger.error(f"Anomaly detection failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/category-trend", summary="Analyze category spending trends")
async def category_trend(data: List[dict]):
    """
    Analyzes spending trends per category over time.
    Returns month-over-month change for each category.
    """
    if not data:
        raise HTTPException(status_code=422, detail="No data provided")

    try:
        df = pd.DataFrame(data)
        df["date"] = pd.to_datetime(df["date"])
        df["amount"] = df["amount"].astype(float)
        df["month"] = df["date"].dt.to_period("M")

        # Group by category and month
        grouped = df.groupby(["category", "month"])["amount"].sum().reset_index()
        grouped["month"] = grouped["month"].astype(str)

        # Calculate MoM change per category
        result = {}
        for category in grouped["category"].unique():
            cat_data = grouped[grouped["category"] == category].sort_values("month")
            months = cat_data["month"].tolist()
            amounts = cat_data["amount"].tolist()

            mom_change = None
            if len(amounts) >= 2:
                prev = amounts[-2]
                curr = amounts[-1]
                mom_change = round(((curr - prev) / prev * 100), 2) if prev > 0 else None

            result[category] = {
                "monthly_data": [{"month": m, "amount": round(a, 2)} for m, a in zip(months, amounts)],
                "total": round(sum(amounts), 2),
                "latest_month": round(amounts[-1], 2) if amounts else 0,
                "mom_change_pct": mom_change,
                "trend": "up" if (mom_change and mom_change > 5) else "down" if (mom_change and mom_change < -5) else "stable",
            }

        return {"success": True, "data": result}

    except Exception as e:
        logger.error(f"Category trend analysis failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/health", summary="Analytics service health")
async def health():
    return {"status": "ok", "service": "analytics"}
