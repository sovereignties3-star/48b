
import React, { useContext } from 'react';
import { DataContext } from '../context/DataContext';
import Card from './Card';

const Dashboard: React.FC = () => {
  const context = useContext(DataContext);
  if (!context) return null;

  const totalBalance = context.accounts.reduce((sum, acc) => sum + acc.balances.current, 0);

  return (
    <div className="space-y-8 animate-fade-in">
      <section>
        <h2 className="text-sm font-black uppercase tracking-widest text-slate-500 mb-2">Portfolio Overview</h2>
        <div className="flex items-baseline gap-4">
          <h1 className="text-6xl font-black text-white tracking-tighter">
            {totalBalance.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
          </h1>
          <span className="text-green-400 font-bold bg-green-400/10 px-3 py-1 rounded-full text-sm">+2.4% today</span>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card title="Cash Liquidity">
          <p className="text-3xl font-black text-white">$12,450.25</p>
          <p className="text-xs text-slate-500 mt-1 uppercase font-bold tracking-widest">Available in checking</p>
        </Card>
        <Card title="Vault Savings">
          <p className="text-3xl font-black text-white">$45,200.00</p>
          <p className="text-xs text-slate-500 mt-1 uppercase font-bold tracking-widest">High-Yield Protected</p>
        </Card>
        <Card title="Active Threats">
          <p className="text-3xl font-black text-red-500">2</p>
          <p className="text-xs text-slate-500 mt-1 uppercase font-bold tracking-widest">Requiring Action</p>
        </Card>
        <Card title="Auth Health">
          <p className="text-3xl font-black text-cyan-400">Secure</p>
          <p className="text-xs text-slate-500 mt-1 uppercase font-bold tracking-widest">Biometric Active</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
           <h3 className="text-xl font-bold text-white">Market Trends</h3>
           <div className="glass h-64 rounded-3xl flex items-center justify-center border-2 border-dashed border-slate-700">
             <p className="text-slate-500 font-mono italic">Advanced D3 visualization would render here.</p>
           </div>
        </div>
        <Card title="Recent Transactions" className="h-fit">
          <div className="space-y-4">
            {[
              { id: 1, merchant: 'Tesla Motors', amount: -2500, date: 'Mar 05' },
              { id: 2, merchant: 'Vanguard Invest', amount: 1500, date: 'Mar 04' },
              { id: 3, merchant: 'Apple Store', amount: -199.99, date: 'Mar 03' }
            ].map(tx => (
              <div key={tx.id} className="flex justify-between items-center py-2 border-b border-slate-800 last:border-0">
                <div>
                  <p className="font-bold text-slate-200">{tx.merchant}</p>
                  <p className="text-xs text-slate-500">{tx.date}</p>
                </div>
                <span className={`font-mono font-bold ${tx.amount > 0 ? 'text-green-400' : 'text-slate-100'}`}>
                  {tx.amount > 0 ? '+' : ''}{tx.amount.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
