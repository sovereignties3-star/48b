import React, { useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
} from 'recharts';
import { WarMetricStrip, WarSection, WarNotice, WarFilterTabs, WarChecklist, WarDataTable } from '../WarAppPrimitives';

// Paper 21 — Child-Protection Statutes & 18-State Marriage Ban Tracker
export const Paper21App: React.FC = () => {
  const [yearFilter, setYearFilter] = useState('ALL');
  const states = [
    { state: 'Delaware', year: 2018 }, { state: 'New Jersey', year: 2018 },
    { state: 'Pennsylvania', year: 2020 }, { state: 'Minnesota', year: 2020 },
    { state: 'Rhode Island', year: 2021 }, { state: 'New York', year: 2021 },
    { state: 'Massachusetts', year: 2022 },
    { state: 'Vermont', year: 2023 }, { state: 'Connecticut', year: 2023 }, { state: 'Michigan', year: 2023 },
    { state: 'Washington', year: 2024 }, { state: 'Virginia', year: 2024 }, { state: 'New Hampshire', year: 2024 },
    { state: 'Maine', year: 2025 }, { state: 'Oregon', year: 2025 }, { state: 'Missouri', year: 2025 },
    { state: 'Oklahoma', year: 2026 }, { state: 'California', year: 2026 },
  ];

  const byYear = [2018, 2020, 2021, 2022, 2023, 2024, 2025, 2026].map((y) => ({
    year: String(y),
    cumulative: states.filter((s) => s.year <= y).length,
  }));

  const shown = yearFilter === 'ALL' ? states : states.filter((s) => s.year >= Number(yearFilter));

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: '"18, No Exceptions" States', value: '18 / 50', note: 'Plus D.C., USVI & AS (32 allow exceptions)', tone: 'positive' },
          { label: 'H.R. 185 House Override', value: '415–5', note: 'Dec 17, 2026 bipartisan override', tone: 'positive' },
          { label: 'H.R. 185 Senate Override', value: '98–1', note: 'Creates private right of action', tone: 'positive' },
          { label: 'REPORT Act Preservation', value: '1 Year', note: 'P.L. 118-59 digital evidence rule' },
        ]}
      />

      <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4">
        <h3 className="text-sm font-semibold text-slate-100">Cumulative U.S. States Banning Child Marriage ("18, No Exceptions")</h3>
        <p className="text-xs text-[#8B949E] mt-0.5 mb-3">Verified Tahirih Justice Center late-2026 tracker (including ME/OR/MO 2025 & OK/CA 2026)</p>
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byYear}>
              <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
              <XAxis dataKey="year" tick={{ fill: '#8B949E', fontSize: 12 }} />
              <YAxis domain={[0, 20]} tick={{ fill: '#8B949E', fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [v, 'States']} contentStyle={{ backgroundColor: '#161B22', border: '1px solid #30363D', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="cumulative" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <WarSection
        title="Enacted States Directory"
        right={
          <WarFilterTabs
            value={yearFilter}
            onChange={setYearFilter}
            options={[
              { value: 'ALL', label: 'All 18', count: 18 },
              { value: '2024', label: '2024–2026', count: 8 },
              { value: '2025', label: '2025–2026', count: 5 },
              { value: '2026', label: '2026 Only', count: 2 },
            ]}
          />
        }
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          {shown.map((s) => (
            <div key={s.state} className="bg-[#0d1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs">
              <p className="font-medium text-slate-100">{s.state}</p>
              <p className="text-[11px] font-mono text-emerald-400 tabular-nums">{s.year}</p>
            </div>
          ))}
        </div>
      </WarSection>
    </div>
  );
};

// Paper 22 — Foster Care, AFCARS, NCMEC & ORR Monitor
export const Paper22App: React.FC = () => {
  const [bucket, setBucket] = useState('nta');
  const ncmecData = [
    { year: '2024', total: 29568, rate: '91% recovery', fill: '#38bdf8' },
    { year: '2025', total: 32167, rate: '90% recovery', fill: '#f59e0b' },
  ];

  const buckets = {
    nta: { label: 'Unserved Notices to Appear (NTAs) / Missed Hearings', desc: 'Large headline totals flagged in DHS OIG audits reflect court/address tracking gaps rather than confirmed abductions — still a serious accountability failure.' },
    unreachable: { label: 'Unreachable Sponsors (Post-Release Calls)', desc: 'Missed or undocumented 30/60/90-day Safety & Well-Being Follow-Up Calls; prompts automated UC Portal checks and mid-2026 Foundational Rule updates.' },
    confirmed: { label: 'Confirmed Runaway / Exploitation Cases', desc: 'Requires immediate law-enforcement + NCMEC 24-hour escalation (92% of NCMEC missing cases involve endangered runaways) and DOL child-labor investigation where relevant.' },
  };

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'Foster Care Snapshot', value: '327k–332k', note: '~501,745 total served/yr (AFCARS)' },
          { label: 'NCMEC Missing Cases (2025)', value: '32,167', note: '90% recovery · 92% runaways', tone: 'warning' },
          { label: 'Recommended vs. Actual Caseload', value: '12–15 vs 40+', note: '>30% annual turnover', tone: 'danger' },
          { label: 'Confidential Safety Hotline', value: '1-888-373-7888', note: 'National Human Trafficking Hotline', tone: 'positive' },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 flex flex-col">
          <h3 className="text-sm font-semibold text-slate-100">NCMEC Missing-Child Cases Assisted</h3>
          <p className="text-xs text-[#8B949E] mt-0.5 mb-3">2024 (91% recovered) vs. 2025 (90% recovered; ~3,154 active at year-end)</p>
          <div className="h-52 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ncmecData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
                <XAxis dataKey="year" tick={{ fill: '#8B949E', fontSize: 12 }} />
                <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k`} tick={{ fill: '#8B949E', fontSize: 11 }} />
                <Tooltip formatter={(v: number) => [v.toLocaleString(), 'Cases']} contentStyle={{ backgroundColor: '#161B22', border: '1px solid #30363D', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="total" radius={[6, 6, 0, 0]} maxBarSize={76}>
                  {ncmecData.map((d) => <Cell key={d.year} fill={d.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-100">Disaggregating "Missing" Unaccompanied Minor Figures</h3>
          <p className="text-xs text-[#8B949E]">Separating distinct failure modes enables targeted rescue prioritization (DHS/HHS OIG):</p>
          <WarFilterTabs
            value={bucket}
            onChange={setBucket}
            options={[
              { value: 'nta', label: 'Missed NTAs' },
              { value: 'unreachable', label: 'Unreachable Sponsor' },
              { value: 'confirmed', label: 'Confirmed Risk' },
            ]}
          />
          <WarNotice tone={bucket === 'confirmed' ? 'danger' : 'neutral'} title={buckets[bucket as keyof typeof buckets].label + ':'}>
            {buckets[bucket as keyof typeof buckets].desc}
          </WarNotice>
        </div>
      </div>
    </div>
  );
};

// Paper 23 — NCMEC CyberTipline & GenAI Trend Lab
export const Paper23App: React.FC = () => {
  const [chartMode, setChartMode] = useState('genai');

  const genaiData = [
    { year: '2023', count: 4700, fill: '#38bdf8' },
    { year: '2024', count: 67000, fill: '#f59e0b' },
    { year: '2025', count: 400000, fill: '#e11d48' },
  ];

  const totalData = [
    { year: '2023', millions: 36.2, fill: '#64748b' },
    { year: '2024', millions: 20.5, fill: '#38bdf8' },
    { year: '2025', millions: 21.3, fill: '#f59e0b' },
  ];

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: '2025 CyberTipline Reports', value: '21.3M', note: '>61.8M files · >53k imminent danger', tone: 'danger' },
          { label: '2025 GenAI-Related Reports', value: '>400,000', note: 'Up from ~4,700 in 2023', tone: 'danger' },
          { label: 'TAKE IT DOWN Act House Vote', value: '409–2', note: '48-hr FTC rule eff. May 19, 2026', tone: 'positive' },
          { label: 'Trafficking Report YoY Jump', value: '+323%', note: '2025 post-REPORT Act surge', tone: 'warning' },
        ]}
      />

      <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">NCMEC CyberTipline Verified Trends (2023–2025)</h3>
            <p className="text-xs text-[#8B949E]">2024–2025 total drop reflects platform bundling & E2EE shifts — not reduced abuse volume</p>
          </div>
          <WarFilterTabs
            value={chartMode}
            onChange={setChartMode}
            options={[
              { value: 'genai', label: 'GenAI Reports' },
              { value: 'total', label: 'Total Reports (M)' },
            ]}
          />
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'genai' ? (
              <BarChart data={genaiData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
                <XAxis dataKey="year" tick={{ fill: '#8B949E', fontSize: 12 }} />
                <YAxis tickFormatter={(v) => `${Math.round(v / 1000)}k`} tick={{ fill: '#8B949E', fontSize: 11 }} />
                <Tooltip formatter={(v: number) => [v.toLocaleString(), 'GenAI Reports']} contentStyle={{ backgroundColor: '#161B22', border: '1px solid #30363D', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={76}>
                  {genaiData.map((d) => <Cell key={d.year} fill={d.fill} />)}
                </Bar>
              </BarChart>
            ) : (
              <BarChart data={totalData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
                <XAxis dataKey="year" tick={{ fill: '#8B949E', fontSize: 12 }} />
                <YAxis tickFormatter={(v) => `${v}M`} tick={{ fill: '#8B949E', fontSize: 11 }} />
                <Tooltip formatter={(v: number) => [`${v}M`, 'Reports']} contentStyle={{ backgroundColor: '#161B22', border: '1px solid #30363D', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="millions" radius={[6, 6, 0, 0]} maxBarSize={76}>
                  {totalData.map((d) => <Cell key={d.year} fill={d.fill} />)}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      <WarSection title="Youth Institution & SafeSport Prevention Checklist (Items 51–59)">
        <WarChecklist
          storageKey="war_23_safesport"
          items={[
            { id: 'y1', title: 'Mandatory NASDTEC & SafeSport pre-hire query', detail: 'Closes "pass the trash" gaps across schools and sports clubs (ESSA §8546 / H.R. 11560).' },
            { id: 'y2', title: 'Continuous Rap Back arrest-notification enrollment', detail: 'Replaces one-time hiring snapshots for paid staff and regular adult volunteers.' },
            { id: 'y3', title: 'Void confidentiality clauses/NDAs concealing misconduct', detail: 'Safe-harbor protection for truthful reference disclosures.' },
            { id: 'y4', title: '24/7 independent confidential reporting channel', detail: 'Routes complaints straight to external responders (e.g., Safe2Tell model).' },
          ]}
        />
      </WarSection>
    </div>
  );
};

// Paper 24 — FinCEN Aug 2026 CTA Rule Checker & Enforcement Guide
export const Paper24App: React.FC = () => {
  const [entityType, setEntityType] = useState('domestic');
  const [stateNY, setStateNY] = useState(false);

  const ctaResult =
    entityType === 'domestic'
      ? {
          status: 'Exempt from Federal FinCEN BOI (Aug 14, 2026 Rule)',
          tone: 'warning' as const,
          detail: stateNY
            ? 'Federal CTA permanently exempted U.S. domestic entities, BUT state-level registries such as New York’s LLC Transparency Act are NOT preempted and may still apply.'
            : 'Under FinCEN’s Final Rule effective August 14, 2026, U.S. domestic entities and U.S. persons are permanently exempt from federal BOI reporting; previously collected domestic filings are scheduled for deletion.',
        }
      : {
          status: 'Federal FinCEN BOI Reporting Remains Active',
          tone: 'positive' as const,
          detail: 'Foreign entities formed abroad and registered to do business in the United States must continue reporting foreign beneficial owners to FinCEN under the August 2026 Final Rule.',
        };

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'ICAC Task Forces', value: '61', note: 'Triage 21.3M CyberTipline leads' },
          { label: 'Children’s Advocacy Centers', value: '900+', note: 'Single trauma-informed interview' },
          { label: 'States with Anti-SLAPP Laws', value: '30+', note: 'No uniform federal statute yet' },
          { label: 'FinCEN CTA Final Rule', value: 'Aug 14, 2026', note: 'Domestic exempt · foreign active', tone: 'warning' },
        ]}
      />

      <WarSection title="Interactive FinCEN Corporate Transparency Act (CTA) Rule Checker" subtitle="Educational summary of the August 14, 2026 Final Rule — not legal advice">
        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <WarFilterTabs
              value={entityType}
              onChange={setEntityType}
              options={[
                { value: 'domestic', label: 'U.S. Domestic LLC / Corp' },
                { value: 'foreign', label: 'Foreign Entity Registered in U.S.' },
              ]}
            />
            <label className="flex items-center gap-2 text-xs text-[#C9D1D9] cursor-pointer">
              <input type="checkbox" checked={stateNY} onChange={(e) => setStateNY(e.target.checked)} className="accent-blue-500" />
              <span>Operates in NY / state with independent LLC registry</span>
            </label>
          </div>
          <WarNotice tone={ctaResult.tone} title={ctaResult.status + ':'}>{ctaResult.detail}</WarNotice>
        </div>
      </WarSection>

      <WarSection title="Key Statutory & Diplomatic Levers">
        <WarDataTable
          columns={[
            { key: 'statute', label: 'Mechanism' },
            { key: 'role', label: 'Application' },
          ]}
          rows={[
            { statute: <span className="font-mono text-[#79C0FF]">Tariff Act §307 (WROs)</span>, role: 'CBP blocks imports linked to forced labor, including forced child labor.' },
            { statute: <span className="font-mono text-[#79C0FF]">PROTECT Act (18 U.S.C. §2423)</span>, role: 'Extraterritorial U.S. jurisdiction over transnational child sex tourism.' },
            { statute: <span className="font-mono text-[#79C0FF]">TIP Report Tier 3</span>, role: 'Restricts non-humanitarian aid absent national-interest presidential waivers.' },
            { statute: <span className="font-mono text-[#79C0FF]">FinCEN / SEC Whistleblower</span>, role: '10%–30% recovered-penalty awards incentivize insider disclosures.' },
          ]}
        />
      </WarSection>
    </div>
  );
};

// Paper 25 — Public Child-Safety Accountability Scorecard (Items 91–100)
export const Paper25App: React.FC = () => {
  const scorecard = [
    { system: 'Transparency & Victim Privacy', metric: 'Median FOIA time; % releases passing zero-PII audit; % NPAs with CVRA notice', source: 'DOJ / OIG', target: '↓ time · 0% leaks · 100% notice' },
    { system: 'Foster Care & Missing Youth', metric: '% reported to NCMEC within 24 hrs; office/hotel nights; aging-out housing rate', source: 'HHS AFCARS / OIG', target: '100% 24-hr · 0 office nights' },
    { system: 'Unaccompanied Minors (ORR)', metric: '% finalized fingerprint/registry checks pre-release; % 30/60/90-day checks', source: 'HHS/DHS OIG', target: '100% pre-release vetting' },
    { system: 'Online Safety & Forensics', metric: 'Imminent-danger response time; forensic backlog (days); ICAC cases worked', source: 'NCMEC / ICAC', target: '↓ backlog · ↑ human triage' },
    { system: 'Youth Institutions', metric: '% districts/leagues using continuous checks + clearinghouse pre-hire', source: 'State Ed / SafeSport', target: '100% pre-hire + continuous' },
    { system: 'Financial & Supply Chain', metric: 'CBP child-labor WRO inspections; AML SARs prosecuted; restitution collected', source: 'CBP / FinCEN / DOJ', target: '↑ enforcement & collection' },
    { system: 'Survivor Recovery', metric: 'VOCA funding stability; safe-shelter bed gap; disclosure-to-care wait time', source: 'HHS / State VOCA', target: '↓ wait · stable multi-year funds' },
  ];

  return (
    <div className="space-y-5">
      <WarNotice tone="positive" title="Zero-PII Software Boundary:">
        Software in this repository tracks strictly aggregate public CSV/API totals, audit closures, and release checksums — never victim identities or unverified lists of private individuals.
      </WarNotice>

      <WarMetricStrip
        items={[
          { label: 'TAKE IT DOWN Act', value: '409–2', note: 'Senate unanimous (May 2025)', tone: 'positive' },
          { label: 'Epstein Act II (H.R. 185)', value: '415–5 / 98–1', note: 'Dec 2026 veto override', tone: 'positive' },
          { label: 'Child Marriage Bans', value: '18 States', note: 'Red, blue & purple coalitions', tone: 'positive' },
          { label: 'Public Systems Tracked', value: '7', note: 'Zero-PII aggregate metrics' },
        ]}
      />

      <WarSection title="Seven-System Public Accountability Scorecard (Item 100)">
        <WarDataTable
          columns={[
            { key: 'system', label: 'System' },
            { key: 'metric', label: 'Objective Annual Metric' },
            { key: 'source', label: 'Source' },
            { key: 'target', label: 'Target Direction' },
          ]}
          rows={scorecard.map((s) => ({
            system: <span className="font-medium text-slate-100 whitespace-nowrap">{s.system}</span>,
            metric: s.metric,
            source: <span className="font-mono text-[#79C0FF] whitespace-nowrap">{s.source}</span>,
            target: <span className="text-emerald-400 whitespace-nowrap">{s.target}</span>,
          }))}
        />
      </WarSection>
    </div>
  );
};
