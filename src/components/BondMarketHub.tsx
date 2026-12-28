import React, { useState } from 'react';
import { marketDataService, HistoricalDataRange } from '../services/MarketDataService';
import { TrendingUp, BarChart3, DollarSign, Calendar, Layers } from 'lucide-react';

export const BondMarketHub: React.FC = () => {
  const [selectedIsin, setSelectedIsin] = useState('US912810RT85'); // US Treasury 10Y
  const [range, setRange] = useState<HistoricalDataRange>('1Y');

  const { current, historical } = marketDataService.getMarketData(selectedIsin, range);

  return (
    <div className="space-y-8">
      {/* Header & Bond Selector */}
      <div className="bg-slate-900/80 border border-slate-800 p-8 rounded-3xl backdrop-blur flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-indigo-400" /> Bond & Sovereign Yield Market
          </h2>
          <p className="text-sm text-slate-400 mt-1">Real-time pricing, historical yield tracking, and zero-coupon analytics.</p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={selectedIsin}
            onChange={(e) => setSelectedIsin(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
          >
            <option value="US912810RT85">US Treasury 10Y (US912810RT85)</option>
            <option value="US912796P781">US CMB 21dec2021 4m (US912796P781 - Matured)</option>
          </select>
        </div>
      </div>

      {/* Current Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl backdrop-blur">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Current Price</span>
            <DollarSign className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-extrabold text-white">
            {current.price !== null ? `$${current.price.toFixed(2)}` : <span className="text-slate-500 text-lg">Matured (N/A)</span>}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl backdrop-blur">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Current Yield</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-extrabold text-white">
            {current.yield !== null ? `${current.yield.toFixed(3)}%` : <span className="text-slate-500 text-lg">Matured (N/A)</span>}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl backdrop-blur">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Last Updated</span>
            <Calendar className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-sm font-semibold text-slate-200 mt-2">
            {current.lastUpdated ? new Date(current.lastUpdated).toLocaleString() : 'N/A'}
          </div>
        </div>
      </div>

      {/* Historical Data Range Tabs & Table/Chart */}
      <div className="bg-slate-900/80 border border-slate-800 p-8 rounded-3xl backdrop-blur space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400" /> Historical Price & Yield Curve
          </h3>
          <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
            {(['1M', '3M', '1Y', '3Y', 'ALL'] as HistoricalDataRange[]).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${range === r ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="border border-slate-800 rounded-2xl overflow-hidden">
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-950 text-slate-400 text-xs uppercase tracking-wider sticky top-0 border-b border-slate-800">
                <tr>
                  <th className="p-4 font-semibold">Date</th>
                  <th className="p-4 font-semibold">Price ($)</th>
                  <th className="p-4 font-semibold">Yield (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-sm text-slate-300 font-mono">
                {historical.map((pt, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/50 transition">
                    <td className="p-4">{new Date(pt.date).toLocaleDateString()}</td>
                    <td className="p-4">{pt.price !== null ? pt.price.toFixed(2) : '-'}</td>
                    <td className="p-4">{pt.yield !== null ? `${pt.yield.toFixed(3)}%` : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
