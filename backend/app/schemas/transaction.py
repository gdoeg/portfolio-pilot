from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field, UUID4

from .base import TimestampSchema

class TransactionType(str, Enum):
    buy = "buy"
    sell = "sell"

class TransactionBase(BaseModel):
    symbol: str
    transaction_type: TransactionType
    quantity: int = Field(..., gt=0)
    price_per_share: float
    transaction_date: datetime


class TransactionCreate(BaseModel):
    portfolio_id: UUID4
    symbol: str
    transaction_type: TransactionType
    quantity: int = Field(..., gt=0)
    price_per_share: Optional[float] = Field(default=None, gt=0)
    transaction_date: Optional[datetime] = None

class TransactionRead(TransactionBase, TimestampSchema):
    id: UUID4
    portfolio_id: UUID4

    class Config:
        from_attributes = True
