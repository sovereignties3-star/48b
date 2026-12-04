
import React from 'react';
import { SERVICES } from '../constants';
import { ServiceId } from '../types';
import { useAuth } from '../contexts/AuthContext';

interface SidebarProps {
  activeService: ServiceId;
  onSelectService: (service: ServiceId) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeService, onSelectService }) => {
  return (
    <nav className="w-16 md:w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-center h-16 border-b border-gray-200 dark:border-gray-700">
            <svg className="h-8 w-8 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H4a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
            <h1 className="hidden md:block ml-2 text-xl font-bold text-gray-800 dark:text-gray-200">Quantum Bank</h1>
        </div>
        <ul className="mt-4">
          {SERVICES.map((service) => (
            <li key={service.id} className="px-2">
              <button
                onClick={() => onSelectService(service.id)}
                className={`flex items-center w-full px-4 py-3 my-1 rounded-md transition-colors duration-200 ${
                  activeService === service.id
                    ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                {service.icon}
                <span className="hidden md:block ml-4 font-medium">{service.id}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 text-center text-xs text-gray-500 dark:text-gray-400">
        <p className="hidden md:block">Invented by James Burvel O'Callaghan III</p>
        <p className="md:hidden">JBO III</p>
      </div>
    </nav>
  );
};

export default Sidebar;