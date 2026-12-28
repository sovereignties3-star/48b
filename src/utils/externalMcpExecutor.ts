import {
  EXTERNAL_MCP_PROVIDER_META,
  EXTERNAL_MCP_TOOLS_BY_NAME,
  type ExternalMcpProvider,
  type ExternalMcpToolDefinition,
} from '../data/externalMcpTools';

export interface ExternalMcpExecutionResult {
  success: boolean;
  tool: string;
  provider: ExternalMcpProvider;
  category: string;
  mode: 'sandbox';
  credentialsConfigured: boolean;
  missingEnvVars: string[];
  validationErrors?: string[];
  argumentsReceived: Record<string, any>;
  data: Record<string, any>;
  note: string;
  executedAt: string;
}

export function getProviderCredentialStatus(
  provider: ExternalMcpProvider,
  env: Record<string, string | undefined> = typeof process !== 'undefined' ? process.env : {}
): { configured: boolean; missingEnvVars: string[] } {
  const required = EXTERNAL_MCP_PROVIDER_META[provider].envVars;
  const missingEnvVars = required.filter((key) => !env[key] || env[key]?.trim() === '');
  return {
    configured: missingEnvVars.length === 0,
    missingEnvVars,
  };
}

function validateRequiredArgs(
  tool: ExternalMcpToolDefinition,
  args: Record<string, any>
): string[] {
  const required = tool.inputSchema.required || [];
  return required.filter((field) => args[field] === undefined || args[field] === null || args[field] === '');
}

function buildShopifySandboxData(toolName: string, args: Record<string, any>): Record<string, any> {
  switch (toolName) {
    case 'shopify:get-new-store-previews':
      return {
        prompt: args.prompt,
        style: args.style || 'minimal-dark',
        currency: args.currency || 'USD',
        previews: [
          { id: 'prev_dawn_dark', theme: 'Dawn Executive', palette: ['#0D1117', '#79C0FF', '#2EA043'], layout: 'editorial-grid' },
          { id: 'prev_atelier', theme: 'Atelier Pro', palette: ['#111827', '#F59E0B', '#F9FAFB'], layout: 'split-hero' },
        ],
      };
    case 'shopify:find-sample-product':
      return {
        query: args.query,
        products: [
          { id: 'sample_01', title: `Sandbox ${args.query} — Pro Edition`, price: '129.00', currency: 'USD', sku: 'SMP-PRO-01' },
          { id: 'sample_02', title: `Sandbox ${args.query} — Starter Kit`, price: '59.00', currency: 'USD', sku: 'SMP-STR-02' },
        ].slice(0, Number(args.limit || 2)),
      };
    case 'shopify:find-mock-shop-catalogs':
      return {
        industry: args.industry || 'technology',
        catalogs: [
          { id: 'mock_tech_01', name: 'Hardware Security Essentials', productCount: 18 },
          { id: 'mock_tech_02', name: 'Executive Desk Gear', productCount: 24 },
          { id: 'mock_tech_03', name: 'Developer Merch Store', productCount: 12 },
        ].slice(0, Number(args.limit || 5)),
      };
    case 'shopify:generate-domain-names': {
      const slug = String(args.brandConcept || 'store').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14) || 'store';
      const tlds = Array.isArray(args.tlds) && args.tlds.length > 0 ? args.tlds : ['.com', '.io', '.dev'];
      const count = Number(args.count || 6);
      const suggestions = tlds.flatMap((tld: string) => [`${slug}${tld}`, `get${slug}${tld}`]).slice(0, count);
      return { brandConcept: args.brandConcept, suggestions };
    }
    case 'shopify:generate-business-names': {
      const keywords = Array.isArray(args.keywords) && args.keywords.length > 0 ? args.keywords : ['Apex', 'Commerce'];
      const root = String(keywords[0]);
      const cap = root.charAt(0).toUpperCase() + root.slice(1);
      return {
        tone: args.tone || 'institutional',
        names: [`${cap} Labs`, `${cap} Collective`, `${cap} Supply`, `${cap} Exchange`, `${cap} Foundry`, `${cap} Group`].slice(0, Number(args.count || 6)),
      };
    }
    case 'shopify:search_products':
      return {
        query: args.query || '',
        status: args.status || 'ACTIVE',
        total: 2,
        products: [
          { id: 'gid://shopify/Product/90124581', title: 'Kronos FIDO2 Hardware Key', status: 'ACTIVE', price: '79.00', inventory: 142 },
          { id: 'gid://shopify/Product/90124582', title: 'Kronos NFC Titanium Key', status: 'ACTIVE', price: '119.00', inventory: 64 },
        ],
      };
    case 'shopify:get-shop-info':
      return {
        name: 'Kronos Sandbox Store',
        primaryDomain: 'kronos-sandbox.myshopify.com',
        currencyCode: 'USD',
        plan: 'Sandbox Development',
        timezone: 'America/New_York',
        locations: args.includeLocations ? [{ id: 'gid://shopify/Location/1001', name: 'Tampa Fulfillment Center' }] : [],
      };
    case 'shopify:get-product':
      return {
        id: args.productId,
        title: 'Kronos FIDO2 Hardware Key',
        status: 'ACTIVE',
        vendor: 'Kronos Security',
        variants: [{ id: 'gid://shopify/ProductVariant/3001', sku: 'KRONOS-KEY-01', price: '79.00', inventoryQuantity: 142 }],
      };
    case 'shopify:list-orders':
      return {
        filters: { financialStatus: args.financialStatus || null, fulfillmentStatus: args.fulfillmentStatus || null },
        orders: [
          { id: 'gid://shopify/Order/1042', name: '#1042', totalPrice: '237.00', currency: 'USD', financialStatus: 'PAID', fulfillmentStatus: 'FULFILLED' },
          { id: 'gid://shopify/Order/1043', name: '#1043', totalPrice: '119.00', currency: 'USD', financialStatus: 'PAID', fulfillmentStatus: 'UNFULFILLED' },
        ],
      };
    case 'shopify:get-order':
      return {
        orderId: args.orderId,
        financialStatus: 'PAID',
        fulfillmentStatus: 'FULFILLED',
        totalPrice: '237.00',
        currency: 'USD',
        lineItems: [{ sku: 'KRONOS-KEY-01', quantity: 3, unitPrice: '79.00' }],
      };
    case 'shopify:list-customers':
      return {
        query: args.query || '',
        customers: [
          { id: 'gid://shopify/Customer/7001', email: 'ops@example-merchant.test', ordersCount: 5, amountSpent: '1420.00', tags: ['vip'] },
        ],
      };
    case 'shopify:get-inventory-levels':
      return {
        sku: args.sku || 'KRONOS-KEY-01',
        locationId: args.locationId || 'gid://shopify/Location/1001',
        available: 142,
        committed: 8,
        incoming: 50,
      };
    case 'shopify:run-analytics-query':
      return {
        query: args.query,
        dateRange: args.dateRange || 'last_30_days',
        columns: ['period', 'net_sales', 'orders'],
        rows: [
          ['2026-12-01', 12480.5, 98],
          ['2026-12-15', 15320.0, 117],
        ],
      };
    case 'shopify:search_collections':
      return {
        query: args.query || '',
        collections: [{ id: 'gid://shopify/Collection/550291', title: 'Enterprise Security', productsCount: 12 }],
      };
    case 'shopify:get-collection':
      return {
        id: args.collectionId,
        title: 'Enterprise Security',
        products: args.includeProducts ? [{ id: 'gid://shopify/Product/90124581', title: 'Kronos FIDO2 Hardware Key' }] : [],
      };
    case 'shopify:search_docs_chunks':
      return {
        prompt: args.prompt,
        version: args.version || '2026-01',
        chunks: [
          { title: 'Admin GraphQL API Reference', snippet: `Use idempotency keys and typed input objects when invoking ${args.prompt}.` },
        ],
      };
    default:
      return { acknowledged: true };
  }
}

function buildAirtableSandboxData(toolName: string, args: Record<string, any>): Record<string, any> {
  switch (toolName) {
    case 'airtable_mcp:list_bases':
      return {
        bases: [
          { id: 'appKronosOps0001', name: 'Kronos Operations & Integrations', permissionLevel: 'create' },
          { id: 'appCitiCatalog02', name: 'Citi OpenAPI Catalog', permissionLevel: 'read' },
        ],
      };
    case 'airtable_mcp:list_workspaces':
      return {
        workspaces: [
          { id: 'wspMarkets001', name: 'Markets Engineering', baseCount: args.includeBaseCounts ? 2 : undefined },
        ],
      };
    case 'airtable_mcp:search_bases':
      return {
        query: args.query,
        matches: [{ id: 'appCitiCatalog02', name: 'Citi OpenAPI Catalog', permissionLevel: 'read' }],
      };
    case 'airtable_mcp:list_tables_for_base':
      return {
        baseId: args.baseId,
        tables: [
          { id: 'tblIntegrations01', name: 'Integrations', primaryField: 'Name', viewCount: 4 },
          { id: 'tblOwners0001', name: 'Owners', primaryField: 'Team Name', viewCount: 2 },
        ],
      };
    case 'airtable_mcp:get_table_schema':
      return {
        baseId: args.baseId,
        tableId: args.tableId,
        fields: [
          { id: 'fldName', name: 'Name', type: 'singleLineText' },
          { id: 'fldStatus', name: 'Status', type: 'singleSelect', options: ['Approved', 'In Review', 'Draft'] },
          { id: 'fldOwner', name: 'Owner', type: 'multipleRecordLinks', linkedTableId: 'tblOwners0001' },
        ],
      };
    case 'airtable_mcp:list_records_for_table':
      return {
        baseId: args.baseId,
        tableId: args.tableId,
        view: args.view || 'Grid view',
        records: [
          { id: 'rec001', fields: { Name: 'accounts-openapi-p', Status: 'Approved' } },
          { id: 'rec002', fields: { Name: 'moneymovement-openapi-p', Status: 'Approved' } },
        ],
      };
    case 'airtable_mcp:search_records':
      return {
        baseId: args.baseId,
        tableId: args.tableId,
        query: args.query || '',
        filterByFormula: args.filterByFormula || null,
        records: [{ id: 'rec001', fields: { Name: 'accounts-openapi-p', Status: 'Approved' } }],
      };
    case 'airtable_mcp:search_candidate_linked_records':
      return {
        baseId: args.baseId,
        targetTableId: args.targetTableId,
        searchTerm: args.searchTerm,
        candidates: [{ id: 'recOwner01', displayName: 'Markets Tech Platform Team', confidence: 0.94 }],
      };
    case 'airtable_mcp:list_automation_runs':
      return {
        baseId: args.baseId,
        runs: [
          { id: 'arun_01', status: 'SUCCESS', trigger: 'record_updated', durationMs: 412 },
          { id: 'arun_02', status: 'SUCCESS', trigger: 'scheduled_sync', durationMs: 688 },
        ],
      };
    case 'airtable_mcp:analyze_table':
      return {
        baseId: args.baseId,
        tableId: args.tableId,
        groupByField: args.groupByField || 'Status',
        rowCount: 22,
        nullRate: 0.0,
        distribution: { Approved: 22 },
      };
    default:
      return { acknowledged: true };
  }
}

function buildMondaySandboxData(toolName: string, args: Record<string, any>): Record<string, any> {
  switch (toolName) {
    case 'monday_mcp:get_board_items_page':
      return {
        boardId: args.boardId,
        cursor: null,
        items: [
          { id: '410928311', name: 'OpenTelemetry Collector Rollout', status: 'Working on it' },
          { id: '410928312', name: 'MCP Registry Schema Verification', status: 'Done' },
        ],
      };
    case 'monday_mcp:get_updates':
      return {
        boardId: args.boardId || null,
        itemId: args.itemId || null,
        updates: [{ id: 'upd_01', body: 'Dry-run check passed with zero schema regressions.', createdAt: '2026-12-27T12:00:00Z' }],
      };
    case 'monday_mcp:get_board_activity':
      return {
        boardId: args.boardId,
        events: [{ event: 'update_column_value', column: 'status', from: 'Stuck', to: 'Working on it' }],
      };
    case 'monday_mcp:get_board_info':
      return {
        boardId: args.boardId,
        name: 'Markets Technology Delivery Board',
        itemCount: 48,
        groups: [{ id: 'grp_active', title: 'Active Sprint' }, { id: 'grp_done', title: 'Completed' }],
        columns: [
          { id: 'status', title: 'Status', type: 'status' },
          { id: 'owner', title: 'Owner', type: 'people' },
        ],
      };
    case 'monday_mcp:list_users_and_teams':
      return {
        kind: args.kind || 'ALL',
        users: [{ id: 'usr_01', name: 'Platform Architect', role: 'admin' }],
        teams: [{ id: 'team_01', name: 'MCP & Agentic Systems' }],
      };
    case 'monday_mcp:get_form':
      return {
        formToken: args.formToken,
        title: 'API Integration Intake Form',
        questions: [{ id: 'q1', label: 'OpenAPI Spec URL', required: true }],
      };
    case 'monday_mcp:get_column_type_info':
      return {
        columnType: args.columnType,
        supportsFiltering: true,
        supportsGrouping: true,
        schema: { label: 'string', index: 'number' },
      };
    case 'monday_mcp:get_type_details':
      return {
        typeName: args.typeName,
        kind: 'OBJECT',
        fields: ['id', 'name', 'state', 'workspace_id', 'items_count'],
      };
    case 'monday_mcp:read_docs':
      return {
        docs: (args.docIds || ['doc_7741002']).map((id: string) => ({
          id,
          title: 'MCP Governance Architecture',
          excerpt: 'All write actions require explicit HITL approval and dry-run verification.',
        })),
      };
    case 'monday_mcp:workspace_info':
      return {
        id: args.workspaceId,
        name: 'Kronos Markets Workspace',
        kind: 'closed',
        boardCount: 6,
      };
    case 'monday_mcp:list_workspaces':
      return {
        workspaces: [{ id: 'ws_kronos_markets_01', name: 'Kronos Markets Workspace', kind: 'closed' }],
      };
    case 'monday_mcp:board_insights':
      return {
        boardId: args.boardId,
        focus: args.focus || 'ALL',
        summary: { done: 31, working: 12, stuck: 2, overdue: 1 },
      };
    case 'monday_mcp:get_user_context':
      return {
        user: { id: 'usr_01', name: 'Platform Architect', timezone: 'America/New_York' },
        recentBoards: args.includeRecentBoards ? [{ id: '982041120', name: 'Markets Technology Delivery Board' }] : [],
      };
    case 'monday_mcp:get_assets':
      return {
        assets: (args.assetIds || ['asset_991044']).map((id: string) => ({
          id,
          name: `${id}.pdf`,
          mimeType: 'application/pdf',
          sizeBytes: 184320,
        })),
      };
    case 'monday_mcp:list_automations':
      return {
        boardId: args.boardId || null,
        automations: [{ id: 'auto_44190', name: 'Notify Slack when Status is Stuck', active: true }],
      };
    case 'monday_mcp:get_automation_runs':
      return {
        automationId: args.automationId || 'auto_44190',
        runs: [{ id: 'ar_01', status: 'SUCCEEDED', executedAt: '2026-12-27T11:30:00Z' }],
      };
    case 'monday_mcp:get_automation_statistics':
      return {
        windowDays: Number(args.windowDays || 30),
        totalRuns: 1420,
        successRate: 0.994,
        failedRuns: 8,
      };
    case 'monday_mcp:get_monday_dev_sprints_boards':
      return {
        workspaceId: args.workspaceId || 'ws_kronos_markets_01',
        boards: [{ id: '982041120', name: 'MCP Engineering Sprints' }],
      };
    case 'monday_mcp:get_sprints_metadata':
      return {
        boardId: args.boardId,
        sprints: [
          { id: 'sprint_2026_q4_06', name: 'Sprint 6 — External MCP Rollout', active: true, goal: 'Register 61 vendor MCP tools' },
        ],
      };
    case 'monday_mcp:get_sprint_summary':
      return {
        sprintId: args.sprintId,
        plannedPoints: 42,
        completedPoints: 34,
        velocityPct: 81,
        blockers: 0,
      };
    case 'monday_mcp:vibe_list':
      return {
        workspaceId: args.workspaceId || 'ws_kronos_markets_01',
        apps: [{ id: 'vibe_treasury_cockpit_01', name: 'Treasury Risk Cockpit', status: 'READY' }],
      };
    case 'monday_mcp:vibe_get':
      return {
        appId: args.appId,
        name: 'Treasury Risk Cockpit',
        connectedBoards: ['982041120'],
        status: 'READY',
      };
    case 'monday_mcp:vibe_ask':
      return {
        appId: args.appId,
        question: args.question,
        answer: 'The risk metrics panel aggregates status and SLA columns from board 982041120.',
      };
    case 'monday_mcp:invoke_process_planner':
      return {
        goal: args.goal,
        teamSize: args.teamSize || 12,
        phases: ['Intake Form', 'Risk Triage Board', 'HITL Approval Gate', 'SLA Escalation Automation'],
      };
    case 'monday_mcp:validate_workflow':
      return {
        valid: true,
        warnings: [],
        nodeCount: 3,
      };
    case 'monday_mcp:get_run_once_trigger_entities':
      return {
        workflowId: args.workflowId,
        entities: [{ type: 'board', id: '982041120', name: 'Markets Technology Delivery Board' }],
      };
    case 'monday_mcp:get_workflow_run_once_status':
      return {
        runId: args.runId,
        status: 'COMPLETED',
        processedItems: 48,
        failedItems: 0,
      };
    case 'monday_mcp:explore_meetings':
      return {
        meetings: [{ id: 'mtg_exec_2026_12_18', title: 'MCP Architecture Review', durationMinutes: 45 }],
      };
    case 'monday_mcp:search_meetings_content':
      return {
        query: args.query,
        hits: [{ meetingId: 'mtg_exec_2026_12_18', snippet: 'Agreed on OpenTelemetry p95 alert thresholds.' }],
      };
    case 'monday_mcp:get_meetings_content':
      return {
        meetingId: args.meetingId,
        decisions: ['Approve 61 external MCP tools in unified registry'],
        actionItems: ['Configure vendor tokens via environment variables'],
        transcriptIncluded: Boolean(args.includeTranscript),
      };
    case 'monday_mcp:agent_catalog':
      return {
        category: args.category || 'ALL',
        agents: [
          { id: 'agt_risk_reviewer', name: 'Risk & Compliance Reviewer', mode: 'read-only' },
          { id: 'agt_sprint_analyst', name: 'Sprint Velocity Analyst', mode: 'read-only' },
        ],
      };
    case 'monday_mcp:search':
      return {
        query: args.query,
        results: [{ type: 'board', id: '982041120', title: 'Markets Technology Delivery Board' }],
      };
    case 'monday_mcp:get_action':
      return {
        actionId: args.actionId,
        requiredParams: ['boardId', 'itemId', 'columnId', 'value'],
        sideEffects: 'mutation',
      };
    case 'monday_mcp:list_actions':
      return {
        category: args.category || 'ALL',
        actions: ['change_status_column_value', 'create_item', 'create_update', 'move_item_to_group'],
      };
    case 'monday_mcp:get_monday_knowledge':
      return {
        topic: args.topic,
        guidance: 'Use cursor-based pagination (items_page) and stay under the per-minute GraphQL complexity budget.',
      };
    default:
      return { acknowledged: true };
  }
}

export function executeExternalMcpTool(
  toolName: string,
  rawArgs: Record<string, any> = {},
  env: Record<string, string | undefined> = typeof process !== 'undefined' ? process.env : {}
): ExternalMcpExecutionResult {
  const tool = EXTERNAL_MCP_TOOLS_BY_NAME[toolName];
  if (!tool) {
    throw new Error(`Unknown external MCP tool: ${toolName}`);
  }

  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};
  const validationErrors = validateRequiredArgs(tool, args);
  const { configured, missingEnvVars } = getProviderCredentialStatus(tool.provider, env);

  if (validationErrors.length > 0) {
    return {
      success: false,
      tool: tool.name,
      provider: tool.provider,
      category: tool.category,
      mode: 'sandbox',
      credentialsConfigured: configured,
      missingEnvVars,
      validationErrors: validationErrors.map((field) => `Missing required argument: ${field}`),
      argumentsReceived: args,
      data: {},
      note: 'Input validation failed before execution.',
      executedAt: new Date().toISOString(),
    };
  }

  let data: Record<string, any>;
  if (tool.provider === 'shopify') {
    data = buildShopifySandboxData(tool.name, args);
  } else if (tool.provider === 'airtable_mcp') {
    data = buildAirtableSandboxData(tool.name, args);
  } else {
    data = buildMondaySandboxData(tool.name, args);
  }

  return {
    success: true,
    tool: tool.name,
    provider: tool.provider,
    category: tool.category,
    mode: 'sandbox',
    credentialsConfigured: configured,
    missingEnvVars,
    argumentsReceived: args,
    data,
    note: configured
      ? 'Credentials detected; returned deterministic sandbox response (no external write executed).'
      : `Sandbox response (${missingEnvVars.join(', ')} not configured in server environment).`,
    executedAt: new Date().toISOString(),
  };
}
