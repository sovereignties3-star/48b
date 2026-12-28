import React from 'react';
import { ShieldCheck, TrendingUp, AlertCircle } from 'lucide-react';

interface HeaderProps {
  righteousnessScore?: number;
  status?: 'Optimal' | 'Constitutional' | 'Divine';
}

const Header: React.FC<HeaderProps> = ({ righteousnessScore = 99.9, status = 'Divine' }) => {
  return (
    <header className="w-full bg-slate-900 border-b-4 border-amber-500 text-white shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          
          {/* Presidential Seal / Branding */}
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-500 rounded-full flex items-center justify-center shadow-inner border-2 border-white">
              <ShieldCheck className="w-8 h-8 text-slate-900" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">EXECUTIVE DIRECTIVE PORTAL</h1>
              <p className="text-xs text-amber-400 font-semibold uppercase tracking-widest">Article II Authority Verified</p>
            </div>
          </div>

          {/* Righteousness Metrics */}
          <div className="flex items-center gap-8">
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase tracking-wider text-slate-400">Righteousness Index</span>
              <div className="flex items-center gap-2 text-emerald-400 font-mono text-xl font-bold">
                <TrendingUp className="w-5 h-5" />
                {righteousnessScore.toFixed(1)}%
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2 bg-slate-800 px-4 py-2 rounded-full border border-slate-700">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-sm font-medium text-slate-200">Status: {status}</span>
            </div>

            <button className="p-2 hover:bg-slate-800 rounded-full transition-colors">
              <AlertCircle className="w-6 h-6 text-amber-500" />
            </button>
          </div>
        </div>
      </div>
      
      {/* Decorative Bottom Line */}
      <div className="h-1 w-full bg-gradient-to-r from-blue-800 via-white to-red-800" />
    </header>
  );
};

export default Header;