import asyncio
import json

from fastapi import APIRouter, HTTPException
from sse_starlette.sse import EventSourceResponse

from app.config import settings, is_api_key_configured
from app.models.schemas import ChatRequest
from app.services import history_service, llm_service

router = APIRouter(prefix="/api")


def _normalize_error(exc: Exception) -> str:
    error_msg = str(exc)
    lower = error_msg.lower()
    if "deepseek_api_key" in lower or "未配置" in error_msg:
        return "未配置 API Key，请在 backend/.env 设置 DEEPSEEK_API_KEY"
    if "authentication" in lower or "api key" in lower:
        return "API Key 无效，请检查 .env 配置"
    if "insufficient" in lower or "balance" in lower:
        return "账户余额不足"
    return error_msg


@router.post("/chat/stream")
async def chat_stream(request: ChatRequest):
    if not is_api_key_configured():
        raise HTTPException(
            status_code=503,
            detail="未配置 DEEPSEEK_API_KEY，请在 backend/.env 中设置",
        )

    if not request.conversation_id:
        raise HTTPException(status_code=400, detail="缺少 conversation_id")

    conv = await history_service.get_conversation(request.conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="会话不存在")

    model = request.model or settings.DEFAULT_MODEL
    existing_before = await history_service.get_messages(request.conversation_id)
    is_first_turn = len(existing_before) == 0

    await history_service.sync_new_messages(request.conversation_id, request.messages)

    async def event_generator():
        reasoning_parts: list[str] = []
        content_parts: list[str] = []
        had_error = False
        saved = False

        async def persist_assistant() -> bool:
            nonlocal saved
            if saved or had_error:
                return False
            reasoning_full = "".join(reasoning_parts)
            content_full = "".join(content_parts)
            if not content_full and not reasoning_full:
                return False
            await history_service.save_message(
                request.conversation_id,
                "assistant",
                content_full,
                reasoning_full,
            )
            saved = True
            return True

        try:
            async for chunk in llm_service.stream_chat(
                messages=request.messages,
                model=model,
                temperature=request.temperature,
                max_tokens=request.max_tokens,
            ):
                ctype = chunk.get("type")
                if ctype == "reasoning" and chunk.get("content"):
                    reasoning_parts.append(chunk["content"])
                elif ctype == "content" and chunk.get("content"):
                    content_parts.append(chunk["content"])
                elif ctype == "error":
                    had_error = True

                yield {"data": json.dumps(chunk, ensure_ascii=False)}

            if await persist_assistant() and is_first_turn and request.messages:
                first_user = next(
                    (m.content for m in request.messages if m.role == "user"),
                    "",
                )
                title = history_service.make_title_from_message(first_user)
                await history_service.update_conversation_title(
                    request.conversation_id, title
                )
                yield {
                    "data": json.dumps(
                        {"type": "title_updated", "content": title},
                        ensure_ascii=False,
                    )
                }

        except asyncio.CancelledError:
            await persist_assistant()
            raise
        except Exception as e:
            had_error = True
            yield {
                "data": json.dumps(
                    {"type": "error", "content": _normalize_error(e)},
                    ensure_ascii=False,
                )
            }

    return EventSourceResponse(event_generator())
