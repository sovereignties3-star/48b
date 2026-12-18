import React from 'react';
import { EnhancedCounterparty } from '../../types';
import { formatDate, formatDateTime } from '../../hooks/useUtils';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { FileText, ShieldAlert, BadgeCheck, DollarSign, Users, Activity } from 'lucide-react';

export const OverviewTab: React.FC<{ cp: EnhancedCounterparty }> = ({ cp }) => {
    // Mock chart data based on transaction summary
    const chartData = [
        { name: 'M-5', val: cp.transactionSummary.totalValueLastMonth * 0.8 },
        { name: 'M-4', val: cp.transactionSummary.totalValueLastMonth * 1.1 },
        { name: 'M-3', val: cp.transactionSummary.totalValueLastMonth * 0.9 },
        { name: 'M-2', val: cp.transactionSummary.totalValueLastMonth * 1.05 },
        { name: 'Last Month', val: cp.transactionSummary.totalValueLastMonth },
    ];

    return (
        <div className="space-y-8 animate-fade-in">
            {/* Header Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-gray-750 p-4 rounded-lg border border-gray-600">
                    <div className="text-gray-400 text-xs uppercase font-bold tracking-wider mb-1">Total Trans. Value</div>
                    <div className="text-2xl font-bold text-white">${cp.transactionSummary.totalValueLastMonth.toLocaleString()}</div>
                    <div className="text-green-400 text-xs mt-1">Last 30 days</div>
                </div>
                <div className="bg-gray-750 p-4 rounded-lg border border-gray-600">
                    <div className="text-gray-400 text-xs uppercase font-bold tracking-wider mb-1">Credit Limit</div>
                    <div className="text-2xl font-bold text-white">${cp.creditLimit.toLocaleString()}</div>
                </div>
                <div className="bg-gray-750 p-4 rounded-lg border border-gray-600">
                    <div className="text-gray-400 text-xs uppercase font-bold tracking-wider mb-1">Pending Txns</div>
                    <div className="text-2xl font-bold text-yellow-400">{cp.transactionSummary.pendingTransactionsCount}</div>
                </div>
                <div className="bg-gray-750 p-4 rounded-lg border border-gray-600">
                    <div className="text-gray-400 text-xs uppercase font-bold tracking-wider mb-1">Highest Txn</div>
                    <div className="text-2xl font-bold text-white">${cp.transactionSummary.highestTransactionValue.toLocaleString()}</div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Details */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-700">
                        <h4 className="text-lg font-semibold text-cyan-400 mb-4 flex items-center gap-2"><FileText size={18}/> Company Profile</h4>
                        <div className="grid grid-cols-2 gap-y-4 gap-x-8 text-sm">
                            <div><span className="text-gray-500 block text-xs uppercase">Legal Name</span> <span className="text-gray-200">{cp.legalName}</span></div>
                            <div><span className="text-gray-500 block text-xs uppercase">Tax ID</span> <span className="text-gray-200">{cp.taxId}</span></div>
                            <div><span className="text-gray-500 block text-xs uppercase">Reg Number</span> <span className="text-gray-200">{cp.registrationNumber}</span></div>
                            <div><span className="text-gray-500 block text-xs uppercase">Industry</span> <span className="text-gray-200">{cp.industry}</span></div>
                            <div><span className="text-gray-500 block text-xs uppercase">Website</span> <a href={cp.website} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline">{cp.website}</a></div>
                            <div><span className="text-gray-500 block text-xs uppercase">Phone</span> <span className="text-gray-200">{cp.phone}</span></div>
                        </div>
                    </div>
                    
                    <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-700">
                        <h4 className="text-lg font-semibold text-cyan-400 mb-4 flex items-center gap-2"><ShieldAlert size={18}/> Operational Context</h4>
                        <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">{cp.notes || 'No notes available.'}</p>
                    </div>
                </div>

                {/* Chart & Address */}
                <div className="space-y-6">
                    <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-700">
                        <h4 className="text-lg font-semibold text-cyan-400 mb-4">Transaction Volume</h4>
                        <div className="h-48 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                                    <XAxis dataKey="name" stroke="#9ca3af" fontSize={10} tickLine={false} axisLine={false} />
                                    <YAxis hide />
                                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff' }} itemStyle={{ color: '#fff' }} cursor={{fill: '#374151', opacity: 0.4}} />
                                    <Bar dataKey="val" fill="#06b6d4" radius={[4, 4, 0, 0]} barSize={20} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="bg-gray-900/50 p-6 rounded-lg border border-gray-700">
                        <h4 className="text-lg font-semibold text-cyan-400 mb-4">Primary Address</h4>
                        <address className="text-sm text-gray-300 not-italic">
                            {cp.address.street}<br/>
                            {cp.address.city}, {cp.address.state} {cp.address.zipCode}<br/>
                            {cp.address.country}
                        </address>
                    </div>
                </div>
            </div>
        </div>
    );
};

export const ContactsTab: React.FC<{ cp: EnhancedCounterparty }> = ({ cp }) => (
    <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-gray-400">
            <thead className="text-xs text-gray-500 uppercase bg-gray-900/50 border-b border-gray-700">
                <tr>
                    <th className="px-6 py-3">Name</th>
                    <th className="px-6 py-3">Title</th>
                    <th className="px-6 py-3">Email</th>
                    <th className="px-6 py-3">Status</th>
                </tr>
            </thead>
            <tbody>
                {cp.contacts.map(c => (
                    <tr key={c.id} className="border-b border-gray-800 hover:bg-gray-800/30">
                        <td className="px-6 py-4 font-medium text-white">{c.firstName} {c.lastName}</td>
                        <td className="px-6 py-4">{c.title}</td>
                        <td className="px-6 py-4">{c.email}</td>
                        <td className="px-6 py-4">
                            <span className={`px-2 py-1 text-xs rounded-full ${c.isActive ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>{c.isActive ? 'Active' : 'Inactive'}</span>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);

export const AuditTab: React.FC<{ cp: EnhancedCounterparty }> = ({ cp }) => (
    <div className="space-y-4">
        {cp.auditLog.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map(log => (
            <div key={log.id} className="flex gap-4 p-4 rounded-lg bg-gray-900/30 border border-gray-800">
                <div className="min-w-[140px] text-xs text-gray-500 font-mono pt-1">{formatDateTime(log.timestamp)}</div>
                <div>
                    <div className="text-sm font-semibold text-gray-200">{log.action}</div>
                    <div className="text-xs text-gray-400 mt-1">{log.details}</div>
                    <div className="text-xs text-cyan-600 mt-2">by {log.userName}</div>
                </div>
            </div>
        ))}
    </div>
);
