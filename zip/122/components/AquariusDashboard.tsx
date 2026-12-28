import React, { useState, useEffect, useMemo } from "react";
import { PublicClientApplication, InteractionRequiredAuthError } from "@azure/msal-browser";
import { MsalProvider, useMsal, useIsAuthenticated } from "@azure/msal-react";
import { FixedSizeList as List } from "react-window";
import { Zap, Fingerprint, Activity, Lock, RefreshCw, CheckCircle, AlertTriangle } from "lucide-react";

// --- 1. MSAL CONFIG (Client-Side Only) ---
const msalConfig = {
  auth: {
    clientId: "bff526e7-323a-4ab1-8378-1afdf6936639", // Your Primary Identity App
    authority: "https://login.microsoftonline.com/jamescitibankdemobusiness.onmicrosoft.com",
    redirectUri: window.location.origin,
  },
  cache: { cacheLocation: "sessionStorage" }
};
const pca = new PublicClientApplication(msalConfig);

export default function SovereignSingularity() {
  return (
    <MsalProvider instance={pca}>
      <DashboardContent />
    </MsalProvider>
  );
}

function DashboardContent() {
  const { instance, accounts } = useMsal();
  const isAuthenticated = useIsAuthenticated();
  
  const [rawApps, setRawApps] = useState<any[]>([]);
  const [syncStatus, setSyncStatus] = useState({ current: 0, total: 0, active: false, logs: [] as string[] });
  const NEW_REDIRECT = "https://ais-dev-bwjr4qo74rzpkbwkv3czj7-22946357919.us-west1.run.app";

  // --- 2. LOAD FLEET ---
  useEffect(() => {
    if (isAuthenticated) {
      fetch('/apps/apps.json')
        .then(res => res.text())
        .then(text => {
          const lines = text.split('\n').filter(l => l.trim().startsWith('{'));
          setRawApps(lines.map(l => JSON.parse(l)));
        });
    }
  }, [isAuthenticated]);

  // --- 3. BULK REDIRECT SYNC (Using YOUR Credentials) ---
  const startGlobalSync = async () => {
    setSyncStatus(s => ({ ...s, active: true, total: rawApps.length, logs: ["Initiating Identity Handshake..."] }));

    try {
      // Request token with administrative scopes using your login
      const tokenResponse = await instance.acquireTokenSilent({
        scopes: ["Application.ReadWrite.All"],
        account: accounts[0]
      }).catch(async (error) => {
        if (error instanceof InteractionRequiredAuthError) {
          return await instance.acquireTokenPopup({ scopes: ["Application.ReadWrite.All"] });
        }
        throw error;
      });

      const token = tokenResponse.accessToken;

      for (let i = 0; i < rawApps.length; i++) {
        const app = rawApps[i];
        try {
          const currentRedirects = app.web?.redirectUris || [];
          if (!currentRedirects.includes(NEW_REDIRECT)) {
            const updated = [...currentRedirects, NEW_REDIRECT];
            
            // PATCH via Microsoft Graph using your Bearer Token
            await fetch(`https://graph.microsoft.com/v1.0/applications/${app.id}`, {
              method: 'PATCH',
              headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ web: { redirectUris: updated } })
            });
            
            setSyncStatus(s => ({ ...s, current: i + 1, logs: [`✅ ${app.displayName}`, ...s.logs.slice(0, 5)] }));
          } else {
            setSyncStatus(s => ({ ...s, current: i + 1 }));
          }
        } catch (err) {
          setSyncStatus(s => ({ ...s, logs: [`❌ FAIL: ${app.displayName}`, ...s.logs.slice(0, 5)] }));
        }
        // Throttling to prevent 429s from Microsoft
        if (i % 10 === 0) await new Promise(r => setTimeout(r, 100));
      }
    } catch (e) {
      console.error(e);
      setSyncStatus(s => ({ ...s, active: false, logs: ["🛑 AUTH REFUSED: Check Permissions", ...s.logs] }));
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="h-screen bg-black flex flex-col items-center justify-center space-y-6">
        <Fingerprint size={100} className="text-lime-500 animate-pulse" />
        <button onClick={() => instance.loginPopup()} className="px-10 py-5 bg-lime-500 text-black font-black rounded-2xl hover:scale-105 transition-all">
          INITIALIZE SOVEREIGN IDENTITY
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-10 font-sans">
      <header className="flex justify-between items-end border-b border-white/10 pb-10">
        <div>
          <div className="flex items-center gap-2 text-lime-400 font-mono text-[10px] tracking-[0.4em] mb-2">
            <Activity size={14} className="animate-pulse" /> {rawApps.length} NODES DETECTED
          </div>
          <h1 className="text-6xl font-black tracking-tighter uppercase">Sovereign <span className="text-lime-500">Sync</span></h1>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-gray-500 uppercase font-black">{accounts[0]?.username}</p>
          <button 
            disabled={syncStatus.active}
            onClick={startGlobalSync}
            className="mt-4 px-6 py-3 bg-lime-500 text-black font-bold rounded-xl flex items-center gap-2 hover:bg-lime-400 disabled:opacity-30"
          >
            {syncStatus.active ? <RefreshCw className="animate-spin" /> : <Zap />}
            PUSH REDIRECTS TO FLEET
          </button>
        </div>
      </header>

      <main className="mt-12 grid grid-cols-12 gap-8">
        {/* Progress Console */}
        <div className="col-span-12 lg:col-span-4 bg-white/5 p-8 rounded-[3rem] border border-white/10 h-[500px] flex flex-col">
          <h2 className="text-sm font-black uppercase tracking-widest mb-6 flex items-center gap-2">
            <Activity size={16} className="text-lime-400" /> Command Console
          </h2>
          <div className="flex-1 font-mono text-[11px] text-gray-400 overflow-y-auto space-y-1 scrollbar-hide">
            {syncStatus.logs.map((log, i) => (
              <div key={i} className={log.startsWith('✅') ? 'text-lime-500' : log.startsWith('❌') ? 'text-red-500' : ''}>
                {log}
              </div>
            ))}
          </div>
          <div className="mt-6 pt-6 border-t border-white/10">
            <div className="flex justify-between text-[10px] font-black uppercase mb-2">
              <span>Sync Progress</span>
              <span className="text-lime-400">{Math.round((syncStatus.current / rawApps.length) * 100) || 0}%</span>
            </div>
            <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
              <div 
                className="h-full bg-lime-500 transition-all duration-300" 
                style={{ width: `${(syncStatus.current / rawApps.length) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Fleet Registry (2,200 Apps) */}
        <div className="col-span-12 lg:col-span-8 bg-white/5 p-8 rounded-[3rem] border border-white/10 h-[500px]">
          <h2 className="text-sm font-black uppercase tracking-widest mb-6">Live Fleet Registry</h2>
          <List height={400} itemCount={rawApps.length} itemSize={70} width={"100%"}>
            {({ index, style }) => {
              const app = rawApps[index];
              const isDone = app.web?.redirectUris?.includes(NEW_REDIRECT);
              return (
                <div style={style} className="pr-4 pb-2">
                  <div className={`h-full p-4 rounded-2xl flex items-center justify-between border ${isDone ? 'border-lime-500/30 bg-lime-500/5' : 'border-white/5 bg-black/20'}`}>
                    <div className="truncate">
                      <p className="text-[10px] font-mono text-gray-500 uppercase">{app.appId}</p>
                      <h3 className="text-sm font-bold truncate">{app.displayName}</h3>
                    </div>
                    {isDone ? <CheckCircle className="text-lime-400" size={16} /> : <AlertTriangle className="text-gray-700" size={16} />}
                  </div>
                </div>
              );
            }}
          </List>
        </div>
      </main>
    </div>
  );
}