import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Sparkles,
  Send,
  X,
  ArrowRight,
  Minimize2,
  Maximize2,
  Radio,
  Cpu,
  Bot,
  ExternalLink,
} from 'lucide-react';
import { useComponentMesh } from '../context/ComponentMeshContext';
import { getComponentMeta } from '../data/componentMeshRegistry';
import { MainTabType } from './Navbar';

interface IMessageFloatingDockProps {
  onNavigateTab: (tab: MainTabType) => void;
  onDeliverPayload?: (tab: MainTabType, payload?: string) => void;
}

export const IMessageFloatingDock: React.FC<IMessageFloatingDockProps> = ({
  onNavigateTab,
  onDeliverPayload,
}) => {
  const {
    wsStatus,
    messages,
    components,
    activeComponentId,
    isDockOpen,
    setIsDockOpen,
    unreadCount,
    isAiThinking,
    aiError,
    sendMessage,
    talkToComponent,
  } = useComponentMesh();

  const [scopeMode, setScopeMode] = useState<'component' | 'global' | 'bridge'>('component');
  const [inputText, setInputText] = useState('');
  const [targetCompId, setTargetCompId] = useState<string>('ai-ingest');
  const [askAi, setAskAi] = useState<boolean>(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeMeta = useMemo(() => getComponentMeta(activeComponentId), [activeComponentId]);
  const scopedThreadId =
    scopeMode === 'component' ? `comp:${activeComponentId}` : 'global-all-components';

  const scopedMessages = useMemo(
    () => messages.filter((m) => m.threadId === scopedThreadId).slice(-40),
    [messages, scopedThreadId]
  );

  useEffect(() => {
    if (isDockOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isDockOpen, scopedMessages.length, isAiThinking]);

  const handleDockSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text) return;
    setInputText('');

    if (scopeMode === 'bridge') {
      await talkToComponent({
        fromComponentId: activeComponentId,
        toComponentId: targetCompId,
        message: text,
        openTarget: false,
        askAiToMediate: askAi,
      });
      return;
    }

    await sendMessage({
      threadId: scopedThreadId,
      text,
      targetComponentId: activeComponentId,
      askAiAfter: askAi,
    });
  };

  if (!isDockOpen) {
    return (
      <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2">
        <button
          id="floating-imessage-dock-btn"
          onClick={() => setIsDockOpen(true)}
          className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-gradient-to-r from-[#007AFF] via-blue-600 to-indigo-600 hover:from-[#0A84FF] hover:to-indigo-500 text-white shadow-2xl shadow-blue-950/60 border border-blue-400/40 transition-all cursor-pointer"
        >
          <div className="relative">
            <MessageSquare className="w-5 h-5" />
            <span
              className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border border-blue-900 ${
                wsStatus === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
          </div>
          <div className="text-left">
            <div className="text-xs font-bold leading-tight flex items-center gap-1.5">
              <span>iMessage + AI</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-mono">
                  {unreadCount}
                </span>
              )}
            </div>
            <div className="text-[10px] text-blue-100 font-mono truncate max-w-[140px]">
              {activeMeta.handle}
            </div>
          </div>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[370px] sm:w-[420px] max-w-[calc(100vw-2rem)] h-[540px] max-h-[82vh] bg-[#0D1117]/95 backdrop-blur-xl border border-[#30363D] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-gradient-to-r from-[#111827] to-[#1E1B4B] border-b border-[#30363D] flex items-center justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#007AFF] shrink-0" />
            <span className="text-xs font-bold text-white truncate">
              {activeMeta.name}
            </span>
            <span className="text-[10px] font-mono text-emerald-300">
              {wsStatus === 'connected' ? 'LIVE' : wsStatus.toUpperCase()}
            </span>
          </div>
          <p className="text-[10px] text-gray-400 font-mono truncate">
            {activeMeta.handle} • Wired to @KronosAI & {components.length} modules
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => {
              onNavigateTab('imessage-mesh');
              setIsDockOpen(false);
            }}
            title="Open Full iMessage & AI Mesh Console"
            className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setIsDockOpen(false)}
            title="Minimize"
            className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setIsDockOpen(false)}
            title="Close"
            className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="px-3 py-2 bg-[#161B22] border-b border-[#262D38] grid grid-cols-3 gap-1 text-[11px] font-semibold">
        <button
          onClick={() => setScopeMode('component')}
          className={`py-1.5 rounded-lg transition cursor-pointer ${
            scopeMode === 'component' ? 'bg-[#007AFF] text-white' : 'text-gray-400 hover:text-white'
          }`}
        >
          This Module
        </button>
        <button
          onClick={() => setScopeMode('global')}
          className={`py-1.5 rounded-lg transition cursor-pointer ${
            scopeMode === 'global' ? 'bg-[#007AFF] text-white' : 'text-gray-400 hover:text-white'
          }`}
        >
          All Modules
        </button>
        <button
          onClick={() => setScopeMode('bridge')}
          className={`py-1.5 rounded-lg transition cursor-pointer ${
            scopeMode === 'bridge' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'
          }`}
        >
          Talk To Peer
        </button>
      </div>

      {/* Bridge Target Selector when in Talk To Peer mode */}
      {scopeMode === 'bridge' && (
        <div className="px-3 py-2 bg-[#121822] border-b border-[#262D38] space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-gray-400">
            <span>From: <strong className="text-blue-300">{activeMeta.handle}</strong></span>
            <Radio className="w-3 h-3 text-emerald-400" />
          </div>
          <select
            value={targetCompId}
            onChange={(e) => setTargetCompId(e.target.value)}
            className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#007AFF]"
          >
            {components
              .filter((c) => c.id !== activeComponentId)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  To: {c.name} ({c.handle})
                </option>
              ))}
          </select>
        </div>
      )}

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#0B0F14]">
        {scopedMessages.length === 0 && (
          <div className="text-center py-8 px-4 text-xs text-gray-400 space-y-2">
            <Sparkles className="w-5 h-5 text-indigo-400 mx-auto" />
            <p className="text-white font-semibold">
              {activeMeta.handle} is live on the mesh
            </p>
            <p>
              Ask @KronosAI anything about {activeMeta.name} or message any other component right from here.
            </p>
          </div>
        )}

        {scopedMessages.map((msg) => {
          const isUser = msg.senderType === 'user';
          const isAi = msg.senderType === 'ai';
          return (
            <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
              <div className="flex items-center gap-1 mb-0.5 text-[10px] text-gray-500">
                {isAi && <Bot className="w-2.5 h-2.5 text-indigo-400" />}
                {msg.senderType === 'component' && <Cpu className="w-2.5 h-2.5 text-emerald-400" />}
                <span>{msg.senderHandle}</span>
              </div>
              <div
                className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                  isUser
                    ? 'bg-[#007AFF] text-white rounded-br-sm'
                    : isAi
                    ? 'bg-[#1E1B4B] border border-indigo-400/40 text-slate-100 rounded-bl-sm'
                    : 'bg-[#262629] border border-[#38383C] text-slate-100 rounded-bl-sm'
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                {msg.handoffTargetId && (
                  <button
                    onClick={() => {
                      const target = msg.handoffTargetId as MainTabType;
                      if (onDeliverPayload) onDeliverPayload(target, msg.payload);
                      else onNavigateTab(target);
                    }}
                    className="mt-1.5 px-2 py-1 rounded bg-white/15 hover:bg-white/25 text-[10px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Switch to {getComponentMeta(msg.handoffTargetId).name}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {isAiThinking && (
          <div className="text-[11px] text-indigo-300 px-1 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 animate-spin" />
            <span>@KronosAI responding...</span>
          </div>
        )}

        {aiError && (
          <div className="text-[11px] text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-lg px-2.5 py-1.5">
            {aiError}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Footer Composer */}
      <form onSubmit={handleDockSend} className="p-2.5 bg-[#161B22] border-t border-[#30363D] space-y-2">
        <div className="flex items-center justify-between text-[10px] text-gray-400 px-1">
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={askAi}
              onChange={(e) => setAskAi(e.target.checked)}
              className="rounded accent-indigo-500"
            />
            <span className="text-indigo-300 font-medium">
              {scopeMode === 'bridge' ? 'AI Mediate' : 'Invoke @KronosAI'}
            </span>
          </label>
          <button
            type="button"
            onClick={() => {
              onNavigateTab('imessage-mesh');
              setIsDockOpen(false);
            }}
            className="text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Full Mesh</span>
            <ExternalLink className="w-2.5 h-2.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              scopeMode === 'bridge'
                ? `Tell ${getComponentMeta(targetCompId).handle}...`
                : `Message ${activeMeta.handle} or ask AI...`
            }
            className="flex-1 bg-[#0D1117] border border-[#30363D] rounded-full px-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#007AFF]"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isAiThinking}
            className="p-2 rounded-full bg-[#007AFF] hover:bg-[#0A84FF] disabled:opacity-40 text-white cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default IMessageFloatingDock;
