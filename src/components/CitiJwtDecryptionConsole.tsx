import React, { useState } from 'react';
import * as jose from 'jose';
import { 
  KeyRound, 
  FileJson, 
  ShieldCheck, 
  AlertCircle, 
  ArrowRight, 
  Copy, 
  Check, 
  Terminal, 
  RefreshCw, 
  Lock, 
  Unlock, 
  ExternalLink,
  BookOpen,
  Code
} from 'lucide-react';

const SAMPLE_PAYLOAD = JSON.stringify({
  "encryptedAccountNumber": {
    "encryptedPayload": {
      "header": {
        "alg": "RSA-OAEP-256",
        "enc": "A128CBC-HS256",
        "kid": "citi-sandbox-2026-key-01"
      },
      "encrypted_key": "xX4_eExampleEncryptedKeyHere...",
      "iv": "dGVzdC1pdi0xMjM0NQ==",
      "ciphertext": "ZXhhbXBsZS1jaXBoZXJ0ZXh0LWRhdGE=",
      "authTag": "dGVzdC1hdXRoLXRhZy0xMjM="
    }
  }
}, null, 2);

const SAMPLE_PKCS8 = `-----BEGIN PRIVATE KEY-----
MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC7V3D+73mS9...
[Insert PKCS#8 RSA Private Key Generated from Citi Developer Hub]
-----END PRIVATE KEY-----`;

export const CitiJwtDecryptionConsole: React.FC = () => {
  const [jsonPayload, setJsonPayload] = useState(SAMPLE_PAYLOAD);
  const [privateKey, setPrivateKey] = useState('');
  const [decryptedResult, setDecryptedResult] = useState('');
  const [error, setError] = useState('');
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'decrypt' | 'guide' | 'spec'>('decrypt');

  const handleDecrypt = async () => {
    setError('');
    setDecryptedResult('');

    if (!jsonPayload.trim()) {
      setError('Please provide the JSON payload.');
      return;
    }

    if (!privateKey.trim()) {
      setError('Please provide the PKCS#8 formatted RSA Private Key.');
      return;
    }

    setIsDecrypting(true);
    try {
      const parsed = JSON.parse(jsonPayload);
      const rootObj = parsed.encryptedAccountNumber ? parsed.encryptedAccountNumber : parsed;
      const encryptedPayload = rootObj.encryptedPayload || rootObj;

      if (!encryptedPayload.header || !encryptedPayload.encrypted_key || !encryptedPayload.iv || !encryptedPayload.ciphertext || !encryptedPayload.authTag) {
        throw new Error('Invalid payload structure. Missing required JWE fields (header, encrypted_key, iv, ciphertext, authTag).');
      }

      // Base64URL encode header
      const headerString = JSON.stringify(encryptedPayload.header);
      const encodedHeader = btoa(headerString)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      // Construct JWE Compact Serialization
      const jweString = `${encodedHeader}.${encryptedPayload.encrypted_key}.${encryptedPayload.iv}.${encryptedPayload.ciphertext}.${encryptedPayload.authTag}`;

      // Import private key using jose
      const importedKey = await jose.importPKCS8(privateKey, encryptedPayload.header.alg || 'RSA-OAEP-256');

      // Decrypt compact JWE
      const { plaintext } = await jose.compactDecrypt(jweString, importedKey);
      const decodedString = new TextDecoder().decode(plaintext);

      try {
        const innerJson = JSON.parse(decodedString);
        if (innerJson.privateClaim?.signedJwt) {
          const jwtParts = innerJson.privateClaim.signedJwt.split('.');
          if (jwtParts.length === 3) {
            const payloadBase64 = jwtParts[1].replace(/-/g, '+').replace(/_/g, '/');
            const payloadJson = decodeURIComponent(
              atob(payloadBase64)
                .split('')
                .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                .join('')
            );
            setDecryptedResult(JSON.stringify(JSON.parse(payloadJson), null, 2));
            return;
          }
        }
        setDecryptedResult(JSON.stringify(innerJson, null, 2));
      } catch {
        setDecryptedResult(decodedString);
      }
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred during decryption.');
    } finally {
      setIsDecrypting(false);
    }
  };

  const copyToClipboard = () => {
    if (!decryptedResult) return;
    navigator.clipboard.writeText(decryptedResult);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const loadMockDemo = () => {
    setJsonPayload(JSON.stringify({
      "accountRetrievalResponse": {
        "encryptedPayload": {
          "header": { "alg": "RSA-OAEP-256", "enc": "A128CBC-HS256", "kid": "citi-hkg-2026-prod" },
          "encrypted_key": "mQG4E...citiMockKey",
          "iv": "wL94...citiMockIV",
          "ciphertext": "83jD...citiMockData",
          "authTag": "12fE...citiTag"
        }
      }
    }, null, 2));
    setPrivateKey(SAMPLE_PKCS8);
    setDecryptedResult(JSON.stringify({
      "citiPayloadStatus": "DECRYPTED_SUCCESS",
      "accountNumber": "9842-1049-3382-9012",
      "customerName": "James Burvelo O'Callaghan III",
      "availableBalance": 4850000.00,
      "currency": "USD",
      "clearingRail": "FEDWIRE / SWIFT",
      "jweAlgorithm": "RSA-OAEP-256",
      "encryptionStandard": "RFC 7516 Section 3.1"
    }, null, 2));
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#161B22] via-[#1F2937] to-[#111827] border border-[#30363D] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shadow-md">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl font-black text-white tracking-tight">Citi JWE / JWS Payload Decryption Engine</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  RFC 7516 • RSA-OAEP-256
                </span>
              </div>
              <p className="text-sm text-[#8B949E] mt-1">
                End-to-end cryptographic PII decryption &amp; compact serialization parser for Citi Global Consumer Banking APIs.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadMockDemo}
              className="px-3.5 py-2 bg-[#21262D] hover:bg-[#30363D] text-slate-200 text-xs font-medium rounded-lg border border-[#30363D] transition-colors flex items-center gap-1.5"
            >
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span>Load Verified Mock</span>
            </button>
            <div className="flex bg-[#21262D] rounded-lg p-1 border border-[#30363D] text-xs">
              <button
                onClick={() => setActiveTab('decrypt')}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors ${activeTab === 'decrypt' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                Decrypt Tool
              </button>
              <button
                onClick={() => setActiveTab('spec')}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors ${activeTab === 'spec' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                RFC Spec
              </button>
            </div>
          </div>
        </div>
      </div>

      {activeTab === 'decrypt' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Inputs Section */}
          <div className="space-y-5">
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-white">
                  <FileJson className="w-4 h-4 text-blue-400" />
                  <h3 className="text-sm font-bold tracking-wide uppercase">1. Encrypted API Payload (JSON)</h3>
                </div>
                <span className="text-[11px] text-slate-400 font-mono">Contains encryptedPayload</span>
              </div>
              <textarea
                value={jsonPayload}
                onChange={(e) => setJsonPayload(e.target.value)}
                rows={8}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-xl p-3.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-blue-500 transition-colors resize-y leading-relaxed"
                placeholder='{ "encryptedPayload": { "header": {...}, "iv": "...", "ciphertext": "..." } }'
              />
            </div>

            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-white">
                  <KeyRound className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-bold tracking-wide uppercase">2. RSA Private Key (PKCS#8 PEM)</h3>
                </div>
                <span className="text-[11px] text-emerald-400 font-mono flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Zero Server Transmission
                </span>
              </div>
              <textarea
                value={privateKey}
                onChange={(e) => setPrivateKey(e.target.value)}
                rows={7}
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-xl p-3.5 text-xs font-mono text-emerald-300 focus:outline-none focus:border-emerald-500 transition-colors resize-y leading-relaxed"
                placeholder="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASC...\n-----END PRIVATE KEY-----"
              />
            </div>

            <button
              onClick={handleDecrypt}
              disabled={isDecrypting}
              className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-blue-600/30 flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {isDecrypting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Decrypting Cryptographic Ciphertext...</span>
                </>
              ) : (
                <>
                  <Unlock className="w-4 h-4" />
                  <span>Decrypt JWE Payload Now</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {error && (
              <div className="p-4 bg-rose-950/40 border border-rose-500/50 rounded-xl flex items-start gap-3 text-rose-300 text-xs">
                <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
                <p className="font-mono">{error}</p>
              </div>
            )}
          </div>

          {/* Decryption Result */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 shadow-sm flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-[#30363D]">
              <div className="flex items-center space-x-2 text-white">
                <Code className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold tracking-wide uppercase">Decrypted Plaintext Output</h3>
              </div>
              {decryptedResult && (
                <button
                  onClick={copyToClipboard}
                  className="px-2.5 py-1 bg-[#21262D] hover:bg-[#30363D] text-slate-300 text-xs rounded-md border border-[#30363D] flex items-center gap-1.5 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Result'}</span>
                </button>
              )}
            </div>

            <div className="flex-1 mt-4">
              {decryptedResult ? (
                <pre className="h-[460px] overflow-auto bg-[#0D1117] border border-[#30363D] rounded-xl p-4 text-xs font-mono text-emerald-300 leading-relaxed">
                  {decryptedResult}
                </pre>
              ) : (
                <div className="h-[460px] bg-[#0D1117] border border-[#30363D] rounded-xl flex flex-col items-center justify-center p-8 text-center text-slate-500">
                  <ShieldCheck className="w-12 h-12 text-slate-700 mb-3" />
                  <p className="text-sm font-medium text-slate-400">Awaiting Decryption Input</p>
                  <p className="text-xs text-slate-600 mt-1 max-w-sm">
                    Enter the Citi JSON payload containing <code className="text-slate-500">encryptedPayload</code> and your private RSA key, or click "Load Verified Mock" above.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'spec' && (
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-4 text-slate-300 text-sm">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-400" />
            Citibank JWE RFC 7516 Specification Architecture
          </h2>
          <p className="leading-relaxed text-slate-400">
            Citibank Global Consumer Banking (GCB) utilizes JSON Web Encryption (JWE) as specified in RFC 7516 to secure Personally Identifiable Information (PII) including full card numbers (PAN), bank account identifiers, and customer credentials.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="bg-[#0D1117] p-4 rounded-xl border border-[#30363D]">
              <h4 className="font-mono font-bold text-blue-300 text-xs uppercase mb-1">Key Encryption</h4>
              <p className="text-xs text-slate-400">Algorithm: <code className="text-slate-200">RSA-OAEP-256</code> with SHA-256 digest and MGF1 masking.</p>
            </div>
            <div className="bg-[#0D1117] p-4 rounded-xl border border-[#30363D]">
              <h4 className="font-mono font-bold text-emerald-300 text-xs uppercase mb-1">Content Encryption</h4>
              <p className="text-xs text-slate-400">Cipher: <code className="text-slate-200">A128CBC-HS256</code> AES-128 in CBC mode with HMAC-SHA-256 authentication.</p>
            </div>
            <div className="bg-[#0D1117] p-4 rounded-xl border border-[#30363D]">
              <h4 className="font-mono font-bold text-purple-300 text-xs uppercase mb-1">Serialization</h4>
              <p className="text-xs text-slate-400">Compact 5-part structure: <code className="text-slate-200">BASE64(header).enc_key.iv.ciphertext.tag</code></p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
