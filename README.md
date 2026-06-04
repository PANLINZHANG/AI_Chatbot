# AI Chatbot

基于 DeepSeek API 的 ChatGPT 风格对话系统，支持流式回复、推理模式（思考链）、SQLite 会话持久化。

## 技术栈

- **前端**: React 18 + TypeScript + Vite + Tailwind CSS + Zustand
- **后端**: Python FastAPI + OpenAI SDK (DeepSeek) + SQLite

## 快速开始

### 1. 后端

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# 编辑 .env，填入 DEEPSEEK_API_KEY
python -m uvicorn app.main:app --reload --port 8000
```

### 2. 前端

```bash
cd frontend
npm install
npm run dev
```

浏览器访问 http://localhost:5173

## 功能

- DeepSeek Chat 对话 / 推理模式切换
- 流式输出与 Markdown 渲染
- 多会话管理与 SQLite 持久化
- 科技感粒子背景 UI

## 环境变量

见 `backend/.env.example`
