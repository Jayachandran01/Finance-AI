# ml_service/app/models/schemas.py
from pydantic import BaseModel, Field, validator
from typing import List, Optional
from datetime import date


class DailyDataPoint(BaseModel):
    """A single day's expense total from the database."""
    date: str = Field(..., description="Date in YYYY-MM-DD format")
    total: float = Field(..., ge=0, description="Total expense amount for that day")

    @validator("total", pre=True)
    def coerce_total(cls, v):
        try:
            return float(v)
        except (TypeError, ValueError):
            return 0.0


class ForecastRequest(BaseModel):
    """Request payload for expense forecasting."""
    daily_data: List[DailyDataPoint] = Field(
        ...,
        min_items=1,
        description="Historical daily expense data"
    )
    days: int = Field(
        default=30,
        ge=1,
        le=365,
        description="Number of days to forecast"
    )


class ForecastDataPoint(BaseModel):
    """A single forecasted data point."""
    date: str
    amount: float
    is_predicted: bool = True


class ForecastResponse(BaseModel):
    """Response from the forecast endpoint."""
    success: bool = True
    predicted_total_expense: float
    trend_direction: str  # "up", "down", "stable"
    trend_pct: float
    daily_average: float
    predictions: List[ForecastDataPoint]
    actual_data: List[ForecastDataPoint]
    model_info: dict
    message: Optional[str] = None


class HealthResponse(BaseModel):
    """Health check response."""
    status: str
    service: str
    version: str
    models_loaded: bool
