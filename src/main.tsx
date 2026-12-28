import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { ComponentMeshProvider } from './context/ComponentMeshContext';
import { AiAutopilotProvider } from './context/AiAutopilotContext';
import './index.css';

// Case A Google Maps quota & auth failure listener (registered before render)
if (typeof window !== 'undefined') {
  (window as any).gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  };
  const origError = console.error;
  console.error = (...args: unknown[]) => {
    origError.apply(console, args);
    const msg = args.map((a) => String(a)).join(' ');
    if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  };
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <ComponentMeshProvider>
        <AiAutopilotProvider>
          <App />
        </AiAutopilotProvider>
      </ComponentMeshProvider>
    </AuthProvider>
  </React.StrictMode>
);
