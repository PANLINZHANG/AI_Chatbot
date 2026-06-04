import { useRef, useCallback } from "react";
import { useChatStore } from "../stores/chatStore";
import { fetchStream } from "../api/client";

function buildApiMessages(
  messages: ReturnType<typeof useChatStore.getState>["messages"],
) {
  return messages
    .filter(
      (m) =>
        !m.isStreaming &&
        m.content.trim() &&
        (m.role === "user" || m.role === "assistant"),
    )
    .map((m) => ({ role: m.role, content: m.content }));
}

export function useChat() {
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(async (text: string) => {
    const store = useChatStore.getState();
    if (store.isStreaming || !text.trim()) return;
    if (!store.backendConnected) {
      store.setError("后端未连接，请先启动后端服务");
      return;
    }
    if (!store.apiKeyConfigured) {
      store.setError("未配置 API Key，请在 backend/.env 设置 DEEPSEEK_API_KEY");
      return;
    }

    let conversationId: string;
    try {
      conversationId = await store.ensureConversation();
    } catch {
      store.setError("创建会话失败");
      return;
    }

    const isReasoner = store.reasoningEnabled;

    store.addMessage({
      id: crypto.randomUUID(),
      role: "user",
      content: text.trim(),
    });

    store.addMessage({
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      reasoning_content: "",
      isStreaming: true,
      isThinkingPhase: isReasoner,
    });
    store.setStreaming(true);
    store.setError(null);

    const historyForApi = buildApiMessages(useChatStore.getState().messages);
    const model = store.getApiModel();

    abortRef.current = new AbortController();

    try {
      for await (const chunk of fetchStream(
        conversationId,
        historyForApi,
        model,
        abortRef.current.signal,
      )) {
        if (chunk.type === "reasoning" && chunk.content) {
          useChatStore.getState().setLastMessageThinkingPhase(true);
          useChatStore
            .getState()
            .appendToLastMessage("reasoning_content", chunk.content);
        } else if (chunk.type === "content" && chunk.content) {
          useChatStore.getState().setLastMessageThinkingPhase(false);
          useChatStore.getState().appendToLastMessage("content", chunk.content);
        } else if (chunk.type === "title_updated" && chunk.content) {
          useChatStore
            .getState()
            .updateConversationTitle(conversationId, chunk.content);
        } else if (chunk.type === "error") {
          useChatStore.getState().setError(chunk.content || "未知错误");
          break;
        } else if (chunk.type === "done") {
          break;
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== "AbortError") {
        useChatStore.getState().setError(err.message);
      }
    } finally {
      useChatStore.getState().setStreaming(false);
      abortRef.current = null;

      await useChatStore.getState().loadConversations();
      await useChatStore.getState().reloadCurrentConversation();

      const msgs = useChatStore.getState().messages;
      const last = msgs[msgs.length - 1];
      if (
        last?.role === "assistant" &&
        !last.content &&
        !last.reasoning_content
      ) {
        useChatStore.setState({ messages: msgs.slice(0, -1) });
      }
    }
  }, []);

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
    useChatStore.getState().setStreaming(false);
  }, []);

  return { sendMessage, stopGeneration };
}
