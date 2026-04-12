from pydantic import BaseModel, EmailStr, UUID4

class UserBase(BaseModel):
    email: EmailStr

# Schema for user registration
class UserCreate(UserBase):
    password: str

# Schema for user output (response)
class UserOut(BaseModel):
    id: UUID4
    email: EmailStr
    cash_balance: float

    class Config:
        from_attributes = True
