export interface CitiAemNode {
  key: string | null;
  elements: unknown | null;
  pairs: string[] | null;
  arrays: CitiAemNode[];
  pairsReference: unknown[];
}

export interface CitiAemUrlPatternsPayload {
  data: {
    content: {
      item: CitiAemNode;
    };
  };
}

export type CitiRenderMode = 'SSR' | 'CSR';

export type CitiRouteDomain =
  | 'Root Entry'
  | 'Dashboard'
  | 'IRA & Retirement'
  | 'Fund Transfers & LAT'
  | 'ClickSwitch & Bank Link'
  | 'CD Renewal & Activity'
  | 'Cards & Account Opening';

export interface CitiUrlRouteEntry {
  index: number;
  groupKey: string;
  subRouteKey: string;
  path: string;
  renderMode: CitiRenderMode;
  isWildcard: boolean;
  domain: CitiRouteDomain;
  duplicateOfIndex: number | null;
}

export interface CitiRouteMatchResult {
  inputPath: string;
  normalizedPath: string;
  matched: boolean;
  renderMode: CitiRenderMode | null;
  matchedPattern: string | null;
  matchedKey: string | null;
  domain: CitiRouteDomain | null;
  matchType: 'exact' | 'wildcard' | 'none';
}

export const CITI_AEM_URL_PATTERNS_RAW: CitiAemUrlPatternsPayload = {
  data: {
    content: {
      item: {
        key: null,
        elements: null,
        pairs: null,
        arrays: [
          {
            key: 'urlPatterns',
            elements: null,
            pairs: null,
            arrays: [
              {
                key: 'urlPatterns_1',
                elements: null,
                pairs: ['{"isSSR":"true"}'],
                arrays: [
                  {
                    key: 'subRoutes',
                    elements: null,
                    pairs: null,
                    arrays: [
                      {
                        key: 'subRoutes_1',
                        elements: null,
                        pairs: ['{"path":"/"}'],
                        pairsReference: [],
                        arrays: [],
                      },
                    ],
                    pairsReference: [],
                  },
                ],
                pairsReference: [],
              },
              {
                key: 'urlPatterns_2',
                elements: null,
                pairs: ['{"isCSR":"true"}'],
                arrays: [
                  {
                    key: 'subRoutes',
                    elements: null,
                    pairs: null,
                    arrays: [
                      { key: 'subRoutes_1', elements: null, pairs: ['{"path":"/dashboard/savings"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_2', elements: null, pairs: ['{"path":"/dashboard/cd"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_3', elements: null, pairs: ['{"path":"/dashboard/checking"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_4', elements: null, pairs: ['{"path":"/dashboard/retirement"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_5', elements: null, pairs: ['{"path":"/dashboard/ira/index"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_6', elements: null, pairs: ['{"path":"/dashboard/ira/contribute"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_7', elements: null, pairs: ['{"path":"/dashboard/ira/contribute/select-plan"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_8', elements: null, pairs: ['{"path":"/dashboard/ira/contribute/submit-plan"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_9', elements: null, pairs: ['{"path":"/lat-transfer/landing"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_10', elements: null, pairs: ['{"path":"/iitTfr/domestic/input"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_11', elements: null, pairs: ['{"path":"/clickswitch/account-selection"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_12', elements: null, pairs: ['{"path":"/clickswitch/review-summary"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_13', elements: null, pairs: ['{"path":"/fundtransfer/fundinitiate"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_14', elements: null, pairs: ['{"path":"/cards/applications/fund-your-card-account"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_15', elements: null, pairs: ['{"path":"/cards/applications/fund-your-card-account"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_16', elements: null, pairs: ['{"path":"/clickswitch/review-summary"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_17', elements: null, pairs: ['{"path":"/fundtransfer/fundinitiate"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_18', elements: null, pairs: ['{"path":"/account-opening/index"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_19', elements: null, pairs: ['{"path":"/easyaddbank/*"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_20', elements: null, pairs: ['{"path":"/easyaddbank-deep/*"}'], pairsReference: [], arrays: [] },
                      { key: 'urlPatterns_urlPatterns_2_subRoutes_21', elements: null, pairs: ['{"path":"/cdrenewal/*"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_22', elements: null, pairs: ['{"path":"/lat-transfer/*"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_23', elements: null, pairs: ['{"path":"/accountactivity/*"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_24', elements: null, pairs: ['{"path":"/ira/index"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_25', elements: null, pairs: ['{"path":"/ira/contribute/*"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_26', elements: null, pairs: ['{"path":"/ira/change/*"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_27', elements: null, pairs: ['{"path":"/ira/cancel/*"}'], pairsReference: [], arrays: [] },
                      { key: 'subRoutes_28', elements: null, pairs: ['{"path":"/fundtransfer/*"}'], pairsReference: [], arrays: [] },
                    ],
                    pairsReference: [],
                  },
                ],
                pairsReference: [],
              },
            ],
            pairsReference: [],
          },
        ],
        pairsReference: [],
      },
    },
  },
};

function parsePairsObject(pairs: string[] | null | undefined): Record<string, string> {
  const merged: Record<string, string> = {};
  if (!Array.isArray(pairs)) return merged;
  for (const raw of pairs) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          merged[k] = String(v);
        }
      }
    } catch {
      // Ignore malformed pair string
    }
  }
  return merged;
}

export function classifyCitiRouteDomain(routePath: string): CitiRouteDomain {
  if (routePath === '/') return 'Root Entry';
  if (routePath.includes('/ira/')) return 'IRA & Retirement';
  if (routePath.startsWith('/dashboard/')) return 'Dashboard';
  if (routePath.startsWith('/lat-transfer') || routePath.startsWith('/iitTfr') || routePath.startsWith('/fundtransfer')) {
    return 'Fund Transfers & LAT';
  }
  if (routePath.startsWith('/clickswitch') || routePath.startsWith('/easyaddbank')) {
    return 'ClickSwitch & Bank Link';
  }
  if (routePath.startsWith('/cdrenewal') || routePath.startsWith('/accountactivity')) {
    return 'CD Renewal & Activity';
  }
  return 'Cards & Account Opening';
}

export function parseCitiAemUrlPatterns(
  payload: CitiAemUrlPatternsPayload = CITI_AEM_URL_PATTERNS_RAW
): CitiUrlRouteEntry[] {
  const results: CitiUrlRouteEntry[] = [];
  const rootArrays = payload?.data?.content?.item?.arrays || [];
  const urlPatternsBlock = rootArrays.find((node) => node.key === 'urlPatterns');
  const groups = urlPatternsBlock?.arrays || [];

  const seenPaths = new Map<string, number>();
  let runningIndex = 1;

  for (const group of groups) {
    const groupMeta = parsePairsObject(group.pairs);
    const renderMode: CitiRenderMode = groupMeta.isSSR === 'true' ? 'SSR' : 'CSR';
    const subRoutesContainer = (group.arrays || []).find((a) => a.key === 'subRoutes');
    const subRouteNodes = subRoutesContainer?.arrays || [];

    for (const node of subRouteNodes) {
      const nodeMeta = parsePairsObject(node.pairs);
      const routePath = (nodeMeta.path || '').trim();
      if (!routePath) continue;

      const key = `${renderMode}:${routePath}`;
      const existingIndex = seenPaths.get(key) ?? null;
      if (existingIndex === null) {
        seenPaths.set(key, runningIndex);
      }

      results.push({
        index: runningIndex,
        groupKey: group.key || 'unknown',
        subRouteKey: node.key || `subRoutes_${runningIndex}`,
        path: routePath,
        renderMode,
        isWildcard: routePath.endsWith('/*'),
        domain: classifyCitiRouteDomain(routePath),
        duplicateOfIndex: existingIndex,
      });

      runningIndex += 1;
    }
  }

  return results;
}

export const CITI_URL_PATTERN_ROUTES: CitiUrlRouteEntry[] = parseCitiAemUrlPatterns();

export function summarizeCitiUrlPatterns(routes: CitiUrlRouteEntry[] = CITI_URL_PATTERN_ROUTES) {
  const ssrRoutes = routes.filter((r) => r.renderMode === 'SSR');
  const csrRoutes = routes.filter((r) => r.renderMode === 'CSR');
  const uniquePaths = new Set(routes.map((r) => r.path));
  const duplicates = routes.filter((r) => r.duplicateOfIndex !== null);
  const wildcards = routes.filter((r) => r.isWildcard);

  return {
    totalEntries: routes.length,
    ssrCount: ssrRoutes.length,
    csrCount: csrRoutes.length,
    uniquePathCount: uniquePaths.size,
    duplicateCount: duplicates.length,
    wildcardCount: wildcards.length,
  };
}

export function matchCitiUrlPattern(
  rawInputPath: string,
  routes: CitiUrlRouteEntry[] = CITI_URL_PATTERN_ROUTES
): CitiRouteMatchResult {
  const trimmed = rawInputPath.trim();
  if (!trimmed) {
    return {
      inputPath: rawInputPath,
      normalizedPath: '',
      matched: false,
      renderMode: null,
      matchedPattern: null,
      matchedKey: null,
      domain: null,
      matchType: 'none',
    };
  }

  let normalized = trimmed;
  if (/^https?:\/\//i.test(normalized)) {
    try {
      normalized = new URL(normalized).pathname || '/';
    } catch {
      normalized = trimmed;
    }
  } else {
    normalized = normalized.split('?')[0].split('#')[0];
  }
  if (!normalized.startsWith('/')) {
    normalized = `/${normalized}`;
  }
  if (normalized.length > 1 && normalized.endsWith('/')) {
    normalized = normalized.slice(0, -1);
  }

  const exactMatch = routes.find((r) => !r.isWildcard && r.path === normalized);
  if (exactMatch) {
    return {
      inputPath: rawInputPath,
      normalizedPath: normalized,
      matched: true,
      renderMode: exactMatch.renderMode,
      matchedPattern: exactMatch.path,
      matchedKey: exactMatch.subRouteKey,
      domain: exactMatch.domain,
      matchType: 'exact',
    };
  }

  const wildcardMatches = routes
    .filter((r) => r.isWildcard)
    .filter((r) => {
      const prefix = r.path.slice(0, -2);
      return normalized === prefix || normalized.startsWith(`${prefix}/`);
    })
    .sort((a, b) => b.path.length - a.path.length);

  if (wildcardMatches.length > 0) {
    const best = wildcardMatches[0];
    return {
      inputPath: rawInputPath,
      normalizedPath: normalized,
      matched: true,
      renderMode: best.renderMode,
      matchedPattern: best.path,
      matchedKey: best.subRouteKey,
      domain: best.domain,
      matchType: 'wildcard',
    };
  }

  return {
    inputPath: rawInputPath,
    normalizedPath: normalized,
    matched: false,
    renderMode: null,
    matchedPattern: null,
    matchedKey: null,
    domain: null,
    matchType: 'none',
  };
}
