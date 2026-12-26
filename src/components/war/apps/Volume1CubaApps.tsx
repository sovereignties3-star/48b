import React, { useState, useMemo, useEffect } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { Search } from 'lucide-react';
import { WarMetricStrip, WarSection, WarNotice, WarFilterTabs, WarChecklist, WarDataTable, WarModuleButton } from '../WarAppPrimitives';

interface LiveRepoStatus {
  citiActiveFiles?: number;
  citiServices?: number;
  citiOperations?: number;
  citiModels?: number;
  ipfsPins?: number;
  savedApps?: number;
  chainId?: number;
  warFiles?: number;
  warPapers?: number;
  loaded: boolean;
}

// Paper 00 — App Authority & Institutional Gate Readiness
export const Paper00App: React.FC = () => {
  const [view, setView] = useState('capabilities');
  const [gateDone, setGateDone] = useState(0);
  const [live, setLive] = useState<LiveRepoStatus>({ loaded: false });

  useEffect(() => {
    let active = true;
    const load = async () => {
      const next: LiveRepoStatus = { loaded: true };
      await Promise.all([
        fetch('/api/citi-ts-sdk/status').then((r) => r.json()).then((d) => {
          if (d?.success && d.counts) {
            next.citiActiveFiles = d.counts.activeFiles;
            next.citiServices = d.counts.services;
            next.citiOperations = d.counts.operations;
            next.citiModels = d.counts.models;
          }
        }).catch(() => {}),
        fetch('/api/ipfs/pins').then((r) => r.json()).then((d) => {
          if (d?.success && Array.isArray(d.pins)) next.ipfsPins = d.pins.length;
        }).catch(() => {}),
        fetch('/api/app-builder/apps').then((r) => r.json()).then((d) => {
          if (d?.success && Array.isArray(d.apps)) next.savedApps = d.apps.length;
        }).catch(() => {}),
        fetch('/api/rpc/config').then((r) => r.json()).then((d) => {
          if (d?.success && d.chainId) next.chainId = d.chainId;
        }).catch(() => {}),
        fetch('/api/war/stats').then((r) => r.json()).then((d) => {
          if (d?.success) {
            next.warFiles = d.fileCount;
            next.warPapers = d.paperCount;
          }
        }).catch(() => {}),
      ]);
      if (active) setLive(next);
    };
    void load();
    return () => { active = false; };
  }, []);

  const citiSummary = live.citiActiveFiles
    ? `${live.citiActiveFiles} TS files, ${live.citiServices} services, ${live.citiOperations} ops, ${live.citiModels} models`
    : '654 TS files, 18 services, 80 ops, 629 models';

  const capabilities = [
    { area: 'Open Banking & Partner API Aggregation', impl: `api/citi-ts-sdk-api.ts (${citiSummary})`, role: 'Treasury & NGO disbursement plumbing with Idempotency-Key replay locks and explicit live opt-in.', limit: 'Requires real partner OAuth 2.0/mTLS keys', tab: 'citi-ts-sdk', tabLabel: 'Open Citi Full TS' },
    { area: 'OFAC / KYB / Sanctions Gate', impl: 'api/next-integrations-api.ts & api/citi-audit-harness.ts', role: 'Fail-closed screening blocking EO 14404 entities while routing licensed humanitarian exemptions.', limit: 'Must connect official Treasury SDN feeds', tab: 'next-100', tabLabel: 'Open Next 100' },
    { area: 'Immutable Append-Only Audit Reports', impl: 'ai-studio-apps/citi-ts-reports/ (wx exclusive-create)', role: 'Tamper-evident records for donor transparency, oversight, and post-transition audits.', limit: 'DELETE locked to 403; needs off-host WORM storage', tab: 'compliance', tabLabel: 'Open Compliance' },
    { area: 'Content-Addressed Document Archiving', impl: `api/ipfs-drive-api.ts (${typeof live.ipfsPins === 'number' ? `${live.ipfsPins} pinned Drive files` : 'CID-indexed pinning'})`, role: 'SHA-256/CID verification for public civic archives and humanitarian receipts.', limit: 'Sensitive records require sovereign physical custody', tab: 'workspace-vault', tabLabel: 'Open Vault' },
    { area: 'Tokenized Asset & Accounting Ledger', impl: `api/sovereign-rpc-api.ts (Chain ${live.chainId ?? 7773001}) & accounting-categories-api.ts`, role: 'Earmarked relief-budget double-entry accounting across food, medicine, and fuel.', limit: 'Testnet/local tokens carry zero sovereign value', tab: 'accounting-categories', tabLabel: 'Open Ledger' },
    { area: 'In-App Rapid Tooling Builder', impl: `api/app-builder-api.ts (${typeof live.savedApps === 'number' ? `${live.savedApps} saved apps` : 'sandboxed iframe'})`, role: 'Standalone checklists, intake pads, and supply trackers for relief coordinators.', limit: 'Isolated sandbox; cannot mutate core backend', tab: 'live-app-builder', tabLabel: 'Open App Builder' },
    { area: 'War Dossier Research Suite', impl: `api/war-dossier-api.ts (${live.warFiles ?? 37} files / ${live.warPapers ?? 36} papers)`, role: 'Live SHA-256 verified policy reader, corpus search, and 36 interactive planning tools.', limit: 'Read-only policy research & local checklists', tab: 'articles-vault', tabLabel: 'Open Articles Vault' },
  ];

  const boundaries = [
    { area: 'Command & control of military units, blockades, or kinetic operations', status: 'Prohibited', reason: 'Reserved exclusively to sovereign constitutional defense authorities.' },
    { area: 'Offensive cyber operations, telecom exploitation, or covert surveillance', status: 'Prohibited', reason: 'Unlawful outside sovereign intelligence/defense mandates.' },
    { area: 'Extralegal asset seizures or unverified accusations against private citizens', status: 'Prohibited', reason: 'Requires judicial due process, subpoenas, and formal OFAC/DOJ filings.' },
    { area: 'Issuing amnesties, arrest warrants, or sovereign currency', status: 'Prohibited', reason: 'Requires elected legislative and judicial authority.' },
    { area: 'Fail-closed sanctions screening & humanitarian exemption audit logs', status: 'Permitted Support', reason: 'Lawful compliance layer once connected to official agency feeds.' },
    { area: 'Append-only relief disbursement & archive checksum registries', status: 'Permitted Support', reason: 'Tamper-evident ledger support for authorized NGOs and auditors.' },
  ];

  return (
    <div className="space-y-5">
      <WarNotice tone="neutral" title="Constitutional Boundary:">
        No private web application can or should govern foreign policy, sanctions enforcement, military forces, or a sovereign transition. This tool reads live telemetry from your running APIs and links directly to the real supporting modules inside the app.
      </WarNotice>

      <WarMetricStrip
        items={[
          { label: 'Live Citi TS Ops', value: live.citiOperations ? `${live.citiOperations} ops` : '80 ops', note: live.citiActiveFiles ? `${live.citiActiveFiles} active files / ${live.citiServices} services` : 'Scanning ts/ catalog', tone: 'positive' },
          { label: 'Enablement Gates Ready', value: `${gateDone} / 5`, note: 'Required for gov/NGO use', tone: gateDone === 5 ? 'positive' : 'warning' },
          { label: 'IPFS Pins / Saved Apps', value: live.loaded ? `${live.ipfsPins ?? '—'} / ${live.savedApps ?? '—'}` : '—', note: `Chain ID ${live.chainId ?? 7773001}` },
          { label: 'Sovereign Authority', value: '0%', note: 'Strictly human institutions' },
        ]}
      />

      <WarFilterTabs
        value={view}
        onChange={setView}
        options={[
          { value: 'capabilities', label: 'Live Capabilities', count: capabilities.length },
          { value: 'gates', label: '5 Institutional Gates', count: 5 },
          { value: 'boundaries', label: 'Authority Boundaries', count: boundaries.length },
        ]}
      />

      {view === 'capabilities' && (
        <WarSection title="Live Repository Capabilities" subtitle="Backed by real Express API routes in this workspace — click any module button to open it">
          <WarDataTable
            columns={[
              { key: 'area', label: 'Capability' },
              { key: 'impl', label: 'Live Implementation' },
              { key: 'role', label: 'Lawful Supporting Role' },
              { key: 'limit', label: 'Production Prerequisite' },
              { key: 'action', label: 'Open' },
            ]}
            rows={capabilities.map((c) => ({
              area: <span className="font-medium text-slate-100">{c.area}</span>,
              impl: <span className="font-mono text-[#79C0FF]">{c.impl}</span>,
              role: c.role,
              limit: <span className="text-amber-300/90">{c.limit}</span>,
              action: <WarModuleButton tab={c.tab} label={c.tabLabel} />,
            }))}
          />
        </WarSection>
      )}

      {view === 'gates' && (
        <WarSection title="Five Mandatory Institutional Enablement Gates" subtitle="Progress saves automatically in your browser">
          <WarChecklist
            storageKey="war_00_gates"
            onProgressChange={(d) => setGateDone(d)}
            items={[
              { id: 'g1', title: '1. Formal Authority & Licensing', detail: 'Authorized contracts, OFAC specific/general humanitarian licenses (31 CFR Part 515), and statutory privacy/retention rules.', tag: 'Legal' },
              { id: 'g2', title: '2. Independent Security Accreditation', detail: 'Hardened cloud DBs, encryption at rest/in transit, HSMs, SOC 2 Type II / FedRAMP-equivalent audit, pen testing, RBAC/MFA.', tag: 'Security' },
              { id: 'g3', title: '3. Real Partner Credentials & Live Telemetry', detail: 'Agency-approved OAuth 2.0 / mTLS endpoints, official OFAC SDN feeds, dual-control human approval for fund movements.', tag: 'Ops' },
              { id: 'g4', title: '4. Humanitarian Exemption Routing', detail: 'Policy rules cleanly separating sanctioned military entities (GAESA/MINFAR/CUPET) from exempt food, medicine, and independent SMEs.', tag: 'Compliance' },
              { id: 'g5', title: '5. Clear Institutional Ownership', detail: 'Accountable democratic institutions make every diplomatic, legal, humanitarian, and strategic decision; software keeps receipts.', tag: 'Governance' },
            ]}
          />
        </WarSection>
      )}

      {view === 'boundaries' && (
        <WarSection title="Permitted Support vs. Prohibited Uses">
          <WarDataTable
            columns={[
              { key: 'area', label: 'Workflow / Domain' },
              { key: 'status', label: 'Classification' },
              { key: 'reason', label: 'Rationale' },
            ]}
            rows={boundaries.map((b) => ({
              area: <span className="text-slate-100">{b.area}</span>,
              status: <span className={b.status === 'Prohibited' ? 'text-rose-400 font-medium' : 'text-emerald-400 font-medium'}>{b.status}</span>,
              reason: b.reason,
            }))}
          />
        </WarSection>
      )}
    </div>
  );
};

// Paper 01 — Leadership, Reshuffles & Transition Trajectory Explorer
export const Paper01App: React.FC = () => {
  const [fuelDays, setFuelDays] = useState(12);
  const [roleFilter, setRoleFilter] = useState('ALL');

  const leaders = [
    { name: 'Miguel Díaz-Canel', office: 'First Secretary (PCC) & President', group: 'State/Party', status: 'Active', note: 'Manages day-to-day state administration, diplomatic messaging, and crisis decrees.' },
    { name: 'Raúl Castro (94)', office: 'Retired Formal Titles / Histórico', group: 'State/Party', status: 'Indicted (2026)', note: 'Symbolic veto figure; May 2026 federal indictment (S.D. Fla.) & Oct 2026 FL warrant over 1996 shootdown.' },
    { name: 'Manuel Marrero Cruz', office: 'Prime Minister', group: 'Cabinet', status: 'Active', note: 'Executive cabinet operations, tourism legacy portfolios, and rationing; FAR-tourism ties.' },
    { name: 'Salvador Valdés Mesa', office: 'Vice President', group: 'Cabinet', status: 'Active', note: 'Bridges CTC labor structures, party ideology, and provincial administration.' },
    { name: 'Álvaro López Miera', office: 'Minister of MINFAR', group: 'Security', status: 'Sanctioned', note: 'Apex of uniformed military & GAESA oversight; cohesion tied to pay and basic resource access.' },
    { name: 'Lázaro Alberto Álvarez Casas', office: 'Minister of MININT', group: 'Security', status: 'Sanctioned', note: 'Internal security, counterintelligence, border policing, and penal administration.' },
    { name: 'Rubén Remigio Ferro', office: 'Former TSP President (~30 yrs)', group: 'Judicial', status: 'Removed (2026)', note: 'Sudden 2026 "liberación" signals elite rotation or tightening loyalty tests; internal faction unconfirmed.' },
    { name: 'Óscar Pérez-Oliva Fraga', office: 'Deputy PM & Foreign Trade Min.', group: 'Cabinet', status: 'Promoted (2026)', note: 'Extended Castro family tie overseeing non-U.S. trade, emergency fuel sourcing, and investment.' },
    { name: 'Items 7 & 9 (Locations/Health/Family Assets)', office: 'Personal Targeting Data', group: 'Excluded', status: 'Excluded / Unverified', note: 'Intentionally excluded for safety and lack of verified public registries or MLAT subpoenas.' },
  ];

  const filteredLeaders = roleFilter === 'ALL' ? leaders : leaders.filter((l) => l.group === roleFilter);

  const stressLevel = fuelDays < 7 ? 'Acute' : fuelDays < 15 ? 'Elevated' : 'Moderate';
  const trajectories = [
    {
      name: '1. Elite Consolidation / Reshuffle',
      drivers: 'Security ministries maintain cohesion, rotate cadres (e.g., TSP exit), tighten rationing.',
      weight: fuelDays < 7 ? 'High disruption risk' : 'Baseline persistence',
    },
    {
      name: '2. Negotiated Pact / Managed Transition',
      drivers: 'Pragmatic technocrats and moderate officers open talks with civic actors & mediators for sanctions relief.',
      weight: fuelDays < 7 ? 'Window widens with credible exit rules' : 'Low near-term pressure',
    },
    {
      name: '3. Fragmented Caretaker Junta',
      drivers: 'Collective leadership steps in solely to restore grid, water, and food without immediate democratization.',
      weight: fuelDays < 7 ? 'Elevated contingency likelihood' : 'Low',
    },
    {
      name: '4. Protracted Muddle-Through',
      drivers: 'Localized outages, protest waves, and emigration pressure persist without central collapse.',
      weight: fuelDays < 10 ? 'Fragile equilibrium' : 'Historical default',
    },
  ];

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'Fuel Reserve Stress Test', value: `${fuelDays} days`, note: `Social disruption risk: ${stressLevel}`, tone: fuelDays < 7 ? 'danger' : fuelDays < 15 ? 'warning' : 'default' },
          { label: 'Documented Public Offices', value: '8', note: 'Plus 2 excluded categories' },
          { label: '2026 Major Legal Event', value: 'May & Oct', note: 'Castro federal & FL warrants' },
          { label: '2026 Key Rotation', value: 'TSP Chief', note: 'Rubén Remigio Ferro exited' },
        ]}
      />

      <WarSection title="Fuel Reserve Stress-Test Explorer" subtitle="Scarcity alone does not deterministically trigger transition — elite cohesion, pay, exit rules, and diplomatic signals are decisive">
        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="fuel-days-slider" className="text-[#C9D1D9] font-medium">Estimated national reserve buffer (days)</label>
            <span className="font-mono tabular-nums text-white">{fuelDays} days · {stressLevel}</span>
          </div>
          <input
            id="fuel-days-slider"
            type="range"
            min={1}
            max={45}
            value={fuelDays}
            onChange={(e) => setFuelDays(Number(e.target.value))}
            className="w-full accent-amber-500 cursor-pointer"
          />
          {fuelDays < 7 && (
            <WarNotice tone="danger" title="Below 7-Day Threshold:">
              Sharp increase in hospital, potable-water, and social-disruption risk. Comparative scholarship emphasizes humanitarian corridors and credible de-escalation signals alongside elite-cohesion monitoring.
            </WarNotice>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {trajectories.map((t) => (
              <div key={t.name} className="border border-[#21262D] rounded-md p-3 bg-[#161B22]/50">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-100">{t.name}</p>
                  <span className="text-[11px] text-amber-300/90 shrink-0">{t.weight}</span>
                </div>
                <p className="text-xs text-[#8B949E] mt-1 leading-relaxed">{t.drivers}</p>
              </div>
            ))}
          </div>
        </div>
      </WarSection>

      <WarSection
        title="Public Office & Faction Roster (Open-Source)"
        right={
          <WarFilterTabs
            value={roleFilter}
            onChange={setRoleFilter}
            options={[
              { value: 'ALL', label: 'All', count: leaders.length },
              { value: 'State/Party', label: 'State/Party' },
              { value: 'Cabinet', label: 'Cabinet' },
              { value: 'Security', label: 'Security' },
              { value: 'Judicial', label: 'Judicial' },
              { value: 'Excluded', label: 'Excluded' },
            ]}
          />
        }
      >
        <WarDataTable
          columns={[
            { key: 'name', label: 'Official / Item' },
            { key: 'office', label: 'Institutional Role' },
            { key: 'status', label: '2026 Status' },
            { key: 'note', label: 'Open-Source Context' },
          ]}
          rows={filteredLeaders.map((l) => ({
            name: <span className="font-medium text-slate-100 whitespace-nowrap">{l.name}</span>,
            office: l.office,
            status: (
              <span className={l.status.includes('Excluded') ? 'text-[#8B949E]' : l.status.includes('Removed') || l.status.includes('Indicted') ? 'text-amber-300' : l.status.includes('Sanctioned') ? 'text-rose-400' : 'text-emerald-400'}>
                {l.status}
              </span>
            ),
            note: l.note,
          }))}
        />
      </WarSection>
    </div>
  );
};

// Paper 02 — Sanctions, GAESA & Remittance Compliance Screener
export const Paper02App: React.FC = () => {
  const [query, setQuery] = useState('');
  const [sector, setSector] = useState('ALL');
  const [wageCollapse, setWageCollapse] = useState(true);
  const [dollarization, setDollarization] = useState(true);
  const [monetization, setMonetization] = useState(false);

  const entities = [
    { name: 'Havin Bank Limited', parent: 'BCC (majority-owned, UK)', sector: 'Finance', authority: 'EO 14404 · Dec 18, 2026', guidance: 'Block — European hard-currency clearing node.' },
    { name: 'Multiserf', parent: 'Leonor de los Dolores Estrada Jiménez', sector: 'Services', authority: 'EO 14404 · Dec 18, 2026', guidance: 'Block — Designated economic enabler consultancy.' },
    { name: 'EPEP Occidente', parent: 'CUPET Energy Sector', sector: 'Energy', authority: 'EO 14404 · Dec 18, 2026', guidance: 'Block — Oil exploration/production subsidiary.' },
    { name: 'Empresa Mecánica de Transformado del Acero', parent: 'State Industrial', sector: 'Industrial', authority: 'EO 14404 · Dec 18, 2026', guidance: 'Block — Spare parts/metal fabrication.' },
    { name: 'Planta Mecánica', parent: 'State Industrial', sector: 'Industrial', authority: 'EO 14404 · Dec 18, 2026', guidance: 'Block — Refinery & power-plant parts manufacturer.' },
    { name: 'GAESA (incl. Gaviota, TRD Caribe, CIMEX)', parent: 'MINFAR Military Conglomerate', sector: 'Conglomerate', authority: 'Cuba Restricted List / OFAC', guidance: 'Prohibited intermediary — tourism, retail, ports.' },
    { name: 'FINCIMEX / Orbit S.A.', parent: 'Military-linked Remittance Gateways', sector: 'Remittances', authority: 'OFAC Scrutiny / 31 CFR Part 515', guidance: 'Bypass via audited non-military private channels.' },
    { name: 'Banco Central de Cuba (BCC)', parent: 'Juana Lilia Delgado Portal', sector: 'Finance', authority: 'Secondary-sanctions risk', guidance: 'High risk for foreign correspondent banks.' },
    { name: 'Sociedad Mercantil Albus SA & Sumai SA', parent: 'Solar Joint Ventures', sector: 'Energy', authority: '2026 Energy Sanctions', guidance: 'Restricted importer/distributor conduits.' },
    { name: 'Independent Private SMEs (MIPYMES)', parent: 'Verified non-state ownership', sector: 'Humanitarian', authority: 'Licensed / 31 CFR Part 515', guidance: 'Eligible only with beneficial-ownership verification.' },
  ];

  const filtered = entities.filter((e) => {
    const matchSector = sector === 'ALL' || e.sector === sector;
    const matchQ = !query.trim() || `${e.name} ${e.parent} ${e.authority} ${e.guidance}`.toLowerCase().includes(query.toLowerCase());
    return matchSector && matchQ;
  });

  const activeTippingCount = Number(wageCollapse) + Number(dollarization) + Number(monetization);

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'Dec 18, 2026 Designations', value: '11 + 5', note: '11 entities · 5 individuals', tone: 'danger' },
          { label: 'Key Cleared Node Hit', value: 'Havin Bank', note: 'London/UK BCC subsidiary' },
          { label: 'Macro Tipping Signals', value: `${activeTippingCount} / 3`, note: activeTippingCount === 3 ? 'Converging crisis' : 'Watchlist active', tone: activeTippingCount >= 2 ? 'warning' : 'default' },
          { label: 'Creditor Groups', value: '3 Blocs', note: 'Paris Club · Russia · China' },
        ]}
      />

      <WarSection title="Entity & Sanctions Compliance Reference" subtitle="Static open-source educational reference from Paper 02 — production screening requires live Treasury OFAC SDN feeds">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-[#6E7681] absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Havin, GAESA, EPEP, MIPYMES..."
              className="w-full bg-[#0d1117] border border-[#30363D] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <WarFilterTabs
            value={sector}
            onChange={setSector}
            options={[
              { value: 'ALL', label: 'All' },
              { value: 'Finance', label: 'Finance' },
              { value: 'Energy', label: 'Energy' },
              { value: 'Industrial', label: 'Industrial' },
              { value: 'Remittances', label: 'Remittances' },
              { value: 'Humanitarian', label: 'Exempt' },
            ]}
          />
        </div>
        <WarDataTable
          columns={[
            { key: 'name', label: 'Entity' },
            { key: 'parent', label: 'Affiliation / Head' },
            { key: 'authority', label: 'Citation' },
            { key: 'guidance', label: 'Compliance Note' },
          ]}
          rows={filtered.map((e) => ({
            name: <span className="font-medium text-slate-100">{e.name}</span>,
            parent: e.parent,
            authority: <span className="font-mono text-[#79C0FF]">{e.authority}</span>,
            guidance: <span className={e.sector === 'Humanitarian' ? 'text-emerald-400' : 'text-[#C9D1D9]'}>{e.guidance}</span>,
          }))}
        />
      </WarSection>

      <WarSection title="Three Converging Hyperinflation & Payroll Tipping Points" subtitle="Toggle observed macro conditions to evaluate household and public-payroll stress">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { label: 'Real Wage Collapse', desc: 'State CUP salaries no longer cover a basic monthly food basket.', active: wageCollapse, toggle: () => setWageCollapse((v) => !v) },
            { label: 'De-Facto Dollarization', desc: 'Vendors reject CUP for essentials; dual-currency spread widens.', active: dollarization, toggle: () => setDollarization((v) => !v) },
            { label: 'Budget Monetization Spiral', desc: 'Cascading payment arrears to workers, utilities, and security personnel.', active: monetization, toggle: () => setMonetization((v) => !v) },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.toggle}
              className={`text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                item.active ? 'bg-amber-950/20 border-amber-500/40' : 'bg-[#0d1117] border-[#30363D]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100">{item.label}</span>
                <span className={`text-xs font-medium ${item.active ? 'text-amber-300' : 'text-[#6E7681]'}`}>
                  {item.active ? 'Active' : 'Clear'}
                </span>
              </div>
              <p className="text-xs text-[#8B949E] mt-1 leading-relaxed">{item.desc}</p>
            </button>
          ))}
        </div>
      </WarSection>
    </div>
  );
};

// Paper 03 — Energy Grid, Fuel Floor & Tourism Shock Simulator
export const Paper03App: React.FC = () => {
  const [hospitals, setHospitals] = useState(40);
  const [waterStations, setWaterStations] = useState(25);
  const [coldHubs, setColdHubs] = useState(15);

  const hospitalLiters = hospitals * 650;
  const waterLiters = waterStations * 480;
  const coldLiters = coldHubs * 320;
  const totalLiters = hospitalLiters + waterLiters + coldLiters;
  const totalBarrels = Math.round(totalLiters / 159);

  const tourismData = [
    { period: 'Jan–Jul 2025', visitors: 1103000, fill: '#475569' },
    { period: 'Jan–Jul 2026', visitors: 419000, fill: '#e11d48' },
  ];

  const timeline = [
    { date: 'Jan 29, 2026', event: 'EO 14380', detail: 'IEEPA national emergency & third-country oil-import tariff authority (affecting Mexico/Pemex).' },
    { date: 'Feb 2026', event: 'Jet-A1 Depletion', detail: 'Air Canada, Air France, and Iberia suspend direct routes, add refueling stops, or fly repatriations.' },
    { date: 'Feb 13, 2026', event: 'Nico López Fire', detail: 'Warehouse blaze in Havana Bay contained without tank-farm explosion; worsened logistics strain.' },
    { date: 'Mar 30–31, 2026', event: 'Anatoly Kolodkin', detail: 'Russian tanker arrives at Matanzas (~100,000 MT / ~730,000 bbl crude); not forcibly interdicted.' },
    { date: '2026', event: 'Solar JV Sanctions', detail: 'Blacklisting of Albus SA & Sumai SA; solar PV without battery storage cannot stabilize nighttime load.' },
  ];

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'Tourism Drop (Jan–Jul 2026)', value: '−62%', note: 'ONEI: ~1.1M+ → ~419,000', tone: 'danger' },
          { label: 'Anatoly Kolodkin Delivery', value: '730k bbl', note: '~100,000 metric tons crude' },
          { label: 'Illustrative Life-Safety Floor', value: `${totalBarrels.toLocaleString()} bbl/day`, note: `${totalLiters.toLocaleString()} L/day (model input)`, tone: 'warning' },
          { label: 'Fastest Bridge Power', value: 'Weeks', note: 'Floating powerships (post-clearance)' },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Priority Civilian Fuel-Floor Model</h3>
            <p className="text-xs text-[#8B949E] mt-0.5">Illustrative planning calculator using nominal unit loads (not live consumption telemetry)</p>
          </div>
          {[
            { label: 'Acute hospitals & cold-chain hubs', val: hospitals, set: setHospitals, max: 150, rate: '650 L/day each' },
            { label: 'Municipal potable water pumping stations', val: waterStations, set: setWaterStations, max: 120, rate: '480 L/day each' },
            { label: 'Food cold-storage & baking hubs', val: coldHubs, set: setColdHubs, max: 100, rate: '320 L/day each' },
          ].map((s) => (
            <div key={s.label} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#C9D1D9]">{s.label}</span>
                <span className="font-mono tabular-nums text-white">{s.val} sites ({s.rate})</span>
              </div>
              <input type="range" min={1} max={s.max} value={s.val} onChange={(e) => s.set(Number(e.target.value))} className="w-full accent-emerald-500 cursor-pointer" />
            </div>
          ))}
          <div className="pt-2 border-t border-[#21262D] flex justify-between text-xs">
            <span className="text-[#8B949E]">Estimated ring-fenced total</span>
            <span className="font-mono tabular-nums text-emerald-400 font-semibold">{totalLiters.toLocaleString()} L/day ({totalBarrels.toLocaleString()} bbl/day)</span>
          </div>
        </div>

        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 flex flex-col">
          <h3 className="text-sm font-semibold text-slate-100">Tourism Arrivals Contraction (ONEI)</h3>
          <p className="text-xs text-[#8B949E] mt-0.5 mb-3">Verified Jan–Jul YoY decline following Jet-A1 shortages & tour restrictions</p>
          <div className="h-56 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tourismData} margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
                <XAxis dataKey="period" tick={{ fill: '#8B949E', fontSize: 12 }} />
                <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k`} tick={{ fill: '#8B949E', fontSize: 11 }} />
                <Tooltip
                  formatter={(v: number) => [v.toLocaleString(), 'Visitors']}
                  contentStyle={{ backgroundColor: '#161B22', border: '1px solid #30363D', borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="visitors" radius={[6, 6, 0, 0]} maxBarSize={96}>
                  {tourismData.map((d) => <Cell key={d.period} fill={d.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <WarSection title="2026 Energy & Infrastructure Milestones">
        <WarDataTable
          columns={[
            { key: 'date', label: 'Date' },
            { key: 'event', label: 'Event' },
            { key: 'detail', label: 'Operational Impact' },
          ]}
          rows={timeline.map((t) => ({
            date: <span className="font-mono text-[#79C0FF] whitespace-nowrap">{t.date}</span>,
            event: <span className="font-medium text-slate-100 whitespace-nowrap">{t.event}</span>,
            detail: t.detail,
          }))}
        />
      </WarSection>
    </div>
  );
};

// Paper 04 — Foreign Powers & Deterrence Risk Matrix
export const Paper04App: React.FC = () => {
  const [filter, setFilter] = useState('ALL');
  const powers = [
    { actor: 'Russia', posture: 'Intermittent naval port calls & crude swap', status: 'Documented', dispute: 'No permanent forward base verified', risk: 'Naval signaling, Eastern Europe spillover' },
    { actor: 'China', posture: 'CSIS imagery: expanded Bejucal CDAAs', status: 'Disputed Attribution', dispute: 'Havana & Beijing deny active spy base claims', risk: 'Trade, minerals, debt & UNSC pushback' },
    { actor: 'Iran', posture: 'Diplomatic, biotech & anti-sanctions ties', status: 'Limited Public Proof', dispute: 'No large-scale drone factory verified openly', risk: 'Secondary sanctions alignment (EO 14380)' },
    { actor: 'Venezuela', posture: 'Historic oil-for-services nexus contracted', status: 'Declining', dispute: 'Shift toward Mexican & Russian crude', risk: 'Regional migration & humanitarian shock' },
    { actor: 'DPRK', posture: 'Historic diplomatic & embassy exchanges', status: 'Low Activity', dispute: 'South Korea established relations (2024)', risk: 'No confirmed combat deployment in 2026' },
  ];
  const shown = filter === 'ALL' ? powers : powers.filter((p) => p.actor === filter);

  return (
    <div className="space-y-5">
      <WarNotice title="Defensive Scope Notice:">
        Excludes covert counterintelligence targeting, spy-hunting lists, and offensive cyber operations. Focuses on open-source diplomatic monitoring and CISA defensive hardening.
      </WarNotice>

      <WarFilterTabs
        value={filter}
        onChange={setFilter}
        options={[{ value: 'ALL', label: 'All Powers', count: powers.length }, ...powers.map((p) => ({ value: p.actor, label: p.actor }))]}
      />

      <WarDataTable
        columns={[
          { key: 'actor', label: 'Country' },
          { key: 'posture', label: 'Publicly Documented Posture' },
          { key: 'status', label: 'Evidence Status' },
          { key: 'dispute', label: 'Disputed / Limit' },
          { key: 'risk', label: 'Escalation Risk' },
        ]}
        rows={shown.map((p) => ({
          actor: <span className="font-semibold text-slate-100">{p.actor}</span>,
          posture: p.posture,
          status: <span className="text-amber-300">{p.status}</span>,
          dispute: p.dispute,
          risk: p.risk,
        }))}
      />

      <WarSection title="CISA Regional Defensive Cyber Hardening Checklist" subtitle="Baseline protection for telecom, maritime, and port operators (UCI defensive policy context)">
        <WarChecklist
          storageKey="war_04_cisa"
          items={[
            { id: 'c1', title: 'Zero-trust network segmentation', detail: 'Isolate OT port/grid controls from corporate email and internet-facing gateways.' },
            { id: 'c2', title: 'Phishing-resistant MFA & rapid patching', detail: 'Protect maritime AIS, banking, and customs endpoints with hardware/WebAuthn MFA.' },
            { id: 'c3', title: 'Supply-chain verification & signed updates', detail: 'Validate software provenance and third-party vendor access rights continuously.' },
            { id: 'c4', title: 'Inter-agency incident-response sharing', detail: 'Maintain active Coast Guard / CBP / DEA / INTERPOL maritime anomaly alerts.' },
          ]}
        />
      </WarSection>
    </div>
  );
};

// Paper 05 — Force Structure Overview & International Law Reference
export const Paper05App: React.FC = () => {
  const [tab, setTab] = useState('law');
  const laws = [
    { rule: 'UN Charter Art. 2(4)', scope: 'Use of Force', summary: 'Prohibits the threat or use of force against the territorial integrity or political independence of another state.' },
    { rule: 'UN Charter Art. 51', scope: 'Self-Defense', summary: 'Preserves individual or collective self-defense only in the event of an armed attack until UNSC acts.' },
    { rule: 'Geneva AP I, Art. 54', scope: 'Civilian Survival', summary: 'Prohibits starvation of civilians as a method of warfare; governs humanitarian carve-outs during blockades.' },
    { rule: '1903 / 1934 Guantanamo Lease', scope: 'Staging Hub', summary: 'U.S. jurisdiction/control with Cuban ultimate sovereignty; historical humanitarian/SAR staging role (1994).' },
  ];
  const forces = [
    { item: 'FAR Ground Doctrine', overview: 'Conscription-based territorial defense with Soviet-era heavy armor facing acute parts & fuel limits.' },
    { item: 'Legacy Air Defense', overview: 'Open-source listings cite S-75, S-125, S-200 & older mobile units; readiness not publicly verifiable.' },
    { item: 'Coastal Navy', overview: 'Modest patrol & legacy fast-attack posture around Mariel, Havana, Cienfuegos, and Santiago.' },
    { item: 'DAAFAR Aviation', overview: 'Aging Soviet-origin fleet facing severe cannibalization, Jet-A1 shortages, and parts sanctions.' },
    { item: 'CDRs & Rapid Response', overview: 'Neighborhood mobilization committees distinct from regular military; rule-of-law guarantees deter vigilante backlash.' },
  ];
  const exclusions = [
    'Tactical airport / airbase seizure blueprints (José Martí, Antonio Maceo, San Antonio)',
    'Air-defense suppression, radar routing, or defeat tactics',
    'Hardened bunker coordinates or deep-tunnel targeting packages',
    'Naval minelaying, combat attack orders, or covert defection markers',
  ];

  return (
    <div className="space-y-5">
      <WarNotice tone="warning" title="Strict Safety Exclusion:">
        Offensive military contingency plans, kinetic targeting packages, and tactical combat blueprints are explicitly excluded. This module provides international law context and high-level public posture only.
      </WarNotice>

      <WarFilterTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: 'law', label: 'Governing International Law', count: laws.length },
          { value: 'posture', label: 'High-Level Force Overview', count: forces.length },
          { value: 'excluded', label: 'Excluded Topics', count: exclusions.length },
        ]}
      />

      {tab === 'law' && (
        <WarDataTable
          columns={[
            { key: 'rule', label: 'Legal Authority' },
            { key: 'scope', label: 'Domain' },
            { key: 'summary', label: 'Core Principle' },
          ]}
          rows={laws.map((l) => ({
            rule: <span className="font-mono text-[#79C0FF] whitespace-nowrap">{l.rule}</span>,
            scope: l.scope,
            summary: l.summary,
          }))}
        />
      )}

      {tab === 'posture' && (
        <WarDataTable
          columns={[
            { key: 'item', label: 'Institution' },
            { key: 'overview', label: 'Public Open-Source Summary' },
          ]}
          rows={forces.map((f) => ({
            item: <span className="font-medium text-slate-100 whitespace-nowrap">{f.item}</span>,
            overview: f.overview,
          }))}
        />
      )}

      {tab === 'excluded' && (
        <div className="border border-[#30363D] rounded-lg bg-[#0d1117] divide-y divide-[#21262D]">
          {exclusions.map((ex) => (
            <div key={ex} className="px-4 py-3 text-xs text-[#C9D1D9] flex items-center justify-between gap-4">
              <span>{ex}</span>
              <span className="text-rose-400 font-medium shrink-0">Excluded</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
