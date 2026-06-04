import { useState, useEffect } from "react";
import { ChevronDown, ChevronUp, Brain, Activity } from "lucide-react";

interface Props {
  content: string;
  isStreaming?: boolean;
  isThinkingPhase?: boolean;
}

export default function ThinkingBlock({
  content,
  isStreaming,
  isThinkingPhase,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [userToggled, setUserToggled] = useState(false);

  useEffect(() => {
    if (userToggled) return;
    if (isStreaming && isThinkingPhase) {
      setExpanded(true);
    } else if (isStreaming && !isThinkingPhase) {
      setExpanded(false);
    } else if (!isStreaming) {
      setExpanded(false);
    }
  }, [isStreaming, isThinkingPhase, userToggled]);

  if (!content && !isThinkingPhase) return null;

  return (
    <div className="mb-3 rounded-xl overflow-hidden border border-violet-500/25 bg-violet-500/5 backdrop-blur-sm">
      <button
        type="button"
        onClick={() => {
          setUserToggled(true);
          setExpanded((e) => !e);
        }}
        className="flex items-center justify-between w-full px-4 py-2.5 text-sm text-violet-300 hover:bg-violet-500/10 transition-colors"
      >
        <span className="flex items-center gap-2">
          {isStreaming && isThinkingPhase ? (
            <Activity size={14} className="text-cyan-400 animate-pulse" />
          ) : (
            <Brain size={14} className="text-violet-400" />
          )}
          {isStreaming && isThinkingPhase ? (
            <span className="flex items-center gap-1 text-cyan-300">
              神经网络推理中
              <span className="inline-flex gap-0.5">
                <span className="w-1 h-1 rounded-full bg-cyan-400 animate-bounce [animation-delay:0ms]" />
                <span className="w-1 h-1 rounded-full bg-cyan-400 animate-bounce [animation-delay:150ms]" />
                <span className="w-1 h-1 rounded-full bg-cyan-400 animate-bounce [animation-delay:300ms]" />
              </span>
            </span>
          ) : (
            "思考过程 · 点击展开"
          )}
        </span>
        {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>
      <div
        className={`transition-all duration-300 ease-in-out overflow-hidden ${
          expanded ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="px-4 pb-3 text-sm text-zinc-400 whitespace-pre-wrap leading-relaxed overflow-y-auto max-h-80 border-t border-violet-500/15 font-mono text-[13px]">
          {content || (isThinkingPhase ? "..." : "")}
        </div>
      </div>
    </div>
  );
}
