// This is a simple localStorage wrapper to simulate a database.
// In a real application, this would be replaced with actual API calls to a backend.

const DB_PREFIX = 'quantumBankDB_';

// Gets a value from localStorage and parses it as JSON
export const dbGet = <T>(key: string): T | null => {
    try {
        const item = localStorage.getItem(`${DB_PREFIX}${key}`);
        return item ? (JSON.parse(item) as T) : null;
    } catch (error) {
        console.error(`Error getting item ${key} from DB`, error);
        return null;
    }
};

// Sets a value in localStorage after stringifying it
export const dbSet = <T>(key: string, value: T): void => {
    try {
        const item = JSON.stringify(value);
        localStorage.setItem(`${DB_PREFIX}${key}`, item);
    } catch (error) {
        console.error(`Error setting item ${key} in DB`, error);
    }
};

// Removes a value from localStorage
export const dbRemove = (key: string): void => {
    try {
        localStorage.removeItem(`${DB_PREFIX}${key}`);
    } catch (error) {
        console.error(`Error removing item ${key} from DB`, error);
    }
};

// --- User-specific Data Helpers ---

import type { UserData } from '../types';

const USER_DATA_KEY = 'userData_';

export const getUserData = (username: string): UserData => {
    const key = `${USER_DATA_KEY}${username.toLowerCase()}`;
    return dbGet<UserData>(key) || {
        accounts: [],
        transactions: [],
        budgets: [],
        apiLogs: [],
        ledgerBalance: 0,
        pendingWithdrawals: 0,
        paymentOrders: [],
        virtualCards: [],
        qcBalance: 0,
        hasReceivedWelcomeQC: false,
        qcTransactions: [],
    };
};

export const setUserData = (username: string, data: UserData): void => {
    const key = `${USER_DATA_KEY}${username.toLowerCase()}`;
    dbSet(key, data);
};