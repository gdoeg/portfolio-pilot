from pydantic import BaseModel, UUID4
from typing import Optional
from .base import TimestampSchema

class AIConversationBase(BaseModel):
    title: Optional[str] = None
    messages: Optional[str] = None  # JSON or text blob

class AIConversationCreate(AIConversationBase):
    user_id: UUID4

class AIConversationRead(AIConversationBase, TimestampSchema):
    id: UUID4
    user_id: UUID4

    class Config:
        from_attributes = True
