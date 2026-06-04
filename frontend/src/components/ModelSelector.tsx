import { Cpu, Brain } from "lucide-react";
import { useChatStore } from "../stores/chatStore";
import { DISPLAY_MODEL_NAME } from "../lib/models";

export default function ModelSelector() {
  const reasoningEnabled = useChatStore((s) => s.reasoningEnabled);
  const setReasoningEnabled = useChatStore((s) => s.setReasoningEnabled);
  const isStreaming = useChatStore((s) => s.isStreaming);

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm border border-blue-500/20 bg-blue-500/8 text-blue-200/90">
        <Cpu size={14} className="text-blue-400" />
        <span className="font-medium">{DISPLAY_MODEL_NAME}</span>
      </div>

      <button
        type="button"
        disabled={isStreaming}
        onClick={() => setReasoningEnabled(!reasoningEnabled)}
        title={reasoningEnabled ? "当前：推理模式，点击切换为对话模式" : "当前：对话模式，点击切换为推理模式"}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm border transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
          reasoningEnabled
            ? "border-violet-500/40 bg-violet-500/15 text-violet-200 shadow-[0_0_16px_rgba(139,92,246,0.15)]"
            : "border-blue-500/20 bg-blue-500/8 text-zinc-400 hover:border-blue-500/30 hover:text-blue-200"
        }`}
      >
        <Brain
          size={14}
          className={reasoningEnabled ? "text-violet-400" : "text-zinc-500"}
        />
        <span className="font-medium">
          {reasoningEnabled ? "推理模式" : "对话模式"}
        </span>
        <span
          className={`relative w-8 h-4 rounded-full transition-colors ${
            reasoningEnabled ? "bg-violet-500/60" : "bg-zinc-600/60"
          }`}
        >
          <span
            className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform ${
              reasoningEnabled ? "translate-x-4" : "translate-x-0.5"
            }`}
          />
        </span>
      </button>
    </div>
  );
}
