# ml_service/app/main.py
"""
FinanceAI ML Microservice
==========================
FastAPI-based ML service providing:
  - Expense forecasting (Linear Regression)
  - Spending anomaly detection (Z-score)
  - Category trend analysis
  - Health monitoring
"""

import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.logging_config import setup_logging
from app.routers import forecast, analytics

# Initialize logging
setup_logging()
logger = logging.getLogger("financeai.ml")


# ── Lifespan (startup/shutdown) ────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifecycle manager."""
    logger.info("=" * 55)
    logger.info(f"  {settings.APP_NAME} v{settings.VERSION}")
    logger.info(f"  Starting on {settings.HOST}:{settings.PORT}")
    logger.info("=" * 55)

    # Pre-warm: import heavy libraries so first request is fast
    try:
        import sklearn
        import pandas
        import numpy
        logger.info(f"  scikit-learn {sklearn.__version__} loaded")
        logger.info(f"  pandas {pandas.__version__} loaded")
        logger.info(f"  numpy {numpy.__version__} loaded")
    except ImportError as e:
        logger.warning(f"  Library pre-warm warning: {e}")

    logger.info("  ML Service ready ✅")
    logger.info("=" * 55)

    yield

    logger.info("ML Service shutting down...")


# ── FastAPI App ────────────────────────────────────────────────────────────
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.VERSION,
    description="""
## FinanceAI ML Microservice

Provides machine learning capabilities for the FinanceAI platform:

### Features
- **Expense Forecasting**: Linear Regression with time-aware features
- **Anomaly Detection**: Z-score based spending spike detection  
- **Category Trend Analysis**: Month-over-month category spending
- **Automatic Fallback**: Moving average when ML fails or insufficient data

### Architecture
- Called by the Node.js backend (not directly from frontend)
- Returns structured JSON responses
- Graceful degradation on model failures
    """,
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# ── CORS ───────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS + ["*"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


# ── Request Timing Middleware ──────────────────────────────────────────────
@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    elapsed = round((time.perf_counter() - start) * 1000, 2)
    response.headers["X-Process-Time-Ms"] = str(elapsed)
    if request.url.path != "/health":
        logger.info(f"{request.method} {request.url.path} → {response.status_code} ({elapsed}ms)")
    return response


# ── Global Exception Handler ───────────────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception on {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "message": "Internal ML service error",
            "detail": str(exc),
        },
    )


# ── Health Check ───────────────────────────────────────────────────────────
@app.get("/health", tags=["Health"], summary="Service health check")
async def health_check():
    """Returns the health status of the ML microservice."""
    try:
        import sklearn
        import pandas
        import numpy
        models_loaded = True
    except ImportError:
        models_loaded = False

    return {
        "status": "ok" if models_loaded else "degraded",
        "service": settings.APP_NAME,
        "version": settings.VERSION,
        "models_loaded": models_loaded,
        "endpoints": {
            "forecast": "/forecast",
            "anomalies": "/analytics/anomalies",
            "category_trend": "/analytics/category-trend",
            "docs": "/docs",
        },
    }


@app.get("/", tags=["Root"])
async def root():
    """Root endpoint returning service info."""
    return {
        "service": settings.APP_NAME,
        "version": settings.VERSION,
        "status": "running",
        "docs": "/docs",
        "health": "/health",
    }


# ── Include Routers ────────────────────────────────────────────────────────
app.include_router(forecast.router)
app.include_router(analytics.router)
