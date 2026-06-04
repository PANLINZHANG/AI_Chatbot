import { useState, useCallback, useRef, useEffect } from "react";
import { Copy, Check } from "lucide-react";
import hljs from "highlight.js";

interface Props {
  language: string;
  children: string;
}

export default function CodeBlock({ language, children }: Props) {
  const [copied, setCopied] = useState(false);
  const codeRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (codeRef.current) {
      hljs.highlightElement(codeRef.current);
    }
  }, [children, language]);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [children]);

  return (
    <div className="rounded-xl overflow-hidden my-3 border border-cyan-500/20 shadow-[0_0_20px_rgba(34,211,238,0.05)]">
      <div className="flex items-center justify-between bg-slate-900/80 px-4 py-2 text-xs border-b border-cyan-500/10">
        <span className="text-cyan-400/70 font-mono tracking-wide">
          {language || "code"}
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-zinc-500 hover:text-cyan-400 transition-colors"
        >
          {copied ? (
            <>
              <Check size={13} />
              <span>已复制</span>
            </>
          ) : (
            <>
              <Copy size={13} />
              <span>复制</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto">
        <pre className="!m-0 !rounded-none !bg-[#0a0f1e] p-4">
          <code ref={codeRef} className={`language-${language}`}>
            {children}
          </code>
        </pre>
      </div>
    </div>
  );
}
