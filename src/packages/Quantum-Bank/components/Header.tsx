
import React from 'react';
import Button from './common/Button';
import { useAuth } from '../contexts/AuthContext';

const Header: React.FC = () => {
  const { user, logout } = useAuth();
  
  if (!user) return null;

  return (
    <header className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
      <div>
        <h1 className="text-xl md:text-2xl font-semibold text-gray-800 dark:text-gray-200">
          Quantum Bank
        </h1>
      </div>
      <div className="flex items-center space-x-4">
        <span className="hidden md:block text-gray-600 dark:text-gray-300">
          Welcome, <span className="font-medium">{user.username}</span>
        </span>
        <Button onClick={logout} variant="secondary">
          Logout
        </Button>
      </div>
    </header>
  );
};

export default Header;