export const CHAT_MODEL = "deepseek-chat";
export const REASONER_MODEL = "deepseek-reasoner";
export const DISPLAY_MODEL_NAME = "DeepSeek Chat";

export function resolveApiModel(reasoningEnabled: boolean): string {
  return reasoningEnabled ? REASONER_MODEL : CHAT_MODEL;
}

export function isReasoningModel(model: string): boolean {
  return model === REASONER_MODEL;
}
