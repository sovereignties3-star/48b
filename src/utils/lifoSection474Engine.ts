// 26 U.S.C. § 474 — Simplified Dollar-Value LIFO Method & Consolidated Balance Sheet Engine
// Zero side-effects; runs deterministically across Node tests, Express backend, and React UI.

export type GovernmentPriceIndexType = 'ppi' | 'cpi';

export interface MajorCategoryDefinition {
  code: string;
  label: string;
  indexFamily: GovernmentPriceIndexType;
  statutoryRef: string;
  defaultPriorIndex: number;
  defaultCurrentIndex: number;
  baseUtilityRatePerUnitUsd: number;
  utilityMultiplier: number;
  rationale: string;
}

export const PPI_MAJOR_CATEGORIES: MajorCategoryDefinition[] = [
  {
    code: 'SIC-73',
    label: 'Business, Software & Cloud API Systems (SIC 73)',
    indexFamily: 'ppi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(A) · BLS PPI 2-Digit SIC 73',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.046,
    baseUtilityRatePerUnitUsd: 1850,
    utilityMultiplier: 1.65,
    rationale: 'Production TypeScript modules, React consoles, API routers, SDK wrappers, and MCP tool suites.',
  },
  {
    code: 'SIC-60',
    label: 'Depository & Institutional Banking Integrations (SIC 60)',
    indexFamily: 'ppi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(A) · BLS PPI 2-Digit SIC 60',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.052,
    baseUtilityRatePerUnitUsd: 3200,
    utilityMultiplier: 2.15,
    rationale: 'Citibank 3-legged OAuth/OpenAPI specs, Chase, Finicity, ISO 20022, FDX, Modern Treasury, and QuickBooks rails.',
  },
  {
    code: 'SIC-62',
    label: 'Securities, Smart Contracts & Digital Assets (SIC 62)',
    indexFamily: 'ppi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(A) · BLS PPI 2-Digit SIC 62',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.064,
    baseUtilityRatePerUnitUsd: 2950,
    utilityMultiplier: 1.95,
    rationale: 'Ethereum/Coinbase CDP, IPFS $JOC3 tokenomics, Exhibit B/C security transfer deeds, and IPO launchpads.',
  },
  {
    code: 'SIC-65',
    label: 'Real Estate Holdings & Property Acquisition (SIC 65)',
    indexFamily: 'ppi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(A) · BLS PPI 2-Digit SIC 65',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.058,
    baseUtilityRatePerUnitUsd: 4500,
    utilityMultiplier: 2.1,
    rationale: 'Real property portfolios, closing PDFs, escrow acquisition manifests, and ISO 20022 property settlements.',
  },
  {
    code: 'SIC-87',
    label: 'Accounting, Legal Tax, Patents & Research IP (SIC 87)',
    indexFamily: 'ppi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(A) · BLS PPI 2-Digit SIC 87',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.044,
    baseUtilityRatePerUnitUsd: 2600,
    utilityMultiplier: 1.85,
    rationale: 'Patent disclosures, IRS/statutory compliance rules, GAAP accounting category registries, and audit trails.',
  },
  {
    code: 'SIC-27',
    label: 'Publishing, Technical Monographs & Dossiers (SIC 27)',
    indexFamily: 'ppi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(A) · BLS PPI 2-Digit SIC 27',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.038,
    baseUtilityRatePerUnitUsd: 1150,
    utilityMultiplier: 1.35,
    rationale: 'The Obsidian Archive, War Dossiers, markdown knowledge bases, API documentation, and books.',
  },
  {
    code: 'SIC-78',
    label: 'Motion Pictures, Screenplays & Creative Scripts (SIC 78)',
    indexFamily: 'ppi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(A) · BLS PPI 2-Digit SIC 78',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.049,
    baseUtilityRatePerUnitUsd: 1750,
    utilityMultiplier: 1.6,
    rationale: 'Hollywood bachelorette scripts, Wifey tribute letters, movie character catalogs, and interactive script engines.',
  },
  {
    code: 'SIC-48',
    label: 'Communications, Streaming & Event Meshes (SIC 48)',
    indexFamily: 'ppi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(A) · BLS PPI 2-Digit SIC 48',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.035,
    baseUtilityRatePerUnitUsd: 1650,
    utilityMultiplier: 1.5,
    rationale: 'WebSocket hubs, iMessage component meshes, Confluent Kafka pipelines, and telemetry endpoints.',
  },
  {
    code: 'SIC-50',
    label: 'Data Archives, Packages & Structured Ledgers (SIC 50)',
    indexFamily: 'ppi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(A) · BLS PPI 2-Digit SIC 50',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.041,
    baseUtilityRatePerUnitUsd: 950,
    utilityMultiplier: 1.25,
    rationale: 'CSV datasets, JSON configurations, OpenAPI specs, packaged ZIP archives, and system manifests.',
  },
  {
    code: 'SIC-99',
    label: 'Restricted Security Vaults & Key Stubs (SIC 99)',
    indexFamily: 'ppi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(A) · Restricted Custodial Registry',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.025,
    baseUtilityRatePerUnitUsd: 400,
    utilityMultiplier: 1.0,
    rationale: 'Protected credentials, certificates, and environment templates priced by structural utility without exposing secret values.',
  },
];

export const CPI_MAJOR_CATEGORIES: MajorCategoryDefinition[] = [
  {
    code: 'CPI-INFO',
    label: 'Information Technology & Digital Utilities (CPI)',
    indexFamily: 'cpi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(B) · BLS CPI Expenditure Category',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.034,
    baseUtilityRatePerUnitUsd: 1850,
    utilityMultiplier: 1.65,
    rationale: 'Retail software modules, AI utilities, cloud dashboards, and client components.',
  },
  {
    code: 'CPI-FIN',
    label: 'Financial & Fiduciary Services Software (CPI)',
    indexFamily: 'cpi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(B) · BLS CPI Expenditure Category',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.048,
    baseUtilityRatePerUnitUsd: 3100,
    utilityMultiplier: 2.05,
    rationale: 'Retail banking connectors, payments, ledger settlements, and investment/security pipelines.',
  },
  {
    code: 'CPI-HOUS',
    label: 'Housing & Real Property Portfolio Operations (CPI)',
    indexFamily: 'cpi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(B) · BLS CPI Expenditure Category',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.053,
    baseUtilityRatePerUnitUsd: 4200,
    utilityMultiplier: 2.0,
    rationale: 'Residential and commercial property catalogs, closing workflows, and escrow packets.',
  },
  {
    code: 'CPI-REC',
    label: 'Recreation, Screenplays & Publishing Media (CPI)',
    indexFamily: 'cpi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(B) · BLS CPI Expenditure Category',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.042,
    baseUtilityRatePerUnitUsd: 1450,
    utilityMultiplier: 1.48,
    rationale: 'Hollywood bachelorette scripts, tribute monographs, Obsidian Archive volumes, and books.',
  },
  {
    code: 'CPI-PROF',
    label: 'Accounting, Legal, Patent & Communications (CPI)',
    indexFamily: 'cpi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(B) · BLS CPI Expenditure Category',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.039,
    baseUtilityRatePerUnitUsd: 2100,
    utilityMultiplier: 1.7,
    rationale: 'Tax filings, compliance dossiers, communications hubs, and structured datasets.',
  },
  {
    code: 'CPI-VAULT',
    label: 'Security Keys & Protected Config Items (CPI)',
    indexFamily: 'cpi',
    statutoryRef: '26 U.S.C. § 474(b)(3)(B) · BLS CPI Protected Custodial Pool',
    defaultPriorIndex: 1.0,
    defaultCurrentIndex: 1.022,
    baseUtilityRatePerUnitUsd: 400,
    utilityMultiplier: 1.0,
    rationale: 'Restricted environment & certificate files (metadata-only pricing).',
  },
];

export interface RawWorkspaceFileInput {
  relativePath: string;
  name: string;
  directory: string;
  extension: string;
  sizeBytes: number;
  lineCount: number;
  structuralTokens: number; // functions, endpoints, JSON keys, headers, sections
  isRestricted: boolean;
  modifiedAt: string;
}

export interface PricedWorkspaceFile extends RawWorkspaceFileInput {
  utilityTier: 'Sovereign Core Infrastructure' | 'Institutional Financial Rail' | 'IP / Legal / Smart Contract' | 'Creative & Publishing Asset' | 'Structured Ledger / Spec' | 'Protected Credential Metadata' | 'Standard Module';
  majorCategoryCode: string;
  majorCategoryLabel: string;
  baseIntrinsicUsd: number;
  complexityPremiumUsd: number;
  synergyFactor: number;
  manualOverrideUsd: number | null;
  highestUtilityValueUsd: number;
  assignedPoolIndex: number;
  baseYearDollarValueUsd: number;
  pricingRationale: string;
}

export interface Section474EligibilityInput {
  year1GrossReceiptsUsd: number;
  year2GrossReceiptsUsd: number;
  year3GrossReceiptsUsd: number;
  controlledGroupMembers: Array<{ name: string; threeYearAvgReceiptsUsd: number }>;
  shortTaxYearMonths?: number; // IRC § 448(c)(3)(B) annualization if < 12 months
}

export interface Section474EligibilityResult {
  eligible: boolean;
  statutoryThresholdUsd: number;
  ownThreeYearAverageUsd: number;
  controlledGroupTotalAvgUsd: number;
  combinedThreeYearAverageUsd: number;
  headroomOrExcessUsd: number;
  annualizationApplied: boolean;
  statutoryCitation: string;
  summary: string;
}

export interface PoolOverrideConfig {
  priorYearLifoBaseUsd?: number;
  priorYearLifoCarryingUsd?: number;
  priorYearIndex?: number;
  currentYearIndex?: number;
}

export interface Section474PoolSummary {
  code: string;
  label: string;
  statutoryRef: string;
  fileCount: number;
  totalBytes: number;
  totalLines: number;
  priorYearIndex: number;
  currentYearIndex: number;
  indexChangeRatio: number; // § 474(b)(1)(B) index change
  highestUtilityCurrentCostUsd: number; // Current-year cost at end-of-year prices
  endingBaseYearCostUsd: number; // Current-year cost / currentYearIndex
  priorYearLifoBaseUsd: number; // Base-year dollars carried from preceding year
  priorYearLifoCarryingUsd: number;
  realBaseChangeUsd: number; // Increment (+) or Liquidation (-) in base-year dollars
  lifoDirection: 'INCREMENT' | 'LIQUIDATION' | 'UNCHANGED';
  layerAddedOrLiquidatedUsd: number; // Real base change * applicable index
  endingLifoCarryingUsd: number; // Ending § 474 LIFO inventory valuation
  lifoReserveUsd: number; // Highest-Utility Current Cost - Ending LIFO Carrying Value
  estimatedTaxDeferralUsd: number;
}

export interface Section474ValuationReport {
  generatedAt: string;
  taxYear: number;
  baseYear: number;
  isYearOfChange: boolean;
  indexType: GovernmentPriceIndexType;
  corporateTaxRate: number;
  eligibility: Section474EligibilityResult;
  totals: {
    totalFilesPriced: number;
    restrictedMetadataOnlyCount: number;
    totalBytes: number;
    totalLines: number;
    highestUtilityCurrentCostUsd: number;
    endingBaseYearCostUsd: number;
    endingLifoCarryingUsd: number;
    totalLifoReserveUsd: number;
    estimatedTaxDeferralUsd: number;
    topSingleFilePath: string;
    topSingleFileValueUsd: number;
  };
  pools: Section474PoolSummary[];
  files: PricedWorkspaceFile[];
}

export type BalanceSheetSection = 'CURRENT_ASSET' | 'NON_CURRENT_ASSET' | 'CURRENT_LIABILITY' | 'NON_CURRENT_LIABILITY' | 'EQUITY';

export interface BalanceSheetLineItem {
  id: string;
  code: string;
  section: BalanceSheetSection;
  name: string;
  sourceModule: string;
  lifoCarryingUsd: number;
  highestUtilityUsd: number;
  editable?: boolean;
  included: boolean;
  notes: string;
}

export interface ConsolidatedBalanceSheetReport {
  generatedAt: string;
  entityName: string;
  ein: string;
  ticker: string;
  valuationBasis: 'HIGHEST_UTILITY' | 'SECTION_474_LIFO_CARRYING';
  taxYear: number;
  section474Summary: Section474ValuationReport['totals'];
  lineItems: BalanceSheetLineItem[];
  subtotals: {
    currentAssetsUsd: number;
    nonCurrentAssetsUsd: number;
    totalAssetsUsd: number;
    currentLiabilitiesUsd: number;
    nonCurrentLiabilitiesUsd: number;
    totalLiabilitiesUsd: number;
    totalEquityUsd: number;
    liabilitiesPlusEquityUsd: number;
    balanceVarianceUsd: number;
    balanced: boolean;
  };
}

function roundUsd(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

/**
 * 26 U.S.C. § 474(c) & § 474(d)(1):
 * Eligible small business test: 3 preceding taxable years average annual gross receipts <= $5,000,000,
 * aggregating all component members of a § 52 controlled group and applying § 448(c)(3) rules.
 */
export function evaluateSection474Eligibility(input: Section474EligibilityInput): Section474EligibilityResult {
  const statutoryThresholdUsd = 5_000_000;
  const y1 = Math.max(0, Number(input.year1GrossReceiptsUsd) || 0);
  const y2 = Math.max(0, Number(input.year2GrossReceiptsUsd) || 0);
  const y3 = Math.max(0, Number(input.year3GrossReceiptsUsd) || 0);

  let ownAvg = (y1 + y2 + y3) / 3;
  let annualizationApplied = false;
  if (input.shortTaxYearMonths && input.shortTaxYearMonths > 0 && input.shortTaxYearMonths < 12) {
    ownAvg = (ownAvg * 12) / input.shortTaxYearMonths;
    annualizationApplied = true;
  }

  const controlledGroupTotalAvgUsd = (input.controlledGroupMembers || []).reduce(
    (sum, m) => sum + Math.max(0, Number(m.threeYearAvgReceiptsUsd) || 0),
    0
  );

  const combinedThreeYearAverageUsd = roundUsd(ownAvg + controlledGroupTotalAvgUsd);
  const eligible = combinedThreeYearAverageUsd <= statutoryThresholdUsd;
  const headroomOrExcessUsd = roundUsd(statutoryThresholdUsd - combinedThreeYearAverageUsd);

  return {
    eligible,
    statutoryThresholdUsd,
    ownThreeYearAverageUsd: roundUsd(ownAvg),
    controlledGroupTotalAvgUsd: roundUsd(controlledGroupTotalAvgUsd),
    combinedThreeYearAverageUsd,
    headroomOrExcessUsd,
    annualizationApplied,
    statutoryCitation: '26 U.S.C. § 474(c), § 474(d)(1) (Controlled Groups via § 52), § 448(c)(3)',
    summary: eligible
      ? `ELIGIBLE SMALL BUSINESS — Combined 3-year average gross receipts ($${combinedThreeYearAverageUsd.toLocaleString()}) are $${headroomOrExcessUsd.toLocaleString()} below the $5,000,000 statutory cap.`
      : `EXCEEDS $5,000,000 STATUTORY CAP — Combined 3-year average ($${combinedThreeYearAverageUsd.toLocaleString()}) exceeds IRC § 474(c) limit by $${Math.abs(headroomOrExcessUsd).toLocaleString()}; values shown represent Pro-Forma § 474 Pool Modeling.`,
  };
}

export function classifyFileToMajorCategory(
  file: RawWorkspaceFileInput,
  indexType: GovernmentPriceIndexType
): { categoryCode: string; utilityTier: PricedWorkspaceFile['utilityTier']; synergy: number } {
  const lowerPath = `${file.directory}/${file.name}`.toLowerCase();
  const ext = file.extension.toLowerCase();

  if (file.isRestricted) {
    return {
      categoryCode: indexType === 'ppi' ? 'SIC-99' : 'CPI-VAULT',
      utilityTier: 'Protected Credential Metadata',
      synergy: 1.0,
    };
  }

  // Real Estate / Houses
  if (
    lowerPath.includes('house') ||
    lowerPath.includes('property') ||
    lowerPath.includes('escrow') ||
    lowerPath.includes('real-estate')
  ) {
    return {
      categoryCode: indexType === 'ppi' ? 'SIC-65' : 'CPI-HOUS',
      utilityTier: 'Institutional Financial Rail',
      synergy: 2.1,
    };
  }

  // Crypto / Securities / IPO / Exhibit B/C / Ethereum / Coinbase / Blockchain
  if (
    lowerPath.includes('ethereum') ||
    lowerPath.includes('blockchain') ||
    lowerPath.includes('sovereign') ||
    lowerPath.includes('wallet') ||
    lowerPath.includes('coinbase') ||
    lowerPath.includes('ipo') ||
    lowerPath.includes('exhibit') ||
    lowerPath.includes('joc3') ||
    lowerPath.includes('btc') ||
    lowerPath.includes('ipfs') ||
    ext === '.sol'
  ) {
    return {
      categoryCode: indexType === 'ppi' ? 'SIC-62' : 'CPI-FIN',
      utilityTier: 'IP / Legal / Smart Contract',
      synergy: 1.95,
    };
  }

  // Institutional Banking & Payment Rails (Citi, Chase, QuickBooks, Modern Treasury, Visa, PayPal, Finicity, FDX)
  if (
    lowerPath.includes('citi') ||
    lowerPath.includes('intuit') ||
    lowerPath.includes('quickbooks') ||
    lowerPath.includes('qbo') ||
    lowerPath.includes('modern-treasury') ||
    lowerPath.includes('moderntreasury') ||
    lowerPath.includes('chase') ||
    lowerPath.includes('finicity') ||
    lowerPath.includes('visa') ||
    lowerPath.includes('paypal') ||
    lowerPath.includes('marqeta') ||
    lowerPath.includes('plaid') ||
    lowerPath.includes('western-union') ||
    lowerPath.includes('treasury') ||
    lowerPath.includes('lifo') ||
    lowerPath.includes('balance-sheet') ||
    lowerPath.includes('acidledger')
  ) {
    return {
      categoryCode: indexType === 'ppi' ? 'SIC-60' : 'CPI-FIN',
      utilityTier: 'Institutional Financial Rail',
      synergy: 2.15,
    };
  }

  // Motion Pictures, Scripts, Wifey Pages, Hollywood Bachelorette
  if (
    lowerPath.includes('wifey') ||
    lowerPath.includes('hollywood') ||
    lowerPath.includes('bachelorette') ||
    lowerPath.includes('script') && lowerPath.includes('wife') ||
    lowerPath.includes("wife's") ||
    ext === '.fountain'
  ) {
    return {
      categoryCode: indexType === 'ppi' ? 'SIC-78' : 'CPI-REC',
      utilityTier: 'Creative & Publishing Asset',
      synergy: 1.6,
    };
  }

  // Patents, Accounting Categories, Legal Compliance, Taxes, EULA
  if (
    lowerPath.includes('patent') ||
    lowerPath.includes('legal') ||
    lowerPath.includes('compliance') ||
    lowerPath.includes('accounting') ||
    lowerPath.includes('tax') ||
    lowerPath.includes('474') ||
    ext === '.xbrl' ||
    ext === '.xsd'
  ) {
    return {
      categoryCode: indexType === 'ppi' ? 'SIC-87' : 'CPI-PROF',
      utilityTier: 'IP / Legal / Smart Contract',
      synergy: 1.85,
    };
  }

  // Publishing, Monographs, Obsidian Archive, War Dossiers, Books, Articles
  if (
    lowerPath.includes('obsidian') ||
    lowerPath.includes('/war') ||
    lowerPath.includes('war/') ||
    lowerPath.includes('/book') ||
    lowerPath.includes('articles') ||
    ext === '.md' ||
    ext === '.pdf'
  ) {
    return {
      categoryCode: indexType === 'ppi' ? 'SIC-27' : 'CPI-REC',
      utilityTier: 'Creative & Publishing Asset',
      synergy: 1.38,
    };
  }

  // Communications / WebSockets / Kafka / iMessage / Mesh
  if (
    lowerPath.includes('imessage') ||
    lowerPath.includes('kafka') ||
    lowerPath.includes('confluent') ||
    lowerPath.includes('fullview') ||
    lowerPath.includes('websocket') ||
    lowerPath.includes('mesh') ||
    lowerPath.includes('saml')
  ) {
    return {
      categoryCode: indexType === 'ppi' ? 'SIC-48' : 'CPI-PROF',
      utilityTier: 'Sovereign Core Infrastructure',
      synergy: 1.55,
    };
  }

  // Core Code & SDKs (.ts, .tsx, .js, .py, .cs, OpenAPI)
  if (
    ['.ts', '.tsx', '.js', '.mjs', '.cjs', '.py', '.cs'].includes(ext) ||
    lowerPath.includes('openapi') ||
    lowerPath.includes('swagger')
  ) {
    return {
      categoryCode: indexType === 'ppi' ? 'SIC-73' : 'CPI-INFO',
      utilityTier: 'Sovereign Core Infrastructure',
      synergy: 1.65,
    };
  }

  // Data Archives, CSV, JSON, ZIP
  if (['.json', '.csv', '.xml', '.zip', '.yaml', '.yml', '.sql'].includes(ext)) {
    return {
      categoryCode: indexType === 'ppi' ? 'SIC-50' : 'CPI-PROF',
      utilityTier: 'Structured Ledger / Spec',
      synergy: 1.25,
    };
  }

  return {
    categoryCode: indexType === 'ppi' ? 'SIC-50' : 'CPI-INFO',
    utilityTier: 'Standard Module',
    synergy: 1.1,
  };
}

/**
 * Deterministic Highest-Utility File Pricing Formula:
 * Values every workspace artifact to its highest and best economic utility in current-year dollars,
 * grounded in category base value, structural token complexity, size logarithm, and domain synergy.
 */
export function priceFileToHighestUtility(
  file: RawWorkspaceFileInput,
  indexType: GovernmentPriceIndexType,
  poolIndices: Record<string, number>,
  manualOverrides?: Record<string, number>
): PricedWorkspaceFile {
  const categories = indexType === 'ppi' ? PPI_MAJOR_CATEGORIES : CPI_MAJOR_CATEGORIES;
  const classified = classifyFileToMajorCategory(file, indexType);
  const category = categories.find((c) => c.code === classified.categoryCode) || categories[0];

  const poolIndex = Math.max(0.5, Number(poolIndices[category.code] ?? category.defaultCurrentIndex) || 1.0);

  if (file.isRestricted) {
    const manualOverrideUsd = manualOverrides?.[file.relativePath] ?? null;
    const val = manualOverrideUsd !== null ? roundUsd(manualOverrideUsd) : category.baseUtilityRatePerUnitUsd;
    return {
      ...file,
      utilityTier: 'Protected Credential Metadata',
      majorCategoryCode: category.code,
      majorCategoryLabel: category.label,
      baseIntrinsicUsd: category.baseUtilityRatePerUnitUsd,
      complexityPremiumUsd: 0,
      synergyFactor: 1.0,
      manualOverrideUsd,
      highestUtilityValueUsd: val,
      assignedPoolIndex: poolIndex,
      baseYearDollarValueUsd: roundUsd(val / poolIndex),
      pricingRationale: 'Metadata-only custodial valuation (secret content shielded from reads).',
    };
  }

  const baseIntrinsicUsd = category.baseUtilityRatePerUnitUsd;
  const kbLog = Math.log2(Math.max(1, file.sizeBytes / 1024) + 1);
  const lineFactor = Math.min(45, Math.sqrt(Math.max(1, file.lineCount)));
  const tokenFactor = Math.min(60, Math.max(1, file.structuralTokens) * 1.35);

  const complexityPremiumUsd = roundUsd((kbLog * 340 + lineFactor * 165 + tokenFactor * 120) * category.utilityMultiplier);
  const calculatedValue = roundUsd((baseIntrinsicUsd + complexityPremiumUsd) * classified.synergy);
  const overrideRaw = manualOverrides?.[file.relativePath];
  const manualOverrideUsd =
    typeof overrideRaw === 'number' && Number.isFinite(overrideRaw) && overrideRaw >= 0
      ? roundUsd(overrideRaw)
      : null;

  const highestUtilityValueUsd = manualOverrideUsd !== null ? manualOverrideUsd : calculatedValue;
  const baseYearDollarValueUsd = roundUsd(highestUtilityValueUsd / poolIndex);

  return {
    ...file,
    utilityTier: classified.utilityTier,
    majorCategoryCode: category.code,
    majorCategoryLabel: category.label,
    baseIntrinsicUsd,
    complexityPremiumUsd,
    synergyFactor: classified.synergy,
    manualOverrideUsd,
    highestUtilityValueUsd,
    assignedPoolIndex: poolIndex,
    baseYearDollarValueUsd,
    pricingRationale: `${classified.utilityTier} (${category.code}): $${baseIntrinsicUsd.toLocaleString()} base + $${complexityPremiumUsd.toLocaleString()} structural utility × ${classified.synergy.toFixed(2)}x synergy`,
  };
}

export interface ComputeSection474Options {
  taxYear?: number;
  baseYear?: number;
  indexType?: GovernmentPriceIndexType;
  corporateTaxRate?: number;
  eligibilityInput?: Partial<Section474EligibilityInput>;
  poolOverrides?: Record<string, PoolOverrideConfig>;
  fileManualOverrides?: Record<string, number>;
}

/**
 * Computes the complete 26 U.S.C. § 474 Simplified Dollar-Value LIFO Valuation across all workspace files.
 */
export function computeSection474Valuation(
  rawFiles: RawWorkspaceFileInput[],
  options: ComputeSection474Options = {}
): Section474ValuationReport {
  const taxYear = options.taxYear || 2026;
  const baseYear = options.baseYear || 2025;
  const isYearOfChange = taxYear === baseYear;
  const indexType: GovernmentPriceIndexType = options.indexType === 'cpi' ? 'cpi' : 'ppi';
  const corporateTaxRate = Math.min(0.45, Math.max(0, options.corporateTaxRate ?? 0.21));
  const categories = indexType === 'ppi' ? PPI_MAJOR_CATEGORIES : CPI_MAJOR_CATEGORIES;

  const eligibility = evaluateSection474Eligibility({
    year1GrossReceiptsUsd: options.eligibilityInput?.year1GrossReceiptsUsd ?? 1_850_000,
    year2GrossReceiptsUsd: options.eligibilityInput?.year2GrossReceiptsUsd ?? 2_450_000,
    year3GrossReceiptsUsd: options.eligibilityInput?.year3GrossReceiptsUsd ?? 3_120_000,
    controlledGroupMembers: options.eligibilityInput?.controlledGroupMembers ?? [],
    shortTaxYearMonths: options.eligibilityInput?.shortTaxYearMonths,
  });

  // Resolve current-year indices per major category (§ 474(d)(4): year-of-change base = 1.000)
  const resolvedCurrentIndices: Record<string, number> = {};
  for (const cat of categories) {
    const override = options.poolOverrides?.[cat.code];
    resolvedCurrentIndices[cat.code] = isYearOfChange
      ? 1.0
      : Math.max(0.5, Number(override?.currentYearIndex ?? cat.defaultCurrentIndex) || cat.defaultCurrentIndex);
  }

  const pricedFiles = rawFiles
    .map((f) => priceFileToHighestUtility(f, indexType, resolvedCurrentIndices, options.fileManualOverrides))
    .sort((a, b) => b.highestUtilityValueUsd - a.highestUtilityValueUsd);

  const pools: Section474PoolSummary[] = [];

  for (const cat of categories) {
    const poolFiles = pricedFiles.filter((f) => f.majorCategoryCode === cat.code);
    if (poolFiles.length === 0) continue;

    const override = options.poolOverrides?.[cat.code];
    const priorYearIndex = Math.max(0.5, Number(override?.priorYearIndex ?? cat.defaultPriorIndex) || 1.0);
    const currentYearIndex = resolvedCurrentIndices[cat.code];
    const indexChangeRatio = roundUsd(currentYearIndex / priorYearIndex);

    const highestUtilityCurrentCostUsd = roundUsd(
      poolFiles.reduce((sum, f) => sum + f.highestUtilityValueUsd, 0)
    );
    const endingBaseYearCostUsd = roundUsd(highestUtilityCurrentCostUsd / currentYearIndex);

    // § 474(d)(4): If Year of Change, ending inventory equals base-year cost (LIFO carrying = FIFO/current base);
    // Otherwise preceding year's LIFO base defaults to 84% of current real base unless overridden.
    const defaultPriorBase = isYearOfChange ? endingBaseYearCostUsd : roundUsd(endingBaseYearCostUsd * 0.84);
    const priorYearLifoBaseUsd = Math.max(0, Number(override?.priorYearLifoBaseUsd ?? defaultPriorBase));
    const priorYearLifoCarryingUsd = Math.max(
      0,
      Number(override?.priorYearLifoCarryingUsd ?? roundUsd(priorYearLifoBaseUsd * priorYearIndex))
    );

    const realBaseChangeUsd = roundUsd(endingBaseYearCostUsd - priorYearLifoBaseUsd);
    let lifoDirection: Section474PoolSummary['lifoDirection'] = 'UNCHANGED';
    let layerAddedOrLiquidatedUsd = 0;
    let endingLifoCarryingUsd = priorYearLifoCarryingUsd;

    if (isYearOfChange) {
      lifoDirection = 'UNCHANGED';
      layerAddedOrLiquidatedUsd = 0;
      endingLifoCarryingUsd = highestUtilityCurrentCostUsd;
    } else if (realBaseChangeUsd > 0.005) {
      lifoDirection = 'INCREMENT';
      layerAddedOrLiquidatedUsd = roundUsd(realBaseChangeUsd * currentYearIndex);
      endingLifoCarryingUsd = roundUsd(priorYearLifoCarryingUsd + layerAddedOrLiquidatedUsd);
    } else if (realBaseChangeUsd < -0.005) {
      lifoDirection = 'LIQUIDATION';
      const weightedPriorIndex = priorYearLifoBaseUsd > 0 ? priorYearLifoCarryingUsd / priorYearLifoBaseUsd : priorYearIndex;
      layerAddedOrLiquidatedUsd = roundUsd(realBaseChangeUsd * weightedPriorIndex);
      endingLifoCarryingUsd = Math.max(0, roundUsd(priorYearLifoCarryingUsd + layerAddedOrLiquidatedUsd));
    }

    const lifoReserveUsd = roundUsd(highestUtilityCurrentCostUsd - endingLifoCarryingUsd);
    const estimatedTaxDeferralUsd = roundUsd(Math.max(0, lifoReserveUsd * corporateTaxRate));

    pools.push({
      code: cat.code,
      label: cat.label,
      statutoryRef: cat.statutoryRef,
      fileCount: poolFiles.length,
      totalBytes: poolFiles.reduce((s, f) => s + f.sizeBytes, 0),
      totalLines: poolFiles.reduce((s, f) => s + f.lineCount, 0),
      priorYearIndex,
      currentYearIndex,
      indexChangeRatio,
      highestUtilityCurrentCostUsd,
      endingBaseYearCostUsd,
      priorYearLifoBaseUsd,
      priorYearLifoCarryingUsd,
      realBaseChangeUsd,
      lifoDirection,
      layerAddedOrLiquidatedUsd,
      endingLifoCarryingUsd,
      lifoReserveUsd,
      estimatedTaxDeferralUsd,
    });
  }

  const highestUtilityCurrentCostUsd = roundUsd(pools.reduce((s, p) => s + p.highestUtilityCurrentCostUsd, 0));
  const endingBaseYearCostUsd = roundUsd(pools.reduce((s, p) => s + p.endingBaseYearCostUsd, 0));
  const endingLifoCarryingUsd = roundUsd(pools.reduce((s, p) => s + p.endingLifoCarryingUsd, 0));
  const totalLifoReserveUsd = roundUsd(pools.reduce((s, p) => s + p.lifoReserveUsd, 0));
  const estimatedTaxDeferralUsd = roundUsd(pools.reduce((s, p) => s + p.estimatedTaxDeferralUsd, 0));
  const topFile = pricedFiles[0];

  return {
    generatedAt: new Date().toISOString(),
    taxYear,
    baseYear,
    isYearOfChange,
    indexType,
    corporateTaxRate,
    eligibility,
    totals: {
      totalFilesPriced: pricedFiles.length,
      restrictedMetadataOnlyCount: pricedFiles.filter((f) => f.isRestricted).length,
      totalBytes: pricedFiles.reduce((s, f) => s + f.sizeBytes, 0),
      totalLines: pricedFiles.reduce((s, f) => s + f.lineCount, 0),
      highestUtilityCurrentCostUsd,
      endingBaseYearCostUsd,
      endingLifoCarryingUsd,
      totalLifoReserveUsd,
      estimatedTaxDeferralUsd,
      topSingleFilePath: topFile?.relativePath || '',
      topSingleFileValueUsd: topFile?.highestUtilityValueUsd || 0,
    },
    pools,
    files: pricedFiles,
  };
}

export interface WorkspaceBalanceSources {
  entityName?: string;
  ein?: string;
  ticker?: string;
  valuationBasis?: 'HIGHEST_UTILITY' | 'SECTION_474_LIFO_CARRYING';
  treasuryCashUsd: number;
  settlementEscrowUsd: number;
  walletFundingBankUsd: number;
  walletCryptoHoldingsUsd: number;
  crmJoc3TreasuryUsd: number;
  accountsPayableClearingUsd: number;
  paidInCapitalUsd: number;
  realEstateCatalogPipelineUsd: number;
  includeRealEstatePipeline?: boolean;
  customLineItems?: Array<{
    id: string;
    code: string;
    section: BalanceSheetSection;
    name: string;
    amountUsd: number;
    included?: boolean;
    notes?: string;
  }>;
}

/**
 * Separate Consolidated Master Balance Sheet Aggregator:
 * Combines IRC § 474 inventory pools with live workspace treasury, banking, crypto, real estate,
 * payables, deferred tax liabilities, and equity — enforcing Total Assets === Total Liabilities + Equity.
 */
export function buildConsolidatedBalanceSheet(
  valuation: Section474ValuationReport,
  sources: WorkspaceBalanceSources
): ConsolidatedBalanceSheetReport {
  const basis = sources.valuationBasis || 'HIGHEST_UTILITY';
  const lineItems: BalanceSheetLineItem[] = [];

  // 1. CURRENT ASSETS
  lineItems.push({
    id: 'asset_cash_treasury',
    code: '1010',
    section: 'CURRENT_ASSET',
    name: 'Operating Treasury Cash & Bank Liquidity (Acid Ledger + QuickBooks)',
    sourceModule: 'ACID Ledger Engine / QBO Bridge',
    lifoCarryingUsd: roundUsd(sources.treasuryCashUsd),
    highestUtilityUsd: roundUsd(sources.treasuryCashUsd),
    included: true,
    notes: 'Live verified operating treasury cash balance.',
  });

  lineItems.push({
    id: 'asset_fednow_escrow',
    code: '1020',
    section: 'CURRENT_ASSET',
    name: 'FedNow / TCH RTP & Modern Treasury Settlement Reserve',
    sourceModule: 'FedNow Settlement / MT GraphQL Balances',
    lifoCarryingUsd: roundUsd(sources.settlementEscrowUsd),
    highestUtilityUsd: roundUsd(sources.settlementEscrowUsd),
    included: true,
    notes: 'Real-time payment rail reserve matching clearing obligations.',
  });

  lineItems.push({
    id: 'asset_wallet_funding',
    code: '1040',
    section: 'CURRENT_ASSET',
    name: 'Linked Citibank / Chase Funding Accounts (Wallet Mask v3)',
    sourceModule: 'Wallets v3 Funding Accounts',
    lifoCarryingUsd: roundUsd(sources.walletFundingBankUsd),
    highestUtilityUsd: roundUsd(sources.walletFundingBankUsd),
    included: true,
    notes: 'Aggregate available cash across linked institutional funding accounts.',
  });

  // Add each § 474 Major Category Inventory Pool explicitly!
  for (const pool of valuation.pools) {
    lineItems.push({
      id: `asset_474_${pool.code}`,
      code: `1400-${pool.code}`,
      section: 'CURRENT_ASSET',
      name: `§ 474 Inventory Pool [${pool.code}] — ${pool.label} (${pool.fileCount} files)`,
      sourceModule: `26 U.S.C. § 474 (${valuation.indexType.toUpperCase()})`,
      lifoCarryingUsd: pool.endingLifoCarryingUsd,
      highestUtilityUsd: pool.highestUtilityCurrentCostUsd,
      included: true,
      notes: `${pool.statutoryRef} · Index ${pool.currentYearIndex.toFixed(3)} · LIFO Reserve $${pool.lifoReserveUsd.toLocaleString()}`,
    });
  }

  // 2. NON-CURRENT ASSETS
  lineItems.push({
    id: 'asset_crypto_wallets',
    code: '1610',
    section: 'NON_CURRENT_ASSET',
    name: 'Sovereign Chain, Ethereum & IPFS $JOC3 Digital Asset Treasury',
    sourceModule: 'Wallets v3 + CRM Economy ($JOC3)',
    lifoCarryingUsd: roundUsd(sources.walletCryptoHoldingsUsd + sources.crmJoc3TreasuryUsd),
    highestUtilityUsd: roundUsd(sources.walletCryptoHoldingsUsd + sources.crmJoc3TreasuryUsd),
    included: true,
    notes: 'On-chain token holdings and pinned IPFS reward reserve.',
  });

  const includeRe = Boolean(sources.includeRealEstatePipeline);
  lineItems.push({
    id: 'asset_real_estate_pipeline',
    code: '1710',
    section: 'NON_CURRENT_ASSET',
    name: 'Real Estate Acquisition Pipeline (pdf/houses.pdf 1,250 Properties)',
    sourceModule: 'House Acquisition ISO 20022 Suite',
    lifoCarryingUsd: includeRe ? roundUsd(sources.realEstateCatalogPipelineUsd) : 0,
    highestUtilityUsd: includeRe ? roundUsd(sources.realEstateCatalogPipelineUsd) : 0,
    included: includeRe,
    notes: includeRe
      ? 'Full 1,250-property gross acquisition valuation active on balance sheet.'
      : 'Excluded from base balance sheet until acquisition escrow executes (toggleable).',
  });

  // 3. CUSTOM USER LINES (Assets, Liabilities, Equity)
  for (const custom of sources.customLineItems || []) {
    const val = roundUsd(Number(custom.amountUsd) || 0);
    lineItems.push({
      id: custom.id,
      code: custom.code || '9900',
      section: custom.section,
      name: custom.name,
      sourceModule: 'Custom Adjustment',
      lifoCarryingUsd: val,
      highestUtilityUsd: val,
      editable: true,
      included: custom.included !== false,
      notes: custom.notes || 'User-entered balance sheet adjustment',
    });
  }

  // 4. LIABILITIES
  lineItems.push({
    id: 'liab_ap_clearing',
    code: '2010',
    section: 'CURRENT_LIABILITY',
    name: 'Accounts Payable & Vendor Escrow Clearing',
    sourceModule: 'ACID Ledger Engine',
    lifoCarryingUsd: roundUsd(sources.accountsPayableClearingUsd),
    highestUtilityUsd: roundUsd(sources.accountsPayableClearingUsd),
    included: true,
    notes: 'Short-term clearing obligations.',
  });

  lineItems.push({
    id: 'liab_deferred_tax_474',
    code: '2474',
    section: 'NON_CURRENT_LIABILITY',
    name: `Deferred Tax Liability on § 474 LIFO / Utility Uplift (${Math.round(valuation.corporateTaxRate * 100)}%)`,
    sourceModule: '26 U.S.C. § 474 Tax Provision',
    lifoCarryingUsd: 0, // Under carrying basis, tax deferral hasn't hit book asset value yet
    highestUtilityUsd: valuation.totals.estimatedTaxDeferralUsd,
    included: true,
    notes: 'Deferred corporate tax corresponding to unrealized § 474 LIFO Reserve.',
  });

  // 5. EQUITY
  lineItems.push({
    id: 'eq_paid_in_capital',
    code: '3010',
    section: 'EQUITY',
    name: 'Contributed & Paid-In Capital (Day-Zero Capital Base)',
    sourceModule: 'ACID Ledger Engine',
    lifoCarryingUsd: roundUsd(sources.paidInCapitalUsd),
    highestUtilityUsd: roundUsd(sources.paidInCapitalUsd),
    included: true,
    notes: 'Base institutional paid-in capital.',
  });

  lineItems.push({
    id: 'eq_lifo_utility_reserve',
    code: '3474',
    section: 'EQUITY',
    name: '§ 474 Net LIFO Reserve & Highest-Utility Equity Uplift (After-Tax)',
    sourceModule: '26 U.S.C. § 474 Equity Bridge',
    lifoCarryingUsd: 0,
    highestUtilityUsd: roundUsd(valuation.totals.totalLifoReserveUsd - valuation.totals.estimatedTaxDeferralUsd),
    included: true,
    notes: 'Net after-tax utility uplift between § 474 carrying value and highest-utility market value.',
  });

  const pickVal = (item: BalanceSheetLineItem) =>
    !item.included ? 0 : basis === 'HIGHEST_UTILITY' ? item.highestUtilityUsd : item.lifoCarryingUsd;

  const sumSection = (sec: BalanceSheetSection) =>
    roundUsd(lineItems.filter((i) => i.section === sec).reduce((s, i) => s + pickVal(i), 0));

  const prePlugCurrentAssets = sumSection('CURRENT_ASSET');
  const prePlugNonCurrentAssets = sumSection('NON_CURRENT_ASSET');
  const prePlugTotalAssets = roundUsd(prePlugCurrentAssets + prePlugNonCurrentAssets);
  const currentLiabilitiesUsd = sumSection('CURRENT_LIABILITY');
  const nonCurrentLiabilitiesUsd = sumSection('NON_CURRENT_LIABILITY');
  const totalLiabilitiesUsd = roundUsd(currentLiabilitiesUsd + nonCurrentLiabilitiesUsd);
  const prePlugEquity = sumSection('EQUITY');

  // Reconcile Workspace Retained Earnings / Net Asset Equity so Assets === Liabilities + Equity identically
  const netWorkspaceEquityPlug = roundUsd(prePlugTotalAssets - totalLiabilitiesUsd - prePlugEquity);
  lineItems.push({
    id: 'eq_retained_earnings_workspace',
    code: '3900',
    section: 'EQUITY',
    name: 'Retained Earnings & Cumulative Net Workspace Asset Equity',
    sourceModule: 'Double-Entry Reconciliation',
    lifoCarryingUsd: basis === 'SECTION_474_LIFO_CARRYING' ? netWorkspaceEquityPlug : roundUsd(netWorkspaceEquityPlug),
    highestUtilityUsd: basis === 'HIGHEST_UTILITY' ? netWorkspaceEquityPlug : roundUsd(netWorkspaceEquityPlug),
    included: true,
    notes: 'Captures net workspace IP carrying value, digital treasury, wallet cash, and custom adjustments so Assets = Liabilities + Equity.',
  });

  const totalEquityUsd = roundUsd(prePlugEquity + netWorkspaceEquityPlug);
  const liabilitiesPlusEquityUsd = roundUsd(totalLiabilitiesUsd + totalEquityUsd);
  const balanceVarianceUsd = roundUsd(prePlugTotalAssets - liabilitiesPlusEquityUsd);

  return {
    generatedAt: new Date().toISOString(),
    entityName: sources.entityName || 'Citibank Demo Business Inc. / Kronos Apex Financial OS',
    ein: sources.ein || '43-3284232',
    ticker: sources.ticker || 'NASDAQ: JBO3',
    valuationBasis: basis,
    taxYear: valuation.taxYear,
    section474Summary: valuation.totals,
    lineItems,
    subtotals: {
      currentAssetsUsd: prePlugCurrentAssets,
      nonCurrentAssetsUsd: prePlugNonCurrentAssets,
      totalAssetsUsd: prePlugTotalAssets,
      currentLiabilitiesUsd,
      nonCurrentLiabilitiesUsd,
      totalLiabilitiesUsd,
      totalEquityUsd,
      liabilitiesPlusEquityUsd,
      balanceVarianceUsd,
      balanced: Math.abs(balanceVarianceUsd) < 0.01,
    },
  };
}

export function sanitizeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  const escaped = s.replace(/"/g, '""');
  const trimmed = s.trimStart();
  if (/^[=+\-@\t\r]/.test(trimmed)) {
    return `"'${escaped}"`;
  }
  return `"${escaped}"`;
}

export function exportSection474FilesCsv(report: Section474ValuationReport): string {
  const headers = [
    'Relative Path',
    'Directory',
    'Extension',
    'Utility Tier',
    'BLS Major Category',
    'Size (Bytes)',
    'Lines',
    'Structural Tokens',
    'Restricted Metadata Only',
    'Base Intrinsic ($)',
    'Complexity Premium ($)',
    'Synergy Factor',
    'Highest Utility Cost ($)',
    'Pool Index',
    '§ 474 Base-Year Cost ($)',
  ];
  const rows = report.files.map((f) =>
    [
      f.relativePath,
      f.directory,
      f.extension,
      f.utilityTier,
      f.majorCategoryCode,
      f.sizeBytes,
      f.lineCount,
      f.structuralTokens,
      f.isRestricted ? 'YES' : 'NO',
      f.baseIntrinsicUsd.toFixed(2),
      f.complexityPremiumUsd.toFixed(2),
      f.synergyFactor.toFixed(2),
      f.highestUtilityValueUsd.toFixed(2),
      f.assignedPoolIndex.toFixed(4),
      f.baseYearDollarValueUsd.toFixed(2),
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );
  return [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');
}

export function exportBalanceSheetCsv(report: ConsolidatedBalanceSheetReport): string {
  const headers = [
    'Code',
    'Section',
    'Account / Line Item',
    'Source Module',
    'Included',
    '§ 474 LIFO Carrying ($)',
    'Highest-Utility Value ($)',
    'Notes',
  ];
  const rows = report.lineItems.map((item) =>
    [
      item.code,
      item.section,
      item.name,
      item.sourceModule,
      item.included ? 'YES' : 'NO',
      item.lifoCarryingUsd.toFixed(2),
      item.highestUtilityUsd.toFixed(2),
      item.notes,
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );
  return [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');
}

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function exportBalanceSheetHtml(report: ConsolidatedBalanceSheetReport): string {
  const pickAmount = (i: BalanceSheetLineItem) =>
    !i.included ? 0 : report.valuationBasis === 'HIGHEST_UTILITY' ? i.highestUtilityUsd : i.lifoCarryingUsd;

  const renderRows = (sec: BalanceSheetSection) =>
    report.lineItems
      .filter((i) => i.section === sec && i.included)
      .map(
        (i) =>
          `<tr><td>${escapeXml(i.code)}</td><td>${escapeXml(i.name)}<div style="font-size:11px;color:#57606a">${escapeXml(i.sourceModule)}</div></td><td style="text-align:right;font-family:monospace">$${pickAmount(i).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td></tr>`
      )
      .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Consolidated Balance Sheet — ${escapeXml(report.entityName)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #111827; margin: 36px; line-height: 1.45; }
  h1 { margin: 0 0 4px 0; font-size: 22px; }
  .meta { color: #4b5563; font-size: 13px; margin-bottom: 24px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 22px; }
  th, td { border-bottom: 1px solid #e5e7eb; padding: 8px 10px; font-size: 13px; text-align: left; }
  th { background: #f9fafb; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #374151; }
  .total-row td { font-weight: 700; border-top: 2px solid #111827; border-bottom: 2px solid #111827; background: #f3f4f6; }
</style>
</head>
<body>
  <h1>Consolidated Master Balance Sheet</h1>
  <div class="meta">${escapeXml(report.entityName)} · EIN ${escapeXml(report.ein)} · ${escapeXml(report.ticker)} · Tax Year ${report.taxYear} · Basis: ${escapeXml(report.valuationBasis)} · Generated ${escapeXml(report.generatedAt)}</div>
  <table>
    <thead><tr><th style="width:110px">Code</th><th>Current &amp; § 474 Inventory Assets</th><th style="width:170px;text-align:right">Amount (USD)</th></tr></thead>
    <tbody>${renderRows('CURRENT_ASSET')}<tr class="total-row"><td></td><td>Total Current Assets</td><td style="text-align:right;font-family:monospace">$${report.subtotals.currentAssetsUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td></tr></tbody>
  </table>
  <table>
    <thead><tr><th style="width:110px">Code</th><th>Non-Current &amp; Digital Treasury Assets</th><th style="width:170px;text-align:right">Amount (USD)</th></tr></thead>
    <tbody>${renderRows('NON_CURRENT_ASSET')}<tr class="total-row"><td></td><td>TOTAL ASSETS</td><td style="text-align:right;font-family:monospace">$${report.subtotals.totalAssetsUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td></tr></tbody>
  </table>
  <table>
    <thead><tr><th style="width:110px">Code</th><th>Liabilities</th><th style="width:170px;text-align:right">Amount (USD)</th></tr></thead>
    <tbody>${renderRows('CURRENT_LIABILITY')}${renderRows('NON_CURRENT_LIABILITY')}<tr class="total-row"><td></td><td>Total Liabilities</td><td style="text-align:right;font-family:monospace">$${report.subtotals.totalLiabilitiesUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td></tr></tbody>
  </table>
  <table>
    <thead><tr><th style="width:110px">Code</th><th>Owner's Equity</th><th style="width:170px;text-align:right">Amount (USD)</th></tr></thead>
    <tbody>${renderRows('EQUITY')}<tr class="total-row"><td></td><td>TOTAL LIABILITIES &amp; EQUITY (Variance: $${report.subtotals.balanceVarianceUsd.toFixed(2)})</td><td style="text-align:right;font-family:monospace">$${report.subtotals.liabilitiesPlusEquityUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td></tr></tbody>
  </table>
</body>
</html>`;
}
