from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, UUID4, field_validator

class UserBase(BaseModel):
    email: EmailStr

# Schema for user registration
class UserCreate(UserBase):
    password: str


class UserUpdate(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    username: str | None = None
    password: str | None = Field(default=None, min_length=6)
    email_notifications_enabled: bool | None = None

    @field_validator("first_name", "last_name", "username", mode="before")
    @classmethod
    def strip_optional_text(cls, value: str | None):
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field cannot be blank.")
        return cleaned

# Schema for user output (response)
class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID4
    email: EmailStr
    first_name: str | None = None
    last_name: str | None = None
    username: str | None = None
    cash_balance: float
    email_notifications_enabled: bool
    updated_at: datetime
