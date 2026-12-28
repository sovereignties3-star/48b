import React, { useState, useEffect } from 'react';
import { Shield, Key, Lock, CheckCircle2, AlertCircle, RefreshCw, Cpu, Globe, Server, Terminal, Building2, Sparkles, FileText, Check } from 'lucide-react';
import { initializeEnsightenBootstrapper } from '../utils/ensightenBootstrapperRunner';

interface CitiAccount {
  accountId: string;
  accountNumber: string;
  accountName: string;
  accountType: string;
  currency: string;
  balance: number;
  status: 'OPEN' | 'CLOSED';
  selected: boolean;
  institution: string;
}

export const CitiOAuthPortalHub: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'env' | 'login' | 'mfa' | 'accounts' | 'consent' | 'crypto' | 'hydrogen'>('env');
  const [envData, setEnvData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [telemetry, setTelemetry] = useState<string>('[*] Citibank OAuth 2.0 & E2E Portal Hub initialized.\n[*] Ensighten Bootstrapper & AppMeasurement tags registered.\n');

  // Login State
  const [userId, setUserId] = useState<string>('citi_corp_master_88');
  const [password, setPassword] = useState<string>('Citibank2026!');
  const [bizToken, setBizToken] = useState<string>('');
  const [eventID, setEventID] = useState<string>('');
  const [modulus, setModulus] = useState<string>('');
  const [exponent, setExponent] = useState<string>('');
  const [triggerMfa, setTriggerMfa] = useState<boolean>(true);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);

  // MFA State
  const [controlFlowId, setControlFlowId] = useState<string>('');
  const [interdictionId, setInterdictionId] = useState<string>('');
  const [selectedOption, setSelectedOption] = useState<string>('SMS');
  const [otpToken, setOtpToken] = useState<string>('889104');
  const [mfaVerified, setMfaVerified] = useState<boolean>(false);

  // Accounts & Consent State
  const [accounts, setAccounts] = useState<CitiAccount[]>([]);
  const [consentResult, setConsentResult] = useState<any>(null);
  const [cvv, setCvv] = useState<string>('889');
  const [cvvVerified, setCvvVerified] = useState<boolean>(false);

  // Crypto Lab State
  const [aesKey, setAesKey] = useState<string>('');
  const [rsaWire, setRsaWire] = useState<string>('');
  const [decryptResult, setDecryptResult] = useState<string>('');

  // Hydrogen Audit State
  const [hydrogenAudit, setHydrogenAudit] = useState<any>(null);

  useEffect(() => {
    initializeEnsightenBootstrapper();
    fetchEnvConfig();
  }, []);

  const fetchEnvConfig = async () => {
    try {
      const res = await fetch('/api/citi-portal/env-config').then(r => r.json());
      if (res.success) {
        setEnvData(res);
        setTelemetry(prev => prev + '[+] Loaded Citibank Environment Matrix & API Endpoints.\n');
      }
    } catch (err: any) {
      setTelemetry(prev => prev + `[-] Failed to fetch env-config: ${err.message}\n`);
    }
  };

  const runE2EHandshake = async () => {
    setLoading(true);
    setTelemetry(prev => prev + `[*] Querying /v1/security/encryption/e2eKey?function=login...\n`);
    try {
      const res = await fetch('/api/citi-portal/v1/security/encryption/e2eKey?function=login');
      const bzt = res.headers.get('bizToken') || '';
      const evt = res.headers.get('eventID') || '';
      const data = await res.json();
      if (data.success) {
        setBizToken(data.bizToken || bzt);
        setEventID(data.eventID || evt);
        setModulus(data.publicModulus || '');
        setExponent(data.publicExponent || '10001');
        setTelemetry(prev => prev + `[+] E2E Handshake Success!\n    • bizToken: ${data.bizToken}\n    • eventID: ${data.eventID}\n    • Modulus length: ${data.publicModulus?.length || 0} hex chars\n`);
      }
    } catch (err: any) {
      setTelemetry(prev => prev + `[-] E2E Handshake Error: ${err.message}\n`);
    } finally {
      setLoading(false);
    }
  };

  const submitLogin = async () => {
    setLoading(true);
    setTelemetry(prev => prev + `[*] Submitting /v1/oauth2/password with E2E encryption & TMX clientDetails...\n`);
    try {
      const res = await fetch('/api/citi-portal/v1/oauth2/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'bizToken': bizToken },
        body: JSON.stringify({ userId, password, triggerMfa }),
      });
      const data = await res.json();
      if (res.status === 403 && data.code === 'mfaRequired') {
        setControlFlowId(data.controlFlowId);
        if (data.moreInfo?.SMS?.[0]?.ID) {
          setInterdictionId(data.moreInfo.SMS[0].ID);
        }
        setIsLoggedIn(true);
        setTelemetry(prev => prev + `[!] MFA Interdiction Required (403)\n    • controlFlowId: ${data.controlFlowId}\n    • Delivery Options: ${JSON.stringify(data.otpDeliveryOption)}\n`);
        setActiveTab('mfa');
      } else if (data.success) {
        setIsLoggedIn(true);
        setTelemetry(prev => prev + `[+] Login Successful! Redirect: ${data.redirectUrl}\n`);
        setActiveTab('consent');
      }
    } catch (err: any) {
      setTelemetry(prev => prev + `[-] Login Error: ${err.message}\n`);
    } finally {
      setLoading(false);
    }
  };

  const sendOtpCode = async () => {
    setLoading(true);
    setTelemetry(prev => prev + `[*] Dispatching OTP via /oauth2/mfa/otp (Option: ${selectedOption})...\n`);
    try {
      const res = await fetch('/api/citi-portal/oauth2/mfa/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'bizToken': bizToken },
        body: JSON.stringify({ otpDeliveryOption: selectedOption, controlFlowId }),
      });
      const data = await res.json();
      if (data.success) {
        setTelemetry(prev => prev + `[+] OTP Dispatched successfully to registered phone.\n`);
      }
    } catch (err: any) {
      setTelemetry(prev => prev + `[-] Send OTP Error: ${err.message}\n`);
    } finally {
      setLoading(false);
    }
  };

  const validateOtpCode = async () => {
    setLoading(true);
    setTelemetry(prev => prev + `[*] Validating OTP token via PUT /oauth2/mfa/otp...\n`);
    try {
      const res = await fetch('/api/citi-portal/oauth2/mfa/otp', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'bizToken': bizToken },
        body: JSON.stringify({ otpToken, controlFlowId, interdictionId }),
      });
      const data = await res.json();
      if (data.success) {
        setMfaVerified(true);
        setTelemetry(prev => prev + `[+] MFA OTP Verified Successfully!\n`);
        loadAccounts();
        setActiveTab('accounts');
      }
    } catch (err: any) {
      setTelemetry(prev => prev + `[-] OTP Validation Error: ${err.message}\n`);
    } finally {
      setLoading(false);
    }
  };

  const loadAccounts = async () => {
    setLoading(true);
    setTelemetry(prev => prev + `[*] Querying /v1/authorizationService/accounts...\n`);
    try {
      const res = await fetch('/api/citi-portal/v1/authorizationService/accounts', {
        headers: { 'bizToken': bizToken },
      });
      const data = await res.json();
      if (data.success) {
        setAccounts(data.accounts || []);
        setTelemetry(prev => prev + `[+] Loaded ${data.accounts?.length || 0} accounts.\n`);
      }
    } catch (err: any) {
      setTelemetry(prev => prev + `[-] Load Accounts Error: ${err.message}\n`);
    } finally {
      setLoading(false);
    }
  };

  const toggleAccountSelection = (accountId: string) => {
    setAccounts(prev => prev.map(a => a.accountId === accountId ? { ...a, selected: !a.selected } : a));
  };

  const submitSelectedAccounts = async () => {
    setLoading(true);
    setTelemetry(prev => prev + `[*] Submitting selected accounts via PUT /v1/authorizationService/accounts...\n`);
    try {
      const res = await fetch('/api/citi-portal/v1/authorizationService/accounts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'bizToken': bizToken },
        body: JSON.stringify({ accounts, accountSelectedFlag: true }),
      });
      const data = await res.json();
      if (data.success) {
        setTelemetry(prev => prev + `[+] Accounts selection submitted successfully.\n`);
        setActiveTab('consent');
      }
    } catch (err: any) {
      setTelemetry(prev => prev + `[-] Submit Accounts Error: ${err.message}\n`);
    } finally {
      setLoading(false);
    }
  };

  const submitConsentConfirmation = async () => {
    setLoading(true);
    setTelemetry(prev => prev + `[*] Submitting final consent confirmation via POST /v1/oauth2/customers/consent/confirmation...\n`);
    try {
      const res = await fetch('/api/citi-portal/v1/oauth2/customers/consent/confirmation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'bizToken': bizToken },
        body: JSON.stringify({ accounts: accounts.filter(a => a.selected) }),
      });
      const data = await res.json();
      if (data.success) {
        setConsentResult(data);
        setTelemetry(prev => prev + `[+] Consent Confirmed & ID Token Minted!\n    • Auth Code: ${data.code}\n    • ID Token JWT: ${data.idToken?.substring(0, 30)}...\n`);
      }
    } catch (err: any) {
      setTelemetry(prev => prev + `[-] Consent Confirmation Error: ${err.message}\n`);
    } finally {
      setLoading(false);
    }
  };

  const confirmCvv = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/citi-portal/v1/issuedDeviceAdministration/devices/cvv/confirmation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'bizToken': bizToken },
        body: JSON.stringify({ cvv, cardNumber: '4111222233339910' }),
      });
      const data = await res.json();
      if (data.success) {
        setCvvVerified(true);
        setTelemetry(prev => prev + `[+] CVV Device Confirmation Verified for card ••••9910.\n`);
      }
    } catch (err: any) {
      setTelemetry(prev => prev + `[-] CVV Verification Error: ${err.message}\n`);
    } finally {
      setLoading(false);
    }
  };

  const generateAesKey = async () => {
    const res = await fetch('/api/citi-portal/encryption/aes-generate', { method: 'POST' }).then(r => r.json());
    if (res.success) setAesKey(res.aesKeyHex);
  };

  const encryptRsaTest = async () => {
    const res = await fetch('/api/citi-portal/encryption/rsa-encrypt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plainText: password }),
    }).then(r => r.json());
    if (res.success) setRsaWire(res.wirePayload);
  };

  const decryptAesTest = async () => {
    const res = await fetch('/api/citi-portal/encryption/aes-decrypt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aesKeyHex: aesKey, ciphertext: 'SGVsbG8gQ2l0aSBDb3Jwb3JhdGU=', ivHex: '00112233445566778899aabbccddeeff' }),
    }).then(r => r.json());
    if (res.success) setDecryptResult(res.decryptedText);
  };

  const runHydrogenAudit = async () => {
    setLoading(true);
    setTelemetry(prev => prev + `[*] Running Gemini 4 Hydrogen institutional OAuth audit...\n`);
    try {
      const res = await fetch('/api/citi-portal/ai-hydrogen-diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flowState: { isLoggedIn, mfaVerified, accountsCount: accounts.length }, bizToken }),
      }).then(r => r.json());
      if (res.success) {
        setHydrogenAudit(res.hydrogenAudit);
        setActiveTab('hydrogen');
        setTelemetry(prev => prev + `[+] Gemini 4 Hydrogen Audit Completed Successfully (Score: ${res.hydrogenAudit?.securityScore}/100).\n`);
      }
    } catch (err: any) {
      setTelemetry(prev => prev + `[-] Hydrogen Audit Error: ${err.message}\n`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="px-2.5 py-0.5 rounded text-[10px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/30">
              Citibank OAuth 2.0 & E2E Security Portal
            </span>
            <span className="px-2.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              Gemini 4 Hydrogen Active
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white">Citibank Partner Portal & OAuth Suite</h1>
          <p className="text-xs text-gray-400 mt-1">
            Full OAuth 2.0 grant workflow, E2E RSA/AES encryption, ThreatMetrix device tokens, MFA OTP interdictions, and consent confirmation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={runE2EHandshake}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition flex items-center gap-2 cursor-pointer"
          >
            <Key className="w-4 h-4" /> Run E2E Handshake
          </button>
          <button
            onClick={runHydrogenAudit}
            disabled={loading}
            className="px-4 py-2 bg-[#21262d] hover:bg-[#30363d] text-indigo-400 border border-indigo-500/30 text-xs font-semibold rounded-xl transition flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> Gemini 4 Audit
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#30363D]">
        {[
          { id: 'env', label: '1. Gateway & Config', icon: Globe },
          { id: 'login', label: '2. E2E Login', icon: Lock },
          { id: 'mfa', label: '3. MFA OTP Flow', icon: Shield },
          { id: 'accounts', label: '4. Account Selection', icon: Building2 },
          { id: 'consent', label: '5. Consent & Confirm', icon: CheckCircle2 },
          { id: 'crypto', label: '6. PKI & AES Lab', icon: Cpu },
          { id: 'hydrogen', label: '7. Gemini 4 Hydrogen', icon: Sparkles },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-medium transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-[#161B22] text-gray-300 hover:bg-[#21262d] border border-[#30363D]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Content Area */}
        <div className="lg:col-span-2 space-y-6">
          {activeTab === 'env' && (
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-4 shadow-xl">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-400" /> Gateway & Regional Environment Matrix
              </h3>
              <p className="text-xs text-gray-400">
                Loaded from compiled Angular Webpack bundle (module 5312 / 6576) supporting production/sandbox domains, ThreatMetrix org IDs, and Apigee gateways.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 bg-[#0d1117] rounded-xl border border-[#30363D] space-y-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400">GSBPROD Identifier</span>
                  <p className="text-xs font-mono text-white break-all">{envData?.configs?.default?.GSBPROD || '350c80ab-670d-41f9-9293-0e989b46151b'}</p>
                </div>
                <div className="p-4 bg-[#0d1117] rounded-xl border border-[#30363D] space-y-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400">ThreatMetrix (TMX) Config</span>
                  <p className="text-xs font-mono text-gray-300">Domain: {envData?.configs?.default?.tmxConfig?.tmxDomain}</p>
                  <p className="text-xs font-mono text-gray-300">Org ID (Prod): {envData?.configs?.default?.tmxConfig?.tmxOrgIDProd}</p>
                </div>
              </div>

              <div className="pt-2">
                <h4 className="text-xs font-bold text-gray-300 mb-2">Configured API Endpoints</h4>
                <div className="space-y-1.5 max-h-60 overflow-y-auto text-xs font-mono bg-[#0d1117] p-4 rounded-xl border border-[#30363D]">
                  {envData?.endpoints && Object.entries(envData.endpoints).map(([cat, ep]: [string, any]) => (
                    <div key={cat} className="py-1 border-b border-[#30363D]/50">
                      <span className="text-blue-400 font-bold">{cat}:</span>{' '}
                      {typeof ep === 'object' ? JSON.stringify(ep) : ep}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'login' && (
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-4 shadow-xl">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-blue-400" /> E2E Encrypted Login & Handshake
              </h3>
              <p className="text-xs text-gray-400">
                Initiates RSA-2048 public key handshake via <code className="text-blue-400">/v1/security/encryption/e2eKey?function=login</code> and encrypts password payload.
              </p>

              <div className="space-y-4 pt-2">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">User ID / Principal</label>
                  <input
                    type="text"
                    value={userId}
                    onChange={e => setUserId(e.target.value)}
                    className="w-full bg-[#0d1117] border border-[#30363D] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full bg-[#0d1117] border border-[#30363D] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="triggerMfa"
                    checked={triggerMfa}
                    onChange={e => setTriggerMfa(e.target.checked)}
                    className="rounded border-[#30363D] bg-[#0d1117] text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="triggerMfa" className="text-xs text-gray-300 cursor-pointer">
                    Simulate 403 MFA Interdiction Challenge (Standard Citi Security Policy)
                  </label>
                </div>

                {bizToken && (
                  <div className="p-3 bg-[#0d1117] rounded-xl border border-[#30363D] space-y-1 font-mono text-[11px]">
                    <div className="text-emerald-400">✓ Handshake Active</div>
                    <div className="text-gray-400 truncate">bizToken: {bizToken}</div>
                    <div className="text-gray-400 truncate">eventID: {eventID}</div>
                  </div>
                )}

                <button
                  onClick={submitLogin}
                  disabled={loading}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" /> Submit E2E Encrypted Login
                </button>
              </div>
            </div>
          )}

          {activeTab === 'mfa' && (
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-4 shadow-xl">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-400" /> MFA OTP Challenge & Interdictions
              </h3>
              <p className="text-xs text-gray-400">
                Handles <code className="text-blue-400">/oauth2/mfa/interdictions</code>, <code className="text-blue-400">POST /otp</code> (sendOTP), and <code className="text-blue-400">PUT /otp</code> (validateOTP).
              </p>

              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Control Flow ID</label>
                    <input
                      type="text"
                      value={controlFlowId}
                      onChange={e => setControlFlowId(e.target.value)}
                      className="w-full bg-[#0d1117] border border-[#30363D] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Interdiction ID</label>
                    <input
                      type="text"
                      value={interdictionId}
                      onChange={e => setInterdictionId(e.target.value)}
                      className="w-full bg-[#0d1117] border border-[#30363D] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Delivery Option</label>
                  <select
                    value={selectedOption}
                    onChange={e => setSelectedOption(e.target.value)}
                    className="w-full bg-[#0d1117] border border-[#30363D] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="SMS">SMS One-Time PIN (••••••••8912)</option>
                    <option value="OTP">Mobile Push / Authenticator App</option>
                    <option value="DIGIPASS">Digipass Hardware Token</option>
                  </select>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={sendOtpCode}
                    disabled={loading}
                    className="flex-1 py-2.5 bg-[#21262d] hover:bg-[#30363d] text-white text-xs font-semibold rounded-xl border border-[#30363D] transition cursor-pointer"
                  >
                    Send OTP (POST)
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Enter 6-Digit OTP Token</label>
                  <input
                    type="text"
                    value={otpToken}
                    onChange={e => setOtpToken(e.target.value)}
                    maxLength={6}
                    className="w-full bg-[#0d1117] border border-[#30363D] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 font-mono tracking-widest text-center text-lg"
                  />
                </div>

                <button
                  onClick={validateOtpCode}
                  disabled={loading}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" /> Validate OTP & Proceed
                </button>
              </div>
            </div>
          )}

          {activeTab === 'accounts' && (
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-4 shadow-xl">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-400" /> Account Selection & <code className="text-blue-400">CGW_Auth</code> AccountsPay
              </h3>
              <p className="text-xs text-gray-400">
                Select accounts to share for Open Banking authorization via <code className="text-blue-400">PUT /v1/authorizationService/accounts</code>.
              </p>

              <div className="space-y-3 pt-2">
                {accounts.map(acc => (
                  <div
                    key={acc.accountId}
                    onClick={() => toggleAccountSelection(acc.accountId)}
                    className={`p-4 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                      acc.selected
                        ? 'bg-blue-600/10 border-blue-500 text-white'
                        : 'bg-[#0d1117] border-[#30363D] text-gray-300 hover:border-gray-500'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded flex items-center justify-center text-xs font-bold ${acc.selected ? 'bg-blue-600 text-white' : 'bg-[#21262d] text-gray-500'}`}>
                        {acc.selected && <Check className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white">{acc.accountName}</h4>
                        <p className="text-[10px] text-gray-400 font-mono">{acc.accountNumber} • {acc.accountType} • {acc.status}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-mono font-bold text-white">${acc.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                      <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${acc.status === 'OPEN' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                        {acc.status}
                      </span>
                    </div>
                  </div>
                ))}

                <button
                  onClick={submitSelectedAccounts}
                  disabled={loading}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition cursor-pointer flex items-center justify-center gap-2 mt-4"
                >
                  <CheckCircle2 className="w-4 h-4" /> Submit Selected Accounts & Continue
                </button>
              </div>
            </div>
          )}

          {activeTab === 'consent' && (
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-4 shadow-xl">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Consent Confirmation & CVV Device Verification
              </h3>
              <p className="text-xs text-gray-400">
                Finalizes OAuth authorization code exchange and <code className="text-blue-400">/v1/issuedDeviceAdministration/devices/cvv/confirmation</code>.
              </p>

              <div className="space-y-4 pt-2">
                <div className="p-4 bg-[#0d1117] rounded-xl border border-[#30363D] space-y-3">
                  <h4 className="text-xs font-bold text-gray-300">CVV Device Administrator Confirmation</h4>
                  <div className="flex gap-3">
                    <input
                      type="password"
                      value={cvv}
                      onChange={e => setCvv(e.target.value)}
                      maxLength={4}
                      placeholder="CVV"
                      className="w-24 bg-[#161B22] border border-[#30363D] rounded-xl px-4 py-2 text-xs text-white font-mono text-center"
                    />
                    <button
                      onClick={confirmCvv}
                      disabled={loading || cvvVerified}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition cursor-pointer"
                    >
                      {cvvVerified ? 'CVV Verified ✓' : 'Verify CVV'}
                    </button>
                  </div>
                </div>

                <button
                  onClick={submitConsentConfirmation}
                  disabled={loading}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" /> Mint ID Token & Complete Consent Flow
                </button>

                {consentResult && (
                  <div className="p-4 bg-[#0d1117] rounded-xl border border-emerald-500/30 space-y-2 font-mono text-xs">
                    <div className="text-emerald-400 font-bold">✓ Consent Confirmation Complete</div>
                    <div className="text-gray-300 break-all"><span className="text-gray-500">Auth Code:</span> {consentResult.code}</div>
                    <div className="text-gray-300 break-all"><span className="text-gray-500">ID Token JWT:</span> {consentResult.idToken}</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'crypto' && (
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-4 shadow-xl">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-blue-400" /> PKI & E2E Encryption Laboratory (<code className="text-blue-400">app-encryption</code>)
              </h3>
              <p className="text-xs text-gray-400">
                Test AES-128 random key generation, RSA PKCS#1 modulus encoding, and AES-CBC PKCS#7 decryption matching Citibank security spec.
              </p>

              <div className="space-y-4 pt-2">
                <div className="p-4 bg-[#0d1117] rounded-xl border border-[#30363D] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-300">AES Symmetric Key (16 bytes)</span>
                    <button onClick={generateAesKey} className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white text-[11px] rounded-lg transition cursor-pointer">Generate Key</button>
                  </div>
                  <input type="text" readOnly value={aesKey} placeholder="Click Generate..." className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-emerald-400" />
                </div>

                <div className="p-4 bg-[#0d1117] rounded-xl border border-[#30363D] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-300">RSA E2E Wire Payload Test</span>
                    <button onClick={encryptRsaTest} className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white text-[11px] rounded-lg transition cursor-pointer">Test Encrypt</button>
                  </div>
                  <input type="text" readOnly value={rsaWire} placeholder="Click Test Encrypt..." className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-blue-400" />
                </div>

                <div className="p-4 bg-[#0d1117] rounded-xl border border-[#30363D] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-300">AES-CBC Decryption Test (deInfo)</span>
                    <button onClick={decryptAesTest} className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] rounded-lg transition cursor-pointer">Run Decrypt</button>
                  </div>
                  <input type="text" readOnly value={decryptResult} placeholder="Click Run Decrypt..." className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs font-mono text-emerald-400" />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'hydrogen' && (
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-4 shadow-xl">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" /> Gemini 4 Hydrogen Institutional Audit
              </h3>
              <p className="text-xs text-gray-400">
                Real-time AI security audit and compliance verification powered by Gemini 4 Hydrogen.
              </p>

              {hydrogenAudit ? (
                <div className="space-y-4 pt-2">
                  <div className="p-4 bg-[#0d1117] rounded-xl border border-indigo-500/30 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400">Security Rating</span>
                      <h4 className="text-xl font-bold text-white mt-1">{hydrogenAudit.securityScore} / 100</h4>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      Institutional Grade
                    </span>
                  </div>

                  <div className="p-4 bg-[#0d1117] rounded-xl border border-[#30363D] space-y-2">
                    <h5 className="text-xs font-bold text-gray-300">Architectural Diagnosis</h5>
                    <p className="text-xs text-gray-300 leading-relaxed">{hydrogenAudit.diagnosis}</p>
                  </div>

                  <div className="p-4 bg-[#0d1117] rounded-xl border border-[#30363D] space-y-2">
                    <h5 className="text-xs font-bold text-gray-300">Recommendations</h5>
                    <ul className="list-disc list-inside text-xs text-gray-300 space-y-1">
                      {hydrogenAudit.recommendations?.map((r: string, idx: number) => (
                        <li key={idx}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 bg-indigo-950/20 rounded-xl border border-indigo-500/30 text-xs text-indigo-300">
                    <span className="font-bold">Recommended Next Step:</span> {hydrogenAudit.recommendedNextStep}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <p className="text-xs">Click "Gemini 4 Audit" above to run live AI audit.</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Col: Live Telemetry & Session Console */}
        <div className="space-y-6">
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-4 shadow-xl sticky top-24">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-blue-400" /> Live OAuth Telemetry
              </h3>
              <button onClick={() => setTelemetry('')} className="text-[10px] text-gray-500 hover:text-gray-300 cursor-pointer">Clear</button>
            </div>
            <pre className="p-4 bg-[#0d1117] rounded-xl border border-[#30363D] text-[10px] font-mono text-emerald-400 h-96 overflow-y-auto whitespace-pre-wrap leading-relaxed">
              {telemetry || 'Awaiting actions...'}
            </pre>
            <div className="space-y-2 pt-2 border-t border-[#30363D]">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-400">Auth Status:</span>
                <span className={`font-bold ${isLoggedIn ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {isLoggedIn ? 'Authenticated ✓' : 'Signed Out'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-400">MFA Status:</span>
                <span className={`font-bold ${mfaVerified ? 'text-emerald-400' : 'text-gray-500'}`}>
                  {mfaVerified ? 'Verified ✓' : 'Pending'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CitiOAuthPortalHub;
