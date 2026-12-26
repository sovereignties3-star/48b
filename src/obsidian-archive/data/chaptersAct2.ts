import type { Chapter } from '../types';

export const CHAPTERS_ACT_2: Chapter[] = [
  {
    id: 'chapter-4',
    roman: 'IV',
    number: 4,
    act: 2,
    actTitle: 'The Meridian Awakening',
    title: 'Regional Chapters of the Builders’ Guild',
    subtitle: 'Civic Infrastructure, Optical Commons, and Decentralized Craft Solidarity',
    accession: 'OA-MS-02.01',
    readingMinutes: 11,
    location: 'Rotterdam, Kyoto, Nairobi & São Paulo',
    epoch: 'Year 1 · Month 6',
    factions: ['The Builders’ Guild', 'Betterment of Humanity', 'Citadel Watch'],
    plateId: 'guild',
    abstract:
      'Because software cannot traverse severed trenches alone, the High Directorate convenes every regional chapter of the Builders’ Guild. Electricians, fiber splicers, and municipal archivists physically construct a resilient commons running the Betterment of Humanity kernel.',
    paragraphs: [
      'A recurring blind spot within twenty-first-century cybernetic theory is the illusion that networks float free of concrete, copper, salt spray, and municipal labor unions. Prof. Vance’s dissertation chapters on Act II dismantle this abstraction by foregrounding the Builders’ Guild—a federated fellowship of structural engineers, maritime welders, optical splicers, and rural cooperative linemen organized across twelve regional chapters. Whereas The Adversary’s control apparatus rested atop thin layers of financial leverage and proprietary firmware, the Guild possessed something infinitely harder to expropriate: tactile mastery of physical repair.[1]',
      'In simultaneous assemblies inside timber drafting halls in Rotterdam, earthquake-braced annexes in Kyoto, solar-cooled courtyards in Nairobi, and port warehouses in São Paulo, chapter stewards ratify a compact known as the Open Splice Accord. Each locality agrees to inspect, compile, and flash the Betterment of Humanity kernel directly onto commodity solar-powered mesh repeaters—rejecting closed-box vendor updates in favor of reproducible builds audited aloud by neighboring chapters. In distributed systems terms, this transforms supply-chain diversity from an accidental inefficiency into an active defense against monoculture capture.[2]',
      'From the lens of comparative literature, Chapter IV marks the transition from solitary quest to choral epic. Mara Kaelen steps away from the keyboard as sole protagonist, appearing on regional blueprints merely as one contributor among four thousand signed committers. When a storm severs a river crossing outside São Paulo, it is neither a secret agent nor an orbiting satellite that restores clinic records, but an apprentice cable-jointer named Mateus ferrying spliced waterproof conduits across flooded streets beside a midwife holding a handheld verification mirror.[3]',
      'Through these intersecting vignettes, the narrative advances its sharpest political claim: institutional resilience is never stored solely inside constitutions or algorithms. It survives in the civic dignity of guilds willing to refuse coerced black-box compliance in defense of their neighbors’ right to know what their infrastructure actually executes.'
    ],
    pullQuote: {
      text: 'No sovereign cloud can command a city whose electricians know how to solder their own sunrise.',
      attribution: 'Open Splice Accord, Preamble — Rotterdam & Nairobi Regional Chapters'
    },
    footnotes: [
      {
        id: 'fn-4-1',
        marker: 1,
        discipline: 'Geopolitical History',
        citation: 'Ostrom, E. (1990). Governing the Commons. Cambridge University Press.',
        note: 'The twelve regional chapters closely satisfy Elinor Ostrom’s eight design principles for durable polycentric commons governance.'
      },
      {
        id: 'fn-4-2',
        marker: 2,
        discipline: 'Distributed Systems',
        citation: 'Wheeler, D. A. (2005). "Countering Trusting Trust through Diverse Double-Compiling." ACSAC.',
        note: 'Independent cross-regional reproducible builds prevent The Adversary from concealing silent backdoors inside compromised compiler toolchains.'
      },
      {
        id: 'fn-4-3',
        marker: 3,
        discipline: 'Comparative Literature',
        citation: 'Bakhtin, M. (1981). The Dialogic Imagination. University of Texas Press.',
        note: 'Chapter IV employs deliberate narrative polyphony—replacing a single heroic monologue with four overlapping regional cadences.'
      }
    ],
    crossRef: {
      systemsPrinciple: 'Reproducible Builds & Physical Layer Diversity',
      systemsAnalysis:
        'A monoculture of hardware and upstream routing allows a single exploit to silence continents. Regional Guild chapters compile independent binaries and deploy heterogeneous radio, optical, and acoustic relays.',
      mythicMotif: 'The Guild of Hephaestus & The Choral Builders',
      mythicAnalysis:
        'Classical epics honor the bronze smith who forges the shield that bears the image of the entire civic world—agriculture, courts, and festivals—rather than weapons of conquest alone.',
      historicalAnalogue: 'Medieval Cathedral Mason Lodges & Rural Electric Cooperatives'
    },
    scenes: [
      {
        id: 'sc-4-1',
        sceneNumber: '08',
        act: 2,
        chapterId: 'chapter-4',
        slugline: 'INT. ROTTERDAM TIMBER GUILD HALL - AFTERNOON',
        setting: 'INT',
        timeOfDay: 'AFTERNOON',
        location: 'Rotterdam',
        factions: ['The Builders’ Guild', 'Betterment of Humanity'],
        runtimeMin: 5,
        beatSummary: 'Guild engineers verify deterministic checksums across three continents before releasing physical fiber splice manifests.',
        cameraAndSound: 'Golden diagonal sunbeams cutting across walnut tables stacked with braided blue and amber fiber spools; brisk overlap of multilingual voices.',
        elements: [
          { type: 'action', text: 'Four engineers stand over a blueprint map of the Rhine-Meuse delta. A brass plumb bob marks the cut-line where municipal fiber bypasses the compromised commercial exchange.' },
          { type: 'character', name: 'STEWARD HENDRIKS' },
          { type: 'dialogue', text: 'Kyoto’s compile matches Nairobi’s byte-for-byte. Rotterdam’s hash is identical. Not one hidden line.' },
          { type: 'character', name: 'ENGINEER OKAFOR', parenthetical: 'over warm shortwave link from Nairobi' },
          { type: 'dialogue', text: 'Then splice the trunk before dusk. Let the harbor breathe on its own clock again.' }
        ]
      },
      {
        id: 'sc-4-2',
        sceneNumber: '09',
        act: 2,
        chapterId: 'chapter-4',
        slugline: 'EXT. FLOODED CAUSEWAY, SÃO PAULO - DUSK',
        setting: 'EXT',
        timeOfDay: 'DUSK',
        location: 'São Paulo',
        factions: ['The Builders’ Guild'],
        runtimeMin: 4,
        beatSummary: 'Apprentice linemen lash a solar mesh node to a concrete bridge abutment so local clinics can validate water purity certificates.',
        cameraAndSound: 'Low rain-streaked lens above rushing amber water; tactile click of aluminum latches snapping shut around dry seals.',
        elements: [
          { type: 'action', text: 'MATEUS (22) climbs a wet steel ladder carrying a matte aluminum repeater strapped across his shoulders. Below, neighborhood residents wait silently under umbrellas.' },
          { type: 'character', name: 'MIDWIFE CLARA', parenthetical: 'holding a small e-ink Betterment reader' },
          { type: 'dialogue', text: 'It just turned steady. Yesterday’s water report from the east reservoir is confirmed genuine. The mothers can drink.' }
        ]
      }
    ]
  },
  {
    id: 'chapter-5',
    roman: 'V',
    number: 5,
    act: 2,
    actTitle: 'The Meridian Awakening',
    title: 'The Brass Meridian',
    subtitle: 'Pulsar Chronometry, Celestial Cartography, and Trustless Ordering',
    accession: 'OA-MS-02.02',
    readingMinutes: 12,
    location: 'Atacama Ridge & Samarkand Observatory',
    epoch: 'Year 1 · Month 9',
    factions: ['Wardens of the Brass Meridian', 'The Builders’ Guild', 'Betterment of Humanity'],
    plateId: 'meridian',
    abstract:
      'When The Adversary corrupts global satellite timekeeping signals to reorder financial settlements and legal filings, the dormant Wardens of the Brass Meridian awaken—anchoring global consensus to astronomical epochs and precision optical astrolabes.',
    paragraphs: [
      'Every distributed ledger lives or dies by sequence: deciding which event occurred before another when observers stand separated by oceans and adversarial delays. During the ninth month of the fracture, The Adversary executes his subtlest maneuver, introducing micro-second spoofing offsets into commercial GNSS timing constellations. Courts begin receiving contradictory timestamps for identical contracts; grid substations trip out of phase; municipal clearing slows into mutual suspicion. It is precisely this crisis of corrupted temporality that compels the High Directorate to awaken its most enigmatic fellowship: the Wardens of the Brass Meridian.[1]',
      'Stationed at high-altitude astronomical ridges stretching from the Atacama plateau to a restored limestone observatory outside Samarkand, the Wardens maintain hybrid instruments—exquisite concentric brass-and-obsidian astrolabes coupled to optical millisecond-pulsar receivers. Because distant neutron stars cannot be bribed, subpoenaed, or firmware-patched by any earthly faction, the Wardens’ meridian calibration establishes an unassailable celestial heartbeat. Even disconnected Guild chapters separated by weeks of packet silence can reconcile event orderings cleanly once they re-observe the same meridian transit.[2]',
      'In comparative literature, timekeeping carries profound mythic weight. Tyrannical regimes habitually seize the calendar—renaming months, erasing inconvenient anniversaries, or compressing crises into perpetual present urgency. By literally returning the world’s civil clock to the geometry of the heavens, the Wardens reenact a foundational trope of classical cosmology: re-aligning a disordered polis with an order larger than the ego of its current ruler.[3]',
      'Yet the screenplay refuses to mystify their craft. Mara Kaelen travels to the Atacama observatory and discovers an elderly horologist carefully adjusting a vernier screw with oil-stained fingers. In an unforgettable scene of scholarly humility, she strips away every redundant abstraction inside Betterment of Humanity’s consensus engine, replacing opaque quorum timers with the Wardens’ simple, auditable meridian epoch curve.'
    ],
    pullQuote: {
      text: 'You may buy every cable beneath the Atlantic, but you cannot rewrite the arrival of a star ten thousand light-years in transit.',
      attribution: 'Warden-Geodesist Farah Al-Mansoor, Atacama Meridian Notebook'
    },
    footnotes: [
      {
        id: 'fn-5-1',
        marker: 1,
        discipline: 'Distributed Systems',
        citation: 'Corbett, J. C., et al. (2013). "Spanner: Google’s Globally Distributed Database." ACM TOCS, 31(3), 1–22.',
        note: 'Illustrates how global transaction ordering depends heavily on bounded clock uncertainty—making spoofed time sources a catastrophic single point of failure.'
      },
      {
        id: 'fn-5-2',
        marker: 2,
        discipline: 'Geopolitical History',
        citation: 'Sobel, D. (1995). Longitude. Walker & Company.',
        note: 'The Wardens consciously inherit John Harrison’s marine chronometer ethos: precision decentralized time as an instrument freeing navigators from metropolitan bottlenecks.'
      },
      {
        id: 'fn-5-3',
        marker: 3,
        discipline: 'Comparative Literature',
        citation: 'Eliade, M. (1959). The Sacred and the Profane. Harcourt.',
        note: 'The alignment of earthly governance with celestial meridians echoes ancient axis-mundi cosmology, repurposed here for open civic epistemology.'
      }
    ],
    crossRef: {
      systemsPrinciple: 'Byzantine-Resistant External Epoch Synchronization',
      systemsAnalysis:
        'Without independent monotonic time anchors, attackers can mount replay and sequence-inversion attacks against partitioned regions. Passive radio-pulsar phase locking provides an unspoofable shared clock.',
      mythicMotif: 'The Astrolabe of Heaven & The Broken Calendar',
      mythicAnalysis:
        'Reclaiming the calendar dissolves the Adversary’s spell of perpetual emergency, restoring rhythmic seasons in which deliberative democracy can again function.',
      historicalAnalogue: '15th-Century Samarkand Zij-i-Sultani Tables & Maritime Meridian Observatories'
    },
    scenes: [
      {
        id: 'sc-5-1',
        sceneNumber: '10',
        act: 2,
        chapterId: 'chapter-5',
        slugline: 'INT. SAMARKAND MERIDIAN CHAMBER - NIGHT',
        setting: 'INT',
        timeOfDay: 'NIGHT',
        location: 'Samarkand Ridge',
        factions: ['Wardens of the Brass Meridian'],
        runtimeMin: 5,
        beatSummary: 'Through an open dome slit above desert limestone, Warden Al-Mansoor rotates an obsidian-and-brass astrolabe to expose satellite time drift.',
        cameraAndSound: 'Symmetrical museum-grade frame; slow mechanical gear whisper against dry mountain wind.',
        elements: [
          { type: 'action', text: 'Starlight strikes the bevel of a concentric brass meridian ring resting on travertine. A thin needle marks a four-degree divergence between commercial GPS time and the sky.' },
          { type: 'character', name: 'AL-MANSOOR' },
          { type: 'dialogue', text: 'They stole six seconds from the southern shipping lanes tonight. Enough to make an honest cargo look stolen and a bribe look punctual.' }
        ]
      },
      {
        id: 'sc-5-2',
        sceneNumber: '11',
        act: 2,
        chapterId: 'chapter-5',
        slugline: 'EXT. ATACAMA OBSERVATORY TERRACE - PRE-DAWN',
        setting: 'EXT',
        timeOfDay: 'PRE-DAWN',
        location: 'Atacama Plateau',
        factions: ['Wardens of the Brass Meridian', 'Betterment of Humanity'],
        runtimeMin: 6,
        beatSummary: 'Mara meets the Wardens for the first time and commits the pulsar-backed epoch specification to the global public repository.',
        cameraAndSound: 'Wide panoramic stillness; purple high-desert horizon slowly catching gold light across brass vernier arcs.',
        elements: [
          { type: 'action', text: 'MARA holds her laptop closed against her chest, mesmerized by the slow rotation of the physical meridian sculpture beside the radio dish.' },
          { type: 'character', name: 'MARA' },
          { type: 'dialogue', text: 'I spent a year trying to write a clock nobody could bully. You kept it inside bronze and math before my grandparents were born.' },
          { type: 'character', name: 'AL-MANSOOR', parenthetical: 'smiling quietly' },
          { type: 'dialogue', text: 'Instruments sleep, architect. Until someone dares to ask the sky for a second opinion.' }
        ]
      }
    ]
  },
  {
    id: 'chapter-6',
    roman: 'VI',
    number: 6,
    act: 2,
    actTitle: 'The Meridian Awakening',
    title: 'The Siege of Zero-Knowledge',
    subtitle: 'Public Witness Proofs, Ideological Duel, and the Limits of Coercion',
    accession: 'OA-MS-02.03',
    readingMinutes: 13,
    location: 'Global Broadcast Commons & Coastal Strait',
    epoch: 'Year 1 · Month 11',
    factions: ['The Adversary', 'Betterment of Humanity', 'The Builders’ Guild', 'Wardens of the Brass Meridian'],
    plateId: 'citadel',
    abstract:
      'Confronted with accelerating defections among port authorities and municipal utilities, The Adversary summons the world to an ideological ultimatum. Mara responds by shipping the Public Witness Protocol—allowing citizens to prove systemic fraud mathematically without exposing vulnerable sources.',
    paragraphs: [
      'Every sophisticated thriller demands a dramatic midpoint where the antagonist articulates a thesis uncomfortably close to truth. In Chapter VI, The Adversary ceases pretending to be merely a neutral technician and grants a rare unscripted interview broadcast simultaneously across twelve hemispheres. His argument cuts straight through romantic idealism: humanity, he contends, does not truly desire the exhausting cognitive labor of continuous verification. It desires warmth, punctual trains, and someone decisive enough to absorb the blame when hard choices strike. For a fleeting twenty-four hours, public exhaustion tilts dangerously toward his bargain.[1]',
      'What defeats this temptation is neither counter-charisma nor theatrical martyrdom, but a quiet breakthrough in cryptographic empathy. Working with contributors across the Builders’ Guild and the Iron Quill, Mara deploys version 1.0 of the Public Witness Protocol inside Betterment of Humanity. Using compact zero-knowledge membership proofs anchored to the Wardens’ meridian epochs, municipal dockworkers, hydro-electric operators, and central bank auditors can mathematically prove they hold authentic, contradictory orders signed by The Adversary—while keeping their individual identities cryptographically indistinguishable from ten thousand peers.[2]',
      'Literary theorists analyzing this turning point highlight its radical departure from the classic "lone whistleblower" tragedy. In conventional espionage thrillers, truth requires a sacrificial victim who must die to authenticate a stolen dossier. Zero-knowledge verification decouples evidence from personal annihilation. When forty-seven harbor pilots simultaneously publish anonymous proofs exposing altered ballast and grain diversion manifests, retaliation becomes mathematically blind—The Adversary can no longer intimidate a single name without arresting every harbor crew on earth.[3]',
      'By dawn of the eleventh month, the spell of inevitability breaks. Cities do not riot; they simply switch their municipal displays to the Betterment parity view. Across Rotterdam, Alexandria, Bergen, Kyoto, and Valparaíso, quiet amber meridian indicators align in unison, preparing the geopolitical ground for Act III: the reconstruction of civic legitimacy itself.'
    ],
    pullQuote: {
      text: 'Courage should never be the admission fee required to prove that two ledgers disagree.',
      attribution: 'Mara Kaelen, Release Notes for the Public Witness Protocol'
    },
    footnotes: [
      {
        id: 'fn-6-1',
        marker: 1,
        discipline: 'Comparative Literature',
        citation: 'Dostoevsky, F. (1880). "The Grand Inquisitor," The Brothers Karamazov.',
        note: 'The Adversary’s offer of miracle, mystery, and authority in exchange for cognitive peace consciously updates Dostoevsky’s most enduring political dialectic.'
      },
      {
        id: 'fn-6-2',
        marker: 2,
        discipline: 'Distributed Systems',
        citation: 'Goldwasser, S., Micali, S., & Rackoff, C. (1985). "The Knowledge Complexity of Interactive Proof-Systems." STOC.',
        note: 'Non-interactive zero-knowledge proofs permit public verification of credentialed whistleblowing without deanonymizing the prover.'
      },
      {
        id: 'fn-6-3',
        marker: 3,
        discipline: 'Geopolitical History',
        citation: 'Arendt, H. (1967). "Truth and Politics." The New Yorker.',
        note: 'Arendt observes that factual truth survives authoritarian pressure only when protected by independent institutions whose survival is decoupled from the ruler’s favor.'
      }
    ],
    crossRef: {
      systemsPrinciple: 'Zero-Knowledge Collective Attestation',
      systemsAnalysis:
        'Anonymous credential proofs collapse the retaliation surface of truth-telling. Auditors prove statement validity and institutional authorization without leaking node identity.',
      mythicMotif: 'The Emperor’s Invisible Ledger & The Chorus of Witnesses',
      mythicAnalysis:
        'Instead of a single child pointing at the sovereign’s nakedness, the entire civic guild speaks simultaneously from behind a mathematical shield of solidarity.',
      historicalAnalogue: 'Anonymous Merchant Jurors & Modern Whistleblower Cryptographic Dropboxes'
    },
    scenes: [
      {
        id: 'sc-6-1',
        sceneNumber: '12',
        act: 2,
        chapterId: 'chapter-6',
        slugline: 'INT. GLOBAL BROADCAST STUDIO, GENEVA - NIGHT',
        setting: 'INT',
        timeOfDay: 'NIGHT',
        location: 'Zurich / Geneva Broadcast Hub',
        factions: ['The Adversary'],
        runtimeMin: 6,
        beatSummary: 'The Adversary delivers his chillingly reasonable Grand Inquisitor monologue directly into lens, offering comfort in exchange for obedience.',
        cameraAndSound: 'Locked medium close-up, warm studio key light, total absence of underscore until the final sentence lands.',
        elements: [
          { type: 'action', text: 'THE ADVERSARY sits without guards in a tailored charcoal suit, sleeves folded lightly. No flags behind him—only calm dark slate.' },
          { type: 'character', name: 'THE ADVERSARY' },
          { type: 'dialogue', text: 'Ask the baker in Lisbon if she wants a Merkle proof at four in the morning, or flour delivered on time. People call my order control only until the lights stay on.' },
          { type: 'transition', text: 'CROSS-CUT TO:' }
        ]
      },
      {
        id: 'sc-6-2',
        sceneNumber: '13',
        act: 2,
        chapterId: 'chapter-6',
        slugline: 'INT. HARBOR DISPATCH OFFICES (MONTAGE) - PRE-DAWN',
        setting: 'INT',
        timeOfDay: 'PRE-DAWN',
        location: 'Global Ports',
        factions: ['Betterment of Humanity', 'The Builders’ Guild', 'Wardens of the Brass Meridian'],
        runtimeMin: 5,
        beatSummary: 'Forty-seven dock masters across four oceans click a single anonymous verify button—flooding the public record with unassailable proof of diverted grain shipments.',
        cameraAndSound: 'Quiet rhythmic match-cuts: weathered thumbs striking matte glass screens, each click resolving into a gentle harmonic chord.',
        elements: [
          { type: 'action', text: 'In Rotterdam, Manila, Santos, and Halifax, operators verify their own manifests against the pulsar epoch and submit zero-knowledge proofs simultaneously. None can be traced; all forty-seven check out mathematically.' },
          { type: 'character', name: 'THE ADVERSARY', parenthetical: 'back in studio, staring at a silent red prompter' },
          { type: 'dialogue', text: 'Who signed this? Give me a name.' },
          { type: 'character', name: 'STUDIO PRODUCER', parenthetical: 'whispering off-screen' },
          { type: 'dialogue', text: 'Sir… the math says it was all of them. And none of them.' },
          { type: 'transition', text: 'HOLD ON SILENCE — END OF ACT II.' }
        ]
      }
    ]
  }
];
