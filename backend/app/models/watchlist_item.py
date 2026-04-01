from sqlalchemy import Column, String, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
from .base import Base, TimestampMixin, default_uuid

class WatchlistItem(Base, TimestampMixin):
    __tablename__ = "watchlist_items"
    id = Column(UUID(as_uuid=True), primary_key=True, default=default_uuid, unique=True, nullable=False)
    watchlist_id = Column(UUID(as_uuid=True), ForeignKey("watchlists.id"), nullable=False)
    symbol = Column(String, nullable=False)

    watchlist = relationship("Watchlist", back_populates="items")
