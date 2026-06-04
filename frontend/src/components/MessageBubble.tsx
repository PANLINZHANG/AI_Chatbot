import { useState, useCallback, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { User, Bot, Copy, Check } from "lucide-react";
import type { Message } from "../types";
import CodeBlock from "./CodeBlock";
import ThinkingBlock from "./ThinkingBlock";

interface Props {
  message: Message;
}

function extractText(node: ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (!node) return "";
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (typeof node === "object" && "props" in node) {
    const props = (node as { props: { children?: ReactNode } }).props;
    return extractText(props.children);
  }
  return "";
}

export default function MessageBubble({ message }: Props) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [message.content]);

  if (isUser) {
    return (
      <div className="flex justify-end gap-3 px-4 py-3">
        <div className="max-w-[75%] user-bubble rounded-2xl rounded-tr-md px-4 py-3 text-white whitespace-pre-wrap text-[15px] leading-relaxed">
          {message.content}
        </div>
        <div className="flex-shrink-0 w-9 h-9 rounded-xl user-avatar flex items-center justify-center">
          <User size={16} className="text-white" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3 px-4 py-3 group">
      <div className="flex-shrink-0 w-9 h-9 rounded-xl assistant-avatar flex items-center justify-center">
        <Bot size={16} className="text-cyan-300" />
      </div>
      <div className="min-w-0 flex-1 max-w-[85%]">
        {(message.reasoning_content || message.isThinkingPhase) && (
          <ThinkingBlock
            content={message.reasoning_content || ""}
            isStreaming={message.isStreaming}
            isThinkingPhase={Boolean(message.isThinkingPhase)}
          />
        )}
        <div className="glass-card rounded-2xl rounded-tl-md px-4 py-3 prose prose-zinc dark:prose-invert prose-sm max-w-none text-[15px] leading-relaxed text-zinc-300">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              pre({ children }) {
                return <>{children}</>;
              },
              code({ className, children }) {
                const match = /language-(\w+)/.exec(className || "");
                if (match) {
                  const codeStr = extractText(children).replace(/\n$/, "");
                  return <CodeBlock language={match[1]}>{codeStr}</CodeBlock>;
                }
                return (
                  <code className="bg-cyan-500/10 text-cyan-300 px-1.5 py-0.5 rounded text-sm font-mono not-prose border border-cyan-500/20">
                    {children}
                  </code>
                );
              },
              table({ children }) {
                return (
                  <div className="overflow-x-auto my-3">
                    <table className="border-collapse border border-cyan-500/20 text-sm w-full">
                      {children}
                    </table>
                  </div>
                );
              },
              th({ children }) {
                return (
                  <th className="border border-cyan-500/20 bg-cyan-500/10 px-3 py-1.5 text-left font-medium text-cyan-200">
                    {children}
                  </th>
                );
              },
              td({ children }) {
                return (
                  <td className="border border-cyan-500/20 px-3 py-1.5">
                    {children}
                  </td>
                );
              },
            }}
          >
            {message.content}
          </ReactMarkdown>
          {message.isStreaming && (
            <span className="inline-block w-0.5 h-5 ml-0.5 bg-cyan-400 animate-pulse rounded-full" />
          )}
        </div>
        <div className="mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity pl-1">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 text-xs text-zinc-600 hover:text-cyan-400 transition-colors"
          >
            {copied ? (
              <>
                <Check size={12} /> 已复制
              </>
            ) : (
              <>
                <Copy size={12} /> 复制
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
