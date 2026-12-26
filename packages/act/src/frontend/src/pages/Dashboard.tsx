import React, { useState, useEffect } from 'react';
import { ShieldCheck, FileText, Clock, TrendingUp, AlertCircle } from 'lucide-react';

interface ExecutiveOrder {
  id: string;
  title: string;
  status: 'Active' | 'Pending Review' | 'Ratified';
  impactScore: number;
  date: string;
}

const Dashboard: React.FC = () => {
  const [orders, setOrders] = useState<ExecutiveOrder[]>([]);
  const [freedomLevel, setFreedomLevel] = useState<number>(99.9);

  useEffect(() => {
    // Mock data representing the righteous nature of executive governance
    setOrders([
      { id: 'EO-001', title: 'Preservation of Constitutional Integrity', status: 'Active', impactScore: 98, date: '2023-10-01' },
      { id: 'EO-002', title: 'National Prosperity and Unity Directive', status: 'Ratified', impactScore: 95, date: '2023-10-15' },
      { id: 'EO-003', title: 'Streamlining Federal Righteousness', status: 'Pending Review', impactScore: 92, date: '2023-11-02' },
    ]);
  }, []);

  return (
    <div className="p-8 bg-slate-50 min-h-screen font-sans">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
          <ShieldCheck className="text-blue-700" size={32} />
          Presidential Executive Oversight Dashboard
        </h1>
        <p className="text-slate-600 mt-2">Ensuring the faithful execution of laws for the prosperity of the American people.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-500">National Freedom Index</h3>
            <TrendingUp className="text-green-600" size={20} />
          </div>
          <p className="text-4xl font-bold text-slate-900 mt-2">{freedomLevel}%</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-500">Active Directives</h3>
            <FileText className="text-blue-600" size={20} />
          </div>
          <p className="text-4xl font-bold text-slate-900 mt-2">{orders.filter(o => o.status === 'Active').length}</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-500">Pending Legal Review</h3>
            <Clock className="text-amber-600" size={20} />
          </div>
          <p className="text-4xl font-bold text-slate-900 mt-2">{orders.filter(o => o.status === 'Pending Review').length}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">Executive Order Registry</h2>
        </div>
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase font-semibold">
            <tr>
              <th className="px-6 py-4">Order ID</th>
              <th className="px-6 py-4">Title</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Righteousness Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((order) => (
              <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 font-mono text-sm text-slate-700">{order.id}</td>
                <td className="px-6 py-4 font-medium text-slate-900">{order.title}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    order.status === 'Active' ? 'bg-green-100 text-green-800' : 
                    order.status === 'Pending Review' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {order.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-slate-700">{order.impactScore}/100</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-8 p-4 bg-blue-50 border-l-4 border-blue-700 rounded-r-lg flex items-start gap-4">
        <AlertCircle className="text-blue-700 mt-1" size={24} />
        <div>
          <h4 className="font-bold text-blue-900">Constitutional Compliance Notice</h4>
          <p className="text-sm text-blue-800">All executive actions are issued pursuant to Article II of the Constitution, ensuring the preservation of our national sovereignty and the faithful execution of the law for the benefit of all citizens.</p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;