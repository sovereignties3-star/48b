import React, { useState } from 'react';
import { 
  Shield, 
  FileText, 
  User, 
  CreditCard, 
  Users, 
  FileCode, 
  CheckCircle2, 
  AlertCircle, 
  Send, 
  RefreshCw, 
  Copy, 
  Check, 
  HeartHandshake,
  Tag
} from 'lucide-react';

export const CitiOfflineInsuranceConsole: React.FC = () => {
  const [activeFormTab, setActiveFormTab] = useState<'offer' | 'policy' | 'applicant' | 'beneficiary' | 'curl'>('offer');

  // Form states
  const [waveId, setWaveId] = useState('WAVE_2026_Q2_HK');
  const [campaignId, setCampaignId] = useState('CAMP_WEALTH_PROTECT');
  const [offerId, setOfferId] = useState('OFFER_LIFE_GLOBAL_01');

  const [productCode, setProductCode] = useState('CITI_TERM_LIFE_100');
  const [currency, setCurrency] = useState('USD');
  const [sumAssured, setSumAssured] = useState('1000000');
  const [premiumAmount, setPremiumAmount] = useState('4800');
  const [riders, setRiders] = useState({
    criticalIllness: true,
    accidentalDeath: true,
    totalDisability: false,
  });

  const [applicantName, setApplicantName] = useState("James Burvelo O'Callaghan III");
  const [applicantDob, setApplicantDob] = useState('1988-06-14');
  const [idNumber, setIdNumber] = useState('P948201948');
  const [sourceAccountId, setSourceAccountId] = useState('CITI-GL-4491-0012');

  const [beneficiaryName, setBeneficiaryName] = useState("Burvelo Dynasty Trust");
  const [relationship, setRelationship] = useState('Family Trust');
  const [allocationPercent, setAllocationPercent] = useState('100');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<any | null>(null);
  const [copiedCurl, setCopiedCurl] = useState(false);

  const curlCommand = `curl -X POST "https://sandbox.api.citibank.com/gcgapi/v1/insurance/policies/offline-booking" \\
  -H "Authorization: Bearer mock_citi_bearer_token" \\
  -H "client_id: citi_sandbox_client_id" \\
  -H "uuid: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" \\
  -H "Content-Type: application/json" \\
  -d '{
    "offerDetails": {
      "waveId": "${waveId}",
      "campaignId": "${campaignId}",
      "offerId": "${offerId}"
    },
    "policyDetails": {
      "insuranceProductCode": "${productCode}",
      "currencyCode": "${currency}",
      "sumAssured": ${sumAssured},
      "annualPremium": ${premiumAmount},
      "riders": ${JSON.stringify(riders)}
    },
    "applicant": {
      "name": "${applicantName}",
      "dateOfBirth": "${applicantDob}",
      "identificationNumber": "${idNumber}",
      "premiumSourceAccountId": "${sourceAccountId}"
    },
    "beneficiary": {
      "name": "${beneficiaryName}",
      "relationship": "${relationship}",
      "allocationPercentage": ${allocationPercent}
    }
  }'`;

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmissionResult(null);

    await new Promise((resolve) => setTimeout(resolve, 800));

    setSubmissionResult({
      status: 'POLICY_BOOKED_AND_BOUND',
      policyNumber: 'CITI-POL-' + Math.floor(10000000 + Math.random() * 90000000),
      underwriter: 'AIA / Citicorp Life Insurance Ltd',
      product: productCode,
      sumAssured: parseFloat(sumAssured),
      currency: currency,
      annualPremium: parseFloat(premiumAmount),
      effectiveDate: new Date().toISOString().split('T')[0],
      sourceAccountDebited: sourceAccountId,
      beneficiary: beneficiaryName,
      clearingAuditId: 'AUD-INS-' + Date.now().toString().slice(-6),
      timestamp: new Date().toISOString(),
    });

    setIsSubmitting(false);
  };

  const copyCurl = () => {
    navigator.clipboard.writeText(curlCommand);
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0C1E36] via-[#1A2639] to-[#0D1524] border border-[#234373] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-teal-600/20 border border-teal-500/40 flex items-center justify-center text-teal-400 shadow-md">
              <Shield className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl font-black text-white tracking-tight">Citi Offline Insurance Booking Manager</h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                  GCG API Insurance v1
                </span>
              </div>
              <p className="text-sm text-slate-300 mt-1">
                Bancassurance policy binding, underwriting intake, rider configuration &amp; premium account routing for Citibank.
              </p>
            </div>
          </div>

          <div className="flex bg-[#0D1524] rounded-xl p-1 border border-[#234373] text-xs">
            <button
              onClick={() => setActiveFormTab('offer')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${activeFormTab === 'offer' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Offer &amp; Campaign
            </button>
            <button
              onClick={() => setActiveFormTab('policy')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${activeFormTab === 'policy' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Policy &amp; Riders
            </button>
            <button
              onClick={() => setActiveFormTab('applicant')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${activeFormTab === 'applicant' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Applicant &amp; Account
            </button>
            <button
              onClick={() => setActiveFormTab('beneficiary')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${activeFormTab === 'beneficiary' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Beneficiary
            </button>
            <button
              onClick={() => setActiveFormTab('curl')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${activeFormTab === 'curl' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              cURL API
            </button>
          </div>
        </div>
      </div>

      {/* Main Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm">
          {activeFormTab === 'offer' && (
            <div className="space-y-4 text-xs">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-[#30363D] pb-3">
                <Tag className="w-4 h-4 text-teal-400" />
                Campaign &amp; Offer Wave Parameters
              </h3>
              <div>
                <label className="text-slate-400 block mb-1">Marketing Wave Identifier</label>
                <input
                  type="text"
                  value={waveId}
                  onChange={(e) => setWaveId(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Campaign Code</label>
                <input
                  type="text"
                  value={campaignId}
                  onChange={(e) => setCampaignId(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Offer Reference Number</label>
                <input
                  type="text"
                  value={offerId}
                  onChange={(e) => setOfferId(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>
            </div>
          )}

          {activeFormTab === 'policy' && (
            <div className="space-y-4 text-xs">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-[#30363D] pb-3">
                <FileText className="w-4 h-4 text-teal-400" />
                Policy Terms &amp; Selected Riders
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-slate-400 block mb-1">Insurance Product Code</label>
                  <input
                    type="text"
                    value={productCode}
                    onChange={(e) => setProductCode(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Currency Code</label>
                  <input
                    type="text"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-slate-400 block mb-1">Sum Assured ($)</label>
                  <input
                    type="text"
                    value={sumAssured}
                    onChange={(e) => setSumAssured(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Annual Premium ($)</label>
                  <input
                    type="text"
                    value={premiumAmount}
                    onChange={(e) => setPremiumAmount(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>

              <div className="pt-2">
                <span className="text-slate-400 uppercase tracking-wider text-[10px] block mb-2">Optional Policy Riders</span>
                <div className="space-y-2">
                  <label className="flex items-center space-x-2 text-slate-300">
                    <input
                      type="checkbox"
                      checked={riders.criticalIllness}
                      onChange={(e) => setRiders({ ...riders, criticalIllness: e.target.checked })}
                      className="rounded accent-teal-500"
                    />
                    <span>Comprehensive Critical Illness Protection Rider</span>
                  </label>
                  <label className="flex items-center space-x-2 text-slate-300">
                    <input
                      type="checkbox"
                      checked={riders.accidentalDeath}
                      onChange={(e) => setRiders({ ...riders, accidentalDeath: e.target.checked })}
                      className="rounded accent-teal-500"
                    />
                    <span>Double Indemnity Accidental Death Rider</span>
                  </label>
                  <label className="flex items-center space-x-2 text-slate-300">
                    <input
                      type="checkbox"
                      checked={riders.totalDisability}
                      onChange={(e) => setRiders({ ...riders, totalDisability: e.target.checked })}
                      className="rounded accent-teal-500"
                    />
                    <span>Permanent Total Disability Premium Waiver</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeFormTab === 'applicant' && (
            <div className="space-y-4 text-xs">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-[#30363D] pb-3">
                <User className="w-4 h-4 text-teal-400" />
                Applicant Details &amp; Premium Source
              </h3>
              <div>
                <label className="text-slate-400 block mb-1">Full Legal Name</label>
                <input
                  type="text"
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-slate-400 block mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={applicantDob}
                    onChange={(e) => setApplicantDob(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Passport / Gov ID</label>
                  <input
                    type="text"
                    value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Citibank Premium Source Account</label>
                <input
                  type="text"
                  value={sourceAccountId}
                  onChange={(e) => setSourceAccountId(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>
            </div>
          )}

          {activeFormTab === 'beneficiary' && (
            <div className="space-y-4 text-xs">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-[#30363D] pb-3">
                <HeartHandshake className="w-4 h-4 text-teal-400" />
                Primary Beneficiary Allocation
              </h3>
              <div>
                <label className="text-slate-400 block mb-1">Beneficiary Legal Entity / Individual</label>
                <input
                  type="text"
                  value={beneficiaryName}
                  onChange={(e) => setBeneficiaryName(e.target.value)}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-slate-400 block mb-1">Relationship</label>
                  <input
                    type="text"
                    value={relationship}
                    onChange={(e) => setRelationship(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Share Allocation (%)</label>
                  <input
                    type="text"
                    value={allocationPercent}
                    onChange={(e) => setAllocationPercent(e.target.value)}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-white font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {activeFormTab === 'curl' && (
            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center border-b border-[#30363D] pb-2">
                <span className="font-bold text-white uppercase tracking-wider">Generated cURL Command</span>
                <button
                  onClick={copyCurl}
                  className="px-2 py-1 bg-[#21262D] hover:bg-[#30363D] text-slate-300 rounded border border-[#30363D] flex items-center gap-1"
                >
                  {copiedCurl ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCurl ? 'Copied' : 'Copy cURL'}</span>
                </button>
              </div>
              <pre className="p-4 bg-[#0D1117] rounded-xl text-teal-300 font-mono text-[11px] overflow-x-auto leading-relaxed border border-[#30363D]">
                {curlCommand}
              </pre>
            </div>
          )}

          <div className="pt-4 border-t border-[#30363D] mt-6">
            <button
              onClick={handleSubmitBooking}
              disabled={isSubmitting}
              className="w-full py-3 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white font-bold rounded-xl shadow-lg shadow-teal-600/30 flex items-center justify-center space-x-2 text-xs transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Binding Policy with Citibank Underwriting Engine...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Submit &amp; Bind Insurance Policy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Confirmation & State (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {submissionResult ? (
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 shadow-sm space-y-3 animate-in fade-in">
              <div className="flex items-center space-x-2 text-teal-400 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>POLICY ISSUED &amp; BOUND</span>
              </div>
              <pre className="text-xs font-mono text-slate-300 bg-[#0D1117] p-4 rounded-xl border border-[#30363D] leading-relaxed overflow-x-auto">
                {JSON.stringify(submissionResult, null, 2)}
              </pre>
            </div>
          ) : (
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-8 flex flex-col items-center justify-center text-center text-slate-500 h-full">
              <Shield className="w-12 h-12 text-slate-700 mb-3" />
              <p className="text-sm font-medium text-slate-400">Underwriting Ready</p>
              <p className="text-xs text-slate-600 mt-1 max-w-xs">
                Fill in policy, rider, and applicant parameters, then execute the booking request to receive a bound policy number.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
