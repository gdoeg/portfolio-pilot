import logging

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.pool import NullPool
from app.core.config import settings
from app.models.base import Base

logger = logging.getLogger(__name__)

DATABASE_URL = settings.database_url

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is not set in environment variables or settings.")

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=1800,
    poolclass=NullPool if DATABASE_URL.startswith("sqlite") else None,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def ensure_runtime_schema() -> None:
    """Apply small runtime schema patches required for local development."""
    try:
        inspector = inspect(engine)
        user_columns = {column["name"] for column in inspector.get_columns("users")}
    except SQLAlchemyError:
        logger.exception("Unable to inspect database schema.")
        return

    if "cash_balance" in user_columns:
        return

    try:
        with engine.begin() as connection:
            connection.execute(
                text("ALTER TABLE users ADD COLUMN cash_balance FLOAT NOT NULL DEFAULT 10000")
            )
        logger.info("Added users.cash_balance column with default paper cash balance.")
    except SQLAlchemyError:
        logger.exception("Unable to add users.cash_balance column.")

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
