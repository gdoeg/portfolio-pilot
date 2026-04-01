from pydantic import BaseModel, EmailStr, UUID4
from typing import List, Optional
from datetime import datetime
from .base import TimestampSchema

class UserBase(BaseModel):
    email: EmailStr

# Schema for user registration
class UserCreate(UserBase):
    password: str

# Schema for user output (response)
class UserOut(BaseModel):
    id: UUID4
    email: EmailStr

    class Config:
        from_attributes = True
