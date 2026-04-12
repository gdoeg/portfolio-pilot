from pydantic import BaseModel, UUID4
from typing import List, Optional
from .base import TimestampSchema
from .transaction import TransactionRead

class PortfolioBase(BaseModel):
    name: str

class PortfolioCreate(PortfolioBase):
    pass

class PortfolioRead(PortfolioBase, TimestampSchema):
    id: UUID4
    user_id: UUID4

    class Config:
        from_attributes = True

class PortfolioWithTransactions(PortfolioRead):
    transactions: List[TransactionRead] = []

    class Config:
        from_attributes = True


# --- Portfolio performance / analytics schemas ---

class HoldingPerformance(BaseModel):
    """Per-symbol performance metrics derived from transactions and live market data."""

    symbol: str
    shares: int
    avg_cost: float
    total_invested: float
    current_price: Optional[float]
    current_value: Optional[float]
    unrealized_gain_loss: Optional[float]


class PortfolioTotals(BaseModel):
    """Aggregate totals across all holdings in a portfolio."""

    total_invested: float
    total_current_value: Optional[float]
    total_unrealized_gain_loss: Optional[float]


class PortfolioPerformance(BaseModel):
    """Full portfolio performance response returned by the /performance endpoint."""

    holdings: List[HoldingPerformance]
    totals: PortfolioTotals
