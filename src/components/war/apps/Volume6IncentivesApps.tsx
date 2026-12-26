import React, { useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
} from 'recharts';
import { WarMetricStrip, WarSection, WarNotice, WarChecklist, WarDataTable } from '../WarAppPrimitives';

// Paper 26 — Systemic Incentives & GAO Housing Concentration
export const Paper26App: React.FC = () => {
  const housingData = [
    { market: 'U.S. National SFR', share: 3, fill: '#475569' },
    { market: 'Charlotte SFR', share: 18, fill: '#38bdf8' },
    { market: 'Jacksonville SFR', share: 21.5, fill: '#f59e0b' },
    { market: 'Atlanta SFR', share: 25, fill: '#e11d48' },
  ];

  const theories = [
    { name: 'Public Choice Theory', authors: 'Buchanan & Tullock', summary: 'Officials respond to budgets, votes, career security, and donor incentives symmetrically with private actors.' },
    { name: 'Principal–Agent Problem', authors: 'Jensen & Meckling', summary: 'Voters lack time/info to monitor thousands of bills and agencies, letting insiders optimize for themselves.' },
    { name: 'Logic of Collective Action', authors: 'Mancur Olson', summary: 'Concentrated benefits mobilize fierce small lobbies; diffuse costs across 330M taxpayers rarely spark resistance.' },
  ];

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'National SFR Investor Share', value: '~1%–3%', note: 'GAO (2024–2026) · portfolios 1,000+' },
          { label: 'Atlanta SFR Concentration', value: '~25%', note: 'Highest cited Sunbelt metro', tone: 'danger' },
          { label: 'House Incumbent Win Rate', value: '85%–95%+', note: 'Historical structural advantage' },
          { label: 'Safe-District Primary Turnout', value: '10%–20%', note: 'Rewards viral outrage over breadth', tone: 'warning' },
        ]}
      />

      <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4">
        <h3 className="text-sm font-semibold text-slate-100">Institutional Single-Family Rental Ownership Share (%) — U.S. GAO</h3>
        <p className="text-xs text-[#8B949E] mt-0.5 mb-3">National averages (~3% SFR) mask sharp Sunbelt local concentration; local zoning remains the larger national driver</p>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={housingData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
              <XAxis dataKey="market" tick={{ fill: '#8B949E', fontSize: 12 }} />
              <YAxis domain={[0, 30]} tickFormatter={(v) => `${v}%`} tick={{ fill: '#8B949E', fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [`~${v}%`, 'Institutional Share']} contentStyle={{ backgroundColor: '#161B22', border: '1px solid #30363D', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="share" radius={[6, 6, 0, 0]} maxBarSize={76}>
                {housingData.map((d) => <Cell key={d.market} fill={d.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <WarSection title="Three Core Analytical Frameworks (Systems, Not Villains)">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {theories.map((t) => (
            <div key={t.name} className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4">
              <p className="text-sm font-semibold text-slate-100">{t.name}</p>
              <p className="text-xs font-mono text-[#79C0FF] mt-0.5">{t.authors}</p>
              <p className="text-xs text-[#8B949E] mt-2 leading-relaxed">{t.summary}</p>
            </div>
          ))}
        </div>
      </WarSection>
    </div>
  );
};

// Paper 27 — Cost-Plus vs. Fixed-Price Defense Contract Simulator & Bureaucracy Table
export const Paper27App: React.FC = () => {
  const [baseCost, setBaseCost] = useState(100);
  const [overrunPct, setOverrunPct] = useState(40);
  const [feePct, setFeePct] = useState(10);

  const actualCost = baseCost * (1 + overrunPct / 100);
  const costPlusFee = actualCost * (feePct / 100);
  const fixedPriceTarget = baseCost * (1 + feePct / 100);
  const fixedPriceProfit = fixedPriceTarget - actualCost;

  const levers = [
    { pattern: 'Unelected Rulemaking (21)', mech: 'Vague statutes shift blame from legislators to agencies.', lever: 'Post-Loper Bright statutory specificity + CRA updates.' },
    { pattern: 'Compliance Moats (23)', mech: 'Fixed costs crush small challengers; incumbents lobby for them.', lever: 'Tiered/proportional compliance + automatic sunsets.' },
    { pattern: 'Turf Protection (24)', mech: 'Niskanen budget-maximizing bureau model.', lever: 'Unified incident command & shared outcome metrics.' },
    { pattern: 'Zero-Liability Audits (25)', mech: '"Use it or lose it" rewards Sept 30 spending over savings.', lever: 'Multi-year carryover savings incentives + clean-audit gates.' },
    { pattern: 'Permit Bottlenecks (29)', mech: 'Asymmetric veto risk: zero blame for stalling indefinitely.', lever: 'Deemed-approved shot-clocks + lead-agency reviews.' },
  ];

  return (
    <div className="space-y-5">
      <WarSection title="Iron Triangle Contract Simulator: Cost-Plus vs. Fixed-Price" subtitle="See how identical cost overruns reward contractors under cost-plus but erode margins under fixed-price">
        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <div className="flex justify-between"><span>Original Estimate ($M)</span><span className="font-mono text-white">${baseCost}M</span></div>
              <input type="range" min={50} max={500} step={10} value={baseCost} onChange={(e) => setBaseCost(Number(e.target.value))} className="w-full accent-blue-500 cursor-pointer" />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between"><span>Cost Overrun (%)</span><span className="font-mono text-white">+{overrunPct}%</span></div>
              <input type="range" min={0} max={100} step={5} value={overrunPct} onChange={(e) => setOverrunPct(Number(e.target.value))} className="w-full accent-rose-500 cursor-pointer" />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between"><span>Agreed Fee / Margin (%)</span><span className="font-mono text-white">{feePct}%</span></div>
              <input type="range" min={5} max={20} step={1} value={feePct} onChange={(e) => setFeePct(Number(e.target.value))} className="w-full accent-emerald-500 cursor-pointer" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#21262D]">
            <div className="bg-[#161B22] rounded-lg p-3">
              <p className="text-xs text-[#8B949E]">Actual Cost Incurred</p>
              <p className="text-xl font-semibold tabular-nums text-white mt-0.5">${actualCost.toFixed(1)}M</p>
            </div>
            <div className="bg-[#161B22] rounded-lg p-3">
              <p className="text-xs text-[#8B949E]">Cost-Plus Contractor Fee</p>
              <p className="text-xl font-semibold tabular-nums text-amber-400 mt-0.5">+${costPlusFee.toFixed(1)}M</p>
              <p className="text-[11px] text-[#6E7681]">Taxpayer pays ${(actualCost + costPlusFee).toFixed(1)}M</p>
            </div>
            <div className="bg-[#161B22] rounded-lg p-3">
              <p className="text-xs text-[#8B949E]">Fixed-Price Contractor Profit</p>
              <p className={`text-xl font-semibold tabular-nums mt-0.5 ${fixedPriceProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {fixedPriceProfit >= 0 ? '+' : '−'}${Math.abs(fixedPriceProfit).toFixed(1)}M
              </p>
              <p className="text-[11px] text-[#6E7681]">Taxpayer capped at ${fixedPriceTarget.toFixed(1)}M</p>
            </div>
          </div>
        </div>
      </WarSection>

      <WarSection title="Why Bureaucracies Resist Simplification (Items 21–30)">
        <WarDataTable
          columns={[
            { key: 'pattern', label: 'Pattern' },
            { key: 'mech', label: 'Underlying Incentive' },
            { key: 'lever', label: 'Pragmatic Reform Lever' },
          ]}
          rows={levers.map((l) => ({
            pattern: <span className="font-medium text-slate-100 whitespace-nowrap">{l.pattern}</span>,
            mech: l.mech,
            lever: <span className="text-emerald-300/90">{l.lever}</span>,
          }))}
        />
      </WarSection>
    </div>
  );
};

// Paper 28 — Big-3 PBM Market Share & 2025–2030 Dietary Guidelines
export const Paper28App: React.FC = () => {
  const pbmData = [
    { group: 'Top 3 PBMs', share: 80, fill: '#e11d48' },
    { group: 'All Other PBMs', share: 20, fill: '#475569' },
  ];

  const dietaryShifts = [
    { dimension: 'Ultra-Processed Foods', shift: 'Explicit sharp reduction recommended across federal meals & assistance' },
    { dimension: 'Added Sugars & Refined Carbs', shift: 'Tighter limits; prioritized nutrient-dense whole foods' },
    { dimension: 'Chemical Additives', shift: 'Reduced reliance flagged under "Eat Real Food" framework' },
    { dimension: 'Institutional Reach', shift: 'Governs school meals, military rations, and federal nutrition programs' },
  ];

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'Top-3 PBM Claims Share', value: '~80%', note: 'CVS Caremark · Express Scripts · OptumRx', tone: 'danger' },
          { label: 'Early-2026 FTC Action', value: 'Settlement', note: 'Express Scripts admin settlement', tone: 'positive' },
          { label: 'Dietary Guidelines Release', value: 'Jan 7, 2026', note: 'HHS & USDA · 2025–2030 edition' },
          { label: 'ER Billing Reform', value: 'No Surprises', note: 'Effective 2022 · arb backlog persists' },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 flex flex-col">
          <h3 className="text-sm font-semibold text-slate-100">U.S. Prescription Claims Controlled by PBMs (%)</h3>
          <p className="text-xs text-[#8B949E] mt-0.5 mb-3">FTC Section 6(b) interim staff reports (Jul 2024 & Jan 2025)</p>
          <div className="h-48 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pbmData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
                <XAxis dataKey="group" tick={{ fill: '#8B949E', fontSize: 12 }} />
                <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fill: '#8B949E', fontSize: 11 }} />
                <Tooltip formatter={(v: number) => [`~${v}%`, 'Claims Share']} contentStyle={{ backgroundColor: '#161B22', border: '1px solid #30363D', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="share" radius={[6, 6, 0, 0]} maxBarSize={96}>
                  {pbmData.map((d) => <Cell key={d.group} fill={d.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <WarSection title="Dietary Guidelines 2025–2030 (Jan 7, 2026)">
          <WarDataTable
            columns={[
              { key: 'dimension', label: 'Focus Area' },
              { key: 'shift', label: '"Eat Real Food" Update' },
            ]}
            rows={dietaryShifts.map((d) => ({
              dimension: <span className="font-medium text-slate-100 whitespace-nowrap">{d.dimension}</span>,
              shift: d.shift,
            }))}
          />
        </WarSection>
      </div>
    </div>
  );
};

// Paper 29 — Nonprofit "Overhead Myth" & Homevoter Zoning Lab
export const Paper29App: React.FC = () => {
  const [overheadPct, setOverheadPct] = useState(18);
  const verdict =
    overheadPct >= 65
      ? { label: 'Red Flag: Abusive Fundraising Pattern', tone: 'danger' as const, detail: 'Matches telemarketer-heavy abuses flagged by state AGs & CharityWatch (70%–90% non-program spend).' }
      : overheadPct < 10
        ? { label: 'Caution: "Overhead Myth" Risk', tone: 'warning' as const, detail: 'Arbitrarily forcing <10% admin can starve nonprofits of background checks, cybersecurity, audits, and trained caseworkers (Candid/Charity Navigator).' }
        : { label: 'Evaluate Verified Outcome per Dollar', tone: 'positive' as const, detail: 'Healthy governance band allowing real audits and staffing — judge effectiveness by measurable client outcomes rather than raw ratio alone.' };

  return (
    <div className="space-y-5">
      <WarSection title="Nonprofit Overhead Evaluator (Item 87)" subtitle="Explore why outcome-per-dollar outperforms rigid overhead caps while still catching abusive charities">
        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 space-y-4">
          <div className="flex justify-between text-xs">
            <label htmlFor="overhead-slider" className="text-[#C9D1D9] font-medium">Admin + fundraising share of total budget</label>
            <span className="font-mono tabular-nums text-white">{overheadPct}% (Program: {100 - overheadPct}%)</span>
          </div>
          <input id="overhead-slider" type="range" min={2} max={92} value={overheadPct} onChange={(e) => setOverheadPct(Number(e.target.value))} className="w-full accent-blue-500 cursor-pointer" />
          <WarNotice tone={verdict.tone} title={verdict.label + ':'}>{verdict.detail}</WarNotice>
        </div>
      </WarSection>

      <WarSection title="Additional Structural Friction Points (Items 71–90)">
        <WarDataTable
          columns={[
            { key: 'topic', label: 'Concept' },
            { key: 'mechanism', label: 'Verified Mechanism' },
          ]}
          rows={[
            { topic: <span className="font-medium text-slate-100">Homevoter Hypothesis (84)</span>, mechanism: 'Homeowners rationally attend zoning hearings to protect house equity; future residents cannot vote yet.' },
            { topic: <span className="font-medium text-slate-100">K–12 Staffing Nuance (83)</span>, mechanism: 'Non-teaching growth includes special-ed aides, nurses, counselors & security — distinguish from central-office bloat.' },
            { topic: <span className="font-medium text-slate-100">Think-Tank Disclosures (76)</span>, mechanism: 'Mandatory on-air funding disclosure proposals for analysts funded by primes, foundations, or foreign states.' },
            { topic: <span className="font-medium text-slate-100">Deferred Maintenance (88)</span>, mechanism: 'Ribbon-cuttings win TV coverage while routine repairs do not — driving the $3.7T ASCE gap.' },
          ]}
        />
      </WarSection>
    </div>
  );
};

// Paper 30 — 10-Habit Civic Action Tracker & Master Index
export const Paper30App: React.FC = () => {
  const [done, setDone] = useState(0);
  const habits = [
    { id: 'h91', title: '91. Focus Where Leverage Is Highest', detail: 'Counter rational ignorance: follow local school boards, county budgets, zoning & state primaries.', tag: 'Downs' },
    { id: 'h92', title: '92. Swap-the-Party-Label Test', detail: 'Apply one consistent audit/accountability standard regardless of political team.', tag: 'Consistency' },
    { id: 'h93', title: '93. Subscribe to Boring Primary Sources', detail: 'Read FederalRegister.gov, OIG trackers, and municipal PDFs past the 72-hr news cycle.', tag: 'Attention' },
    { id: 'h94', title: '94. Adopt One Civic Beat per Household', detail: 'Counter free-riding: attend one quarterly council meeting or review one vendor contract.', tag: 'Olson' },
    { id: 'h95', title: '95. Practice Basic Digital Hygiene', detail: 'Encrypted local backups, ad-broker opt-outs, and privacy-respecting devices.', tag: 'Privacy' },
    { id: 'h96', title: '96. Build-to-Scroll Ratio', detail: 'Trade doom-scrolling for tangible local repairs, small business, food banks, or clean budgets.', tag: 'Action' },
    { id: 'h97', title: '97. Judge by Audited Outcomes', detail: 'Prefer clean opinions, response times, proficiency & bridge grades over credentials/PR.', tag: 'Spence' },
    { id: 'h98', title: '98. Track Implementation Milestones', detail: 'Follow appropriations, final rules, settlements, and IG closure rates — not just bill headlines.', tag: 'Follow-through' },
    { id: 'h99', title: '99. Build Cross-Partisan Local Coalitions', detail: 'Align neighbors around shared physical goods: safe water, roads, child safety, clean books.', tag: 'Coalition' },
    { id: 'h100', title: '100. Use Lawful Protected Voice', detail: 'Internal IG disclosures, written dissenting memos, and verifiable records — never stay silent.', tag: 'Hirschman' },
  ];

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'Weekly Civic Habits Active', value: `${done} / 10`, note: 'Saved locally in your browser', tone: done >= 7 ? 'positive' : 'default' },
          { label: 'Dossier Papers Synthesized', value: '36 Papers', note: '00–35 across 7 volumes + README' },
          { label: 'Primary Theoretical Pillars', value: '4', note: 'Downs · Olson · Hirschman · Spence' },
          { label: 'Core Rule', value: 'Local First', note: 'Durable follow-through > 72-hr outrage' },
        ]}
      />
      <WarSection title="Ten Lawful Civic Counter-Habits (Items 91–100)">
        <WarChecklist storageKey="war_30_habits" items={habits} onProgressChange={(d) => setDone(d)} />
      </WarSection>
    </div>
  );
};
