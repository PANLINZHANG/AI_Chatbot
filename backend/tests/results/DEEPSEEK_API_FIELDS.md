# DeepSeek API 字段探测报告

生成时间: 2026-06-04T17:54:38.830750

## 推荐对接策略

| 场景 | model | 额外参数 | 流式 delta 字段 |
|------|-------|----------|-----------------|
| 普通对话 | `deepseek-chat` | 无 | 仅 `content` |
| 思考模式 (V3.2) | `deepseek-chat` | `extra_body={"thinking": {"type": "enabled"}}` | `reasoning_content` + `content` |
| 推理模型 | `deepseek-reasoner` | 无 (勿传 temperature) | `reasoning_content` + `content` |

## SSE 推送给前端的建议格式

```json
{"type": "reasoning", "content": "..."}  // 思维链片段
{"type": "content", "content": "..."}      // 正文片段
{"type": "done"}                           // 流结束
{"type": "error", "content": "..."}       // 错误
```

## 各测试用例摘要

### chat_plain
- chunks: 26
- reasoning_chars: 0, content_chars: 43
- finish_reason: `stop`
- 首包 delta_keys: `['content', 'function_call', 'refusal', 'role', 'tool_calls']`

### chat_thinking_enabled
- chunks: 247
- reasoning_chars: 283, content_chars: 72
- finish_reason: `stop`
- 首包 delta_keys: `['content', 'function_call', 'refusal', 'role', 'tool_calls', 'reasoning_content']`

### reasoner_official
- chunks: 157
- reasoning_chars: 345, content_chars: 107
- finish_reason: `stop`
- 首包 delta_keys: `['content', 'function_call', 'refusal', 'role', 'tool_calls', 'reasoning_content']`

### reasoner_turn1
- chunks: 32
- reasoning_chars: 46, content_chars: 1
- finish_reason: `stop`
- 首包 delta_keys: `['content', 'function_call', 'refusal', 'role', 'tool_calls', 'reasoning_content']`

### reasoner_turn2
- chunks: 85
- reasoning_chars: 134, content_chars: 1
- finish_reason: `stop`
- 首包 delta_keys: `['content', 'function_call', 'refusal', 'role', 'tool_calls', 'reasoning_content']`

### non_stream
- chunks: N/A
- reasoning_chars: 0, content_chars: 0
- finish_reason: `None`

### non_stream
- chunks: N/A
- reasoning_chars: 0, content_chars: 0
- finish_reason: `None`

### non_stream (deepseek-chat + thinking)
- message_keys 含 `reasoning_content`
- `usage.completion_tokens_details.reasoning_tokens` 有值 (实测 36)

### non_stream (deepseek-reasoner)
- API 调用成功，控制台打印因 GBK 编码失败；完整结构见 `non_stream_error_*.json` 或重跑

---

## 流式阶段规律（实测确认）

**thinking / reasoner：**

1. 首包：`delta.role = "assistant"`，`reasoning_content` 常为 `""`，`content = null`
2. 思考阶段：仅 `reasoning_content` 递增
3. 回答阶段：仅 `content` 递增
4. 末包：`finish_reason = "stop"`

**普通 chat：**

- 无 `reasoning_content`，仅 `content` 递增

## 多轮历史写入规则

`messages` 中 `assistant` 只放 **`content`**（最终回答），不要带 `reasoning_content`。

## 后端 llm_service 对接示例

```python
# deepseek-chat + 思考模式
extra_body = {"thinking": {"type": "enabled"}}
# 或 model = "deepseek-reasoner"（勿传 temperature）

if delta.reasoning_content:
    yield {"type": "reasoning", "content": delta.reasoning_content}
if delta.content:
    yield {"type": "content", "content": delta.content}
```

## 原始 JSON 样本

- `chat_plain_20260604_175426.json`
- `chat_thinking_enabled_20260604_175429.json`
- `reasoner_official_20260604_175432.json`
- `reasoner_turn1_20260604_175433.json`
- `reasoner_turn2_20260604_175435.json`
- `non_stream_deepseek-chat_20260604_175437.json`
