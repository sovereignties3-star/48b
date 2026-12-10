import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Sparkles,
  Send,
  Search,
  Radio,
  ArrowRight,
  Layers,
  Cpu,
  CheckCheck,
  Reply,
  X,
  ExternalLink,
  Sliders,
  Link2,
  AlertCircle,
  Globe,
  Code2,
  Bot,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useComponentMesh, MeshMessage } from '../context/ComponentMeshContext';
import { getComponentMeta } from '../data/componentMeshRegistry';
import { MainTabType } from './Navbar';

interface IMessageAiMeshConsoleProps {
  onNavigateTab?: (tab: MainTabType) => void;
  onDeliverPayload?: (tab: MainTabType, payload?: string) => void;
}

const TAPBACK_EMOJIS = ['❤️', '👍', '👎', '😂', '‼️', '❓'];

export const IMessageAiMeshConsole: React.FC<IMessageAiMeshConsoleProps> = ({
  onNavigateTab,
  onDeliverPayload,
}) => {
  const {
    wsStatus,
    threads,
    messages,
    presence,
    typingUsers,
    componentTelemetry,
    components,
    activeComponentId,
    activeThreadId,
    setActiveThreadId,
    isAiThinking,
    aiError,
    relayConfigured,
    sendMessage,
    sendTapback,
    askAi,
    talkToComponent,
    emitTyping,
    configureRelay,
  } = useComponentMesh();

  const [searchQuery, setSearchQuery] = useState('');
  const [threadFilter, setThreadFilter] = useState<'all' | 'group' | 'component' | 'bridge'>('all');
  const [composerText, setComposerText] = useState('');
  const [composerPayload, setComposerPayload] = useState('');
  const [showPayloadBox, setShowPayloadBox] = useState(false);
  const [askAiWithSend, setAskAiWithSend] = useState(true);
  const [replyToMsg, setReplyToMsg] = useState<MeshMessage | null>(null);
  const [hoveredMsgId, setHoveredMsgId] = useState<string | null>(null);
  const [showBridgePanel, setShowBridgePanel] = useState(true);

  // Component-to-Component Bridge state
  const [fromCompId, setFromCompId] = useState<string>(
    activeComponentId && activeComponentId !== 'imessage-mesh' ? activeComponentId : 'xai-money'
  );
  const [toCompId, setToCompId] = useState<string>('ai-ingest');
  const [bridgeMessage, setBridgeMessage] = useState<string>(
    'Coordinate settlement ledger handoff and synchronize QBO Chart of Accounts.'
  );
  const [bridgePayload, setBridgePayload] = useState<string>('');
  const [bridgeOpenTarget, setBridgeOpenTarget] = useState<boolean>(false);
  const [bridgeAiMediate, setBridgeAiMediate] = useState<boolean>(true);
  const [bridgeStatus, setBridgeStatus] = useState<string | null>(null);

  // Optional external HTTPS iMessage Relay
  const [relayUrlInput, setRelayUrlInput] = useState('');
  const [relayMsg, setRelayMsg] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) || threads[0] || null,
    [threads, activeThreadId]
  );

  const threadMessages = useMemo(
    () => messages.filter((m) => m.threadId === (activeThread?.id || activeThreadId)),
    [messages, activeThread, activeThreadId]
  );

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return threads.filter((t) => {
      if (threadFilter === 'group' && t.kind !== 'global' && t.kind !== 'group') return false;
      if (threadFilter === 'component' && t.kind !== 'component') return false;
      if (threadFilter === 'bridge' && t.kind !== 'bridge') return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
      );
    });
  }, [threads, searchQuery, threadFilter]);

  // Mention suggestions when user types '@'
  const mentionSuggestions = useMemo(() => {
    const match = composerText.match(/@([a-zA-Z0-9_-]*)$/);
    if (!match) return [];
    const term = match[1].toLowerCase();
    const base = [
      { id: 'kronos-ai', handle: '@KronosAI', name: 'Kronos AI (Gemini 4 Hydrogen)' },
      ...components.map((c) => ({ id: c.id, handle: c.handle, name: c.name })),
    ];
    return base
      .filter((item) => item.handle.toLowerCase().includes(term) || item.name.toLowerCase().includes(term))
      .slice(0, 6);
  }, [composerText, components]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadMessages.length, isAiThinking]);

  const handleInsertMention = (handle: string) => {
    setComposerText((prev) => prev.replace(/@([a-zA-Z0-9_-]*)$/, `${handle} `));
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = composerText.trim();
    if (!text) return;

    const targetComp =
      activeThread?.kind === 'component' ? activeThread.id.replace(/^comp:/, '') : undefined;

    setComposerText('');
    const payloadToSend = composerPayload.trim() || undefined;
    setComposerPayload('');
    setShowPayloadBox(false);
    const replyId = replyToMsg?.id;
    setReplyToMsg(null);
    emitTyping(activeThread?.id || activeThreadId, false);

    await sendMessage({
      threadId: activeThread?.id || activeThreadId,
      text,
      targetComponentId: targetComp,
      payload: payloadToSend,
      replyToId: replyId,
      askAiAfter: askAiWithSend,
      contextData: payloadToSend,
    });
  };

  const handleAskAiOnly = async () => {
    const prompt = composerText.trim();
    if (!prompt) return;
    setComposerText('');
    const targetComp =
      activeThread?.kind === 'component' ? activeThread.id.replace(/^comp:/, '') : activeComponentId;

    await sendMessage({
      threadId: activeThread?.id || activeThreadId,
      text: prompt,
      targetComponentId: targetComp,
      payload: composerPayload.trim() || undefined,
      askAiAfter: true,
    });
    setComposerPayload('');
    setShowPayloadBox(false);
  };

  const handleBridgeSend = async () => {
    if (!bridgeMessage.trim()) return;
    setBridgeStatus(null);
    const ok = await talkToComponent({
      fromComponentId: fromCompId,
      toComponentId: toCompId,
      message: bridgeMessage.trim(),
      payload: bridgePayload.trim() || undefined,
      openTarget: bridgeOpenTarget,
      askAiToMediate: bridgeAiMediate,
    });

    if (ok) {
      const bridgeId = `bridge:${[fromCompId, toCompId].sort().join('__')}`;
      setActiveThreadId(bridgeId);
      setBridgeStatus(`Dispatched ${getComponentMeta(fromCompId).handle} → ${getComponentMeta(toCompId).handle}`);
    }
  };

  const handleSaveRelay = async () => {
    const res = await configureRelay(relayUrlInput);
    if (res.ok) {
      setRelayMsg(relayUrlInput.trim() ? 'HTTPS iMessage relay connected.' : 'Relay webhook cleared.');
    } else {
      setRelayMsg(res.error || 'Invalid relay URL');
    }
  };

  const activeTyping = typingUsers.filter((t) => t.threadId === (activeThread?.id || activeThreadId));

  return (
    <div className="bg-[#0B0F14] border border-[#2C333F] rounded-2xl overflow-hidden shadow-2xl flex flex-col min-h-[78vh] max-h-[86vh]">
      {/* Top Status Bar */}
      <div className="px-4 py-3 bg-[#11161E] border-b border-[#262D38] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#007AFF] to-[#5856D6] flex items-center justify-center text-white shadow-md">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white">iMessage & AI Component Mesh</h2>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-[#007AFF]/20 text-[#60A5FA] border border-[#007AFF]/40">
                {components.length} MODULES WIRED
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono rounded border ${
                  wsStatus === 'connected'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    wsStatus === 'connected' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                {wsStatus === 'connected' ? 'WS LIVE' : wsStatus.toUpperCase()}
              </span>
            </div>
            <p className="text-[11px] text-[#8B949E]">
              Real-time WebSocket iMessage threads + Gemini 4 Hydrogen cross-component router
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#8B949E] font-mono hidden sm:inline">
            {presence.length} active session{presence.length === 1 ? '' : 's'}
          </span>
          <button
            onClick={() => setShowBridgePanel((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 cursor-pointer ${
              showBridgePanel
                ? 'bg-indigo-600/25 border-indigo-400/50 text-indigo-200'
                : 'bg-[#1A2029] border-[#2C333F] text-gray-300 hover:text-white'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Component Bridge</span>
          </button>
        </div>
      </div>

      {/* Main 3-Pane iMessage Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Pane: Conversations & All Components */}
        <aside className="w-72 md:w-80 border-r border-[#262D38] bg-[#0F131A] flex flex-col min-h-0 shrink-0">
          <div className="p-3 space-y-2 border-b border-[#262D38]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search components or threads..."
                className="w-full bg-[#181E27] border border-[#2C333F] rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#007AFF]"
              />
            </div>

            <div className="grid grid-cols-4 gap-1 text-[10px] font-semibold">
              {(['all', 'group', 'component', 'bridge'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setThreadFilter(tab)}
                  className={`py-1 rounded-lg capitalize transition cursor-pointer ${
                    threadFilter === tab
                      ? 'bg-[#007AFF] text-white'
                      : 'bg-[#181E27] text-gray-400 hover:text-white'
                  }`}
                >
                  {tab === 'all' ? 'All' : tab === 'group' ? 'Meshes' : tab === 'component' ? 'Modules' : 'Bridges'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#1B222D]">
            {filteredThreads.map((thread) => {
              const isSelected = activeThread?.id === thread.id;
              const compId = thread.kind === 'component' ? thread.id.replace(/^comp:/, '') : null;
              const tel = compId ? componentTelemetry[compId] : null;
              const count = messages.filter((m) => m.threadId === thread.id).length;

              return (
                <button
                  key={thread.id}
                  onClick={() => setActiveThreadId(thread.id)}
                  className={`w-full text-left px-3 py-2.5 transition flex items-start gap-2.5 cursor-pointer ${
                    isSelected ? 'bg-[#007AFF]/20 border-l-2 border-[#007AFF]' : 'hover:bg-[#161C25]'
                  }`}
                >
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 mt-0.5 shadow-sm"
                    style={{ backgroundColor: thread.accent || '#007AFF' }}
                  >
                    {thread.kind === 'global' ? (
                      <Globe className="w-4 h-4" />
                    ) : thread.kind === 'group' ? (
                      <Layers className="w-4 h-4" />
                    ) : thread.kind === 'bridge' ? (
                      <Link2 className="w-4 h-4" />
                    ) : (
                      thread.title.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-white truncate">{thread.title}</span>
                      <span className="text-[10px] font-mono text-gray-400 shrink-0">
                        {count > 0 ? count : ''}
                      </span>
                    </div>
                    <p className="text-[10px] text-[#79C0FF] truncate">{thread.subtitle}</p>
                    <p className="text-[11px] text-gray-400 truncate mt-0.5">
                      {tel?.status === 'ACTIVE' ? `● ${tel.lastEventSummary}` : thread.lastPreview}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center Pane: iMessage Conversation View */}
        <section className="flex-1 flex flex-col min-w-0 bg-[#0B0F14]">
          {/* Active Thread Header */}
          <div className="px-4 py-2.5 bg-[#11161E]/90 border-b border-[#262D38] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white truncate">
                  {activeThread?.title || 'All Components Mesh'}
                </h3>
                {activeThread?.kind === 'component' && onNavigateTab && (
                  <button
                    onClick={() => onNavigateTab(activeThread.id.replace(/^comp:/, '') as MainTabType)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1F2937] hover:bg-[#374151] text-[10px] text-blue-300 font-semibold border border-blue-500/30 cursor-pointer"
                  >
                    <span>Open Component</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
              <p className="text-[11px] text-gray-400 truncate">{activeThread?.subtitle}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() =>
                  askAi({
                    threadId: activeThread?.id || activeThreadId,
                    prompt: `Summarize current activity in ${activeThread?.title || 'the mesh'} and suggest the best next cross-component action.`,
                    activeComponentId:
                      activeThread?.kind === 'component'
                        ? activeThread.id.replace(/^comp:/, '')
                        : activeComponentId,
                  })
                }
                disabled={isAiThinking}
                className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isAiThinking ? 'AI Thinking...' : 'Ask @KronosAI'}</span>
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {threadMessages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-gray-400">
                <div className="w-12 h-12 rounded-2xl bg-[#181E27] border border-[#2C333F] flex items-center justify-center mb-3 text-[#007AFF]">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-white">
                  Start talking in {activeThread?.title}
                </p>
                <p className="text-xs text-gray-400 max-w-md mt-1">
                  Send an iMessage directly to this component, mention another module with{' '}
                  <code className="text-blue-400">@handle</code>, or talk to{' '}
                  <code className="text-indigo-300">@KronosAI</code> (Gemini 4 Hydrogen).
                </p>
              </div>
            )}

            {threadMessages.map((msg) => {
              const isUser = msg.senderType === 'user';
              const isAi = msg.senderType === 'ai';
              const isSystem = msg.senderType === 'system';
              const quoted = msg.replyToId ? messages.find((m) => m.id === msg.replyToId) : null;
              const reactionEntries = Object.entries(msg.reactions || {}).filter(([, users]) => users.length > 0);

              if (isSystem) {
                return (
                  <div key={msg.id} className="flex justify-center my-2">
                    <div className="max-w-2xl px-4 py-2 rounded-2xl bg-[#151B24] border border-[#263040] text-[11px] text-gray-300 text-center">
                      <span className="font-semibold text-blue-300 mr-1.5">{msg.senderHandle}:</span>
                      {msg.text}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  onMouseEnter={() => setHoveredMsgId(msg.id)}
                  onMouseLeave={() => setHoveredMsgId((prev) => (prev === msg.id ? null : prev))}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  {/* Sender Label */}
                  <div className="flex items-center gap-1.5 mb-1 px-1">
                    {isAi && <Bot className="w-3 h-3 text-indigo-400" />}
                    {msg.senderType === 'component' && <Cpu className="w-3 h-3 text-emerald-400" />}
                    <span className="text-[10px] font-semibold text-gray-400">
                      {msg.senderLabel}{' '}
                      <span className="font-mono text-gray-500">({msg.senderHandle})</span>
                    </span>
                    <span className="text-[10px] text-gray-500">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  {/* Bubble + Hover Actions */}
                  <div className={`relative max-w-[82%] group flex items-end gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div
                      className={`px-4 py-2.5 rounded-2xl text-[13px] leading-relaxed shadow-md ${
                        isUser
                          ? 'bg-[#007AFF] text-white rounded-br-sm'
                          : isAi
                          ? 'bg-gradient-to-br from-[#1E1B4B] to-[#172554] border border-indigo-400/40 text-slate-100 rounded-bl-sm'
                          : 'bg-[#262629] border border-[#38383C] text-slate-100 rounded-bl-sm'
                      }`}
                    >
                      {quoted && (
                        <div className="mb-2 pl-2 border-l-2 border-white/40 text-[11px] opacity-80 truncate">
                          Replying to {quoted.senderHandle}: {quoted.text}
                        </div>
                      )}

                      <div className="prose prose-invert prose-xs max-w-none break-words">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
                      </div>

                      {msg.payload && (
                        <pre className="mt-2 p-2.5 rounded-xl bg-black/45 border border-white/10 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-48">
                          {msg.payload}
                        </pre>
                      )}

                      {msg.handoffTargetId && (onDeliverPayload || onNavigateTab) && (
                        <div className="mt-2 pt-2 border-t border-white/15 flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono text-cyan-200">
                            Target: {getComponentMeta(msg.handoffTargetId).handle}
                          </span>
                          <button
                            onClick={() => {
                              const target = msg.handoffTargetId as MainTabType;
                              if (onDeliverPayload) onDeliverPayload(target, msg.payload);
                              else if (onNavigateTab) onNavigateTab(target);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <span>Open {getComponentMeta(msg.handoffTargetId).name}</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Hover Tapback + Reply Controls */}
                    {hoveredMsgId === msg.id && (
                      <div className="flex items-center gap-1 bg-[#181E27] border border-[#2C333F] rounded-full px-2 py-1 shadow-xl shrink-0">
                        {TAPBACK_EMOJIS.map((emoji) => (
                          <button
                            key={emoji}
                            onClick={() => sendTapback(msg.id, emoji)}
                            className="hover:scale-125 transition text-xs px-0.5 cursor-pointer"
                            title={`React ${emoji}`}
                          >
                            {emoji}
                          </button>
                        ))}
                        <button
                          onClick={() => setReplyToMsg(msg)}
                          className="text-gray-400 hover:text-white pl-1 border-l border-[#2C333F] cursor-pointer"
                          title="Reply"
                        >
                          <Reply className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Tapbacks + Delivery Indicator */}
                  <div className={`flex items-center gap-2 mt-1 px-1 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                    {reactionEntries.length > 0 && (
                      <div className="flex items-center gap-1">
                        {reactionEntries.map(([emoji, actors]) => (
                          <button
                            key={emoji}
                            onClick={() => sendTapback(msg.id, emoji)}
                            className="px-1.5 py-0.5 rounded-full bg-[#1C2330] border border-[#2D384B] text-[10px] text-white flex items-center gap-1 cursor-pointer"
                          >
                            <span>{emoji}</span>
                            <span className="font-mono text-gray-300">{actors.length}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {isUser && msg.delivered && (
                      <span className="text-[10px] text-[#60A5FA] flex items-center gap-0.5">
                        <CheckCheck className="w-3 h-3" /> Delivered
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {(isAiThinking || activeTyping.length > 0) && (
              <div className="flex items-center gap-2 text-xs text-indigo-300 px-2 py-1">
                <span className="flex gap-1">
                  <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" />
                  <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce delay-75" />
                  <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce delay-150" />
                </span>
                <span>
                  {isAiThinking
                    ? 'Kronos AI (Gemini 4 Hydrogen) is coordinating across components...'
                    : `${activeTyping.map((t) => t.actorLabel).join(', ')} typing...`}
                </span>
              </div>
            )}

            {aiError && (
              <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{aiError}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Composer Area */}
          <form onSubmit={handleSend} className="p-3 bg-[#11161E] border-t border-[#262D38] space-y-2 relative">
            {/* @mention Popup */}
            {mentionSuggestions.length > 0 && (
              <div className="absolute bottom-full left-3 right-3 mb-2 bg-[#161C26] border border-[#2E3848] rounded-xl shadow-2xl overflow-hidden z-20">
                {mentionSuggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleInsertMention(s.handle)}
                    className="w-full px-3 py-2 text-left hover:bg-[#007AFF]/20 flex items-center justify-between text-xs cursor-pointer"
                  >
                    <span className="font-semibold text-white">{s.name}</span>
                    <span className="font-mono text-[#60A5FA]">{s.handle}</span>
                  </button>
                ))}
              </div>
            )}

            {replyToMsg && (
              <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#1A2230] border border-[#2D384B] text-xs text-gray-300">
                <span className="truncate">
                  Replying to <strong className="text-white">{replyToMsg.senderHandle}</strong>: {replyToMsg.text}
                </span>
                <button type="button" onClick={() => setReplyToMsg(null)} className="text-gray-400 hover:text-white ml-2 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {showPayloadBox && (
              <textarea
                value={composerPayload}
                onChange={(e) => setComposerPayload(e.target.value)}
                rows={3}
                placeholder="Optional JSON or text payload to attach for target component / AI Ingest..."
                className="w-full bg-[#0B0F14] border border-[#2C333F] rounded-xl px-3 py-2 text-xs font-mono text-emerald-300 focus:outline-none focus:border-[#007AFF]"
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-gray-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={askAiWithSend}
                    onChange={(e) => setAskAiWithSend(e.target.checked)}
                    className="rounded accent-indigo-500"
                  />
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Auto-respond & route with @KronosAI</span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowPayloadBox((v) => !v)}
                  className={`px-2 py-0.5 rounded border text-[11px] font-mono flex items-center gap-1 cursor-pointer ${
                    showPayloadBox
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-[#181E27] border-[#2C333F] text-gray-400 hover:text-white'
                  }`}
                >
                  <Code2 className="w-3 h-3" />
                  <span>Attach Payload</span>
                </button>
              </div>
              <span className="text-[10px] text-gray-500">Type @ to mention any of {components.length} components</span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={composerText}
                onChange={(e) => {
                  setComposerText(e.target.value);
                  emitTyping(activeThread?.id || activeThreadId, e.target.value.length > 0);
                }}
                placeholder={`iMessage ${activeThread?.title || 'All Components'} (use @CitiBank, @XaiMoney, @KronosAI)...`}
                className="flex-1 bg-[#181E27] border border-[#2C333F] rounded-full px-4 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#007AFF]"
              />
              <button
                type="button"
                onClick={handleAskAiOnly}
                disabled={isAiThinking || !composerText.trim()}
                title="Send directly to Gemini 4 Hydrogen orchestrator"
                className="px-3 py-2 rounded-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">AI Route</span>
              </button>
              <button
                type="submit"
                disabled={!composerText.trim()}
                className="p-2.5 rounded-full bg-[#007AFF] hover:bg-[#0A84FF] disabled:opacity-40 text-white transition cursor-pointer"
                title="Send iMessage"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </section>

        {/* Right Pane: Direct Component-to-Component Bridge & Relay */}
        {showBridgePanel && (
          <aside className="w-80 border-l border-[#262D38] bg-[#0F131A] p-4 overflow-y-auto hidden lg:flex flex-col gap-4 shrink-0">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5" />
                Component-to-Component Talk
              </h4>
              <p className="text-[11px] text-gray-400 mt-1">
                Dispatch messages, payloads, or AI-mediated commands directly between any two modules.
              </p>
            </div>

            <div className="space-y-2.5 bg-[#151B24] border border-[#263040] rounded-xl p-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-gray-400">From Component</label>
                <select
                  value={fromCompId}
                  onChange={(e) => setFromCompId(e.target.value)}
                  className="w-full mt-1 bg-[#0B0F14] border border-[#2C333F] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#007AFF]"
                >
                  {components.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.handle})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-gray-400">To Component</label>
                <select
                  value={toCompId}
                  onChange={(e) => setToCompId(e.target.value)}
                  className="w-full mt-1 bg-[#0B0F14] border border-[#2C333F] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#007AFF]"
                >
                  {components.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.handle})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-gray-400">Message / Command</label>
                <textarea
                  value={bridgeMessage}
                  onChange={(e) => setBridgeMessage(e.target.value)}
                  rows={3}
                  className="w-full mt-1 bg-[#0B0F14] border border-[#2C333F] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#007AFF]"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-gray-400">JSON / Text Payload (Optional)</label>
                <textarea
                  value={bridgePayload}
                  onChange={(e) => setBridgePayload(e.target.value)}
                  rows={2}
                  placeholder='{"amount": 250000, "rail": "ISO20022"}'
                  className="w-full mt-1 bg-[#0B0F14] border border-[#2C333F] rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-emerald-300 focus:outline-none focus:border-[#007AFF]"
                />
              </div>

              <label className="flex items-center gap-2 text-[11px] text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bridgeAiMediate}
                  onChange={(e) => setBridgeAiMediate(e.target.checked)}
                  className="rounded accent-indigo-500"
                />
                <span>Have @KronosAI synthesize & coordinate</span>
              </label>

              <label className="flex items-center gap-2 text-[11px] text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bridgeOpenTarget}
                  onChange={(e) => setBridgeOpenTarget(e.target.checked)}
                  className="rounded accent-blue-500"
                />
                <span>Open target component & deliver payload</span>
              </label>

              <button
                onClick={handleBridgeSend}
                disabled={isAiThinking}
                className="w-full py-2 rounded-xl bg-gradient-to-r from-[#007AFF] to-indigo-600 hover:from-[#0A84FF] hover:to-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Between Components</span>
              </button>

              {bridgeStatus && (
                <p className="text-[11px] text-emerald-300 font-mono">{bridgeStatus}</p>
              )}
            </div>

            {/* External HTTPS iMessage Relay Bridge Config */}
            <div className="space-y-2 bg-[#151B24] border border-[#263040] rounded-xl p-3">
              <div className="flex items-center justify-between">
                <h5 className="text-[11px] font-bold text-white flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                  External iMessage Relay (HTTPS)
                </h5>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    relayConfigured ? 'bg-emerald-500/20 text-emerald-300' : 'bg-gray-800 text-gray-400'
                  }`}
                >
                  {relayConfigured ? 'ACTIVE' : 'LOCAL WS'}
                </span>
              </div>
              <p className="text-[10px] text-gray-400">
                Optional HTTPS webhook for BlueBubbles / Apple Business Chat relay. Inbound endpoint:{' '}
                <code className="text-blue-300">/api/imessage/relay/inbound</code>.
              </p>
              <input
                type="url"
                value={relayUrlInput}
                onChange={(e) => setRelayUrlInput(e.target.value)}
                placeholder="https://relay.example.com/webhook"
                className="w-full bg-[#0B0F14] border border-[#2C333F] rounded-lg px-2.5 py-1.5 text-[11px] text-white focus:outline-none focus:border-[#007AFF]"
              />
              <button
                onClick={handleSaveRelay}
                className="w-full py-1.5 rounded-lg bg-[#1F2733] hover:bg-[#2A3444] text-xs font-semibold text-gray-200 cursor-pointer"
              >
                Save Relay Webhook
              </button>
              {relayMsg && <p className="text-[10px] text-cyan-300">{relayMsg}</p>}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};

export default IMessageAiMeshConsole;
