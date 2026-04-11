from pydantic import BaseModel, UUID4, Field
from .base import TimestampSchema

class WatchlistItemBase(BaseModel):
    symbol: str = Field(min_length=1)

class WatchlistItemCreate(WatchlistItemBase):
    pass

class WatchlistItemRead(WatchlistItemBase, TimestampSchema):
    id: UUID4
    watchlist_id: UUID4

    class Config:
        from_attributes = True
