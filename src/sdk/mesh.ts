import { COMPONENT_MESH_REGISTRY, getComponentMeta } from '../data/componentMeshRegistry';

export class KronosMeshClient {
  private baseUrl: string;

  constructor(baseUrl = 'http://localhost:3000') {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  public listComponents() {
    return COMPONENT_MESH_REGISTRY;
  }

  public getComponent(id: string) {
    return getComponentMeta(id);
  }

  public async talkBetweenComponents(params: {
    fromComponentId: string;
    toComponentId: string;
    message: string;
    payload?: Record<string, unknown>;
    askAiToMediate?: boolean;
  }) {
    const res = await fetch(`${this.baseUrl}/api/imessage/components/talk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error(`Mesh talk failed: HTTP ${res.status}`);
    return res.json();
  }

  public async broadcastToAll(text: string, senderLabel = 'Kronos SDK Agent') {
    const res = await fetch(`${this.baseUrl}/api/imessage/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        threadId: 'global-all-components',
        senderType: 'ai',
        senderId: 'kronos-sdk',
        senderLabel,
        senderHandle: '@KronosSDK',
        text,
      }),
    });
    if (!res.ok) throw new Error(`Mesh broadcast failed: HTTP ${res.status}`);
    return res.json();
  }

  public async executeMcpTool(tool: string, args: Record<string, unknown> = {}) {
    const res = await fetch(`${this.baseUrl}/api/mcp/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tool, arguments: args }),
    });
    if (!res.ok) throw new Error(`MCP execute failed: HTTP ${res.status}`);
    return res.json();
  }

  public async publishKafkaEvent(params: {
    propertyId?: string;
    address?: string;
    valuationUsd?: number;
    seller?: string;
  }) {
    const res = await fetch(`${this.baseUrl}/api/confluent/publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error(`Kafka publish failed: HTTP ${res.status}`);
    return res.json();
  }
}
