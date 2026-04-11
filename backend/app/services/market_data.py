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
from typing import Optional

import requests

from app.core.config import settings

logger = logging.getLogger(__name__)

ALPHA_VANTAGE_BASE_URL = "https://www.alphavantage.co/query"


class MarketDataError(Exception):
    def __init__(self, detail: str, status_code: int = 502):
        super().__init__(detail)
        self.detail = detail
        self.status_code = status_code


class MissingAPIKeyError(MarketDataError):
    def __init__(self):
        super().__init__("Alpha Vantage API key is not configured.", status_code=500)


class RateLimitError(MarketDataError):
    def __init__(self):
        super().__init__("Alpha Vantage rate limit exceeded. Please try again shortly.", status_code=429)


class InvalidAPIKeyError(MarketDataError):
    def __init__(self):
        super().__init__("Alpha Vantage API key is invalid.", status_code=500)


class SymbolNotFoundError(MarketDataError):
    def __init__(self, symbol: str):
        super().__init__(f"Could not retrieve data for symbol '{symbol}'.", status_code=404)

# Process-wide in-memory price cache.  Prices are stored for the lifetime of
# the process with no TTL or eviction.  For production use, replace with a
# shared, expiring cache (e.g. Redis) — see TODO above.
_price_cache: dict[str, dict] = {}
_cache_lock = threading.Lock()

# Per-symbol locks prevent multiple concurrent threads from issuing duplicate
# Alpha Vantage calls for the same symbol before the first response is cached.
_symbol_locks: dict[str, threading.Lock] = {}
_symbol_locks_guard = threading.Lock()  # protects _symbol_locks dict itself


def _get_symbol_lock(symbol: str) -> threading.Lock:
    """Return (creating if necessary) the per-symbol fetch lock."""
    with _symbol_locks_guard:
        if symbol not in _symbol_locks:
            _symbol_locks[symbol] = threading.Lock()
        return _symbol_locks[symbol]


def _get_api_key() -> str:
    api_key = settings.alpha_vantage_api_key.strip()
    if not api_key:
        raise MissingAPIKeyError()
    return api_key


def _raise_for_provider_errors(data: dict) -> None:
    note = data.get("Note")
    if isinstance(note, str) and note.strip():
        raise RateLimitError()

    info = data.get("Information")
    if isinstance(info, str) and info.strip():
        if "api key" in info.lower() or "apikey" in info.lower():
            raise InvalidAPIKeyError()
        raise MarketDataError(info)

    error_message = data.get("Error Message")
    if isinstance(error_message, str) and error_message.strip():
        if "api key" in error_message.lower() or "apikey" in error_message.lower():
            raise InvalidAPIKeyError()


def _fetch_alpha_vantage(function_name: str, **params) -> dict:
    request_params = {
        "function": function_name,
        "apikey": _get_api_key(),
        **params,
    }

    try:
        response = requests.get(ALPHA_VANTAGE_BASE_URL, params=request_params, timeout=10)
        response.raise_for_status()
        data = response.json()
    except requests.exceptions.RequestException as exc:
        logger.error("HTTP error talking to Alpha Vantage: %s", exc)
        raise MarketDataError("Failed to reach Alpha Vantage.") from exc
    except ValueError as exc:
        logger.error("Invalid JSON received from Alpha Vantage: %s", exc)
        raise MarketDataError("Alpha Vantage returned an invalid response.") from exc

    _raise_for_provider_errors(data)
    return data


def get_stock_price(symbol: str) -> Optional[float]:
    """Fetch the current stock price for *symbol* from Alpha Vantage GLOBAL_QUOTE.

    Returns the price as a float, or None if the price cannot be retrieved
    (e.g. API error, missing key, or unknown symbol).  The caller must handle
    the None case gracefully.

    Prices are cached process-wide.  A per-symbol lock ensures that at most
    one thread fetches a given symbol at a time, preventing duplicate API calls
    when multiple threads request the same uncached symbol concurrently.
    """
    try:
        quote = get_stock_quote(symbol)
    except MarketDataError as exc:
        logger.warning("Could not fetch price for %s: %s", symbol, exc.detail)
        return None

    return quote.get("price") if quote else None


def search_stock_matches(query: str) -> list[dict]:
    """Search Alpha Vantage symbols by company name or ticker fragment."""
    normalized_query = query.strip()
    if not normalized_query:
        return []

    data = _fetch_alpha_vantage("SYMBOL_SEARCH", keywords=normalized_query)
    best_matches = data.get("bestMatches", [])
    if not isinstance(best_matches, list):
        return []

    results = []
    for match in best_matches:
        if not isinstance(match, dict):
            continue

        symbol = str(match.get("1. symbol", "")).strip().upper()
        name = str(match.get("2. name", "")).strip()
        region = str(match.get("4. region", "")).strip()

        if not symbol or not name:
            continue

        results.append({"symbol": symbol, "name": name, "region": region})

    return results


def get_stock_quote(symbol: str) -> Optional[dict]:
    """Fetch the current quote for *symbol* from Alpha Vantage GLOBAL_QUOTE.

    Returns a dict with keys ``price`` (float) and ``change`` (float), or None
    if the quote cannot be retrieved.

    Quotes are cached process-wide.  A per-symbol lock ensures that at most
    one thread fetches a given symbol at a time.
    """
    symbol = symbol.upper()

    # Fast path: return cached value without acquiring the symbol lock.
    with _cache_lock:
        if symbol in _price_cache:
            logger.debug("Cache hit for symbol %s", symbol)
            return _price_cache[symbol]

    # Slow path: acquire per-symbol lock so only one thread fetches at a time.
    symbol_lock = _get_symbol_lock(symbol)
    with symbol_lock:
        # Double-check the cache now that we hold the symbol lock.
        with _cache_lock:
            if symbol in _price_cache:
                logger.debug("Cache hit for symbol %s (after lock)", symbol)
                return _price_cache[symbol]

        try:
            data = _fetch_alpha_vantage("GLOBAL_QUOTE", symbol=symbol)
            global_quote = data.get("Global Quote", {})
            price_str = global_quote.get("05. price")

            if not price_str:
                logger.warning("No price data returned for symbol %s. Response: %s", symbol, data)
                raise SymbolNotFoundError(symbol)

            price = float(price_str)
            change_str = global_quote.get("09. change")
            try:
                change = float(change_str) if change_str is not None else None
            except (ValueError, TypeError):
                change = None

            quote = {"price": price, "change": change}
            with _cache_lock:
                _price_cache[symbol] = quote
            logger.debug("Fetched quote for %s: price=%.4f change=%s", symbol, price, change)
            return quote

        except MarketDataError:
            raise
        except (ValueError, KeyError, TypeError) as exc:
            logger.error("Unexpected response format for %s: %s", symbol, exc)
            raise MarketDataError("Alpha Vantage returned an unexpected quote payload.") from exc


def clear_price_cache() -> None:
    """Clear the process-wide price cache and per-symbol locks (thread-safe).

    Useful for tests or when a fresh fetch is required without restarting the process.
    """
    with _cache_lock:
        _price_cache.clear()
    with _symbol_locks_guard:
        _symbol_locks.clear()
