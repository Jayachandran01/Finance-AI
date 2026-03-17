"""
FinanceAI ML Microservice — Entry Point
Run: python main.py
  or: uvicorn main:app --reload --port 8000
"""
import uvicorn
from dotenv import load_dotenv
import os

load_dotenv()

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", 8000)),
        reload=True,
        log_level=os.getenv("LOG_LEVEL", "info").lower(),
        access_log=False,  # We handle our own request logging in middleware
    )
