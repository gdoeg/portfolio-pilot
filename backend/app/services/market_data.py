"""
Market data service for fetching real-time stock prices.

External dependencies:
    - Finnhub (https://finnhub.io/) for quotes and symbol search
    - Alpha Vantage (https://www.alphavantage.co/) for daily history
Required environment variable:
    FINNHUB_API_KEY – your Finnhub API key.
    ALPHA_VANTAGE_API_KEY – your Alpha Vantage API key.

TODO: Replace in-memory cache with a shared caching layer (e.g. Redis) for multi-process deployments.
"""

import logging
import threading
import time
from datetime import datetime, timezone
from typing import Optional

import requests

from app.core.config import settings

logger = logging.getLogger(__name__)

FINNHUB_BASE_URL = "https://finnhub.io/api/v1"
ALPHA_VANTAGE_BASE_URL = "https://www.alphavantage.co/query"

# Fallback mock data returned when Finnhub is unreachable or rate-limited.
_FALLBACK_QUOTE = {"price": 0.0, "change": 0.0}
_FALLBACK_HISTORY: list[dict] = []
_FALLBACK_SEARCH: list[dict] = []


class MarketDataError(Exception):
    def __init__(self, detail: str, status_code: int = 502):
        super().__init__(detail)
        self.detail = detail
        self.status_code = status_code


class MissingAPIKeyError(MarketDataError):
    def __init__(self):
        super().__init__("Finnhub API key is not configured.", status_code=500)


class RateLimitError(MarketDataError):
    def __init__(self):
        super().__init__("Rate limit exceeded. Please try again shortly.", status_code=429)


class InvalidAPIKeyError(MarketDataError):
    def __init__(self):
        super().__init__("Finnhub API key is invalid.", status_code=500)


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

HISTORY_CACHE_TTL_SECONDS = 300
_history_cache: dict[str, dict] = {}
_history_cache_lock = threading.Lock()

# Per-symbol locks prevent multiple concurrent threads from issuing duplicate
# Finnhub calls for the same symbol before the first response is cached.
_symbol_locks: dict[str, threading.Lock] = {}
_symbol_locks_guard = threading.Lock()  # protects _symbol_locks dict itself


def _get_symbol_lock(symbol: str) -> threading.Lock:
    """Return (creating if necessary) the per-symbol fetch lock."""
    with _symbol_locks_guard:
        if symbol not in _symbol_locks:
            _symbol_locks[symbol] = threading.Lock()
        return _symbol_locks[symbol]


def _get_api_key() -> str:
    api_key = settings.finnhub_api_key.strip()
    if not api_key:
        raise MissingAPIKeyError()
    return api_key


def _get_alpha_vantage_api_key() -> str:
    return settings.alpha_vantage_api_key.strip()


def _mask_api_key(api_key: str) -> str:
    if len(api_key) <= 8:
        return "***"
    return f"{api_key[:4]}...{api_key[-4:]}"


def _fetch_finnhub(path: str, **params) -> dict:
    """Make a GET request to the Finnhub API and return parsed JSON."""
    api_key = _get_api_key()
    url = f"{FINNHUB_BASE_URL}{path}"
    request_params = {"token": api_key, **params}
    log_params = {k: v for k, v in params.items() if k != "token"}

    logger.debug(
        "Calling Finnhub url=%s token=%s params=%s",
        url,
        _mask_api_key(api_key),
        log_params,
    )

    try:
        response = requests.get(url, params=request_params, timeout=10)
        response.raise_for_status()
        data = response.json()
    except requests.exceptions.HTTPError as exc:
        if exc.response is not None:
            if exc.response.status_code == 429:
                raise RateLimitError() from exc
            if exc.response.status_code in {401, 403}:
                logger.warning(
                    "Finnhub denied request path=%s token=%s status=%s body=%s",
                    path,
                    _mask_api_key(api_key),
                    exc.response.status_code,
                    exc.response.text[:300],
                )
                raise MarketDataError(
                    "Finnhub denied access to this resource. Confirm your API key has candle-history access.",
                    status_code=502,
                ) from exc
        logger.error("HTTP error talking to Finnhub: %s", exc)
        raise MarketDataError("Failed to reach Finnhub.") from exc
    except requests.exceptions.RequestException as exc:
        logger.error("Request error talking to Finnhub: %s", exc)
        raise MarketDataError("Failed to reach Finnhub.") from exc
    except ValueError as exc:
        logger.error("Invalid JSON received from Finnhub: %s", exc)
        raise MarketDataError("Finnhub returned an invalid response.") from exc

    # Finnhub signals auth errors via HTTP 401/403, already caught above.
    # Some endpoints include an "error" field in the payload.
    if isinstance(data, dict) and data.get("error"):
        error_msg = str(data["error"])
        logger.warning("Finnhub error path=%s error=%s", path, error_msg)
        if "rate limit" in error_msg.lower():
            raise RateLimitError()
        raise MarketDataError("Market data provider returned an error.")

    return data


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


def get_stock_price(symbol: str) -> Optional[float]:
    """Fetch the current stock price for *symbol* from Finnhub.

    Returns the price as a float, or None if the symbol is not found or the
    quote cannot be retrieved.  For other API errors (rate-limit, missing key),
    the underlying get_stock_quote() returns a fallback price of 0.0.
    """
    try:
        quote = get_stock_quote(symbol)
    except MarketDataError as exc:
        logger.warning("Could not fetch price for %s: %s", symbol, exc.detail)
        return None

    return quote.get("price") if quote else None


def search_stock_matches(query: str) -> list[dict]:
    """Search Finnhub symbols by company name or ticker fragment."""
    normalized_query = query.strip()
    if not normalized_query:
        return []

    cache_key = normalized_query.upper()
    cached_results = _get_cached_search_results(cache_key)
    if cached_results is not None:
        return cached_results

    try:
        data = _fetch_finnhub("/search", q=normalized_query)
    except MarketDataError as exc:
        logger.warning("Finnhub symbol search failed for '%s': %s", normalized_query, exc.detail)
        return list(_FALLBACK_SEARCH)

    raw_results = data.get("result", [])
    if not isinstance(raw_results, list):
        return []

    results = []
    for item in raw_results:
        if not isinstance(item, dict):
            continue
        symbol = str(item.get("symbol", "")).strip().upper()
        name = str(item.get("description", "")).strip()
        if not symbol or not name:
            continue
        results.append({"symbol": symbol, "name": name, "region": ""})

    _set_cached_search_results(cache_key, results)
    return results


def get_stock_quote(symbol: str) -> dict:
    """Fetch the current quote for *symbol* from Finnhub.

    Returns a dict with keys ``price`` (float) and ``change`` (float).
    On API errors or rate-limits, returns a fallback dict with zero values
    rather than raising, except for SymbolNotFoundError which is re-raised.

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
            data = _fetch_finnhub("/quote", symbol=symbol)
            current_price = data.get("c")

            if current_price is None:
                logger.warning("No price data returned for symbol %s. Response: %s", symbol, data)
                raise SymbolNotFoundError(symbol)

            price = float(current_price)
            try:
                change = float(data["d"]) if data.get("d") is not None else None
            except (ValueError, TypeError):
                change = None

            quote = {"price": price, "change": change}
            with _cache_lock:
                _price_cache[symbol] = quote
            logger.debug("Fetched quote for %s: price=%.4f change=%s", symbol, price, change)
            return quote

        except (RateLimitError, MissingAPIKeyError) as exc:
            logger.warning("Returning fallback quote for %s due to: %s", symbol, exc.detail)
            return dict(_FALLBACK_QUOTE)
        except SymbolNotFoundError:
            raise
        except MarketDataError as exc:
            logger.warning("Returning fallback quote for %s due to: %s", symbol, exc.detail)
            return dict(_FALLBACK_QUOTE)
        except (ValueError, KeyError, TypeError) as exc:
            logger.error("Unexpected response format for %s: %s", symbol, exc)
            return dict(_FALLBACK_QUOTE)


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


def _fetch_alpha_vantage_daily_series(symbol: str) -> dict:
    """Fetch Alpha Vantage daily series payload for *symbol*.

    Returns the raw "Time Series (Daily)" mapping, or an empty dict on any
    provider/network/parsing issue.
    """
    api_key = _get_alpha_vantage_api_key()
    if not api_key:
        logger.warning("ALPHA_VANTAGE_API_KEY is not configured; returning empty history for %s", symbol)
        return {}

    params = {
        "function": "TIME_SERIES_DAILY",
        "symbol": symbol,
        "apikey": api_key,
    }

    try:
        response = requests.get(ALPHA_VANTAGE_BASE_URL, params=params, timeout=10)
        response.raise_for_status()
        payload = response.json()
    except requests.exceptions.RequestException as exc:
        logger.warning("Alpha Vantage history request failed for %s: %s", symbol, exc)
        return {}
    except ValueError as exc:
        logger.warning("Alpha Vantage history returned invalid JSON for %s: %s", symbol, exc)
        return {}

    if not isinstance(payload, dict):
        return {}

    if payload.get("Error Message"):
        logger.warning("Alpha Vantage returned an error for %s: %s", symbol, payload.get("Error Message"))
        return {}

    if payload.get("Note") or payload.get("Information"):
        logger.warning(
            "Alpha Vantage returned a note/info for %s: %s",
            symbol,
            payload.get("Note") or payload.get("Information"),
        )
        return {}

    series = payload.get("Time Series (Daily)")
    if not isinstance(series, dict):
        return {}

    return series


def get_stock_history(symbol: str, days: int = 90) -> list[dict]:
    """Fetch daily closing price history for *symbol* using Alpha Vantage.

    Returns a list of ``{"date": str, "price": float}`` dicts sorted in
    ascending date order, limited to the most recent *days* entries.
    Results are cached for HISTORY_CACHE_TTL_SECONDS to avoid redundant API calls.
    On provider failures or missing data, returns an empty list.
    """
    symbol = symbol.upper()

    cached = _get_cached_history(symbol)
    if cached is not None:
        return cached

    series = _fetch_alpha_vantage_daily_series(symbol)
    if not series:
        return list(_FALLBACK_HISTORY)

    normalized_points: list[dict] = []
    for date_str, values in series.items():
        if not isinstance(values, dict):
            continue

        try:
            timestamp_ms = int(
                datetime.strptime(date_str, "%Y-%m-%d").replace(tzinfo=timezone.utc).timestamp() * 1000
            )
            price = float(values["4. close"])
        except (KeyError, ValueError, TypeError):
            continue

        normalized_points.append({"timestamp": timestamp_ms, "price": price})

    normalized_points.sort(key=lambda point: point["timestamp"])
    normalized_points = normalized_points[-days:]

    # Keep API response compatible with existing frontend contract.
    result = [
        {
            "date": datetime.fromtimestamp(point["timestamp"] / 1000, tz=timezone.utc).strftime("%Y-%m-%d"),
            "price": point["price"],
        }
        for point in normalized_points
    ]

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
