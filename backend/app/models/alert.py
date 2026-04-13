from sqlalchemy import Boolean, Column, Float, String, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
from .base import Base, TimestampMixin, default_uuid


class Alert(Base, TimestampMixin):
    __tablename__ = "alerts"
    id = Column(UUID(as_uuid=True), primary_key=True, default=default_uuid, unique=True, nullable=False)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    symbol = Column(String, nullable=False, index=True)
    target_price = Column(Float, nullable=False)
    direction = Column(String, nullable=False)  # "above" or "below"
    triggered = Column(Boolean, nullable=False, default=False)

    user = relationship("User", back_populates="alerts")
