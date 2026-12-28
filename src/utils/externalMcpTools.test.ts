import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXTERNAL_MCP_TOOLS,
  SHOPIFY_MCP_TOOLS,
  AIRTABLE_MCP_TOOLS,
  MONDAY_MCP_TOOLS,
  getExternalMcpProviderSummary,
} from '../data/externalMcpTools';
import { executeExternalMcpTool } from './externalMcpExecutor';

const EXPECTED_TOOL_NAMES = [
  // Shopify (16)
  'shopify:get-new-store-previews',
  'shopify:find-sample-product',
  'shopify:find-mock-shop-catalogs',
  'shopify:generate-domain-names',
  'shopify:generate-business-names',
  'shopify:search_products',
  'shopify:get-shop-info',
  'shopify:get-product',
  'shopify:list-orders',
  'shopify:get-order',
  'shopify:list-customers',
  'shopify:get-inventory-levels',
  'shopify:run-analytics-query',
  'shopify:search_collections',
  'shopify:get-collection',
  'shopify:search_docs_chunks',
  // Airtable MCP (10)
  'airtable_mcp:list_bases',
  'airtable_mcp:list_workspaces',
  'airtable_mcp:search_bases',
  'airtable_mcp:list_tables_for_base',
  'airtable_mcp:get_table_schema',
  'airtable_mcp:list_records_for_table',
  'airtable_mcp:search_records',
  'airtable_mcp:search_candidate_linked_records',
  'airtable_mcp:list_automation_runs',
  'airtable_mcp:analyze_table',
  // Monday MCP (35)
  'monday_mcp:get_board_items_page',
  'monday_mcp:get_updates',
  'monday_mcp:get_board_activity',
  'monday_mcp:get_board_info',
  'monday_mcp:list_users_and_teams',
  'monday_mcp:get_form',
  'monday_mcp:get_column_type_info',
  'monday_mcp:get_type_details',
  'monday_mcp:read_docs',
  'monday_mcp:workspace_info',
  'monday_mcp:list_workspaces',
  'monday_mcp:board_insights',
  'monday_mcp:get_user_context',
  'monday_mcp:get_assets',
  'monday_mcp:list_automations',
  'monday_mcp:get_automation_runs',
  'monday_mcp:get_automation_statistics',
  'monday_mcp:get_monday_dev_sprints_boards',
  'monday_mcp:get_sprints_metadata',
  'monday_mcp:get_sprint_summary',
  'monday_mcp:vibe_list',
  'monday_mcp:vibe_get',
  'monday_mcp:vibe_ask',
  'monday_mcp:invoke_process_planner',
  'monday_mcp:validate_workflow',
  'monday_mcp:get_run_once_trigger_entities',
  'monday_mcp:get_workflow_run_once_status',
  'monday_mcp:explore_meetings',
  'monday_mcp:search_meetings_content',
  'monday_mcp:get_meetings_content',
  'monday_mcp:agent_catalog',
  'monday_mcp:search',
  'monday_mcp:get_action',
  'monday_mcp:list_actions',
  'monday_mcp:get_monday_knowledge',
];

test('external MCP registry contains exact 61 unique requested tools', () => {
  assert.equal(SHOPIFY_MCP_TOOLS.length, 16);
  assert.equal(AIRTABLE_MCP_TOOLS.length, 10);
  assert.equal(MONDAY_MCP_TOOLS.length, 35);
  assert.equal(EXTERNAL_MCP_TOOLS.length, 61);
  assert.deepEqual(getExternalMcpProviderSummary(), {
    shopify: 16,
    airtable_mcp: 10,
    monday_mcp: 35,
    total: 61,
  });

  const registeredNames = EXTERNAL_MCP_TOOLS.map((t) => t.name);
  assert.equal(new Set(registeredNames).size, 61);
  assert.deepEqual(new Set(registeredNames), new Set(EXPECTED_TOOL_NAMES));
});

test('all 61 tools have valid object inputSchema and execute with defaultArgs in sandbox mode', () => {
  for (const tool of EXTERNAL_MCP_TOOLS) {
    assert.equal(tool.inputSchema.type, 'object', `${tool.name} inputSchema.type must be object`);
    assert.ok(tool.description.length > 10, `${tool.name} needs a clear description`);

    const result = executeExternalMcpTool(tool.name, tool.defaultArgs, {});
    assert.equal(result.success, true, `${tool.name} failed with defaultArgs`);
    assert.equal(result.mode, 'sandbox');
    assert.equal(result.provider, tool.provider);
    assert.equal(result.credentialsConfigured, false);
    assert.ok(result.missingEnvVars.length > 0);
  }
});

test('executor reports missing required arguments and detects configured env keys', () => {
  const missing = executeExternalMcpTool('shopify:get-product', {}, {});
  assert.equal(missing.success, false);
  assert.ok(missing.validationErrors?.includes('Missing required argument: productId'));

  const withCreds = executeExternalMcpTool('airtable_mcp:list_bases', {}, { AIRTABLE_API_KEY: 'test-token' });
  assert.equal(withCreds.success, true);
  assert.equal(withCreds.credentialsConfigured, true);
  assert.deepEqual(withCreds.missingEnvVars, []);
});
