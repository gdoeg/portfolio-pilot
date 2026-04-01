from pydantic import BaseModel, UUID4
from typing import List
from .base import TimestampSchema

class PortfolioBase(BaseModel):
    name: str

class PortfolioCreate(PortfolioBase):
    pass

class PortfolioRead(PortfolioBase, TimestampSchema):
    id: UUID4
    user_id: UUID4

class PortfolioWithTransactions(PortfolioRead):
    transactions: List["TransactionRead"] = []

    class Config:
        from_attributes = True
