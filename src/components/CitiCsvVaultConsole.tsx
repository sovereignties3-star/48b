import React, { useState } from 'react';
import { Database, Upload, FileText, Download, CheckCircle2, Search, Table, RefreshCw } from 'lucide-react';

interface CsvFileItem {
  filename: string;
  category: string;
  rowsCount: number;
  sizeBytes: number;
  updatedAt: string;
  sampleContent: string;
}

export function CitiCsvVaultConsole() {
  const [csvFiles, setCsvFiles] = useState<CsvFileItem[]>([
    {
      filename: 'Citi_Accounts_Response_2026.csv',
      category: 'Accounts & Balances',
      rowsCount: 4,
      sizeBytes: 420,
      updatedAt: '2026-03-23',
      sampleContent: `account_id,account_number,account_name,product_type,currency,balance,status,opened_date
ACT-994829,1002938471,Citi Global Operating Account,CHECKING,USD,1428500.00,ACTIVE,2024-01-15
ACT-994830,1002938472,Citigold Private Client Savings,SAVINGS,USD,5820490.50,ACTIVE,2024-02-10
ACT-994831,4009281726,Citi Corporate Card Sweep,CREDIT,USD,-42900.00,ACTIVE,2024-05-20
ACT-994832,7001928374,Citibank Dubai Multi-Currency,CHECKING,AED,8920400.00,ACTIVE,2025-01-10`
    },
    {
      filename: 'Citi_Transactions_Ledger_Q1.csv',
      category: 'Transaction Ledger & ISO 20022',
      rowsCount: 4,
      sizeBytes: 680,
      updatedAt: '2026-03-23',
      sampleContent: `transaction_id,account_id,timestamp,amount,currency,merchant_name,category,status,iso20022_pacs
TXN-2026-001,ACT-994829,2026-03-20T10:15:30Z,-125000.00,USD,Amazon AWS Cloud Infrastructure,CLOUD_SERVICES,SETTLED,pacs.008.001.10
TXN-2026-002,ACT-994830,2026-03-21T14:22:10Z,500000.00,USD,Treasury FedNow Inbound Transfer,WIRE_TRANSFER,SETTLED,pacs.008.001.10
TXN-2026-003,ACT-994831,2026-03-22T09:05:00Z,-3400.00,USD,Stripe Gateway Payout,MERCHANT_FEES,SETTLED,pacs.002.001.10
TXN-2026-004,ACT-994832,2026-03-23T11:40:12Z,1250000.00,AED,Dubai Multi-Currency Liquidity Sweep,SWEEP,SETTLED,pacs.008.001.10`
    }
  ]);
  const [selectedCsv, setSelectedCsv] = useState<CsvFileItem>(csvFiles[0]);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !files.length) return;
    const file = files[0];
    setUploading(true);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = String(evt.target?.result || '');
      const lines = content.split('\n').filter(Boolean);
      const newCsv: CsvFileItem = {
        filename: file.name,
        category: 'Custom Citi API Response',
        rowsCount: Math.max(0, lines.length - 1),
        sizeBytes: file.size,
        updatedAt: new Date().toISOString().slice(0, 10),
        sampleContent: content
      };
      setCsvFiles((prev) => [newCsv, ...prev]);
      setSelectedCsv(newCsv);
      setUploading(false);
      setStatusMsg(`Successfully uploaded ${file.name} to /csv folder.`);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6 text-slate-100">
      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2.5 text-purple-400 font-mono text-xs font-bold uppercase tracking-wider">
              <Database className="w-4 h-4" /> /csv Folder & Citi Response Vault
            </div>
            <h1 className="text-2xl font-black text-white mt-1">Citi API CSV Responses Vault</h1>
            <p className="text-sm text-[#8B949E] mt-1">
              Store, inspect, and analyze CSV responses returned from Citi institutional API calls stored in the <code className="text-purple-300">/csv</code> directory.
            </p>
          </div>
          <label className="cursor-pointer bg-purple-600 hover:bg-purple-500 text-white px-4 py-2.5 rounded-xl font-medium text-sm flex items-center gap-2 transition shadow-lg">
            <Upload className="w-4 h-4" />
            {uploading ? 'Uploading CSV...' : 'Add Citi CSV Response'}
            <input type="file" accept=".csv" className="hidden" onChange={handleUpload} />
          </label>
        </div>
      </div>

      {statusMsg && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 rounded-xl text-sm flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>{statusMsg}</div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CSV List */}
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 shadow-xl space-y-3">
          <div className="text-xs font-bold uppercase text-[#8B949E] tracking-wider px-2 flex items-center justify-between">
            <span>Stored Citi CSV Responses ({csvFiles.length})</span>
            <Table className="w-4 h-4 text-purple-400" />
          </div>
          <div className="space-y-2 max-h-[550px] overflow-y-auto pr-1">
            {csvFiles.map((csv) => {
              const isSelected = selectedCsv?.filename === csv.filename;
              return (
                <div
                  key={csv.filename}
                  onClick={() => setSelectedCsv(csv)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition flex items-start gap-3 ${isSelected ? 'bg-purple-600/15 border-purple-500/50 text-white' : 'bg-[#0D1117] border-[#30363D] hover:border-[#8B949E] text-slate-300'}`}
                >
                  <FileText className={`w-5 h-5 mt-0.5 shrink-0 ${isSelected ? 'text-purple-400' : 'text-[#8B949E]'}`} />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm truncate text-white">{csv.filename}</div>
                    <div className="text-xs text-[#8B949E] truncate mt-0.5">{csv.category}</div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-2">
                      <span className="bg-[#21262D] px-2 py-0.5 rounded font-mono">{csv.rowsCount} rows</span>
                      <span>{(csv.sizeBytes / 1024).toFixed(1)} KB</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CSV Content Inspector */}
        <div className="lg:col-span-2 bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-[#30363D]">
            <div>
              <div className="text-xs font-mono text-purple-400 uppercase tracking-wide">CSV Response Viewer</div>
              <h2 className="text-xl font-bold text-white mt-0.5">{selectedCsv.filename}</h2>
              <p className="text-xs text-[#8B949E] mt-1">{selectedCsv.category} • Updated {selectedCsv.updatedAt}</p>
            </div>
            <button
              onClick={() => {
                const blob = new Blob([selectedCsv.sampleContent], { type: 'text/csv' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = selectedCsv.filename;
                a.click();
              }}
              className="bg-[#21262D] hover:bg-[#30363D] text-slate-200 px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition border border-[#30363D]"
            >
              <Download className="w-4 h-4 text-purple-400" /> Export CSV
            </button>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-bold uppercase text-[#8B949E] tracking-wider">Raw Response Content</div>
            <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-4 font-mono text-xs text-emerald-300 overflow-x-auto max-h-96 whitespace-pre">
              {selectedCsv.sampleContent}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
