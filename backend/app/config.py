from pathlib import Path

from dotenv import load_dotenv
import os

env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(env_path)

# 默认模型固定为 deepseek-chat（不随 .env 变更）
DEFAULT_MODEL = "deepseek-chat"


class Settings:
    DEEPSEEK_API_KEY: str = os.getenv("DEEPSEEK_API_KEY", "").strip()
    DEEPSEEK_BASE_URL: str = os.getenv(
        "DEEPSEEK_BASE_URL", "https://api.deepseek.com"
    ).strip()
    DEFAULT_MODEL: str = DEFAULT_MODEL
    DEFAULT_TEMPERATURE: float = float(os.getenv("DEFAULT_TEMPERATURE", "0.7"))
    DEFAULT_MAX_TOKENS: int = int(os.getenv("DEFAULT_MAX_TOKENS", "4096"))


settings = Settings()


def is_api_key_configured() -> bool:
    key = settings.DEEPSEEK_API_KEY
    return bool(key) and key != "your-api-key-here"
