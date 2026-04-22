from fastapi import APIRouter, HTTPException, Path, Query, Request
from pydantic import BaseModel
from typing import Optional

from slowapi import Limiter
from slowapi.util import get_remote_address

from app.services.market_data import MarketDataError, get_stock_history, get_stock_quote, search_stock_matches

router = APIRouter()
limiter = Limiter(key_func=get_remote_address)

# Validate stock symbols: accepts 1–10 letters (upper or lower), digits, and common ticker characters (.^-)
# Inputs are normalized to uppercase after validation.
SYMBOL_PATTERN = r"^[A-Za-z0-9.\^-]{1,10}$"


class StockQuoteResponse(BaseModel):
    symbol: str
    price: float
    change: Optional[float] = None


class StockSearchResultResponse(BaseModel):
    symbol: str
    name: str
    region: str


class StockHistoryPoint(BaseModel):
    date: str
    price: float


@router.get("/search", response_model=list[StockSearchResultResponse])
@limiter.limit("30/minute")
def search_stocks(request: Request, q: str = Query(..., min_length=1, max_length=100)):
    try:
        return search_stock_matches(q)
    except MarketDataError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc


@router.get("/{symbol}/history", response_model=list[StockHistoryPoint])
@limiter.limit("10/minute")
def get_stock_history_route(
    request: Request,
    symbol: str = Path(..., min_length=1, max_length=10, pattern=SYMBOL_PATTERN),
):
    """Fetch daily closing price history for the given symbol (last 90 days)."""
    symbol = symbol.upper().strip()
    try:
        history = get_stock_history(symbol)
    except MarketDataError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc
    return history


@router.get("/{symbol}", response_model=StockQuoteResponse)
@limiter.limit("30/minute")
def get_stock(
    request: Request,
    symbol: str = Path(..., min_length=1, max_length=10, pattern=SYMBOL_PATTERN),
):
    """Fetch current price and change for a given stock symbol via Finnhub."""
    symbol = symbol.upper().strip()
    try:
        quote = get_stock_quote(symbol)
    except MarketDataError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    return StockQuoteResponse(symbol=symbol, price=quote["price"], change=quote.get("change"))