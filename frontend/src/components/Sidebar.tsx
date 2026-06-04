import { useState, useRef, useEffect } from "react";
import { Plus, Trash2, MessageSquare, Loader2, Zap } from "lucide-react";
import { useChatStore } from "../stores/chatStore";

function ConversationItem({
  title,
  isActive,
  isStreaming,
  onSelect,
  onDelete,
  onRename,
}: {
  title: string;
  isActive: boolean;
  isStreaming: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onRename: (title: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(title);
  }, [title]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const commitRename = () => {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed && trimmed !== title) {
      onRename(trimmed);
    } else {
      setDraft(title);
    }
  };

  return (
    <div
      onClick={() => !isStreaming && !editing && onSelect()}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (!isStreaming) setEditing(true);
      }}
      className={`group flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer transition-all duration-200 ${
        isActive
          ? "conv-active text-blue-200"
          : "text-zinc-500 hover:text-zinc-300 hover:bg-white/5 border border-transparent"
      } ${isStreaming ? "pointer-events-none opacity-50" : ""}`}
    >
      <MessageSquare
        size={14}
        className={`flex-shrink-0 ${isActive ? "text-cyan-400" : "opacity-40"}`}
      />
      {editing ? (
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitRename}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitRename();
            if (e.key === "Escape") {
              setDraft(title);
              setEditing(false);
            }
          }}
          onClick={(e) => e.stopPropagation()}
          className="flex-1 min-w-0 text-sm bg-slate-900/80 border border-cyan-500/40 rounded-lg px-2 py-0.5 outline-none text-cyan-100"
        />
      ) : (
        <span className="flex-1 text-sm truncate" title="双击可重命名">
          {title}
        </span>
      )}
      {!editing && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="flex-shrink-0 opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-red-500/20 transition-all"
        >
          <Trash2 size={13} className="text-zinc-500 hover:text-red-400" />
        </button>
      )}
    </div>
  );
}

export default function Sidebar() {
  const conversations = useChatStore((s) => s.conversations);
  const currentId = useChatStore((s) => s.currentConversationId);
  const selectConversation = useChatStore((s) => s.selectConversation);
  const newConversation = useChatStore((s) => s.newConversation);
  const deleteConversation = useChatStore((s) => s.deleteConversation);
  const renameConversation = useChatStore((s) => s.renameConversation);
  const isStreaming = useChatStore((s) => s.isStreaming);
  const loadingConversation = useChatStore((s) => s.loadingConversation);

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-cyan-500/10">
        <button
          onClick={newConversation}
          disabled={isStreaming}
          className="btn-new-chat flex items-center gap-2 w-full px-4 py-2.5 rounded-xl text-sm text-blue-200 font-medium disabled:opacity-40"
        >
          <Plus size={16} className="text-cyan-400" />
          <span>新建会话</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {loadingConversation && (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-cyan-400/60">
            <Loader2 size={15} className="animate-spin" />
            加载中...
          </div>
        )}
        {!loadingConversation && conversations.length === 0 && (
          <div className="px-3 py-10 text-center">
            <div className="w-10 h-10 mx-auto mb-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
              <Zap size={18} className="text-cyan-400/60" />
            </div>
            <p className="text-sm text-zinc-500">暂无会话记录</p>
            <p className="mt-1 text-xs text-zinc-600">发送消息后将自动保存</p>
          </div>
        )}
        {conversations.map((conv) => (
          <ConversationItem
            key={conv.id}
            title={conv.title}
            isActive={conv.id === currentId}
            isStreaming={isStreaming}
            onSelect={() => selectConversation(conv.id)}
            onDelete={() => deleteConversation(conv.id)}
            onRename={(title) => renameConversation(conv.id, title)}
          />
        ))}
      </div>

      <div className="p-4 border-t border-cyan-500/10">
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-600 tracking-wider">
          <span className="w-1 h-1 rounded-full bg-cyan-500/50" />
          POWERED BY DEEPSEEK
          <span className="w-1 h-1 rounded-full bg-violet-500/50" />
        </div>
      </div>
    </div>
  );
}
