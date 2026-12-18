
import React, { createContext, useState, ReactNode } from 'react';
import { Account, ThreatAlert, AuditLogEntry } from '../types';

interface DataContextType {
  accounts: Account[];
  setAccounts: React.Dispatch<React.SetStateAction<Account[]>>;
  alerts: ThreatAlert[];
  setAlerts: React.Dispatch<React.SetStateAction<ThreatAlert[]>>;
  logs: AuditLogEntry[];
  setLogs: React.Dispatch<React.SetStateAction<AuditLogEntry[]>>;
}

export const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [accounts, setAccounts] = useState<Account[]>([
    {
      id: 'acc_1',
      name: 'Platinum Checking',
      mask: '4452',
      type: 'depository',
      subtype: 'checking',
      balances: { available: 12450.25, current: 12450.25, iso_currency_code: 'USD' }
    },
    {
      id: 'acc_2',
      name: 'Venture Savings',
      mask: '9821',
      type: 'depository',
      subtype: 'savings',
      balances: { available: 45200.00, current: 45200.00, iso_currency_code: 'USD' }
    }
  ]);
  
  const [alerts, setAlerts] = useState<ThreatAlert[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);

  return (
    <DataContext.Provider value={{ accounts, setAccounts, alerts, setAlerts, logs, setLogs }}>
      {children}
    </DataContext.Provider>
  );
};
