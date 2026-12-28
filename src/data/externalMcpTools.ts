export type ExternalMcpProvider = 'shopify' | 'airtable_mcp' | 'monday_mcp';

export interface ExternalMcpToolPreset {
  name: string;
  label: string;
  args: Record<string, any>;
}

export interface ExternalMcpJsonSchema {
  type: 'object';
  properties: Record<string, any>;
  required?: string[];
}

export interface ExternalMcpToolDefinition {
  id: string;
  name: string;
  provider: ExternalMcpProvider;
  company: string;
  category: string;
  badgeColor: string;
  readOnly: boolean;
  description: string;
  inputSchema: ExternalMcpJsonSchema;
  defaultArgs: Record<string, any>;
  presets: ExternalMcpToolPreset[];
}

export const EXTERNAL_MCP_PROVIDER_META: Record<
  ExternalMcpProvider,
  {
    label: string;
    shortLabel: string;
    company: string;
    badgeColor: string;
    envVars: string[];
    expectedCount: number;
  }
> = {
  shopify: {
    label: 'Shopify',
    shortLabel: 'Shopify',
    company: 'Shopify Commerce MCP',
    badgeColor: 'bg-lime-500/20 text-lime-300 border-lime-500/30',
    envVars: ['SHOPIFY_STORE_DOMAIN', 'SHOPIFY_ACCESS_TOKEN'],
    expectedCount: 16,
  },
  airtable_mcp: {
    label: 'Airtable',
    shortLabel: 'Airtable',
    company: 'Airtable Base MCP',
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
    envVars: ['AIRTABLE_API_KEY'],
    expectedCount: 10,
  },
  monday_mcp: {
    label: 'Monday.com',
    shortLabel: 'Monday',
    company: 'Monday.com Work OS MCP',
    badgeColor: 'bg-pink-500/20 text-pink-300 border-pink-500/30',
    envVars: ['MONDAY_API_TOKEN'],
    expectedCount: 35,
  },
};

function makeTool(
  provider: ExternalMcpProvider,
  name: string,
  category: string,
  description: string,
  inputSchema: ExternalMcpJsonSchema,
  defaultArgs: Record<string, any>,
  presets?: ExternalMcpToolPreset[],
  readOnly = true
): ExternalMcpToolDefinition {
  const meta = EXTERNAL_MCP_PROVIDER_META[provider];
  return {
    id: name,
    name,
    provider,
    company: meta.company,
    category,
    badgeColor: meta.badgeColor,
    readOnly,
    description,
    inputSchema,
    defaultArgs,
    presets: presets && presets.length > 0
      ? presets
      : [{ name: 'Default Payload', label: 'Default Payload', args: defaultArgs }],
  };
}

export const SHOPIFY_MCP_TOOLS: ExternalMcpToolDefinition[] = [
  makeTool(
    'shopify',
    'shopify:get-new-store-previews',
    'Store Creation',
    'Generate storefront theme and layout previews for a new Shopify store concept.',
    {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: 'Store concept or niche description.' },
        style: { type: 'string', description: 'Visual theme direction.' },
        currency: { type: 'string', description: 'ISO currency code.' },
      },
      required: ['prompt'],
    },
    { prompt: 'Institutional fintech merch & hardware store', style: 'minimal-dark', currency: 'USD' },
    [
      { name: 'Fintech Merch Preview', label: 'Fintech Store', args: { prompt: 'Institutional fintech merch & hardware store', style: 'minimal-dark', currency: 'USD' } },
      { name: 'Luxury Apparel Preview', label: 'Luxury Store', args: { prompt: 'Minimalist tailored menswear boutique', style: 'editorial', currency: 'GBP' } },
    ]
  ),
  makeTool(
    'shopify',
    'shopify:find-sample-product',
    'Store Creation',
    'Retrieve sample product metadata, variants, pricing, and imagery for store prototyping.',
    {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Product keyword or category.' },
        limit: { type: 'number', description: 'Maximum sample products to return.' },
      },
      required: ['query'],
    },
    { query: 'security key', limit: 3 },
    [
      { name: 'Hardware Security Key', label: 'Security Key', args: { query: 'security key', limit: 3 } },
      { name: 'Executive Desk Lamp', label: 'Desk Lamp', args: { query: 'minimal desk lamp', limit: 2 } },
    ]
  ),
  makeTool(
    'shopify',
    'shopify:find-mock-shop-catalogs',
    'Store Creation',
    'Browse mock Shopify storefront catalogs to seed sandbox commerce demos.',
    {
      type: 'object',
      properties: {
        industry: { type: 'string', description: 'Industry vertical filter.' },
        limit: { type: 'number', description: 'Max catalogs to return.' },
      },
    },
    { industry: 'technology', limit: 5 }
  ),
  makeTool(
    'shopify',
    'shopify:generate-domain-names',
    'Branding',
    'Suggest available-style domain names for a merchant brand or product line.',
    {
      type: 'object',
      properties: {
        brandConcept: { type: 'string', description: 'Business or brand description.' },
        tlds: { type: 'array', items: { type: 'string' }, description: 'Preferred TLDs.' },
        count: { type: 'number', description: 'Number of domain suggestions.' },
      },
      required: ['brandConcept'],
    },
    { brandConcept: 'autonomous treasury commerce', tlds: ['.com', '.dev', '.io'], count: 6 }
  ),
  makeTool(
    'shopify',
    'shopify:generate-business-names',
    'Branding',
    'Generate memorable brand and business name candidates from keywords.',
    {
      type: 'object',
      properties: {
        keywords: { type: 'array', items: { type: 'string' }, description: 'Seed keywords.' },
        tone: { type: 'string', description: 'Brand tone such as institutional, bold, or minimalist.' },
        count: { type: 'number', description: 'Number of business names.' },
      },
      required: ['keywords'],
    },
    { keywords: ['kronos', 'ledger', 'treasury'], tone: 'institutional', count: 6 }
  ),
  makeTool(
    'shopify',
    'shopify:search_products',
    'Catalog',
    'Search Shopify store products by keyword, SKU, vendor, or status.',
    {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query string.' },
        status: { type: 'string', enum: ['ACTIVE', 'DRAFT', 'ARCHIVED'] },
        limit: { type: 'number', description: 'Maximum results.' },
      },
    },
    { query: 'FIDO2', status: 'ACTIVE', limit: 10 },
    [
      { name: 'Active FIDO2 Products', label: 'FIDO2 Keys', args: { query: 'FIDO2', status: 'ACTIVE', limit: 10 } },
      { name: 'List All Active', label: 'All Active', args: { query: '', status: 'ACTIVE', limit: 25 } },
    ]
  ),
  makeTool(
    'shopify',
    'shopify:get-shop-info',
    'Store Admin',
    'Fetch Shopify shop profile, primary domain, currency, plan tier, and timezone.',
    {
      type: 'object',
      properties: {
        includeLocations: { type: 'boolean', description: 'Include fulfillment locations.' },
      },
    },
    { includeLocations: true }
  ),
  makeTool(
    'shopify',
    'shopify:get-product',
    'Catalog',
    'Fetch detailed Shopify product record including variants, inventory, and media by ID or handle.',
    {
      type: 'object',
      properties: {
        productId: { type: 'string', description: 'Shopify product GID or handle.' },
      },
      required: ['productId'],
    },
    { productId: 'gid://shopify/Product/90124581' }
  ),
  makeTool(
    'shopify',
    'shopify:list-orders',
    'Orders',
    'List Shopify orders filtered by fulfillment state, financial status, or date window.',
    {
      type: 'object',
      properties: {
        financialStatus: { type: 'string', enum: ['PAID', 'PENDING', 'REFUNDED', 'AUTHORIZED'] },
        fulfillmentStatus: { type: 'string', enum: ['FULFILLED', 'UNFULFILLED', 'PARTIAL'] },
        limit: { type: 'number' },
      },
    },
    { financialStatus: 'PAID', limit: 10 },
    [
      { name: 'Paid Orders', label: 'Paid Orders', args: { financialStatus: 'PAID', limit: 10 } },
      { name: 'Unfulfilled Queue', label: 'Unfulfilled', args: { fulfillmentStatus: 'UNFULFILLED', limit: 15 } },
    ]
  ),
  makeTool(
    'shopify',
    'shopify:get-order',
    'Orders',
    'Retrieve a specific Shopify order with line items, tax lines, and fulfillment events.',
    {
      type: 'object',
      properties: {
        orderId: { type: 'string', description: 'Order GID or order number (e.g. #1042).' },
      },
      required: ['orderId'],
    },
    { orderId: '#1042' }
  ),
  makeTool(
    'shopify',
    'shopify:list-customers',
    'Customers',
    'List Shopify customer profiles with lifetime spend, order count, and segment tags.',
    {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional filter query.' },
        limit: { type: 'number' },
      },
    },
    { query: 'tag:vip', limit: 10 }
  ),
  makeTool(
    'shopify',
    'shopify:get-inventory-levels',
    'Inventory',
    'Inspect available, committed, and incoming inventory counts across fulfillment locations.',
    {
      type: 'object',
      properties: {
        sku: { type: 'string', description: 'SKU identifier.' },
        locationId: { type: 'string', description: 'Optional location filter.' },
      },
    },
    { sku: 'KRONOS-KEY-01', locationId: 'gid://shopify/Location/1001' }
  ),
  makeTool(
    'shopify',
    'shopify:run-analytics-query',
    'Analytics',
    'Execute a read-only ShopifyQL analytics query over sales, orders, or conversion metrics.',
    {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'ShopifyQL query string.' },
        dateRange: { type: 'string', description: 'Relative range such as last_30_days.' },
      },
      required: ['query'],
    },
    { query: 'FROM sales SHOW net_sales, orders GROUP BY day SINCE -30d', dateRange: 'last_30_days' },
    [
      { name: '30-Day Net Sales', label: 'Net Sales (30d)', args: { query: 'FROM sales SHOW net_sales, orders GROUP BY day SINCE -30d', dateRange: 'last_30_days' } },
      { name: 'Top Channels', label: 'Top Channels', args: { query: 'FROM sales SHOW gross_sales GROUP BY sales_channel SINCE -90d', dateRange: 'last_90_days' } },
    ]
  ),
  makeTool(
    'shopify',
    'shopify:search_collections',
    'Catalog',
    'Search Shopify smart and custom collections by title or rule tag.',
    {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Collection search keyword.' },
        limit: { type: 'number' },
      },
    },
    { query: 'enterprise', limit: 10 }
  ),
  makeTool(
    'shopify',
    'shopify:get-collection',
    'Catalog',
    'Retrieve a Shopify collection record and its member product summary.',
    {
      type: 'object',
      properties: {
        collectionId: { type: 'string', description: 'Collection GID or handle.' },
        includeProducts: { type: 'boolean' },
      },
      required: ['collectionId'],
    },
    { collectionId: 'gid://shopify/Collection/550291', includeProducts: true }
  ),
  makeTool(
    'shopify',
    'shopify:search_docs_chunks',
    'Documentation',
    'Search Shopify Developer Docs chunks for Storefront, Admin GraphQL, and Liquid guidance.',
    {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: 'Documentation query.' },
        version: { type: 'string', description: 'API version such as 2026-01.' },
      },
      required: ['prompt'],
    },
    { prompt: 'Admin GraphQL orderCreate mutation idempotency', version: '2026-01' }
  ),
];

export const AIRTABLE_MCP_TOOLS: ExternalMcpToolDefinition[] = [
  makeTool(
    'airtable_mcp',
    'airtable_mcp:list_bases',
    'Discovery',
    'List all accessible Airtable bases with permission levels and IDs.',
    {
      type: 'object',
      properties: {
        offset: { type: 'string', description: 'Pagination cursor.' },
      },
    },
    {}
  ),
  makeTool(
    'airtable_mcp',
    'airtable_mcp:list_workspaces',
    'Discovery',
    'List Airtable workspaces and base counts for the authenticated account.',
    {
      type: 'object',
      properties: {
        includeBaseCounts: { type: 'boolean' },
      },
    },
    { includeBaseCounts: true }
  ),
  makeTool(
    'airtable_mcp',
    'airtable_mcp:search_bases',
    'Discovery',
    'Search Airtable bases by name, description, or domain tag.',
    {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search keyword.' },
      },
      required: ['query'],
    },
    { query: 'Citi' }
  ),
  makeTool(
    'airtable_mcp',
    'airtable_mcp:list_tables_for_base',
    'Schema',
    'List tables, primary fields, and view counts inside a specified Airtable base.',
    {
      type: 'object',
      properties: {
        baseId: { type: 'string', description: 'Airtable base ID (e.g. appXXXXXXXXXXXXXX).' },
      },
      required: ['baseId'],
    },
    { baseId: 'appKronosOps0001' }
  ),
  makeTool(
    'airtable_mcp',
    'airtable_mcp:get_table_schema',
    'Schema',
    'Inspect full field types, options, formulas, and linked-record relationships for an Airtable table.',
    {
      type: 'object',
      properties: {
        baseId: { type: 'string' },
        tableId: { type: 'string' },
      },
      required: ['baseId', 'tableId'],
    },
    { baseId: 'appKronosOps0001', tableId: 'tblIntegrations01' }
  ),
  makeTool(
    'airtable_mcp',
    'airtable_mcp:list_records_for_table',
    'Records',
    'List records from an Airtable table with optional view, field projection, and pagination.',
    {
      type: 'object',
      properties: {
        baseId: { type: 'string' },
        tableId: { type: 'string' },
        maxRecords: { type: 'number' },
        view: { type: 'string' },
      },
      required: ['baseId', 'tableId'],
    },
    { baseId: 'appKronosOps0001', tableId: 'tblIntegrations01', maxRecords: 10, view: 'Grid view' }
  ),
  makeTool(
    'airtable_mcp',
    'airtable_mcp:search_records',
    'Records',
    'Search Airtable table records using a keyword query or filterByFormula expression.',
    {
      type: 'object',
      properties: {
        baseId: { type: 'string' },
        tableId: { type: 'string' },
        query: { type: 'string' },
        filterByFormula: { type: 'string' },
      },
      required: ['baseId', 'tableId'],
    },
    { baseId: 'appKronosOps0001', tableId: 'tblIntegrations01', query: 'OpenAPI', filterByFormula: "{Status}='Approved'" }
  ),
  makeTool(
    'airtable_mcp',
    'airtable_mcp:search_candidate_linked_records',
    'Records',
    'Find candidate records in a linked target table to establish accurate relational references.',
    {
      type: 'object',
      properties: {
        baseId: { type: 'string' },
        targetTableId: { type: 'string' },
        searchTerm: { type: 'string' },
        limit: { type: 'number' },
      },
      required: ['baseId', 'targetTableId', 'searchTerm'],
    },
    { baseId: 'appKronosOps0001', targetTableId: 'tblOwners0001', searchTerm: 'Markets Tech', limit: 5 }
  ),
  makeTool(
    'airtable_mcp',
    'airtable_mcp:list_automation_runs',
    'Automations',
    'Retrieve recent Airtable automation run logs including status, trigger type, and duration.',
    {
      type: 'object',
      properties: {
        baseId: { type: 'string' },
        automationId: { type: 'string' },
        status: { type: 'string', enum: ['SUCCESS', 'FAILED', 'RUNNING'] },
        limit: { type: 'number' },
      },
      required: ['baseId'],
    },
    { baseId: 'appKronosOps0001', limit: 10 }
  ),
  makeTool(
    'airtable_mcp',
    'airtable_mcp:analyze_table',
    'Analytics',
    'Compute summary statistics, null rates, and category distributions for an Airtable table.',
    {
      type: 'object',
      properties: {
        baseId: { type: 'string' },
        tableId: { type: 'string' },
        groupByField: { type: 'string' },
      },
      required: ['baseId', 'tableId'],
    },
    { baseId: 'appKronosOps0001', tableId: 'tblIntegrations01', groupByField: 'Status' }
  ),
];

export const MONDAY_MCP_TOOLS: ExternalMcpToolDefinition[] = [
  makeTool(
    'monday_mcp',
    'monday_mcp:get_board_items_page',
    'Boards & Items',
    'Fetch a paginated list of items and column values from a Monday.com board.',
    {
      type: 'object',
      properties: {
        boardId: { type: 'string' },
        limit: { type: 'number' },
        cursor: { type: 'string' },
      },
      required: ['boardId'],
    },
    { boardId: '982041120', limit: 25 }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_updates',
    'Boards & Items',
    'Retrieve update threads, replies, and mentions for an item or board.',
    {
      type: 'object',
      properties: {
        boardId: { type: 'string' },
        itemId: { type: 'string' },
        limit: { type: 'number' },
      },
    },
    { boardId: '982041120', itemId: '410928311', limit: 10 }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_board_activity',
    'Boards & Items',
    'Inspect board activity audit logs including column updates, moves, and creations.',
    {
      type: 'object',
      properties: {
        boardId: { type: 'string' },
        limit: { type: 'number' },
        from: { type: 'string' },
      },
      required: ['boardId'],
    },
    { boardId: '982041120', limit: 20 }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_board_info',
    'Boards & Items',
    'Return board schema metadata including groups, columns, owners, and item count.',
    {
      type: 'object',
      properties: {
        boardId: { type: 'string' },
      },
      required: ['boardId'],
    },
    { boardId: '982041120' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:list_users_and_teams',
    'Workspace',
    'List workspace users, roles, emails, and assigned Monday.com teams.',
    {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['ALL', 'NON_GUESTS', 'ADMINS'] },
        limit: { type: 'number' },
      },
    },
    { kind: 'ALL', limit: 25 }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_form',
    'Forms',
    'Fetch WorkForm schema, questions, validation rules, and target board mapping.',
    {
      type: 'object',
      properties: {
        formToken: { type: 'string' },
      },
      required: ['formToken'],
    },
    { formToken: 'wkform_intake_citi_01' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_column_type_info',
    'Schema',
    'Retrieve JSON configuration schema and capabilities for a Monday.com column type.',
    {
      type: 'object',
      properties: {
        columnType: { type: 'string' },
      },
      required: ['columnType'],
    },
    { columnType: 'status' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_type_details',
    'Schema',
    'Inspect GraphQL type fields, arguments, and enums in the Monday.com API schema.',
    {
      type: 'object',
      properties: {
        typeName: { type: 'string' },
      },
      required: ['typeName'],
    },
    { typeName: 'Board' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:read_docs',
    'Docs',
    'Read Monday WorkDocs content blocks and metadata by document or workspace ID.',
    {
      type: 'object',
      properties: {
        docIds: { type: 'array', items: { type: 'string' } },
        limit: { type: 'number' },
      },
    },
    { docIds: ['doc_7741002'], limit: 10 }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:workspace_info',
    'Workspace',
    'Fetch metadata, owners, plan tier, and settings for a specific workspace.',
    {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
      },
      required: ['workspaceId'],
    },
    { workspaceId: 'ws_kronos_markets_01' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:list_workspaces',
    'Workspace',
    'List all Monday.com workspaces accessible to the connected user.',
    {
      type: 'object',
      properties: {
        limit: { type: 'number' },
      },
    },
    { limit: 20 }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:board_insights',
    'Analytics',
    'Summarize bottlenecks, overdue tasks, owner workload, and status breakdown for a board.',
    {
      type: 'object',
      properties: {
        boardId: { type: 'string' },
        focus: { type: 'string', enum: ['ALL', 'OVERDUE', 'WORKLOAD', 'STATUS'] },
      },
      required: ['boardId'],
    },
    { boardId: '982041120', focus: 'ALL' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_user_context',
    'Workspace',
    'Return the authenticated user profile, assigned teams, recent boards, and preferences.',
    {
      type: 'object',
      properties: {
        includeRecentBoards: { type: 'boolean' },
      },
    },
    { includeRecentBoards: true }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_assets',
    'Files',
    'Fetch file asset metadata, MIME types, sizes, and upload timestamps for items or boards.',
    {
      type: 'object',
      properties: {
        assetIds: { type: 'array', items: { type: 'string' } },
      },
    },
    { assetIds: ['asset_991044', 'asset_991045'] }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:list_automations',
    'Automations',
    'List board automation recipes, trigger types, actions, and active status.',
    {
      type: 'object',
      properties: {
        boardId: { type: 'string' },
        activeOnly: { type: 'boolean' },
      },
    },
    { boardId: '982041120', activeOnly: true }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_automation_runs',
    'Automations',
    'Retrieve execution history for Monday.com board automations.',
    {
      type: 'object',
      properties: {
        automationId: { type: 'string' },
        status: { type: 'string', enum: ['SUCCEEDED', 'FAILED', 'PENDING'] },
        limit: { type: 'number' },
      },
    },
    { automationId: 'auto_44190', limit: 15 }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_automation_statistics',
    'Automations',
    'Fetch aggregate automation throughput, success rate, and quota consumption metrics.',
    {
      type: 'object',
      properties: {
        windowDays: { type: 'number' },
      },
    },
    { windowDays: 30 }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_monday_dev_sprints_boards',
    'Monday Dev',
    'Locate sprint tracking boards associated with a monday dev product workspace.',
    {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
      },
    },
    { workspaceId: 'ws_kronos_markets_01' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_sprints_metadata',
    'Monday Dev',
    'Return sprint list, start/end dates, active sprint flag, and goal statements.',
    {
      type: 'object',
      properties: {
        boardId: { type: 'string' },
        includeCompleted: { type: 'boolean' },
      },
      required: ['boardId'],
    },
    { boardId: '982041120', includeCompleted: true }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_sprint_summary',
    'Monday Dev',
    'Generate velocity, story-point completion, scope creep, and blocker summary for a sprint.',
    {
      type: 'object',
      properties: {
        sprintId: { type: 'string' },
      },
      required: ['sprintId'],
    },
    { sprintId: 'sprint_2026_q4_06' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:vibe_list',
    'Vibe Apps',
    'List generated Monday Vibe apps in the workspace with status and versions.',
    {
      type: 'object',
      properties: {
        workspaceId: { type: 'string' },
      },
    },
    { workspaceId: 'ws_kronos_markets_01' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:vibe_get',
    'Vibe Apps',
    'Inspect configuration, connected boards, and deployment status for a specific Vibe app.',
    {
      type: 'object',
      properties: {
        appId: { type: 'string' },
      },
      required: ['appId'],
    },
    { appId: 'vibe_treasury_cockpit_01' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:vibe_ask',
    'Vibe Apps',
    'Submit a read-only question or refinement query against a Vibe app definition.',
    {
      type: 'object',
      properties: {
        appId: { type: 'string' },
        question: { type: 'string' },
      },
      required: ['appId', 'question'],
    },
    { appId: 'vibe_treasury_cockpit_01', question: 'Which boards supply the risk metrics panel?' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:invoke_process_planner',
    'Workflows',
    'Plan a structured Monday.com board, automation, and workflow rollout from a business goal.',
    {
      type: 'object',
      properties: {
        goal: { type: 'string' },
        teamSize: { type: 'number' },
      },
      required: ['goal'],
    },
    { goal: 'Launch institutional API onboarding with SLA escalation', teamSize: 12 }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:validate_workflow',
    'Workflows',
    'Validate a Monday.com workflow graph for unreachable nodes, missing fields, and permission errors.',
    {
      type: 'object',
      properties: {
        workflowDefinition: { type: 'object' },
      },
      required: ['workflowDefinition'],
    },
    {
      workflowDefinition: {
        trigger: 'status_changed',
        conditions: [{ column: 'priority', equals: 'Critical' }],
        actions: ['notify_channel', 'create_subitem'],
      },
    }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_run_once_trigger_entities',
    'Workflows',
    'List eligible entities (boards, items, groups) available for a run-once workflow trigger.',
    {
      type: 'object',
      properties: {
        workflowId: { type: 'string' },
      },
      required: ['workflowId'],
    },
    { workflowId: 'wf_compliance_gate_01' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_workflow_run_once_status',
    'Workflows',
    'Check execution status and item processing counts for a run-once workflow job.',
    {
      type: 'object',
      properties: {
        runId: { type: 'string' },
      },
      required: ['runId'],
    },
    { runId: 'run_9982104' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:explore_meetings',
    'Meetings',
    'Browse recent recorded meetings, participants, and duration metadata.',
    {
      type: 'object',
      properties: {
        limit: { type: 'number' },
        participant: { type: 'string' },
      },
    },
    { limit: 10 }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:search_meetings_content',
    'Meetings',
    'Semantic and keyword search across meeting transcripts, summaries, and action items.',
    {
      type: 'object',
      properties: {
        query: { type: 'string' },
        limit: { type: 'number' },
      },
      required: ['query'],
    },
    { query: 'OpenTelemetry SLA', limit: 5 }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_meetings_content',
    'Meetings',
    'Retrieve structured transcript excerpts, decisions, and action items for a meeting ID.',
    {
      type: 'object',
      properties: {
        meetingId: { type: 'string' },
        includeTranscript: { type: 'boolean' },
      },
      required: ['meetingId'],
    },
    { meetingId: 'mtg_exec_2026_12_18', includeTranscript: true }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:agent_catalog',
    'AI & Actions',
    'List available Monday.com AI agents, capabilities, and input contracts.',
    {
      type: 'object',
      properties: {
        category: { type: 'string' },
      },
    },
    { category: 'ALL' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:search',
    'Discovery',
    'Universal search across Monday.com boards, items, docs, workspaces, and people.',
    {
      type: 'object',
      properties: {
        query: { type: 'string' },
        entityTypes: { type: 'array', items: { type: 'string' } },
        limit: { type: 'number' },
      },
      required: ['query'],
    },
    { query: 'MCP rollout', entityTypes: ['board', 'item', 'doc'], limit: 10 }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_action',
    'AI & Actions',
    'Retrieve parameter schema, permissions, and output contract for a specific Monday action ID.',
    {
      type: 'object',
      properties: {
        actionId: { type: 'string' },
      },
      required: ['actionId'],
    },
    { actionId: 'change_status_column_value' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:list_actions',
    'AI & Actions',
    'List registered Monday.com workflow and agent actions with category metadata.',
    {
      type: 'object',
      properties: {
        category: { type: 'string' },
      },
    },
    { category: 'ALL' }
  ),
  makeTool(
    'monday_mcp',
    'monday_mcp:get_monday_knowledge',
    'AI & Actions',
    'Search Monday.com product knowledge base for best practices, limits, and API patterns.',
    {
      type: 'object',
      properties: {
        topic: { type: 'string' },
      },
      required: ['topic'],
    },
    { topic: 'GraphQL complexity budgets and cursor pagination' }
  ),
];

export const EXTERNAL_MCP_TOOLS: ExternalMcpToolDefinition[] = [
  ...SHOPIFY_MCP_TOOLS,
  ...AIRTABLE_MCP_TOOLS,
  ...MONDAY_MCP_TOOLS,
];

export const EXTERNAL_MCP_TOOLS_BY_NAME: Record<string, ExternalMcpToolDefinition> = Object.fromEntries(
  EXTERNAL_MCP_TOOLS.map((tool) => [tool.name, tool])
);

export function isExternalMcpTool(toolName: string): boolean {
  return Object.prototype.hasOwnProperty.call(EXTERNAL_MCP_TOOLS_BY_NAME, toolName);
}

export function getExternalMcpProviderSummary() {
  return {
    shopify: SHOPIFY_MCP_TOOLS.length,
    airtable_mcp: AIRTABLE_MCP_TOOLS.length,
    monday_mcp: MONDAY_MCP_TOOLS.length,
    total: EXTERNAL_MCP_TOOLS.length,
  };
}
