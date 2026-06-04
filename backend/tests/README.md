# DeepSeek API 测试

## 运行

```bash
cd backend
pip install openai python-dotenv
python tests/test_deepseek_api.py
```

## 配置 Key

任选其一：

1. 修改 `backend/.env`：`DEEPSEEK_API_KEY=sk-你的有效key`
2. 修改 `tests/test_deepseek_api.py` 顶部 `API_KEY`

## 输出

- `tests/results/*.json` — 各用例 chunk 样本与拼接结果
- `tests/results/DEEPSEEK_API_FIELDS.md` — 前后端对接字段说明
- `tests/results/request_examples.json` — 请求体示例

## 测试用例

| 用例 | 说明 |
|------|------|
| `chat_plain` | deepseek-chat 普通流式 |
| `chat_thinking_enabled` | deepseek-chat + thinking.enabled |
| `reasoner_official` | deepseek-reasoner 官方示例问题 |
| `reasoner_turn1/turn2` | 多轮对话 |
| `non_stream_*` | 非流式 message 字段对比 |
