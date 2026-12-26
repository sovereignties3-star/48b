import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AuthProvider } from './context/AuthContext';
import { ComponentMeshProvider } from './context/ComponentMeshContext';
import { AiAutopilotProvider } from './context/AiAutopilotContext';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <ComponentMeshProvider>
        <AiAutopilotProvider>
          <App />
        </AiAutopilotProvider>
      </ComponentMeshProvider>
    </AuthProvider>
  </StrictMode>
);
