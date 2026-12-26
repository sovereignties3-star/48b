import React, { useState, useEffect, useCallback } from 'react';
import Card from './common/Card';
import Button from './common/Button';
import Input from './common/Input';
import { useAuth } from '../contexts/AuthContext';
import * as dataService from '../services/dataService';
import * as apiService from '../services/apiService';
import { QCTransaction } from '../types';

const QCTransactionItem: React.FC<{ tx: QCTransaction }> = ({ tx }) => (
    <li className="py-3 flex justify-between items-center border-b border-gray-200 dark:border-gray-700 last:border-b-0">
        <div>
            <p className="font-medium text-gray-800 dark:text-gray-200">{tx.description}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{new Date(tx.date).toLocaleString()}</p>
        </div>
        <p className={`font-semibold text-lg ${tx.amount < 0 ? 'text-red-500' : 'text-green-500'}`}>
            {tx.amount < 0 ? '' : '+'}{tx.amount.toLocaleString()} QC
        </p>
    </li>
);

const VirtualItem: React.FC<{ name: string; price: number; onBuy: () => Promise<void>; disabled: boolean; }> = ({ name, price, onBuy, disabled }) => {
    const [isBuying, setIsBuying] = useState(false);
    const handleBuy = async () => {
        setIsBuying(true);
        await onBuy();
        setIsBuying(false);
    }
    return (
        <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 p-3 rounded-md">
            <div>
                <p className="font-medium text-gray-800 dark:text-gray-200">{name}</p>
                <p className="text-indigo-500 font-bold">{price} QC</p>
            </div>
            <Button onClick={handleBuy} isLoading={isBuying} disabled={disabled || isBuying} variant="secondary" className="px-3 py-1 text-sm">Buy</Button>
        </div>
    )
};


const QBMetaWorld: React.FC = () => {
    const { user, refreshData } = useAuth();
    const [data, setData] = useState<dataService.QCMetaWorldData | null>(null);
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState({ message: '', type: '' });
    const [withdrawAmount, setWithdrawAmount] = useState('');

    const fetchData = useCallback(async () => {
        if (user) {
            setLoading(true);
            const worldData = await dataService.getQCMetaWorldData(user.username);
            setData(worldData);
            
            if (!worldData.hasReceivedWelcomeQC) {
                const welcomeMessage = await apiService.grantWelcomeQC(user.username);
                setStatus({ message: welcomeMessage, type: 'success' });
                // Re-fetch data after getting bonus
                const updatedData = await dataService.getQCMetaWorldData(user.username);
                setData(updatedData);
            }
             setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleAction = async (action: () => Promise<string>) => {
        setStatus({ message: '', type: '' });
        try {
            const successMessage = await action();
            setStatus({ message: successMessage, type: 'success' });
            fetchData(); // Refresh data on success
            refreshData(); // Refresh global data
        } catch (error) {
            setStatus({ message: (error as Error).message, type: 'error' });
        }
    };
    
    const handleBuy500QC = () => handleAction(() => apiService.buyQCWithStripe(user!.username, 5));
    
    const handlePurchaseItem = (name: string, price: number) => () => handleAction(() => apiService.purchaseVirtualItem(user!.username, name, price));
    
    const handleWithdraw = () => {
        const amount = parseInt(withdrawAmount, 10);
        if (isNaN(amount) || amount <= 0) {
            setStatus({ message: 'Please enter a valid amount to withdraw.', type: 'error' });
            return;
        }
        handleAction(() => apiService.withdrawQCToUSD(user!.username, amount));
        setWithdrawAmount('');
    };

    if (loading || !data) {
        return <div className="text-center p-8">Entering Meta-World...</div>;
    }

    return (
        <div className="space-y-8 animate-fade-in">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100">QB Meta-World</h2>

            {status.message && (
                <div className={`p-4 rounded-md text-sm ${status.type === 'success' ? 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-300'}`}>
                    {status.message}
                </div>
            )}
            
            <Card className="text-center">
                <p className="text-lg font-medium text-gray-600 dark:text-gray-400">Your Balance</p>
                <p className="text-5xl font-bold text-indigo-600 dark:text-indigo-400 tracking-tight">
                    {data.qcBalance.toLocaleString()} QC
                </p>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card>
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Quantum Store</h3>
                    <div className="bg-gray-100 dark:bg-gray-700 p-4 rounded-lg flex justify-between items-center">
                        <div>
                            <p className="text-lg font-bold text-gray-800 dark:text-gray-200">500 QC</p>
                            <p className="text-gray-600 dark:text-gray-400">Price: $5.00 USD</p>
                        </div>
                        <Button onClick={handleBuy500QC}>Buy Now</Button>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">Purchases are simulated via Stripe and credit your QC balance instantly.</p>
                </Card>
                <Card>
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Withdraw QC</h3>
                    <div className="space-y-3">
                        <Input 
                            label="QC Amount to Withdraw"
                            type="number"
                            value={withdrawAmount}
                            onChange={e => setWithdrawAmount(e.target.value)}
                            placeholder="e.g., 10000"
                            disabled={!data.hasCheckingAccount}
                        />
                        <Button onClick={handleWithdraw} className="w-full" disabled={!data.hasCheckingAccount || !withdrawAmount}>
                           Withdraw to Bank
                        </Button>
                    </div>
                     {!data.hasCheckingAccount ? (
                        <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-2">Please link a bank account in Plaid Services to enable withdrawals.</p>
                     ) : (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">100 QC = $1.00 USD. Funds are sent to your linked account via Modern Treasury.</p>
                     )}
                </Card>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card>
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Virtual Items</h3>
                    <div className="space-y-2">
                        <VirtualItem name="Virtual Hat" price={10} onBuy={handlePurchaseItem("Virtual Hat", 10)} disabled={data.qcBalance < 10} />
                        <VirtualItem name="Virtual Sword" price={50} onBuy={handlePurchaseItem("Virtual Sword", 50)} disabled={data.qcBalance < 50} />
                        <VirtualItem name="Virtual Pet" price={250} onBuy={handlePurchaseItem("Virtual Pet", 250)} disabled={data.qcBalance < 250} />
                    </div>
                </Card>
                 <Card className="flex flex-col">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">QC Transaction History</h3>
                    {data.qcTransactions.length > 0 ? (
                        <ul className="flex-1 overflow-y-auto -mx-6 px-6">
                            {data.qcTransactions.slice(0, 5).map(tx => <QCTransactionItem key={tx.id} tx={tx} />)}
                        </ul>
                    ) : (
                        <p className="text-gray-500 dark:text-gray-400">No QC transactions yet.</p>
                    )}
                </Card>
            </div>
        </div>
    );
};

export default QBMetaWorld;