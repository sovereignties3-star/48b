import React, { useState } from 'react';
import Button from './Button';

interface PlaidLinkModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

const banks = [
    { name: 'Chase', logo: 'https://logo.clearbit.com/chase.com' },
    { name: 'Bank of America', logo: 'https://logo.clearbit.com/bankofamerica.com' },
    { name: 'Wells Fargo', logo: 'https://logo.clearbit.com/wellsfargo.com' },
    { name: 'Citibank', logo: 'https://logo.clearbit.com/citi.com' },
    { name: 'U.S. Bank', logo: 'https://logo.clearbit.com/usbank.com' },
    { name: 'Capital One', logo: 'https://logo.clearbit.com/capitalone.com' },
];

const PlaidLinkModal: React.FC<PlaidLinkModalProps> = ({ onClose, onSuccess }) => {
  const [selectedBank, setSelectedBank] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleConnect = () => {
    if (!selectedBank) return;
    setIsLoading(true);
    // Simulate API call to Plaid
    setTimeout(() => {
      setIsLoading(false);
      onSuccess();
    }, 1500);
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6 m-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-3 mb-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Link your bank account</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">&times;</button>
        </div>
        
        <p className="text-gray-600 dark:text-gray-400 mb-4 text-sm">
          Select your bank from the list below to securely connect your account.
        </p>

        <div className="space-y-2">
            {banks.map(bank => (
                <button 
                    key={bank.name}
                    onClick={() => setSelectedBank(bank.name)}
                    className={`w-full text-left p-3 border rounded-md flex items-center transition-all ${selectedBank === bank.name ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/50 ring-2 ring-indigo-500' : 'border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'}`}
                >
                    <img src={bank.logo} alt={`${bank.name} logo`} className="h-6 w-6 mr-3 rounded-full"/>
                    <span className="font-medium text-gray-800 dark:text-gray-200">{bank.name}</span>
                </button>
            ))}
        </div>
        
        <div className="mt-6">
            <Button 
                onClick={handleConnect} 
                disabled={!selectedBank || isLoading} 
                isLoading={isLoading}
                className="w-full"
            >
                {isLoading ? `Connecting to ${selectedBank}...` : 'Connect'}
            </Button>
        </div>
      </div>
    </div>
  );
};

export default PlaidLinkModal;
