from pydantic import BaseModel, UUID4
from typing import List
from .base import TimestampSchema

class WatchlistBase(BaseModel):
    name: str

class WatchlistCreate(WatchlistBase):
    pass

class WatchlistRead(WatchlistBase, TimestampSchema):
    id: UUID4
    user_id: UUID4

class WatchlistWithItems(WatchlistRead):
    items: List["WatchlistItemRead"] = []

    class Config:
        from_attributes = True
