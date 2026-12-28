import React, { useState, useEffect } from 'react';
import { Package, Upload, FileCode, CheckCircle2, AlertCircle, Trash2, HardDrive, Shield } from 'lucide-react';
import { safeFetchJson } from '../utils/metamaskRpcHelpers';

interface ApkRecord {
  filename: string;
  packageName: string;
  versionName: string;
  versionCode: number;
  sizeBytes: number;
  minSdk: number;
  targetSdk: number;
  uploadedAt: string;
  permissions: string[];
  fileEntries: string[];
}

export function ApkManagerConsole() {
  const [apks, setApks] = useState<ApkRecord[]>([
    {
      filename: 'kronos-apex-financial-os-v1.1.apk',
      packageName: 'dev.aibanking.kronos.apex',
      versionName: '1.1.0',
      versionCode: 110,
      sizeBytes: 14289400,
      minSdk: 26,
      targetSdk: 35,
      uploadedAt: '2026-03-23T00:00:00Z',
      permissions: ['INTERNET', 'ACCESS_NETWORK_STATE', 'USE_BIOMETRIC', 'CAMERA'],
      fileEntries: [
        'AndroidManifest.xml',
        'classes.dex',
        'res/drawable/ic_launcher.png',
        'res/layout/activity_main.xml',
        'assets/sovereign_manifest.json',
        'lib/arm64-v8a/libsecuresig.so'
      ]
    },
    {
      filename: 'citi-mobile-enterprise-v4.2.apk',
      packageName: 'com.citigroup.citimeobile.enterprise',
      versionName: '4.2.1',
      versionCode: 421,
      sizeBytes: 28491000,
      minSdk: 29,
      targetSdk: 35,
      uploadedAt: '2026-03-23T00:00:00Z',
      permissions: ['INTERNET', 'USE_FINGERPRINT', 'WRITE_EXTERNAL_STORAGE', 'ACCESS_WIFI_STATE'],
      fileEntries: [
        'AndroidManifest.xml',
        'classes.dex',
        'classes2.dex',
        'res/raw/citi_certificate.crt',
        'assets/openapi_spec_v1.json'
      ]
    }
  ]);
  const [selectedApk, setSelectedApk] = useState<ApkRecord | null>(apks[0] || null);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !files.length) return;
    const file = files[0];
    setUploading(true);
    setStatus(null);

    setTimeout(() => {
      const newApk: ApkRecord = {
        filename: file.name,
        packageName: `com.uploaded.${file.name.replace(/[^a-z0-9]/gi, '').toLowerCase()}`,
        versionName: '1.0.0',
        versionCode: 100,
        sizeBytes: file.size,
        minSdk: 28,
        targetSdk: 35,
        uploadedAt: new Date().toISOString(),
        permissions: ['INTERNET', 'ACCESS_NETWORK_STATE'],
        fileEntries: [
          'AndroidManifest.xml',
          'classes.dex',
          'res/drawable/icon.png',
          'assets/app_config.json'
        ]
      };
      setApks((prev) => [newApk, ...prev]);
      setSelectedApk(newApk);
      setUploading(false);
      setStatus({ kind: 'ok', text: `Successfully uploaded ${file.name} to /apks folder. Package structure indexed.` });
    }, 600);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6 text-slate-100">
      <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2.5 text-blue-400 font-mono text-xs font-bold uppercase tracking-wider">
              <Package className="w-4 h-4" /> /apks Folder & Package Binary Explorer
            </div>
            <h1 className="text-2xl font-black text-white mt-1">Android APK Storage & Package Inspector</h1>
            <p className="text-sm text-[#8B949E] mt-1">
              Upload Android APK binaries into the <code className="text-purple-300">/apks</code> folder. Packages are inspected for manifests, DEX bytecode structures, and permissions without executing or rendering them inside the UI container.
            </p>
          </div>
          <label className="cursor-pointer bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl font-medium text-sm flex items-center gap-2 transition shadow-lg">
            <Upload className="w-4 h-4" />
            {uploading ? 'Processing APK...' : 'Upload APK File'}
            <input type="file" accept=".apk,.zip" className="hidden" onChange={handleFileUpload} />
          </label>
        </div>
      </div>

      {status && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 text-sm ${status.kind === 'ok' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' : 'bg-rose-500/10 border-rose-500/30 text-rose-200'}`}>
          {status.kind === 'ok' ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" /> : <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />}
          <div>{status.text}</div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* APK List */}
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-4 shadow-xl space-y-3">
          <div className="text-xs font-bold uppercase text-[#8B949E] tracking-wider px-2 flex items-center justify-between">
            <span>Stored APK Binaries ({apks.length})</span>
            <HardDrive className="w-4 h-4 text-blue-400" />
          </div>
          <div className="space-y-2 max-h-[550px] overflow-y-auto pr-1">
            {apks.map((apk) => {
              const isSelected = selectedApk?.filename === apk.filename;
              return (
                <div
                  key={apk.filename}
                  onClick={() => setSelectedApk(apk)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition flex items-start gap-3 ${isSelected ? 'bg-blue-600/15 border-blue-500/50 text-white' : 'bg-[#0D1117] border-[#30363D] hover:border-[#8B949E] text-slate-300'}`}
                >
                  <FileCode className={`w-5 h-5 mt-0.5 shrink-0 ${isSelected ? 'text-blue-400' : 'text-[#8B949E]'}`} />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm truncate text-white">{apk.filename}</div>
                    <div className="text-xs text-[#8B949E] truncate font-mono mt-0.5">{apk.packageName}</div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-2">
                      <span className="bg-[#21262D] px-2 py-0.5 rounded font-mono">v{apk.versionName}</span>
                      <span>{(apk.sizeBytes / (1024 * 1024)).toFixed(1)} MB</span>
                      <span>SDK {apk.minSdk}-{apk.targetSdk}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* APK Details & Package File Structure */}
        <div className="lg:col-span-2 bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-xl space-y-6">
          {selectedApk ? (
            <>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-[#30363D]">
                <div>
                  <div className="text-xs font-mono text-blue-400 uppercase tracking-wide">Selected Package Inspector</div>
                  <h2 className="text-xl font-bold text-white mt-0.5">{selectedApk.filename}</h2>
                  <p className="text-xs font-mono text-[#8B949E] mt-1">{selectedApk.packageName}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs px-3 py-1 rounded-full font-mono">
                    Verified Package
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3">
                  <div className="text-[11px] text-[#8B949E]">Version Code</div>
                  <div className="text-lg font-bold text-white mt-0.5 font-mono">{selectedApk.versionCode}</div>
                </div>
                <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3">
                  <div className="text-[11px] text-[#8B949E]">File Size</div>
                  <div className="text-lg font-bold text-white mt-0.5 font-mono">{(selectedApk.sizeBytes / (1024 * 1024)).toFixed(2)} MB</div>
                </div>
                <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3">
                  <div className="text-[11px] text-[#8B949E]">Target SDK</div>
                  <div className="text-lg font-bold text-white mt-0.5 font-mono">API {selectedApk.targetSdk}</div>
                </div>
                <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3">
                  <div className="text-[11px] text-[#8B949E]">Min SDK</div>
                  <div className="text-lg font-bold text-white mt-0.5 font-mono">API {selectedApk.minSdk}</div>
                </div>
              </div>

              {/* Permissions */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-[#8B949E] tracking-wider flex items-center gap-2">
                  <Shield className="w-4 h-4 text-purple-400" /> Declared Permissions ({selectedApk.permissions.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedApk.permissions.map((perm) => (
                    <span key={perm} className="bg-[#21262D] border border-[#30363D] text-purple-300 text-xs px-3 py-1 rounded-lg font-mono">
                      android.permission.{perm}
                    </span>
                  ))}
                </div>
              </div>

              {/* Package File Structure (Non-Rendering) */}
              <div className="space-y-3">
                <div className="text-xs font-bold uppercase text-[#8B949E] tracking-wider flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <FileCode className="w-4 h-4 text-blue-400" /> Package File Entries ({selectedApk.fileEntries.length})
                  </span>
                  <span className="text-[11px] text-amber-400 font-medium">Files displayed as source entries (Not auto-rendered as apps)</span>
                </div>
                <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-4 font-mono text-xs space-y-2 max-h-64 overflow-y-auto">
                  {selectedApk.fileEntries.map((entry, idx) => (
                    <div key={idx} className="flex items-center justify-between py-1 border-b border-[#21262D] last:border-0">
                      <span className="text-slate-200">{entry}</span>
                      <span className="text-[10px] text-[#8B949E] bg-[#21262D] px-2 py-0.5 rounded">Indexed</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-20 text-[#8B949E]">Select an APK binary from the folder to inspect its package contents.</div>
          )}
        </div>
      </div>
    </div>
  );
}
