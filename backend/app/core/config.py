"""
Configuration loader for environment variables using pydantic.
Loads variables from .env file at project root.
"""
from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
    database_url: str
    secret_key: str = "dev-secret"
    # Alpha Vantage API key – set ALPHA_VANTAGE_API_KEY in your environment or .env file.
    # Obtain a free key at https://www.alphavantage.co/support/#api-key
    alpha_vantage_api_key: str = ""

    class Config:
        env_file = ".env"

@lru_cache()
def get_settings():
    return Settings()

settings = get_settings()
