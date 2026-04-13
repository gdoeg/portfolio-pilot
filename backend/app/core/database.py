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
