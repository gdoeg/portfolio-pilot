from sqlalchemy import Column, String, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
from .base import Base, TimestampMixin, default_uuid

class Watchlist(Base, TimestampMixin):
    __tablename__ = "watchlists"
    id = Column(UUID(as_uuid=True), primary_key=True, default=default_uuid, unique=True, nullable=False)
    name = Column(String, nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    user = relationship("User", back_populates="watchlists")
    items = relationship("WatchlistItem", back_populates="watchlist", cascade="all, delete-orphan")
