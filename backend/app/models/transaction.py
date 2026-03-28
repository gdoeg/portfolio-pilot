from sqlalchemy import Column, String, Enum, Float, Integer, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
from .base import Base, TimestampMixin, default_uuid
import enum

class TransactionType(str, enum.Enum):
    buy = "buy"
    sell = "sell"

class Transaction(Base, TimestampMixin):
    __tablename__ = "transactions"
    id = Column(UUID(as_uuid=True), primary_key=True, default=default_uuid, unique=True, nullable=False)
    portfolio_id = Column(UUID(as_uuid=True), ForeignKey("portfolios.id"), nullable=False)
    symbol = Column(String, nullable=False)
    transaction_type = Column(Enum(TransactionType), nullable=False)
    quantity = Column(Integer, nullable=False)
    price_per_share = Column(Float, nullable=False)
    transaction_date = Column(DateTime(timezone=True), nullable=False)

    portfolio = relationship("Portfolio", back_populates="transactions")
