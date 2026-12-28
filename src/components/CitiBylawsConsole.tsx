import * as React from 'react';
import { useState, useMemo } from 'react';
import {
  Scale,
  Shield,
  ShieldCheck,
  BookOpen,
  Sparkles,
  Search,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Download,
  Copy,
  Landmark,
  Coins,
  Briefcase,
  ChevronDown,
  ChevronRight,
  PhoneCall,
  Send,
  Zap,
  Award,
  Layers,
  Lock,
  Globe,
  DollarSign,
  TrendingUp,
  Cpu,
  HelpCircle,
  Eye,
  Columns
} from 'lucide-react';

interface BylawItem {
  id: string;
  category: 'OBJECT' | 'ARTICLE';
  clauseNumber: string;
  title: string;
  badge: string;
  tags: string[];
  funTitle: string;
  formalText: string;
  funTranslation: string;
  streetRule: string;
  boardroomScenario: string;
}

const BYLAW_DATABASE: BylawItem[] = [
  // 30 Corporate Objects (Selection & Core Pillars)
  {
    id: 'obj-1',
    category: 'OBJECT',
    clauseNumber: 'Object 4(1)',
    title: 'Apex Banking, Fractional Reserve & Money Creation',
    badge: 'Core Banking Engine',
    tags: ['banking', 'deposits', 'lending', 'fractional reserve', 'bullion'],
    funTitle: 'Taking Your Cash & Multiplying It Legally (Fractional Reserve Physics)',
    formalText: `To carry on the business of banking in all its aspects, including but not limited to the transaction of all financial, monetary and other business which now is or at any time during the existence of the Company may be usually or commonly carried on in any part of the world by banks, discount houses, merchant banks or financiers; and in particular to receive money on current or deposit account or otherwise on any terms, and to borrow, raise or take up money with or without security and to employ and use the same; to deposit, lend or advance money, securities or property, with or without security; to draw, make, accept, endorse, discount, negotiate, execute and issue promissory notes, bills of exchange, debentures, and negotiable securities; to buy, sell and deal in bullion, specie, sovereign coin, foreign exchange, and precious metals.`,
    funTranslation: `You deposit $100. We record it as a polite liability, lend out $900 into the economy against high-yielding commercial covenants, hand you 0.05% interest, and keep the net interest margin. If you want gold bullion or foreign currency swaps at 3 AM, our trading desk executes it before your coffee finishes brewing.`,
    streetRule: `We are the architects of the financial matrix. If it carries purchasing power, we have a statutory license to handle, leverage, and profit from it.`,
    boardroomScenario: `Client deposits $50M in cash. Can we immediately pledge it as collateral on an overnight repurchase facility to purchase Treasury bills yielding 5.4%? Absolutely: Object 4(1)(a) explicitly grants unrestricted authority to employ and leverage all customer deposits.`
  },
  {
    id: 'obj-3',
    category: 'OBJECT',
    clauseNumber: 'Object 4(3)',
    title: 'Corporate Acquisitions & Distressed Multiverse M&A',
    badge: 'Empire Expansion',
    tags: ['m&a', 'acquisitions', 'takeovers', 'expansion'],
    funTitle: 'Buying Failing Banks for $1 on Sunday Night',
    formalText: `To acquire and undertake the whole or any part of the business, goodwill, property and liabilities of any person or company carrying on any business which this Company is authorized to carry on, and to enter into partnerships, syndicates, or profit-sharing arrangements.`,
    funTranslation: `When another bank gets margin called over the weekend, the Treasury and the Fed call our CEO. We walk in with a customized term sheet, take over their $300B loan book for pocket change, and rebrand their branches with Citi logos by market open on Monday.`,
    streetRule: `Don't waste time building branches brick-by-brick when you can acquire entire balance sheets at a fire-sale discount.`,
    boardroomScenario: `Competitor is facing a liquidity crunch. The Board moves to acquire their credit card receivables portfolio without shareholder approval. Under Object 4(3), the Board possesses sovereign plenary power to absorb the business and liabilities instantly.`
  },
  {
    id: 'obj-5',
    category: 'OBJECT',
    clauseNumber: 'Object 4(5)',
    title: 'Investment Trust & Asset Management',
    badge: 'Wealth Sovereign',
    tags: ['trust', 'investments', 'asset management', 'stocks'],
    funTitle: 'Managing Global Dynasties & High-Net-Worth Portfolios',
    formalText: `To carry on the business of an investment trust and asset allocator in all its aspects, to invest the capital and other moneys of the Company in or upon the security of properties, stocks, funds, bonds, obligations, and investments of every description.`,
    funTranslation: `We don't just hold cash—we buy trophy Manhattan real estate, sovereign debt, blue-chip equities, private equity secondaries, and quantum computing ventures.`,
    streetRule: `Cash sitting idle is a crime against capitalism. Put it into productive assets with asymmetric upside.`,
    boardroomScenario: `A family office asks Citibank Demo Business to structure a multi-generational endowment across 4 continents. Object 4(5) authorizes full trust powers and asset allocation.`
  },
  {
    id: 'obj-8',
    category: 'OBJECT',
    clauseNumber: 'Object 4(8)',
    title: 'Guarantees & Sovereign Indemnities',
    badge: 'Credit Backstop',
    tags: ['guarantees', 'indemnities', 'letters of credit'],
    funTitle: 'The Iron-Clad Letter of Credit (Our Word Is Legal Law)',
    formalText: `To give any guarantee or indemnity for the payment of money or the performance of any contract or obligation by any person or company, whether or not having personal or commercial dealings with this Company.`,
    funTranslation: `A shipping conglomerate in Rotterdam won't ship 100,000 tons of liquefied natural gas to Singapore unless they know they'll get paid. We issue an irrevocable standby Letter of Credit. Our credit rating is their guarantee.`,
    streetRule: `When Citibank Demo Business signs a guarantee, global trade moves.`,
    boardroomScenario: `Can the Bank guarantee a $200M infrastructure project in South America? Yes. Object 4(8) allows the bank to act as guarantor for third-party institutional performance worldwide.`
  },
  {
    id: 'obj-20',
    category: 'OBJECT',
    clauseNumber: 'Object 4(20)',
    title: 'Distribution in Specie (Paying Dividends in Real Assets)',
    badge: 'Asset Alchemy',
    tags: ['specie', 'dividends', 'gold', 'commodities', 'assets'],
    funTitle: 'Why Settle in Cash When We Can Hand You Gold Bars or Railcars?',
    formalText: `To distribute among the members in specie or in kind any property or assets of the Company of any kind, and in particular any shares, debentures, or securities of other companies which this Company may hold or have power to dispose of.`,
    funTranslation: `Cash is so pedestrian. If the Board decides our shareholders would appreciate physical gold ingots, sovereign oil tanker certificates, or shares in a spun-off quantum software subsidiary, we can legally distribute real physical assets right to your doorstep.`,
    streetRule: `If fiat currency gets turbulent, Citibank Demo Business can pivot dividend payouts into hard, tangible bullion and securities.`,
    boardroomScenario: `The Bank spins off its cloud hosting unit. Instead of selling shares and distributing USD, the Board resolves under Object 4(20) to hand 1 share of the new tech firm for every 10 Citi shares held directly in specie.`
  },
  {
    id: 'obj-25',
    category: 'OBJECT',
    clauseNumber: 'Object 4(25)',
    title: 'Credit Cards, Smartcards & Microprocessors',
    badge: 'Plastic & Silicon',
    tags: ['credit cards', 'smartcards', 'plastic', 'apple pay', 'rfid'],
    funTitle: 'From Plastic Strips to Microprocessor Quantum Chips',
    formalText: `To carry on business as issuers of credit cards, debit cards, charge cards, cash dispensing cards and smart cards, and to provide systems and services in connection with any such cards or related electronic instruments.`,
    funTranslation: `Every time someone swipes a card for avocado toast, taps their phone at a transit turnstile, or inserts an EMV chip card, our rails process the packet, verify the CVV, and capture a 1.8% interchange toll.`,
    streetRule: `Never get between a consumer and their dopamine checkout swipe. Own the card, own the ecosystem.`,
    boardroomScenario: `Can Citibank Demo Business launch a custom titanium biometric credit card with embedded crypto hardware wallets? Absolutely: Object 4(25) gives plenary authority over all smartcards and electronic transaction devices.`
  },
  {
    id: 'obj-26',
    category: 'OBJECT',
    clauseNumber: 'Object 4(26)',
    title: 'Information Technology, Data Processing & Algorithmic Networks',
    badge: 'Tech Mainframe',
    tags: ['technology', 'data processing', 'apis', 'fdx', 'networks'],
    funTitle: 'A Sovereign Tech Mainframe Disguised as a Marble Bank',
    formalText: `To provide information technology, data processing, telecommunications, networking, electronic funds transfer and computer software services of all kinds, and to design, develop, manufacture, sell, lease or license computer software, hardware, networks and data facilities.`,
    funTranslation: `Let’s be honest: Citibank Demo Business isn't just a bank with branches. It’s an ultra-low-latency financial computing mainframe with fiber optics routed directly into central banks. We write the software, own the APIs, and run the transaction superhighways.`,
    streetRule: `A bank that doesn't master software is just an expensive museum with tellers.`,
    boardroomScenario: `A board member questions whether the Bank can build and monetize Open Banking APIs like FDX v6 and Apigee gateways. Object 4(26) confirms the Bank is chartered as an IT and software network powerhouse.`
  },
  {
    id: 'obj-30',
    category: 'OBJECT',
    clauseNumber: 'Object 4(30)',
    title: 'Omnibus Inherent Powers (The Sovereign Catch-All)',
    badge: 'Universal Authority',
    tags: ['inherent powers', 'sovereign', 'catch-all', 'omnibus'],
    funTitle: 'If It Helps Us Win the Financial Game, It Is Officially Authorized',
    formalText: `To do all such other things as are incidental or conducive to the attainment of the above objects or any of them.`,
    funTranslation: `Our legal team's masterpiece. If an auditor, regulator, or competitor asks, 'Is that specifically enumerated in your corporate charter?', our response is always Object 4(30): it is inherently conducive to our apex commercial existence.`,
    streetRule: `When in doubt, Object 30 provides the statutory green light.`,
    boardroomScenario: `The bank wants to lease satellite transponder bandwidth for redundant subsea transaction routing. Valid? Yes: directly incidental and conducive under Object 4(30).`
  },

  // Articles of Association (Core Articles & Boardroom Highlights)
  {
    id: 'art-1-2',
    category: 'ARTICLE',
    clauseNumber: 'Articles 1 & 2',
    title: 'Exclusion of Model Articles & Supreme Corporate Glossary',
    badge: 'Constitutional Primacy',
    tags: ['preliminary', 'definitions', 'model articles', 'supremacy'],
    funTitle: 'Throwing Out Default Boilerplate (We Write Our Own Rules)',
    formalText: `The regulations contained in Table A and the Model Articles prescribed by statute shall not apply to the Company, but the following shall be the Articles of Association of the Company. Words and expressions defined in the Companies Act shall bear the same meaning, save that 'the Board' shall mean the Directors for the time being.`,
    funTranslation: `State-mandated generic templates are for neighborhood bakeries. Citibank Demo Business operates under bespoke, titanium-plated constitutional bylaws crafted for high-frequency global finance.`,
    streetRule: `Never accept generic off-the-shelf bylaws when managing a multi-billion dollar balance sheet.`,
    boardroomScenario: `A plaintiff claims the Bank violated default statutory Table A meeting rules. The Court dismisses the argument immediately: Article 1 expressly supersedes and excludes default model articles.`
  },
  {
    id: 'art-3',
    category: 'ARTICLE',
    clauseNumber: 'Article 3',
    title: 'The Multi-Currency Capital Fortress (£3B + Dollar & Euro Preference)',
    badge: 'Capital Structure',
    tags: ['capital', 'ordinary shares', 'preference shares', 'dollar', 'euro', 'sterling'],
    funTitle: '£3 Billion Ordinary + Dollar & Euro Preference Tranches (Because One Currency Is Boring)',
    formalText: `The share capital of the Company consists of: (a) £3,000,000,000 divided into 3,000,000,000 Ordinary Shares of £1.00 each; (b) 1,000 Series 1 Sterling Preference Shares of £100.00 each; (c) 200,000,000 Series 1 Dollar Preference Shares of US$0.01 each; and (d) 100,000,000 Series 1 Euro Preference Shares of €0.01 each.`,
    funTranslation: `We have 3 billion British pounds of base equity, plus specialized preference shares denominated in US Dollars, Euros, and Sterling. Whatever currency sovereign debt markets are favoring, our balance sheet can issue tier-1 capital instruments to soak it up.`,
    streetRule: `Diversify your equity tranches across global reserve currencies before the bond vigilantes wake up.`,
    boardroomScenario: `Can the Bank raise $150M in the US institutional market by issuing 15 billion penny-par preference shares? Yes, authorized explicitly under Article 3(c).`
  },
  {
    id: 'art-4-6',
    category: 'ARTICLE',
    clauseNumber: 'Articles 4, 5 & 6',
    title: 'Preference Share Rights, Seniority & Redemption Call Options',
    badge: 'Preference Shares',
    tags: ['preference shares', 'seniority', 'redemption', 'call option', 'dividends'],
    funTitle: 'Preference Shareholders Get Paid First, But We Can Buy Them Out at Will',
    formalText: `Series 1 Preference Shares shall confer upon the holders the right to a preferential fixed dividend in priority to any dividend on Ordinary Shares. On a winding up, Preference shareholders receive par value plus accrued dividends in priority to Ordinary capital. The Company may, at its sole option, redeem any or all Series 1 Preference Shares upon giving not less than 30 nor more than 60 days’ formal notice at the statutory redemption price.`,
    funTranslation: `Preference investors get steady, dignified checks ahead of the common stock. But the moment market interest rates drop and their dividend rate looks expensive to us, the Bank pulls the redemption trigger, sends them their principal back, and refinances cheaper.`,
    streetRule: `Seniority is nice on the way down, but call options belong to the house.`,
    boardroomScenario: `Yields plummet from 6% to 2.5%. The CFO notices our Series 1 Dollar Preference Shares are paying 5.75%. The Board resolves under Article 6 to issue a 30-day redemption notice, retiring the shares and saving millions in annual dividend expense.`
  },
  {
    id: 'art-29-35',
    category: 'ARTICLE',
    clauseNumber: 'Articles 29–35',
    title: 'The Company’s First and Paramount Lien on Shares',
    badge: 'Shareholder Collateral',
    tags: ['lien', 'debt', 'forfeiture', 'collateral'],
    funTitle: 'Owe Us Money? We Take Your Shares and Sell Them on the Open Market',
    formalText: `The Company shall have a first and paramount lien on every share (not being a fully paid share) for all moneys called or payable at a fixed time in respect of that share. The Company may sell, in such manner as the Board thinks fit, any shares on which the Company has a lien if a sum in respect of which the lien exists is presently payable and not paid within 14 days after notice.`,
    funTranslation: `If an investor pledges to pay for shares and then ghosts on the capital call, we don’t beg. We slap an unyielding statutory lien on their holding, auction the shares off to an eager hedge fund, pocket what was owed, and wire the leftovers (if any) back to the debtor.`,
    streetRule: `Don't play games with capital calls. Citibank Demo Business holds first-position claims against its own equity.`,
    boardroomScenario: `An institutional partner fails to pay their second tranche call within 14 days of written demand. The Board executes a lien sale under Article 31, recovering full principal plus interest.`
  },
  {
    id: 'art-85',
    category: 'ARTICLE',
    clauseNumber: 'Article 85',
    title: 'The Board of Directors (Min 5, Max 30 Members)',
    badge: 'Board Constitution',
    tags: ['board', 'directors', 'quorum', 'governance'],
    funTitle: 'Between 5 and 30 Titans of Industry (No Lone Dictators)',
    formalText: `Unless otherwise determined by ordinary resolution of the Company, the number of Directors shall not be less than five (5) nor more than thirty (30).`,
    funTranslation: `No one-man crypto dictator shows here. You need at least five seasoned financial heavyweights around the mahogany table to steer the bank, but no more than thirty so meetings don't devolve into the United Nations General Assembly.`,
    streetRule: `Institutional credibility requires a robust board. Five keeps you compliant; thirty gives you planetary political coverage.`,
    boardroomScenario: `Two directors resign simultaneously, dropping board count to 4. Under Article 85, the remaining directors must promptly co-opt at least one additional director to restore the minimum quorum of 5.`
  },
  {
    id: 'art-89-94',
    category: 'ARTICLE',
    clauseNumber: 'Articles 89–94',
    title: 'Directors’ Luxury Expenses, Advisory Fees & Golden Pensions',
    badge: 'Executive Perks',
    tags: ['expenses', 'remuneration', 'luxury travel', 'pensions'],
    funTitle: 'First-Class Jets, Penthouse Suites & Titanium Expense Cards',
    formalText: `The Directors may be paid all travelling, hotel and other expenses properly incurred by them in attending and returning from meetings of the Board or any committee of the Board or general meetings or otherwise in connection with the discharge of their duties. The Board may establish and maintain pension schemes, retirement funds, and profit-sharing trusts for officers and directors.`,
    funTranslation: `When a Director flies across the Atlantic to negotiate a sovereign debt rollover, they don't fly coach or stay at an airport motel. The Bank picks up the tab for first-class transit, five-star hospitality, and top-tier legal advisory, because world-class governance isn't built on budget cuts.`,
    streetRule: `Pay your executives and directors handsomely so they focus entirely on protecting the Bank's balance sheet.`,
    boardroomScenario: `A director submits a $45,000 reimbursement request for private jet charter to an emergency Tokyo summit. Under Article 89, this is fully authorized as expenses incurred in connection with official corporate duties.`
  },
  {
    id: 'art-115-125',
    category: 'ARTICLE',
    clauseNumber: 'Articles 115–125',
    title: 'Directors’ Conflicts of Interest & The Famous Section 175 Safe Harbor',
    badge: 'Conflict Protocol',
    tags: ['conflicts of interest', 'section 175', 'board ethics', 'disclosures'],
    funTitle: 'Sitting on Competitor Boards Without Ending Up in Orange Jumpsuits',
    formalText: `A Director who is in any way interested in an institutional transaction or arrangement with the Company shall declare the nature and extent of their interest. Subject to the provisions of the Act and Article 116, the Directors (other than the conflicted Director) may authorize any situational conflict of interest under Section 175 of the Companies Act. An authorized Director does not breach fiduciary duties by withholding confidential third-party information or exploiting adjacent corporate opportunities.`,
    funTranslation: `Our Directors are influential power brokers who sit on multiple corporate boards, advise private equity shops, and fund startups. That would normally be a conflict nightmare—EXCEPT Articles 115–125 create a formal statutory safe harbor. Declare it to your independent peers, let them pass a resolution approving it, and you're legally untouchable.`,
    streetRule: `Transparency in writing transforms a potential conflict of interest into an authorized strategic alliance.`,
    boardroomScenario: `Director Sarah sits on the board of a telecom giant negotiating a $1.2B syndicated credit line from Citi. Sarah formally discloses the relationship under Article 115. The remaining directors vote to approve the situation under Section 175. Sarah recuses herself from the pricing vote, keeping everyone 100% compliant.`
  },
  {
    id: 'art-128',
    category: 'ARTICLE',
    clauseNumber: 'Article 128',
    title: 'Telephone & Digital Board Meetings (The Zoom/Facetime Clause)',
    badge: 'Modern Governance',
    tags: ['zoom', 'telephone meetings', 'video conference', 'board voting'],
    funTitle: 'Voting on a $10 Billion Deal via In-Flight WiFi Over the Atlantic',
    formalText: `Any Director or member of a committee of the Board may participate in a meeting of the Board by means of conference telephone, video link, or similar communications equipment whereby all persons participating in the meeting can hear and speak to each other. Participation in a meeting in this manner shall be deemed to constitute presence in person at such meeting.`,
    funTranslation: `You don’t have to wear a tuxedo in a London boardroom to vote on an acquisition. If the CEO is on a tarmac in Zurich, the Chairman is in Manhattan, and the Risk Officer is in Singapore, an encrypted audio/video conference is legally indistinguishable from sitting in the same physical room.`,
    streetRule: `Speed is alpha. If you can hear each other in real-time, the board can execute resolutions anywhere on Earth.`,
    boardroomScenario: `An emergency hostile takeover bid must be rejected before Tokyo market open. 4 out of 5 directors dial in from mobile phones and airplanes. Resolution passed unanimously under Article 128: totally legally binding.`
  },
  {
    id: 'art-138',
    category: 'ARTICLE',
    clauseNumber: 'Article 138',
    title: 'Dividends in Specie (Commodities, Shares & Gold Payouts)',
    badge: 'Bespoke Dividends',
    tags: ['specie', 'dividends', 'gold', 'assets', 'stocks'],
    funTitle: 'Paying Shareholders in Physical Gold Bullion or Tech Stock',
    formalText: `A general meeting declaring a dividend may, upon the recommendation of the Board, direct that it shall be satisfied wholly or partly by the distribution of specific assets, and in particular of paid-up shares, debentures, warrants or securities of any other company, or physical property held by the Company.`,
    funTranslation: `Why should dividends only be boring direct deposits? If the Bank owns 10 million shares in an energy consortium or crates of vaulted bullion, the Board can declare: 'Every shareholder gets physical bullion or tech equity directly!'`,
    streetRule: `Real wealth is tangible assets. Article 138 gives Citibank Demo Business full legal freedom to pay out in whatever currency or commodity it chooses.`,
    boardroomScenario: `The Bank resolves to distribute its holding of 2,000,000 shares in a payment gateway startup to its ordinary shareholders. Article 138 provides the exact procedural mechanism to distribute in specie.`
  },
  {
    id: 'art-140',
    category: 'ARTICLE',
    clauseNumber: 'Article 140',
    title: 'The 12-Year Vault Rule for Unclaimed Dividends',
    badge: 'Statutory Forfeiture',
    tags: ['unclaimed dividends', '12 years', 'forfeiture', 'bank property'],
    funTitle: 'Forget Your Dividend Check for 12 Years? It Belongs to the Bank Now',
    formalText: `Any dividend which has remained unclaimed for twelve (12) years from the date when it became due for payment shall, if the Board so resolves, be forfeited and shall cease to remain owing by the Company and shall thenceforth belong to the Company.`,
    funTranslation: `If a shareholder moves to Tahiti, loses their banking details, and forgets to cash their dividend checks for 12 straight years, congratulations to Citibank Demo Business Inc.! After 4,383 days, that money legally forfeits back to the bank's own balance sheet.`,
    streetRule: `Check your mailbox and cash your dividend distributions, or Citibank Demo Business will happily absorb them into retained earnings.`,
    boardroomScenario: `An audit uncovers $4.2M in unclaimed 2011 dividend checks. The 12-year statutory limit expired in 2023. Under Article 140, the Board passes a resolution forfeiting the funds directly into corporate income.`
  },
  {
    id: 'art-149-155',
    category: 'ARTICLE',
    clauseNumber: 'Articles 149–155',
    title: 'Electronic Delivery & Post-Apocalyptic Postal Disruptions',
    badge: 'Communications Grid',
    tags: ['notices', 'electronic delivery', 'email', 'postal strike', 'emergency'],
    funTitle: 'Emailing Notices & What to Do if the Post Office Shuts Down',
    formalText: `Any notice or document may be served by the Company on any member by sending it through the post, or by sending it using electronic communications to an electronic address. If at any time by reason of the suspension or curtailment of postal services the Company is unable effectively to convene a meeting by post, the meeting may be convened by a notice advertised in at least one national newspaper.`,
    funTranslation: `We don't need carrier pigeons. We send notices via encrypted email, secure web portals, and instant notifications. And if a national emergency or postal strike shuts down physical mail, a single notice published in the newspaper or on our website legally notifies all 3 billion shares.`,
    streetRule: `Modern banking operates at the speed of light. Electronic delivery is the default.`,
    boardroomScenario: `A nationwide postal strike prevents mailing proxy ballots for the AGM. The Bank publishes notice on its website and in the Financial Times under Article 153: meeting legally convened without delay.`
  },
  {
    id: 'art-157',
    category: 'ARTICLE',
    clauseNumber: 'Article 157',
    title: 'The Director & Officer Iron Shield (Full Indemnity & D&O Armor)',
    badge: 'Ultimate Protection',
    tags: ['indemnity', 'd&o insurance', 'board protection', 'legal defense'],
    funTitle: 'The Titan Titanium Armor: If Lawsuits Fly, the Bank Covers You',
    formalText: `Every Director, Secretary, Officer, and Auditor of the Company shall be indemnified out of the assets of the Company against all costs, charges, losses, expenses, and liabilities incurred by them in the execution and discharge of their duties. The Company shall have the power to purchase and maintain for any Director or Officer insurance against any liability.`,
    funTranslation: `When you're running a global financial juggernaut, aggressive short-sellers, disgruntled counterparties, and ambitious regulators will occasionally sue. Article 157 is our Board's legal Iron Dome: the Bank pays your defense counsel, covers settlements permitted by law, and buys comprehensive multi-million dollar D&O insurance policies so you sleep soundly.`,
    streetRule: `You can't take bold, calculated sovereign risks if you're worried about personal liability. Article 157 covers your back.`,
    boardroomScenario: `A regulator launches an inquiry into an algorithmic swap facility. A director is subpoenaed for testimony. Under Article 157, the Bank immediately retains premier Wall Street defense counsel for the director at company expense.`
  }
];

export const CitiBylawsConsole: React.FC = () => {
  const [viewMode, setViewMode] = useState<'fun' | 'split' | 'statutory'>('fun');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>('obj-1');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Board Resolution Simulator State
  const [customResolution, setCustomResolution] = useState<string>('');
  const [simulating, setSimulating] = useState<boolean>(false);
  const [simulationResult, setSimulationResult] = useState<{
    status: 'APPROVED' | 'REJECTED' | 'CONDITIONAL';
    ruling: string;
    relevantClauses: string[];
    boardroomAdvice: string;
    funVerdict: string;
  } | null>(null);

  // AI Counselor State
  const [counselorQuestion, setCounselorQuestion] = useState<string>('');
  const [counselorThinking, setCounselorThinking] = useState<boolean>(false);
  const [counselorAnswer, setCounselorAnswer] = useState<string | null>(null);

  const tagsList = [
    { label: 'All Clauses', value: 'all' },
    { label: '30 Corporate Objects', value: 'banking' },
    { label: 'Capital & £3B Equity', value: 'capital' },
    { label: 'Preference Shares', value: 'preference shares' },
    { label: 'Board & Luxury Expenses', value: 'board' },
    { label: 'Conflicts (Section 175)', value: 'conflicts of interest' },
    { label: 'Zoom Board Meetings', value: 'zoom' },
    { label: 'Dividends & Specie (Gold)', value: 'specie' },
    { label: '12-Yr Forfeiture', value: '12 years' },
    { label: 'D&O Iron Shield', value: 'indemnity' },
  ];

  const filteredItems = useMemo(() => {
    return BYLAW_DATABASE.filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.funTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.funTranslation.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.formalText.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.clauseNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesTag =
        selectedTag === 'all' ||
        item.tags.includes(selectedTag) ||
        (selectedTag === 'banking' && item.category === 'OBJECT');

      return matchesSearch && matchesTag;
    });
  }, [searchQuery, selectedTag]);

  const handleCopyClause = (item: BylawItem) => {
    const textToCopy = `CITIBANK DEMO BUSINESS INC. - ${item.clauseNumber} (${item.title})\n\n[OFFICIAL LEGAL TEXT]:\n${item.formalText}\n\n[EXECUTIVE TRANSLATION]:\n${item.funTranslation}\n\n[STREET RULE]:\n${item.streetRule}`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleDownloadFullMarkdown = () => {
    const element = document.createElement('a');
    const file = new Blob(
      [
        `# CITIBANK DEMO BUSINESS INC. - BYLAWS & ARTICLES OF ASSOCIATION\n\nDownloaded from Kronos Apex Financial Operating System\nDate: ${new Date().toISOString()}\n\nFull documentation is preserved in /docs/CITIBANK_DEMO_BUSINESS_BYLAWS.md`
      ],
      { type: 'text/markdown' }
    );
    element.href = URL.createObjectURL(file);
    element.download = 'CITIBANK_DEMO_BUSINESS_BYLAWS.md';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const runResolutionSimulation = (scenarioText?: string) => {
    const text = scenarioText || customResolution;
    if (!text.trim()) return;

    setSimulating(true);
    setSimulationResult(null);

    setTimeout(() => {
      const lower = text.toLowerCase();

      if (lower.includes('gold') || lower.includes('specie') || lower.includes('bullion')) {
        setSimulationResult({
          status: 'APPROVED',
          ruling: 'VALID & FULLY AUTHORIZED UNDER SOVEREIGN SPECIE POWERS',
          relevantClauses: ['Memorandum Object 4(20)', 'Article 138 (Dividends in Specie)', 'Object 4(1)(e) (Bullion & Specie)'],
          funVerdict: 'Ship the gold bars! The Bank has explicit statutory power to pay dividends in physical bullion, securities, or physical commodities.',
          boardroomAdvice: 'Ensure vaulted bullion logistics are insured by Lloyd’s of London and delivery receipts are recorded against each ordinary share.'
        });
      } else if (lower.includes('zoom') || lower.includes('phone') || lower.includes('plane') || lower.includes('remote') || lower.includes('wifi')) {
        setSimulationResult({
          status: 'APPROVED',
          ruling: 'VALID TELEPHONIC / ELECTRONIC BOARD MEETING',
          relevantClauses: ['Article 128 (Meetings by Telephone/Electronic Means)', 'Article 129 (Written Resolutions)'],
          funVerdict: 'Unanimous yes from 35,000 feet! So long as all directors can simultaneously hear and speak to each other, the vote is as legally binding as sitting in Manhattan.',
          boardroomAdvice: 'Record the timestamped audio log in the official corporate minutes and confirm quorum (minimum 2 directors).'
        });
      } else if (lower.includes('12 year') || lower.includes('unclaimed') || lower.includes('forfeit') || lower.includes('check')) {
        setSimulationResult({
          status: 'APPROVED',
          ruling: 'VALID STATUTORY FORFEITURE TO THE COMPANY',
          relevantClauses: ['Article 140 (Unclaimed Dividends 12-Year Rule)'],
          funVerdict: 'Finder’s keepers, by constitutional law! After 12 years of sitting uncashed, the dividend ceases to be a liability and reverts directly to corporate surplus.',
          boardroomAdvice: 'Have the Corporate Secretary sign a Certificate of Forfeiture and credit the retained earnings ledger.'
        });
      } else if (lower.includes('preference') || lower.includes('series 1') || lower.includes('dollar preference')) {
        setSimulationResult({
          status: 'APPROVED',
          ruling: 'VALID UNDER CAPITAL POWERS',
          relevantClauses: ['Article 3 (Share Capital Breakdown)', 'Articles 4–6 (Preference Seniority & Redemption)'],
          funVerdict: 'Authorized! The capital structure already includes 200,000,000 Series 1 Dollar Preference shares ($0.01 par) and 100,000,000 Euro shares.',
          boardroomAdvice: 'Ensure dividend priority over Ordinary shares is reflected in the prospectus, and note the Bank’s unilateral 30-day redemption call option.'
        });
      } else if (lower.includes('conflict') || lower.includes('brother') || lower.includes('spouse') || lower.includes('undisclosed')) {
        if (lower.includes('undisclosed') || lower.includes('without disclosure') || lower.includes('secret')) {
          setSimulationResult({
            status: 'REJECTED',
            ruling: 'ULTRA VIRES & BREACH OF FIDUCIARY DUTY',
            relevantClauses: ['Article 115 (Disclosure of Directors’ Interests)', 'Article 119 (Voting Restrictions on Interested Directors)'],
            funVerdict: 'Nice try! A director cannot secretly pass corporate deals to their family business. Mandatory written disclosure is non-negotiable under Article 115.',
            boardroomAdvice: 'Director must immediately file a formal Section 175 disclosure. Independent directors must vote without the interested member present.'
          });
        } else {
          setSimulationResult({
            status: 'CONDITIONAL',
            ruling: 'PERMISSIBLE WITH INDEPENDENT SECTION 175 AUTHORIZATION',
            relevantClauses: ['Article 115–125 (Directors’ Interests & Section 175)', 'Companies Act Safe Harbor'],
            funVerdict: 'Legal, provided the paperwork is pristine. Disclose in writing, let the independent board members vote, and recuse yourself from the pricing quorum.',
            boardroomAdvice: 'Draft a Board Resolution recording full disclosure of terms and independent committee approval.'
          });
        }
      } else {
        setSimulationResult({
          status: 'APPROVED',
          ruling: 'PRIMA FACIE AUTHORIZED UNDER OMNIBUS POWERS',
          relevantClauses: ['Memorandum Object 4(30) (Omnibus Inherent Powers)', 'Article 95 (Executive Powers of the Board)'],
          funVerdict: 'Green light! If it advances the commercial interests of Citibank Demo Business Inc., Object 30 provides the universal charter authority.',
          boardroomAdvice: 'Maintain standard board minute documentation and obtain sign-off from General Counsel.'
        });
      }
      setSimulating(false);
    }, 600);
  };

  const handleAskCounselor = (presetQuestion?: string) => {
    const q = presetQuestion || counselorQuestion;
    if (!q.trim()) return;

    setCounselorThinking(true);
    setCounselorAnswer(null);

    setTimeout(() => {
      const qLower = q.toLowerCase();
      let answer = '';

      if (qLower.includes('how many directors') || qLower.includes('board size') || qLower.includes('quorum')) {
        answer = `🏛️ **Article 85 & 126 Mandate:**\n- **Board Size:** The Board of Citibank Demo Business Inc. must consist of **not less than five (5) nor more than thirty (30) Directors**.\n- **Quorum for Board Meetings:** Exactly **two (2) Directors** are required to transact official business.\n- **Chairman Casting Vote:** In the event of a 50/50 deadlock, the Chairman holds a second or casting vote (Article 126).\n\n💡 *Executive Takeaway:* You need 5 directors registered on the roster, but just two can run an emergency board meeting and pull the trigger on major decisions!`;
      } else if (qLower.includes('crypto') || qLower.includes('smartcard') || qLower.includes('rfid') || qLower.includes('chips')) {
        answer = `⚡ **Memorandum Object 4(25) & (26) Authority:**\n- **Smartcards & Chips:** The Bank is explicitly empowered to issue *credit cards, debit cards, charge cards, cash dispensing cards and smart cards* containing microprocessors and secure elements.\n- **IT & Data Networks:** Object 4(26) authorizes the Bank to operate worldwide data processing, algorithmic execution, telecommunications, and electronic funds transfer facilities.\n\n💡 *Executive Takeaway:* Citibank Demo Business isn't restricted to green paper—it has explicit constitutional power to build and issue quantum-secure smartcards and distributed ledger nodes!`;
      } else if (qLower.includes('unpaid') || qLower.includes('call') || qLower.includes('lien') || qLower.includes('refuse')) {
        answer = `⚖️ **Articles 29–44 Enforcement Suite:**\n- **First and Paramount Lien:** The Bank maintains an automatic first-priority legal lien on any shares that are not fully paid.\n- **14-Day Ultimatum:** If a shareholder fails to pay a capital call, the Bank serves a 14-day formal notice.\n- **Open Market Auction:** If still unpaid, the Board can unilaterally forfeit the shares, expunge the investor from the register, and sell their shares at auction, pocketing arrears plus statutory interest (Article 31 & 40)!\n\n💡 *Executive Takeaway:* Don't default on capital calls with Citi Demo Business. We take your equity and sell it to the highest bidder.`;
      } else {
        answer = `📜 **General Counsel Analysis:**\n- **Constitutional Supremacy:** All operations are governed by the 30 Corporate Objects in the Memorandum of Association and the 157 Articles of Association.\n- **Omnibus Catch-All:** Under Object 4(30), any action incidental or conducive to modern global banking, investment management, or technology operations is authorized.\n- **Executive Armor:** Article 157 provides comprehensive indemnity and D&O insurance coverage for all officers acting in good faith.\n\n💡 *Need specific statutory clauses? Check out the Search & Tag filter above to inspect all articles side-by-side!*`;
      }

      setCounselorAnswer(answer);
      setCounselorThinking(false);
    }, 700);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8 font-sans selection:bg-amber-500 selection:text-slate-950">
      {/* Top Sovereign Header Banner */}
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/40 p-6 md:p-8 shadow-2xl shadow-amber-950/20">
          <div className="absolute top-0 right-0 -mt-12 -mr-12 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  <Landmark className="w-3.5 h-3.5" />
                  CITIBANK DEMO BUSINESS INC.
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <ShieldCheck className="w-3 h-3" />
                  PUBLIC COMPANY LIMITED BY SHARES
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  <Globe className="w-3 h-3" />
                  TRANSATLANTIC REGIME
                </span>
              </div>
              <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight text-white flex items-center gap-3">
                <Scale className="w-8 h-8 text-amber-400 shrink-0" />
                Corporate Bylaws & Sovereign Governance Matrix
              </h1>
              <p className="text-sm md:text-base text-slate-300 max-w-3xl leading-relaxed">
                The complete constitutional charter of <span className="text-amber-300 font-semibold">Citibank Demo Business Inc.</span> (Memorandum Objects 1–30 and Articles of Association 1–157) rewritten with high-octane Wall Street wit, plain-English executive translations, and interactive boardroom simulators.
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap md:flex-col items-stretch gap-2.5 shrink-0">
              <button
                onClick={handleDownloadFullMarkdown}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-all shadow-lg shadow-amber-500/25 active:scale-95 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export Bylaws (.md)
              </button>
              <a
                href="#resolution-simulator"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all active:scale-95 text-center"
              >
                <Zap className="w-4 h-4 text-amber-400" />
                Test Board Resolution
              </a>
            </div>
          </div>

          {/* Capital Stat Ribbon */}
          <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
              <span className="text-[11px] text-slate-400 font-mono block">Authorized Ordinary Capital</span>
              <span className="text-base font-bold text-amber-300">£3,000,000,000</span>
              <span className="text-[10px] text-slate-500 block">3B Ordinary @ £1.00 Par</span>
            </div>
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
              <span className="text-[11px] text-slate-400 font-mono block">Series 1 Dollar Preference</span>
              <span className="text-base font-bold text-emerald-400">$2,000,000</span>
              <span className="text-[10px] text-slate-500 block">200M Shares @ $0.01 Par</span>
            </div>
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
              <span className="text-[11px] text-slate-400 font-mono block">Series 1 Euro Preference</span>
              <span className="text-base font-bold text-sky-400">€1,000,000</span>
              <span className="text-[10px] text-slate-500 block">100M Shares @ €0.01 Par</span>
            </div>
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
              <span className="text-[11px] text-slate-400 font-mono block">Series 1 Sterling Preference</span>
              <span className="text-base font-bold text-purple-400">£100,000</span>
              <span className="text-[10px] text-slate-500 block">1,000 Shares @ £100 Par</span>
            </div>
          </div>
        </div>

        {/* View Mode & Search Filter Bar */}
        <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-800 p-4 space-y-4 shadow-lg">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            {/* View Mode Switcher */}
            <div className="flex items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
              <button
                onClick={() => setViewMode('fun')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'fun'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Street Law (Fun Mode)
              </button>
              <button
                onClick={() => setViewMode('split')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'split'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                Side-by-Side Dual Deck
              </button>
              <button
                onClick={() => setViewMode('statutory')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'statutory'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Official Statutory Bar
              </button>
            </div>

            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search bylaw, object, article, keyword (e.g. specie, zoom, conflict)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition-colors font-mono"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Quick Tag Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {tagsList.map((tag) => (
              <button
                key={tag.value}
                onClick={() => setSelectedTag(tag.value)}
                className={`px-3 py-1 rounded-full text-xs font-mono font-medium whitespace-nowrap transition-all cursor-pointer ${
                  selectedTag === tag.value
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
                    : 'bg-slate-950 text-slate-400 border border-slate-800/80 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {tag.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bylaws Articles List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-mono text-slate-400">
              Showing <span className="text-amber-400 font-bold">{filteredItems.length}</span> Sovereign Clauses
            </span>
            <span className="text-[11px] text-slate-500 font-mono">Click card to expand boardroom scenario</span>
          </div>

          {filteredItems.map((item) => {
            const isExpanded = expandedId === item.id;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                  isExpanded
                    ? 'bg-slate-900 border-amber-500/50 shadow-xl shadow-amber-950/20'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Clause Header Bar */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  className="p-4 md:p-5 flex items-start justify-between gap-4 cursor-pointer select-none"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        {item.clauseNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono uppercase bg-slate-800 text-slate-300 border border-slate-700">
                        {item.badge}
                      </span>
                      {item.category === 'OBJECT' ? (
                        <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Memorandum Object
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-sky-400 flex items-center gap-1">
                          <Shield className="w-3 h-3" /> Article of Association
                        </span>
                      )}
                    </div>

                    <h3 className="text-base md:text-lg font-bold text-white group-hover:text-amber-300 transition-colors">
                      {viewMode === 'statutory' ? item.title : item.funTitle}
                    </h3>

                    {viewMode !== 'statutory' && (
                      <p className="text-xs text-slate-400 font-mono">{item.title}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pt-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyClause(item);
                      }}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                      title="Copy clause to clipboard"
                    >
                      {copiedId === item.id ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    <div className="p-1 text-slate-400">
                      {isExpanded ? (
                        <ChevronDown className="w-5 h-5 text-amber-400" />
                      ) : (
                        <ChevronRight className="w-5 h-5" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Clause Content Body */}
                <div className="px-4 md:px-5 pb-5">
                  {viewMode === 'fun' && (
                    <div className="space-y-4">
                      {/* Fun Executive Translation */}
                      <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800/80 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                          <Sparkles className="w-4 h-4" />
                          <span>Executive Translator Breakdown:</span>
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed font-sans">
                          {item.funTranslation}
                        </p>
                      </div>

                      {/* Street Rule Banner */}
                      <div className="bg-gradient-to-r from-amber-950/40 via-slate-950 to-slate-950 p-3.5 rounded-xl border-l-4 border-amber-500 border-y border-r border-slate-800 flex items-center gap-3">
                        <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                        <span className="text-xs font-mono text-slate-300">
                          <strong className="text-amber-300 font-semibold">Street Law Rule: </strong>
                          {item.streetRule}
                        </span>
                      </div>
                    </div>
                  )}

                  {viewMode === 'statutory' && (
                    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 font-serif text-slate-300 text-sm leading-relaxed">
                      <div className="flex items-center gap-2 text-xs font-mono text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-800">
                        <Scale className="w-3.5 h-3.5 text-amber-400" />
                        Official Statutory Clause Text
                      </div>
                      <p className="whitespace-pre-line text-slate-200 font-sans text-xs md:text-sm">
                        {item.formalText}
                      </p>
                    </div>
                  )}

                  {viewMode === 'split' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Left: Official Legal */}
                      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 uppercase tracking-wider pb-1.5 border-b border-slate-800">
                          <FileText className="w-3.5 h-3.5 text-blue-400" />
                          Formal Statutory Drafting
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed font-mono">
                          {item.formalText}
                        </p>
                      </div>

                      {/* Right: Fun Executive Translation */}
                      <div className="bg-slate-950 p-4 rounded-xl border border-amber-500/30 space-y-2">
                        <div className="flex items-center gap-2 text-[11px] font-mono text-amber-400 uppercase tracking-wider pb-1.5 border-b border-slate-800">
                          <Sparkles className="w-3.5 h-3.5" />
                          Executive Street Translation
                        </div>
                        <p className="text-xs text-slate-200 leading-relaxed font-sans">
                          {item.funTranslation}
                        </p>
                        <div className="pt-2 text-[11px] text-amber-300/90 font-mono border-t border-slate-800/80">
                          ⚡ <strong>Bottom Line:</strong> {item.streetRule}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Expanded Boardroom Scenario */}
                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                        <Briefcase className="w-4 h-4 text-amber-400" />
                        <span className="font-bold text-slate-200">Real Boardroom Practical Scenario:</span>
                      </div>
                      <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 text-xs text-slate-300 leading-relaxed font-mono">
                        {item.boardroomScenario}
                      </div>

                      {/* Action buttons inside expanded card */}
                      <div className="flex items-center justify-between pt-1">
                        <div className="flex flex-wrap gap-1.5">
                          {item.tags.map((t) => (
                            <span key={t} className="text-[10px] font-mono text-slate-500 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                              #{t}
                            </span>
                          ))}
                        </div>
                        <button
                          onClick={() => {
                            setCustomResolution(`Board moves to execute action pursuant to ${item.clauseNumber} (${item.title})`);
                            const el = document.getElementById('resolution-simulator');
                            if (el) el.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="text-[11px] font-mono text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer"
                        >
                          Test in Resolution Simulator →
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Section: Boardroom Resolution Simulator */}
        <div id="resolution-simulator" className="mt-12 pt-8 border-t border-slate-800 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
                Boardroom Resolution Simulator
              </h2>
              <p className="text-xs md:text-sm text-slate-400">
                Test any hypothetical board action against the Memorandum and Articles of Association to determine legal validity and constitutional enforceability.
              </p>
            </div>
          </div>

          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 space-y-6">
            {/* Quick Preset Buttons */}
            <div className="space-y-2">
              <span className="text-xs font-mono text-slate-400">Select a pre-loaded board resolution scenario:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                <button
                  onClick={() => {
                    setCustomResolution('Declare a $50M dividend paid exclusively in physical 1-kilo gold bullion bars directly to ordinary shareholders.');
                    runResolutionSimulation('Declare a $50M dividend paid exclusively in physical 1-kilo gold bullion bars directly to ordinary shareholders.');
                  }}
                  className="text-left p-3 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 text-xs text-slate-300 transition-colors cursor-pointer group"
                >
                  <span className="text-amber-400 font-bold block group-hover:text-amber-300">#1: Gold Bar Dividend (In Specie)</span>
                  <span className="text-[11px] text-slate-400">Pay out $50M in real vaulted gold bars</span>
                </button>

                <button
                  onClick={() => {
                    setCustomResolution('Conduct an emergency board meeting to vote on a $5B syndicated facility via Zoom while 3 directors are in-flight.');
                    runResolutionSimulation('Conduct an emergency board meeting to vote on a $5B syndicated facility via Zoom while 3 directors are in-flight.');
                  }}
                  className="text-left p-3 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 text-xs text-slate-300 transition-colors cursor-pointer group"
                >
                  <span className="text-sky-400 font-bold block group-hover:text-sky-300">#2: In-Flight Zoom Board Meeting</span>
                  <span className="text-[11px] text-slate-400">Pass binding resolutions from airplane WiFi</span>
                </button>

                <button
                  onClick={() => {
                    setCustomResolution('Forfeit and absorb $12M of unclaimed shareholder dividend checks that have remained uncashed since 2011.');
                    runResolutionSimulation('Forfeit and absorb $12M of unclaimed shareholder dividend checks that have remained uncashed since 2011.');
                  }}
                  className="text-left p-3 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 text-xs text-slate-300 transition-colors cursor-pointer group"
                >
                  <span className="text-emerald-400 font-bold block group-hover:text-emerald-300">#3: The 12-Year Vault Forfeiture</span>
                  <span className="text-[11px] text-slate-400">Absorb stale dividend checks into retained earnings</span>
                </button>

                <button
                  onClick={() => {
                    setCustomResolution('Issue $150M Series 1 Dollar Preference Shares at US$0.01 par with unilateral 30-day redemption call options.');
                    runResolutionSimulation('Issue $150M Series 1 Dollar Preference Shares at US$0.01 par with unilateral 30-day redemption call options.');
                  }}
                  className="text-left p-3 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 text-xs text-slate-300 transition-colors cursor-pointer group"
                >
                  <span className="text-purple-400 font-bold block group-hover:text-purple-300">#4: Penny-Par Preference Shares</span>
                  <span className="text-[11px] text-slate-400">Issue Tier-1 capital with callable options</span>
                </button>

                <button
                  onClick={() => {
                    setCustomResolution('Approve multi-million dollar vendor agreement with Director’s spouse’s software firm without written disclosure.');
                    runResolutionSimulation('Approve multi-million dollar vendor agreement with Director’s spouse’s software firm without written disclosure.');
                  }}
                  className="text-left p-3 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 text-xs text-slate-300 transition-colors cursor-pointer group"
                >
                  <span className="text-rose-400 font-bold block group-hover:text-rose-300">#5: Undisclosed Director Conflict</span>
                  <span className="text-[11px] text-slate-400">Secret vendor deal without Section 175 disclosure</span>
                </button>

                <button
                  onClick={() => {
                    setCustomResolution('Deploy algorithmic smartcard payment gateway collecting interchange fees across North America.');
                    runResolutionSimulation('Deploy algorithmic smartcard payment gateway collecting interchange fees across North America.');
                  }}
                  className="text-left p-3 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-slate-800 text-xs text-slate-300 transition-colors cursor-pointer group"
                >
                  <span className="text-amber-400 font-bold block group-hover:text-amber-300">#6: Smartcard & IT Gateway</span>
                  <span className="text-[11px] text-slate-400">Exercise Object 4(25) & (26) IT charter</span>
                </button>
              </div>
            </div>

            {/* Custom Input */}
            <div className="space-y-3">
              <label className="text-xs font-mono text-slate-400 block">
                Or formulate your own custom Board Resolution:
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  placeholder="e.g., Board moves to seize shares of defaulting investor under Article 29 lien..."
                  value={customResolution}
                  onChange={(e) => setCustomResolution(e.target.value)}
                  className="flex-1 px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs md:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition-colors font-mono"
                  onKeyDown={(e) => e.key === 'Enter' && runResolutionSimulation()}
                />
                <button
                  onClick={() => runResolutionSimulation()}
                  disabled={simulating || !customResolution.trim()}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0 shadow-lg shadow-amber-500/20 active:scale-95"
                >
                  {simulating ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                      Auditing Bylaws...
                    </>
                  ) : (
                    <>
                      <Scale className="w-4 h-4" />
                      Evaluate Resolution
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Simulation Result Card */}
            {simulationResult && (
              <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 space-y-4 animate-in fade-in duration-300">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    {simulationResult.status === 'APPROVED' && (
                      <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {simulationResult.status}: CONSTITUTIONALLY VALID
                      </span>
                    )}
                    {simulationResult.status === 'REJECTED' && (
                      <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {simulationResult.status}: ULTRA VIRES / VOID
                      </span>
                    )}
                    {simulationResult.status === 'CONDITIONAL' && (
                      <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1.5">
                        <HelpCircle className="w-3.5 h-3.5" />
                        {simulationResult.status}: REQUIRES S.175 SAFE HARBOR
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-mono text-slate-400">
                    Citibank Demo Business Inc. Corporate Registry Attestation
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="text-sm font-bold text-white">{simulationResult.ruling}</div>
                  <p className="text-xs text-amber-300 font-sans leading-relaxed">
                    💬 {simulationResult.funVerdict}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800/80">
                    <span className="text-[10px] font-mono text-slate-400 block uppercase mb-1">
                      Statutory Clauses Cited:
                    </span>
                    <ul className="space-y-1">
                      {simulationResult.relevantClauses.map((c, i) => (
                        <li key={i} className="text-xs text-sky-400 font-mono flex items-center gap-1.5">
                          <Shield className="w-3 h-3 text-sky-400 shrink-0" />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800/80">
                    <span className="text-[10px] font-mono text-slate-400 block uppercase mb-1">
                      General Counsel Boardroom Guidance:
                    </span>
                    <p className="text-xs text-slate-300 leading-relaxed font-sans">
                      {simulationResult.boardroomAdvice}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section: Interactive AI Bylaw Counselor */}
        <div className="mt-12 pt-8 border-t border-slate-800 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
                Ask the AI Corporate Bylaw Counselor
              </h2>
              <p className="text-xs md:text-sm text-slate-400">
                Have questions about quorum, director indemnification, foreign bank licensing, or dividend rights? Ask our instant constitutional engine.
              </p>
            </div>
          </div>

          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleAskCounselor('What is the minimum and maximum number of directors, and what is the quorum?')}
                className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-xs text-slate-300 border border-slate-800 transition-colors cursor-pointer"
              >
                ⚖️ How many directors are required for quorum?
              </button>
              <button
                onClick={() => handleAskCounselor('Can Citibank Demo Business issue cryptographic smartcards and run data processing mainframes?')}
                className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-xs text-slate-300 border border-slate-800 transition-colors cursor-pointer"
              >
                💳 Can Citi issue smartcards and crypto tech?
              </button>
              <button
                onClick={() => handleAskCounselor('What happens if a shareholder refuses to pay their capital call on unpaid shares?')}
                className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-xs text-slate-300 border border-slate-800 transition-colors cursor-pointer"
              >
                🔒 What happens if someone defaults on a share call?
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="Ask any corporate governance or legal question (e.g. Can we redeem Dollar Preference shares?)..."
                value={counselorQuestion}
                onChange={(e) => setCounselorQuestion(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs md:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-400 transition-colors font-mono"
                onKeyDown={(e) => e.key === 'Enter' && handleAskCounselor()}
              />
              <button
                onClick={() => handleAskCounselor()}
                disabled={counselorThinking || !counselorQuestion.trim()}
                className="px-6 py-2.5 rounded-xl text-xs font-bold bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0 shadow-lg shadow-sky-500/20 active:scale-95"
              >
                {counselorThinking ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    Consulting Charter...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Consult Counselor
                  </>
                )}
              </button>
            </div>

            {counselorAnswer && (
              <div className="p-5 rounded-xl bg-slate-950 border border-sky-500/30 text-xs md:text-sm text-slate-200 whitespace-pre-line leading-relaxed font-sans space-y-2">
                {counselorAnswer}
              </div>
            )}
          </div>
        </div>

        {/* Footer Attestation */}
        <div className="py-8 text-center text-xs text-slate-500 font-mono space-y-2 border-t border-slate-800">
          <p>
            MEMORANDUM & ARTICLES OF ASSOCIATION • CITIBANK DEMO BUSINESS INC. • CAPITAL: £3,000,000,000 + SERIES 1 PREFERENCE
          </p>
          <p className="text-[11px] text-slate-600">
            Certified by Kronos Apex Financial OS • Domicile: United States of America with Extraterritorial Commercial Powers
          </p>
        </div>
      </div>
    </div>
  );
};

export default CitiBylawsConsole;
