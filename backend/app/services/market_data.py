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
import time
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
        super().__init__("Rate limit exceeded. Please try again shortly.", status_code=429)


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

SEARCH_CACHE_TTL_SECONDS = 300
_search_cache: dict[str, dict] = {}
_search_cache_lock = threading.Lock()

HISTORY_CACHE_TTL_SECONDS = 3600  # daily data updates once per day; 1-hour TTL is sufficient
_history_cache: dict[str, dict] = {}
_history_cache_lock = threading.Lock()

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


def _mask_api_key(api_key: str) -> str:
    if len(api_key) <= 8:
        return "***"
    return f"{api_key[:4]}...{api_key[-4:]}"


def _is_rate_limit_message(message: str) -> bool:
    normalized_message = message.lower()
    return any(
        phrase in normalized_message
        for phrase in (
            "rate limit",
            "requests per minute",
            "requests per day",
            "premium plans",
            "premium plan",
        )
    )


def _is_invalid_api_key_message(message: str) -> bool:
    normalized_message = message.lower()
    return any(
        phrase in normalized_message
        for phrase in (
            "invalid api key",
            "api key is invalid",
            "apikey is invalid",
        )
    )


def _raise_for_provider_errors(data: dict) -> None:
    note = data.get("Note")
    if isinstance(note, str) and note.strip():
        raise RateLimitError()

    info = data.get("Information")
    if isinstance(info, str) and info.strip():
        if _is_rate_limit_message(info):
            raise RateLimitError()
        if _is_invalid_api_key_message(info):
            raise InvalidAPIKeyError()
        raise MarketDataError(info)

    error_message = data.get("Error Message")
    if isinstance(error_message, str) and error_message.strip():
        if _is_invalid_api_key_message(error_message):
            raise InvalidAPIKeyError()
        raise MarketDataError(error_message)


def _get_cached_search_results(query: str) -> Optional[list[dict]]:
    now = time.monotonic()
    with _search_cache_lock:
        cached_entry = _search_cache.get(query)
        if not cached_entry:
            return None

        if now - cached_entry["created_at"] >= SEARCH_CACHE_TTL_SECONDS:
            _search_cache.pop(query, None)
            return None

        logger.debug("Search cache hit for query %s", query)
        return list(cached_entry["results"])


def _set_cached_search_results(query: str, results: list[dict]) -> None:
    with _search_cache_lock:
        _search_cache[query] = {
            "created_at": time.monotonic(),
            "results": list(results),
        }


def _fetch_alpha_vantage(function_name: str, **params) -> dict:
    api_key = _get_api_key()
    request_params = {
        "function": function_name,
        "apikey": api_key,
        **params,
    }
    safe_request_params = {
        **params,
        "apikey": _mask_api_key(api_key),
    }

    logger.debug(
        "Calling Alpha Vantage url=%s params=%s",
        ALPHA_VANTAGE_BASE_URL,
        {"function": function_name, **safe_request_params},
    )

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

    try:
        _raise_for_provider_errors(data)
    except MarketDataError as exc:
        logger.warning(
            "Alpha Vantage provider error function=%s params=%s response=%s detail=%s",
            function_name,
            safe_request_params,
            data,
            exc.detail,
        )
        raise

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

    cache_key = normalized_query.upper()
    cached_results = _get_cached_search_results(cache_key)
    if cached_results is not None:
        return cached_results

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

    _set_cached_search_results(cache_key, results)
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


def _get_cached_history(symbol: str) -> Optional[list[dict]]:
    now = time.monotonic()
    with _history_cache_lock:
        cached_entry = _history_cache.get(symbol)
        if not cached_entry:
            return None
        if now - cached_entry["created_at"] >= HISTORY_CACHE_TTL_SECONDS:
            _history_cache.pop(symbol, None)
            return None
        logger.debug("History cache hit for symbol %s", symbol)
        return list(cached_entry["data"])


def _set_cached_history(symbol: str, data: list[dict]) -> None:
    with _history_cache_lock:
        _history_cache[symbol] = {
            "created_at": time.monotonic(),
            "data": list(data),
        }


def get_stock_history(symbol: str, days: int = 90) -> list[dict]:
    """Fetch daily closing price history for *symbol* using TIME_SERIES_DAILY.

    Returns a list of ``{"date": str, "price": float}`` dicts sorted in
    ascending date order, limited to the most recent *days* entries.
    Results are cached for HISTORY_CACHE_TTL_SECONDS to avoid redundant API calls.
    """
    symbol = symbol.upper()

    cached = _get_cached_history(symbol)
    if cached is not None:
        return cached

    data = _fetch_alpha_vantage("TIME_SERIES_DAILY", symbol=symbol)
    time_series = data.get("Time Series (Daily)")
    if not time_series or not isinstance(time_series, dict):
        raise SymbolNotFoundError(symbol)

    points: list[dict] = []
    for date_str, values in time_series.items():
        if not isinstance(values, dict):
            continue
        close_str = values.get("4. close")
        if close_str is None:
            continue
        try:
            price = float(close_str)
        except (ValueError, TypeError):
            continue
        points.append({"date": date_str, "price": price})

    # Alpha Vantage date keys are ISO 8601 (YYYY-MM-DD), so lexicographic sort
    # is equivalent to chronological sort.
    points.sort(key=lambda p: p["date"])
    result = points[-days:]
    _set_cached_history(symbol, result)
    return result


def clear_price_cache() -> None:
    """Clear the process-wide price cache and per-symbol locks (thread-safe).

    Useful for tests or when a fresh fetch is required without restarting the process.
    """
    with _cache_lock:
        _price_cache.clear()
    with _symbol_locks_guard:
        _symbol_locks.clear()
    with _search_cache_lock:
        _search_cache.clear()
    with _history_cache_lock:
        _history_cache.clear()
