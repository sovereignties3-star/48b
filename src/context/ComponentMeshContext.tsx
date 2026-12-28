import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { COMPONENT_MESH_REGISTRY, getComponentMeta, MeshComponentMeta } from '../data/componentMeshRegistry';

export type MeshSenderType = 'user' | 'component' | 'ai' | 'system' | 'imessage-relay';

export interface MeshMessage {
  id: string;
  threadId: string;
  senderType: MeshSenderType;
  senderId: string;
  senderLabel: string;
  senderHandle: string;
  targetComponentId?: string;
  text: string;
  payload?: string;
  reactions: Record<string, string[]>;
  replyToId?: string;
  handoffTargetId?: string;
  delivered: boolean;
  readBy: string[];
  timestamp: string;
}

export interface MeshThread {
  id: string;
  title: string;
  subtitle: string;
  kind: 'global' | 'group' | 'component' | 'bridge';
  participants: string[];
  accent: string;
  updatedAt: string;
  lastPreview?: string;
}

export interface PresenceEntry {
  clientId: string;
  userLabel: string;
  activeComponent: string;
  connectedAt: string;
  lastSeen: string;
}

export interface ComponentTelemetryEntry {
  componentId: string;
  lastMessageAt: string;
  messageCount: number;
  lastEventSummary: string;
  status: 'ONLINE' | 'ACTIVE';
}

export interface PendingHandoff {
  fromComponentId: string;
  toComponentId: string;
  payload?: string;
  reason?: string;
  timestamp: string;
}

interface TypingEntry {
  threadId: string;
  actorLabel: string;
  updatedAt: number;
}

interface ComponentMeshContextValue {
  wsStatus: 'connecting' | 'connected' | 'reconnecting' | 'disconnected';
  clientId: string | null;
  threads: MeshThread[];
  messages: MeshMessage[];
  presence: PresenceEntry[];
  typingUsers: TypingEntry[];
  componentTelemetry: Record<string, ComponentTelemetryEntry>;
  components: MeshComponentMeta[];
  activeComponentId: string;
  activeThreadId: string;
  setActiveThreadId: (threadId: string) => void;
  isDockOpen: boolean;
  setIsDockOpen: React.Dispatch<React.SetStateAction<boolean>>;
  unreadCount: number;
  isAiThinking: boolean;
  aiError: string | null;
  relayConfigured: boolean;
  pendingHandoff: PendingHandoff | null;
  clearPendingHandoff: () => void;
  registerActiveComponent: (componentId: string) => void;
  markThreadRead: (threadId: string) => void;
  sendMessage: (opts: {
    threadId?: string;
    text: string;
    senderType?: MeshSenderType;
    senderId?: string;
    senderLabel?: string;
    senderHandle?: string;
    targetComponentId?: string;
    payload?: string;
    replyToId?: string;
    askAiAfter?: boolean;
    contextData?: string;
  }) => Promise<MeshMessage | null>;
  sendTapback: (messageId: string, emoji: string) => Promise<void>;
  askAi: (opts: {
    threadId?: string;
    prompt: string;
    activeComponentId?: string;
    contextData?: string;
    autoRoute?: boolean;
  }) => Promise<{
    message?: MeshMessage;
    targetComponentId?: string;
    handoffPayload?: string;
    dispatchedMessages?: MeshMessage[];
  } | null>;
  talkToComponent: (opts: {
    fromComponentId?: string;
    toComponentId: string;
    message: string;
    payload?: unknown;
    openTarget?: boolean;
    askAiToMediate?: boolean;
  }) => Promise<boolean>;
  broadcastFromComponent: (componentId: string, summary: string, payload?: unknown) => Promise<void>;
  handoffToComponent: (toComponentId: string, payload?: string, reason?: string) => void;
  emitTyping: (threadId: string, isTyping: boolean) => void;
  configureRelay: (webhookUrl: string, displayHandle?: string) => Promise<{ ok: boolean; error?: string }>;
  refreshState: () => Promise<void>;
}

const GLOBAL_MESH_CTX_KEY = '__kronosComponentMeshContext';
const ComponentMeshContext: React.Context<ComponentMeshContextValue | null> =
  (globalThis as Record<string, unknown>)[GLOBAL_MESH_CTX_KEY] as React.Context<ComponentMeshContextValue | null>
  || (((globalThis as Record<string, unknown>)[GLOBAL_MESH_CTX_KEY] = createContext<ComponentMeshContextValue | null>(null)) as React.Context<ComponentMeshContextValue | null>);

export const ComponentMeshProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const userLabel = user?.displayName || user?.email || 'James Burvelo O\'Callaghan III';

  const [wsStatus, setWsStatus] = useState<'connecting' | 'connected' | 'reconnecting' | 'disconnected'>('connecting');
  const [clientId, setClientId] = useState<string | null>(null);
  const [threads, setThreads] = useState<MeshThread[]>([]);
  const [messages, setMessages] = useState<MeshMessage[]>([]);
  const [presence, setPresence] = useState<PresenceEntry[]>([]);
  const [typingUsers, setTypingUsers] = useState<TypingEntry[]>([]);
  const [componentTelemetry, setComponentTelemetry] = useState<Record<string, ComponentTelemetryEntry>>({});
  const [activeComponentId, setActiveComponentId] = useState<string>('sovereign-singularity');
  const [activeThreadId, setActiveThreadIdState] = useState<string>('global-all-components');
  const [isDockOpen, setIsDockOpen] = useState<boolean>(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [relayConfigured, setRelayConfigured] = useState<boolean>(false);
  const [pendingHandoff, setPendingHandoff] = useState<PendingHandoff | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef<number>(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const activeComponentRef = useRef<string>(activeComponentId);
  const activeThreadRef = useRef<string>(activeThreadId);
  const isDockOpenRef = useRef<boolean>(isDockOpen);
  const userLabelRef = useRef<string>(userLabel);

  useEffect(() => {
    activeComponentRef.current = activeComponentId;
  }, [activeComponentId]);

  useEffect(() => {
    activeThreadRef.current = activeThreadId;
  }, [activeThreadId]);

  useEffect(() => {
    isDockOpenRef.current = isDockOpen;
    if (isDockOpen) {
      setUnreadCount(0);
    }
  }, [isDockOpen]);

  useEffect(() => {
    userLabelRef.current = userLabel;
  }, [userLabel]);

  const setActiveThreadId = useCallback((threadId: string) => {
    setActiveThreadIdState(threadId);
    setUnreadCount(0);
  }, []);

  const markThreadRead = useCallback((_threadId: string) => {
    setUnreadCount(0);
  }, []);

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch('/api/imessage/state');
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        if (Array.isArray(data.threads)) setThreads(data.threads);
        if (Array.isArray(data.messages)) setMessages(data.messages);
        if (Array.isArray(data.presence)) setPresence(data.presence);
        if (data.componentTelemetry) setComponentTelemetry(data.componentTelemetry);
        setRelayConfigured(Boolean(data.relayConfigured));
      }
    } catch {
      // Initial HTTP seed fallback silently handled; WebSocket retry syncs state
    }
  }, []);

  // Connect real WebSocket with exponential backoff
  useEffect(() => {
    let unmounted = false;

    const connectWebSocket = () => {
      if (unmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws/imessage-mesh`;

      try {
        setWsStatus(reconnectAttemptRef.current > 0 ? 'reconnecting' : 'connecting');
        const socket = new WebSocket(wsUrl);
        wsRef.current = socket;

        socket.onopen = () => {
          if (unmounted) {
            socket.close();
            return;
          }
          reconnectAttemptRef.current = 0;
          setWsStatus('connected');
          socket.send(
            JSON.stringify({
              type: 'presence:update',
              activeComponent: activeComponentRef.current,
              userLabel: userLabelRef.current,
            })
          );
        };

        socket.onmessage = (event) => {
          try {
            const packet = JSON.parse(event.data);

            if (packet.type === 'init' && packet.state) {
              setClientId(packet.clientId || null);
              if (Array.isArray(packet.state.threads)) setThreads(packet.state.threads);
              if (Array.isArray(packet.state.messages)) setMessages(packet.state.messages);
              if (Array.isArray(packet.state.presence)) setPresence(packet.state.presence);
              if (packet.state.componentTelemetry) setComponentTelemetry(packet.state.componentTelemetry);
              setRelayConfigured(Boolean(packet.state.relayConfigured));
              return;
            }

            if (packet.type === 'message:created' && packet.message) {
              const incoming: MeshMessage = packet.message;
              setMessages((prev) => {
                if (prev.some((m) => m.id === incoming.id)) return prev;
                return [...prev.slice(-249), incoming];
              });

              if (packet.thread) {
                setThreads((prev) => {
                  const filtered = prev.filter((t) => t.id !== packet.thread.id);
                  return [packet.thread, ...filtered];
                });
              }

              if (packet.componentTelemetry) {
                setComponentTelemetry(packet.componentTelemetry);
              }

              if (
                !isDockOpenRef.current &&
                activeComponentRef.current !== 'imessage-mesh' &&
                incoming.senderId !== userLabelRef.current
              ) {
                setUnreadCount((c) => c + 1);
              }
              return;
            }

            if (packet.type === 'message:updated' && packet.message) {
              const updated: MeshMessage = packet.message;
              setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
              return;
            }

            if (packet.type === 'thread:created' && packet.thread) {
              setThreads((prev) => {
                if (prev.some((t) => t.id === packet.thread.id)) return prev;
                return [packet.thread, ...prev];
              });
              return;
            }

            if (packet.type === 'presence:updated' && Array.isArray(packet.presence)) {
              setPresence(packet.presence);
              return;
            }

            if (packet.type === 'typing:updated' && Array.isArray(packet.typing)) {
              setTypingUsers(packet.typing);
              return;
            }

            if (packet.type === 'component:handoff' && packet.toComponentId) {
              setPendingHandoff({
                fromComponentId: packet.fromComponentId || 'kronos-ai',
                toComponentId: packet.toComponentId,
                payload: packet.payload,
                reason: packet.reason,
                timestamp: packet.timestamp || new Date().toISOString(),
              });
            }
          } catch {
            // Ignore malformed frames
          }
        };

        socket.onclose = () => {
          if (unmounted) return;
          wsRef.current = null;
          setWsStatus('reconnecting');
          const attempt = reconnectAttemptRef.current;
          const delayMs = Math.min(15000, 1000 * Math.pow(2, attempt));
          reconnectAttemptRef.current = attempt + 1;
          reconnectTimerRef.current = window.setTimeout(connectWebSocket, delayMs);
        };

        socket.onerror = () => {
          socket.close();
        };
      } catch {
        setWsStatus('disconnected');
      }
    };

    void refreshState();
    connectWebSocket();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [refreshState]);

  const registerActiveComponent = useCallback((componentId: string) => {
    setActiveComponentId(componentId);
    if (componentId === 'imessage-mesh') {
      setUnreadCount(0);
    }
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'presence:update',
          activeComponent: componentId,
          userLabel: userLabelRef.current,
        })
      );
    }
  }, []);

  const emitTyping = useCallback((threadId: string, isTyping: boolean) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'typing:state',
          threadId,
          isTyping,
          actorLabel: userLabelRef.current,
        })
      );
    }
  }, []);

  const askAi = useCallback(
    async (opts: {
      threadId?: string;
      prompt: string;
      activeComponentId?: string;
      contextData?: string;
      autoRoute?: boolean;
    }) => {
      setIsAiThinking(true);
      setAiError(null);
      try {
        const res = await fetch('/api/imessage/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            threadId: opts.threadId || activeThreadRef.current,
            prompt: opts.prompt,
            activeComponentId: opts.activeComponentId || activeComponentRef.current,
            contextData: opts.contextData,
            autoRoute: opts.autoRoute !== false,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || `AI request failed (${res.status})`);
        }
        if (data.message) {
          setMessages((prev) => (prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message]));
        }
        return data;
      } catch (err: any) {
        setAiError(err.message || 'AI request failed');
        return null;
      } finally {
        setIsAiThinking(false);
      }
    },
    []
  );

  const sendMessage = useCallback(
    async (opts: {
      threadId?: string;
      text: string;
      senderType?: MeshSenderType;
      senderId?: string;
      senderLabel?: string;
      senderHandle?: string;
      targetComponentId?: string;
      payload?: string;
      replyToId?: string;
      askAiAfter?: boolean;
      contextData?: string;
    }): Promise<MeshMessage | null> => {
      const targetThread = opts.threadId || activeThreadRef.current;
      const clientMsgId = `msg_${crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`}`;

      try {
        const res = await fetch('/api/imessage/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: clientMsgId,
            threadId: targetThread,
            senderType: opts.senderType || 'user',
            senderId: opts.senderId || userLabelRef.current,
            senderLabel: opts.senderLabel || (opts.senderType === 'component' ? undefined : userLabelRef.current),
            senderHandle: opts.senderHandle,
            targetComponentId: opts.targetComponentId,
            text: opts.text,
            payload: opts.payload,
            replyToId: opts.replyToId,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to send message.');
        }

        if (data.message) {
          setMessages((prev) => (prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message]));
        }

        const shouldInvokeAi =
          opts.askAiAfter ||
          /@ai\b/i.test(opts.text) ||
          /@kronosai\b/i.test(opts.text) ||
          /@grok\b/i.test(opts.text);

        if (shouldInvokeAi) {
          await askAi({
            threadId: targetThread,
            prompt: opts.text,
            activeComponentId: opts.targetComponentId || activeComponentRef.current,
            contextData: opts.contextData || opts.payload,
            autoRoute: true,
          });
        }

        return data.message || null;
      } catch (err: any) {
        setAiError(err.message || 'Message dispatch failed');
        return null;
      }
    },
    [askAi]
  );

  const sendTapback = useCallback(async (messageId: string, emoji: string) => {
    try {
      const res = await fetch(`/api/imessage/messages/${encodeURIComponent(messageId)}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emoji, actorId: userLabelRef.current }),
      });
      const data = await res.json();
      if (data.success && data.message) {
        setMessages((prev) => prev.map((m) => (m.id === data.message.id ? data.message : m)));
      }
    } catch {
      // Ignore transient reaction error
    }
  }, []);

  const talkToComponent = useCallback(
    async (opts: {
      fromComponentId?: string;
      toComponentId: string;
      message: string;
      payload?: unknown;
      openTarget?: boolean;
      askAiToMediate?: boolean;
    }): Promise<boolean> => {
      try {
        if (opts.askAiToMediate) setIsAiThinking(true);
        setAiError(null);
        const res = await fetch('/api/imessage/components/talk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fromComponentId: opts.fromComponentId || activeComponentRef.current,
            toComponentId: opts.toComponentId,
            message: opts.message,
            payload: opts.payload,
            openTarget: Boolean(opts.openTarget),
            askAiToMediate: Boolean(opts.askAiToMediate),
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Cross-component call failed');
        }
        return true;
      } catch (err: any) {
        setAiError(err.message || 'Cross-component talk failed');
        return false;
      } finally {
        setIsAiThinking(false);
      }
    },
    []
  );

  const broadcastFromComponent = useCallback(
    async (componentId: string, summary: string, payload?: unknown) => {
      const meta = getComponentMeta(componentId);
      const payloadStr =
        typeof payload === 'string' ? payload : payload !== undefined ? JSON.stringify(payload, null, 2) : undefined;
      await sendMessage({
        threadId: `comp:${componentId}`,
        senderType: 'component',
        senderId: componentId,
        senderLabel: meta.name,
        senderHandle: meta.handle,
        targetComponentId: componentId,
        text: summary,
        payload: payloadStr,
      });
    },
    [sendMessage]
  );

  const handoffToComponent = useCallback((toComponentId: string, payload?: string, reason?: string) => {
    const handoff: PendingHandoff = {
      fromComponentId: activeComponentRef.current,
      toComponentId,
      payload,
      reason,
      timestamp: new Date().toISOString(),
    };
    setPendingHandoff(handoff);
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'component:handoff',
          ...handoff,
        })
      );
    }
  }, []);

  const clearPendingHandoff = useCallback(() => {
    setPendingHandoff(null);
  }, []);

  const configureRelay = useCallback(async (webhookUrl: string, displayHandle?: string) => {
    try {
      const res = await fetch('/api/imessage/relay/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhookUrl, displayHandle }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { ok: false, error: data.error || 'Failed to save relay URL' };
      }
      setRelayConfigured(Boolean(data.relayConfigured));
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err.message };
    }
  }, []);

  return (
    <ComponentMeshContext.Provider
      value={{
        wsStatus,
        clientId,
        threads,
        messages,
        presence,
        typingUsers,
        componentTelemetry,
        components: COMPONENT_MESH_REGISTRY,
        activeComponentId,
        activeThreadId,
        setActiveThreadId,
        isDockOpen,
        setIsDockOpen,
        unreadCount,
        isAiThinking,
        aiError,
        relayConfigured,
        pendingHandoff,
        clearPendingHandoff,
        registerActiveComponent,
        markThreadRead,
        sendMessage,
        sendTapback,
        askAi,
        talkToComponent,
        broadcastFromComponent,
        handoffToComponent,
        emitTyping,
        configureRelay,
        refreshState,
      }}
    >
      {children}
    </ComponentMeshContext.Provider>
  );
};

export function useComponentMesh() {
  const ctx = useContext(ComponentMeshContext);
  if (!ctx) {
    throw new Error('useComponentMesh must be used inside ComponentMeshProvider');
  }
  return ctx;
}
