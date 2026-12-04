import React, { useState, useEffect, useCallback } from 'react';
import Card from './common/Card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { getDashboardData, DashboardData } from '../services/dataService';
import { Transaction } from '../types';
import Button from './common/Button';
import Input from './common/Input';
import * as apiService from '../services/apiService';

const StatCard: React.FC<{ title: string, value: string, icon: React.ReactNode }> = ({ title, value, icon }) => (
  <Card className="flex items-center p-4">
    <div className="p-3 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300 mr-4">
      {icon}
    </div>
    <div>
      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{title}</p>
      <p className="text-xl font-semibold text-gray-800 dark:text-gray-200">{value}</p>
    </div>
  </Card>
);

const TransactionItem: React.FC<{ tx: Transaction }> = ({ tx }) => (
    <li className="py-3 flex justify-between items-center">
        <div>
            <p className="font-medium text-gray-800 dark:text-gray-200">{tx.description}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{new Date(tx.date).toLocaleDateString()}</p>
        </div>
        <p className={`font-medium ${tx.amount < 0 ? 'text-red-500' : 'text-green-500'}`}>
            {tx.amount < 0 ? '-' : '+'}${Math.abs(tx.amount).toFixed(2)}
        </p>
    </li>
);

const FundManager: React.FC<{ onUpdate: () => void }> = ({ onUpdate }) => {
    const { user } = useAuth();
    const [amount, setAmount] = useState('');
    const [withdrawAmount, setWithdrawAmount] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [status, setStatus] = useState({ message: '', type: '' });

    const handleAction = async (action: () => Promise<string>) => {
        if (!user) return;
        setIsLoading(true);
        setStatus({ message: '', type: '' });
        try {
            const initialMessage = await action();
            setStatus({ message: initialMessage, type: 'info' });
            onUpdate(); // immediate update for pending states
        } catch (error) {
            setStatus({ message: (error as Error).message, type: 'error' });
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleAddFunds = () => {
        const numAmount = parseFloat(amount);
        if (isNaN(numAmount) || numAmount <= 0) {
            setStatus({ message: 'Please enter a valid amount.', type: 'error' });
            return;
        }
        handleAction(() => apiService.fundLedgerAccount(user!.username, numAmount)).then(() => setAmount(''));
    }

    const handleWithdraw = () => {
        const numAmount = parseFloat(withdrawAmount);
        if (isNaN(numAmount) || numAmount <= 0) {
            setStatus({ message: 'Please enter a valid amount.', type: 'error' });
            return;
        }
        handleAction(() => apiService.withdrawFromLedger(user!.username, numAmount)).then(() => setWithdrawAmount(''));
    }

    return (
        <Card>
            <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">Manage Funds</h3>
            {status.message && (
                <div className={`mb-4 p-3 rounded-md text-sm ${
                    status.type === 'success' ? 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-300' :
                    status.type === 'error' ? 'bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-300' :
                    'bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300'
                }`}>
                    {status.message}
                </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                    <h4 className="font-semibold">Add Funds</h4>
                    <Input label="Amount to Add ($)" type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="500.00" />
                    <Button onClick={handleAddFunds} isLoading={isLoading} className="w-full">Add from Bank</Button>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Simulates an ACH debit from your linked Plaid account to your ledger balance.</p>
                </div>
                 <div className="space-y-3">
                    <h4 className="font-semibold">Withdraw Funds</h4>
                    <Input label="Amount to Withdraw ($)" type="number" value={withdrawAmount} onChange={e => setWithdrawAmount(e.target.value)} placeholder="200.00" />
                    <Button onClick={handleWithdraw} isLoading={isLoading} variant="secondary" className="w-full">Withdraw to Bank</Button>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Simulates an ACH credit from your ledger to your linked bank account.</p>
                </div>
            </div>
        </Card>
    );
}

const COLORS = ['#4f46e5', '#6366f1', '#818cf8', '#a5b4fc', '#c7d2fe', '#e0e7ff'];

const Dashboard: React.FC = () => {
  const { user, refreshData } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (user) {
      setLoading(true);
      const dashboardData = await getDashboardData(user.username);
      setData(dashboardData);
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchData();
    // Set up an interval to refresh data to catch async updates from simulated webhooks
    const interval = setInterval(fetchData, 4000);
    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading || !data) {
    return <div className="text-center p-8">Loading dashboard data...</div>;
  }
  
  const spendingDataForChart = Object.entries(data.spendingByCategory)
    .map(([name, value]) => ({ name, value }))
    .sort((a,b) => b.value - a.value);

  const availableLedgerBalance = data.ledgerBalance - data.pendingWithdrawals;

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Good morning, {user?.username}!</h2>
        <p className="mt-1 text-gray-600 dark:text-gray-400">Here's your financial overview for today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Net Worth" 
          value={`$${data.totalBalance.toFixed(2)}`}
          icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>}
        />
        <StatCard 
          title="Quantum Bank Balance" 
          value={`$${data.ledgerBalance.toFixed(2)}`}
          icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7v10l8 4 8-4V7l-8-4-8 4z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7l8 4 8-4" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 21V11" /></svg>}
        />
        <StatCard 
          title="Monthly Spending" 
          value={`$${data.monthlySpending.toFixed(2)}`}
          icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H4a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>}
        />
        <StatCard 
          title="Investments" 
          value={`$${data.investmentValue.toFixed(2)}`}
          icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>}
        />
      </div>

      <FundManager onUpdate={fetchData} />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        <Card className="lg:col-span-3">
          <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">Recent Account Transactions</h3>
          {data.recentTransactions.length > 0 ? (
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {data.recentTransactions.map(tx => <TransactionItem key={tx.id} tx={tx} />)}
            </ul>
          ) : (
            <p className="text-gray-500 dark:text-gray-400">No transactions yet. Link an account to get started!</p>
          )}
        </Card>
        <Card className="lg:col-span-2">
            <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-gray-100">Spending by Category</h3>
             {spendingDataForChart.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                        <Pie data={spendingDataForChart} cx="50%" cy="50%" labelLine={false} innerRadius={60} outerRadius={80} fill="#8884d8" dataKey="value">
                            {spendingDataForChart.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(value: number) => `$${value.toFixed(2)}`} />
                        <Legend iconType="circle" />
                    </PieChart>
                </ResponsiveContainer>
            ) : (
                <div className="flex items-center justify-center h-full">
                    <p className="text-gray-500 dark:text-gray-400">Not enough spending data to display chart.</p>
                </div>
            )}
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;