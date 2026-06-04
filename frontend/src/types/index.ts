export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  reasoning_content?: string;
  isStreaming?: boolean;
  /** 流式阶段：是否仍在输出思维链 */
  isThinkingPhase?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  model: string;
  created_at: string;
  updated_at: string;
}

export interface Model {
  id: string;
  name: string;
  description: string;
}
