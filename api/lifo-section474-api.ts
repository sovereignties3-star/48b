import fs from 'node:fs';
import path from 'node:path';
import { Router, Request, Response } from 'express';
import {
  PPI_MAJOR_CATEGORIES,
  CPI_MAJOR_CATEGORIES,
  RawWorkspaceFileInput,
  ComputeSection474Options,
  WorkspaceBalanceSources,
  computeSection474Valuation,
  buildConsolidatedBalanceSheet,
  exportSection474FilesCsv,
  exportBalanceSheetCsv,
  exportBalanceSheetHtml,
} from '../src/utils/lifoSection474Engine';
import { isRestrictedFilename } from '../src/utils/workspaceVaultHelpers';
import { acidLedgerEngine } from '../src/services/acidLedgerEngine';
import {
  GEMINI_HYDROGEN_MODEL,
  createGeminiClient,
  generateInteractionText,
} from './utils/geminiClient';

export const lifoSection474Router = Router();

const STATE_DIR = path.join(process.cwd(), '.kronos-state');
const CONFIG_FILE = path.join(STATE_DIR, 'lifo-474-config.json');

interface PersistedLifoState {
  taxYear: number;
  baseYear: number;
  indexType: 'ppi' | 'cpi';
  corporateTaxRate: number;
  eligibilityInput: {
    year1GrossReceiptsUsd: number;
    year2GrossReceiptsUsd: number;
    year3GrossReceiptsUsd: number;
    controlledGroupMembers: Array<{ name: string; threeYearAvgReceiptsUsd: number }>;
    shortTaxYearMonths?: number;
  };
  poolOverrides: ComputeSection474Options['poolOverrides'];
  fileManualOverrides: Record<string, number>;
  balanceSheetOptions: {
    entityName: string;
    ein: string;
    ticker: string;
    valuationBasis: 'HIGHEST_UTILITY' | 'SECTION_474_LIFO_CARRYING';
    includeRealEstatePipeline: boolean;
    customLineItems: WorkspaceBalanceSources['customLineItems'];
  };
}

const DEFAULT_PERSISTED_STATE: PersistedLifoState = {
  taxYear: 2026,
  baseYear: 2025,
  indexType: 'ppi',
  corporateTaxRate: 0.21,
  eligibilityInput: {
    year1GrossReceiptsUsd: 1_850_000,
    year2GrossReceiptsUsd: 2_450_000,
    year3GrossReceiptsUsd: 3_120_000,
    controlledGroupMembers: [],
  },
  poolOverrides: {},
  fileManualOverrides: {},
  balanceSheetOptions: {
    entityName: 'Citibank Demo Business Inc. / Kronos Apex Financial OS',
    ein: '43-3284232',
    ticker: 'NASDAQ: JBO3',
    valuationBasis: 'HIGHEST_UTILITY',
    includeRealEstatePipeline: false,
    customLineItems: [],
  },
};

function loadPersistedState(): PersistedLifoState {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const raw = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
      return {
        ...DEFAULT_PERSISTED_STATE,
        ...raw,
        eligibilityInput: {
          ...DEFAULT_PERSISTED_STATE.eligibilityInput,
          ...(raw.eligibilityInput || {}),
        },
        balanceSheetOptions: {
          ...DEFAULT_PERSISTED_STATE.balanceSheetOptions,
          ...(raw.balanceSheetOptions || {}),
        },
      };
    }
  } catch {
    // Fallback safely to defaults
  }
  return structuredClone(DEFAULT_PERSISTED_STATE);
}

function savePersistedState(state: PersistedLifoState): void {
  try {
    if (!fs.existsSync(STATE_DIR)) {
      fs.mkdirSync(STATE_DIR, { recursive: true });
    }
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only runtimes
  }
}

const SKIP_DIRECTORIES = new Set([
  'node_modules',
  '.git',
  'dist',
  '.playwright-cli',
  '.next',
  '.cache',
  '.kronos-state',
]);

function countStructuralTokens(content: string, ext: string): number {
  if (!content) return 0;
  if (ext === '.json' || ext === '.json.txt') {
    const matches = content.match(/"[^"]+"\s*:/g);
    return matches ? Math.min(500, matches.length) : 1;
  }
  if (ext === '.md' || ext === '.txt') {
    const headings = content.match(/^#{1,6}\s+.+/gm);
    return (headings ? headings.length * 3 : 0) + Math.min(100, Math.floor(content.length / 800));
  }
  if (ext === '.csv' || ext === '.csv.txt') {
    const firstLine = content.split(/\r?\n/, 1)[0] || '';
    const cols = firstLine.split(',').length;
    const rows = Math.min(500, content.split(/\r?\n/).length);
    return Math.min(400, cols * 2 + Math.floor(rows / 5));
  }
  const codeMatches = content.match(
    /\b(export|function|async\s+function|class|interface|type|router\.(get|post|put|delete|patch)|app\.(get|post|use)|query|mutation)\b/g
  );
  return codeMatches ? Math.min(500, codeMatches.length) : 1;
}

/**
 * Recursively scans every single project file without reading restricted secrets or looping symlinks.
 */
export function scanAllWorkspaceFiles(rootDir = process.cwd(), maxFiles = 12000): RawWorkspaceFileInput[] {
  const results: RawWorkspaceFileInput[] = [];
  const visitedDirs = new Set<string>();

  function walk(currentDir: string, relPrefix: string) {
    if (results.length >= maxFiles) return;
    let realPath: string;
    try {
      realPath = fs.realpathSync(currentDir);
    } catch {
      return;
    }
    if (visitedDirs.has(realPath)) return;
    visitedDirs.add(realPath);

    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
      return;
    }

    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      if (results.length >= maxFiles) break;
      const fullPath = path.join(currentDir, entry.name);
      const relPath = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;

      if (entry.isDirectory()) {
        if (SKIP_DIRECTORIES.has(entry.name) || entry.name.startsWith('.git')) {
          continue;
        }
        walk(fullPath, relPath);
        continue;
      }

      if (!entry.isFile()) continue;

      let stat: fs.Stats;
      try {
        stat = fs.statSync(fullPath);
      } catch {
        continue;
      }

      const restricted = isRestrictedFilename(entry.name);
      const ext = path.extname(entry.name).toLowerCase();
      let lineCount = Math.max(1, Math.round(stat.size / 48));
      let structuralTokens = 1;

      if (!restricted && stat.size <= 512 * 1024) {
        const textExts = new Set([
          '.ts', '.tsx', '.js', '.mjs', '.cjs', '.json', '.md', '.txt', '.csv',
          '.xml', '.xbrl', '.xsd', '.html', '.yml', '.yaml', '.sql', '.rules',
          '.py', '.cs', '.sol', '.sh', '.fountain',
        ]);
        if (textExts.has(ext) || entry.name.endsWith('.json.txt') || entry.name.endsWith('.csv.txt')) {
          try {
            const raw = fs.readFileSync(fullPath, 'utf8');
            lineCount = raw ? raw.split(/\r?\n/).length : 0;
            structuralTokens = countStructuralTokens(raw, ext);
          } catch {
            // Retain stat-based estimates
          }
        }
      } else if (!restricted) {
        // Large archive/PDF/binary (> 512KB): structural metric derived from verified byte scale
        structuralTokens = Math.min(250, Math.max(12, Math.floor(stat.size / 16384)));
      } else {
        structuralTokens = 0;
      }

      results.push({
        relativePath: relPath,
        name: entry.name,
        directory: relPrefix,
        extension: ext,
        sizeBytes: stat.size,
        lineCount,
        structuralTokens,
        isRestricted: restricted,
        modifiedAt: stat.mtime.toISOString(),
      });
    }
  }

  walk(rootDir, '');
  return results;
}

/**
 * Collects live non-deleted balances across existing Kronos modules (AcidLedger, Wallets v3, CRM $JOC3, Houses).
 */
export function collectLiveWorkspaceBalances(): Omit<WorkspaceBalanceSources, 'entityName' | 'ein' | 'ticker' | 'valuationBasis' | 'includeRealEstatePipeline' | 'customLineItems'> {
  const trial = acidLedgerEngine.getTrialBalance();
  let treasuryCashUsd = 0;
  let settlementEscrowUsd = 0;
  let accountsPayableClearingUsd = 0;
  let paidInCapitalUsd = 0;

  for (const acc of trial.accounts) {
    const usd = Number((acc.balanceCents / 100).toFixed(2));
    if (acc.code === '1010') treasuryCashUsd += usd;
    else if (acc.code === '1020') settlementEscrowUsd += usd;
    else if (acc.code === '2010') accountsPayableClearingUsd += usd;
    else if (acc.code === '3010') paidInCapitalUsd += usd;
    else if (acc.accountType === 'ASSET') treasuryCashUsd += usd;
    else if (acc.accountType === 'LIABILITY') accountsPayableClearingUsd += usd;
    else if (acc.accountType === 'EQUITY') paidInCapitalUsd += usd;
  }

  // Wallets v3 funding accounts + crypto holdings
  let walletFundingBankUsd = 0;
  let walletCryptoHoldingsUsd = 0;
  try {
    const walletFile = path.join(STATE_DIR, 'wallets-v3.json');
    if (fs.existsSync(walletFile)) {
      const parsed = JSON.parse(fs.readFileSync(walletFile, 'utf8'));
      const funding = Array.isArray(parsed.fundingAccounts) ? parsed.fundingAccounts : [];
      walletFundingBankUsd = funding.reduce((s: number, a: any) => s + (Number(a.balance) || 0), 0);
      const wallets = Array.isArray(parsed.wallets) ? parsed.wallets : [];
      for (const w of wallets) {
        const ethUsd = (Number(w.nativeBalanceEth) || 0) * 3200;
        const tokenUsd = Array.isArray(w.tokens)
          ? w.tokens.reduce((ts: number, t: any) => ts + (Number(t.balance) || 0) * (Number(t.priceUsd) || 0), 0)
          : 0;
        walletCryptoHoldingsUsd += ethUsd + tokenUsd;
      }
    }
  } catch {
    // Keep 0 safely
  }

  // CRM Economy ($JOC3 IPFS Data Economy Treasury)
  let crmJoc3TreasuryUsd = 0;
  try {
    const crmFile = path.join(STATE_DIR, 'crm-economy.json');
    if (fs.existsSync(crmFile)) {
      const parsed = JSON.parse(fs.readFileSync(crmFile, 'utf8'));
      const joc3 = Number(parsed?.wallet?.joc3Balance || 0);
      crmJoc3TreasuryUsd = Number((joc3 * 1.0).toFixed(2));
    }
  } catch {
    // Keep 0 safely
  }

  // Real Estate Catalog summary (baseline deterministic estimate matching 1,250 properties in pdf/houses.pdf)
  const realEstateCatalogPipelineUsd = 2_812_500_000;

  return {
    treasuryCashUsd: Number(treasuryCashUsd.toFixed(2)),
    settlementEscrowUsd: Number(settlementEscrowUsd.toFixed(2)),
    walletFundingBankUsd: Number(walletFundingBankUsd.toFixed(2)),
    walletCryptoHoldingsUsd: Number(walletCryptoHoldingsUsd.toFixed(2)),
    crmJoc3TreasuryUsd: Number(crmJoc3TreasuryUsd.toFixed(2)),
    accountsPayableClearingUsd: Number(accountsPayableClearingUsd.toFixed(2)),
    paidInCapitalUsd: Number(paidInCapitalUsd.toFixed(2)),
    realEstateCatalogPipelineUsd,
  };
}

function buildCurrentValuation(state: PersistedLifoState) {
  const files = scanAllWorkspaceFiles();
  return computeSection474Valuation(files, {
    taxYear: state.taxYear,
    baseYear: state.baseYear,
    indexType: state.indexType,
    corporateTaxRate: state.corporateTaxRate,
    eligibilityInput: state.eligibilityInput,
    poolOverrides: state.poolOverrides,
    fileManualOverrides: state.fileManualOverrides,
  });
}

// GET /api/lifo-474/valuation
lifoSection474Router.get('/valuation', (req: Request, res: Response) => {
  const state = loadPersistedState();
  const queryIndex = req.query.indexType === 'cpi' ? 'cpi' : req.query.indexType === 'ppi' ? 'ppi' : state.indexType;
  const taxYear = req.query.taxYear ? Number(req.query.taxYear) : state.taxYear;
  const baseYear = req.query.baseYear ? Number(req.query.baseYear) : state.baseYear;

  const tempState: PersistedLifoState = {
    ...state,
    indexType: queryIndex,
    taxYear: Number.isFinite(taxYear) ? taxYear : state.taxYear,
    baseYear: Number.isFinite(baseYear) ? baseYear : state.baseYear,
  };

  const report = buildCurrentValuation(tempState);
  res.json({
    success: true,
    categories: queryIndex === 'ppi' ? PPI_MAJOR_CATEGORIES : CPI_MAJOR_CATEGORIES,
    report,
    savedConfig: tempState,
  });
});

// POST /api/lifo-474/recalculate
lifoSection474Router.post('/recalculate', (req: Request, res: Response) => {
  const current = loadPersistedState();
  const body = req.body || {};

  const nextState: PersistedLifoState = {
    ...current,
    taxYear: Number.isFinite(Number(body.taxYear)) ? Number(body.taxYear) : current.taxYear,
    baseYear: Number.isFinite(Number(body.baseYear)) ? Number(body.baseYear) : current.baseYear,
    indexType: body.indexType === 'cpi' ? 'cpi' : body.indexType === 'ppi' ? 'ppi' : current.indexType,
    corporateTaxRate:
      typeof body.corporateTaxRate === 'number' && Number.isFinite(body.corporateTaxRate)
        ? Math.min(0.45, Math.max(0, body.corporateTaxRate))
        : current.corporateTaxRate,
    eligibilityInput: {
      ...current.eligibilityInput,
      ...(body.eligibilityInput || {}),
    },
    poolOverrides: body.poolOverrides ? { ...current.poolOverrides, ...body.poolOverrides } : current.poolOverrides,
    fileManualOverrides: body.fileManualOverrides
      ? { ...current.fileManualOverrides, ...body.fileManualOverrides }
      : current.fileManualOverrides,
  };

  if (body.clearFileOverride && typeof body.clearFileOverride === 'string') {
    delete nextState.fileManualOverrides[body.clearFileOverride];
  }

  savePersistedState(nextState);
  const report = buildCurrentValuation(nextState);

  res.json({
    success: true,
    categories: nextState.indexType === 'ppi' ? PPI_MAJOR_CATEGORIES : CPI_MAJOR_CATEGORIES,
    report,
    savedConfig: nextState,
  });
});

// GET /api/lifo-474/export.csv
lifoSection474Router.get('/export.csv', (_req: Request, res: Response) => {
  const state = loadPersistedState();
  const report = buildCurrentValuation(state);
  const csv = exportSection474FilesCsv(report);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="irc-474-highest-utility-files-${state.taxYear}.csv"`);
  res.send(csv);
});

// GET /api/lifo-474/balance-sheet  OR  GET /api/balance-sheet
lifoSection474Router.get(['/balance-sheet', '/'], (req: Request, res: Response) => {
  // Note: when mounted at /api/balance-sheet, '/' returns the balance sheet
  if (req.baseUrl === '/api/lifo-474' && req.path === '/') {
    const state = loadPersistedState();
    const report = buildCurrentValuation(state);
    return res.json({ success: true, report });
  }

  const state = loadPersistedState();
  const valuation = buildCurrentValuation(state);
  const liveSources = collectLiveWorkspaceBalances();
  const basisParam = req.query.basis === 'SECTION_474_LIFO_CARRYING'
    ? 'SECTION_474_LIFO_CARRYING'
    : req.query.basis === 'HIGHEST_UTILITY'
      ? 'HIGHEST_UTILITY'
      : state.balanceSheetOptions.valuationBasis;

  const balanceSheet = buildConsolidatedBalanceSheet(valuation, {
    ...liveSources,
    ...state.balanceSheetOptions,
    valuationBasis: basisParam,
  });

  res.json({
    success: true,
    liveSources,
    balanceSheet,
    valuationTotals: valuation.totals,
    poolsCount: valuation.pools.length,
  });
});

// POST /api/lifo-474/balance-sheet  OR  POST /api/balance-sheet
lifoSection474Router.post(['/balance-sheet', '/'], (req: Request, res: Response) => {
  const state = loadPersistedState();
  const body = req.body || {};

  const nextState: PersistedLifoState = {
    ...state,
    balanceSheetOptions: {
      ...state.balanceSheetOptions,
      entityName: typeof body.entityName === 'string' && body.entityName.trim() ? body.entityName.trim() : state.balanceSheetOptions.entityName,
      ein: typeof body.ein === 'string' && body.ein.trim() ? body.ein.trim() : state.balanceSheetOptions.ein,
      ticker: typeof body.ticker === 'string' && body.ticker.trim() ? body.ticker.trim() : state.balanceSheetOptions.ticker,
      valuationBasis:
        body.valuationBasis === 'SECTION_474_LIFO_CARRYING' || body.valuationBasis === 'HIGHEST_UTILITY'
          ? body.valuationBasis
          : state.balanceSheetOptions.valuationBasis,
      includeRealEstatePipeline:
        typeof body.includeRealEstatePipeline === 'boolean'
          ? body.includeRealEstatePipeline
          : state.balanceSheetOptions.includeRealEstatePipeline,
      customLineItems: Array.isArray(body.customLineItems)
        ? body.customLineItems
        : state.balanceSheetOptions.customLineItems,
    },
  };

  savePersistedState(nextState);
  const valuation = buildCurrentValuation(nextState);
  const liveSources = collectLiveWorkspaceBalances();
  const balanceSheet = buildConsolidatedBalanceSheet(valuation, {
    ...liveSources,
    ...nextState.balanceSheetOptions,
  });

  res.json({
    success: true,
    liveSources,
    balanceSheet,
    valuationTotals: valuation.totals,
  });
});

// GET /api/balance-sheet/export.csv
lifoSection474Router.get(['/balance-sheet/export.csv', '/export-balance-sheet.csv'], (_req: Request, res: Response) => {
  const state = loadPersistedState();
  const valuation = buildCurrentValuation(state);
  const liveSources = collectLiveWorkspaceBalances();
  const balanceSheet = buildConsolidatedBalanceSheet(valuation, {
    ...liveSources,
    ...state.balanceSheetOptions,
  });
  const csv = exportBalanceSheetCsv(balanceSheet);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="consolidated-balance-sheet-${state.taxYear}.csv"`);
  res.send(csv);
});

// GET /api/balance-sheet/export.html
lifoSection474Router.get(['/balance-sheet/export.html', '/export-balance-sheet.html'], (_req: Request, res: Response) => {
  const state = loadPersistedState();
  const valuation = buildCurrentValuation(state);
  const liveSources = collectLiveWorkspaceBalances();
  const balanceSheet = buildConsolidatedBalanceSheet(valuation, {
    ...liveSources,
    ...state.balanceSheetOptions,
  });
  const html = exportBalanceSheetHtml(balanceSheet);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

// POST /api/lifo-474/ai-advisor — Gemini 4 Hydrogen (§ 474 & Highest-Utility Strategist)
lifoSection474Router.post('/ai-advisor', async (req: Request, res: Response) => {
  const state = loadPersistedState();
  const valuation = buildCurrentValuation(state);
  const prompt = String(req.body?.question || '').trim() ||
    'Analyze our 26 U.S.C. § 474 Simplified Dollar-Value LIFO valuation, $5,000,000 small-business eligibility, LIFO reserve tax deferral, and highest-utility workspace file pricing.';

  const contextPayload = {
    modelRequested: GEMINI_HYDROGEN_MODEL,
    taxYear: valuation.taxYear,
    baseYear: valuation.baseYear,
    indexType: valuation.indexType,
    eligibility: valuation.eligibility,
    totals: valuation.totals,
    topPools: valuation.pools.slice(0, 6).map((p) => ({
      code: p.code,
      label: p.label,
      fileCount: p.fileCount,
      currentIndex: p.currentYearIndex,
      highestUtilityUsd: p.highestUtilityCurrentCostUsd,
      endingLifoUsd: p.endingLifoCarryingUsd,
      lifoReserveUsd: p.lifoReserveUsd,
      taxDeferralUsd: p.estimatedTaxDeferralUsd,
    })),
    topFiles: valuation.files.slice(0, 10).map((f) => ({
      path: f.relativePath,
      tier: f.utilityTier,
      pool: f.majorCategoryCode,
      highestUtilityUsd: f.highestUtilityValueUsd,
      baseYearUsd: f.baseYearDollarValueUsd,
    })),
  };

  try {
    const client = createGeminiClient();
    const analysis = await generateInteractionText(client, {
      model: GEMINI_HYDROGEN_MODEL,
      systemInstruction:
        'You are a CPA and Senior Tax Valuation Strategist specializing in 26 U.S.C. § 474 Simplified Dollar-Value LIFO and GAAP software/IP highest-utility asset valuation. Cite exact figures from the JSON context cleanly.',
      input: `Question: ${prompt}\n\nValuation Telemetry:\n${JSON.stringify(contextPayload, null, 2)}`,
    });

    return res.json({
      success: true,
      model: GEMINI_HYDROGEN_MODEL,
      analysis,
      contextSummary: contextPayload.totals,
    });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      model: GEMINI_HYDROGEN_MODEL,
      error: err?.message || 'Gemini Hydrogen request failed. Ensure GEMINI_API_KEY is configured in environment secrets.',
    });
  }
});

// POST /api/balance-sheet/ai-audit — Gemini 4 Hydrogen (Consolidated Balance Sheet Auditor)
lifoSection474Router.post(['/balance-sheet/ai-audit', '/ai-audit'], async (req: Request, res: Response) => {
  const state = loadPersistedState();
  const valuation = buildCurrentValuation(state);
  const liveSources = collectLiveWorkspaceBalances();
  const balanceSheet = buildConsolidatedBalanceSheet(valuation, {
    ...liveSources,
    ...state.balanceSheetOptions,
  });

  const prompt = String(req.body?.question || '').trim() ||
    'Audit this Consolidated Master Balance Sheet under GAAP and IRC § 474. Highlight asset concentration, LIFO reserve impact on equity, liquidity ratios, and reconciliation integrity.';

  try {
    const client = createGeminiClient();
    const analysis = await generateInteractionText(client, {
      model: GEMINI_HYDROGEN_MODEL,
      systemInstruction:
        'You are an Executive Financial Controller & Auditor reviewing a double-entry Consolidated Balance Sheet anchored by IRC § 474 inventory pools and live bank/ledger feeds. Provide sharp, tabular-grade financial commentary using exact figures.',
      input: `Audit Request: ${prompt}\n\nConsolidated Balance Sheet:\n${JSON.stringify(balanceSheet.subtotals, null, 2)}\n\nLine Items:\n${JSON.stringify(balanceSheet.lineItems.filter((i) => i.included).map((i) => ({ code: i.code, section: i.section, name: i.name, highestUtilityUsd: i.highestUtilityUsd, lifoCarryingUsd: i.lifoCarryingUsd })), null, 2)}`,
    });

    return res.json({
      success: true,
      model: GEMINI_HYDROGEN_MODEL,
      analysis,
      subtotals: balanceSheet.subtotals,
    });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      model: GEMINI_HYDROGEN_MODEL,
      error: err?.message || 'Gemini Hydrogen audit failed. Ensure GEMINI_API_KEY is configured.',
    });
  }
});

export default lifoSection474Router;
