import React, { useState } from 'react';
import { WarMetricStrip, WarSection, WarNotice, WarFilterTabs, WarChecklist, WarDataTable } from '../WarAppPrimitives';

// Paper 11 — Strategic Comms Ethics & Classification Matrix
export const Paper11App: React.FC = () => {
  const [tier, setTier] = useState('ALL');
  const rows = [
    { tier: 'Transparent Info', label: 'Published grid outage logs & WHO/PAHO safety alerts', rationale: 'Factual, verifiable, attributed openly — builds durable credibility.' },
    { tier: 'Transparent Info', label: 'Official exchange-rate & wage-to-staples math', rationale: 'Reduces information asymmetry and protects ordinary households.' },
    { tier: 'Transparent Info', label: 'CAP radio advisories & Stasi-archive preservation notices', rationale: 'Prevents panic and preserves pensions, deeds, and legal history.' },
    { tier: 'Civic Culture', label: 'Cacerolazos, mourning ribbons & José Martí quotes', rationale: 'Non-violent cultural traditions with deep comparative historical roots.' },
    { tier: 'Civic Culture', label: 'Diaspora family dialogue & reconciliation framing', rationale: 'Lowers fear of retribution and supports peaceful transitions.' },
    { tier: 'Conditional', label: 'Amnesty pledges, pension & housing-title guarantees', rationale: 'Valid only when enacted by legitimate sovereign democratic institutions.' },
    { tier: 'Excluded', label: 'Fabricated double-agent or escape-flight rumors', rationale: 'Triggers internal purges, violent crackdowns, and total credibility collapse.' },
    { tier: 'Excluded', label: 'Spoofed news sites, doxxing families, drone stalking', rationale: 'Violates privacy/anti-impersonation norms and harms non-official citizens.' },
    { tier: 'Excluded', label: 'Smuggling drop-kits or workplace/telecom sabotage', rationale: 'Unsafe, illegal operational directives excluded from this dossier.' },
  ];
  const shown = tier === 'ALL' ? rows : rows.filter((r) => r.tier === tier);

  return (
    <div className="space-y-5">
      <WarNotice title="Core Finding:">
        Comparative transitions (Poland 1989, Chile 1988, South Africa 1990–94) show deceptive rumors collapse trust and escalate internal violence, while calm, verifiable transparency endures.
      </WarNotice>
      <WarFilterTabs
        value={tier}
        onChange={setTier}
        options={[
          { value: 'ALL', label: 'All Tiers', count: rows.length },
          { value: 'Transparent Info', label: 'Transparent' },
          { value: 'Civic Culture', label: 'Civic Culture' },
          { value: 'Conditional', label: 'Conditional' },
          { value: 'Excluded', label: 'Excluded' },
        ]}
      />
      <WarDataTable
        columns={[
          { key: 'tier', label: 'Classification' },
          { key: 'label', label: 'Theme / Concept' },
          { key: 'rationale', label: 'Evidence-Based Assessment' },
        ]}
        rows={shown.map((r) => ({
          tier: (
            <span className={`font-medium whitespace-nowrap ${
              r.tier === 'Transparent Info' ? 'text-emerald-400' :
              r.tier === 'Civic Culture' ? 'text-sky-400' :
              r.tier === 'Conditional' ? 'text-amber-300' : 'text-rose-400'
            }`}>{r.tier}</span>
          ),
          label: <span className="text-slate-100">{r.label}</span>,
          rationale: r.rationale,
        }))}
      />
    </div>
  );
};

// Paper 12 — Public Accountability vs. Cohesion (Items 1–20)
export const Paper12App: React.FC = () => {
  const [cat, setCat] = useState('ALL');
  const [litersDiverted, setLitersDiverted] = useState(50000);
  const hospitalHours = Math.round(litersDiverted / 120); // illustrative 120 L/hr hospital generator

  const items = [
    { id: 1, cat: 'Accountability', title: '"Zero-Blackout" Map', status: 'Permitted w/ Method', note: 'Distinguish critical hospitals/water pumps from residential privilege.' },
    { id: 2, cat: 'Accountability', title: 'GAESA Import / Supply Disclosures', status: 'Permitted', note: 'Cite only verified public customs manifests or audited filings.' },
    { id: 3, cat: 'Accountability', title: 'Children/Grandchildren Passport Rolls', status: 'Excluded', note: 'Privacy violation punishing non-official family members.' },
    { id: 4, cat: 'Accountability', title: 'Private Residence Drone Surveillance', status: 'Excluded', note: 'Invasive and potentially unlawful; use public registries only.' },
    { id: 5, cat: 'Accountability', title: 'Medical-Service Revenue vs. Clinics', status: 'Strong Framing', note: 'Objective fiscal comparison of published revenue vs. clinic capacity.' },
    { id: 9, cat: 'Accountability', title: 'Fuel Ledger Opportunity-Cost Framing', status: 'Strong Framing', note: 'Convert verified fuel volumes into equivalent hospital-generator hours.' },
    { id: 10, cat: 'Accountability', title: 'Gold Reserve Rumor Seeding', status: 'Split', note: 'Verified audits allowed; fabricated financial rumors excluded.' },
    { id: 13, cat: 'Civil-Military', title: 'Unconditional Amnesty Pledges', status: 'Legal Caution', note: 'Only sovereign Cuban legislatures/courts may enact binding amnesty.' },
    { id: 14, cat: 'Civil-Military', title: 'Commander Escape-Flight Rumors', status: 'Excluded', note: 'Fabricated disinformation sparks purges and breaks trust.' },
    { id: 17, cat: 'Civil-Military', title: 'Double-Agent Paranoia Drops', status: 'Excluded', note: 'High risk of wrongful arrests, torture, and internal escalation.' },
    { id: 18, cat: 'Civil-Military', title: 'Vehicle / Equipment Sabotage Directives', status: 'Excluded', note: 'Sabotage instructions outside permissible guidance.' },
    { id: 19, cat: 'Civil-Military', title: 'Constitutional Duty Framing', status: 'Historical Precedent', note: 'Successful transitions frame militaries as protectors of citizens.' },
    { id: 20, cat: 'Civil-Military', title: 'DDR Explainer Cards', status: 'Post-Decision Only', note: 'Valid strictly once a real legislative DDR plan is adopted.' },
  ];

  const shown = cat === 'ALL' ? items : items.filter((i) => i.cat === cat);

  return (
    <div className="space-y-5">
      <WarSection title="Fuel Opportunity-Cost Converter (Item 9)" subtitle="Illustrative framing translating verified fuel volumes into equivalent generator hours (nominal 120 L/hr hospital backup unit)">
        <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#C9D1D9]">Verified diesel volume (liters)</span>
              <span className="font-mono tabular-nums text-white">{litersDiverted.toLocaleString()} L</span>
            </div>
            <input type="range" min={1000} max={250000} step={1000} value={litersDiverted} onChange={(e) => setLitersDiverted(Number(e.target.value))} className="w-full accent-emerald-500 cursor-pointer" />
          </div>
          <div className="shrink-0 md:text-right border-t md:border-t-0 md:border-l border-[#21262D] pt-3 md:pt-0 md:pl-5">
            <p className="text-xs text-[#8B949E]">Equivalent backup runtime</p>
            <p className="text-xl font-semibold tabular-nums text-emerald-400">{hospitalHours.toLocaleString()} hrs</p>
            <p className="text-[11px] text-[#6E7681]">~{(hospitalHours / 24).toFixed(1)} hospital-days</p>
          </div>
        </div>
      </WarSection>

      <WarFilterTabs
        value={cat}
        onChange={setCat}
        options={[
          { value: 'ALL', label: 'All Selected Items', count: items.length },
          { value: 'Accountability', label: 'Cat. 1 Accountability' },
          { value: 'Civil-Military', label: 'Cat. 2 Civil-Military' },
        ]}
      />
      <WarDataTable
        columns={[
          { key: 'id', label: '#', align: 'right' },
          { key: 'title', label: 'Concept' },
          { key: 'status', label: 'Assessment' },
          { key: 'note', label: 'Policy Note' },
        ]}
        rows={shown.map((i) => ({
          id: i.id,
          title: <span className="font-medium text-slate-100">{i.title}</span>,
          status: <span className={i.status === 'Excluded' ? 'text-rose-400' : i.status.includes('Strong') ? 'text-emerald-400' : 'text-amber-300'}>{i.status}</span>,
          note: i.note,
        }))}
      />
    </div>
  );
};

// Paper 13 — Energy Transparency & Civic Symbolism Library (Items 21–50)
export const Paper13App: React.FC = () => {
  const [cat, setCat] = useState('ALL');
  const entries = [
    { id: '21', cat: 'Energy', title: 'Maintenance Audit Comparisons', note: 'Pair historical hotel spending with honest acknowledgment of sanctions/fuel limits.' },
    { id: '26', cat: 'Energy', title: 'Predictive Water-Pump Failure Alerts', note: 'High humanitarian value — calm municipal advisories tied to grid logs.' },
    { id: '27', cat: 'Energy', title: 'Boiler & Refinery Safety Alerts', note: 'Protects workers at aging thermal plants (Guiteras, Nico López).' },
    { id: '28', cat: 'Energy', title: 'Solar Daytime vs. Battery Reality', note: 'Solar cuts daytime fuel burn but cannot replace nighttime baseload without storage.' },
    { id: '29', cat: 'Energy', title: 'Tourism Reporting (−62%)', note: 'Cite official ONEI Jan–Jul 2026 stats accurately without sensationalism.' },
    { id: '31', cat: 'Comms', title: 'Offline Mesh Apps (Briar/Bridgefy)', note: 'Standard disaster-relief tech; clandestine smuggling playbooks excluded.' },
    { id: '34', cat: 'Comms', title: '60-Second Spanish Audio Bulletins', note: 'Low-bandwidth format effective over degraded cellular links.' },
    { id: '35', cat: 'Comms', title: 'State Media Spoof Clones', note: 'Excluded — deceptive impersonation erodes trust; labeled satire is distinct.' },
    { id: '36', cat: 'Comms', title: 'ETECSA Insider Sabotage Appeals', note: 'Excluded — endangers workers and constitutes sabotage directive.' },
    { id: '38', cat: 'Comms', title: 'Shortwave / AM Cultural Radio', note: 'Zero-internet resilient medium during prolonged blackouts.' },
    { id: '41–42', cat: 'Culture', title: 'Cacerolazos & Mourning Ribbons', note: 'Widely documented peaceful acoustic and symbolic civic traditions.' },
    { id: '43 & 46', cat: 'Culture', title: 'Currency Defacement / Stencils', note: 'Excluded as property-damage directives; high criminal penalties locally.' },
    { id: '44', cat: 'Culture', title: 'Reclaiming José Martí', note: 'Unifying moral language on liberty and dignity across viewpoints.' },
    { id: '45', cat: 'Culture', title: 'Visual House Markers ("Red Door")', note: 'High personal-safety risk note — exposes residents in monitored areas.' },
  ];
  const shown = cat === 'ALL' ? entries : entries.filter((e) => e.cat === cat);

  return (
    <div className="space-y-5">
      <WarFilterTabs
        value={cat}
        onChange={setCat}
        options={[
          { value: 'ALL', label: 'All Categories', count: entries.length },
          { value: 'Energy', label: 'Cat. 3 Energy (21–30)' },
          { value: 'Comms', label: 'Cat. 4 Comms (31–40)' },
          { value: 'Culture', label: 'Cat. 5 Culture (41–50)' },
        ]}
      />
      <WarDataTable
        columns={[
          { key: 'id', label: 'Item' },
          { key: 'cat', label: 'Category' },
          { key: 'title', label: 'Concept' },
          { key: 'note', label: 'Assessment & Boundary' },
        ]}
        rows={shown.map((e) => ({
          id: <span className="font-mono text-[#79C0FF]">{e.id}</span>,
          cat: e.cat,
          title: <span className="font-medium text-slate-100">{e.title}</span>,
          note: e.note,
        }))}
      />
    </div>
  );
};

// Paper 14 — Rumor Verification & Pre-Bunking Desk (Items 51–80)
export const Paper14App: React.FC = () => {
  const [score, setScore] = useState(0);
  const principles = [
    { item: '71', name: 'Cuban-Led Civilian Goal', desc: 'Reduces defensive nationalism by stressing domestically chosen governance.' },
    { item: '72', name: 'Pre-Bunking Known Tactics', desc: 'Explains recycled clips and outage spikes before rumors trigger panic.' },
    { item: '73', name: 'De-Escalating Vigilante Fear', desc: 'Due process and non-retribution lower the cost of peaceful change.' },
    { item: '74', name: 'Housing Security Clarity', desc: 'Addresses deep anxiety over mass evictions during property-claim reform.' },
    { item: '78', name: 'Calm, Measured Tone', desc: 'Steady factual voices consistently outperform apocalyptic broadcasts.' },
    { item: '79', name: 'Rapid Rumor Verification Desk', desc: 'Timestamped, source-linked fact checks stop dangerous stampedes.' },
  ];

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'Verification Checks Passed', value: `${score} / 5`, note: score === 5 ? 'Ready to publish' : 'Hold pending verification', tone: score === 5 ? 'positive' : 'warning' },
          { label: 'Highest-Durability Category', value: 'Cat. 8', note: 'Items 71–80 counter-disinfo' },
          { label: 'Citizen Watchlists (51/56)', value: 'Excluded', note: 'Mob-justice / false-accusation risk', tone: 'danger' },
          { label: 'Personal Harassment (68)', value: 'Excluded', note: 'Official OFAC/State notices only', tone: 'danger' },
        ]}
      />

      <WarSection title="Rapid Rumor-Verification Desk Checklist" subtitle="Run every breaking crisis claim through all 5 gates before amplification">
        <WarChecklist
          storageKey="war_14_verify"
          onProgressChange={(d) => setScore(d)}
          items={[
            { id: 'r1', title: '1. Primary source identified & attributed', detail: 'Named institutional release, verified manifest, or direct first-hand record — never anonymous chain messages.' },
            { id: 'r2', title: '2. Timestamp & geolocation checked', detail: 'Confirm video/photo is not recycled from an earlier blackout, storm, or third country.' },
            { id: 'r3', title: '3. Independent second corroboration', detail: 'Cross-check across at least two unrelated, reliable sources.' },
            { id: 'r4', title: '4. Privacy & non-retribution check', detail: 'No doxxing of private citizens, innocent relatives, medical patients, or unverified accusations.' },
            { id: 'r5', title: '5. Calm, non-alarmist wording', detail: 'State clearly what is verified, what remains uncertain, and when the next update publishes.' },
          ]}
        />
      </WarSection>

      <WarSection title="Evidence-Based Counter-Disinformation Principles (Category 8)">
        <WarDataTable
          columns={[
            { key: 'item', label: '#' },
            { key: 'name', label: 'Principle' },
            { key: 'desc', label: 'Why It Works' },
          ]}
          rows={principles.map((p) => ({
            item: <span className="font-mono text-[#79C0FF]">{p.item}</span>,
            name: <span className="font-medium text-slate-100">{p.name}</span>,
            desc: p.desc,
          }))}
        />
      </WarSection>
    </div>
  );
};

// Paper 15 — Wage-to-Staples Calculator & CAP Transition Bulletin Composer
export const Paper15App: React.FC = () => {
  const [monthlySalaryCup, setMonthlySalaryCup] = useState(4200);
  const [cupPerUsd, setCupPerUsd] = useState(340);
  const [eggCartonUsd, setEggCartonUsd] = useState(8.5);
  const [riceLbUsd, setRiceLbUsd] = useState(1.2);
  const [oilLiterUsd, setOilLiterUsd] = useState(4.5);

  const hourlyUsd = (monthlySalaryCup / cupPerUsd) / 160;
  const staples = [
    { item: 'Carton of 30 eggs', priceUsd: eggCartonUsd, hours: eggCartonUsd / Math.max(hourlyUsd, 0.01) },
    { item: '1 lb rice', priceUsd: riceLbUsd, hours: riceLbUsd / Math.max(hourlyUsd, 0.01) },
    { item: '1 L cooking oil', priceUsd: oilLiterUsd, hours: oilLiterUsd / Math.max(hourlyUsd, 0.01) },
  ];

  const [alertHeadline, setAlertHeadline] = useState('Municipal Water & Clinic Generator Update');
  const [alertSeverity, setAlertSeverity] = useState('Moderate');
  const [alertArea, setAlertArea] = useState('La Habana · Designated Clinics');
  const [alertBody, setAlertBody] = useState('Potable water tankers operating 08:00–16:00. Boil drinking water 1 min or use WHO bleach ratio. Emergency clinic generators remain fueled.');

  const capJson = JSON.stringify(
    {
      protocol: 'CAP-1.2-DEMO',
      status: 'Draft (Requires Authorized Agency Signature)',
      msgType: 'Alert',
      info: {
        category: 'Safety',
        severity: alertSeverity,
        headline: alertHeadline,
        areaDesc: alertArea,
        description: alertBody,
      },
    },
    null,
    2
  );

  return (
    <div className="space-y-5">
      <WarMetricStrip
        items={[
          { label: 'Monthly Pay in USD (Street)', value: `$${(monthlySalaryCup / cupPerUsd).toFixed(2)}`, note: 'Illustrative user inputs' },
          { label: 'Implied Hourly Wage', value: `$${hourlyUsd.toFixed(3)}/hr`, note: 'Assuming 160 hrs/month' },
          { label: 'Work-Hours for 30 Eggs', value: `${staples[0].hours.toFixed(1)} hrs`, note: `$${eggCartonUsd.toFixed(2)} reference`, tone: 'warning' },
          { label: 'Transition Alert Standard', value: 'CAP 1.2', note: 'Authorized broadcast only' },
        ]}
      />

      <WarSection title='"Wage-to-Staples" Purchasing-Power Calculator (Item 89)' subtitle="Adjust nominal salary, street FX rate, and prices to compute hours of work per essential item">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 space-y-3 text-xs">
            {[
              { label: 'Monthly salary (CUP)', v: monthlySalaryCup, s: setMonthlySalaryCup, min: 1500, max: 25000, step: 100 },
              { label: 'Reference FX rate (CUP / USD)', v: cupPerUsd, s: setCupPerUsd, min: 24, max: 600, step: 5 },
              { label: '30 eggs price (USD)', v: eggCartonUsd, s: setEggCartonUsd, min: 1, max: 20, step: 0.5 },
              { label: '1 lb rice price (USD)', v: riceLbUsd, s: setRiceLbUsd, min: 0.2, max: 5, step: 0.1 },
              { label: '1 L oil price (USD)', v: oilLiterUsd, s: setOilLiterUsd, min: 1, max: 12, step: 0.25 },
            ].map((f) => (
              <div key={f.label} className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#C9D1D9]">{f.label}</span>
                  <span className="font-mono tabular-nums text-white">{f.v}</span>
                </div>
                <input type="range" min={f.min} max={f.max} step={f.step} value={f.v} onChange={(e) => f.s(Number(e.target.value))} className="w-full accent-amber-500 cursor-pointer" />
              </div>
            ))}
          </div>
          <WarDataTable
            columns={[
              { key: 'item', label: 'Staple Item' },
              { key: 'price', label: 'Price (USD)', align: 'right' },
              { key: 'hours', label: 'Work-Hours Needed', align: 'right' },
            ]}
            rows={staples.map((st) => ({
              item: <span className="font-medium text-slate-100">{st.item}</span>,
              price: `$${st.priceUsd.toFixed(2)}`,
              hours: <span className="text-amber-300 font-semibold">{st.hours.toFixed(1)} hrs</span>,
            }))}
          />
        </div>
      </WarSection>

      <WarSection title="Common Alerting Protocol (CAP) Draft Composer (Item 91)" subtitle="Draft format only — real activation requires authorized humanitarian or transition agencies">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 space-y-3 text-xs">
            <input type="text" value={alertHeadline} onChange={(e) => setAlertHeadline(e.target.value)} className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-white" placeholder="Headline" />
            <div className="grid grid-cols-2 gap-2">
              <select value={alertSeverity} onChange={(e) => setAlertSeverity(e.target.value)} className="bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-white">
                <option>Minor</option>
                <option>Moderate</option>
                <option>Severe</option>
                <option>Extreme</option>
              </select>
              <input type="text" value={alertArea} onChange={(e) => setAlertArea(e.target.value)} className="bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-white" placeholder="Coverage area" />
            </div>
            <textarea rows={3} value={alertBody} onChange={(e) => setAlertBody(e.target.value)} className="w-full bg-[#161B22] border border-[#30363D] rounded-lg p-3 text-white" />
          </div>
          <pre className="bg-[#0d1117] border border-[#30363D] rounded-lg p-4 text-[11px] font-mono text-emerald-300 overflow-x-auto">{capJson}</pre>
        </div>
      </WarSection>
    </div>
  );
};
