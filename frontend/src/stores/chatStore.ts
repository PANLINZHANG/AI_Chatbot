import { create } from "zustand";
import type { Message, Conversation } from "../types";
import {
  CHAT_MODEL,
  resolveApiModel,
  isReasoningModel,
} from "../lib/models";
import {
  healthCheck,
  fetchConversations,
  fetchConversation,
  createConversation,
  deleteConversationApi,
  updateConversationTitle as updateConversationTitleApi,
} from "../api/client";

const DEFAULT_MODEL = CHAT_MODEL;

interface ChatState {
  messages: Message[];
  conversations: Conversation[];
  currentConversationId: string | null;
  isStreaming: boolean;
  reasoningEnabled: boolean;
  theme: "light" | "dark";
  sidebarOpen: boolean;
  backendConnected: boolean;
  apiKeyConfigured: boolean;
  error: string | null;
  loadingConversation: boolean;

  init: () => Promise<void>;
  loadConversations: () => Promise<void>;
  addMessage: (msg: Message) => void;
  appendToLastMessage: (
    field: "content" | "reasoning_content",
    text: string,
  ) => void;
  setLastMessageThinkingPhase: (thinking: boolean) => void;
  setStreaming: (streaming: boolean) => void;
  setError: (error: string | null) => void;
  setReasoningEnabled: (enabled: boolean) => void;
  getApiModel: () => string;
  selectConversation: (id: string) => Promise<void>;
  newConversation: () => void;
  deleteConversation: (id: string) => Promise<void>;
  ensureConversation: () => Promise<string>;
  updateConversationTitle: (id: string, title: string) => void;
  renameConversation: (id: string, title: string) => Promise<void>;
  reloadCurrentConversation: () => Promise<void>;
  toggleTheme: () => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
}

const getInitialTheme = (): "light" | "dark" => "dark";

function mapServerMessages(
  rows: {
    id: string;
    role: string;
    content: string;
    reasoning_content?: string;
  }[],
): Message[] {
  return rows.map((m) => ({
    id: m.id,
    role: m.role as "user" | "assistant",
    content: m.content,
    reasoning_content: m.reasoning_content || undefined,
  }));
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  conversations: [],
  currentConversationId: null,
  isStreaming: false,
  reasoningEnabled: false,
  theme: getInitialTheme(),
  sidebarOpen: false,
  backendConnected: false,
  apiKeyConfigured: false,
  error: null,
  loadingConversation: false,

  init: async () => {
    const { ok, apiKeyConfigured } = await healthCheck();
    set({ backendConnected: ok, apiKeyConfigured });
    if (!ok) return;

    await get().loadConversations();
    const { conversations, currentConversationId } = get();
    if (conversations.length > 0 && !currentConversationId) {
      await get().selectConversation(conversations[0].id);
    }
  },

  loadConversations: async () => {
    try {
      const conversations = await fetchConversations();
      set({ conversations });
    } catch {
      set({ conversations: [] });
    }
  },

  addMessage: (msg: Message) =>
    set((s) => ({ messages: [...s.messages, msg], error: null })),

  appendToLastMessage: (field, text) =>
    set((s) => {
      const msgs = [...s.messages];
      const last = msgs[msgs.length - 1];
      if (last && last.role === "assistant") {
        const prev = (last[field] as string) || "";
        msgs[msgs.length - 1] = { ...last, [field]: prev + text };
      }
      return { messages: msgs };
    }),

  setLastMessageThinkingPhase: (thinking) =>
    set((s) => {
      const msgs = [...s.messages];
      const last = msgs[msgs.length - 1];
      if (last?.role === "assistant") {
        msgs[msgs.length - 1] = { ...last, isThinkingPhase: thinking };
      }
      return { messages: msgs };
    }),

  setStreaming: (streaming) =>
    set((s) => {
      if (!streaming) {
        const msgs = s.messages.map((m) =>
          m.isStreaming
            ? { ...m, isStreaming: false, isThinkingPhase: false }
            : m,
        );
        return { isStreaming: false, messages: msgs };
      }
      return { isStreaming: streaming };
    }),

  setError: (error) => set({ error }),

  setReasoningEnabled: (enabled) => set({ reasoningEnabled: enabled }),

  getApiModel: () => resolveApiModel(get().reasoningEnabled),

  ensureConversation: async () => {
    const existing = get().currentConversationId;
    if (existing) return existing;

    const conv = await createConversation(get().getApiModel());
    set((s) => ({
      currentConversationId: conv.id,
      conversations: [conv, ...s.conversations],
    }));
    return conv.id;
  },

  selectConversation: async (id: string) => {
    if (get().isStreaming) return;
    set({ loadingConversation: true, error: null });
    try {
      const detail = await fetchConversation(id);
      set({
        currentConversationId: detail.id,
        messages: mapServerMessages(detail.messages),
        reasoningEnabled: isReasoningModel(detail.model || DEFAULT_MODEL),
        loadingConversation: false,
      });
      if (window.innerWidth < 768) {
        set({ sidebarOpen: false });
      }
    } catch {
      set({ loadingConversation: false, error: "加载会话失败" });
    }
  },

  newConversation: () => {
    if (get().isStreaming) return;
    set({
      messages: [],
      currentConversationId: null,
      error: null,
      reasoningEnabled: false,
    });
    if (window.innerWidth < 768) {
      set({ sidebarOpen: false });
    }
  },

  deleteConversation: async (id: string) => {
    if (get().isStreaming) return;
    try {
      await deleteConversationApi(id);
      const wasCurrent = get().currentConversationId === id;
      await get().loadConversations();
      const remaining = get().conversations;
      if (wasCurrent) {
        if (remaining.length > 0) {
          await get().selectConversation(remaining[0].id);
        } else {
          get().newConversation();
        }
      }
    } catch {
      set({ error: "删除会话失败" });
    }
  },

  updateConversationTitle: (id, title) =>
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === id ? { ...c, title } : c,
      ),
    })),

  renameConversation: async (id, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    try {
      const updated = await updateConversationTitleApi(id, trimmed);
      set((s) => ({
        conversations: s.conversations.map((c) =>
          c.id === id ? { ...c, title: updated.title } : c,
        ),
      }));
    } catch {
      set({ error: "重命名失败" });
    }
  },

  reloadCurrentConversation: async () => {
    const id = get().currentConversationId;
    if (!id || get().isStreaming) return;
    try {
      const detail = await fetchConversation(id);
      set({
        messages: mapServerMessages(detail.messages),
        reasoningEnabled: isReasoningModel(detail.model || DEFAULT_MODEL),
      });
    } catch {
      // keep local state
    }
  },

  toggleTheme: () => {
    const next = get().theme === "light" ? "dark" : "light";
    localStorage.setItem("theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
    set({ theme: next });
  },

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open: boolean) => set({ sidebarOpen: open }),
}));
