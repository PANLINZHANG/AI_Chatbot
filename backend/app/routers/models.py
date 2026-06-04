from fastapi import APIRouter
from app.models.schemas import ModelInfo

router = APIRouter(prefix="/api")

AVAILABLE_MODELS: list[ModelInfo] = [
    ModelInfo(
        id="deepseek-chat",
        name="DeepSeek Chat",
        description="通用对话，可通过推理模式开关启用思考链",
    ),
]


@router.get("/models")
async def list_models() -> list[ModelInfo]:
    return AVAILABLE_MODELS
