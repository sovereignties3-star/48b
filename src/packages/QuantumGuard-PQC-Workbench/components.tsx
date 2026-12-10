
import React, { useState } from 'react';
import { useGlobalAppContext } from './AppContext';
import { getSecurityAdvisorInsight } from './geminiService';

export const LoadingSpinner: React.FC = () => (
  <div className="flex items-center justify-center space-x-2">
    <div className="w-4 h-4 rounded-full animate-bounce bg-cyan-400" style={{ animationDelay: '0s' }}></div>
    <div className="w-4 h-4 rounded-full animate-bounce bg-cyan-500" style={{ animationDelay: '0.1s' }}></div>
    <div className="w-4 h-4 rounded-full animate-bounce bg-cyan-600" style={{ animationDelay: '0.2s' }}></div>
  </div>
);

export const NotificationDisplay: React.FC = () => {
  const { notifications, removeNotification } = useGlobalAppContext();
  return (
    <div className="fixed top-6 right-6 z-[60] space-y-3 pointer-events-none">
      {notifications.map(notif => (
        <div key={notif.id} className={`pointer-events-auto p-4 rounded-xl shadow-2xl text-white flex items-center justify-between min-w-[300px] border border-white/10 backdrop-blur-md ${
          notif.type === 'info' ? 'bg-blue-600/90' :
          notif.type === 'success' ? 'bg-emerald-600/90' :
          notif.type === 'warning' ? 'bg-amber-600/90' : 'bg-rose-600/90'
        }`}>
          <span className="font-medium">{notif.message}</span>
          <button onClick={() => removeNotification(notif.id)} className="ml-4 hover:bg-white/20 p-1 rounded-full transition-colors">
             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>
      ))}
    </div>
  );
};

export const Modal: React.FC<{ isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[50] p-4">
      <div className="bg-gray-800 border border-gray-700 p-8 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-bold text-white">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-gray-700 rounded-full">
             <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>
        <div className="text-gray-300">{children}</div>
      </div>
    </div>
  );
};

export const SecurityAdvisor: React.FC = () => {
  const { auditLogs, settings } = useGlobalAppContext();
  const [insight, setInsight] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchInsight = async () => {
    setLoading(true);
    const result = await getSecurityAdvisorInsight(auditLogs, settings);
    setInsight(result);
    setLoading(false);
  };

  return (
    <div className="bg-gradient-to-br from-indigo-900/40 to-cyan-900/40 border border-cyan-500/30 p-6 rounded-2xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="bg-cyan-500 p-2 rounded-lg">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.674a1 1 0 00.922-.627l2.192-5.638a1 1 0 00-.096-.836l-3.577-5.41a1 1 0 00-.833-.489H11.05a1 1 0 00-.833.489L6.64 10.389a1 1 0 00-.096.836l2.192 5.638a1 1 0 00.927.637z"></path></svg>
          </div>
          <div>
            <h3 className="text-lg font-bold text-cyan-100">AI Security Advisor</h3>
            <p className="text-sm text-cyan-300/70">Powered by Gemini-3-Flash</p>
          </div>
        </div>
        <button 
          onClick={fetchInsight}
          disabled={loading}
          className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-all disabled:opacity-50"
        >
          {loading ? 'Consulting...' : 'Get New Assessment'}
        </button>
      </div>

      <div className="bg-black/20 p-5 rounded-xl border border-cyan-500/10 min-h-[100px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-6 space-y-4">
            <LoadingSpinner />
            <p className="text-cyan-400 text-sm font-medium animate-pulse">Analyzing audit logs and settings...</p>
          </div>
        ) : insight ? (
          <div className="prose prose-invert prose-sm max-w-none text-gray-200">
            {insight.split('\n').map((line, i) => (
              <p key={i} className="mb-2">{line}</p>
            ))}
          </div>
        ) : (
          <p className="text-gray-400 text-sm italic text-center py-4">Click "Get New Assessment" for AI-powered insights into your quantum security posture.</p>
        )}
      </div>
    </div>
  );
};
