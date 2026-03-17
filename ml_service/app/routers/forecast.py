# ml_service/app/routers/forecast.py
import logging
from fastapi import APIRouter, HTTPException, Query
from typing import Optional

from app.models.schemas import ForecastRequest
from app.services.forecasting import run_forecast, moving_average_forecast

logger = logging.getLogger("financeai.ml")
router = APIRouter(prefix="/forecast", tags=["Forecasting"])


@router.post("", summary="Forecast future expenses using ML")
async def forecast_expenses(payload: ForecastRequest):
    """
    Trains a Linear Regression model on historical daily expense data
    and predicts the next N days of spending.

    - Minimum 7 data points recommended for Linear Regression
    - Falls back to Moving Average if regression fails
    - Returns actual historical data + predicted future data for chart overlay
    """
    data = [d.dict() for d in payload.daily_data]

    if len(data) < 3:
        raise HTTPException(
            status_code=422,
            detail="At least 3 data points are required for forecasting. Please add more transactions."
        )

    try:
        if len(data) >= 7:
            logger.info(f"Running Linear Regression forecast ({len(data)} pts → {payload.days} days)")
            result = run_forecast(data, payload.days)
        else:
            logger.info(f"Insufficient data ({len(data)} pts), falling back to moving average")
            result = moving_average_forecast(data, payload.days)
            result["message"] = "Using moving average (need ≥7 data points for ML regression)"

        return result

    except Exception as e:
        logger.error(f"Forecast failed: {e}", exc_info=True)
        # Last resort fallback
        try:
            fallback = moving_average_forecast(data, payload.days)
            fallback["message"] = f"ML model error, used moving average fallback: {str(e)}"
            return fallback
        except Exception as fe:
            raise HTTPException(status_code=500, detail=f"Forecasting completely failed: {str(fe)}")


@router.get("/quick", summary="Quick forecast with query params (for testing)")
async def quick_forecast(
    days: int = Query(default=30, ge=1, le=365, description="Days to forecast")
):
    """
    Health/test endpoint that returns a demo forecast.
    """
    import random
    from datetime import datetime, timedelta

    # Generate synthetic demo data
    demo_data = []
    base = datetime.now()
    for i in range(60, 0, -1):
        d = (base - timedelta(days=i)).strftime("%Y-%m-%d")
        amount = random.uniform(500, 3000)
        demo_data.append({"date": d, "total": round(amount, 2)})

    result = run_forecast(demo_data, days)
    result["note"] = "This is demo data. Real forecast uses your actual transactions."
    return result
