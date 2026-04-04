from pydantic import BaseModel, UUID4
from .base import TimestampSchema

class WatchlistItemBase(BaseModel):
    symbol: str

class WatchlistItemCreate(WatchlistItemBase):
    pass

class WatchlistItemRead(WatchlistItemBase, TimestampSchema):
    id: UUID4
    watchlist_id: UUID4

    class Config:
        from_attributes = True
