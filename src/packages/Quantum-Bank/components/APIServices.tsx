import React, { useState, useEffect } from 'react';
import Card from './common/Card';
import Input from './common/Input';
import Button from './common/Button';
import PlaidLinkModal from './common/PlaidLinkModal';
import { ServiceId, PaymentOrder, VirtualCard, Transaction } from '../types';
import { useAuth } from '../contexts/AuthContext';
import * as apiService from '../services/apiService';

interface APIServicesProps {
  service: ServiceId;
}

const formatCardNumber = (num: string) => num.replace(/(\d{4})/g, '$1 ').trim();
const getStatusColor = (status: string) => {
    switch (status) {
        case 'completed': return 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300';
        case 'pending': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300';
        case 'failed': return 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300';
        default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
};

const VirtualCardComponent: React.FC<{ card: VirtualCard, onToggleFreeze: (cardId: string, isFrozen: boolean) => void }> = ({ card, onToggleFreeze }) => (
    <div className={`relative p-6 rounded-xl text-white w-full max-w-sm mx-auto shadow-lg transition-all duration-300 ${card.isFrozen ? 'bg-gray-500' : 'bg-gradient-to-br from-indigo-500 to-purple-600'}`}>
        {card.isFrozen && <div className="absolute inset-0 bg-black bg-opacity-50 rounded-xl flex items-center justify-center text-2xl font-bold">FROZEN</div>}
        <div className="flex justify-between items-start">
            <span className="text-2xl font-bold">Quantum Bank</span>
            <span className="font-semibold text-lg">{card.network}</span>
        </div>
        <div className="my-6">
            <p className="text-xl md:text-2xl font-mono tracking-wider">{formatCardNumber(card.cardNumber)}</p>
        </div>
        <div className="flex justify-between items-end">
            <div>
                <p className="text-xs uppercase">Expires</p>
                <p className="font-medium">{card.expiryDate}</p>
            </div>
            <div>
                <p className="text-xs uppercase">CVV</p>
                <p className="font-medium">{card.cvv}</p>
            </div>
        </div>
        <Button onClick={() => onToggleFreeze(card.id, !card.isFrozen)} variant="secondary" className="w-full mt-6">
            {card.isFrozen ? 'Unfreeze Card' : 'Freeze Card'}
        </Button>
    </div>
);


const APIServices: React.FC<APIServicesProps> = ({ service }) => {
  const { user, refreshData } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState({ message: '', type: '' });
  const [showPlaidModal, setShowPlaidModal] = useState(false);
  
  // State for various services
  const [mtData, setMtData] = useState<{paymentOrders: PaymentOrder[]}>({paymentOrders: []});
  const [cardData, setCardData] = useState<VirtualCard | null>(null);
  const [blockchainData, setBlockchainData] = useState<{eligibleTxs: Transaction[]}>({eligibleTxs: []});
  const [hfData, setHfData] = useState<any>(null);

  // State for interactive components
  const [codeContent, setCodeContent] = useState('def handle_payout(data):\n  # Add custom logic here\n  print("Payout processed:", data)');
  const [commitMessage, setCommitMessage] = useState('feat: update webhook handler logic');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [bridgeAmount, setBridgeAmount] = useState('');
  const [citiAmount, setCitiAmount] = useState('100.00');
  const [stripeAmount, setStripeAmount] = useState('50.00');

  useEffect(() => {
    const fetchServiceData = async () => {
        if (!user) return;
        setIsLoading(true);
        setStatus({ message: '', type: '' });
        try {
            switch(service) {
                case ServiceId.MODERN_TREASURY:
                    setMtData(await apiService.getModernTreasuryData(user.username));
                    break;
                case ServiceId.VISA:
                    setCardData(await apiService.getCardDetails(user.username, 'Visa'));
                    break;
                case ServiceId.MASTERCARD:
                    setCardData(await apiService.getCardDetails(user.username, 'MasterCard'));
                    break;
                case ServiceId.BLOCKCHAIN:
                    setBlockchainData({ eligibleTxs: await apiService.getEligibleTransactionsForNFT(user.username)});
                    break;
                case ServiceId.HUGGINGFACE:
                    setHfData(await apiService.getHuggingFaceModelStatus(user.username));
                    break;
            }
        } catch (error) {
            setStatus({ message: (error as Error).message, type: 'error' });
        } finally {
            setIsLoading(false);
        }
    };
    fetchServiceData();
  }, [service, user]);

  // Generic handler for API calls that cause a state change
  const handleAPICall = async (apiFunction: () => Promise<string>, refetchService?: ServiceId) => {
    if (!user) return;
    setStatus({ message: '', type: '' });
    setIsLoading(true);
    try {
        const successMessage = await apiFunction();
        setStatus({ message: successMessage, type: 'success' });
        refreshData(); // Refresh global data context
        // Refetch data for the current service if needed
        if (refetchService && refetchService === service) {
           switch(refetchService) {
                case ServiceId.VISA:
                    setCardData(await apiService.getCardDetails(user.username, 'Visa'));
                    break;
                case ServiceId.MASTERCARD:
                    setCardData(await apiService.getCardDetails(user.username, 'MasterCard'));
                    break;
                 case ServiceId.MODERN_TREASURY:
                    setMtData(await apiService.getModernTreasuryData(user.username));
                    break;
            }
        }
    } catch (error) {
        setStatus({ message: (error as Error).message, type: 'error' });
    } finally {
        setIsLoading(false);
    }
  };
  
  const renderContent = () => {
    if (!user) return null;
    
    switch (service) {
      case ServiceId.CITIBANK:
        return (
          <>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Initiate Payment</h3>
            <form onSubmit={(e) => { e.preventDefault(); handleAPICall(() => apiService.initiateCitibankPayment(user.username, parseFloat(citiAmount))); }}>
                <div className="space-y-4">
                  <Input label="From Account ID" placeholder="C12345678" defaultValue="C12345678" disabled />
                  <Input label="To Account Number" placeholder="C87654321" defaultValue="C87654321" disabled />
                  <Input label="Amount" type="number" placeholder="100.00" value={citiAmount} onChange={(e) => setCitiAmount(e.target.value)} />
                  <Button type="submit" isLoading={isLoading} disabled={!citiAmount || parseFloat(citiAmount) <= 0}>
                    Initiate Payment
                  </Button>
                </div>
            </form>
          </>
        );
      case ServiceId.PLAID:
        return (
          <>
            {showPlaidModal && <PlaidLinkModal 
              onClose={() => setShowPlaidModal(false)} 
              onSuccess={() => {
                setShowPlaidModal(false);
                handleAPICall(() => apiService.linkPlaidAccount(user.username));
              }}
            />}
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Link Bank Account</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Connect your bank accounts securely using our Plaid simulation to automatically generate and link realistic financial data to your profile.
            </p>
            <Button onClick={() => setShowPlaidModal(true)} isLoading={isLoading}>
              Link an Account
            </Button>
          </>
        );
      case ServiceId.STRIPE:
         return (
          <>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Create a Charge</h3>
            <form onSubmit={(e) => { e.preventDefault(); handleAPICall(() => apiService.createStripeCharge(user.username, Math.round(parseFloat(stripeAmount) * 100))); }}>
                <div className="space-y-4">
                  <Input label="Customer Email" type="email" placeholder="customer@example.com" defaultValue="customer@example.com" disabled />
                  <Input label="Amount ($)" type="number" placeholder="50.00" value={stripeAmount} onChange={(e) => setStripeAmount(e.target.value)} />
                  <Button type="submit" isLoading={isLoading} disabled={!stripeAmount || parseFloat(stripeAmount) <= 0}>
                    Charge Customer
                  </Button>
                </div>
            </form>
          </>
        );
       case ServiceId.MODERN_TREASURY:
        return (
            <>
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Payment Orders</h3>
                    <Button onClick={() => handleAPICall(() => apiService.reconcileTransactions(user.username), ServiceId.MODERN_TREASURY)} variant="secondary">Reconcile</Button>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        {/* table header */}
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Date</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Description</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Amount</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Status</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {mtData.paymentOrders.map(po => (
                                <tr key={po.id}>
                                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{new Date(po.createdAt).toLocaleDateString()}</td>
                                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{po.description}</td>
                                    <td className={`px-4 py-4 whitespace-nowrap text-sm font-medium ${po.type === 'credit' ? 'text-red-500' : 'text-green-500'}`}>{po.type === 'credit' ? '-' : '+'}${po.amount.toFixed(2)}</td>
                                    <td className="px-4 py-4 whitespace-nowrap text-sm"><span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(po.status)}`}>{po.status}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </>
        );
    case ServiceId.VISA:
    case ServiceId.MASTERCARD:
        return cardData ? <VirtualCardComponent card={cardData} onToggleFreeze={(cardId, isFrozen) => handleAPICall(() => apiService.setCardStatus(user.username, cardId, isFrozen), service)} /> : <div>Loading card details...</div>;
    case ServiceId.BLOCKCHAIN:
        return (
            <>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div>
                        <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Bridge Funds to DeFi</h3>
                        <div className="space-y-3">
                            <Input label="Amount to Bridge from Ledger" type="number" value={bridgeAmount} onChange={e => setBridgeAmount(e.target.value)} placeholder="100.00" />
                            <Button onClick={() => handleAPICall(() => apiService.bridgeToDeFi(user.username, parseFloat(bridgeAmount)))} disabled={!bridgeAmount}>Bridge Funds</Button>
                        </div>
                    </div>
                    <div>
                        <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Mint a Transaction NFT</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Immortalize a significant transaction on the blockchain.</p>
                        <div className="space-y-2">
                            {blockchainData.eligibleTxs.map(tx => (
                                <div key={tx.id} className="bg-gray-50 dark:bg-gray-700/50 p-2 rounded-md flex justify-between items-center">
                                    <div>
                                        <p className="font-medium text-sm">{tx.description}</p>
                                        <p className="text-xs text-gray-500">{new Date(tx.date).toLocaleDateString()} - ${Math.abs(tx.amount).toFixed(2)}</p>
                                    </div>
                                    <Button onClick={() => handleAPICall(() => apiService.mintTransactionNFT(user.username, tx.id))} variant="secondary" className="text-xs px-2 py-1">Mint</Button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </>
        )
      case ServiceId.GITHUB:
        return (
          <>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Commit to Repository</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
                Act as a lightweight IDE to make changes to your connected repository. Edit the file content and commit your changes directly.
            </p>
            <div className="space-y-4">
                <div>
                    <label htmlFor="code-content" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">webhook_handler.py</label>
                    <textarea 
                        id="code-content"
                        value={codeContent}
                        onChange={e => setCodeContent(e.target.value)}
                        rows={5}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-gray-900 text-gray-100 font-mono text-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    />
                </div>
                <Input label="Commit Message" value={commitMessage} onChange={e => setCommitMessage(e.target.value)} />
                <Button onClick={() => handleAPICall(() => apiService.commitToGitHub(user.username, codeContent))} isLoading={isLoading}>
                    Commit to main
                </Button>
            </div>
          </>
        );
      case ServiceId.HUGGINGFACE:
        return hfData && (
          <>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">AI Model Management</h3>
            <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
                <p className="text-sm text-gray-500">Model Name</p>
                <p className="font-mono text-indigo-600 dark:text-indigo-400">{hfData.modelName}</p>
                <div className="flex space-x-8 mt-4">
                    <div>
                        <p className="text-sm text-gray-500">Accuracy</p>
                        <p className="font-semibold text-lg">{hfData.accuracy}</p>
                    </div>
                     <div>
                        <p className="text-sm text-gray-500">Last Deployed</p>
                        <p className="font-semibold text-lg">{hfData.lastUpdated}</p>
                    </div>
                </div>
            </div>
            <Button onClick={() => handleAPICall(() => apiService.deployToHuggingFace(user.username))} className="mt-4">
                Retrain & Deploy Latest Model
            </Button>
          </>
        );
      case ServiceId.PIPEDREAM:
        return (
          <>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Create Payout Notification Workflow</h3>
             <p className="text-gray-600 dark:text-gray-400 mb-4">
                Create a new Pipedream workflow from a template to get Slack notifications for every merchant payout. Save the unique webhook URL below.
            </p>
             <div className="space-y-4">
                <Input label="Pipedream Webhook URL" value={webhookUrl} onChange={e => setWebhookUrl(e.target.value)} placeholder="https://endpoint.m.pipedream.net/..." />
                <Button onClick={() => handleAPICall(() => apiService.savePipedreamWebhook(user.username, webhookUrl))} isLoading={isLoading} disabled={!webhookUrl}>
                    Save Workflow
                </Button>
            </div>
          </>
        );
      default:
         return (
          <>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Trigger Action for {service}</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              This is a functional demonstration for {service}. Clicking the button will perform a predefined action and log it to your user data.
            </p>
            <Button onClick={() => handleAPICall(() => apiService.triggerGenericApiAction(user.username, service))} isLoading={isLoading}>
              Trigger {service} Action
            </Button>
          </>
        );
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100">{service}</h2>
      <Card>
        {isLoading && !cardData && service !== ServiceId.PLAID ? <div className="text-center p-4">Loading service data...</div> : renderContent()}
        {status.message && (
          <div className={`mt-4 p-3 rounded-md text-sm ${status.type === 'success' ? 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-300'}`}>
            {status.message}
          </div>
        )}
      </Card>
    </div>
  );
};

export default APIServices;