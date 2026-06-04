"""
DeepSeek API 接口探测脚本
用途: 记录流式/非流式响应的字段结构，供前后端 SSE 对接参考

运行: cd backend && python tests/test_deepseek_api.py
"""

import json
import sys
from datetime import datetime
from pathlib import Path

from openai import OpenAI

# API Key 仅从 backend/.env 读取，勿写入代码
import os
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
API_KEY = os.getenv("DEEPSEEK_API_KEY", "").strip()
BASE_URL = os.getenv("DEEPSEEK_BASE_URL", "https://api.deepseek.com").strip()

if not API_KEY or API_KEY == "your-api-key-here":
    print("ERROR: 请在 backend/.env 中配置 DEEPSEEK_API_KEY")
    sys.exit(1)

OUTPUT_DIR = Path(__file__).resolve().parent / "results"
OUTPUT_DIR.mkdir(exist_ok=True)

client = OpenAI(api_key=API_KEY, base_url=BASE_URL)


def save_result(name: str, data: dict):
    path = OUTPUT_DIR / f"{name}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2, default=str)
    print(f"  [saved] {path}")
    return path


def chunk_to_dict(chunk) -> dict:
    """将 OpenAI SDK chunk 转为可序列化字典，保留所有字段"""
    try:
        if hasattr(chunk, "model_dump"):
            return chunk.model_dump()
        if hasattr(chunk, "to_dict"):
            return chunk.to_dict()
    except Exception:
        pass
    return {"raw_repr": repr(chunk)}


def inspect_stream(
    label: str,
    model: str,
    messages: list,
    extra_body: dict | None = None,
    max_chunks_sample: int = 8,
) -> dict:
    """
    流式调用并采样 chunk 结构
    返回: 首包/中间包/末包样本 + 完整 reasoning/content 拼接结果
    """
    print(f"\n{'='*60}")
    print(f"TEST: {label}")
    print(f"  model={model}, extra_body={extra_body}")
    print(f"  messages={json.dumps(messages, ensure_ascii=False)}")
    print("=" * 60)

    kwargs = {
        "model": model,
        "messages": messages,
        "stream": True,
        "max_tokens": 512,
    }
    if extra_body:
        kwargs["extra_body"] = extra_body

    reasoning_parts: list[str] = []
    content_parts: list[str] = []
    chunk_samples: list[dict] = []
    chunk_index = 0
    finish_reason = None
    usage = None

    try:
        stream = client.chat.completions.create(**kwargs)
        for chunk in stream:
            chunk_index += 1
            d = chunk_to_dict(chunk)

            # 采样前 N 个 chunk + 最后一个
            if chunk_index <= max_chunks_sample or chunk_index % 20 == 0:
                delta = {}
                if d.get("choices"):
                    delta = d["choices"][0].get("delta") or {}
                chunk_samples.append(
                    {
                        "index": chunk_index,
                        "delta_keys": list(delta.keys()) if delta else [],
                        "delta": delta,
                        "choice_keys": list(d["choices"][0].keys())
                        if d.get("choices")
                        else [],
                        "chunk_top_keys": list(d.keys()),
                    }
                )

            if not d.get("choices"):
                continue
            choice = d["choices"][0]
            if choice.get("finish_reason"):
                finish_reason = choice["finish_reason"]
            delta = choice.get("delta") or {}

            # reasoning_content (Reasoner 或 thinking 模式)
            rc = delta.get("reasoning_content")
            if rc:
                reasoning_parts.append(rc)

            # content
            c = delta.get("content")
            if c:
                content_parts.append(c)

            # 部分 chunk 可能带 usage (通常在最后一包)
            if d.get("usage"):
                usage = d["usage"]

        reasoning_full = "".join(reasoning_parts)
        content_full = "".join(content_parts)

        result = {
            "label": label,
            "request": {
                "model": model,
                "extra_body": extra_body,
                "messages": messages,
            },
            "stats": {
                "total_chunks": chunk_index,
                "reasoning_char_count": len(reasoning_full),
                "content_char_count": len(content_full),
                "finish_reason": finish_reason,
            },
            "assembled": {
                "reasoning_content_preview": reasoning_full[:500]
                + ("..." if len(reasoning_full) > 500 else ""),
                "content_preview": content_full[:500]
                + ("..." if len(content_full) > 500 else ""),
            },
            "chunk_samples": chunk_samples,
            "usage": usage,
            "field_notes": {
                "delta.reasoning_content": "思维链 token，thinking/reasoner 模式出现",
                "delta.content": "最终回答 token",
                "delta.role": "通常仅在首包出现 assistant",
                "choices[0].finish_reason": "stop | length | content_filter 等，末包出现",
            },
        }

        print(f"  chunks={chunk_index}, reasoning_len={len(reasoning_full)}, content_len={len(content_full)}")
        print(f"  finish_reason={finish_reason}")
        if reasoning_full:
            print(f"  reasoning (first 120): {reasoning_full[:120]}...")
        if content_full:
            print(f"  content (first 120): {content_full[:120]}...")

        save_result(label.replace(" ", "_"), result)
        return result

    except Exception as e:
        err = {"label": label, "error": str(e), "error_type": type(e).__name__}
        print(f"  [ERROR] {e}")
        save_result(f"{label.replace(' ', '_')}_error", err)
        return err


def test_non_stream(model: str, extra_body: dict | None = None) -> dict:
    """非流式一次调用，查看完整 message 结构"""
    print(f"\n{'='*60}")
    print(f"TEST: non-stream | model={model}, extra_body={extra_body}")
    print("=" * 60)

    kwargs = {
        "model": model,
        "messages": [{"role": "user", "content": "说 hello，一句话"}],
        "max_tokens": 64,
    }
    if extra_body:
        kwargs["extra_body"] = extra_body

    try:
        resp = client.chat.completions.create(**kwargs)
        d = chunk_to_dict(resp)
        msg = {}
        if d.get("choices"):
            msg = d["choices"][0].get("message") or {}

        result = {
            "label": "non_stream",
            "request": {"model": model, "extra_body": extra_body},
            "response_top_keys": list(d.keys()),
            "message_keys": list(msg.keys()),
            "message": msg,
            "usage": d.get("usage"),
            "finish_reason": d["choices"][0].get("finish_reason")
            if d.get("choices")
            else None,
        }
        print(f"  message_keys={list(msg.keys())}")
        print(f"  has reasoning_content={bool(msg.get('reasoning_content'))}")
        try:
            print(f"  content={msg.get('content', '')[:80]}")
        except UnicodeEncodeError:
            print("  content=(contains unicode, see saved json)")
        save_result(f"non_stream_{model}", result)
        return result
    except Exception as e:
        print(f"  [ERROR] {e}")
        save_result("non_stream_error", {"error": str(e)})
        return {"error": str(e)}


def write_summary_doc(results: list[dict]):
    """生成 Markdown 对接文档"""
    doc_path = OUTPUT_DIR / "DEEPSEEK_API_FIELDS.md"
    lines = [
        "# DeepSeek API 字段探测报告",
        "",
        f"生成时间: {datetime.now().isoformat()}",
        "",
        "## 推荐对接策略",
        "",
        "| 场景 | model | 额外参数 | 流式 delta 字段 |",
        "|------|-------|----------|-----------------|",
        "| 普通对话 | `deepseek-chat` | 无 | 仅 `content` |",
        "| 思考模式 (V3.2) | `deepseek-chat` | `extra_body={\"thinking\": {\"type\": \"enabled\"}}` | `reasoning_content` + `content` |",
        "| 推理模型 | `deepseek-reasoner` | 无 (勿传 temperature) | `reasoning_content` + `content` |",
        "",
        "## SSE 推送给前端的建议格式",
        "",
        "```json",
        '{"type": "reasoning", "content": "..."}  // 思维链片段',
        '{"type": "content", "content": "..."}      // 正文片段',
        '{"type": "done"}                           // 流结束',
        '{"type": "error", "content": "..."}       // 错误',
        "```",
        "",
        "## 各测试用例摘要",
        "",
    ]
    for r in results:
        if "error" in r and "stats" not in r:
            lines.append(f"### {r.get('label', '?')} — 失败")
            lines.append(f"- error: `{r['error']}`")
            lines.append("")
            continue
        label = r.get("label", "?")
        stats = r.get("stats", {})
        lines.append(f"### {label}")
        lines.append(f"- chunks: {stats.get('total_chunks', 'N/A')}")
        lines.append(
            f"- reasoning_chars: {stats.get('reasoning_char_count', 0)}, "
            f"content_chars: {stats.get('content_char_count', 0)}"
        )
        lines.append(f"- finish_reason: `{stats.get('finish_reason')}`")
        samples = r.get("chunk_samples", [])
        if samples:
            first = samples[0]
            lines.append(
                f"- 首包 delta_keys: `{first.get('delta_keys', [])}`"
            )
        lines.append("")

    doc_path.write_text("\n".join(lines), encoding="utf-8")
    print(f"\n[doc] {doc_path}")


def main():
    results = []

    # 1) deepseek-chat 普通对话 (无 thinking)
    results.append(
        inspect_stream(
            "chat_plain",
            model="deepseek-chat",
            messages=[{"role": "user", "content": "用一句话介绍你自己"}],
        )
    )

    # 2) deepseek-chat + thinking enabled (V3.2 混合推理)
    results.append(
        inspect_stream(
            "chat_thinking_enabled",
            model="deepseek-chat",
            messages=[
                {"role": "user", "content": "9.11 和 9.8 哪个大？简要说明"}
            ],
            extra_body={"thinking": {"type": "enabled"}},
        )
    )

    # 3) deepseek-reasoner 官方推理模型
    results.append(
        inspect_stream(
            "reasoner_official",
            model="deepseek-reasoner",
            messages=[
                {"role": "user", "content": "9.11 and 9.8, which is greater?"}
            ],
        )
    )

    # 4) 多轮对话 (reasoner Turn 2 模拟)
    messages_turn1 = [
        {"role": "user", "content": "1+1等于几？只回答数字"}
    ]
    r1 = inspect_stream(
        "reasoner_turn1",
        model="deepseek-reasoner",
        messages=messages_turn1,
        max_chunks_sample=5,
    )
    results.append(r1)

    # 若 Turn1 有 content，构造 Turn2
    if r1.get("assembled", {}).get("content_preview"):
        # 用简短模拟 assistant 回复做第二轮
        messages_turn2 = messages_turn1 + [
            {"role": "assistant", "content": "2"},
            {
                "role": "user",
                "content": "How many Rs are in the word 'strawberry'?",
            },
        ]
        results.append(
            inspect_stream(
                "reasoner_turn2",
                model="deepseek-reasoner",
                messages=messages_turn2,
                max_chunks_sample=5,
            )
        )

    # 5) 非流式对比 message 字段
    results.append(test_non_stream("deepseek-chat"))
    results.append(
        test_non_stream(
            "deepseek-chat",
            extra_body={"thinking": {"type": "enabled"}},
        )
    )
    results.append(test_non_stream("deepseek-reasoner"))

    write_summary_doc(results)
    print("\n全部测试完成。结果目录:", OUTPUT_DIR)


if __name__ == "__main__":
    main()
