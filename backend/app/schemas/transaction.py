from pydantic import BaseModel, UUID4
from datetime import datetime
from enum import Enum
from .base import TimestampSchema

class TransactionType(str, Enum):
    buy = "buy"
    sell = "sell"

class TransactionBase(BaseModel):
    symbol: str
    transaction_type: TransactionType
    quantity: int
    price_per_share: float
    transaction_date: datetime

class TransactionCreate(TransactionBase):
    pass

class TransactionRead(TransactionBase, TimestampSchema):
    id: UUID4
    portfolio_id: UUID4

    class Config:
        from_attributes = True
