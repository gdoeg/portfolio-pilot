"""
Main entry point for the FastAPI application.
- Initializes FastAPI app
- Enables CORS for frontend (local + production + preview)
- Includes API routers
"""

import logging
import os
import threading

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.api.routes import ai, auth, portfolios, stocks, transactions, users, watchlist as watchlist_routes
from app.api.routes import alerts as alerts_routes

load_dotenv()

from app.core.config import settings
from app.core.database import Base, engine, ensure_runtime_schema
from app.models import user, portfolio, transaction, watchlist, watchlist_item, ai_conversation, alert
from app.services.alert_checker import start_alert_checker


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create FastAPI app instance
app = FastAPI(title="Portfolio Pilot API")

# Tracks whether background DB initialization has finished
_db_ready = threading.Event()

# Rate limiter (IP-based)
limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# ✅ Allowed origins (clean + minimal)
allow_origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://portfoliopilotai.dev",
    "https://www.portfoliopilotai.dev",
]

# ✅ Automatically allow ALL Vercel preview deployments
allow_origin_regex = r"https://.*\.vercel\.app"


@app.on_event("startup")
def on_startup() -> None:
    """Initialize optional services without blocking API startup."""
    logger.info("App is initializing")

    if settings.secret_key == "dev-secret":
        logger.warning(
            "SECURITY WARNING: Using default dev SECRET_KEY. "
            "Set SECRET_KEY in production."
        )

    logger.info(
        "Env check: DATABASE_URL=%s SECRET_KEY=%s GROQ_API_KEY=%s FINNHUB_API_KEY=%s EMAIL_API_KEY=%s",
        bool(os.getenv("DATABASE_URL")),
        bool(os.getenv("SECRET_KEY")),
        bool(os.getenv("GROQ_API_KEY")),
        bool(os.getenv("FINNHUB_API_KEY")),
        bool(os.getenv("EMAIL_API_KEY")),
    )

    logger.info("Registered tables: %s", list(Base.metadata.tables.keys()))

    def _init_db() -> None:
        try:
            Base.metadata.create_all(bind=engine)
            ensure_runtime_schema()
        except Exception:
            logger.exception("Database initialization failed.")
        finally:
            _db_ready.set()

    threading.Thread(target=_init_db, daemon=True, name="db-init").start()

    try:
        start_alert_checker()
    except Exception:
        logger.exception("Alert checker failed to start.")


# ✅ CORS Middleware (clean + production-safe)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_origin_regex=allow_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Health check routes
@app.get("/")
def root_health_check():
    return {"status": "ok"}


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/ready")
def readiness_check():
    from fastapi.responses import JSONResponse

    if _db_ready.is_set():
        return {"status": "ready"}

    return JSONResponse(status_code=503, content={"status": "initializing"})


# API routes
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(portfolios.router, prefix="/api/portfolios", tags=["portfolios"])
app.include_router(transactions.router, prefix="/api/transactions", tags=["transactions"])
app.include_router(stocks.router, prefix="/api/stocks", tags=["stocks"])
app.include_router(watchlist_routes.router, prefix="/api/watchlist", tags=["watchlist"])
app.include_router(ai.router, prefix="/api/ai", tags=["ai"])
app.include_router(users.router, prefix="/api/users", tags=["users"])
app.include_router(alerts_routes.router, prefix="/api/alerts", tags=["alerts"])