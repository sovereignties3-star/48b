import crypto from 'crypto';
import http from 'http';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Type } from '@google/genai';
import { COMPONENT_MESH_REGISTRY, getComponentMeta } from '../src/data/componentMeshRegistry';

export type MeshSenderType = 'user' | 'component' | 'ai' | 'system' | 'imessage-relay';
export type TapbackEmoji = '❤️' | '👍' | '👎' | '😂' | '‼️' | '❓';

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

const ALLOWED_TAPBACKS = new Set<string>(['❤️', '👍', '👎', '😂', '‼️', '❓']);
const MAX_MESSAGES = 600;
const MAX_TEXT_LENGTH = 8000;
const MAX_PAYLOAD_LENGTH = 48000;

// Server-authoritative state
const threads = new Map<string, MeshThread>();
const messages: MeshMessage[] = [];
const messageIds = new Set<string>();
const presence = new Map<string, PresenceEntry>();
const componentTelemetry = new Map<string, ComponentTelemetryEntry>();
const typingState = new Map<string, { threadId: string; actorLabel: string; updatedAt: number }>();

let relayWebhookUrl: string | null = null;
let relayDisplayHandle: string = 'iMessage Sovereign Relay';

// Seed core group channels + per-component channels
function seedInitialMeshThreads() {
  const now = new Date().toISOString();

  const coreThreads: MeshThread[] = [
    {
      id: 'global-all-components',
      title: 'All Components Mesh',
      subtitle: `${COMPONENT_MESH_REGISTRY.length} connected modules + @KronosAI`,
      kind: 'global',
      participants: ['user', 'kronos-ai', ...COMPONENT_MESH_REGISTRY.map((c) => c.id)],
      accent: '#007AFF',
      updatedAt: now,
      lastPreview: 'Sovereign WebSocket & Gemini 4 Hydrogen Mesh online.',
    },
    {
      id: 'group-treasury-banking',
      title: 'Treasury & Banking Mesh',
      subtitle: 'Citi, Modern Treasury, Bridge, QBO, Finicity & X Money',
      kind: 'group',
      participants: ['user', 'kronos-ai', 'citi', 'moderntreasury', 'bridge', 'ai-ingest', 'finicity', 'xai-money', 'chase'],
      accent: '#10B981',
      updatedAt: now,
      lastPreview: 'Cross-rail banking coordination ready.',
    },
    {
      id: 'group-devops-cloud',
      title: 'DevOps, GitHub & Cloud Mesh',
      subtitle: 'GitHub Deployer, VS Code, Azure, Kafka, MCP & Package SDK',
      kind: 'group',
      participants: ['user', 'kronos-ai', 'github-deployer', 'vscode', 'azure-master', 'confluent-kafka', 'mcp-hub', 'expertmode'],
      accent: '#8B5CF6',
      updatedAt: now,
      lastPreview: 'Deployment & telemetry channels synced.',
    },
    {
      id: 'group-ai-orchestration',
      title: 'AI & Autonomous Agents Mesh',
      subtitle: 'Sovereign Singularity, Epic Stories, AI Data Platform & Buyer',
      kind: 'group',
      participants: ['user', 'kronos-ai', 'sovereign-singularity', 'epic-stories', 'ai-data-platform', 'ai-buyer', 'jester-mode'],
      accent: '#F59E0B',
      updatedAt: now,
      lastPreview: 'Gemini 4 Hydrogen cross-agent routing active.',
    },
  ];

  for (const t of coreThreads) {
    threads.set(t.id, t);
  }

  // Provision a channel for every registered component
  for (const comp of COMPONENT_MESH_REGISTRY) {
    const threadId = `comp:${comp.id}`;
    threads.set(threadId, {
      id: threadId,
      title: comp.name,
      subtitle: `${comp.handle} • ${comp.category}`,
      kind: 'component',
      participants: ['user', 'kronos-ai', comp.id],
      accent: comp.accent,
      updatedAt: now,
      lastPreview: comp.description,
    });

    componentTelemetry.set(comp.id, {
      componentId: comp.id,
      lastMessageAt: now,
      messageCount: 0,
      lastEventSummary: 'Registered on Sovereign Mesh',
      status: 'ONLINE',
    });
  }

  // Single authoritative system boot message in global channel (no fake chat history)
  const bootId = 'msg-mesh-boot-001';
  if (!messageIds.has(bootId)) {
    const bootMsg: MeshMessage = {
      id: bootId,
      threadId: 'global-all-components',
      senderType: 'system',
      senderId: 'mesh-kernel',
      senderLabel: 'Kronos Mesh Kernel',
      senderHandle: '@MeshKernel',
      text: `iMessage & Gemini 4 Hydrogen Mesh initialized across ${COMPONENT_MESH_REGISTRY.length} components. Mention any component (@CitiBank, @XaiMoney, @GitHubDeployer, @ModernTreasury, @AiIngest) or ask @KronosAI to coordinate actions and hand off live payloads between modules.`,
      reactions: {},
      delivered: true,
      readBy: ['mesh-kernel'],
      timestamp: now,
    };
    messages.push(bootMsg);
    messageIds.add(bootId);
  }
}

seedInitialMeshThreads();

function ensureComponentThread(componentId: string): MeshThread {
  const cleanId = componentId.trim().toLowerCase().slice(0, 80);
  const threadId = cleanId.startsWith('comp:') || cleanId.startsWith('group-') || cleanId.startsWith('global-') || cleanId.startsWith('bridge:')
    ? cleanId
    : `comp:${cleanId}`;

  const existing = threads.get(threadId);
  if (existing) return existing;

  if (threadId.startsWith('bridge:')) {
    const parts = threadId.replace(/^bridge:/, '').split('__');
    const metaA = getComponentMeta(parts[0] || 'comp-a');
    const metaB = getComponentMeta(parts[1] || 'comp-b');
    const created: MeshThread = {
      id: threadId,
      title: `${metaA.name} ↔ ${metaB.name}`,
      subtitle: `Direct bridge (${metaA.handle} ↔ ${metaB.handle})`,
      kind: 'bridge',
      participants: ['user', 'kronos-ai', metaA.id, metaB.id],
      accent: metaB.accent,
      updatedAt: new Date().toISOString(),
      lastPreview: `Direct component bridge established.`,
    };
    threads.set(threadId, created);
    broadcastWs({ type: 'thread:created', thread: created });
    return created;
  }

  const compId = threadId.replace(/^comp:/, '');
  const meta = getComponentMeta(compId);
  const created: MeshThread = {
    id: threadId,
    title: meta.name,
    subtitle: `${meta.handle} • ${meta.category}`,
    kind: 'component',
    participants: ['user', 'kronos-ai', meta.id],
    accent: meta.accent,
    updatedAt: new Date().toISOString(),
    lastPreview: meta.description,
  };
  threads.set(threadId, created);
  broadcastWs({ type: 'thread:created', thread: created });
  return created;
}

// Connected WebSocket clients
const wsClients = new Map<WebSocket, string>();

function broadcastWs(event: Record<string, unknown>) {
  const encoded = JSON.stringify(event);
  for (const [socket] of wsClients.entries()) {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(encoded);
    }
  }
}

function getPublicStateSnapshot() {
  return {
    threads: Array.from(threads.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    messages: messages.slice(-250),
    presence: Array.from(presence.values()),
    componentTelemetry: Object.fromEntries(componentTelemetry.entries()),
    relayConfigured: Boolean(relayWebhookUrl),
    relayDisplayHandle,
    totalRegisteredComponents: COMPONENT_MESH_REGISTRY.length,
  };
}

function validateSafeHttpsUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl.trim());
  if (parsed.protocol !== 'https:') {
    throw new Error('External iMessage relay webhook URL must use HTTPS.');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    host === '169.254.169.254'
  ) {
    throw new Error('Private, loopback, or metadata IP addresses are not permitted for relay webhooks.');
  }
  return parsed.toString();
}

async function dispatchOptionalRelayWebhook(msg: MeshMessage) {
  if (!relayWebhookUrl) return;
  try {
    await fetch(relayWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'imessage.mesh.message',
        message: {
          id: msg.id,
          threadId: msg.threadId,
          senderLabel: msg.senderLabel,
          senderHandle: msg.senderHandle,
          targetComponentId: msg.targetComponentId,
          text: msg.text,
          timestamp: msg.timestamp,
        },
      }),
    });
  } catch (err) {
    console.warn('[iMessage Relay] Webhook delivery warning:', (err as Error).message);
  }
}

function insertAuthoritativeMessage(input: {
  id?: string;
  threadId: string;
  senderType: MeshSenderType;
  senderId: string;
  senderLabel?: string;
  senderHandle?: string;
  targetComponentId?: string;
  text: string;
  payload?: string;
  replyToId?: string;
  handoffTargetId?: string;
}): { message: MeshMessage; created: boolean } {
  const id = (input.id && typeof input.id === 'string' && input.id.trim()) || `msg_${crypto.randomUUID()}`;

  // Idempotent duplicate check
  if (messageIds.has(id)) {
    const existing = messages.find((m) => m.id === id);
    if (existing) {
      return { message: existing, created: false };
    }
  }

  const thread = ensureComponentThread(input.threadId || 'global-all-components');
  const cleanText = String(input.text || '').trim().slice(0, MAX_TEXT_LENGTH);
  if (!cleanText) {
    throw new Error('Message text cannot be empty.');
  }

  const cleanPayload =
    typeof input.payload === 'string' && input.payload.trim()
      ? input.payload.slice(0, MAX_PAYLOAD_LENGTH)
      : undefined;

  let resolvedLabel = input.senderLabel?.trim();
  let resolvedHandle = input.senderHandle?.trim();

  if (input.senderType === 'component') {
    const meta = getComponentMeta(input.senderId);
    resolvedLabel = resolvedLabel || meta.name;
    resolvedHandle = resolvedHandle || meta.handle;
  } else if (input.senderType === 'ai') {
    resolvedLabel = resolvedLabel || 'Kronos AI';
    resolvedHandle = resolvedHandle || '@KronosAI';
  } else if (input.senderType === 'system') {
    resolvedLabel = resolvedLabel || 'Kronos Mesh Kernel';
    resolvedHandle = resolvedHandle || '@MeshKernel';
  } else {
    resolvedLabel = resolvedLabel || input.senderId || 'Operator';
    resolvedHandle = resolvedHandle || 'iMessage';
  }

  const now = new Date().toISOString();
  const newMessage: MeshMessage = {
    id,
    threadId: thread.id,
    senderType: input.senderType,
    senderId: input.senderId,
    senderLabel: resolvedLabel,
    senderHandle: resolvedHandle,
    targetComponentId: input.targetComponentId,
    text: cleanText,
    payload: cleanPayload,
    reactions: {},
    replyToId: input.replyToId,
    handoffTargetId: input.handoffTargetId,
    delivered: true,
    readBy: [input.senderId],
    timestamp: now,
  };

  messages.push(newMessage);
  messageIds.add(id);
  if (messages.length > MAX_MESSAGES) {
    const removed = messages.splice(0, messages.length - MAX_MESSAGES);
    for (const r of removed) messageIds.delete(r.id);
  }

  thread.updatedAt = now;
  thread.lastPreview = cleanText.slice(0, 120);
  threads.set(thread.id, thread);

  // Update telemetry for source and target components
  const touchTelemetry = (compId: string | undefined, summary: string) => {
    if (!compId || compId === 'user' || compId === 'kronos-ai' || compId === 'mesh-kernel') return;
    const prev = componentTelemetry.get(compId);
    componentTelemetry.set(compId, {
      componentId: compId,
      lastMessageAt: now,
      messageCount: (prev?.messageCount || 0) + 1,
      lastEventSummary: summary.slice(0, 140),
      status: 'ACTIVE',
    });
  };

  if (input.senderType === 'component') {
    touchTelemetry(input.senderId, `Sent: ${cleanText}`);
  }
  if (input.targetComponentId) {
    touchTelemetry(input.targetComponentId, `Received from ${resolvedHandle}: ${cleanText}`);
  }
  if (thread.id.startsWith('comp:')) {
    touchTelemetry(thread.id.replace(/^comp:/, ''), `${resolvedHandle}: ${cleanText}`);
  }

  broadcastWs({
    type: 'message:created',
    message: newMessage,
    thread,
    componentTelemetry: Object.fromEntries(componentTelemetry.entries()),
  });

  if (input.senderType === 'user' || input.senderType === 'component') {
    void dispatchOptionalRelayWebhook(newMessage);
  }

  return { message: newMessage, created: true };
}

function toggleTapback(messageId: string, emoji: string, actorId: string): MeshMessage | null {
  if (!ALLOWED_TAPBACKS.has(emoji)) {
    throw new Error('Unsupported Tapback reaction.');
  }
  const msg = messages.find((m) => m.id === messageId);
  if (!msg) return null;

  const currentList = msg.reactions[emoji] || [];
  if (currentList.includes(actorId)) {
    const nextList = currentList.filter((id) => id !== actorId);
    if (nextList.length === 0) {
      delete msg.reactions[emoji];
    } else {
      msg.reactions[emoji] = nextList;
    }
  } else {
    msg.reactions[emoji] = [...currentList, actorId];
  }

  broadcastWs({ type: 'message:updated', message: msg });
  return msg;
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function runGeminiCrossComponentOrchestration(params: {
  threadId: string;
  prompt: string;
  activeComponentId?: string;
  contextData?: string;
  autoRoute?: boolean;
}) {
  const ai = createGeminiClient();
  const thread = ensureComponentThread(params.threadId || 'global-all-components');
  const activeMeta = params.activeComponentId ? getComponentMeta(params.activeComponentId) : null;

  const recentHistory = messages
    .filter((m) => m.threadId === thread.id || m.threadId === 'global-all-components')
    .slice(-16)
    .map((m) => `[${m.timestamp}] ${m.senderLabel} (${m.senderHandle}): ${m.text}`)
    .join('\n');

  const componentDirectoryPrompt = COMPONENT_MESH_REGISTRY.map(
    (c) => `- ${c.id} (${c.handle}, "${c.name}", ${c.category}): ${c.description}`
  ).join('\n');

  const systemInstruction = `You are Kronos AI (@KronosAI), the real-time cross-component orchestrator embedded inside the Kronos Apex Financial OS iMessage Mesh.
Your job is to:
1. Give crisp, authoritative, high-utility technical and financial answers inside the iMessage thread.
2. Enable components to talk to each other: when the user or a component asks to coordinate with, notify, or route data to one or more other components, specify exact cross-component dispatches in "dispatchedMessages" using ONLY valid component IDs from the registry below.
3. If the user asks to open, switch to, or hand off data to a specific component, set "targetComponentId" to that exact valid component ID (and optionally provide "handoffPayload" as a JSON or text string). Otherwise leave targetComponentId empty.
4. Keep "reply" concise, actionable, and formatted cleanly for an iMessage chat bubble (short paragraphs or bullet points).

Currently active component in UI: ${activeMeta ? `${activeMeta.id} (${activeMeta.handle} - ${activeMeta.name})` : 'none'}
Active thread: ${thread.id} (${thread.title})

Valid Registered Components:
${componentDirectoryPrompt}`;

  const userContent = [
    recentHistory ? `Recent Mesh Messages:\n${recentHistory}` : '',
    params.contextData ? `Active Component Context / Payload:\n${params.contextData.slice(0, 12000)}` : '',
    `User / Component Request:\n${params.prompt.slice(0, 6000)}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: userContent,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: {
            type: Type.STRING,
            description: 'Direct response message for the active iMessage thread.',
          },
          targetComponentId: {
            type: Type.STRING,
            description: 'Optional valid component ID to open or hand off data to, or empty string if no navigation is needed.',
          },
          handoffPayload: {
            type: Type.STRING,
            description: 'Optional structured JSON or text payload to pass into the target component.',
          },
          dispatchedMessages: {
            type: Type.ARRAY,
            description: 'Messages to dispatch directly into other component channels so components talk to each other.',
            items: {
              type: Type.OBJECT,
              properties: {
                targetComponentId: { type: Type.STRING },
                text: { type: Type.STRING },
                payload: { type: Type.STRING },
              },
              required: ['targetComponentId', 'text'],
            },
          },
        },
        required: ['reply'],
      },
    },
  });

  const rawText = response.text || '';
  let parsed: {
    reply: string;
    targetComponentId?: string;
    handoffPayload?: string;
    dispatchedMessages?: Array<{ targetComponentId: string; text: string; payload?: string }>;
  };

  try {
    parsed = JSON.parse(rawText);
  } catch {
    parsed = { reply: rawText || 'Kronos AI completed processing.' };
  }

  const validTargetId =
    parsed.targetComponentId && COMPONENT_MESH_REGISTRY.some((c) => c.id === parsed.targetComponentId)
      ? parsed.targetComponentId
      : undefined;

  // Insert primary AI reply into the active thread
  const aiMsgResult = insertAuthoritativeMessage({
    threadId: thread.id,
    senderType: 'ai',
    senderId: 'kronos-ai',
    senderLabel: 'Kronos AI',
    senderHandle: '@KronosAI',
    targetComponentId: validTargetId,
    text: parsed.reply,
    payload: parsed.handoffPayload || undefined,
    handoffTargetId: validTargetId,
  });

  const dispatchedRecords: MeshMessage[] = [];
  if (Array.isArray(parsed.dispatchedMessages)) {
    for (const item of parsed.dispatchedMessages.slice(0, 6)) {
      if (!item?.targetComponentId || !item?.text) continue;
      const targetExists = COMPONENT_MESH_REGISTRY.some((c) => c.id === item.targetComponentId);
      if (!targetExists) continue;
      const targetMeta = getComponentMeta(item.targetComponentId);

      // Post into the target component's channel so it receives the dispatch
      const sent = insertAuthoritativeMessage({
        threadId: `comp:${item.targetComponentId}`,
        senderType: activeMeta ? 'component' : 'ai',
        senderId: activeMeta ? activeMeta.id : 'kronos-ai',
        senderLabel: activeMeta ? `${activeMeta.name} (via @KronosAI)` : 'Kronos AI Router',
        senderHandle: activeMeta ? activeMeta.handle : '@KronosAI',
        targetComponentId: item.targetComponentId,
        text: item.text,
        payload: item.payload || undefined,
      });
      dispatchedRecords.push(sent.message);

      // Mirror summary into global mesh if dispatched from a component channel
      if (thread.id !== 'global-all-components') {
        insertAuthoritativeMessage({
          threadId: 'global-all-components',
          senderType: 'ai',
          senderId: 'kronos-ai',
          targetComponentId: item.targetComponentId,
          text: `Routed message to ${targetMeta.handle}: ${item.text}`,
        });
      }
    }
  }

  if (validTargetId && params.autoRoute) {
    broadcastWs({
      type: 'component:handoff',
      fromComponentId: params.activeComponentId || 'kronos-ai',
      toComponentId: validTargetId,
      payload: parsed.handoffPayload || undefined,
      reason: parsed.reply,
      timestamp: new Date().toISOString(),
    });
  }

  return {
    message: aiMsgResult.message,
    targetComponentId: validTargetId,
    handoffPayload: parsed.handoffPayload || undefined,
    dispatchedMessages: dispatchedRecords,
  };
}

const ALLOWED_WS_ORIGINS = new Set<string>([
  'https://four8b-3.onrender.com',
  'https://ais-dev-u63e6klsgagizrk3d4awui-22946357919.us-west1.run.app',
  'https://ais-pre-u63e6klsgagizrk3d4awui-22946357919.us-west1.run.app',
  'https://aibanking.dev',
  'https://citibankdemobusiness.dev',
  'http://localhost:3000',
  'https://localhost:3000',
  'http://127.0.0.1:3000',
  ...(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean),
]);

function isAllowedWebSocketOrigin(request: http.IncomingMessage): boolean {
  const rawOrigin = request.headers.origin;
  if (!rawOrigin) return true;
  const normalized = rawOrigin.trim().replace(/\/+$/, '');
  if (ALLOWED_WS_ORIGINS.has(normalized)) return true;
  try {
    const originHost = new URL(normalized).host;
    if (request.headers.host && originHost === request.headers.host) return true;
  } catch {
    return false;
  }
  return false;
}

export function attachIMessageWebSocketServer(httpServer: http.Server) {
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    try {
      const reqUrl = new URL(request.url || '/', 'http://localhost');
      if (reqUrl.pathname === '/ws/imessage-mesh') {
        if (!isAllowedWebSocketOrigin(request)) {
          socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
          socket.destroy();
          return;
        }
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      }
    } catch {
      // Ignore unrelated upgrade paths (such as Vite)
    }
  });

  wss.on('connection', (ws) => {
    const clientId = `ws_${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    wsClients.set(ws, clientId);

    presence.set(clientId, {
      clientId,
      userLabel: 'Operator',
      activeComponent: 'sovereign-singularity',
      connectedAt: now,
      lastSeen: now,
    });

    // Send full server-authoritative snapshot immediately on connect
    ws.send(
      JSON.stringify({
        type: 'init',
        clientId,
        state: getPublicStateSnapshot(),
      })
    );

    broadcastWs({
      type: 'presence:updated',
      presence: Array.from(presence.values()),
    });

    ws.on('message', (raw) => {
      try {
        const packet = JSON.parse(raw.toString());
        const currentPresence = presence.get(clientId);

        if (packet.type === 'presence:update') {
          if (currentPresence) {
            currentPresence.activeComponent = String(packet.activeComponent || currentPresence.activeComponent).slice(0, 80);
            if (packet.userLabel) {
              currentPresence.userLabel = String(packet.userLabel).slice(0, 80);
            }
            currentPresence.lastSeen = new Date().toISOString();
            presence.set(clientId, currentPresence);
            broadcastWs({
              type: 'presence:updated',
              presence: Array.from(presence.values()),
            });
          }
          return;
        }

        if (packet.type === 'typing:state') {
          const key = `${clientId}:${packet.threadId || 'global'}`;
          if (packet.isTyping) {
            typingState.set(key, {
              threadId: String(packet.threadId || 'global-all-components'),
              actorLabel: String(packet.actorLabel || currentPresence?.userLabel || 'Operator').slice(0, 60),
              updatedAt: Date.now(),
            });
          } else {
            typingState.delete(key);
          }
          broadcastWs({
            type: 'typing:updated',
            typing: Array.from(typingState.values()).filter((t) => Date.now() - t.updatedAt < 6000),
          });
          return;
        }

        if (packet.type === 'message:send') {
          insertAuthoritativeMessage({
            id: packet.id,
            threadId: String(packet.threadId || 'global-all-components'),
            senderType: (['user', 'component', 'system'].includes(packet.senderType) ? packet.senderType : 'user') as MeshSenderType,
            senderId: String(packet.senderId || currentPresence?.userLabel || 'Operator').slice(0, 80),
            senderLabel: packet.senderLabel,
            senderHandle: packet.senderHandle,
            targetComponentId: packet.targetComponentId ? String(packet.targetComponentId).slice(0, 80) : undefined,
            text: String(packet.text || ''),
            payload: typeof packet.payload === 'string' ? packet.payload : undefined,
            replyToId: packet.replyToId ? String(packet.replyToId).slice(0, 80) : undefined,
          });
          return;
        }

        if (packet.type === 'message:react') {
          toggleTapback(
            String(packet.messageId || ''),
            String(packet.emoji || ''),
            String(packet.actorId || clientId)
          );
          return;
        }

        if (packet.type === 'component:handoff') {
          const fromId = String(packet.fromComponentId || 'imessage-mesh').slice(0, 80);
          const toId = String(packet.toComponentId || '').slice(0, 80);
          if (!toId) return;
          broadcastWs({
            type: 'component:handoff',
            fromComponentId: fromId,
            toComponentId: toId,
            payload: typeof packet.payload === 'string' ? packet.payload.slice(0, MAX_PAYLOAD_LENGTH) : undefined,
            reason: String(packet.reason || '').slice(0, 400),
            timestamp: new Date().toISOString(),
          });
        }
      } catch (err) {
        ws.send(JSON.stringify({ type: 'error', error: (err as Error).message }));
      }
    });

    ws.on('close', () => {
      wsClients.delete(ws);
      presence.delete(clientId);
      broadcastWs({
        type: 'presence:updated',
        presence: Array.from(presence.values()),
      });
    });
  });

  return wss;
}

export const imessageAiRouter = express.Router();

// Get authoritative mesh state & component catalog
imessageAiRouter.get('/state', (_req, res) => {
  res.json({
    success: true,
    ...getPublicStateSnapshot(),
    components: COMPONENT_MESH_REGISTRY,
  });
});

// Send an iMessage or component event idempotently
imessageAiRouter.post('/messages', (req, res) => {
  try {
    const {
      id,
      threadId = 'global-all-components',
      senderType = 'user',
      senderId = 'Operator',
      senderLabel,
      senderHandle,
      targetComponentId,
      text,
      payload,
      replyToId,
      handoffTargetId,
    } = req.body || {};

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ success: false, error: 'Message text is required.' });
    }

    const allowedSenderType: MeshSenderType = ['user', 'component', 'ai', 'system', 'imessage-relay'].includes(senderType)
      ? senderType
      : 'user';

    const result = insertAuthoritativeMessage({
      id,
      threadId,
      senderType: allowedSenderType,
      senderId: String(senderId),
      senderLabel,
      senderHandle,
      targetComponentId,
      text,
      payload,
      replyToId,
      handoffTargetId,
    });

    res.status(result.created ? 201 : 200).json({
      success: true,
      created: result.created,
      message: result.message,
    });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Failed to send message.' });
  }
});

// Toggle iMessage Tapback reaction
imessageAiRouter.post('/messages/:id/react', (req, res) => {
  try {
    const { emoji, actorId = 'Operator' } = req.body || {};
    const updated = toggleTapback(req.params.id, String(emoji || ''), String(actorId));
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Message not found.' });
    }
    res.json({ success: true, message: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Component-to-Component talk + optional Gemini AI mediation + live handoff
imessageAiRouter.post('/components/talk', async (req, res) => {
  try {
    const {
      fromComponentId,
      toComponentId,
      message,
      payload,
      openTarget = false,
      askAiToMediate = false,
    } = req.body || {};

    if (!fromComponentId || !toComponentId || !message) {
      return res.status(400).json({
        success: false,
        error: 'fromComponentId, toComponentId, and message are required.',
      });
    }

    const fromMeta = getComponentMeta(String(fromComponentId));
    const toMeta = getComponentMeta(String(toComponentId));
    const bridgeThreadId = `bridge:${[fromMeta.id, toMeta.id].sort().join('__')}`;
    ensureComponentThread(bridgeThreadId);

    const payloadString =
      typeof payload === 'string'
        ? payload
        : payload !== undefined
        ? JSON.stringify(payload, null, 2)
        : undefined;

    // 1. Write to direct bridge thread
    const bridgeMsg = insertAuthoritativeMessage({
      threadId: bridgeThreadId,
      senderType: 'component',
      senderId: fromMeta.id,
      targetComponentId: toMeta.id,
      text: `To ${toMeta.handle}: ${String(message)}`,
      payload: payloadString,
      handoffTargetId: openTarget ? toMeta.id : undefined,
    });

    // 2. Write directly into the target component's inbox thread
    const inboxMsg = insertAuthoritativeMessage({
      threadId: `comp:${toMeta.id}`,
      senderType: 'component',
      senderId: fromMeta.id,
      targetComponentId: toMeta.id,
      text: String(message),
      payload: payloadString,
      handoffTargetId: openTarget ? toMeta.id : undefined,
    });

    // 3. Mirror concise log in #global-all-components
    insertAuthoritativeMessage({
      threadId: 'global-all-components',
      senderType: 'component',
      senderId: fromMeta.id,
      targetComponentId: toMeta.id,
      text: `${fromMeta.handle} → ${toMeta.handle}: ${String(message).slice(0, 280)}`,
      payload: payloadString,
      handoffTargetId: openTarget ? toMeta.id : undefined,
    });

    if (openTarget) {
      broadcastWs({
        type: 'component:handoff',
        fromComponentId: fromMeta.id,
        toComponentId: toMeta.id,
        payload: payloadString,
        reason: String(message),
        timestamp: new Date().toISOString(),
      });
    }

    let aiMediation = null;
    if (askAiToMediate) {
      aiMediation = await runGeminiCrossComponentOrchestration({
        threadId: bridgeThreadId,
        prompt: `${fromMeta.name} (${fromMeta.handle}) sent a message to ${toMeta.name} (${toMeta.handle}): "${message}". Synthesize how ${toMeta.name} should process this and coordinate any follow-up steps.`,
        activeComponentId: toMeta.id,
        contextData: payloadString,
        autoRoute: false,
      });
    }

    res.json({
      success: true,
      bridgeThreadId,
      bridgeMessage: bridgeMsg.message,
      inboxMessage: inboxMsg.message,
      aiMediation,
    });
  } catch (err: any) {
    res.status(502).json({
      success: false,
      error: err.message || 'Component-to-component dispatch failed.',
    });
  }
});

// Gemini 4 Hydrogen AI Cross-Component Orchestration
imessageAiRouter.post('/ai/chat', async (req, res) => {
  try {
    const {
      threadId = 'global-all-components',
      prompt,
      activeComponentId,
      contextData,
      autoRoute = true,
    } = req.body || {};

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ success: false, error: 'Prompt is required.' });
    }

    const result = await runGeminiCrossComponentOrchestration({
      threadId: String(threadId),
      prompt: String(prompt),
      activeComponentId: activeComponentId ? String(activeComponentId) : undefined,
      contextData: typeof contextData === 'string' ? contextData : undefined,
      autoRoute: Boolean(autoRoute),
    });

    res.json({
      success: true,
      ...result,
    });
  } catch (err: any) {
    const statusCode = err.message?.includes('GEMINI_API_KEY') ? 503 : 502;
    res.status(statusCode).json({
      success: false,
      error: err.message || 'Gemini AI request failed.',
    });
  }
});

// Configure optional external HTTPS iMessage relay webhook (SSRF-guarded)
imessageAiRouter.post('/relay/config', (req, res) => {
  try {
    const { webhookUrl, displayHandle } = req.body || {};
    if (!webhookUrl || !String(webhookUrl).trim()) {
      relayWebhookUrl = null;
      return res.json({ success: true, relayConfigured: false });
    }
    relayWebhookUrl = validateSafeHttpsUrl(String(webhookUrl));
    if (displayHandle && typeof displayHandle === 'string') {
      relayDisplayHandle = displayHandle.trim().slice(0, 60) || relayDisplayHandle;
    }
    res.json({
      success: true,
      relayConfigured: true,
      relayDisplayHandle,
    });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Inbound external iMessage webhook receiver
imessageAiRouter.post('/relay/inbound', (req, res) => {
  try {
    const { sender = 'iMessage Contact', threadId = 'global-all-components', text, targetComponentId } = req.body || {};
    if (!text || typeof text !== 'string') {
      return res.status(400).json({ success: false, error: 'Inbound text is required.' });
    }
    const created = insertAuthoritativeMessage({
      threadId: String(threadId),
      senderType: 'imessage-relay',
      senderId: String(sender).slice(0, 80),
      senderLabel: String(sender).slice(0, 80),
      senderHandle: 'iMessage Relay',
      targetComponentId: targetComponentId ? String(targetComponentId) : undefined,
      text: String(text),
    });
    res.status(201).json({ success: true, message: created.message });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});
