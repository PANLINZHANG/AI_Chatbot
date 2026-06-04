import { useEffect } from "react";
import { Menu, X, WifiOff, Sparkles } from "lucide-react";
import { useChatStore } from "./stores/chatStore";
import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";
import InputArea from "./components/InputArea";
import ModelSelector from "./components/ModelSelector";
import ParticleBackground from "./components/ParticleBackground";

export default function App() {
  const sidebarOpen = useChatStore((s) => s.sidebarOpen);
  const toggleSidebar = useChatStore((s) => s.toggleSidebar);
  const setSidebarOpen = useChatStore((s) => s.setSidebarOpen);
  const backendConnected = useChatStore((s) => s.backendConnected);
  const apiKeyConfigured = useChatStore((s) => s.apiKeyConfigured);
  const error = useChatStore((s) => s.error);
  const init = useChatStore((s) => s.init);

  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  useEffect(() => {
    init();
  }, [init]);

  return (
    <div className="relative h-screen overflow-hidden app-bg text-zinc-100">
      <ParticleBackground />
      <div className="absolute inset-0 grid-overlay pointer-events-none z-[1]" />

      <div className="relative z-10 h-full flex">
        {/* Desktop Sidebar */}
        <aside className="hidden md:block w-[272px] flex-shrink-0 glass-sidebar">
          <Sidebar />
        </aside>

        {/* Mobile Sidebar Overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 md:hidden">
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="relative w-[288px] h-full glass-sidebar shadow-2xl">
              <button
                onClick={() => setSidebarOpen(false)}
                className="absolute top-3 right-3 z-50 p-1.5 rounded-lg hover:bg-cyan-500/10 border border-cyan-500/20 transition-colors"
              >
                <X size={18} className="text-cyan-300/70" />
              </button>
              <Sidebar />
            </aside>
          </div>
        )}

        {/* Main Area */}
        <main className="flex-1 flex flex-col min-w-0">
          <header className="glass-header flex items-center justify-between px-5 py-3.5">
            <div className="flex items-center gap-3">
              <button
                onClick={toggleSidebar}
                className="md:hidden p-2 rounded-xl border border-cyan-500/20 hover:bg-cyan-500/10 transition-colors"
              >
                <Menu size={20} className="text-cyan-300/80" />
              </button>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-violet-500 flex items-center justify-center animate-pulse-glow">
                  <Sparkles size={16} className="text-white" />
                </div>
                <div>
                  <h1 className="text-base font-semibold tracking-wide glow-text">
                    AI Nexus
                  </h1>
                  <p className="text-[10px] text-cyan-400/50 tracking-widest uppercase hidden sm:block">
                    Neural Interface
                  </p>
                </div>
              </div>
              <ModelSelector />
            </div>
            <div className="flex items-center gap-2">
              {!backendConnected ? (
                <div className="flex items-center gap-1.5 text-xs text-red-400 px-2.5 py-1 rounded-full border border-red-500/30 bg-red-500/10">
                  <WifiOff size={13} />
                  <span className="hidden sm:inline">后端未连接</span>
                </div>
              ) : !apiKeyConfigured ? (
                <div className="flex items-center gap-1.5 text-xs text-amber-400 px-2.5 py-1 rounded-full border border-amber-500/30 bg-amber-500/10">
                  <WifiOff size={13} />
                  <span className="hidden sm:inline">未配置 API Key</span>
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-400/80 px-2.5 py-1 rounded-full border border-emerald-500/20 bg-emerald-500/10">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Online
                </div>
              )}
            </div>
          </header>

          {error && (
            <div className="px-4 py-2.5 bg-red-500/10 border-b border-red-500/20 backdrop-blur-sm">
              <p className="text-sm text-red-400 text-center">{error}</p>
            </div>
          )}

          <ChatWindow />
          <InputArea />
        </main>
      </div>
    </div>
  );
}
