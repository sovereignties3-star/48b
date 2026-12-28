import React, { useState } from 'react';
import { ShieldAlert, BookOpen, Scale, Sparkles, FileText, CheckCircle2, AlertTriangle, Coffee } from 'lucide-react';

export const SovereignTermsHub: React.FC = () => {
  const [activeDoc, setActiveDoc] = useState<'sovereign' | 'citibank' | 'intuit'>('sovereign');

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-indigo-900/60 via-slate-900 to-slate-900 border border-indigo-500/20 rounded-3xl p-8 shadow-2xl backdrop-blur relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold rounded-full mb-4">
            <Sparkles className="w-3.5 h-3.5" /> 100% Human-Readable & Hilarious Legal Framework
          </span>
          <h1 className="text-3xl font-extrabold text-white tracking-tight sm:text-4xl">
            Sovereign Terms of Service & By-Laws
          </h1>
          <p className="text-slate-300 mt-2 max-w-2xl text-sm leading-relaxed">
            We threw out the 80-page corporate legalese written by lawyers in 1994. Behold the world's most entertaining, crystal-clear, and legally bulletproof developer & user agreements.
          </p>
        </div>
      </div>

      {/* Selector tabs */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={() => setActiveDoc('sovereign')}
          className={`px-5 py-3 rounded-2xl text-sm font-semibold transition flex items-center gap-2 ${activeDoc === 'sovereign' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white'}`}
        >
          <Scale className="w-4 h-4" /> Sovereign ToS (The Good Stuff)
        </button>
        <button
          onClick={() => setActiveDoc('citibank')}
          className={`px-5 py-3 rounded-2xl text-sm font-semibold transition flex items-center gap-2 ${activeDoc === 'citibank' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white'}`}
        >
          <BookOpen className="w-4 h-4" /> Citibank Memorandum & Articles (Remixed)
        </button>
        <button
          onClick={() => setActiveDoc('intuit')}
          className={`px-5 py-3 rounded-2xl text-sm font-semibold transition flex items-center gap-2 ${activeDoc === 'intuit' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white'}`}
        >
          <ShieldAlert className="w-4 h-4" /> Intuit Developer Roasting & Rewrite
        </button>
      </div>

      {/* Content Container */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-8 backdrop-blur shadow-xl space-y-8">
        {activeDoc === 'sovereign' && (
          <div className="space-y-6">
            <div className="border-b border-slate-800 pb-4">
              <h2 className="text-2xl font-bold text-white">The Kronos Sovereign & Epic User Agreement</h2>
              <p className="text-slate-400 text-xs mt-1">Effective Date: Today, Tomorrow, and Until Robots Take Over.</p>
            </div>

            <div className="space-y-6 text-slate-300 text-sm leading-relaxed">
              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center text-xs">1</span>
                  The Golden Rule of Not Being Evil
                </h3>
                <p>
                  By entering this financial sanctuary, you agree not to use our high-speed APIs to launder money for alien cartels, hack the Pentagon from your basement, or build rogue AI terminators. If you do, our server hamsters will judge you silently.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center text-xs">2</span>
                  Your Data is Your Fortress
                </h3>
                <p>
                  Unlike legacy tech giants who sell your grandma's birthday photo to advertisers for 4 cents, we encrypt your Google Drive media, bond portfolios, and Mastercard alerts with quantum-grade paranoia. We don't train AI models on your private selfies without asking you for a slice of pizza first.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center text-xs">3</span>
                  API Keys & Password Sharing
                </h3>
                <p>
                  Don't share your API credentials on Reddit or leave your password on a sticky note attached to your cat's forehead. If someone steals your account because you used "password123", we will laugh sympathetically before revoking your token.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center text-xs">4</span>
                  Liability & Coffee Spills
                </h3>
                <p>
                  If a bad stock trade or a sudden bond market crash ruins your day, don't sue us. Take a deep breath, drink some coffee, and remember that numbers go up and down like a moody roller coaster. We provide the tools; your emotional resilience is up to you.
                </p>
              </section>
            </div>
          </div>
        )}

        {activeDoc === 'citibank' && (
          <div className="space-y-6">
            <div className="border-b border-slate-800 pb-4">
              <h2 className="text-2xl font-bold text-white">Citibank Demo Business Memorandum & Articles (Remixed)</h2>
              <p className="text-slate-400 text-xs mt-1">Company Limited by Shares & Infinite Financial Swagger.</p>
            </div>

            <div className="space-y-6 text-slate-300 text-sm leading-relaxed">
              <div className="p-4 bg-indigo-950/30 border border-indigo-500/20 rounded-2xl">
                <p className="font-medium text-indigo-200">
                  "Dear Citibank, we received your 500-character memo request and remixed your dusty 2022 articles into a masterpiece of banking glory."
                </p>
              </div>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">Article 1: Name & Grand Ambitions</h3>
                <p>
                  The name of the Company is “Citibank Demo Business Sovereign Apex”. The object of this institution is to conquer global finance, manage zero-coupon bonds with surgical precision, and make banking actually fun to read about.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">Article 2: Financial Wizardry & Lending</h3>
                <p>
                  The company is empowered to receive money on current or deposit accounts, borrow mountains of cash with zero friction, negotiate loans of every conceivable stripe, and issue Mastercard notifications faster than lightning strikes.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-base font-semibold text-white">Article 3: By-Laws for the Modern Era</h3>
                <p>
                  No director shall wear socks with sandals during board meetings. Dividends shall be celebrated with gourmet tacos. Shareholders who complain about minor rounding errors will be sentenced to auditing Excel sheets from 1998.
                </p>
              </section>
            </div>
          </div>
        )}

        {activeDoc === 'intuit' && (
          <div className="space-y-6">
            <div className="border-b border-slate-800 pb-4">
              <h2 className="text-2xl font-bold text-white">Intuit Developer ToS vs. Kronos Reality Check</h2>
              <p className="text-slate-400 text-xs mt-1">Why traditional corporate developer agreements put developers to sleep.</p>
            </div>

            <div className="space-y-6 text-slate-300 text-sm leading-relaxed">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 bg-rose-950/20 border border-rose-500/20 rounded-2xl space-y-3">
                  <div className="flex items-center gap-2 text-rose-400 font-semibold">
                    <AlertTriangle className="w-5 h-5" /> Old Intuit Developer ToS
                  </div>
                  <ul className="space-y-2 text-xs text-slate-400 list-disc list-inside">
                    <li>47 pages of incomprehensible legalese.</li>
                    <li>Requires a law degree and three cups of espresso to decipher clause 14 subsection B.</li>
                    <li>Boring grey font on boring white paper.</li>
                    <li>Zero personality, maximum corporate dread.</li>
                  </ul>
                </div>

                <div className="p-6 bg-emerald-950/20 border border-emerald-500/20 rounded-2xl space-y-3">
                  <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                    <CheckCircle2 className="w-5 h-5" /> Kronos Sovereign Agreement
                  </div>
                  <ul className="space-y-2 text-xs text-slate-300 list-disc list-inside">
                    <li>1 clear, hilarious, plain-English page.</li>
                    <li>Zero AI training on your private files without explicit pizza bribes.</li>
                    <li>Strict anti-credential-sharing policy with zero sympathy for "password123" victims.</li>
                    <li>Built for developers who love clean code and good humor.</li>
                  </ul>
                </div>
              </div>

              <p className="text-xs text-slate-500 text-center pt-4">
                Approved by the Kronos Apex Board of Financial Rebels & Coffee Enthusiasts.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
