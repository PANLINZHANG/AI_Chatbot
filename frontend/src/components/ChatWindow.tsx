import { useEffect, useRef } from "react";
import { Sparkles, ArrowRight } from "lucide-react";
import { useChatStore } from "../stores/chatStore";
import { useChat } from "../hooks/useChat";
import MessageBubble from "./MessageBubble";

const EXAMPLES = [
  "解释一下量子计算的基本原理",
  "用 Python 写一个冒泡排序算法",
  "帮我写一封求职邮件",
  "JavaScript 的闭包是什么？",
];

export default function ChatWindow() {
  const messages = useChatStore((s) => s.messages);
  const { sendMessage } = useChat();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 overflow-y-auto">
        <div className="text-center w-full max-w-xl space-y-8">
          <div className="relative mx-auto w-20 h-20 animate-float">
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-cyan-400/30 to-violet-500/30 blur-xl" />
            <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center animate-pulse-glow border border-white/10">
              <Sparkles size={32} className="text-white" />
            </div>
          </div>

          <div>
            <h2 className="text-3xl font-bold glow-text tracking-tight">
              有什么可以帮你的？
            </h2>
            <p className="mt-3 text-sm text-zinc-500 leading-relaxed">
              接入 DeepSeek 神经网络 · 支持推理与对话双模式
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                onClick={() => sendMessage(ex)}
                className="group glass-card flex items-center gap-3 text-sm px-4 py-3.5 rounded-xl text-zinc-300 hover:text-cyan-200 hover:border-cyan-500/30 transition-all duration-300 text-left"
              >
                <span className="flex-1 leading-snug">{ex}</span>
                <ArrowRight
                  size={14}
                  className="flex-shrink-0 text-cyan-500/0 group-hover:text-cyan-400 transition-all group-hover:translate-x-0.5"
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto py-6 px-2">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} />
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
