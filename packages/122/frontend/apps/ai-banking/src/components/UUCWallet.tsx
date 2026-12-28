import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';

// Mock UUC contract interface and ABI (replace with actual contract details)
interface UUCToken {
  balanceOf(owner: string): Promise<ethers.BigNumber>;
  transfer(to: string, amount: ethers.BigNumberish): Promise<ethers.ContractTransaction>;
  // Add other relevant contract methods here
}

// Mock ABI for UUC Token
const mockUUCTokenABI = [
  {
    constant: true,
    inputs: [{ name: "owner", type: "address" }],
    name: "balanceOf",
    outputs: [{ name: "balance", type: "uint256" }],
    type: "function",
  },
  {
    constant: false,
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    name: "transfer",
    outputs: [{ name: "success", type: "bool" }],
    type: "function",
  },
];

// Mock contract address (replace with actual contract address)
const mockUUCTokenAddress = "0x..."; // Replace with your UUC token contract address

const UUCWallet: React.FC = () => {
  const [account, setAccount] = useState<string | null>(null);
  const [uucBalance, setUucBalance] = useState<ethers.BigNumber | null>(null);
  const [transferToAddress, setTransferToAddress] = useState<string>('');
  const [transferAmount, setTransferAmount] = useState<string>('');
  const [transactionStatus, setTransactionStatus] = useState<string | null>(null);
  const [provider, setProvider] = useState<ethers.providers.Web3Provider | null>(null);
  const [uucTokenContract, setUucTokenContract] = useState<UUCToken | null>(null);

  useEffect(() => {
    const initWallet = async () => {
      if (window.ethereum) {
        try {
          const provider = new ethers.providers.Web3Provider(window.ethereum);
          setProvider(provider);

          const accounts = await provider.listAccounts();
          if (accounts.length > 0) {
            setAccount(accounts[0]);
            await loadUUCTokenContract(provider, accounts[0]);
          }

          window.ethereum.on('accountsChanged', (newAccounts: string[]) => {
            if (newAccounts.length > 0) {
              setAccount(newAccounts[0]);
              loadUUCTokenContract(provider, newAccounts[0]);
            } else {
              setAccount(null);
              setUucBalance(null);
            }
          });
        } catch (error) {
          console.error("Error initializing wallet:", error);
          setTransactionStatus("Error initializing wallet. Please ensure MetaMask is installed and unlocked.");
        }
      } else {
        setTransactionStatus("MetaMask is not installed. Please install it to use this wallet.");
      }
    };

    initWallet();
  }, []);

  const loadUUCTokenContract = async (provider: ethers.providers.Web3Provider, account: string) => {
    try {
      const signer = provider.getSigner(account);
      const contract = new ethers.Contract(mockUUCTokenAddress, mockUUCTokenABI, signer) as unknown as UUCToken;
      setUucTokenContract(contract);
      const balance = await contract.balanceOf(account);
      setUucBalance(balance);
    } catch (error) {
      console.error("Error loading UUC token contract:", error);
      setTransactionStatus("Error loading UUC token contract. Please check the contract address and ABI.");
    }
  };

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        setProvider(provider);
        const accounts = await provider.send("eth_requestAccounts", []);
        if (accounts.length > 0) {
          setAccount(accounts[0]);
          await loadUUCTokenContract(provider, accounts[0]);
        }
      } catch (error) {
        console.error("User rejected connection:", error);
        setTransactionStatus("Wallet connection rejected.");
      }
    } else {
      setTransactionStatus("MetaMask is not installed. Please install it to use this wallet.");
    }
  };

  const handleRefreshBalance = async () => {
    if (provider && account && uucTokenContract) {
      try {
        const balance = await uucTokenContract.balanceOf(account);
        setUucBalance(balance);
        setTransactionStatus("Balance refreshed successfully.");
      } catch (error) {
        console.error("Error refreshing balance:", error);
        setTransactionStatus("Error refreshing balance.");
      }
    }
  };

  const handleTransfer = async () => {
    if (!provider || !account || !uucTokenContract) {
      setTransactionStatus("Please connect your wallet first.");
      return;
    }

    if (!ethers.utils.isAddress(transferToAddress)) {
      setTransactionStatus("Invalid recipient address.");
      return;
    }

    try {
      const amountInUUC = ethers.utils.parseUnits(transferAmount, 18); // Assuming UUC has 18 decimals

      setTransactionStatus("Processing transfer...");
      const tx = await uucTokenContract.transfer(transferToAddress, amountInUUC);
      await tx.wait(); // Wait for the transaction to be mined

      setTransactionStatus(`Transfer successful! Transaction hash: ${tx.hash}`);
      // Refresh balance after successful transfer
      const newBalance = await uucTokenContract.balanceOf(account);
      setUucBalance(newBalance);
      setTransferToAddress('');
      setTransferAmount('');
    } catch (error: any) {
      console.error("Transfer failed:", error);
      setTransactionStatus(`Transfer failed: ${error.message || 'An unknown error occurred.'}`);
    }
  };

  return (
    <div className="p-6 bg-white shadow-lg rounded-lg max-w-md mx-auto mt-10">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">Your UUC Wallet</h2>

      {!account ? (
        <button
          onClick={connectWallet}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition duration-300 ease-in-out mb-4"
        >
          Connect Wallet
        </button>
      ) : (
        <div>
          <p className="text-gray-700 mb-2">
            Connected Account: <span className="font-semibold text-blue-600">{account}</span>
          </p>
          {uucBalance !== null ? (
            <p className="text-gray-700 mb-4">
              UUC Balance: <span className="font-semibold text-green-600">{ethers.utils.formatUnits(uucBalance, 18)} UUC</span>
            </p>
          ) : (
            <p className="text-gray-500 mb-4">Loading balance...</p>
          )}
          <button
            onClick={handleRefreshBalance}
            className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-4 rounded-lg transition duration-300 ease-in-out mb-4"
          >
            Refresh Balance
          </button>

          <div className="mt-6 border-t pt-6">
            <h3 className="text-lg font-semibold mb-3 text-gray-800">Transfer UUC</h3>
            <div className="mb-3">
              <label htmlFor="recipientAddress" className="block text-sm font-medium text-gray-700">Recipient Address</label>
              <input
                type="text"
                id="recipientAddress"
                value={transferToAddress}
                onChange={(e) => setTransferToAddress(e.target.value)}
                placeholder="0x..."
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              />
            </div>
            <div className="mb-4">
              <label htmlFor="transferAmount" className="block text-sm font-medium text-gray-700">Amount (UUC)</label>
              <input
                type="text" // Use text for easier parsing with ethers.utils.parseUnits
                id="transferAmount"
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                placeholder="e.g., 100"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              />
            </div>
            <button
              onClick={handleTransfer}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg transition duration-300 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={!transferToAddress || !transferAmount || !uucTokenContract}
            >
              Send UUC
            </button>
          </div>
        </div>
      )}

      {transactionStatus && (
        <p className={`mt-4 text-center text-sm ${transactionStatus.includes('successful') ? 'text-green-600' : 'text-red-600'}`}>
          {transactionStatus}
        </p>
      )}
    </div>
  );
};

export default UUCWallet;