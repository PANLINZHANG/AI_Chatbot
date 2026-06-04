import uuid
from datetime import datetime, timezone

import aiosqlite

from app.database import DB_PATH
from app.models.schemas import ChatMessage


def _now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


async def create_conversation(model: str, title: str = "新对话") -> dict:
    conv_id = str(uuid.uuid4())
    now = _now_iso()
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            """
            INSERT INTO conversations (id, title, model, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (conv_id, title, model, now, now),
        )
        await db.commit()
    return {
        "id": conv_id,
        "title": title,
        "model": model,
        "created_at": now,
        "updated_at": now,
    }


async def list_conversations() -> list[dict]:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute(
            """
            SELECT id, title, model, created_at, updated_at
            FROM conversations
            ORDER BY updated_at DESC
            """
        )
        rows = await cursor.fetchall()
    return [dict(row) for row in rows]


async def get_conversation(conversation_id: str) -> dict | None:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute(
            """
            SELECT id, title, model, created_at, updated_at
            FROM conversations WHERE id = ?
            """,
            (conversation_id,),
        )
        row = await cursor.fetchone()
    return dict(row) if row else None


async def delete_conversation(conversation_id: str) -> bool:
    async with aiosqlite.connect(DB_PATH) as db:
        cursor = await db.execute(
            "DELETE FROM conversations WHERE id = ?", (conversation_id,)
        )
        await db.commit()
        return cursor.rowcount > 0


async def update_conversation_title(conversation_id: str, title: str) -> None:
    now = _now_iso()
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            """
            UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?
            """,
            (title, now, conversation_id),
        )
        await db.commit()


async def touch_conversation(conversation_id: str) -> None:
    now = _now_iso()
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "UPDATE conversations SET updated_at = ? WHERE id = ?",
            (now, conversation_id),
        )
        await db.commit()


async def get_messages(conversation_id: str) -> list[dict]:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute(
            """
            SELECT id, role, content, reasoning_content, created_at
            FROM messages
            WHERE conversation_id = ?
            ORDER BY created_at ASC
            """,
            (conversation_id,),
        )
        rows = await cursor.fetchall()
    return [dict(row) for row in rows]


async def save_message(
    conversation_id: str,
    role: str,
    content: str,
    reasoning_content: str = "",
) -> dict:
    msg_id = str(uuid.uuid4())
    now = _now_iso()
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            """
            INSERT INTO messages
            (id, conversation_id, role, content, reasoning_content, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (msg_id, conversation_id, role, content, reasoning_content, now),
        )
        await db.execute(
            "UPDATE conversations SET updated_at = ? WHERE id = ?",
            (now, conversation_id),
        )
        await db.commit()
    return {
        "id": msg_id,
        "role": role,
        "content": content,
        "reasoning_content": reasoning_content,
        "created_at": now,
    }


async def sync_new_messages(
    conversation_id: str, messages: list[ChatMessage]
) -> None:
    existing = await get_messages(conversation_id)
    if len(messages) <= len(existing):
        return
    for msg in messages[len(existing) :]:
        if msg.role not in ("user", "assistant"):
            continue
        await save_message(conversation_id, msg.role, msg.content, "")


def make_title_from_message(text: str, max_len: int = 24) -> str:
    cleaned = " ".join(text.strip().split())
    if not cleaned:
        return "新对话"
    if len(cleaned) <= max_len:
        return cleaned
    return cleaned[:max_len] + "…"
