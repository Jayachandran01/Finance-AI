# ml_service/app/services/forecasting.py
"""
Expense Forecasting Service
============================
Uses Linear Regression with engineered time features to predict daily expenses.

Feature Engineering:
  - Day index (ordinal position)
  - Day of week (0=Monday ... 6=Sunday)  → captures weekday spending patterns
  - Week of month                         → captures monthly pay-cycle effects
  - Day of month                          → captures rent/bill patterns
  - Is weekend flag

Model: LinearRegression from scikit-learn
Fallback: Simple moving average if regression fails
"""

import logging
from datetime import datetime, timedelta
from typing import List, Tuple, Dict, Any

import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import mean_absolute_error

logger = logging.getLogger("financeai.ml")


def _build_features(dates: List[datetime], base_date: datetime) -> np.ndarray:
    """
    Build time-aware feature matrix for a list of dates.
    
    Features:
      [0] days_since_start  – linear time trend
      [1] day_of_week       – 0–6 (Mon–Sun)
      [2] week_of_month     – 1–5
      [3] day_of_month      – 1–31
      [4] is_weekend        – 0 or 1
      [5] sin_week          – cyclical encoding (week)
      [6] cos_week          – cyclical encoding (week)
    """
    features = []
    for d in dates:
        days_since = (d - base_date).days
        dow = d.weekday()
        wom = (d.day - 1) // 7 + 1
        dom = d.day
        is_weekend = 1 if dow >= 5 else 0
        # Cyclical week encoding to capture weekly patterns
        sin_week = np.sin(2 * np.pi * dow / 7)
        cos_week = np.cos(2 * np.pi * dow / 7)
        features.append([days_since, dow, wom, dom, is_weekend, sin_week, cos_week])
    return np.array(features)


def run_forecast(
    daily_data: List[Dict[str, Any]],
    forecast_days: int = 30
) -> Dict[str, Any]:
    """
    Main forecasting function.

    Args:
        daily_data: List of {"date": "YYYY-MM-DD", "total": float}
        forecast_days: Number of future days to predict

    Returns:
        Dictionary with predictions, trend, and model info
    """
    if not daily_data:
        raise ValueError("No data provided for forecasting")

    # ── Prepare DataFrame ──────────────────────────────────────────────────
    df = pd.DataFrame(daily_data)
    df["date"] = pd.to_datetime(df["date"])
    df["amount"] = df["total"].astype(float)
    df = df.sort_values("date").drop_duplicates(subset="date")

    # Fill missing dates with 0 (no spending days)
    date_range = pd.date_range(df["date"].min(), df["date"].max(), freq="D")
    df = df.set_index("date").reindex(date_range, fill_value=0).reset_index()
    df.columns = ["date", "amount"]

    n = len(df)
    logger.info(f"Forecasting with {n} historical data points → {forecast_days} days ahead")

    # ── Feature Engineering ───────────────────────────────────────────────
    base_date = df["date"].min()
    dates_list = df["date"].dt.to_pydatetime().tolist()
    X = _build_features(dates_list, base_date)
    y = df["amount"].values

    # ── Model Training ────────────────────────────────────────────────────
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    model = LinearRegression()
    model.fit(X_scaled, y)

    # Training MAE
    y_pred_train = model.predict(X_scaled)
    mae = mean_absolute_error(y, y_pred_train)
    r2 = model.score(X_scaled, y)
    logger.info(f"Model trained: MAE={mae:.2f}, R²={r2:.4f}")

    # ── Generate Future Dates ─────────────────────────────────────────────
    last_date = df["date"].max()
    future_dates = [last_date + timedelta(days=i + 1) for i in range(forecast_days)]
    X_future = _build_features(future_dates, base_date)
    X_future_scaled = scaler.transform(X_future)

    raw_predictions = model.predict(X_future_scaled)

    # Clip negative predictions (spending can't be negative)
    # Apply slight smoothing for realism
    predictions = np.maximum(raw_predictions, 0)

    # Apply 7-day rolling smoothing on predictions
    pred_series = pd.Series(predictions)
    smoothed = pred_series.rolling(window=3, min_periods=1, center=True).mean().values

    # ── Trend Analysis ────────────────────────────────────────────────────
    recent_avg = float(np.mean(y[-7:])) if n >= 7 else float(np.mean(y))
    predicted_avg = float(np.mean(smoothed))

    if recent_avg > 0:
        trend_pct = ((predicted_avg - recent_avg) / recent_avg) * 100
    else:
        trend_pct = 0.0

    if trend_pct > 5:
        trend_direction = "up"
    elif trend_pct < -5:
        trend_direction = "down"
    else:
        trend_direction = "stable"

    predicted_total = float(np.sum(smoothed))

    # ── Format Output ─────────────────────────────────────────────────────
    actual_output = [
        {
            "date": row["date"].strftime("%Y-%m-%d"),
            "amount": round(float(row["amount"]), 2),
            "is_predicted": False,
        }
        for _, row in df.iterrows()
    ]

    predictions_output = [
        {
            "date": future_dates[i].strftime("%Y-%m-%d"),
            "amount": round(float(smoothed[i]), 2),
            "is_predicted": True,
        }
        for i in range(forecast_days)
    ]

    return {
        "success": True,
        "predicted_total_expense": round(predicted_total, 2),
        "trend_direction": trend_direction,
        "trend_pct": round(trend_pct, 2),
        "daily_average": round(predicted_avg, 2),
        "predictions": predictions_output,
        "actual_data": actual_output,
        "model_info": {
            "algorithm": "Linear Regression",
            "features": ["days_since_start", "day_of_week", "week_of_month", "day_of_month", "is_weekend", "sin_week", "cos_week"],
            "training_points": n,
            "mae": round(mae, 2),
            "r2_score": round(r2, 4),
            "forecast_horizon_days": forecast_days,
        },
    }


def moving_average_forecast(
    daily_data: List[Dict[str, Any]],
    forecast_days: int = 30,
    window: int = 7,
) -> Dict[str, Any]:
    """
    Simple moving average forecast — used as fallback.
    """
    amounts = [float(d["total"]) for d in daily_data]
    avg = np.mean(amounts[-window:]) if len(amounts) >= window else np.mean(amounts)
    avg = max(avg, 0)

    last_date = datetime.strptime(daily_data[-1]["date"], "%Y-%m-%d")
    future_dates = [last_date + timedelta(days=i + 1) for i in range(forecast_days)]

    predictions = [
        {
            "date": d.strftime("%Y-%m-%d"),
            "amount": round(float(avg), 2),
            "is_predicted": True,
        }
        for d in future_dates
    ]

    actual_output = [
        {
            "date": d["date"],
            "amount": round(float(d["total"]), 2),
            "is_predicted": False,
        }
        for d in daily_data
    ]

    predicted_total = avg * forecast_days

    return {
        "success": True,
        "predicted_total_expense": round(predicted_total, 2),
        "trend_direction": "stable",
        "trend_pct": 0.0,
        "daily_average": round(avg, 2),
        "predictions": predictions,
        "actual_data": actual_output,
        "model_info": {
            "algorithm": "Moving Average (Fallback)",
            "window": window,
            "training_points": len(amounts),
            "forecast_horizon_days": forecast_days,
        },
    }
