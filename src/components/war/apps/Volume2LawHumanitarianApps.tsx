import React, { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { Copy, Check } from 'lucide-react';
import { WarMetricStrip, WarSection, WarNotice, WarChecklist, WarDataTable } from '../WarAppPrimitives';

// Paper 06 — War Powers Clock & Helms-Burton Legal Frameworks
export const Paper06App: React.FC = () => {
  const [daysElapsed, setDaysElapsed] = useState(14);
  const [withdrawalCertified, setWithdrawalCertified] = useState(false);

  const phase =
    daysElapsed <= 2
      ? { label: '48-Hour Notification Window', tone: 'positive' as const, note: 'President must notify Congress in writing within 48 hours of deployment.' }
      : daysElapsed <= 60
        ? { label: 'Active 60-Day Clock', tone: 'warning' as const, note: 'Requires AUMF or declaration of war to continue beyond Day 60.' }
        : withdrawalCertified && daysElapsed <= 90
          ? { label: '30-Day Safe Withdrawal Extension', tone: 'warning' as const, note: 'Certified safe withdrawal extends deadline strictly to Day 90.' }
          : { label: 'Statutory Cutoff Exceeded', tone: 'danger' as const, note: 'Continued involvement unlawful under 50 U.S.C. §§ 1541–1548 absent AUMF.' };

  const helmsBurton = [
    { title: 'Title I', focus: 'International Sanctions & IFIs', desc: 'Opposes Cuban membership in IMF, World Bank, and IDB; codifies embargo.' },
    { title: 'Title II', focus: 'Transition Certification', desc: 'Prisoner release, free press/unions, multi-party elections in 18 mos, G2/MININT dissolution, no Castro leadership.' },
    { title: 'Title III', focus: 'Federal Private Right of Action', desc: 'Civil suits over "trafficking" in confiscated U.S.-claimed property (5,900+ certified FCSC claims).' },
    { title: 'Title IV', focus: 'Visa Denials', desc: 'Bars entry for executives/shareholders (and immediate families) trafficking in claimed property.' },
  ];

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'War Powers Elapsed', value: `Day ${daysElapsed}`, note: phase.label, tone: phase.tone },
          { label: 'Certified FCSC Claims', value: '5,900+', note: '~$1.9B principal + decades interest' },
          { label: 'Territorial Sea Boundary', value: '12 NM', note: 'Not a fixed "50-yard" rule' },
          { label: 'UNSC Chapter VII', value: 'Veto-Blocked', note: 'Russia & China hold P5 veto' },
        ]}
      />

      <WarSection title="War Powers Resolution (1973) Statutory Clock" subtitle="50 U.S.C. §§ 1541–1548 · Triggers on hostilities or imminent hostilities">
        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label htmlFor="wp-days" className="text-[#C9D1D9] font-medium">Simulated days since introduction into hostilities</label>
            <span className="font-mono tabular-nums text-white">{daysElapsed} / {withdrawalCertified ? 90 : 60} days</span>
          </div>
          <input id="wp-days" type="range" min={0} max={105} value={daysElapsed} onChange={(e) => setDaysElapsed(Number(e.target.value))} className="w-full accent-blue-500 cursor-pointer" />
          <label className="flex items-center gap-2 text-xs text-[#C9D1D9] cursor-pointer">
            <input type="checkbox" checked={withdrawalCertified} onChange={(e) => setWithdrawalCertified(e.target.checked)} className="accent-blue-500" />
            <span>Certified 30-day safe withdrawal extension invoked (Day 61–90)</span>
          </label>
          <WarNotice tone={phase.tone} title={phase.label + ':'}>{phase.note}</WarNotice>
        </div>
      </WarSection>

      <WarSection title="Helms-Burton Act (LIBERTAD, 1996) Titles I–IV">
        <WarDataTable
          columns={[
            { key: 'title', label: 'Title' },
            { key: 'focus', label: 'Focus' },
            { key: 'desc', label: 'Statutory Summary' },
          ]}
          rows={helmsBurton.map((h) => ({
            title: <span className="font-mono text-[#79C0FF] whitespace-nowrap">{h.title}</span>,
            focus: <span className="font-medium text-slate-100">{h.focus}</span>,
            desc: h.desc,
          }))}
        />
      </WarSection>

      <WarSection title="IMO Vessel Re-Flagging Prerequisites (Item 60)">
        <WarChecklist
          storageKey="war_06_imo"
          items={[
            { id: 'i1', title: '1. Final judicial forfeiture order', detail: 'Issued under applicable admiralty or sanctions statutes.' },
            { id: 'i2', title: '2. Prior flag-state de-registration notice', detail: 'Prevents dual-flagging or stateless-vessel detention under UNCLOS.' },
            { id: 'i3', title: '3. Safety inspection & P&I insurance underwriting', detail: 'Full SOLAS, MARPOL, and ISM Code compliance verification.' },
          ]}
        />
      </WarSection>
    </div>
  );
};

// Paper 07 — SHA-256 Public Notice Signer & Verifier
export const Paper07App: React.FC = () => {
  const [noticeText, setNoticeText] = useState('Official Humanitarian Corridor Bulletin: Potable water distribution open 08:00–16:00 at designated clinic hubs. Verify SHA-256 hash prior to republishing.');
  const [hash, setHash] = useState('');
  const [verifyInput, setVerifyInput] = useState('');
  const [copied, setCopied] = useState(false);

  const computeHash = async () => {
    const encoded = new TextEncoder().encode(noticeText);
    const buf = await crypto.subtle.digest('SHA-256', encoded);
    const hex = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    setHash(hex);
  };

  const matchState = !verifyInput.trim() || !hash ? null : verifyInput.trim().toLowerCase() === hash.toLowerCase();

  const copyHash = () => {
    if (!hash) return;
    navigator.clipboard.writeText(hash);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-5">
      <WarNotice title="Real Browser Web Crypto Utility:">
        Uses native <code className="font-mono">crypto.subtle.digest('SHA-256')</code> locally in your browser to demonstrate tamper-evident verification of humanitarian notices and public records (Item 69). No network transmission occurs.
      </WarNotice>

      <WarSection title="Tamper-Evident Public Notice Hasher">
        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 space-y-3">
          <textarea
            rows={4}
            value={noticeText}
            onChange={(e) => setNoticeText(e.target.value)}
            className="w-full bg-[#161B22] border border-[#30363D] rounded-lg p-3 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
            placeholder="Paste a public humanitarian notice or official decree..."
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={computeHash}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              Compute SHA-256 Digest
            </button>
            {hash && (
              <button
                type="button"
                onClick={copyHash}
                className="px-3 py-2 rounded-lg bg-[#21262D] hover:bg-[#30363D] text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Digest'}</span>
              </button>
            )}
          </div>
          {hash && (
            <div className="bg-[#161B22] border border-[#21262D] rounded-md p-3 font-mono text-xs text-emerald-400 break-all">
              {hash}
            </div>
          )}
          <div className="pt-2 border-t border-[#21262D] space-y-2">
            <label className="text-xs text-[#8B949E] block">Compare against a published reference SHA-256 hash:</label>
            <input
              type="text"
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value)}
              placeholder="Paste expected 64-character hex digest..."
              className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 font-mono text-xs text-white focus:outline-none focus:border-blue-500"
            />
            {matchState !== null && (
              <p className={`text-xs font-medium ${matchState ? 'text-emerald-400' : 'text-rose-400'}`}>
                {matchState ? 'Exact match — text has not been modified.' : 'Mismatch — text or hash differs from the reference.'}
              </p>
            )}
          </div>
        </div>
      </WarSection>

      <WarSection title="Direct-to-Cell LEO Satellite Deployment Gates (Item 61)">
        <WarChecklist
          storageKey="war_07_leo"
          items={[
            { id: 'l1', title: '1. ITU spectrum & spillover coordination', detail: 'Prevents harmful cross-border carrier interference under international telecom rules.' },
            { id: 'l2', title: '2. Handset compatibility & backup power', detail: 'Accounts for ordinary phones vs. ground terminals needing batteries during grid collapses.' },
            { id: 'l3', title: '3. OFAC & export-control general licenses', detail: 'Lawful civilian communications authorization for hardware and service access.' },
          ]}
        />
      </WarSection>
    </div>
  );
};

// Paper 08 — 15-Province Provisional Council Designer
export const Paper08App: React.FC = () => {
  const provinces = [
    'Pinar del Río', 'Artemisa', 'La Habana', 'Mayabeque', 'Matanzas',
    'Villa Clara', 'Cienfuegos', 'Sancti Spíritus', 'Ciego de Ávila', 'Camagüey',
    'Las Tunas', 'Holguín', 'Granma', 'Santiago de Cuba', 'Guantánamo', 'Isla de la Juventud',
  ];
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [nonCandidacy, setNonCandidacy] = useState(true);
  const selectedCount = provinces.filter((p) => selected[p]).length;

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'Jurisdictions Represented', value: `${selectedCount} / 16`, note: '15 provinces + Isla de la Juventud', tone: selectedCount === 16 ? 'positive' : 'warning' },
          { label: 'Target Transition Window', value: '12–18 mos', note: 'Time-limited caretaker mandate' },
          { label: 'Non-Candidacy Rule', value: nonCandidacy ? 'Enforced' : 'Not Set', note: 'Referee neutrality safeguard', tone: nonCandidacy ? 'positive' : 'danger' },
          { label: 'Core Labor Standard', value: 'ILO 87 & 98', note: 'Independent trade unions' },
        ]}
      />

      <WarSection
        title="15-Province + Isla de la Juventud Representation Builder (Item 78)"
        subtitle="Click each jurisdiction to confirm delegate seats and avoid Havana-only concentration"
        right={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelected(Object.fromEntries(provinces.map((p) => [p, true])))}
              className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
            >
              Select all
            </button>
            <button
              type="button"
              onClick={() => setSelected({})}
              className="text-xs text-[#8B949E] hover:text-white cursor-pointer"
            >
              Clear
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {provinces.map((prov) => {
            const on = Boolean(selected[prov]);
            return (
              <button
                key={prov}
                type="button"
                onClick={() => setSelected((prev) => ({ ...prev, [prov]: !prev[prov] }))}
                className={`px-3 py-2.5 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                  on ? 'bg-emerald-950/30 border-emerald-500/50 text-emerald-200 font-medium' : 'bg-[#0d1117] border-[#30363D] text-[#C9D1D9] hover:border-slate-500'
                }`}
              >
                {prov}
              </button>
            );
          })}
        </div>
        <label className="flex items-center gap-2 text-xs text-[#C9D1D9] pt-2 cursor-pointer">
          <input type="checkbox" checked={nonCandidacy} onChange={(e) => setNonCandidacy(e.target.checked)} className="accent-emerald-500" />
          <span>Require strict non-candidacy rule (interim council members barred from running in first election)</span>
        </label>
      </WarSection>

      <WarSection title="Independent Civic Vetting Criteria (Item 71)">
        <WarChecklist
          storageKey="war_08_vetting"
          items={[
            { id: 'v1', title: 'Documented public track record', detail: 'Verifiable history independent of anonymous rumor lists.' },
            { id: 'v2', title: 'Financial transparency & independent charter', detail: 'Open books and autonomous governance free from state-military control.' },
            { id: 'v3', title: 'Explicit commitment to non-violence', detail: 'Aligned with rule of law and peaceful mediation.' },
            { id: 'v4', title: 'Corroboration across rights monitors', detail: 'Cross-referenced with Amnesty, HRW, or OAS/IACHR public records.' },
          ]}
        />
      </WarSection>
    </div>
  );
};

// Paper 09 — Humanitarian SAR, Water Safety & Port Bottlenecks
export const Paper09App: React.FC = () => {
  const [liters, setLiters] = useState(20);
  const [turbid, setTurbid] = useState(false);

  // Standard WHO emergency point-of-use household bleach guidance (5.25–6% sodium hypochlorite)
  // Clear water: ~2 drops/L (approx 0.1 mL/L); turbid water double after cloth pre-filtration
  const dropsPerLiter = turbid ? 4 : 2;
  const totalDrops = liters * dropsPerLiter;
  const totalMl = (totalDrops * 0.05).toFixed(1);

  const migrationData = [
    { event: '1980 Mariel', count: 125000, fill: '#64748b' },
    { event: '1994 Balsero', count: 35000, fill: '#0284c7' },
    { event: 'Planning Stress', count: 250000, fill: '#e11d48' },
  ];

  const ports = [
    { port: 'Mariel', role: 'Modern container terminal (W)', bottleneck: 'Shore power for cranes, inland diesel trucking, customs paperwork' },
    { port: 'Havana Bay', role: 'Primary urban intake', bottleneck: 'Harbor tug fuel, cold-storage reefer plugs, distribution congestion' },
    { port: 'Matanzas', role: 'Energy & bulk cargo', bottleneck: 'Fuel transfer piping, pump electricity, berth scheduling' },
    { port: 'Santiago de Cuba', role: 'Eastern gateway', bottleneck: 'Reefer capacity, east–west corridor fuel, regional trucking' },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">WHO Point-of-Use Water Safety Estimator (Item 89)</h3>
            <p className="text-xs text-[#8B949E] mt-0.5">Educational guidance for unscented 5.25%–6% household bleach</p>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <label htmlFor="water-liters" className="text-[#C9D1D9]">Water volume to treat (liters)</label>
              <span className="font-mono tabular-nums text-white">{liters} L</span>
            </div>
            <input id="water-liters" type="range" min={1} max={100} value={liters} onChange={(e) => setLiters(Number(e.target.value))} className="w-full accent-sky-500 cursor-pointer" />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#C9D1D9] cursor-pointer">
            <input type="checkbox" checked={turbid} onChange={(e) => setTurbid(e.target.checked)} className="accent-sky-500" />
            <span>Water is cloudy / turbid (pre-filter through clean cloth first)</span>
          </label>
          <div className="border-t border-[#21262D] pt-3 grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-[#8B949E]">Bleach dose (~5.25%–6%)</p>
              <p className="text-lg font-semibold tabular-nums text-sky-400">{totalDrops} drops (~{totalMl} mL)</p>
            </div>
            <div>
              <p className="text-[#8B949E]">Mandatory contact time</p>
              <p className="text-lg font-semibold tabular-nums text-emerald-400">30 minutes</p>
            </div>
          </div>
          <p className="text-[11px] text-[#6E7681]">Alternative: rolling boil for at least 1 minute when safe cooking fuel is available. Separate drinking containers from washing water.</p>
        </div>

        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 flex flex-col">
          <h3 className="text-sm font-semibold text-slate-100">Historical Florida Straits Surge Precedents (Item 81)</h3>
          <p className="text-xs text-[#8B949E] mt-0.5 mb-3">Scale comparison for USCG District Seven SAR capacity planning</p>
          <div className="h-52 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={migrationData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
                <XAxis dataKey="event" tick={{ fill: '#8B949E', fontSize: 12 }} />
                <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k`} tick={{ fill: '#8B949E', fontSize: 11 }} />
                <Tooltip formatter={(v: number) => [v.toLocaleString(), 'Persons']} contentStyle={{ backgroundColor: '#161B22', border: '1px solid #30363D', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={72}>
                  {migrationData.map((d) => <Cell key={d.event} fill={d.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <WarSection title="Commercial Port Intake & Bottleneck Matrix (Item 85)">
        <WarDataTable
          columns={[
            { key: 'port', label: 'Port' },
            { key: 'role', label: 'Primary Role' },
            { key: 'bottleneck', label: 'Real-World Clearance Bottlenecks' },
          ]}
          rows={ports.map((p) => ({
            port: <span className="font-semibold text-slate-100 whitespace-nowrap">{p.port}</span>,
            role: p.role,
            bottleneck: p.bottleneck,
          }))}
        />
      </WarSection>
    </div>
  );
};

// Paper 10 — Currency Regime Comparator & DDR Reconstruction Planner
export const Paper10App: React.FC = () => {
  const [participants, setParticipants] = useState(50000);
  const [monthlyStipend, setMonthlyStipend] = useState(250);
  const [months, setMonths] = useState(9);

  const ddrTotal = participants * monthlyStipend * months;

  const regimes = [
    { regime: 'Full Dollarization', example: 'Ecuador, El Salvador', pros: 'Instant credibility; crushes hyperinflation; eliminates FX spread.', cons: 'Loses independent monetary policy; requires USD reserves to redeem base money & deposits.' },
    { regime: 'Currency Board', example: 'Estonia, Bulgaria', pros: 'Anchors peso 1:1 to USD/EUR with strict statutory reserve discipline.', cons: 'Rigid during external shocks; demands tight fiscal balance & central-bank independence.' },
    { regime: 'Floating / Managed Peso', example: 'Post-transition peers', pros: 'Retains monetary flexibility & domestic shock absorption.', cons: 'Slowest to rebuild trust after hyperinflation; requires IMF/multilateral backing.' },
  ];

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'Illustrative DDR Program Budget', value: `$${(ddrTotal / 1e6).toFixed(1)}M`, note: `${participants.toLocaleString()} × $${monthlyStipend}/mo × ${months} mos`, tone: 'positive' },
          { label: 'Food Recovery Target', value: '180–360 d', note: '1–2 planting cycles post-reform' },
          { label: 'Election Target Window', value: '12–18 mos', note: 'Independent multi-partisan commission' },
          { label: 'Archive Model', value: 'BStU (Stasi)', note: 'Sealing + SHA-256 + victim access' },
        ]}
      />

      <WarSection title="Currency Regime Trade-Off Matrix (Item 93)">
        <WarDataTable
          columns={[
            { key: 'regime', label: 'Monetary Regime' },
            { key: 'example', label: 'Comparative Cases' },
            { key: 'pros', label: 'Strengths' },
            { key: 'cons', label: 'Constraints / Prerequisites' },
          ]}
          rows={regimes.map((r) => ({
            regime: <span className="font-semibold text-slate-100 whitespace-nowrap">{r.regime}</span>,
            example: r.example,
            pros: <span className="text-emerald-300/90">{r.pros}</span>,
            cons: <span className="text-amber-200/90">{r.cons}</span>,
          }))}
        />
      </WarSection>

      <WarSection title="Audited DDR Severance & Bridge-Stipend Budgeter (Item 91)">
        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: 'Eligible vetted personnel', val: participants, set: setParticipants, min: 5000, max: 150000, step: 5000, fmt: (v: number) => v.toLocaleString() },
            { label: 'Monthly bridge stipend (USD)', val: monthlyStipend, set: setMonthlyStipend, min: 100, max: 600, step: 25, fmt: (v: number) => `$${v}` },
            { label: 'Duration (months)', val: months, set: setMonths, min: 6, max: 18, step: 1, fmt: (v: number) => `${v} mos` },
          ].map((c) => (
            <div key={c.label} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#C9D1D9]">{c.label}</span>
                <span className="font-mono tabular-nums text-white">{c.fmt(c.val)}</span>
              </div>
              <input type="range" min={c.min} max={c.max} step={c.step} value={c.val} onChange={(e) => c.set(Number(e.target.value))} className="w-full accent-emerald-500 cursor-pointer" />
            </div>
          ))}
        </div>
      </WarSection>

      <WarSection title="Stasi-Model Archival & Anti-Asset-Stripping Checklist (Items 97 & 100)">
        <WarChecklist
          storageKey="war_10_stabilization"
          items={[
            { id: 's1', title: 'Seal MININT/State Security records under civilian custody', detail: 'Prevents destruction, selective leaks, or blackmail while preserving legal history.' },
            { id: 's2', title: 'SHA-256 inventory every archived box/file batch', detail: 'Detects silent post-seizure alteration; enforce privacy redactions for innocent third parties.' },
            { id: 's3', title: 'Place strategic state assets in Santiago-Principles SWF', detail: 'Competitive auctions, minimum reserves, anti-monopoly caps, audited annually.' },
            { id: 's4', title: 'End mandatory Acopio quotas & secure farm titles', detail: 'Enable private fertilizer, seed, and irrigation imports for 180–360 day harvest lift.' },
          ]}
        />
      </WarSection>
    </div>
  );
};
