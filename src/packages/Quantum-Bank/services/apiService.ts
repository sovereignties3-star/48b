import { getUserData, setUserData } from './db';
import * as dataGenerator from './dataService';
import { ServiceId, CartItem, ApiLog, UserData, QCTransaction, PaymentOrder, VirtualCard, Transaction } from '../types';
import { v4 as uuidv4 } from 'uuid';

// --- Internal Logging ---
const logApiCall = (username: string, service: ServiceId, details: string, status: 'success' | 'failure' = 'success') => {
    const userData = getUserData(username);
    const newLog: ApiLog = {
        id: uuidv4(),
        service,
        timestamp: new Date().toISOString(),
        details,
        status
    };
    userData.apiLogs.unshift(newLog); // Add to the beginning of the array
    if (userData.apiLogs.length > 50) {
        userData.apiLogs.pop();
    }
    setUserData(username, userData);
};

// --- Plaid ---
export const linkPlaidAccount = async (username: string): Promise<string> => {
    return new Promise(resolve => {
        setTimeout(() => {
            const userData = getUserData(username);
            const { newAccounts, newTransactions } = dataGenerator.generateRealisticAccountData();
            
            userData.accounts.push(...newAccounts);
            userData.transactions.push(...newTransactions);
            
            setUserData(username, userData);
            logApiCall(username, ServiceId.PLAID, `Linked ${newAccounts.length} new accounts.`);
            resolve(`Successfully linked ${newAccounts.length} accounts and imported ${newTransactions.length} transactions.`);
        }, 1000);
    });
};

// --- Citibank ---
export const initiateCitibankPayment = async (username: string, amount: number): Promise<string> => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const userData = getUserData(username);
            const checkingAccount = userData.accounts.find(acc => acc.type === 'checking');
            if (!checkingAccount) {
                const errorMsg = 'No checking account found to make the payment from.';
                logApiCall(username, ServiceId.CITIBANK, errorMsg, 'failure');
                return reject(new Error(errorMsg));
            }

            const newTransaction = dataGenerator.createTransaction(checkingAccount.id, `Internal Transfer`, -amount, 'Transfers');
            userData.transactions.unshift(newTransaction);
            checkingAccount.balance -= amount;
            
            setUserData(username, userData);
            logApiCall(username, ServiceId.CITIBANK, `Initiated payment of $${amount.toFixed(2)}.`);
            resolve(`Payment of $${amount.toFixed(2)} initiated successfully.`);
        }, 1000);
    });
};

// --- Stripe ---
export const createStripeCharge = async (username: string, amountInCents: number): Promise<string> => {
    return new Promise(resolve => {
        setTimeout(() => {
            logApiCall(username, ServiceId.STRIPE, `Charged customer $${(amountInCents / 100).toFixed(2)}.`);
            resolve(`Successfully charged customer $${(amountInCents / 100).toFixed(2)}.`);
        }, 1000);
    });
};

// --- Scanner Purchase (Ledger) ---
export const processInStorePurchase = async (username: string, cart: CartItem[]): Promise<string> => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const userData = getUserData(username);
            const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

            if (userData.ledgerBalance < total) {
                const errorMsg = 'Insufficient funds in Quantum Bank Balance.';
                logApiCall(username, ServiceId.SCANNER, errorMsg, 'failure');
                return reject(new Error(errorMsg));
            }
            
            userData.ledgerBalance -= total;
            
            const description = cart.map(item => `${item.name} (x${item.quantity})`).join(', ');
            logApiCall(username, ServiceId.MODERN_TREASURY, `Ledger-to-ledger payment for ${description}: -$${total.toFixed(2)}.`);
            
            setUserData(username, userData);
            resolve(`Purchase successful.`);
        }, 500); // Faster, as it's a ledger transaction
    });
};


// --- Quantum Bank Ledger Services ---

export const fundLedgerAccount = async (username: string, amount: number): Promise<string> => {
    return new Promise((resolve, reject) => {
        const userData = getUserData(username);
        const checkingAccount = userData.accounts.find(acc => acc.type === 'checking');
        if (!checkingAccount) {
             return reject(new Error('No checking account linked. Please link an account via Plaid first.'));
        }
        if (amount <= 0) {
            return reject(new Error('Amount must be positive.'));
        }

        const paymentOrder: PaymentOrder = {
            id: uuidv4(),
            type: 'debit',
            amount,
            status: 'pending',
            createdAt: new Date().toISOString(),
            description: `ACH Debit from ${checkingAccount.institution}`
        };
        userData.paymentOrders.unshift(paymentOrder);
        logApiCall(username, ServiceId.MODERN_TREASURY, `Payment Order initiated: ${paymentOrder.description} for $${amount.toFixed(2)}.`);
        
        // Simulate money leaving external account immediately
        const debitTransaction = dataGenerator.createTransaction(checkingAccount.id, `Transfer to Quantum Bank`, -amount, 'Transfers');
        userData.transactions.unshift(debitTransaction);
        checkingAccount.balance -= amount;
        setUserData(username, userData);

        setTimeout(() => {
            const freshUserData = getUserData(username);
            freshUserData.ledgerBalance += amount;
            
            const po = freshUserData.paymentOrders.find(p => p.id === paymentOrder.id);
            if (po) {
                po.status = 'completed';
                po.completedAt = new Date().toISOString();
            }

            logApiCall(username, ServiceId.MODERN_TREASURY, `Ledger Transaction: Credited $${amount.toFixed(2)} to Quantum Bank Balance.`);
            setUserData(username, freshUserData);
        }, 3000); // Simulate ACH delay

        resolve(`Transfer of $${amount.toFixed(2)} initiated. Funds will be available shortly.`);
    });
};

export const withdrawFromLedger = async (username: string, amount: number): Promise<string> => {
    return new Promise((resolve, reject) => {
        const userData = getUserData(username);
        const checkingAccount = userData.accounts.find(acc => acc.type === 'checking');
        if (!checkingAccount) {
             return reject(new Error('No checking account linked to withdraw to.'));
        }
        if (amount <= 0) {
            return reject(new Error('Amount must be positive.'));
        }
        if (userData.ledgerBalance - userData.pendingWithdrawals < amount) {
            return reject(new Error('Insufficient available funds in Quantum Bank Balance.'));
        }
        
        const paymentOrder: PaymentOrder = {
            id: uuidv4(),
            type: 'credit',
            amount,
            status: 'pending',
            createdAt: new Date().toISOString(),
            description: `ACH Credit to ${checkingAccount.institution}`
        };
        userData.paymentOrders.unshift(paymentOrder);

        // Place a hold on the funds
        userData.pendingWithdrawals += amount;
        setUserData(username, userData);
        logApiCall(username, ServiceId.MODERN_TREASURY, `Ledger Hold: Placed a hold of $${amount.toFixed(2)} for withdrawal.`);
        logApiCall(username, ServiceId.MODERN_TREASURY, `Payment Order initiated: ${paymentOrder.description} for $${amount.toFixed(2)}.`);

        setTimeout(() => {
            const freshUserData = getUserData(username);
            const accountToCredit = freshUserData.accounts.find(a => a.id === checkingAccount.id);
            if (!accountToCredit) return; // Should not happen

            // Finalize the transaction
            freshUserData.pendingWithdrawals -= amount;
            freshUserData.ledgerBalance -= amount;
            
            const creditTransaction = dataGenerator.createTransaction(accountToCredit.id, `Withdrawal from Quantum Bank`, amount, 'Transfers');
            freshUserData.transactions.unshift(creditTransaction);
            accountToCredit.balance += amount;

            const po = freshUserData.paymentOrders.find(p => p.id === paymentOrder.id);
            if (po) {
                po.status = 'completed';
                po.completedAt = new Date().toISOString();
            }
            
            logApiCall(username, ServiceId.MODERN_TREASURY, `Withdrawal of $${amount.toFixed(2)} has been posted to your linked account.`);
            setUserData(username, freshUserData);
        }, 3500); // Simulate ACH delay

        resolve(`Withdrawal of $${amount.toFixed(2)} initiated. Funds will arrive in your bank in 1-2 business days.`);
    });
};

// --- Modern Treasury Specific Services ---
export const getModernTreasuryData = async (username: string): Promise<{ paymentOrders: PaymentOrder[] }> => {
    const { paymentOrders } = getUserData(username);
    return { paymentOrders: [...paymentOrders].sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) };
}

export const reconcileTransactions = async (username: string): Promise<string> => {
    return new Promise(resolve => {
        setTimeout(() => {
            logApiCall(username, ServiceId.MODERN_TREASURY, 'Reconciliation engine run successfully against ledger.');
            resolve('All ledger transactions have been reconciled with payment orders.');
        }, 1000);
    });
}

// --- Card Services ---
export const getCardDetails = async (username: string, network: 'Visa' | 'MasterCard'): Promise<VirtualCard> => {
    const { virtualCards } = getUserData(username);
    const card = virtualCards.find(c => c.network === network);
    if (!card) throw new Error(`${network} card not found.`);
    return card;
}

export const setCardStatus = async (username: string, cardId: string, isFrozen: boolean): Promise<string> => {
    return new Promise((resolve, reject) => {
        const userData = getUserData(username);
        const card = userData.virtualCards.find(c => c.id === cardId);
        if (!card) {
            reject(new Error('Card not found.'));
            return;
        }
        card.isFrozen = isFrozen;
        setUserData(username, userData);
        const status = isFrozen ? 'frozen' : 'unfrozen';
        logApiCall(username, card.network === 'Visa' ? ServiceId.VISA : ServiceId.MASTERCARD, `Card successfully ${status}.`);
        resolve(`Card has been ${status}.`);
    });
}

// --- Blockchain Services ---
export const getEligibleTransactionsForNFT = async(username: string): Promise<Transaction[]> => {
    const { transactions } = getUserData(username);
    // Find large, non-transfer transactions
    return transactions
        .filter(tx => Math.abs(tx.amount) > 500 && tx.category !== 'Transfers')
        .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5);
}

export const mintTransactionNFT = async (username: string, transactionId: string): Promise<string> => {
    return new Promise(resolve => {
        setTimeout(() => {
            logApiCall(username, ServiceId.BLOCKCHAIN, `Minted NFT for transaction ${transactionId.substring(0,8)}...`);
            resolve(`Successfully minted NFT for the transaction! View it on OpenSea (simulation).`);
        }, 1500);
    });
}

export const bridgeToDeFi = async (username: string, amount: number): Promise<string> => {
    return new Promise((resolve, reject) => {
        const userData = getUserData(username);
        if (userData.ledgerBalance < amount) {
            return reject(new Error('Insufficient ledger balance to bridge.'));
        }
        userData.ledgerBalance -= amount;
        setUserData(username, userData);
        logApiCall(username, ServiceId.BLOCKCHAIN, `Bridged $${amount.toFixed(2)} from ledger to DeFi wallet.`);
        resolve(`$${amount.toFixed(2)} successfully bridged to your decentralized wallet.`);
    });
}


// --- Developer & AI Workflow Services ---

export const getHuggingFaceModelStatus = async (username: string): Promise<{ modelName: string; accuracy: string; lastUpdated: string; }> => {
    return {
        modelName: `${username}-anomaly-detector`,
        accuracy: '98.7%',
        lastUpdated: new Date().toLocaleDateString(),
    }
}

export const deployToHuggingFace = async (username: string): Promise<string> => {
     return new Promise(resolve => {
        setTimeout(() => {
            logApiCall(username, ServiceId.HUGGINGFACE, `Created new model repository and uploaded 'anomaly_detector.pkl'.`);
            resolve(`Anomaly detection model successfully deployed to your Hugging Face Hub!`);
        }, 1500);
    });
}

export const commitToGitHub = async (username: string, content: string): Promise<string> => {
    return new Promise(resolve => {
       setTimeout(() => {
           const commitSha = uuidv4().substring(0, 7);
           logApiCall(username, ServiceId.GITHUB, `Committed to main (sha: ${commitSha}). Content length: ${content.length}.`);
           resolve(`Changes committed successfully! (sha: ${commitSha})`);
       }, 1200);
   });
}

export const savePipedreamWebhook = async (username:string, url: string): Promise<string> => {
     return new Promise(resolve => {
       setTimeout(() => {
           logApiCall(username, ServiceId.PIPEDREAM, `Saved Payout Notification webhook URL: ${url}`);
           resolve(`Webhook URL saved. You will now receive notifications for payouts.`);
       }, 800);
   });
}

// --- Generic Handler for other services ---
export const triggerGenericApiAction = async (username: string, service: ServiceId): Promise<string> => {
     return new Promise(resolve => {
        setTimeout(() => {
            const details = `Triggered a sample workflow for ${service}.`;
            logApiCall(username, service, details);
            resolve(`Action for ${service} completed and logged successfully.`);
        }, 1000);
    });
}

// --- QB Meta-World Services ---

const addQCTransaction = (userData: UserData, description: string, amount: number) => {
    const newTx: QCTransaction = {
        id: uuidv4(),
        date: new Date().toISOString(),
        description,
        amount,
    };
    userData.qcTransactions.push(newTx);
};

export const grantWelcomeQC = async (username: string): Promise<string> => {
    return new Promise(resolve => {
        setTimeout(() => {
            const userData = getUserData(username);
            if (userData.hasReceivedWelcomeQC) {
                resolve('Welcome bonus already granted.');
                return;
            }
            userData.qcBalance += 100;
            userData.hasReceivedWelcomeQC = true;
            addQCTransaction(userData, "Welcome Bonus", 100);
            setUserData(username, userData);
            resolve('Welcome to the Meta-World! 100 QC has been added to your account.');
        }, 500);
    });
};

export const purchaseVirtualItem = async (username: string, itemName: string, qcAmount: number): Promise<string> => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const userData = getUserData(username);
            if (userData.qcBalance < qcAmount) {
                return reject(new Error('Insufficient QC balance.'));
            }
            userData.qcBalance -= qcAmount;
            addQCTransaction(userData, `Purchased ${itemName}`, -qcAmount);
            setUserData(username, userData);
            resolve(`Successfully purchased ${itemName} for ${qcAmount} QC.`);
        }, 750);
    });
};

export const buyQCWithStripe = async (username: string, usdAmount: number): Promise<string> => {
    return new Promise(resolve => {
        setTimeout(() => {
            const qcAmount = usdAmount * 100; // 1 USD = 100 QC
            const userData = getUserData(username);
            
            // 1. Log Stripe API call
            logApiCall(username, ServiceId.STRIPE, `Created charge for $${usdAmount.toFixed(2)} to purchase ${qcAmount} QC.`);
            
            // 2. Credit QC balance (simulate MT ledger transaction)
            userData.qcBalance += qcAmount;
            addQCTransaction(userData, `Purchased ${qcAmount} QC`, qcAmount);
            logApiCall(username, ServiceId.MODERN_TREASURY, `Ledger Transaction: Credited ${qcAmount} QC to account.`);

            setUserData(username, userData);
            resolve(`Successfully purchased ${qcAmount} QC for $${usdAmount.toFixed(2)}.`);
        }, 1500);
    });
};

export const withdrawQCToUSD = async (username: string, qcAmount: number): Promise<string> => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const userData = getUserData(username);
            const checkingAccount = userData.accounts.find(acc => acc.type === 'checking');

            if (!checkingAccount) {
                return reject(new Error('No checking account linked. Please link an account via Plaid first.'));
            }
            if (userData.qcBalance < qcAmount) {
                return reject(new Error('Insufficient QC balance.'));
            }
            if (qcAmount <= 0) {
                return reject(new Error('Withdrawal amount must be positive.'));
            }

            const usdAmount = qcAmount / 100; // 100 QC = 1 USD

            // 1. Debit QC balance (simulate MT ledger transaction)
            userData.qcBalance -= qcAmount;
            addQCTransaction(userData, `Withdrawal of ${qcAmount} QC`, -qcAmount);
            logApiCall(username, ServiceId.MODERN_TREASURY, `Ledger Transaction: Debited ${qcAmount} QC for withdrawal.`);

            // 2. Credit real bank account (simulate MT Payment Order)
            const newTransaction = dataGenerator.createTransaction(checkingAccount.id, `Quantum Bank Payout`, usdAmount, 'Income');
            userData.transactions.unshift(newTransaction);
            checkingAccount.balance += usdAmount;
            logApiCall(username, ServiceId.MODERN_TREASURY, `Payment Order: Sent $${usdAmount.toFixed(2)} to linked bank account.`);
            
            setUserData(username, userData);
            resolve(`Withdrawal of ${qcAmount} QC for $${usdAmount.toFixed(2)} initiated.`);
        }, 2000);
    });
};