import React, { useState } from 'react';
import { ethers } from 'ethers';
import { 
  KeyRound, 
  Shield, 
  Wallet, 
  Sparkles, 
  ScanLine, 
  CheckCircle2, 
  AlertCircle, 
  Copy, 
  Check, 
  RefreshCw, 
  Lock, 
  Unlock,
  Coins,
  Send,
  ExternalLink
} from 'lucide-react';

interface WalletEntry {
  id: string;
  name: string;
  address: string;
  privateKey: string;
  balanceETH: string;
  network: string;
  addedAt: number;
}

const SAMPLE_DEMO_WALLETS: WalletEntry[] = [
  {
    id: 'w-1',
    name: 'Institutional Cold Storage Vault A',
    address: '0x95222290DD7278Aa3Ddd389Cc1E1d165CC4BAfe5',
    privateKey: '0x4f3edf983ac636a65a842ce7c78d9aa706d3b113bce9c46f30d7d21715b23b1d',
    balanceETH: '48.5200',
    network: 'Ethereum Mainnet',
    addedAt: Date.now() - 86400000,
  },
  {
    id: 'w-2',
    name: 'Air-Gapped Paper Key 2026-Q1',
    address: '0x388C818CA8B9251b393131C08a73683246A16633',
    privateKey: '0x6cbed15c793ce57650b9877cf6fa156fbef513c4e6134f022a85b1ffdd59b2a1',
    balanceETH: '12.8900',
    network: 'Ethereum Mainnet',
    addedAt: Date.now() - 43200000,
  }
];

export const ColdStoragePaperWalletConsole: React.FC = () => {
  const [wallets, setWallets] = useState<WalletEntry[]>(SAMPLE_DEMO_WALLETS);
  const [activeWalletId, setActiveWalletId] = useState<string>(SAMPLE_DEMO_WALLETS[0].id);
  const [inputPrivateKey, setInputPrivateKey] = useState('');
  const [inputWalletName, setInputWalletName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [showPrivateKey, setShowPrivateKey] = useState(false);

  // Signing simulator state
  const [txRecipient, setTxRecipient] = useState('0x71C83f735B387E8E6dfaF0e2f5ff579301292026');
  const [txAmount, setTxAmount] = useState('1.5');
  const [signedTxHash, setSignedTxHash] = useState<any | null>(null);
  const [isSigning, setIsSigning] = useState(false);

  const activeWallet = wallets.find((w) => w.id === activeWalletId) || wallets[0];

  const handleDeriveWallet = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    let cleanKey = inputPrivateKey.trim();
    if (!cleanKey) {
      setError('Please provide a private key in hex format.');
      return;
    }

    if (!cleanKey.startsWith('0x')) {
      cleanKey = '0x' + cleanKey;
    }

    try {
      const derivedWallet = new ethers.Wallet(cleanKey);
      const newEntry: WalletEntry = {
        id: `w-${Date.now()}`,
        name: inputWalletName.trim() || `Derived Wallet ${wallets.length + 1}`,
        address: derivedWallet.address,
        privateKey: cleanKey,
        balanceETH: '0.0000',
        network: 'Ethereum Mainnet',
        addedAt: Date.now(),
      };

      setWallets([newEntry, ...wallets]);
      setActiveWalletId(newEntry.id);
      setInputPrivateKey('');
      setInputWalletName('');
    } catch (err: any) {
      setError('Invalid Ethereum private key derivation: ' + (err.message || 'Check key length and hex encoding'));
    }
  };

  const handleSignTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSigning(true);
    setSignedTxHash(null);

    await new Promise((resolve) => setTimeout(resolve, 600));

    try {
      const signer = new ethers.Wallet(activeWallet.privateKey);
      const tx = {
        to: txRecipient,
        value: ethers.parseEther(txAmount || '0'),
        gasLimit: 21000,
        gasPrice: ethers.parseUnits('24', 'gwei'),
        nonce: 104,
        chainId: 1, // Mainnet
      };

      const rawSignature = await signer.signTransaction(tx);
      const computedHash = ethers.keccak256(rawSignature);

      setSignedTxHash({
        status: 'OFFLINE_SIGNED_SUCCESS',
        rawTransaction: rawSignature,
        transactionHash: computedHash,
        senderAddress: signer.address,
        recipientAddress: txRecipient,
        amountETH: txAmount,
        airGappedSignature: true,
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      setError('Signing failed: ' + err.message);
    } finally {
      setIsSigning(false);
    }
  };

  const copyAddress = () => {
    navigator.clipboard.writeText(activeWallet.address);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0B1528] via-[#10233D] to-[#0A1322] border border-[#1E3A63] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-sky-600/20 border border-sky-500/40 flex items-center justify-center text-sky-400 shadow-md">
              <ScanLine className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl font-black text-white tracking-tight">HEXASCAN Cold Storage &amp; Paper Wallet Derivation</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                  Secp256k1 • Ethers.js
                </span>
              </div>
              <p className="text-sm text-slate-300 mt-1">
                Air-gapped raw private key import, secp256k1 elliptic curve derivation &amp; offline cryptographic signing simulator.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-lg bg-[#0D1B2E] border border-[#1E3A63] text-xs font-mono text-emerald-400 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              Air-Gapped Client Enclave
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Wallet Import & Derivation (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-[#30363D] pb-3">
              <KeyRound className="w-4 h-4 text-sky-400" />
              Import Paper Key / Hex Private Key
            </h3>

            <form onSubmit={handleDeriveWallet} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Key Label / Enclave Tag</label>
                <input
                  type="text"
                  placeholder="e.g., Cold Storage Vault 2026-B"
                  value={inputWalletName}
                  onChange={(e) => setInputWalletName(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Hex Private Key (64 chars)</label>
                <input
                  type="password"
                  placeholder="0x4f3edf983ac636a65a842ce7c78d9aa7..."
                  value={inputPrivateKey}
                  onChange={(e) => setInputPrivateKey(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg transition-colors flex items-center justify-center space-x-1.5 shadow-md shadow-sky-600/30"
              >
                <KeyRound className="w-4 h-4" />
                <span>Derive Public Address &amp; Keypair</span>
              </button>

              {error && (
                <div className="p-3 bg-rose-950/40 border border-rose-500/50 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}
            </form>
          </div>

          {/* Wallets List */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 shadow-sm space-y-3">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Derived Vault Wallets</h4>
            <div className="space-y-2">
              {wallets.map((w) => (
                <button
                  key={w.id}
                  onClick={() => setActiveWalletId(w.id)}
                  className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                    activeWalletId === w.id
                      ? 'bg-sky-950/40 border-sky-500 text-white shadow-sm'
                      : 'bg-[#0D1117] border-[#30363D] hover:border-slate-500 text-slate-300'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold">{w.name}</div>
                    <div className="text-[11px] font-mono text-slate-400">
                      {w.address.slice(0, 10)}...{w.address.slice(-8)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-mono font-bold text-emerald-400">{w.balanceETH} ETH</div>
                    <span className="text-[10px] text-slate-500">{w.network}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Active Wallet Enclave & Offline Signing (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Active Wallet Details Card */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-start border-b border-[#30363D] pb-3">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider">Active Cryptographic Identity</span>
                <h3 className="text-base font-bold text-white mt-0.5">{activeWallet.name}</h3>
              </div>
              <button
                onClick={copyAddress}
                className="px-2.5 py-1 bg-[#21262D] hover:bg-[#30363D] text-slate-300 rounded-lg text-xs font-mono flex items-center gap-1.5 border border-[#30363D]"
              >
                {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey ? 'Address Copied!' : 'Copy Address'}</span>
              </button>
            </div>

            <div className="bg-[#0D1117] p-3.5 rounded-xl border border-[#30363D] space-y-2 text-xs font-mono">
              <div>
                <span className="text-slate-500 uppercase text-[10px] block">Public Address (ERC-55 Checksummed)</span>
                <span className="text-sky-300 font-bold break-all">{activeWallet.address}</span>
              </div>
              <div>
                <span className="text-slate-500 uppercase text-[10px] block">Private Key Enclave</span>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-slate-400">
                    {showPrivateKey ? activeWallet.privateKey : '••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••'}
                  </span>
                  <button
                    onClick={() => setShowPrivateKey(!showPrivateKey)}
                    className="text-[10px] text-sky-400 hover:text-sky-300 underline uppercase"
                  >
                    {showPrivateKey ? 'Hide' : 'Reveal'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Offline Air-Gapped Transaction Signer */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-[#30363D] pb-3">
              <Shield className="w-4 h-4 text-emerald-400" />
              Air-Gapped Offline Transaction Signer
            </h3>

            <form onSubmit={handleSignTransaction} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-slate-400 block mb-1">Destination Address (Hex)</label>
                  <input
                    type="text"
                    value={txRecipient}
                    onChange={(e) => setTxRecipient(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Transfer Amount (ETH)</label>
                  <input
                    type="text"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSigning}
                className="w-full py-3 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-sky-600/30 flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
              >
                {isSigning ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Signing Transaction ECDSA secp256k1...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Sign Transaction Offline (RLP Encoded)</span>
                  </>
                )}
              </button>
            </form>

            {signedTxHash && (
              <div className="p-4 bg-emerald-950/40 border border-emerald-500/50 rounded-xl space-y-2 text-xs font-mono text-emerald-300 animate-in fade-in">
                <div className="flex items-center space-x-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>TRANSACTION SIGNED: {signedTxHash.transactionHash.slice(0, 18)}...</span>
                </div>
                <pre className="text-[11px] leading-relaxed text-slate-300 overflow-x-auto bg-[#0D1117] p-3 rounded-lg border border-[#30363D]">
                  {JSON.stringify(signedTxHash, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
