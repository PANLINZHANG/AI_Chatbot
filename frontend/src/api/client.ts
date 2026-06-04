import type { Conversation, Model } from "../types";

export interface HealthResponse {
  status: string;
  message: string;
  api_key_configured?: boolean;
}

export interface ConversationDetail extends Conversation {
  messages: {
    id: string;
    role: "user" | "assistant";
    content: string;
    reasoning_content?: string;
    created_at: string;
  }[];
}

export async function healthCheck(): Promise<{
  ok: boolean;
  apiKeyConfigured: boolean;
}> {
  try {
    const res = await fetch("/api/health");
    if (!res.ok) return { ok: false, apiKeyConfigured: false };
    const data: HealthResponse = await res.json();
    return {
      ok: true,
      apiKeyConfigured: Boolean(data.api_key_configured),
    };
  } catch {
    return { ok: false, apiKeyConfigured: false };
  }
}

export async function fetchModels(): Promise<Model[]> {
  const res = await fetch("/api/models");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchConversations(): Promise<Conversation[]> {
  const res = await fetch("/api/conversations");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function createConversation(
  model: string,
  title = "新对话",
): Promise<Conversation> {
  const res = await fetch("/api/conversations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, title }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchConversation(
  id: string,
): Promise<ConversationDetail> {
  const res = await fetch(`/api/conversations/${id}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function deleteConversationApi(id: string): Promise<void> {
  const res = await fetch(`/api/conversations/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

export async function updateConversationTitle(
  id: string,
  title: string,
): Promise<Conversation> {
  const res = await fetch(`/api/conversations/${id}/title`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function* fetchStream(
  conversationId: string,
  messages: { role: string; content: string }[],
  model: string,
  signal?: AbortSignal,
): AsyncGenerator<{ type: string; content?: string }> {
  const response = await fetch("/api/chat/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      conversation_id: conversationId,
      messages,
      model: model || "deepseek-chat",
    }),
    signal,
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const err = await response.json();
      detail = err.detail || err.message || detail;
    } catch {
      // ignore
    }
    throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data: ")) continue;
      const data = trimmed.slice(6);
      if (data === "[DONE]") return;
      try {
        yield JSON.parse(data);
      } catch {
        // skip malformed JSON
      }
    }
  }
}
