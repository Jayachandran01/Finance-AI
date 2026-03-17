# ml_service/app/core/config.py
import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    APP_NAME: str = "FinanceAI ML Service"
    VERSION: str = "1.0.0"
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", 8000))
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "info").upper()
    ALLOWED_ORIGINS: list = os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://localhost:5000,http://localhost:3000"
    ).split(",")
    MIN_DATA_POINTS_FOR_ML: int = 7
    MAX_FORECAST_DAYS: int = 365


settings = Settings()
