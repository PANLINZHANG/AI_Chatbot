from fastapi import APIRouter, HTTPException

from app.models.schemas import (
    ConversationCreate,
    ConversationDetail,
    ConversationSummary,
    MessageRecord,
    TitleUpdate,
)
from app.services import history_service

router = APIRouter(prefix="/api")


@router.get("/conversations", response_model=list[ConversationSummary])
async def list_conversations():
    rows = await history_service.list_conversations()
    return rows


@router.post("/conversations", response_model=ConversationSummary)
async def create_conversation(body: ConversationCreate):
    conv = await history_service.create_conversation(
        model=body.model, title=body.title
    )
    return conv


@router.get("/conversations/{conversation_id}", response_model=ConversationDetail)
async def get_conversation(conversation_id: str):
    conv = await history_service.get_conversation(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="会话不存在")
    messages = await history_service.get_messages(conversation_id)
    return {
        **conv,
        "messages": messages,
    }


@router.delete("/conversations/{conversation_id}")
async def delete_conversation(conversation_id: str):
    deleted = await history_service.delete_conversation(conversation_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="会话不存在")
    return {"ok": True}


@router.put("/conversations/{conversation_id}/title", response_model=ConversationSummary)
async def update_title(conversation_id: str, body: TitleUpdate):
    conv = await history_service.get_conversation(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="会话不存在")
    await history_service.update_conversation_title(conversation_id, body.title.strip())
    updated = await history_service.get_conversation(conversation_id)
    return updated
