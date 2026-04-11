from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional

from app.services.market_data import MarketDataError, get_stock_quote, search_stock_matches

router = APIRouter()


class StockQuoteResponse(BaseModel):
    symbol: str
    price: float
    change: Optional[float] = None


class StockSearchResultResponse(BaseModel):
    symbol: str
    name: str
    region: str


@router.get("/search", response_model=list[StockSearchResultResponse])
def search_stocks(q: str = Query(..., min_length=1, max_length=100)):
    try:
        return search_stock_matches(q)
    except MarketDataError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc


@router.get("/{symbol}", response_model=StockQuoteResponse)
def get_stock(symbol: str):
    """Fetch current price and change for a given stock symbol via Alpha Vantage."""
    symbol = symbol.upper().strip()
    try:
        quote = get_stock_quote(symbol)
    except MarketDataError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    return StockQuoteResponse(symbol=symbol, price=quote["price"], change=quote.get("change"))