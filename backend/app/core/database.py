import logging
from pathlib import Path

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.pool import NullPool
from app.core.config import settings
from app.models.base import Base

logger = logging.getLogger(__name__)

DEFAULT_SQLITE_URL = f"sqlite:///{Path(__file__).resolve().parents[2] / 'portfolio_pilot.db'}"


def _build_engine(database_url: str | None):
    configured_url = (database_url or "").strip()
    engine_url = configured_url or DEFAULT_SQLITE_URL

    if not configured_url:
        logger.warning("DATABASE_URL is not configured; falling back to local sqlite database.")

    try:
        return create_engine(
            engine_url,
            pool_pre_ping=True,
            pool_recycle=1800,
            poolclass=NullPool if engine_url.startswith("sqlite") else None,
        )
    except Exception:
        if engine_url == DEFAULT_SQLITE_URL:
            raise

        logger.exception(
            "Failed to initialize database engine for configured DATABASE_URL; falling back to local sqlite database."
        )
        return create_engine(
            DEFAULT_SQLITE_URL,
            pool_pre_ping=True,
            pool_recycle=1800,
            poolclass=NullPool,
        )


DATABASE_URL = (settings.database_url or "").strip() or DEFAULT_SQLITE_URL
engine = _build_engine(settings.database_url)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def ensure_runtime_schema() -> None:
    """Apply small runtime schema patches required for local development."""
    try:
        inspector = inspect(engine)
        user_columns = {column["name"] for column in inspector.get_columns("users")}
    except SQLAlchemyError:
        logger.exception("Unable to inspect database schema.")
        return

    try:
        with engine.begin() as connection:
            if "first_name" not in user_columns:
                connection.execute(text("ALTER TABLE users ADD COLUMN first_name VARCHAR"))
                logger.info("Added users.first_name column.")
            if "last_name" not in user_columns:
                connection.execute(text("ALTER TABLE users ADD COLUMN last_name VARCHAR"))
                logger.info("Added users.last_name column.")
            if "username" not in user_columns:
                connection.execute(text("ALTER TABLE users ADD COLUMN username VARCHAR"))
                logger.info("Added users.username column.")
            if "cash_balance" not in user_columns:
                connection.execute(
                    text("ALTER TABLE users ADD COLUMN cash_balance FLOAT NOT NULL DEFAULT 10000")
                )
                logger.info("Added users.cash_balance column with default paper cash balance.")
            if "email_notifications_enabled" not in user_columns:
                connection.execute(
                    text(
                        "ALTER TABLE users ADD COLUMN email_notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE"
                    )
                )
                logger.info("Added users.email_notifications_enabled column.")
    except SQLAlchemyError:
        logger.exception("Unable to apply runtime user schema patches.")

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
