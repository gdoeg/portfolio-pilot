"""
Configuration loader for environment variables using pydantic.
Loads variables from the .env file in the backend directory.
"""
import os
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


DEFAULT_SQLITE_URL = f"sqlite:///{Path(__file__).resolve().parents[2] / 'portfolio_pilot.db'}"


class Settings(BaseSettings):
    database_url: str = DEFAULT_SQLITE_URL
    secret_key: str = os.getenv("SECRET_KEY", "")
    # Finnhub API key – set FINNHUB_API_KEY in your environment or .env file.
    # Obtain a free key at https://finnhub.io/

    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    finnhub_api_key: str = ""
    alpha_vantage_api_key: str = ""

    # AI provider settings.
    ai_provider: str = "groq"
    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"

    # Transactional email settings.
    email_api_key: str = ""
    # TODO: Replace onboarding@resend.dev with verified domain sender before production
    email_from: str = "Portfolio Pilot <onboarding@resend.dev>"

    model_config = SettingsConfigDict(
        env_file=str(Path(__file__).resolve().parents[2] / ".env"),
        extra="ignore",
    )


@lru_cache()
def get_settings():
    return Settings()

settings = get_settings()

if not settings.secret_key:
    raise ValueError("SECRET_KEY must be set in environment variables")
