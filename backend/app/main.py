"""
Main entry point for the FastAPI application.
- Initializes FastAPI app
- Enables CORS for local frontend
- Includes API routers
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import ai, auth, portfolios, stocks, transactions, users, watchlist as watchlist_routes
from app.api.routes import alerts as alerts_routes
from app.core.config import settings
from app.core.database import Base, engine, ensure_runtime_schema
from app.models import user, portfolio, transaction, watchlist, watchlist_item, ai_conversation, alert
from app.services.alert_checker import start_alert_checker

# Create FastAPI app instance
app = FastAPI(title="Portfolio Pilot API")

@app.on_event("startup")
def on_startup() -> None:
    """Initialize database schema on application startup."""
    print("Registered tables:", Base.metadata.tables.keys())
    Base.metadata.create_all(bind=engine)
    ensure_runtime_schema()
    start_alert_checker()
# Enable CORS for local frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health check route
@app.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "ok"}

# Include API routers under /api
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(portfolios.router, prefix="/api/portfolios", tags=["portfolios"])
app.include_router(transactions.router, prefix="/api/transactions", tags=["transactions"])
app.include_router(stocks.router, prefix="/api/stocks", tags=["stocks"])
app.include_router(watchlist_routes.router, prefix="/api/watchlist", tags=["watchlist"])
app.include_router(ai.router, prefix="/api/ai", tags=["ai"])
app.include_router(users.router, prefix="/api/users", tags=["users"])
app.include_router(alerts_routes.router, prefix="/api/alerts", tags=["alerts"])
