import test from 'node:test';
import assert from 'node:assert/strict';
import { marketDataService } from '../src/services/marketDataService.js';

test('MarketDataService - retrieves known ISINs', () => {
  const isins = marketDataService.getKnownIsins();
  assert.ok(isins.includes('US912796P781'), 'Should contain US Treasury CMB US912796P781');
  assert.ok(isins.includes('US0000000001'), 'Should contain active bond US0000000001');
});

test('MarketDataService - retrieves current data for matured zero-coupon bond', async () => {
  const current = await marketDataService.getCurrentMarketData('US912796P781');
  assert.ok(current !== null, 'Should return current market data object');
  assert.equal(current?.price, null, 'Matured zero-coupon price should be null');
  assert.equal(current?.yield, null, 'Matured zero-coupon yield should be null');
  assert.equal(current?.lastUpdated, '2021-12-17T00:00:00Z', 'Should match last active trading update date');
});

test('MarketDataService - retrieves current data for active bond', async () => {
  const current = await marketDataService.getCurrentMarketData('US0000000001');
  assert.ok(current !== null, 'Should return current market data');
  assert.equal(current?.price, 101.25, 'Active bond price should be 101.25');
  assert.equal(current?.yield, 0.025, 'Active bond yield should be 0.025');
});

test('MarketDataService - retrieves historical zero-coupon data approaching nominal', async () => {
  const history = await marketDataService.getHistoricalMarketData('US912796P781', 'ALL');
  assert.ok(history.length > 0, 'Should return non-empty historical array');

  // Verify chronological order
  for (let i = 1; i < history.length; i++) {
    const prev = new Date(history[i - 1].date).getTime();
    const curr = new Date(history[i].date).getTime();
    assert.ok(curr >= prev, 'Dates must be monotonically increasing');
  }

  // Price should approach nominal (100) as maturity approaches
  const lastPoint = history[history.length - 1];
  assert.ok(lastPoint.price !== null && lastPoint.price >= 99.0, 'Zero coupon price should approach nominal');
});

test('MarketDataService - filters historical data by range', async () => {
  const history1M = await marketDataService.getHistoricalMarketData('US912796P781', '1M');
  const historyAll = await marketDataService.getHistoricalMarketData('US912796P781', 'ALL');
  assert.ok(history1M.length <= historyAll.length, '1M range should have fewer or equal points than ALL');
});
