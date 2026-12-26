import React, { useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
  LineChart, Line,
} from 'recharts';
import { WarMetricStrip, WarSection, WarFilterTabs, WarDataTable } from '../WarAppPrimitives';

// Paper 16 — Late-2026 U.S. Public Trust & Audit Baseline
export const Paper16App: React.FC = () => {
  const [domain, setDomain] = useState('ALL');

  const polling = [
    { metric: 'Federal Trust (Pew)', pct: 17, fill: '#e11d48' },
    { metric: 'Best Interest (Gallup)', pct: 26, fill: '#f59e0b' },
    { metric: 'Doubt Accountability', pct: 53, fill: '#fb923c' },
    { metric: 'Exec Too Much Power', pct: 59, fill: '#38bdf8' },
    { metric: 'Speak Up > Authority', pct: 69, fill: '#10b981' },
    { metric: 'Ban Stock Trading (UMD)', pct: 86, fill: '#3b82f6' },
    { metric: 'Widespread Corruption', pct: 89, fill: '#be123c' },
  ];

  const improperPayments = [
    { type: 'Overpayments', billions: 153, fill: '#e11d48' },
    { type: 'Unknown', billions: 14, fill: '#f59e0b' },
    { type: 'Underpayments', billions: 10, fill: '#38bdf8' },
    { type: 'Technically Improper', billions: 8, fill: '#64748b' },
  ];

  const items = [
    { id: 1, dom: 'Ethics', topic: 'Congressional Stock Trading', pro: 'Eliminates conflict appearances (86% support); House passed Stop Insider Trading Act (296–126, Dec 2026).', con: 'Forced divestment tax hits without deferral certificates; spouse/private-business edge cases.' },
    { id: 2, dom: 'Ethics', topic: 'Revolving Door (18 U.S.C. §207)', pro: 'Reduces regulatory capture between committees, Pentagon, and lobbying firms.', con: 'Very long bans deter mid-career cyber, aviation, and engineering specialists.' },
    { id: 5, dom: 'Ethics', topic: 'Dark Money / Super PACs', pro: 'Donor transparency helps voters see who funds campaigns.', con: 'First Amendment donor-privacy concerns (NAACP v. Alabama); self-funded advantage.' },
    { id: 8, dom: 'Ethics', topic: 'Statutory Exemptions', pro: 'Congress remains exempt from FOIA despite Congressional Accountability Act (1995).', con: 'Speech or Debate Clause protects core legislative deliberations.' },
    { id: 11, dom: 'Oversight', topic: 'Civil Service Removal', pro: 'Streamlines dismissal for verified poor performance (GAO/OPM delays).', con: 'Protects against returning to 19th-century political "spoils system."' },
    { id: 12, dom: 'Oversight', topic: 'Inspector General Independence', pro: '2022 rule requires 30-day congressional notice + substantive rationale.', con: 'Article II presidential removal authority vs. for-cause insulation debate.' },
    { id: 17, dom: 'Oversight', topic: 'DoD FY 2026 Audit & GAO', pro: '9th DoD disclaimer ($4.8T assets); Marine Corps & MERHCF achieved clean opinions.', con: 'Disclaimer signals legacy IT/evidence gaps, not confirmed theft of all assets.' },
    { id: 18, dom: 'Oversight', topic: 'Qualified Immunity', pro: 'Allows civil redress when constitutional rights are clearly violated.', con: 'Defenders warn chilling split-second judgment calls in high-risk roles.' },
  ];
  const shown = domain === 'ALL' ? items : items.filter((i) => i.dom === domain);

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'Federal Trust (Pew)', value: '17%', note: 'Down from ~77% in 1964', tone: 'danger' },
          { label: 'Widespread Corruption (Gallup)', value: '89%', note: 'Sep 2026 · 20-year peak', tone: 'danger' },
          { label: 'FY 2025 Improper Payments', value: '$186B', note: '~$3T cumulative since 2003 (GAO)', tone: 'warning' },
          { label: 'DoD Audit Target Date', value: 'Dec 2028', note: 'Statutory clean-opinion deadline' },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4">
          <h3 className="text-sm font-semibold text-slate-100">Verified Late-2026 Public Sentiment (%)</h3>
          <p className="text-xs text-[#8B949E] mt-0.5 mb-3">Pew, Gallup, Kettering & PPC/UMD published survey figures</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={polling} layout="vertical" margin={{ left: 20, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: '#8B949E', fontSize: 11 }} />
                <YAxis type="category" dataKey="metric" width={145} tick={{ fill: '#C9D1D9', fontSize: 11 }} />
                <Tooltip formatter={(v: number) => [`${v}%`, 'Share']} contentStyle={{ backgroundColor: '#161B22', border: '1px solid #30363D', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="pct" radius={[0, 4, 4, 0]} maxBarSize={22}>
                  {polling.map((p) => <Cell key={p.metric} fill={p.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4">
          <h3 className="text-sm font-semibold text-slate-100">FY 2025 Improper Payments ($B, GAO)</h3>
          <p className="text-xs text-[#8B949E] mt-0.5 mb-3">Driven largely by Medicare, Medicaid & refundable tax credits (totals ~$185–186B rounded)</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={improperPayments}>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
                <XAxis dataKey="type" tick={{ fill: '#8B949E', fontSize: 11 }} />
                <YAxis tickFormatter={(v) => `$${v}B`} tick={{ fill: '#8B949E', fontSize: 11 }} />
                <Tooltip formatter={(v: number) => [`$${v}B`, 'Estimate']} contentStyle={{ backgroundColor: '#161B22', border: '1px solid #30363D', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="billions" radius={[6, 6, 0, 0]} maxBarSize={64}>
                  {improperPayments.map((d) => <Cell key={d.type} fill={d.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <WarSection
        title="Balanced Critique vs. Institutional Counter-Arguments"
        right={
          <WarFilterTabs
            value={domain}
            onChange={setDomain}
            options={[
              { value: 'ALL', label: 'All', count: items.length },
              { value: 'Ethics', label: 'Ethics (1–10)' },
              { value: 'Oversight', label: 'Oversight (11–20)' },
            ]}
          />
        }
      >
        <WarDataTable
          columns={[
            { key: 'id', label: '#', align: 'right' },
            { key: 'topic', label: 'Issue' },
            { key: 'pro', label: 'Reform Case / Verified Status' },
            { key: 'con', label: 'Counter-Argument / Nuance' },
          ]}
          rows={shown.map((i) => ({
            id: i.id,
            topic: <span className="font-medium text-slate-100 whitespace-nowrap">{i.topic}</span>,
            pro: i.pro,
            con: i.con,
          }))}
        />
      </WarSection>
    </div>
  );
};

// Paper 17 — Net Interest Trajectory & Regulatory State Lab
export const Paper17App: React.FC = () => {
  const [cat, setCat] = useState('ALL');
  const interestData = [
    { fy: 'FY 2026', trillions: 1.08 },
    { fy: 'FY 2028', trillions: 1.28 },
    { fy: 'FY 2030', trillions: 1.49 },
    { fy: 'FY 2032', trillions: 1.71 },
    { fy: 'FY 2034', trillions: 1.91 },
    { fy: 'FY 2036', trillions: 2.10 },
  ];

  const entries = [
    { id: 21, cat: 'Regulatory', title: 'Compliance Costs as Moats', note: 'Incumbents amortize legal teams while startups struggle; safety floors remain essential.' },
    { id: 22, cat: 'Regulatory', title: 'NEPA & Permitting (4–7+ yrs)', note: 'Time-boxed reviews debated by both free-market and clean-energy "abundance" advocates.' },
    { id: 23, cat: 'Regulatory', title: 'Occupational Licensing (>20% workers)', note: 'State/local power (up from ~5% in 1950s); cross-state reciprocity compacts favored.' },
    { id: 25, cat: 'Regulatory', title: 'Loper Bright v. Raimondo (2024)', note: 'Overruled Chevron deference; Article III courts exercise independent statutory judgment.' },
    { id: 26, cat: 'Regulatory', title: 'Civil Asset Forfeiture', note: 'Equitable sharing criticized; conviction-prerequisite + general-fund routing reforms.' },
    { id: 33, cat: 'Fiscal', title: 'Bailouts & Moral Hazard', note: '2008 TARP, 2020 facilities, 2023 SVB backstop vs. systemic-run depression prevention.' },
    { id: 36, cat: 'Fiscal', title: 'CRs & Shutdown Omnibus Bills', note: 'GAO finds short-term CRs raise contracting prices & stall modernization.' },
    { id: 39, cat: 'Fiscal', title: 'FY 2026 Net Interest (~$1.05–$1.1T)', note: '~3.3% GDP & ~19.5% federal revenues — exceeds defense and Medicaid.' },
  ];
  const shown = cat === 'ALL' ? entries : entries.filter((e) => e.cat === cat);

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'FY 2026 Net Interest', value: '~$1.08T', note: '$1.05–$1.1T range (CBO/Treasury)', tone: 'danger' },
          { label: 'Share of Federal Revenue', value: '~19.5%', note: 'Roughly $1 of every $5 collected', tone: 'warning' },
          { label: 'FY 2036 Baseline Projection', value: '~$2.1T', note: 'Doubles over 10-yr CBO window', tone: 'danger' },
          { label: 'Post-Chevron Ruling', value: 'Loper Bright', note: 'June 2024 · active 2025–2026' },
        ]}
      />

      <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4">
        <h3 className="text-sm font-semibold text-slate-100">Illustrative CBO Net Interest Trajectory (FY 2026–FY 2036)</h3>
        <p className="text-xs text-[#8B949E] mt-0.5 mb-3">Anchor points verified in Paper 17: FY 2026 (~$1.05–$1.1T) → FY 2036 (~$2.1T); intermediate years interpolated linearly</p>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={interestData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
              <XAxis dataKey="fy" tick={{ fill: '#8B949E', fontSize: 12 }} />
              <YAxis domain={[0.8, 2.3]} tickFormatter={(v) => `$${v.toFixed(1)}T`} tick={{ fill: '#8B949E', fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [`$${v.toFixed(2)}T`, 'Net Interest']} contentStyle={{ backgroundColor: '#161B22', border: '1px solid #30363D', borderRadius: 8, fontSize: 12 }} />
              <Line type="monotone" dataKey="trillions" stroke="#e11d48" strokeWidth={2.5} dot={{ r: 4, fill: '#e11d48' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <WarSection
        title="Regulatory State & Fiscal Policy Items (21–40)"
        right={
          <WarFilterTabs
            value={cat}
            onChange={setCat}
            options={[
              { value: 'ALL', label: 'All', count: entries.length },
              { value: 'Regulatory', label: 'Regulatory' },
              { value: 'Fiscal', label: 'Fiscal' },
            ]}
          />
        }
      >
        <WarDataTable
          columns={[
            { key: 'id', label: '#', align: 'right' },
            { key: 'title', label: 'Policy Area' },
            { key: 'note', label: 'Verified Context & Trade-Off' },
          ]}
          rows={shown.map((e) => ({
            id: e.id,
            title: <span className="font-medium text-slate-100 whitespace-nowrap">{e.title}</span>,
            note: e.note,
          }))}
        />
      </WarSection>
    </div>
  );
};

// Paper 18 — Constitutional Limits & Foreign Policy Trade-Off Lab
export const Paper18App: React.FC = () => {
  const cases = [
    { name: 'Murthy v. Missouri (2024)', vote: '6–3', topic: '1st Amendment / Jawboning', holding: 'Plaintiffs lacked Article III standing to sustain broad injunction; persuasion vs. coercion boundary stays nuanced.' },
    { name: 'NRA v. Vullo (2024)', vote: '9–0', topic: '1st Amendment / Coercion', holding: 'Officials may not threaten regulatory punishment to coerce private entities into suppressing disfavored speech.' },
    { name: 'Carpenter v. U.S. (2018)', vote: '5–4', topic: '4th Amendment / Digital Data', holding: 'Cell-site location records require a warrant; fuels debate over warrantless data-broker purchases (ODNI 2022).' },
    { name: 'INS v. Chadha (1983)', vote: '7–2', topic: 'National Emergencies Act', holding: 'Struck down legislative vetoes; ending emergencies now needs veto-proof 2/3 majorities absent affirmative renewal.' },
    { name: 'NFIB v. Sebelius (2012)', vote: '5–4', topic: 'Spending Clause / Federalism', holding: 'Federal grant conditions must be unambiguous, germane, and not unduly coercive on states.' },
  ];

  const [selectedCase, setSelectedCase] = useState(cases[0].name);
  const active = cases.find((c) => c.name === selectedCase) || cases[0];

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'Last Formal War Declaration', value: '1942', note: '2001/2002 AUMFs remain cited' },
          { label: 'Traditional Foreign Aid Share', value: '~1%', note: 'Economic & humanitarian (CBO/State)' },
          { label: 'Exec. Too Much Power', value: '~59%', note: 'Gallup / Kettering 2026', tone: 'warning' },
          { label: 'Speak Up vs. Authority', value: '68%–70%', note: 'Popular sovereignty metric', tone: 'positive' },
        ]}
      />

      <WarSection title="Landmark Constitutional Case Comparator">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            {cases.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setSelectedCase(c.name)}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                  selectedCase === c.name
                    ? 'bg-[#21262D] border-blue-500/60 text-white'
                    : 'bg-[#0d1117] border-[#30363D] text-[#C9D1D9] hover:bg-[#161B22]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium truncate">{c.name}</span>
                  <span className="font-mono text-[#79C0FF] shrink-0">{c.vote}</span>
                </div>
                <span className="text-[11px] text-[#8B949E] block mt-0.5">{c.topic}</span>
              </button>
            ))}
          </div>
          <div className="lg:col-span-2 bg-[#0d1117] border border-[#30363D] rounded-lg p-5 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#21262D] pb-3">
              <h4 className="text-base font-semibold text-white">{active.name}</h4>
              <span className="text-xs font-mono text-[#79C0FF]">Vote: {active.vote} · {active.topic}</span>
            </div>
            <p className="text-sm text-[#C9D1D9] leading-relaxed">{active.holding}</p>
          </div>
        </div>
      </WarSection>
    </div>
  );
};

// Paper 19 — ASCE 2025 Infrastructure Gap & Media Explorer
export const Paper19App: React.FC = () => {
  const [domain, setDomain] = useState('ALL');
  const infraData = [
    { item: 'Total 10-Yr Needs', trillions: 9.1, fill: '#475569' },
    { item: 'Projected Funding', trillions: 5.4, fill: '#10b981' },
    { item: 'Investment Gap', trillions: 3.7, fill: '#e11d48' },
  ];

  const notes = [
    { dom: 'Representation', topic: 'Education & Trades Pipeline', detail: 'Heavy law/elite-school clustering vs. skilled trades; blind spots on household friction.' },
    { dom: 'Representation', topic: 'Plain Writing Act (2010)', detail: 'Requires clear public prose, though legal risk-aversion sustains dense euphemisms.' },
    { dom: 'Infrastructure', topic: 'Housing Affordability', detail: 'Restrictive local zoning & post-2008 underbuilding drive costs; rate lock-in worsens supply.' },
    { dom: 'Infrastructure', topic: 'U.S. Healthcare Spend', detail: '~2× OECD per-capita average; fragmented billing obscures true shoppable prices.' },
    { dom: 'Infrastructure', topic: 'K–12 Responsibility & NAEP', detail: '~90% state/local funding; post-pandemic reading/math declines despite record nominal spend.' },
    { dom: 'Media', topic: 'Outrage Incentive Loops', detail: 'Decentralized ad-engagement algorithms & cable monetization amplify affective polarization.' },
    { dom: 'Media', topic: 'Friday News Dumps & News Fatigue', detail: 'Majorities report exhaustion with nonstop political news; local trust outpaces federal.' },
  ];
  const shown = domain === 'ALL' ? notes : notes.filter((n) => n.dom === domain);

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'ASCE 2025 Overall Grade', value: 'C', note: 'Up from C− (2021) · best since 1998', tone: 'positive' },
          { label: '10-Yr Investment Gap', value: '$3.7T', note: 'Up from $2.59T in 2021', tone: 'danger' },
          { label: 'Total Estimated Needs', value: '$9.1T', note: 'Next decade baseline (ASCE)' },
          { label: 'Large Transformer Lead Time', value: '2–4 yrs', note: 'Grid resilience bottleneck', tone: 'warning' },
        ]}
      />

      <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4">
        <h3 className="text-sm font-semibold text-slate-100">ASCE 2025 10-Year Infrastructure Funding Breakdown ($ Trillions)</h3>
        <div className="h-52 w-full mt-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={infraData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
              <XAxis dataKey="item" tick={{ fill: '#8B949E', fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `$${v}T`} tick={{ fill: '#8B949E', fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [`$${v.toFixed(1)}T`, 'Amount']} contentStyle={{ backgroundColor: '#161B22', border: '1px solid #30363D', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="trillions" radius={[6, 6, 0, 0]} maxBarSize={76}>
                {infraData.map((d) => <Cell key={d.item} fill={d.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <WarSection
        title="Domains 7–9 Explorer (Items 61–90)"
        right={
          <WarFilterTabs
            value={domain}
            onChange={setDomain}
            options={[
              { value: 'ALL', label: 'All', count: notes.length },
              { value: 'Representation', label: 'Representation' },
              { value: 'Infrastructure', label: 'Infrastructure' },
              { value: 'Media', label: 'Media' },
            ]}
          />
        }
      >
        <WarDataTable
          columns={[
            { key: 'dom', label: 'Domain' },
            { key: 'topic', label: 'Theme' },
            { key: 'detail', label: 'Verified Summary' },
          ]}
          rows={shown.map((n) => ({
            dom: <span className="text-[#8B949E]">{n.dom}</span>,
            topic: <span className="font-medium text-slate-100 whitespace-nowrap">{n.topic}</span>,
            detail: n.detail,
          }))}
        />
      </WarSection>
    </div>
  );
};

// Paper 20 — Structural Reform Priority Matrix (Items 91–100)
export const Paper20App: React.FC = () => {
  const [mech, setMech] = useState('ALL');
  const [wFeasibility, setWFeasibility] = useState(50);

  const reforms = [
    { id: 91, name: 'End Statutory Exemptions (FOIA)', mech: 'Statute', support: 78, feasibility: 65, status: 'Congress still exempt from FOIA' },
    { id: 92, name: 'Ban Individual Stock Trading', mech: 'Statute', support: 86, feasibility: 82, status: 'House passed Stop Insider Trading Act (296–126)' },
    { id: 93, name: 'Congressional Term Limits', mech: 'Amendment', support: 75, feasibility: 18, status: 'No 2/3 or 38-state path (Thornton 1995)' },
    { id: 94, name: 'Real-Time Open-Ledger Spending', mech: 'Statute', support: 89, feasibility: 88, status: 'High feasibility · builds on USAspending.gov' },
    { id: 95, name: '5-Yr Lobbying Cooling-Off Ban', mech: 'Statute', support: 74, feasibility: 58, status: 'Current law: 1–2 yr bans (18 U.S.C. §207)' },
    { id: 96, name: 'Single-Subject & 72-Hr Read Rule', mech: 'Chamber Rule', support: 80, feasibility: 62, status: 'Pledges exist but routinely waived' },
    { id: 97, name: 'Rolling Zero-Base / Sunset Reviews', mech: 'Statute', support: 70, feasibility: 68, status: 'Rolling 5-yr preferred over full annual ZBB' },
    { id: 98, name: '4th/1st Amendment Bright Lines', mech: 'Statute', support: 82, feasibility: 64, status: 'Active bills + Murthy/Vullo rulings' },
    { id: 99, name: 'Merit Civil-Service Reform', mech: 'Statute', support: 68, feasibility: 55, status: 'Balance speed vs. spoils-system guard' },
    { id: 100, name: 'Democratic Legitimacy Compact', mech: 'Civic Practice', support: 69, feasibility: 60, status: 'Equal rules applied consistently' },
  ];

  const scored = reforms
    .filter((r) => mech === 'ALL' || r.mech === mech)
    .map((r) => {
      const wSup = (100 - wFeasibility) / 100;
      const wFeas = wFeasibility / 100;
      return { ...r, priority: Math.round(r.support * wSup + r.feasibility * wFeas) };
    })
    .sort((a, b) => b.priority - a.priority);

  return (
    <div className="space-y-5">
      <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-1 space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-[#C9D1D9] font-medium">Ranking balance: Public Mandate vs. Legal Feasibility</span>
            <span className="font-mono tabular-nums text-white">{100 - wFeasibility}% Mandate · {wFeasibility}% Feasibility</span>
          </div>
          <input type="range" min={0} max={100} value={wFeasibility} onChange={(e) => setWFeasibility(Number(e.target.value))} className="w-full accent-blue-500 cursor-pointer" />
        </div>
        <WarFilterTabs
          value={mech}
          onChange={setMech}
          options={[
            { value: 'ALL', label: 'All' },
            { value: 'Statute', label: 'Statute' },
            { value: 'Chamber Rule', label: 'Rule' },
            { value: 'Amendment', label: 'Amendment' },
          ]}
        />
      </div>

      <WarDataTable
        columns={[
          { key: 'id', label: '#', align: 'right' },
          { key: 'name', label: 'Reform Proposal' },
          { key: 'mech', label: 'Legal Path' },
          { key: 'priority', label: 'Weighted Score', align: 'right' },
          { key: 'status', label: 'Late-2026 Status' },
        ]}
        rows={scored.map((r) => ({
          id: r.id,
          name: <span className="font-medium text-slate-100">{r.name}</span>,
          mech: <span className="font-mono text-[#79C0FF] whitespace-nowrap">{r.mech}</span>,
          priority: <span className="font-semibold text-emerald-400">{r.priority}</span>,
          status: r.status,
        }))}
      />
      <p className="text-[11px] text-[#6E7681]">Note: Mandate and feasibility indices are interactive planning heuristics grounded in Paper 20's qualitative legal paths (only Stock Ban 86% and Legitimacy 69% reflect direct cited polling).</p>
    </div>
  );
};
