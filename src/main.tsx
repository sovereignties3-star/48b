import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { AuthProvider } from './context/AuthContext';
import { ComponentMeshProvider } from './context/ComponentMeshContext';
import { AiAutopilotProvider } from './context/AiAutopilotContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <ComponentMeshProvider>
        <AiAutopilotProvider>
          <App />
        </AiAutopilotProvider>
      </ComponentMeshProvider>
    </AuthProvider>
  </StrictMode>,
);
