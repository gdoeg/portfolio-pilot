"""
Market data service for fetching real-time stock prices.

External dependency: Alpha Vantage (https://www.alphavantage.co/)
Required environment variable:
    ALPHA_VANTAGE_API_KEY – your Alpha Vantage API key.

TODO: Add rate-limiting logic (Alpha Vantage free tier allows 25 requests/day and 5 req/min for the standard plan).
TODO: Replace in-memory cache with a shared caching layer (e.g. Redis) for multi-process deployments.
TODO: Use batch/bulk endpoints when Alpha Vantage introduces them for better scaling.
"""

import logging
import threading
import requests
from typing import Optional
from app.core.config import settings

logger = logging.getLogger(__name__)

ALPHA_VANTAGE_BASE_URL = "https://www.alphavantage.co/query"

# In-memory cache for stock prices within a single request/execution context.
# Prevents redundant API calls for the same symbol during one portfolio calculation.
# Protected by a lock for thread-safety in multi-threaded server environments.
_price_cache: dict[str, float] = {}
_cache_lock = threading.Lock()


def get_stock_price(symbol: str) -> Optional[float]:
    """Fetch the current stock price for *symbol* from Alpha Vantage GLOBAL_QUOTE.

    Returns the price as a float, or None if the price cannot be retrieved
    (e.g. API error, missing key, or unknown symbol).  The caller must handle
    the None case gracefully.

    Results are cached in-memory for the lifetime of the current process
    request to avoid duplicate API calls for the same symbol.
    """
    symbol = symbol.upper()

    # Return cached value if already fetched this execution (thread-safe read)
    with _cache_lock:
        if symbol in _price_cache:
            logger.debug("Cache hit for symbol %s", symbol)
            return _price_cache[symbol]

    api_key = settings.alpha_vantage_api_key
    if not api_key:
        logger.warning(
            "ALPHA_VANTAGE_API_KEY is not set. Cannot fetch price for %s.", symbol
        )
        return None

    params = {
        "function": "GLOBAL_QUOTE",
        "symbol": symbol,
        "apikey": api_key,
    }

    try:
        response = requests.get(ALPHA_VANTAGE_BASE_URL, params=params, timeout=10)
        response.raise_for_status()
        data = response.json()

        global_quote = data.get("Global Quote", {})
        price_str = global_quote.get("05. price")

        if not price_str:
            logger.warning("No price data returned for symbol %s. Response: %s", symbol, data)
            return None

        price = float(price_str)
        with _cache_lock:
            _price_cache[symbol] = price
        logger.debug("Fetched price for %s: %.4f", symbol, price)
        return price

    except requests.exceptions.RequestException as exc:
        logger.error("HTTP error fetching price for %s: %s", symbol, exc)
        return None
    except (ValueError, KeyError) as exc:
        logger.error("Unexpected response format for %s: %s", symbol, exc)
        return None


def clear_price_cache() -> None:
    """Clear the in-memory price cache (thread-safe).

    Useful for tests or when a fresh fetch is required without restarting the process.
    """
    with _cache_lock:
        _price_cache.clear()
