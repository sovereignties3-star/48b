import rawInstitutions from './usInstitutions.json';

export interface UsInstitution {
  country_codes: string[];
  institution_id: string;
  name: string;
  oauth: boolean;
  products: string[];
  routing_numbers: string[];
  dtc_numbers?: string[];
}

export interface UsInstitutionsSummary {
  total: number;
  uniqueInstitutionIds: number;
  oauthEnabled: number;
  credentialBased: number;
  withRoutingNumbers: number;
  totalRoutingNumbers: number;
  uniqueRoutingNumbers: number;
  withDtcNumbers: number;
  totalDtcNumbers: number;
  products: string[];
  productCounts: Record<string, number>;
}

export type OAuthFilter = 'all' | 'oauth' | 'credential';

export interface InstitutionFilterOptions {
  q?: string;
  oauth?: OAuthFilter | boolean | string;
  product?: string;
  routing?: string;
  dtc?: string;
  limit?: number;
  offset?: number;
}

export interface FilteredInstitutionsResult {
  totalMatched: number;
  offset: number;
  limit: number;
  institutions: UsInstitution[];
}

export const US_INSTITUTIONS: readonly UsInstitution[] = rawInstitutions as UsInstitution[];

const institutionByIdMap = new Map<string, UsInstitution>();
for (const inst of US_INSTITUTIONS) {
  institutionByIdMap.set(inst.institution_id, inst);
}

const routingNumberIndex = new Map<string, UsInstitution[]>();
for (const inst of US_INSTITUTIONS) {
  for (const rtn of inst.routing_numbers) {
    const existing = routingNumberIndex.get(rtn);
    if (existing) {
      existing.push(inst);
    } else {
      routingNumberIndex.set(rtn, [inst]);
    }
  }
}

export function getUsInstitutionsSummary(
  institutions: readonly UsInstitution[] = US_INSTITUTIONS
): UsInstitutionsSummary {
  const uniqueIds = new Set<string>();
  const uniqueRtns = new Set<string>();
  const productCounts: Record<string, number> = {};
  let oauthEnabled = 0;
  let withRoutingNumbers = 0;
  let totalRoutingNumbers = 0;
  let withDtcNumbers = 0;
  let totalDtcNumbers = 0;

  for (const inst of institutions) {
    uniqueIds.add(inst.institution_id);
    if (inst.oauth) {
      oauthEnabled += 1;
    }
    if (inst.routing_numbers.length > 0) {
      withRoutingNumbers += 1;
      totalRoutingNumbers += inst.routing_numbers.length;
      for (const rtn of inst.routing_numbers) {
        uniqueRtns.add(rtn);
      }
    }
    if (inst.dtc_numbers && inst.dtc_numbers.length > 0) {
      withDtcNumbers += 1;
      totalDtcNumbers += inst.dtc_numbers.length;
    }
    for (const product of inst.products) {
      productCounts[product] = (productCounts[product] || 0) + 1;
    }
  }

  const products = Object.keys(productCounts).sort();

  return {
    total: institutions.length,
    uniqueInstitutionIds: uniqueIds.size,
    oauthEnabled,
    credentialBased: institutions.length - oauthEnabled,
    withRoutingNumbers,
    totalRoutingNumbers,
    uniqueRoutingNumbers: uniqueRtns.size,
    withDtcNumbers,
    totalDtcNumbers,
    products,
    productCounts,
  };
}

export function findInstitutionById(institutionId: string): UsInstitution | undefined {
  if (!institutionId) return undefined;
  return institutionByIdMap.get(institutionId.trim());
}

export function findInstitutionsByRoutingNumber(routingNumber: string): UsInstitution[] {
  const normalized = (routingNumber || '').trim();
  if (!normalized) return [];
  return [...(routingNumberIndex.get(normalized) || [])];
}

function normalizeOAuthFilter(oauth: InstitutionFilterOptions['oauth']): OAuthFilter {
  if (oauth === true || oauth === 'true' || oauth === 'oauth') return 'oauth';
  if (oauth === false || oauth === 'false' || oauth === 'credential') return 'credential';
  return 'all';
}

export function filterUsInstitutions(
  options: InstitutionFilterOptions = {},
  institutions: readonly UsInstitution[] = US_INSTITUTIONS
): FilteredInstitutionsResult {
  const query = (options.q || '').trim().toLowerCase();
  const oauthMode = normalizeOAuthFilter(options.oauth);
  const product = (options.product || '').trim().toLowerCase();
  const routing = (options.routing || '').trim();
  const dtc = (options.dtc || '').trim().toLowerCase();

  const matched = institutions.filter((inst) => {
    if (oauthMode === 'oauth' && !inst.oauth) return false;
    if (oauthMode === 'credential' && inst.oauth) return false;

    if (product && product !== 'all') {
      if (!inst.products.some((p) => p.toLowerCase() === product)) {
        return false;
      }
    }

    if (routing) {
      if (!inst.routing_numbers.some((r) => r.includes(routing))) {
        return false;
      }
    }

    if (dtc) {
      if (!inst.dtc_numbers || !inst.dtc_numbers.some((d) => d.toLowerCase().includes(dtc))) {
        return false;
      }
    }

    if (query) {
      const nameHit = inst.name.toLowerCase().includes(query);
      const idHit = inst.institution_id.toLowerCase().includes(query);
      const routingHit = inst.routing_numbers.some((r) => r.includes(query));
      const dtcHit = Boolean(inst.dtc_numbers?.some((d) => d.toLowerCase().includes(query)));
      const productHit = inst.products.some((p) => p.toLowerCase().includes(query));
      if (!nameHit && !idHit && !routingHit && !dtcHit && !productHit) {
        return false;
      }
    }

    return true;
  });

  const safeOffset = Number.isFinite(options.offset) ? Math.max(0, Math.floor(options.offset!)) : 0;
  const safeLimit = Number.isFinite(options.limit)
    ? Math.max(1, Math.min(500, Math.floor(options.limit!)))
    : 50;

  return {
    totalMatched: matched.length,
    offset: safeOffset,
    limit: safeLimit,
    institutions: matched.slice(safeOffset, safeOffset + safeLimit),
  };
}
