# TODO: Implement stock routes
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.services.market_data import get_stock_quote

router = APIRouter()


class StockQuoteResponse(BaseModel):
    symbol: str
    price: float
    change: Optional[float] = None


@router.get("/{symbol}", response_model=StockQuoteResponse)
def get_stock(symbol: str):
    """Fetch current price and change for a given stock symbol via Alpha Vantage."""
    symbol = symbol.upper().strip()
    quote = get_stock_quote(symbol)
    if quote is None:
        raise HTTPException(status_code=404, detail=f"Could not retrieve data for symbol '{symbol}'")
    return StockQuoteResponse(symbol=symbol, price=quote["price"], change=quote.get("change"))