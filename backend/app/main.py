from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import is_api_key_configured
from app.database import init_db
from app.routers import chat, conversations, models


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(title="AI Chatbot Backend", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat.router)
app.include_router(conversations.router)
app.include_router(models.router)


@app.get("/api/health")
async def health_check():
    return {
        "status": "ok",
        "message": "AI Chatbot backend is running",
        "api_key_configured": is_api_key_configured(),
    }
