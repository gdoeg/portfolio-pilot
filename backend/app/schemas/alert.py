from typing import Literal

from pydantic import BaseModel, UUID4, Field

from .base import TimestampSchema


class AlertBase(BaseModel):
    symbol: str = Field(min_length=1)
    target_price: float = Field(gt=0)
    direction: Literal["above", "below"]


class AlertCreate(AlertBase):
    pass


class AlertRead(AlertBase, TimestampSchema):
    id: UUID4
    user_id: UUID4
    triggered: bool

    class Config:
        from_attributes = True
