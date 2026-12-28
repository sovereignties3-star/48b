import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateSection474Eligibility,
  priceFileToHighestUtility,
  computeSection474Valuation,
  buildConsolidatedBalanceSheet,
  exportSection474FilesCsv,
  exportBalanceSheetHtml,
  RawWorkspaceFileInput,
} from '../src/utils/lifoSection474Engine';
import { MODERN_TREASURY_GEMINI_TOOLS } from '../src/data/modernTreasuryGeminiTools';

const SAMPLE_FILES: RawWorkspaceFileInput[] = [
  {
    relativePath: 'api/citi-ts-sdk-api.ts',
    name: 'citi-ts-sdk-api.ts',
    directory: 'api',
    extension: '.ts',
    sizeBytes: 24500,
    lineCount: 620,
    structuralTokens: 34,
    isRestricted: false,
    modifiedAt: '2026-12-26T00:00:00.000Z',
  },
  {
    relativePath: "wife's/script1.md",
    name: 'script1.md',
    directory: "wife's",
    extension: '.md',
    sizeBytes: 9400,
    lineCount: 210,
    structuralTokens: 18,
    isRestricted: false,
    modifiedAt: '2026-12-26T00:00:00.000Z',
  },
  {
    relativePath: 'pdf/houses.pdf',
    name: 'houses.pdf',
    directory: 'pdf',
    extension: '.pdf',
    sizeBytes: 1850000,
    lineCount: 1250,
    structuralTokens: 125,
    isRestricted: false,
    modifiedAt: '2026-12-26T00:00:00.000Z',
  },
  {
    relativePath: '.env',
    name: '.env',
    directory: '',
    extension: '',
    sizeBytes: 2100,
    lineCount: 45,
    structuralTokens: 0,
    isRestricted: true,
    modifiedAt: '2026-12-26T00:00:00.000Z',
  },
];

test('§ 474(c) and § 474(d)(1) small business $5,000,000 threshold & controlled group aggregation', () => {
  const pass = evaluateSection474Eligibility({
    year1GrossReceiptsUsd: 1_500_000,
    year2GrossReceiptsUsd: 2_000_000,
    year3GrossReceiptsUsd: 2_500_000,
    controlledGroupMembers: [{ name: 'Sister Co', threeYearAvgReceiptsUsd: 2_500_000 }],
  });
  assert.equal(pass.ownThreeYearAverageUsd, 2_000_000);
  assert.equal(pass.combinedThreeYearAverageUsd, 4_500_000);
  assert.equal(pass.eligible, true);
  assert.equal(pass.headroomOrExcessUsd, 500_000);

  const fail = evaluateSection474Eligibility({
    year1GrossReceiptsUsd: 4_000_000,
    year2GrossReceiptsUsd: 4_500_000,
    year3GrossReceiptsUsd: 5_000_000,
    controlledGroupMembers: [{ name: 'Controlled Group HoldCo', threeYearAvgReceiptsUsd: 1_200_000 }],
  });
  assert.equal(fail.eligible, false);
  assert.equal(fail.combinedThreeYearAverageUsd, 5_700_000);
});

test('priceFileToHighestUtility protects restricted files and prices institutional files deterministically', () => {
  const restricted = priceFileToHighestUtility(SAMPLE_FILES[3], 'ppi', { 'SIC-99': 1.025 });
  assert.equal(restricted.utilityTier, 'Protected Credential Metadata');
  assert.equal(restricted.majorCategoryCode, 'SIC-99');
  assert.equal(restricted.complexityPremiumUsd, 0);

  const citi = priceFileToHighestUtility(SAMPLE_FILES[0], 'ppi', { 'SIC-60': 1.052 });
  assert.equal(citi.majorCategoryCode, 'SIC-60');
  assert.ok(citi.highestUtilityValueUsd > citi.baseYearDollarValueUsd);
  assert.equal(
    Number((citi.highestUtilityValueUsd / 1.052).toFixed(2)),
    citi.baseYearDollarValueUsd
  );
});

test('computeSection474Valuation supports § 474(d)(4) year-of-change and PPI vs CPI increment math', () => {
  const yearOfChange = computeSection474Valuation(SAMPLE_FILES, {
    taxYear: 2025,
    baseYear: 2025,
    indexType: 'ppi',
  });
  assert.equal(yearOfChange.isYearOfChange, true);
  assert.equal(yearOfChange.totals.totalLifoReserveUsd, 0);
  assert.equal(
    yearOfChange.totals.endingLifoCarryingUsd,
    yearOfChange.totals.highestUtilityCurrentCostUsd
  );

  const subsequentCpi = computeSection474Valuation(SAMPLE_FILES, {
    taxYear: 2026,
    baseYear: 2025,
    indexType: 'cpi',
  });
  assert.equal(subsequentCpi.isYearOfChange, false);
  assert.ok(subsequentCpi.totals.totalLifoReserveUsd > 0);
  assert.ok(subsequentCpi.totals.estimatedTaxDeferralUsd > 0);
  assert.ok(subsequentCpi.pools.some((p) => p.code.startsWith('CPI-')));
});

test('buildConsolidatedBalanceSheet enforces double-entry Assets = Liabilities + Equity and escapes CSV/HTML', () => {
  const val = computeSection474Valuation(SAMPLE_FILES, {
    taxYear: 2026,
    baseYear: 2025,
    indexType: 'ppi',
  });
  const bs = buildConsolidatedBalanceSheet(val, {
    entityName: '<Script Test Corp>',
    valuationBasis: 'HIGHEST_UTILITY',
    treasuryCashUsd: 1_000_000,
    settlementEscrowUsd: 250_000,
    walletFundingBankUsd: 500_000,
    walletCryptoHoldingsUsd: 125_000,
    crmJoc3TreasuryUsd: 50_000,
    accountsPayableClearingUsd: 250_000,
    paidInCapitalUsd: 1_000_000,
    realEstateCatalogPipelineUsd: 50_000_000,
    includeRealEstatePipeline: false,
    customLineItems: [
      {
        id: 'custom_1',
        code: '1888',
        section: 'CURRENT_ASSET',
        name: '=HYPERLINK("http://evil.local","Custom Patent Receivable")',
        amountUsd: 42_000,
        included: true,
      },
    ],
  });

  assert.equal(bs.subtotals.balanced, true);
  assert.equal(bs.subtotals.balanceVarianceUsd, 0);
  const roundedSum = Math.round((bs.subtotals.totalLiabilitiesUsd + bs.subtotals.totalEquityUsd) * 100) / 100;
  assert.equal(bs.subtotals.totalAssetsUsd, roundedSum);

  const html = exportBalanceSheetHtml(bs);
  assert.ok(!html.includes('<Script Test Corp>'));
  assert.ok(html.includes('&lt;Script Test Corp&gt;'));

  const csv = exportSection474FilesCsv({
    ...val,
    files: [
      {
        ...val.files[0],
        relativePath: '=cmd|calc',
      },
    ],
  });
  assert.ok(csv.includes('"\'=cmd|calc"'));
});

test('Modern Treasury Gemini Tool Definitions preserves all 36 pasted operations', () => {
  assert.equal(MODERN_TREASURY_GEMINI_TOOLS.length, 36);
  const names = new Set(MODERN_TREASURY_GEMINI_TOOLS.map((t) => t.name));
  assert.ok(names.has('BalanceListView'));
  assert.ok(names.has('BillingDataView'));
  assert.ok(names.has('BulkCreatePaymentOrders'));
  assert.ok(names.has('bulkValidateExpectedPayments'));
});
