import { dbGet, dbSet, dbRemove, setUserData } from './db';
import type { User, VirtualCard } from '../types';
import { generateRealisticAccountData } from './dataService';
import { v4 as uuidv4 } from 'uuid';

const USERS_KEY = 'users';
const SESSION_KEY = 'session_user';

// NOTE: This is NOT secure hashing. For demonstration purposes only.
const simpleHash = (password: string): string => {
    // A simple function to simulate password hashing.
    return `hashed_${password}_salted`;
};

const generateCardNumber = (prefix: string) => {
    let number = prefix;
    for (let i = 0; i < 12; i++) {
        number += Math.floor(Math.random() * 10);
    }
    // Simple Luhn algorithm check digit
    let sum = 0;
    for (let i = 0; i < number.length; i++) {
        let digit = parseInt(number.charAt(i));
        if ((number.length - i) % 2 === 0) {
            digit *= 2;
            if (digit > 9) {
                digit -= 9;
            }
        }
        sum += digit;
    }
    const checkDigit = (10 - (sum % 10)) % 10;
    return number + checkDigit;
}

// --- Service Functions ---

export const register = async (username: string, password: string): Promise<User> => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const users = dbGet<{ [key: string]: string }>(USERS_KEY) || {};
            if (users[username.toLowerCase()]) {
                return reject(new Error('Username already exists.'));
            }

            users[username.toLowerCase()] = simpleHash(password);
            dbSet(USERS_KEY, users);
            
            // Initialize user data with some starter accounts and transactions
            const { newAccounts, newTransactions } = generateRealisticAccountData();
            
            const visaCard: VirtualCard = {
                id: uuidv4(),
                network: 'Visa',
                cardNumber: generateCardNumber('4111'),
                expiryDate: `0${Math.floor(Math.random() * 9) + 1}/${new Date().getFullYear() % 100 + 5}`,
                cvv: String(Math.floor(100 + Math.random() * 900)),
                isFrozen: false
            };

            const masterCard: VirtualCard = {
                id: uuidv4(),
                network: 'MasterCard',
                cardNumber: generateCardNumber('55'),
                expiryDate: `0${Math.floor(Math.random() * 9) + 1}/${new Date().getFullYear() % 100 + 4}`,
                cvv: String(Math.floor(100 + Math.random() * 900)),
                isFrozen: true,
            };

            setUserData(username, {
                accounts: newAccounts,
                transactions: newTransactions,
                budgets: [
                    { category: 'Groceries', limit: 500 },
                    { category: 'Shopping', limit: 400 },
                    { category: 'Restaurants', limit: 300 },
                ],
                apiLogs: [],
                // Initialize Ledger
                ledgerBalance: 0,
                pendingWithdrawals: 0,
                paymentOrders: [],
                virtualCards: [visaCard, masterCard],
                // Initialize Meta-World data
                qcBalance: 0,
                hasReceivedWelcomeQC: false,
                qcTransactions: [],
            });

            const newUser: User = { username };
            resolve(newUser);
        }, 500);
    });
};

export const login = async (username: string, password: string): Promise<User> => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const users = dbGet<{ [key: string]: string }>(USERS_KEY) || {};
            const storedHash = users[username.toLowerCase()];
            
            if (!storedHash || storedHash !== simpleHash(password)) {
                return reject(new Error('Invalid username or password.'));
            }

            const user: User = { username };
            dbSet(SESSION_KEY, user);
            resolve(user);
        }, 500);
    });
};

export const logout = (): void => {
    dbRemove(SESSION_KEY);
};

export const getCurrentUser = async (): Promise<User | null> => {
    return new Promise(resolve => {
        setTimeout(() => {
            const user = dbGet<User>(SESSION_KEY);
            resolve(user);
        }, 100);
    });
};