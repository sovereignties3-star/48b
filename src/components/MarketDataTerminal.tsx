import * as React from 'react';
import { useState, useEffect } from 'react';
import {
  TrendingUp,
  DollarSign,
  Calendar,
  Layers,
  Search,
  RefreshCw,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  FileText,
  Activity,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import {
  marketDataService,
  MarketDataPoint,
  CurrentMarketData,
  HistoricalDataRange
} from '../services/marketDataService';

export const MarketDataTerminal: React.FC = () => {
  const [selectedIsin, setSelectedIsin] = useState<string>('US912796P781');
  const [range, setRange] = useState<HistoricalDataRange>('ALL');
  const [currentData, setCurrentData] = useState<CurrentMarketData | null>(null);
  const [historicalData, setHistoricalData] = useState<MarketDataPoint[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [customIsin, setCustomIsin] = useState<string>('');

  const isins = marketDataService.getKnownIsins();

  const loadData = async (isin: string, selectedRange: HistoricalDataRange) => {
    setLoading(true);
    try {
      const [curr, hist] = await Promise.all([
        marketDataService.getCurrentMarketData(isin),
        marketDataService.getHistoricalMarketData(isin, selectedRange)
      ]);
      setCurrentData(curr);
      setHistoricalData(hist);
    } catch (err) {
      console.error('Failed to load market data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedIsin, range);
  }, [selectedIsin, range]);

  const bondLabels: Record<string, { name: string; type: string; details: string }> = {
    'US912796P781': {
      name: 'USA, CMB 21dec2021 4m',
      type: 'US Treasury Cash Management Bill (Zero-Coupon)',
      details: 'Matured Dec 21, 2021. Approached Par ($100) at maturity. Cessation of active trading Dec 17, 2021.'
    },
    'US0000000001': {
      name: 'Active Benchmark Fixed Income 2028',
      type: 'Fixed Rate Coupon Bond',
      details: 'Active trading. Current yield 2.50% at 101.25 price.'
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6 text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
              FIXED INCOME & TREASURY
            </span>
            <span className="text-xs font-mono text-slate-400">ISIN Market Service Engine</span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-white mt-1 flex items-center gap-2">
            <Activity className="w-6 h-6 text-amber-400" />
            Bond Market Data & Zero-Coupon Pricing Engine
          </h2>
        </div>

        <button
          onClick={() => loadData(selectedIsin, range)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Quotes
        </button>
      </div>

      {/* ISIN Selector & Details */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* ISIN List Buttons */}
        <div className="space-y-2 md:col-span-1">
          <label className="text-xs font-mono text-slate-400 block">Select Bond / ISIN:</label>
          <div className="space-y-1.5">
            {isins.map((isin) => {
              const meta = bondLabels[isin] || { name: isin, type: 'Bond', details: '' };
              const isSelected = selectedIsin === isin;
              return (
                <button
                  key={isin}
                  onClick={() => setSelectedIsin(isin)}
                  className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500/10 border-amber-500/40 text-amber-300 shadow-md'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs">{isin}</span>
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />}
                  </div>
                  <div className="text-xs font-semibold mt-0.5 truncate">{meta.name}</div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">{meta.type}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Current Quote Display Card */}
        <div className="md:col-span-2 bg-slate-950 p-5 rounded-xl border border-slate-800 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400 uppercase">ISIN Overview: {selectedIsin}</span>
              <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Updated: {currentData?.lastUpdated ? new Date(currentData.lastUpdated).toLocaleDateString() : 'N/A'}
              </span>
            </div>
            <h3 className="text-lg font-bold text-white">
              {bondLabels[selectedIsin]?.name || selectedIsin}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              {bondLabels[selectedIsin]?.details || 'Fixed income instrument managed under MarketDataService.'}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-800">
            <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
              <span className="text-[10px] font-mono text-slate-400 block">Current Price</span>
              <span className="text-lg font-bold text-amber-300">
                {currentData?.price !== null && currentData?.price !== undefined
                  ? `$${currentData.price.toFixed(2)}`
                  : 'Par (Matured)'}
              </span>
              <span className="text-[10px] text-slate-500 block">
                {currentData?.price === null ? 'Redeemed at nominal $100' : 'Market Clean Price'}
              </span>
            </div>

            <div className="p-3 bg-slate-900 rounded-lg border border-slate-800">
              <span className="text-[10px] font-mono text-slate-400 block">Yield to Maturity (YTM)</span>
              <span className="text-lg font-bold text-emerald-400">
                {currentData?.yield !== null && currentData?.yield !== undefined
                  ? `${(currentData.yield * 100).toFixed(2)}%`
                  : '0.00% (Matured)'}
              </span>
              <span className="text-[10px] text-slate-500 block">Annualized Effective Yield</span>
            </div>

            <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 col-span-2 sm:col-span-1">
              <span className="text-[10px] font-mono text-slate-400 block">Pricing Formula</span>
              <span className="text-xs font-mono font-bold text-sky-400 block mt-1">
                P = N / (1+Y)^(t/365.25)
              </span>
              <span className="text-[10px] text-slate-500 block">Zero-Coupon Compound</span>
            </div>
          </div>
        </div>
      </div>

      {/* Historical Range Filter */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
        <span className="text-xs font-mono text-slate-400">Historical Term Filter:</span>
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
          {(['1M', '3M', '1Y', '3Y', 'ALL'] as HistoricalDataRange[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                range === r
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Historical Data Table / Points */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono text-slate-400 px-1">
          <span>Historical Curve Observations ({historicalData.length} Points)</span>
          <span>Sampled weekly towards maturity</span>
        </div>

        <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/70 divide-y divide-slate-800/80 font-mono text-xs">
          {historicalData.slice(-10).reverse().map((point, index) => (
            <div key={index} className="px-4 py-2 flex items-center justify-between hover:bg-slate-900/60 transition-colors">
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-slate-300">{new Date(point.date).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-[10px] text-slate-500 mr-1.5">PRICE:</span>
                  <span className="font-bold text-amber-300">
                    {point.price !== null ? `$${point.price.toFixed(2)}` : 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 mr-1.5">YIELD:</span>
                  <span className="font-bold text-emerald-400">
                    {point.yield !== null ? `${(point.yield * 100).toFixed(2)}%` : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MarketDataTerminal;
