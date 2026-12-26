import React, { useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
} from 'recharts';
import { WarMetricStrip, WarSection, WarNotice, WarFilterTabs, WarChecklist, WarDataTable } from '../WarAppPrimitives';

// Paper 31 — Legitimacy Forfeiture & Defensive Psychology Diagnostics
export const Paper31App: React.FC = () => {
  const [tab, setTab] = useState('constructs');
  const [activeDefenses, setActiveDefenses] = useState<Record<string, boolean>>({});

  const constructs = [
    { id: 1, name: 'Social Contract Violation', author: 'Locke / Acemoglu & Robinson', proxy: 'Share of budget returning citizen welfare vs. rent overhead' },
    { id: 2, name: 'Asymmetric Risk Exposure', author: 'Taleb (Skin in the Game)', proxy: 'Outcome divergence between policy authors & regulated citizens' },
    { id: 3, name: 'Rent-Seeking vs. Value Creation', author: 'Krueger (1974) / Tullock', proxy: 'Lobbying spend correlated with subsidies, tariffs & licensing barriers' },
    { id: 4, name: 'Inversion of Public Purpose', author: 'Merton (goal displacement)', proxy: 'Internal compliance metrics vs. end-user mission completion' },
    { id: 5, name: 'Erosion of Consent', author: 'Weber / Tom Tyler', proxy: 'Longitudinal trust (Pew 17%) vs. tax compliance & recruitment' },
    { id: 6, name: 'Moral Hazard in Public Office', author: 'Arrow / Holmström', proxy: 'Repeat rights violations under immunity vs. individual liability' },
    { id: 7, name: 'Captured State Threshold', author: 'Stigler (1971) / Carpenter', proxy: 'Rulemaking mirroring trade associations vs. public submissions' },
    { id: 8, name: 'Information Asymmetry Abuse', author: 'Stiglitz / Akerlof', proxy: 'FOIA exemption rate, over-classification & readability grade level' },
    { id: 9, name: 'Fiduciary Duty Breach', author: 'Public-trust doctrine', proxy: 'Unfunded pension shifts & off-budget accounting' },
    { id: 10, name: 'Intergenerational Cost Shifting', author: 'Rawls (just savings)', proxy: 'Primary deficit & net interest/revenue ratio (~19.5% FY 2026)' },
  ];

  const defenses = [
    { id: 'd11', name: '11. Cognitive Dissonance (Festinger, 1957)', desc: 'Rationalizing systemic failure to preserve moral self-image.' },
    { id: 'd12', name: '12. Defensive Routines (Argyris, 1990)', desc: 'Single-loop PR adjustments instead of double-loop assumption checks.' },
    { id: 'd13', name: '13. Escalation of Commitment (Staw, 1976)', desc: 'Pouring more funds into failing programs to avoid admitting error.' },
    { id: 'd14', name: '14. Threat-Rigidity (Staw et al., 1981)', desc: 'Restricting info flow and punishing dissent exactly when openness is needed.' },
    { id: 'd15', name: '15. Moral Disengagement (Bandura, 1999)', desc: 'Euphemisms and diffused responsibility neutralizing personal guilt.' },
    { id: 'd16', name: '16. Bystander Effect (Darley & Latané, 1968)', desc: 'Pluralistic ignorance inside ministries producing collective silence.' },
    { id: 'd17', name: '17. Identity Fusion (Swann et al.)', desc: 'Experiencing policy critique emotionally as an attack on personal self-worth.' },
    { id: 'd18', name: '18. Strategic Scapegoating', desc: 'Blaming mid-level staff while leaving executive incentives untouched.' },
    { id: 'd19', name: '19. Paranoia & Loyalty Tests', desc: 'Replacing competence/candor with loyalty tests (information paradox).' },
    { id: 'd20', name: '20. Awakening Catalyst Gap', desc: 'Absence of exogenous shock, archival release, or peer-norm shift.' },
  ];

  const observedCount = Object.values(activeDefenses).filter(Boolean).length;

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'Legitimacy Constructs', value: '10', note: 'Chapter 1 testable proxies' },
          { label: 'Defenses Flagged in Case', value: `${observedCount} / 10`, note: 'Self-diagnostic toggle state', tone: observedCount >= 4 ? 'warning' : 'default' },
          { label: 'Baseline Trust Anchor', value: '17%', note: 'Pew federal trust index' },
          { label: 'Fiscal Shift Proxy', value: '~19.5%', note: 'FY 2026 net interest / revenue' },
        ]}
      />

      <WarFilterTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: 'constructs', label: 'Ch. 1 · Legitimacy Constructs', count: 10 },
          { value: 'defenses', label: 'Ch. 2 · Defensive Equilibrium Diagnostic', count: 10 },
        ]}
      />

      {tab === 'constructs' ? (
        <WarDataTable
          columns={[
            { key: 'id', label: '#', align: 'right' },
            { key: 'name', label: 'Construct' },
            { key: 'author', label: 'Theoretical Lineage' },
            { key: 'proxy', label: 'Empirical Proxy' },
          ]}
          rows={constructs.map((c) => ({
            id: c.id,
            name: <span className="font-medium text-slate-100 whitespace-nowrap">{c.name}</span>,
            author: <span className="text-[#79C0FF]">{c.author}</span>,
            proxy: c.proxy,
          }))}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {defenses.map((d) => {
            const on = Boolean(activeDefenses[d.id]);
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setActiveDefenses((prev) => ({ ...prev, [d.id]: !prev[d.id] }))}
                className={`text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                  on ? 'bg-amber-950/25 border-amber-500/40' : 'bg-[#0d1117] border-[#30363D] hover:bg-[#161B22]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-100">{d.name}</span>
                  <span className={`text-[11px] shrink-0 ${on ? 'text-amber-300' : 'text-[#6E7681]'}`}>
                    {on ? 'Observed' : 'Mark'}
                  </span>
                </div>
                <p className="text-xs text-[#8B949E] mt-1 leading-relaxed">{d.desc}</p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// Paper 32 — 10 Insider Action Protocols & First-Mover Stag-Hunt Simulator
export const Paper32App: React.FC = () => {
  const [retaliationRisk, setRetaliationRisk] = useState(70);
  const [shieldingStrength, setShieldingStrength] = useState(40);
  const [coalitionSize, setCoalitionSize] = useState(3);
  const [done, setDone] = useState(0);

  // Conceptual Granovetter threshold model
  const effectiveCost = Math.max(0, Math.round(retaliationRisk / Math.sqrt(Math.max(1, coalitionSize)) - shieldingStrength * 0.65));
  const crossed = effectiveCost <= 20;

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'Insider Protocols Verified', value: `${done} / 10`, note: 'Auditable hands-tying artifacts', tone: done >= 7 ? 'positive' : 'default' },
          { label: 'Effective First-Mover Cost', value: `${effectiveCost} pts`, note: crossed ? 'Past tipping threshold' : 'Above threshold (stalled)', tone: crossed ? 'positive' : 'warning' },
          { label: 'Coalition Peers Acting', value: String(coalitionSize), note: 'Lowers individual retaliation load' },
          { label: 'Core Test', value: 'Costly Action', note: 'Cheap talk fails after trust collapse' },
        ]}
      />

      <WarSection title="First-Mover Coordination Simulator (Granovetter Threshold, Item 24)" subtitle="Conceptual model showing how shielding (IG/bounties) and simultaneous coalition sign-on break silence equilibria">
        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1">
            <div className="flex justify-between"><span>Career Retaliation Risk</span><span className="font-mono text-white">{retaliationRisk}</span></div>
            <input type="range" min={10} max={100} value={retaliationRisk} onChange={(e) => setRetaliationRisk(Number(e.target.value))} className="w-full accent-rose-500 cursor-pointer" />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between"><span>External Shielding / Bounty</span><span className="font-mono text-white">{shieldingStrength}</span></div>
            <input type="range" min={0} max={100} value={shieldingStrength} onChange={(e) => setShieldingStrength(Number(e.target.value))} className="w-full accent-emerald-500 cursor-pointer" />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between"><span>Simultaneous Coalition Size</span><span className="font-mono text-white">{coalitionSize} peers</span></div>
            <input type="range" min={1} max={15} value={coalitionSize} onChange={(e) => setCoalitionSize(Number(e.target.value))} className="w-full accent-blue-500 cursor-pointer" />
          </div>
        </div>
      </WarSection>

      <WarSection title="Ten Verifiable Insider Action Protocols (Items 31–40)">
        <WarChecklist
          storageKey="war_32_protocols"
          onProgressChange={(d) => setDone(d)}
          items={[
            { id: 'p31', title: '31. Immediate Unilateral Recusal', detail: 'Timestamped written recusal on public docket covering holdings & former employers.' },
            { id: 'p32', title: '32. Open-Ledger Conflict Disclosure', detail: 'Searchable CSV/JSON log of holdings, lobbyist calendars & decision memos (no 4:55 PM Friday scans).' },
            { id: 'p33', title: '33. End Secret Settlement NDAs', detail: 'Refuse NDAs masking misconduct or repeat offenders (preserve victim PII protection only).' },
            { id: 'p34', title: '34. Independent Whistleblower Routing', detail: 'Direct anonymous routing straight to external IG / Ombudsman bypassing accused supervisors.' },
            { id: 'p35', title: '35. Voluntary Sunset Clauses', detail: 'Embed automatic 3–7 year expiration and re-justification triggers in new rules & fees.' },
            { id: 'p36', title: '36. Plain-Language Single-Subject Rules', detail: '1-page impact summary (cost, beneficiaries, metric, owner) with 72-hr public window.' },
            { id: 'p37', title: '37. Narrowed Personal Liability', detail: 'Remove immunity shields for willful, documented constitutional violations with clear mens rea.' },
            { id: 'p38', title: '38. Blameless Public Post-Mortems', detail: 'Publish root-cause analyses of failed programs alongside actual termination/reallocation.' },
            { id: 'p39', title: '39. Principled Resignation in Protest', detail: 'Place written factual objections on official record before exiting (no silent NDA departure).' },
            { id: 'p40', title: '40. Unscripted Cross-Examination', detail: 'Quarterly open hearings fielding unvetted questions from critics and auditors with live data.' },
          ]}
        />
      </WarSection>
    </div>
  );
};

// Paper 33 — Structural Economics & Mixed-Methods Blueprint Studio
export const Paper33App: React.FC = () => {
  const [agentUtility, setAgentUtility] = useState(80);
  const [principalUtility, setPrincipalUtility] = useState(35);
  const deltaU = agentUtility - principalUtility;

  const levers = [
    { id: 41, lever: 'Multi-Vendor Procurement', hyp: 'Modular lots cut lock-in & overruns', tradeOff: 'Higher integration coordination' },
    { id: 42, lever: 'Rolling ZBB (15%–25%/yr)', hyp: 'Cuts inertia sustainably (vs. full annual)', tradeOff: 'Analytical staffing load' },
    { id: 44, lever: 'Blind Trust / Broad Index', hyp: 'Lowers abnormal-return trading spikes', tradeOff: 'Spouse/private-firm tax mechanics' },
    { id: 45, lever: 'Algorithmic Auditability', hyp: 'Open specs improve automated denial fairness', tradeOff: 'Gaming risk if fraud weights public' },
    { id: 49, lever: 'Real-Time Open Auctions', hyp: 'Lowers unit prices vs. sole-source awards', tradeOff: 'Emergency speed vs. protest delays' },
    { id: 50, lever: 'Swiss-Style Debt Brake', hyp: 'Curbs structural deficits across cycles', tradeOff: 'Needs recession escape clause' },
  ];

  return (
    <div className="space-y-5">
      <WarSection title="Principal–Agent Utility Divergence Explorer (Item 51)" subtitle="ΔU = U_agent(budget, tenure, exit options) − U_principal(welfare, tax cost, rule of law)">
        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-center text-xs">
          <div className="space-y-1">
            <div className="flex justify-between"><span>U_agent (insider payoff)</span><span className="font-mono text-white">{agentUtility}</span></div>
            <input type="range" min={0} max={100} value={agentUtility} onChange={(e) => setAgentUtility(Number(e.target.value))} className="w-full accent-amber-500 cursor-pointer" />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between"><span>U_principal (citizen welfare)</span><span className="font-mono text-white">{principalUtility}</span></div>
            <input type="range" min={0} max={100} value={principalUtility} onChange={(e) => setPrincipalUtility(Number(e.target.value))} className="w-full accent-emerald-500 cursor-pointer" />
          </div>
          <div className="bg-[#161B22] rounded-lg p-3 text-center">
            <p className="text-[#8B949E]">Agency Divergence (ΔU)</p>
            <p className={`text-xl font-semibold tabular-nums mt-0.5 ${deltaU > 25 ? 'text-rose-400' : deltaU > 0 ? 'text-amber-300' : 'text-emerald-400'}`}>
              {deltaU > 0 ? `+${deltaU}` : deltaU}
            </p>
          </div>
        </div>
      </WarSection>

      <WarSection title="Structural Economics Levers (Chapter 5)">
        <WarDataTable
          columns={[
            { key: 'id', label: '#', align: 'right' },
            { key: 'lever', label: 'Lever' },
            { key: 'hyp', label: 'Research Hypothesis' },
            { key: 'tradeOff', label: 'Control / Trade-Off' },
          ]}
          rows={levers.map((l) => ({
            id: l.id,
            lever: <span className="font-medium text-slate-100 whitespace-nowrap">{l.lever}</span>,
            hyp: l.hyp,
            tradeOff: l.tradeOff,
          }))}
        />
      </WarSection>

      <WarNotice title="Mixed-Methods Identification Strategy (Items 56–60):">
        Combines quantitative panels (Pew/Gallup, GAO improper payments, SEC Sec. 21F, FOIA times) with IRB-approved anonymized interviews, bipartite revolving-door graphs (<code className="font-mono">G = (V_agency ∪ V_firm, E)</code>), staggered DiD (Callaway–Sant’Anna 2021), and 3-tier archival triangulation.
      </WarNotice>
    </div>
  );
};

// Paper 34 — Global Reform Precedents & Empirical Benchmarks
export const Paper34App: React.FC = () => {
  const secData = [
    { fy: 'FY 2025 (48 awards)', millions: 60, fill: '#38bdf8' },
    { fy: 'FY 2026 (65 awards)', millions: 158, fill: '#10b981' },
  ];

  const cases = [
    { id: 61, case: 'Pendleton Act (1883)', trigger: 'Garfield assassination (1881)', outcome: 'Merit exams replaced spoils system', limit: 'Over-rigid dismissal rules later' },
    { id: 62, case: 'Church Committee (1975)', trigger: 'COINTELPRO/Watergate disclosures', outcome: 'FISA (1978) & intel oversight committees', limit: 'Post-9/11 crisis erosion' },
    { id: 63, case: 'South Africa TRC (1996–03)', trigger: 'Post-apartheid transition', outcome: 'Peaceful constitutional transition w/ truth record', limit: 'Perceived impunity grievances' },
    { id: 64, case: 'German Stasi Archives (1991)', trigger: 'Citizens halted shredding (1989)', outcome: 'Victim access + informant vetting law', limit: 'Lifelong third-party privacy redactions' },
    { id: 65, case: 'Singapore CPIB (1952–Present)', trigger: 'Zero-tolerance bureau + high pay', outcome: '#3 / 182 least corrupt · CPI score 84/100', limit: 'Restricted speech pluralism' },
    { id: 66, case: 'Sweden Access Law (1766)', trigger: 'Oldest FOI constitutional rule', outcome: 'Default presumed public openness', limit: 'Requires trained archival staff' },
    { id: 67, case: 'SEC Dodd-Frank (2010–2026)', trigger: '10%–30% bounty + Sec. 21F shield', outcome: '>$2.2B paid; >$11B ordered remedies', limit: 'Skews toward securities vs. safety' },
    { id: 68, case: 'Iceland Post-2008 Prosecutions', trigger: 'Special Prosecutor pursued execs', outcome: '~26–29 bankers jailed (74–96+ yrs)', limit: 'Smaller homogeneous banking system' },
  ];

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'SEC Whistleblower Cumulative', value: '>$2.2B', note: '>$11B ordered remedies (>440 paid)', tone: 'positive' },
          { label: 'SEC FY 2026 Awards', value: '>$158M', note: '65 awards (up from ~$60M FY25)', tone: 'positive' },
          { label: 'Singapore CPI Rank', value: '#3 / 182', note: 'Score 84/100 (#1 Asia-Pacific)', tone: 'positive' },
          { label: 'Iceland Bankers Sentenced', value: '26–29', note: '74–96+ combined prison years' },
        ]}
      />

      <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4">
        <h3 className="text-sm font-semibold text-slate-100">SEC Dodd-Frank Whistleblower Awards ($M) — FY 2025 vs. FY 2026</h3>
        <div className="h-48 w-full mt-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={secData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#21262D" />
              <XAxis dataKey="fy" tick={{ fill: '#8B949E', fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `$${v}M`} tick={{ fill: '#8B949E', fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [`~$${v}M`, 'Awards Paid']} contentStyle={{ backgroundColor: '#161B22', border: '1px solid #30363D', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="millions" radius={[6, 6, 0, 0]} maxBarSize={96}>
                {secData.map((d) => <Cell key={d.fy} fill={d.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <WarSection title="Historical Reform & Accountability Precedents (Chapter 7)">
        <WarDataTable
          columns={[
            { key: 'id', label: '#', align: 'right' },
            { key: 'case', label: 'Precedent' },
            { key: 'trigger', label: 'Trigger / Mechanism' },
            { key: 'outcome', label: 'Verified Outcome' },
            { key: 'limit', label: 'Key Caveat' },
          ]}
          rows={cases.map((c) => ({
            id: c.id,
            case: <span className="font-medium text-slate-100 whitespace-nowrap">{c.case}</span>,
            trigger: c.trigger,
            outcome: <span className="text-emerald-300/90">{c.outcome}</span>,
            limit: c.limit,
          }))}
        />
      </WarSection>
    </div>
  );
};

// Paper 35 — Constitutional Restoration & Final Thesis Test Lab
export const Paper35App: React.FC = () => {
  const [checks, setChecks] = useState(0);
  const restorations = [
    { id: 81, domain: 'Non-Delegation Doctrine', anchor: 'Art. I, §1 · Gundy (2019)', note: 'Require Congress to vote on defined "major rules."' },
    { id: 82, domain: 'Post-Chevron Review', anchor: 'Loper Bright (2024)', note: 'Track whether statutory precision improves (2025–2030).' },
    { id: 83, domain: '4th Amendment Broker Data', anchor: 'Carpenter (2018)', note: 'Warrants for sensitive commercial location/browsing purchases.' },
    { id: 84, domain: '1st Amendment Anti-Jawboning', anchor: 'NRA v. Vullo · Murthy (2024)', note: 'Ban coercive threats while permitting factual safety notices.' },
    { id: 85, domain: 'Asset Forfeiture Due Process', anchor: '5th & 14th Amendments', note: 'Conviction prerequisite + neutral general-fund routing.' },
    { id: 88, domain: 'Ending Secret Plea Bargains', anchor: 'CVRA · Epstein Acts (2025–26)', note: 'Judicial review & prior victim notification before NPAs/DPAs.' },
    { id: 89, domain: 'Federal Anti-SLAPP Deterrence', anchor: '30+ state statutes', note: 'Early dismissal + fee-shifting against abusive silencing suits.' },
    { id: 90, domain: 'Enforceable FOIA Penalties', anchor: 'FOIA · H.R. 185 (Dec 2026)', note: 'Private right of action, fee-shifting & release metadata logs.' },
  ];

  return (
    <div className="space-y-5">
      <WarNotice tone="neutral" title="Dissertation Abstract:">
        Institutional illegitimacy is an equilibrium produced by asymmetric risk, opaque records, defensive organizational routines, and concentrated lobbying incentives. Durable institutional redemption occurs only when irreversible transparency, symmetric legal accountability, and independent enforcement realign what rational actors inside the system must do to survive.
      </WarNotice>

      <WarSection title="Item 100 — Interactive Final Thesis Test" subtitle="Test whether any real-world institutional case passes equal application of raw-fact law">
        <WarChecklist
          storageKey="war_35_final_test"
          onProgressChange={(d) => setChecks(d)}
          items={[
            { id: 'ft1', title: '1. Ordinary citizen can submit verifiable evidence', detail: 'Clear, accessible public filing channel without insider gatekeepers.' },
            { id: 'ft2', title: '2. Zero retaliation or ruinous SLAPP lawfare', detail: 'Protected whistleblower routing + early dismissal/fee-shifting against abusive suits.' },
            { id: 'ft3', title: '3. No selective silence or indefinite stalling', detail: 'Statutory shot-clocks, FOIA release logs, and enforceable private right of action.' },
            { id: 'ft4', title: '4. Identical rule of law applied to senior officials', detail: 'Same evidentiary standard, liability, and remedy regardless of rank or party affiliation.' },
          ]}
        />
        <p className={`text-xs font-medium mt-2 ${checks === 4 ? 'text-emerald-400' : 'text-[#8B949E]'}`}>
          {checks === 4 ? 'Thesis benchmark satisfied — symmetric rule-of-law conditions met.' : `${checks} of 4 Thesis Test conditions verified.`}
        </p>
      </WarSection>

      <WarSection title="Constitutional & Legal Restoration Mechanisms (Chapter 9)">
        <WarDataTable
          columns={[
            { key: 'id', label: '#', align: 'right' },
            { key: 'domain', label: 'Domain' },
            { key: 'anchor', label: 'Legal Anchor' },
            { key: 'note', label: 'Mechanism' },
          ]}
          rows={restorations.map((r) => ({
            id: r.id,
            domain: <span className="font-medium text-slate-100 whitespace-nowrap">{r.domain}</span>,
            anchor: <span className="font-mono text-[#79C0FF] whitespace-nowrap">{r.anchor}</span>,
            note: r.note,
          }))}
        />
      </WarSection>
    </div>
  );
};
