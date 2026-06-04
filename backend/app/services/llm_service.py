from typing import AsyncGenerator

from openai import AsyncOpenAI

from app.config import settings, is_api_key_configured
from app.models.schemas import ChatMessage

REASONER_MODEL = "deepseek-reasoner"
CHAT_MODEL = "deepseek-chat"


def _get_client() -> AsyncOpenAI:
    if not is_api_key_configured():
        raise ValueError("未配置 DEEPSEEK_API_KEY，请在 backend/.env 中设置")
    return AsyncOpenAI(
        api_key=settings.DEEPSEEK_API_KEY,
        base_url=settings.DEEPSEEK_BASE_URL,
    )


def _resolve_api_model(request_model: str) -> tuple[str, dict | None]:
    """
    将前端 model id 映射为 DeepSeek API 调用参数。
    - deepseek-chat: 普通对话
    - deepseek-reasoner: 推理模型（勿传 temperature）
    """
    if request_model == REASONER_MODEL:
        return REASONER_MODEL, None
    # 统一走 deepseek-chat（含未知 model 回退）
    return CHAT_MODEL, None


async def stream_chat(
    messages: list[ChatMessage],
    model: str,
    temperature: float,
    max_tokens: int,
) -> AsyncGenerator[dict, None]:
    api_model, extra_body = _resolve_api_model(model)

    params: dict = {
        "model": api_model,
        "messages": [m.model_dump() for m in messages],
        "stream": True,
        "max_tokens": max_tokens,
    }
    if api_model != REASONER_MODEL:
        params["temperature"] = temperature
    if extra_body:
        params["extra_body"] = extra_body

    client = _get_client()
    stream = await client.chat.completions.create(**params)

    async for chunk in stream:
        if not chunk.choices:
            continue
        delta = chunk.choices[0].delta

        reasoning = getattr(delta, "reasoning_content", None)
        if reasoning:
            yield {"type": "reasoning", "content": reasoning}

        if delta.content:
            yield {"type": "content", "content": delta.content}

    yield {"type": "done"}
