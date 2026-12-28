import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildHomeTabsCatalog, filterHomeTabs, type RawTabGroup } from './homeTabs';
import type { MainTabType } from '../components/Navbar';

test('buildHomeTabsCatalog deduplicates tabs across pinned and category groups while preserving all primary tabs', () => {
  const pinned: { id: MainTabType; label: string }[] = [
    { id: 'runner', label: 'Home' },
    { id: 'mcp-hub', label: 'MCP Hub' },
  ];
  const groups: RawTabGroup[] = [
    {
      key: 'ai',
      label: 'AI & MCP',
      items: [
        { id: 'platform-stack', label: 'MCP Stack (Py/Java/K8s/OTel)' },
        { id: 'mcp-hub', label: 'MCP Server Hub' },
      ],
    },
    {
      key: 'cloud',
      label: 'Google & Cloud',
      items: [
        { id: 'platform-stack', label: 'MCP Stack (Py/Java/K8s/OTel)' },
        { id: 'google-cloudsql', label: 'Google Cloud SQL' },
      ],
    },
  ];

  const catalog = buildHomeTabsCatalog(pinned, groups);
  assert.equal(catalog.length, 4);
  assert.deepEqual(
    catalog.map((t) => t.id),
    ['runner', 'mcp-hub', 'platform-stack', 'google-cloudsql']
  );
  assert.equal(catalog[2].categoryKey, 'ai');
});

test('filterHomeTabs filters by category and search query accurately', () => {
  const catalog = buildHomeTabsCatalog(
    [{ id: 'runner', label: 'Home' }],
    [
      {
        key: 'ai',
        label: 'AI & MCP',
        items: [{ id: 'platform-stack', label: 'MCP Stack (Py/Java/K8s/OTel)' }],
      },
      {
        key: 'citi',
        label: 'Citi Suite',
        items: [{ id: 'citi-ts-sdk', label: 'Citi Full TS SDK (652)' }],
      },
    ]
  );

  assert.equal(filterHomeTabs(catalog, '', 'all').length, 3);
  assert.equal(filterHomeTabs(catalog, '', 'citi').length, 1);
  assert.equal(filterHomeTabs(catalog, 'OpenTelemetry', 'all').length, 0); // only matches label/desc/id
  assert.equal(filterHomeTabs(catalog, 'LangGraph', 'all')[0].id, 'platform-stack');
  assert.equal(filterHomeTabs(catalog, '652', 'citi')[0].id, 'citi-ts-sdk');
});

test('Navbar pinned tabs + NAV_GROUPS covers every non-alias MainTabType in the app', () => {
  const navSource = fs.readFileSync(path.resolve(process.cwd(), 'src/components/Navbar.tsx'), 'utf8');
  const typeMatch = navSource.match(/export type MainTabType =([\s\S]*?);/);
  assert.ok(typeMatch, 'MainTabType union should exist');
  const allTypes = [...typeMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const declaredIds = new Set([...navSource.matchAll(/\{\s*id:\s*'([^']+)'/g)].map((m) => m[1]));

  const knownAliases = new Set(['developer-portal', 'packages-hub', 'western-union-psd2', 'workbench']);
  const missing = allTypes.filter((t) => !declaredIds.has(t) && !knownAliases.has(t));
  assert.deepEqual(missing, []);
});
