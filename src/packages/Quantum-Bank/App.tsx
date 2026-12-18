import React, { useMemo } from 'react';
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import FinancialAnalysis from './components/FinancialAnalysis';
import Chatbot from './components/Chatbot';
import QuantumPortfolio from './components/QuantumPortfolio';
import Scanner from './components/Scanner';
import Budgeting from './components/Budgeting';
import { ServiceId } from './types';
import APIServices from './components/APIServices';
import { useAuth } from './contexts/AuthContext';
import QBMetaWorld from './components/QBMetaWorld';

const App: React.FC = () => {
  const { user, loading, activeService, setActiveService } = useAuth();

  const handleSelectService = (service: ServiceId) => {
    setActiveService(service);
  };

  const currentServiceComponent = useMemo(() => {
    if (!user) return null;
    switch (activeService) {
      case ServiceId.DASHBOARD:
        return <Dashboard />;
      case ServiceId.FINANCIAL_ANALYSIS:
        return <FinancialAnalysis />;
      case ServiceId.BUDGETING:
        return <Budgeting />;
      case ServiceId.AI_CHATBOT:
        return <Chatbot />;
      case ServiceId.QUANTUM_PORTFOLIO:
        return <QuantumPortfolio />;
      case ServiceId.QB_META_WORLD:
        return <QBMetaWorld />;
      case ServiceId.SCANNER:
        return <Scanner />;
      case ServiceId.CITIBANK:
      case ServiceId.PLAID:
      case ServiceId.STRIPE:
      case ServiceId.MODERN_TREASURY:
      case ServiceId.GITHUB:
      case ServiceId.HUGGINGFACE:
      case ServiceId.BLOCKCHAIN:
      case ServiceId.VISA:
      case ServiceId.MASTERCARD:
      case ServiceId.PIPEDREAM:
        return <APIServices service={activeService} />;
      default:
        return <Dashboard />;
    }
  }, [activeService, user]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-indigo-500"></div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200">
      <Sidebar activeService={activeService} onSelectService={handleSelectService} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-6 md:p-8">
          {currentServiceComponent}
        </main>
      </div>
    </div>
  );
};

export default App;