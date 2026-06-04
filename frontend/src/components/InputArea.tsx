import { useState, useRef, useCallback, useEffect } from "react";
import { SendHorizontal, Square } from "lucide-react";
import { useChatStore } from "../stores/chatStore";
import { useChat } from "../hooks/useChat";

export default function InputArea() {
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isStreaming = useChatStore((s) => s.isStreaming);
  const { sendMessage, stopGeneration } = useChat();

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 150) + "px";
  }, []);

  useEffect(() => {
    adjustHeight();
  }, [text, adjustHeight]);

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;
    sendMessage(trimmed);
    setText("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }, [text, isStreaming, sendMessage]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="glass-input px-4 py-4">
      <div className="max-w-3xl mx-auto">
        <div className="glow-border flex items-end gap-3 rounded-2xl glass-card px-4 py-3">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入消息... Enter 发送 · Shift+Enter 换行"
            rows={1}
            className="flex-1 resize-none bg-transparent text-[15px] text-zinc-200 placeholder-zinc-500 focus:outline-none leading-relaxed"
          />
          {isStreaming ? (
            <button
              onClick={stopGeneration}
              className="flex-shrink-0 w-10 h-10 rounded-xl bg-red-500/80 hover:bg-red-500 border border-red-400/30 flex items-center justify-center transition-all hover:shadow-[0_0_16px_rgba(239,68,68,0.4)]"
            >
              <Square size={15} className="text-white" fill="white" />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!text.trim()}
              className="btn-cyber flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-30 disabled:transform-none"
            >
              <SendHorizontal size={17} className="text-white" />
            </button>
          )}
        </div>
        <p className="text-center text-[11px] text-zinc-600 mt-2 tracking-wide">
          AI 生成内容仅供参考 · 请核实重要信息
        </p>
      </div>
    </div>
  );
}
