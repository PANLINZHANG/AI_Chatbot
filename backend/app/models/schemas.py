from pydantic import BaseModel, Field

from app.config import DEFAULT_MODEL


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    conversation_id: str | None = None
    messages: list[ChatMessage]
    model: str = Field(default=DEFAULT_MODEL)
    temperature: float = 0.7
    max_tokens: int = 4096


class ModelInfo(BaseModel):
    id: str
    name: str
    description: str


class ConversationCreate(BaseModel):
    model: str = Field(default=DEFAULT_MODEL)
    title: str = "新对话"


class ConversationSummary(BaseModel):
    id: str
    title: str
    model: str
    created_at: str
    updated_at: str


class MessageRecord(BaseModel):
    id: str
    role: str
    content: str
    reasoning_content: str = ""
    created_at: str


class ConversationDetail(ConversationSummary):
    messages: list[MessageRecord]


class TitleUpdate(BaseModel):
    title: str
