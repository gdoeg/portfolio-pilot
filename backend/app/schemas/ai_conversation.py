from pydantic import BaseModel, Field, UUID4

from .base import TimestampSchema


class ConversationRead(TimestampSchema):
    id: UUID4
    user_id: UUID4

    class Config:
        from_attributes = True


class MessageRead(BaseModel):
    id: UUID4
    conversation_id: UUID4
    role: str
    content: str
    created_at: TimestampSchema.model_fields["created_at"].annotation

    class Config:
        from_attributes = True


class ConversationHistoryResponse(BaseModel):
    conversation_id: UUID4 | None = None
    messages: list[MessageRead] = Field(default_factory=list)
