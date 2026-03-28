from pydantic import BaseModel, EmailStr, UUID4
from typing import List, Optional
from datetime import datetime
from .base import TimestampSchema

class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserRead(UserBase, TimestampSchema):
    id: UUID4

class UserWithPortfolios(UserRead):
    portfolios: List["PortfolioRead"] = []
    watchlists: List["WatchlistRead"] = []

    class Config:
        orm_mode = True
