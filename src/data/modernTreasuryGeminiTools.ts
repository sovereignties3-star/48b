// Modern Treasury GraphQL + Gemini Function Calling Tool Definitions
// Copyright James Burvel O'Callaghan III — President Citibank Demo Business Inc.

export interface ModernTreasuryGeminiToolDef {
  id: string;
  name: string;
  type: 'query' | 'mutation';
  category: 'Balance & Reporting' | 'Bulk Import & Validation' | 'Billing & Calendar';
  persistedQueryHash: string;
  body: string;
  gemini_tool_definition: {
    name: string;
    description: string;
    function_declaration: {
      name: string;
      description: string;
      parameters: {
        type: 'object';
        properties: Record<string, Record<string, unknown>>;
        required: string[];
      };
    };
  };
  execution_details: {
    graphql_type: 'query' | 'mutation';
    graphql_query_body: string;
  };
}

function deterministicHash(seed: string): string {
  // Pure deterministic 64-hex hash suitable for both browser & Node without importing node:crypto
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  let h3 = 0x85ebca6b;
  let h4 = 0xc2b2ae35;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
    h3 = Math.imul(h3 ^ (ch * 31), 0xc2b2ae35) >>> 0;
    h4 = Math.imul(h4 ^ (ch + 17), 0x27d4eb2f) >>> 0;
  }
  const part = (n: number) => n.toString(16).padStart(8, '0');
  return `${part(h1)}${part(h2)}${part(h3)}${part(h4)}${part(h1 ^ h3)}${part(h2 ^ h4)}${part(h1 + h2 >>> 0)}${part(h3 + h4 >>> 0)}`;
}

function makeDisplayColumnTool(
  name: string,
  description: string,
  category: ModernTreasuryGeminiToolDef['category'],
  body: string,
  properties: Record<string, Record<string, unknown>>,
  required: string[] = []
): ModernTreasuryGeminiToolDef {
  return {
    id: 'REDACTED',
    name,
    type: 'query',
    category,
    persistedQueryHash: deterministicHash(`MT_GQL_${name}`),
    body,
    gemini_tool_definition: {
      name,
      description,
      function_declaration: {
        name,
        description,
        parameters: {
          type: 'object',
          properties,
          required,
        },
      },
    },
    execution_details: {
      graphql_type: 'query',
      graphql_query_body: body,
    },
  };
}

function makeMutationTool(
  name: string,
  description: string,
  category: ModernTreasuryGeminiToolDef['category'],
  body: string,
  properties: Record<string, Record<string, unknown>>,
  required: string[] = ['input']
): ModernTreasuryGeminiToolDef {
  return {
    id: 'REDACTED',
    name,
    type: 'mutation',
    category,
    persistedQueryHash: deterministicHash(`MT_GQL_${name}`),
    body,
    gemini_tool_definition: {
      name,
      description,
      function_declaration: {
        name,
        description,
        parameters: {
          type: 'object',
          properties,
          required,
        },
      },
    },
    execution_details: {
      graphql_type: 'mutation',
      graphql_query_body: body,
    },
  };
}

export const MODERN_TREASURY_GEMINI_TOOLS: ModernTreasuryGeminiToolDef[] = [
  makeDisplayColumnTool(
    'BalanceListView',
    "Fetches financial balance data, reports, or detailed views for 'Balance'. It supports filtering and pagination.",
    'Balance & Reporting',
    `query BalanceListView($id: ID, $asOfDate: ISO8601Date, $first: Int, $after: String, $last: Int, $before: String) {\n  balances(id: $id, asOfDate: $asOfDate, first: $first, after: $after, last: $last, before: $before) {\n    edges { node { id amount asOfDate asOfTime currency balanceType valueDate vendorCode vendorCodeType __typename } __typename }\n    pageInfo { startCursor endCursor hasNextPage hasPreviousPage __typename }\n    __typename\n  }\n}`,
    {
      id: { type: 'string', description: 'Unique identifier for the resource.' },
      asOfDate: { type: 'string', format: 'date', description: "An ISO8601 date string (e.g., 'YYYY-MM-DD')." },
      first: { type: 'integer', description: 'An integer value.' },
      after: { type: 'string', description: 'A text string.' },
      last: { type: 'integer', description: 'An integer value.' },
      before: { type: 'string', description: 'A text string.' },
    }
  ),
  makeDisplayColumnTool(
    'BalanceReportDetailsTable',
    "Fetches financial balance data, reports, or detailed views for 'BalanceReportDetails'. This operation is read-only.",
    'Balance & Reporting',
    `query BalanceReportDetailsTable($id: ID!) {\n  balanceReport(id: $id) {\n    id asOf accountShort currency prettyAvailableAmount prettyLedgerAmount balanceReportType __typename\n  }\n  displayColumns(resource: balance_report, viewType: details_table) {\n    label id type resource sortColumn __typename\n  }\n}`,
    { id: { type: 'string', description: 'Unique identifier for the resource.' } },
    ['id']
  ),
  makeDisplayColumnTool(
    'BalanceReportListView',
    "Fetches financial balance data, reports, or detailed views for 'BalanceReport'. It supports filtering and pagination.",
    'Balance & Reporting',
    `query BalanceReportListView($internalAccountIds: [String!]!, $asOfDate: DateFilterInput, $balanceReportType: BalanceReportTypeEnum, $first: Int, $after: String, $last: Int, $before: String) {\n  balanceReports(internalAccountIds: $internalAccountIds, asOfDate: $asOfDate, balanceReportType: $balanceReportType, first: $first, after: $after, last: $last, before: $before) {\n    edges { node { id asOf accountShort currency prettyAvailableAmount prettyLedgerAmount balanceReportType __typename } __typename }\n    pageInfo { startCursor endCursor hasNextPage hasPreviousPage __typename }\n    __typename\n  }\n}`,
    {
      internalAccountIds: { type: 'array', items: { type: 'string' }, description: "A list of 'String' values for parameter 'internalAccountIds'." },
      asOfDate: { type: 'object', description: 'DateFilterInput with eq, gt, gte, lt, lte.' },
      balanceReportType: { type: 'string', description: 'An enumerated value for BalanceReportTypeEnum.' },
      first: { type: 'integer', description: 'An integer value.' },
      after: { type: 'string', description: 'A text string.' },
      last: { type: 'integer', description: 'An integer value.' },
      before: { type: 'string', description: 'A text string.' },
    },
    ['internalAccountIds']
  ),
  makeDisplayColumnTool(
    'BalanceReportsReportsView',
    "Fetches financial balance data, reports, or detailed views for 'BalanceReportsReports'. It supports filtering and pagination.",
    'Balance & Reporting',
    `query BalanceReportsReportsView($first: Int, $after: String, $last: Int, $before: String, $asOfDate: DateFilterInput, $internalAccountIds: [String!] = [], $balanceReportType: BalanceReportTypeEnum) {\n  balanceReports(first: $first, after: $after, last: $last, before: $before, asOfDate: $asOfDate, internalAccountIds: $internalAccountIds, balanceReportType: $balanceReportType) {\n    pageInfo { startCursor endCursor hasNextPage hasPreviousPage __typename }\n    edges { node { id internalAccountId accountShort availableAmount currency prettyAvailableAmount prettyLedgerAmount balanceReportType asOf asOfDate __typename } cursor __typename }\n    __typename\n  }\n}`,
    {
      first: { type: 'integer', description: 'An integer value.' },
      after: { type: 'string', description: 'A text string.' },
      last: { type: 'integer', description: 'An integer value.' },
      before: { type: 'string', description: 'A text string.' },
      asOfDate: { type: 'object', description: 'DateFilterInput.' },
      internalAccountIds: { type: 'array', items: { type: 'string' }, description: 'Internal account IDs.' },
      balanceReportType: { type: 'string', description: 'BalanceReportTypeEnum.' },
    }
  ),
  makeDisplayColumnTool(
    'BankingHolidays',
    'Retrieves a list of banking holidays. This operation is read-only.',
    'Billing & Calendar',
    `query BankingHolidays {\n  bankingHolidays {\n    vendorName\n    vendorTime\n    __typename\n  }\n}`,
    {}
  ),
  makeDisplayColumnTool(
    'BillingDataView',
    "Accesses billing information and subscription settings for 'BillingData'. This operation is read-only.",
    'Billing & Calendar',
    `query BillingDataView {\n  billingData {\n    ordwaySubscriptionSettings { planId isActiveSubscription nextChargeDate billingContacts { name email path __typename } invoices { id date amount pdfUrl __typename } selfServePlanId __typename }\n    billingSettings { last4 network expiry __typename }\n    canViewBillingUsage\n    __typename\n  }\n  currentOrganization { creationSource __typename }\n  usersUnpaginated { name email __typename }\n}`,
    {}
  ),
  makeMutationTool(
    'BulkCreateAccountAchSettings',
    "Initiates a bulk creation of 'account ach settings' records. Use for large-scale data ingestion. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation BulkCreateAccountAchSettings($input: BulkCreateAccountACHSettingsInput!) {\n  bulkCreateAccountAchSettings(input: $input) { connectionBulkImport { id __typename } errors __typename }\n}`,
    { input: { type: 'object', description: 'BulkCreateAccountACHSettingsInput.' } }
  ),
  makeMutationTool(
    'BulkCreateAccountCapabilities',
    "Initiates a bulk creation of 'account capabilities' records. Use for large-scale data ingestion. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation BulkCreateAccountCapabilities($input: BulkCreateAccountCapabilitiesInput!) {\n  bulkCreateAccountCapabilities(input: $input) { connectionBulkImport { id __typename } errors __typename }\n}`,
    { input: { type: 'object', description: 'BulkCreateAccountCapabilitiesInput.' } }
  ),
  makeMutationTool(
    'BulkCreateCounterparties',
    "Initiates a bulk creation of 'counterparties' records. Use for large-scale data ingestion. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation BulkCreateCounterparties($input: BulkCreateCounterpartiesInput!) {\n  bulkCreateCounterparties(input: $input) { bulkImportId __typename }\n}`,
    { input: { type: 'object', description: 'BulkCreateCounterpartiesInput.' } }
  ),
  makeMutationTool(
    'BulkCreateExpectedPayments',
    "Initiates a bulk creation of 'expected payments' records. Use for large-scale data ingestion. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation BulkCreateExpectedPayments($input: BulkCreateExpectedPaymentsInput!) {\n  bulkCreateExpectedPayments(input: $input) { bulkImportId __typename }\n}`,
    { input: { type: 'object', description: 'BulkCreateExpectedPaymentsInput.' } }
  ),
  makeMutationTool(
    'BulkCreateInternalAccounts',
    "Initiates a bulk creation of 'internal accounts' records. Use for large-scale data ingestion. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation BulkCreateInternalAccounts($input: BulkCreateInternalAccountsInput!) {\n  bulkCreateInternalAccounts(input: $input) { connectionBulkImport { id __typename } errors __typename }\n}`,
    { input: { type: 'object', description: 'BulkCreateInternalAccountsInput.' } }
  ),
  makeMutationTool(
    'BulkCreateInvoices',
    "Initiates a bulk creation of 'invoices' records. Use for large-scale data ingestion. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation BulkCreateInvoices($input: BulkCreateInvoicesInput!) {\n  bulkCreateInvoices(input: $input) { bulkImportId __typename }\n}`,
    { input: { type: 'object', description: 'BulkCreateInvoicesInput.' } }
  ),
  makeMutationTool(
    'BulkCreatePaymentOrders',
    "Initiates a bulk creation of 'payment orders' records. Use for large-scale data ingestion. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation BulkCreatePaymentOrders($input: BulkCreatePaymentOrdersInput!) {\n  bulkCreatePaymentOrders(input: $input) { bulkImportId __typename }\n}`,
    { input: { type: 'object', description: 'BulkCreatePaymentOrdersInput.' } }
  ),
  makeDisplayColumnTool(
    'BulkErrorDetailsTable',
    "Retrieves details, status, or entities related to bulk import and processing operations for 'BulkErrorDetails'. This operation is read-only.",
    'Bulk Import & Validation',
    `query BulkErrorDetailsTable($id: ID!) {\n  bulkError(id: $id) { id requestErrors createdAt __typename }\n  displayColumns(resource: bulk_error, viewType: details_table) { label id type resource sortColumn __typename }\n}`,
    { id: { type: 'string', description: 'Unique identifier for the resource.' } },
    ['id']
  ),
  makeDisplayColumnTool(
    'BulkImportDetailsTable',
    "Retrieves details, status, or entities related to bulk import and processing operations for 'BulkImportDetails'. This operation is read-only.",
    'Bulk Import & Validation',
    `query BulkImportDetailsTable($id: ID, $entityId: ID, $entityType: String) {\n  bulkImport(id: $id, entityId: $entityId, entityType: $entityType) { id user { id name path __typename } createdAt prettyResourceType filename prettyStatus __typename }\n  displayColumns(resource: bulk_import, viewType: details_table) { label id type resource sortColumn __typename }\n}`,
    {
      id: { type: 'string', description: 'Unique identifier for the resource.' },
      entityId: { type: 'string', description: 'Unique identifier for the entity.' },
      entityType: { type: 'string', description: 'Entity type string.' },
    }
  ),
  makeDisplayColumnTool(
    'BulkImportEntitiesView',
    "Retrieves details, status, or entities related to bulk import and processing operations for 'BulkImportEntities'. It supports filtering and pagination.",
    'Bulk Import & Validation',
    `query BulkImportEntitiesView($bulkImportId: ID!, $first: Int, $after: String, $last: Int, $before: String) {\n  bulkImportEntities(bulkImportId: $bulkImportId, first: $first, after: $after, last: $last, before: $before) {\n    pageInfo { startCursor endCursor hasNextPage hasPreviousPage __typename }\n    edges { node { __typename } __typename }\n    __typename\n  }\n}`,
    {
      bulkImportId: { type: 'string', description: 'Unique identifier for the bulk import.' },
      first: { type: 'integer', description: 'An integer value.' },
      after: { type: 'string', description: 'Cursor.' },
      last: { type: 'integer', description: 'An integer value.' },
      before: { type: 'string', description: 'Cursor.' },
    },
    ['bulkImportId']
  ),
  makeDisplayColumnTool(
    'BulkImportListView',
    "Retrieves details, status, or entities related to bulk import and processing operations for 'BulkImport'. It supports filtering and pagination.",
    'Bulk Import & Validation',
    `query BulkImportListView($bulkImportId: ID, $resourceType: String, $createdAt: DateTimeFilterInput, $userId: ID, $filename: String, $first: Int, $after: String, $last: Int, $before: String) {\n  bulkImports(bulkImportId: $bulkImportId, resourceType: $resourceType, createdAt: $createdAt, userId: $userId, filename: $filename, first: $first, after: $after, last: $last, before: $before) {\n    edges { node { id createdAt prettyResourceType filename prettyStatus path __typename } __typename }\n    pageInfo { startCursor endCursor hasNextPage hasPreviousPage __typename }\n    __typename\n  }\n}`,
    {
      bulkImportId: { type: 'string', description: 'Unique identifier.' },
      resourceType: { type: 'string', description: 'Resource type.' },
      createdAt: { type: 'object', description: 'DateTimeFilterInput.' },
      userId: { type: 'string', description: 'User ID.' },
      filename: { type: 'string', description: 'Filename.' },
      first: { type: 'integer', description: 'Limit.' },
      after: { type: 'string', description: 'Cursor.' },
      last: { type: 'integer', description: 'Limit.' },
      before: { type: 'string', description: 'Cursor.' },
    }
  ),
  makeDisplayColumnTool(
    'BulkImportView',
    "Retrieves details, status, or entities related to bulk import and processing operations for 'BulkImport'. This operation is read-only.",
    'Bulk Import & Validation',
    `query BulkImportView($id: ID!) {\n  bulkImport(id: $id) { id createdAt resourceType liveMode userId resourceCount prettyResourceType visibleResourceCount user { id name __typename } fileUrl filename prettyStatus __typename }\n}`,
    { id: { type: 'string', description: 'Unique identifier.' } },
    ['id']
  ),
  makeDisplayColumnTool(
    'BulkImportsHome',
    "Retrieves details, status, or entities related to bulk import and processing operations for 'BulkImports'. It supports filtering and pagination.",
    'Bulk Import & Validation',
    `query BulkImportsHome($first: Int, $after: String, $last: Int, $before: String, $resourceType: String, $createdAt: DateTimeFilterInput, $bulkImportId: ID, $userId: ID, $filename: String) {\n  bulkImports(first: $first, after: $after, last: $last, before: $before, resourceType: $resourceType, createdAt: $createdAt, bulkImportId: $bulkImportId, userId: $userId, filename: $filename) {\n    pageInfo { startCursor endCursor hasNextPage hasPreviousPage __typename }\n    edges { node { id createdAt path resourceType prettyResourceType filename prettyStatus __typename } cursor __typename }\n    __typename\n  }\n}`,
    {
      first: { type: 'integer', description: 'An integer value.' },
      after: { type: 'string', description: 'Cursor.' },
      last: { type: 'integer', description: 'An integer value.' },
      before: { type: 'string', description: 'Cursor.' },
      resourceType: { type: 'string', description: 'Resource type.' },
      createdAt: { type: 'object', description: 'DateTimeFilterInput.' },
      bulkImportId: { type: 'string', description: 'Bulk import ID.' },
      userId: { type: 'string', description: 'User ID.' },
      filename: { type: 'string', description: 'Filename.' },
    }
  ),
  makeMutationTool(
    'BulkLinkEntities',
    'Performs bulk linking of entities. This operation modifies data or triggers a process.',
    'Bulk Import & Validation',
    `mutation BulkLinkEntities($input: BulkLinkEntitiesInput!) {\n  bulkLinkEntities(input: $input) { jobId errors __typename }\n}`,
    { input: { type: 'object', description: 'BulkLinkEntitiesInput.' } }
  ),
  makeMutationTool(
    'BulkRefreshCustomEmailDomainVerificationStatus',
    'Refreshes status for bulk items like custom email domains. This operation modifies data or triggers a process.',
    'Bulk Import & Validation',
    `mutation BulkRefreshCustomEmailDomainVerificationStatus($input: BulkRefreshCustomEmailDomainVerificationStatusInput!) {\n  bulkRefreshCustomEmailDomainVerificationStatus(input: $input) { customEmailDomains { id domain verificationStatus __typename } __typename }\n}`,
    { input: { type: 'object', description: 'BulkRefreshCustomEmailDomainVerificationStatusInput.' } }
  ),
  makeDisplayColumnTool(
    'BulkRequestDetailsTable',
    "Retrieves details, status, or entities related to bulk import and processing operations for 'BulkRequestDetails'. This operation is read-only.",
    'Bulk Import & Validation',
    `query BulkRequestDetailsTable($id: ID!) {\n  bulkRequest(id: $id) { id path prettyStatus statusIndicator statusDescriptor statusVerbose prettyActionType prettyResourceType totalResourceCount successResultCount failedResultCount createdAt updatedAt __typename }\n  displayColumns(resource: bulk_request, viewType: details_table) { label id type resource sortColumn __typename }\n}`,
    { id: { type: 'string', description: 'Unique identifier.' } },
    ['id']
  ),
  makeDisplayColumnTool(
    'BulkRequestListView',
    "Retrieves details, status, or entities related to bulk import and processing operations for 'BulkRequest'. It supports filtering and pagination.",
    'Bulk Import & Validation',
    `query BulkRequestListView($id: ID, $status: BulkRequestStatusEnum, $resourceType: BulkRequestResourceEnum, $first: Int, $after: String, $last: Int, $before: String) {\n  bulkRequests(id: $id, status: $status, resourceType: $resourceType, first: $first, after: $after, last: $last, before: $before) {\n    edges { node { id prettyStatus prettyActionType prettyResourceType totalResourceCount successResultCount failedResultCount createdAt updatedAt path __typename } __typename }\n    pageInfo { startCursor endCursor hasNextPage hasPreviousPage __typename }\n    __typename\n  }\n}`,
    {
      id: { type: 'string', description: 'Unique identifier.' },
      status: { type: 'string', description: 'BulkRequestStatusEnum.' },
      resourceType: { type: 'string', description: 'BulkRequestResourceEnum.' },
      first: { type: 'integer', description: 'An integer value.' },
      after: { type: 'string', description: 'Cursor.' },
      last: { type: 'integer', description: 'An integer value.' },
      before: { type: 'string', description: 'Cursor.' },
    }
  ),
  makeDisplayColumnTool(
    'BulkResultDetailsTable',
    "Retrieves details, status, or entities related to bulk import and processing operations for 'BulkResultDetails'. This operation is read-only.",
    'Bulk Import & Validation',
    `query BulkResultDetailsTable($id: ID!, $showPii: Boolean) {\n  bulkResult(id: $id, showPii: $showPii) { id path prettyStatus statusIndicator statusDescriptor statusVerbose bulkResultableType bulkResultableId bulkResultablePath errors createdAt updatedAt __typename }\n  displayColumns(resource: bulk_result, viewType: details_table) { label id type resource sortColumn __typename }\n}`,
    {
      id: { type: 'string', description: 'Unique identifier.' },
      showPii: { type: 'boolean', description: 'Whether to include PII fields.' },
    },
    ['id']
  ),
  makeDisplayColumnTool(
    'BulkResultListView',
    "Retrieves details, status, or entities related to bulk import and processing operations for 'BulkResult'. It supports filtering and pagination.",
    'Bulk Import & Validation',
    `query BulkResultListView($status: BulkResultStatusEnum, $bulkResultableType: BulkResultableEnum, $bulkResultableId: ID, $first: Int, $after: String, $last: Int, $before: String) {\n  bulkResults(status: $status, bulkResultableType: $bulkResultableType, bulkResultableId: $bulkResultableId, first: $first, after: $after, last: $last, before: $before) {\n    edges { node { id prettyStatus bulkResultableType bulkResultableId errors createdAt updatedAt path __typename } __typename }\n    pageInfo { startCursor endCursor hasNextPage hasPreviousPage __typename }\n    __typename\n  }\n}`,
    {
      status: { type: 'string', description: 'BulkResultStatusEnum.' },
      bulkResultableType: { type: 'string', description: 'BulkResultableEnum.' },
      bulkResultableId: { type: 'string', description: 'Unique identifier.' },
      first: { type: 'integer', description: 'Limit.' },
      after: { type: 'string', description: 'Cursor.' },
      last: { type: 'integer', description: 'Limit.' },
      before: { type: 'string', description: 'Cursor.' },
    }
  ),
  makeDisplayColumnTool(
    'BulkResultView',
    "Retrieves details, status, or entities related to bulk import and processing operations for 'BulkResult'. This operation is read-only.",
    'Bulk Import & Validation',
    `query BulkResultView($id: ID!, $showPii: Boolean) {\n  bulkResult(id: $id, showPii: $showPii) { requestParams __typename }\n}`,
    {
      id: { type: 'string', description: 'Unique identifier.' },
      showPii: { type: 'boolean', description: 'Boolean.' },
    },
    ['id']
  ),
  makeMutationTool(
    'BulkReviewPaymentOrders',
    "Reviews and potentially approves a bulk operation for 'payment orders' items. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation BulkReviewPaymentOrders($input: BulkReviewPaymentOrdersInput!) {\n  bulkReviewPaymentOrders(input: $input) { errors __typename }\n}`,
    { input: { type: 'object', description: 'BulkReviewPaymentOrdersInput.' } }
  ),
  makeMutationTool(
    'BulkReviewReviewables',
    "Reviews and potentially approves a bulk operation for 'reviewables' items. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation BulkReviewReviewables($input: BulkReviewReviewablesInput!) {\n  bulkReviewReviewables(input: $input) { errors __typename }\n}`,
    { input: { type: 'object', description: 'BulkReviewReviewablesInput.' } }
  ),
  makeMutationTool(
    'BulkValidateAccountAchSettings',
    "Validates a bulk import or operation for 'account ach settings' data before processing. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation BulkValidateAccountAchSettings($input: BulkValidateAccountACHSettingsInput!) {\n  bulkValidateAccountAchSettings(input: $input) { recordErrors { recordIndex errors { fieldName messages __typename } __typename } __typename }\n}`,
    { input: { type: 'object', description: 'BulkValidateAccountACHSettingsInput.' } }
  ),
  makeMutationTool(
    'BulkValidateAccountCapabilities',
    "Validates a bulk import or operation for 'account capabilities' data before processing. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation BulkValidateAccountCapabilities($input: BulkValidateAccountCapabilitiesInput!) {\n  bulkValidateAccountCapabilities(input: $input) { recordErrors { recordIndex errors { fieldName messages __typename } __typename } __typename }\n}`,
    { input: { type: 'object', description: 'BulkValidateAccountCapabilitiesInput.' } }
  ),
  makeMutationTool(
    'BulkValidateInternalAccounts',
    "Validates a bulk import or operation for 'internal accounts' data before processing. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation BulkValidateInternalAccounts($input: BulkValidateInternalAccountsInput!) {\n  bulkValidateInternalAccounts(input: $input) { recordErrors { recordIndex errors { fieldName messages __typename } __typename } __typename }\n}`,
    { input: { type: 'object', description: 'BulkValidateInternalAccountsInput.' } }
  ),
  makeMutationTool(
    'BulkValidateInvoiceImport',
    "Validates a bulk import or operation for 'invoice import' data before processing. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation BulkValidateInvoiceImport($input: BulkValidateInvoiceImportInput!) {\n  bulkValidateInvoiceImport(input: $input) { recordErrors { recordIndex errors { fieldName messages __typename } __typename } __typename }\n}`,
    { input: { type: 'object', description: 'BulkValidateInvoiceImportInput.' } }
  ),
  makeMutationTool(
    'BulkValidatePaymentOrders',
    "Validates a bulk import or operation for 'payment orders' data before processing. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation BulkValidatePaymentOrders($input: BulkValidatePaymentOrdersInput!) {\n  bulkValidatePaymentOrders(input: $input) { recordErrors { recordIndex errors { fieldName messages __typename } missingDetails { resourceId resourceName fieldNames __typename } __typename } __typename }\n}`,
    { input: { type: 'object', description: 'BulkValidatePaymentOrdersInput.' } }
  ),
  makeDisplayColumnTool(
    'bulkRequestPayloadUrl',
    "Retrieves data for 'bulkRequestPayload'. This operation is read-only.",
    'Bulk Import & Validation',
    `query bulkRequestPayloadUrl($id: ID!) {\n  bulkRequestPayloadUrl(id: $id) { requestPayloadUrl __typename }\n}`,
    { id: { type: 'string', description: 'Unique identifier for the resource.' } },
    ['id']
  ),
  makeMutationTool(
    'bulkValidateCounterparties',
    "Validates a bulk import or operation for 'counterparties' data before processing. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation bulkValidateCounterparties($input: BulkValidateCounterpartiesInput!) {\n  bulkValidateCounterparties(input: $input) { recordErrors { recordIndex errors { fieldName messages __typename } __typename } __typename }\n}`,
    { input: { type: 'object', description: 'BulkValidateCounterpartiesInput.' } }
  ),
  makeMutationTool(
    'bulkValidateExpectedPayments',
    "Validates a bulk import or operation for 'expected payments' data before processing. This operation modifies data or triggers a process.",
    'Bulk Import & Validation',
    `mutation bulkValidateExpectedPayments($input: BulkValidateExpectedPaymentsInput!) {\n  bulkValidateExpectedPayments(input: $input) { recordErrors { recordIndex errors { fieldName messages __typename } __typename } __typename }\n}`,
    { input: { type: 'object', description: 'BulkValidateExpectedPaymentsInput.' } }
  ),
];
