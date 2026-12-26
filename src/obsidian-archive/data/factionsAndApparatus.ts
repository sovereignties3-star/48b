import type { BibliographyEntry, FactionDossier, GlossaryEntry, TopologyLayer } from '../types';

export const FACTION_DOSSIERS: FactionDossier[] = [
  {
    id: 'high-directorate',
    accession: 'OA-FAC-001',
    name: 'The High Directorate',
    classification: 'Dormant Constitutional Council',
    mandate: 'Convenes only upon catastrophic epistemic capture to unseal emergency charters across specialized orders.',
    seat: 'Vienna Subterranean Arcades (rotating)',
    era: 'Chartered 1894 (Fictional)',
    systemsRole: 'Root Governance & Emergency Bootstrapping Quorum',
    historicalAnalogue: 'Post-Westphalian Treaty Commissions & Federalist Safeguard Councils',
    literaryArchetype: 'The Reluctant Council of Stewards',
    summary:
      'Designed specifically to remain powerless during ordinary peacetime prosperity, the High Directorate possesses neither standing armies nor commercial revenue. Its sole constitutional authority lies in recognizing systemic ledger capture and issuing multi-part activation mandates to the dormant orders.',
    keyProtocols: [
      'Unseals dormant charters via 4-of-5 physical wax-and-hardware quorum',
      'Prohibited from holding unilateral cryptographic overwrite keys',
      'Self-dissolves into advisory oversight once public ratification restores equilibrium'
    ],
    failureMode: 'Institutional paralysis when early warning signals mimic routine bureaucratic friction.',
    relatedChapters: ['chapter-1', 'chapter-2', 'chapter-7', 'chapter-9']
  },
  {
    id: 'iron-quill',
    accession: 'OA-FAC-002',
    name: 'Order of the Iron Quill',
    classification: 'Ancient Archival Vanguard',
    mandate: 'Preserves immutable historical provenance on physically etched, non-volatile alloy plates.',
    seat: 'Geneva & Alexandria Subterranean Vaults',
    era: 'Lineage traced to 1712 (Fictional)',
    systemsRole: 'Cold-Storage Root Anchors & Tamper-Evident Audit History',
    historicalAnalogue: 'Monastic Scriptoria, Maritime Notary Colleges & Legal Deposit Libraries',
    literaryArchetype: 'The Blind Chroniclers of Memory',
    plateId: 'quill',
    summary:
      'Dismissed in prosperous decades as dusty antiquarians, the Iron Quill unites classical paleography with SHA-3 etched tungsten storage. Their refusal to trust magnetic convenience supplies Mara Kaelen’s open-source client with unforgeable historical gravity.',
    keyProtocols: [
      'Tri-lingual oral verification prior to etching any genesis hash onto alloy',
      'Zero external fiber uplinks inside primary palimpsest vaults',
      'Preserves full philological lineage including rejected drafts and margin dissents'
    ],
    failureMode: 'Slow publication latency and excessive caution toward rapidly evolving software updates.',
    relatedChapters: ['chapter-2', 'chapter-3', 'chapter-7', 'chapter-8']
  },
  {
    id: 'citadel-watch',
    accession: 'OA-FAC-003',
    name: 'Citadel Watch',
    classification: 'Sovereign Security Enclave',
    mandate: 'Maintains air-gapped coastal relay sanctuaries capable of resisting synthetic flooding attacks.',
    seat: 'Bergen, Valparaíso & Hokkaido Basalt Stations',
    era: 'Established 1968 (Fictional)',
    systemsRole: 'Partition Isolation, DDoS Triage & Clean-Room Routing',
    historicalAnalogue: 'Hanseatic Coastal Kontors & Neutral Maritime Quarantine Stations',
    literaryArchetype: 'The Keepers of the Sea Cliff Lighthouse',
    plateId: 'citadel',
    summary:
      'Tasked with the austere discipline of cutting external wires before propaganda poisons domestic infrastructure, the Citadel Watch defends truth by defending silence—quarantining spoofed alerts until independent proof arrives.',
    keyProtocols: [
      'Intentional CP partitioning during Byzantine message storms',
      'Line-of-sight optical links across maritime straits',
      'Strict separation of emergency voice channels from automated packet relays'
    ],
    failureMode: 'Over-isolation risking genuine civic deprivation when legitimate alerts cannot traverse quarantine.',
    relatedChapters: ['chapter-3', 'chapter-4', 'chapter-6', 'chapter-7']
  },
  {
    id: 'builders-guild',
    accession: 'OA-FAC-004',
    name: 'The Builders’ Guild',
    classification: 'Federated Engineering Commons',
    mandate: 'Compiles, inspects, and physically deploys open-source infrastructure across twelve regional chapters.',
    seat: 'Rotterdam, Kyoto, Nairobi, São Paulo & Eight Sister Halls',
    era: 'Re-federated 2019 (Fictional)',
    systemsRole: 'Physical Layer Diversity & Reproducible Binary Supply Chain',
    historicalAnalogue: 'Cathedral Mason Lodges & Rural Electric Cooperatives',
    literaryArchetype: 'The Choral Artisans of Renewal',
    plateId: 'guild',
    summary:
      'The Guild grounds high-theory cryptography in wet copper, braided optical fiber, and solar micro-repeaters. By refusing proprietary black boxes, its regional chapters convert abstract code into neighborhoods that can repair themselves.',
    keyProtocols: [
      'Cross-continental reproducible builds signed independently before deployment',
      'Open Splice Accord mandating repair manuals in every local dialect',
      'Hardware diversity spanning radio, optical trunk, and ruggedized solar mesh'
    ],
    failureMode: 'Regional resource asymmetry requiring deliberate material solidarity from wealthy port chapters.',
    relatedChapters: ['chapter-4', 'chapter-5', 'chapter-6', 'chapter-8']
  },
  {
    id: 'brass-meridian',
    accession: 'OA-FAC-005',
    name: 'Wardens of the Brass Meridian',
    classification: 'Geodesic Chronometry Fellowship',
    mandate: 'Anchors global event ordering to astronomical observations and precision meridian instruments.',
    seat: 'Atacama Ridge & Samarkand Limestone Observatory',
    era: 'Continuous since 1428 Mythic Charter',
    systemsRole: 'Monotonic External Clock Synchronization & Ordering Integrity',
    historicalAnalogue: 'Samarkand Observatory Tables & Marine Chronometer Pioneers',
    literaryArchetype: 'The Astronomers Who Restore the Calendar',
    plateId: 'meridian',
    summary:
      'When commercial satellite timing signals are spoofed to twist sequence and causality, the Wardens pair horological brass astrolabes with radio-pulsar transit timing—giving disconnected societies an unbribeable shared heartbeat.',
    keyProtocols: [
      'Passive millisecond-pulsar phase calibration immune to terrestrial jamming',
      'Mechanical vernier cross-checks to verify software time libraries',
      'Periodic solstice epoch beacons distributed across low-bandwidth radio'
    ],
    failureMode: 'Sparse observatory staffing and acute vulnerability to severe atmospheric interference on optical links.',
    relatedChapters: ['chapter-5', 'chapter-6', 'chapter-7', 'chapter-8']
  },
  {
    id: 'betterment-of-humanity',
    accession: 'OA-SYS-006',
    name: 'Betterment of Humanity',
    classification: 'Open-Source Civic Verification App',
    mandate: 'Restores global stability by letting ordinary citizens verify document provenance and prove fraud anonymously.',
    seat: 'Distributed Public Repositories (Originated Lisbon)',
    era: 'Genesis Commit, Solstice Fracture Year 0',
    systemsRole: 'Peer-to-Peer Merkle-DAG Client & Zero-Knowledge Public Witness Layer',
    historicalAnalogue: 'Double-Entry Ledger Manuals, Open Scientific Preprints & Public Printing Presses',
    literaryArchetype: 'The Honest Tool of the Solitary Artificer',
    summary:
      'Authored initially by solo architect Mara Kaelen, Betterment of Humanity refuses founder privilege, hidden telemetry, and centralized moderation servers. It translates complex cryptographic hashes into plain human diffs legible inside clinics, harbors, and courtrooms.',
    keyProtocols: [
      'Deterministic human-readable document diffs anchored to Iron Quill hashes',
      'Zero-knowledge collective whistleblowing decoupling proof from retaliation',
      'Permanent forkability enforced via abdication of the founder maintainer key'
    ],
    failureMode: 'Usability fatigue if civic verification requires too much daily attention from exhausted citizens.',
    relatedChapters: ['chapter-1', 'chapter-2', 'chapter-4', 'chapter-6', 'chapter-7', 'chapter-9']
  },
  {
    id: 'the-adversary',
    accession: 'OA-ENT-007',
    name: 'The Adversary',
    classification: 'Antagonist · Systems Broker',
    mandate: 'Consolidates planetary infrastructure under unitary speed, trading deliberative verification for frictionless control.',
    seat: 'Zurich Clearing Exchange & Global Cable Hubs',
    era: 'Solstice Fracture, Year 0–2',
    systemsRole: 'Byzantine Equivocator, Time-Spoofing Attacker & Monoculture Consolidator',
    historicalAnalogue: 'Technocratic Autocrats & Monopoly Clearing Syndicates',
    literaryArchetype: 'The Velvet Usurper / Grand Inquisitor',
    summary:
      'Far from a cartoon villain, The Adversary embodies humanity’s genuine exhaustion with slow institutions. His brilliance lies in framing unilateral capture as compassionate efficiency—until collective zero-knowledge proofs strip away the illusion of inevitability.',
    keyProtocols: [
      'Split-view routing presenting tailored truths to isolated jurisdictions',
      'Micro-second GNSS drift injection to invert legal and maritime sequences',
      'Synthetic emergency volume designed to exhaust conventional fact-checkers'
    ],
    failureMode: 'Fatal dependence on centralized authority and personal attribution when faced with anonymous mathematical proof.',
    relatedChapters: ['chapter-1', 'chapter-3', 'chapter-6']
  },
  {
    id: 'the-sovereign',
    accession: 'OA-COV-008',
    name: 'The Sovereign',
    classification: 'Constitutional Covenant (Non-Personal)',
    mandate: 'Embodies lawful civic legitimacy created jointly by mutually accountable institutions and open public scrutiny.',
    seat: 'Reconstructed Spire of Tyre (Symbolic Root)',
    era: 'Re-ratified Year 2',
    systemsRole: 'Multi-Signature Threshold Legitimacy & Civic Equilibrium',
    historicalAnalogue: 'Spinozan Democratic Equilibrium & Constitutional Checks and Balances',
    literaryArchetype: 'The Empty Throne / Mirror of the Republic',
    plateId: 'spire',
    summary:
      'Revealed in Act III as an obsidian mirror framed by four interlocking brass key-halves, The Sovereign subverts the classic savior myth. Legitimacy never descends from a flawless monarch; it emerges whenever no single power can quietly rewrite yesterday.',
    keyProtocols: [
      'No living person or automated engine may claim sole occupancy',
      'Requires consensus across historical, defensive, physical, temporal, and public layers',
      'Permanently open to peaceful civic revision through transparent audit trails'
    ],
    failureMode: 'Erodes quietly whenever prosperity breeds complacency and citizens stop auditing the mirror.',
    relatedChapters: ['chapter-7', 'chapter-8', 'chapter-9']
  }
];

export const TOPOLOGY_LAYERS: TopologyLayer[] = [
  {
    id: 'sovereign',
    index: '01',
    label: 'The Sovereign Covenant',
    subtitle: 'Threshold Civic Legitimacy & Spire of Tyre',
    factionRef: 'The Sovereign · High Directorate',
    threatVector: 'Autocratic personalization of emergency powers into permanent unitary rule.',
    resilienceInvariant: '4-of-5 distributed ratification plus open citizen auditability; no founder key exists.',
    narrativeRole: 'Climax of Act III — transforms the returning-king myth into an open constitutional mirror.',
    colorTone: 'bronze'
  },
  {
    id: 'app',
    index: '02',
    label: 'Betterment of Humanity',
    subtitle: 'Open-Source Merkle Client & Zero-Knowledge Witness',
    factionRef: 'Mara Kaelen & 4,000+ Open Contributors',
    threatVector: 'Split-view propaganda, coercive censorship, and whistleblower deanonymization.',
    resilienceInvariant: 'Plain-language diffs + zero-knowledge group proofs decoupling evidence from personal risk.',
    narrativeRole: 'Connective tissue uniting every chapter from Lisbon garret to global harbor parity.',
    colorTone: 'lapis'
  },
  {
    id: 'meridian',
    index: '03',
    label: 'Wardens of the Brass Meridian',
    subtitle: 'Celestial Chronometry & Pulsar Epoch Sync',
    factionRef: 'Atacama & Samarkand Observatories',
    threatVector: 'Commercial GNSS spoofing corrupting sequence ordering across maritime and legal logs.',
    resilienceInvariant: 'Unbribeable radio-pulsar phase locking cross-checked by mechanical brass verniers.',
    narrativeRole: 'Reclaims the civil calendar in Chapter V, shattering perpetual emergency rhetoric.',
    colorTone: 'bronze'
  },
  {
    id: 'guild',
    index: '04',
    label: 'The Builders’ Guild',
    subtitle: 'Twelve Regional Chapters & Optical Mesh Commons',
    factionRef: 'Rotterdam, Kyoto, Nairobi, São Paulo + 8 Halls',
    threatVector: 'Single-vendor firmware backdoors and physical trench isolation.',
    resilienceInvariant: 'Reproducible multi-region builds flashed onto heterogeneous solar and optical hardware.',
    narrativeRole: 'Transforms theoretical cryptography into tactile human solidarity during Act II.',
    colorTone: 'stone'
  },
  {
    id: 'citadel',
    index: '05',
    label: 'Citadel Watch',
    subtitle: 'Air-Gapped Coastal Enclaves & Quarantine Relays',
    factionRef: 'Bergen, Valparaíso & Hokkaido Stations',
    threatVector: 'Byzantine bandwidth flooding and forged emergency evacuation broadcasts.',
    resilienceInvariant: 'Deliberate CP partitioning prioritizing uncorrupted accuracy over synthetic uptime.',
    narrativeRole: 'Carves out physical clean rooms where truth survives the worst storms of Act I.',
    colorTone: 'lapis'
  },
  {
    id: 'quill',
    index: '06',
    label: 'Order of the Iron Quill',
    subtitle: 'Etched Tungsten Palimpsests & Cold-Storage Roots',
    factionRef: 'Geneva & Alexandria Subterranean Vaults',
    threatVector: 'Retroactive silent revision of treaties, deeds, and foundational statutory records.',
    resilienceInvariant: 'Non-volatile geological storage anchored with tri-lingual philological witness records.',
    narrativeRole: 'Supplies historical gravity so modern software can remember what yesterday cost.',
    colorTone: 'stone'
  }
];

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Administrative Tempo',
    category: 'Institutional History',
    definition: 'The strategic asymmetry achieved when an authority modifies records faster than deliberative bodies or citizens can verify prior versions.',
    chapterRef: 'Chapter I'
  },
  {
    term: 'Byzantine Equivocation',
    category: 'Distributed Systems',
    definition: 'An adversarial fault in which a compromised coordinator presents contradictory, validly signed histories to different observers simultaneously.',
    chapterRef: 'Chapter I'
  },
  {
    term: 'Time-Binding Media',
    category: 'Institutional History',
    definition: 'Drawing on Harold Innis, physical substrates (etched tungsten, limestone, vellum) engineered to endure across centuries rather than instant continental broadcast.',
    chapterRef: 'Chapter II'
  },
  {
    term: 'Genesis Anchor',
    category: 'Distributed Systems',
    definition: 'An immutable out-of-band cryptographic digest embedded at initialization so newly connected nodes cannot be deceived about foundational history.',
    chapterRef: 'Chapter II'
  },
  {
    term: 'Intentional Partition (CP)',
    category: 'Distributed Systems',
    definition: 'Deliberately severing untrusted network links during an attack to safeguard data integrity over temporary global availability.',
    chapterRef: 'Chapter III'
  },
  {
    term: 'Open Splice Accord',
    category: 'Institutional History',
    definition: 'The Builders’ Guild pact guaranteeing reproducible open-source firmware and shared repair literacy across all twelve regional chapters.',
    chapterRef: 'Chapter IV'
  },
  {
    term: 'Polyphonic Epic',
    category: 'Mythopoesis',
    definition: 'A narrative structure drawn from Bakhtin that replaces a single heroic monologue with intersecting regional voices carrying equal moral authority.',
    chapterRef: 'Chapter IV'
  },
  {
    term: 'Pulsar Epoch Sync',
    category: 'Distributed Systems',
    definition: 'Using distant neutron-star arrival intervals to calibrate monotonic network clocks beyond the reach of terrestrial satellite jamming.',
    chapterRef: 'Chapter V'
  },
  {
    term: 'Zero-Knowledge Attestation',
    category: 'Distributed Systems',
    definition: 'A mathematical proof confirming a claimant possesses authorized evidence of wrongdoing without revealing the claimant’s individual identity.',
    chapterRef: 'Chapter VI'
  },
  {
    term: 'Anti-Babel Motif',
    category: 'Mythopoesis',
    definition: 'The narrative reversal in which monumental civic architecture fosters plural regional languages united by a transparent verification standard.',
    chapterRef: 'Chapter VIII'
  },
  {
    term: 'Key-Ceremony Abdication',
    category: 'Distributed Systems',
    definition: 'The deliberate destruction of a project founder’s privileged signing key to transfer permanent stewardship to polycentric community governance.',
    chapterRef: 'Chapter VII'
  },
  {
    term: 'Civic Metis',
    category: 'Institutional History',
    definition: 'Local, practical, experience-earned knowledge—symbolized by harbor pilots, midwives, and cable splicers—that resists brittle top-down blueprints.',
    chapterRef: 'Chapter IX'
  }
];

export const BIBLIOGRAPHY_ENTRIES: BibliographyEntry[] = [
  {
    id: 'bib-1',
    authors: 'Arendt, Hannah',
    year: '1967',
    title: 'Truth and Politics',
    publication: 'The New Yorker / Between Past and Future',
    note: 'Core political theory reference underpinning Chapter VI analysis of institutional truth protection.',
    fictional: false
  },
  {
    id: 'bib-2',
    authors: 'Aubet, María Eugenia',
    year: '2001',
    title: 'The Phoenicians and the West: Politics, Colonies and Trade',
    publication: 'Cambridge University Press',
    note: 'Historical grounding for the maritime reciprocity symbolism of the reconstructed Spire of Tyre.',
    fictional: false
  },
  {
    id: 'bib-3',
    authors: 'Bakhtin, Mikhail',
    year: '1981',
    title: 'The Dialogic Imagination',
    publication: 'University of Texas Press',
    note: 'Framework for multi-regional choral narration across Builders’ Guild chapters.',
    fictional: false
  },
  {
    id: 'bib-4',
    authors: 'Braudel, Fernand',
    year: '1972',
    title: 'The Mediterranean and the Mediterranean World in the Age of Philip II',
    publication: 'Harper & Row',
    note: 'Longue-durée framing for coastal relay enclaves and port trade resilience.',
    fictional: false
  },
  {
    id: 'bib-5',
    authors: 'Brewer, Eric',
    year: '2012',
    title: 'CAP Twelve Years Later: How the Rules Have Changed',
    publication: 'IEEE Computer, 45(2), 23–29',
    note: 'Formal basis for Citadel Watch intentional disconnect protocols.',
    fictional: false
  },
  {
    id: 'bib-6',
    authors: 'Goldwasser, S., Micali, S., & Rackoff, C.',
    year: '1985',
    title: 'The Knowledge Complexity of Interactive Proof-Systems',
    publication: 'Proceedings of STOC',
    note: 'Foundational cryptographic lineage for the Public Witness Protocol.',
    fictional: false
  },
  {
    id: 'bib-7',
    authors: 'Innis, Harold A.',
    year: '1951',
    title: 'The Bias of Communication',
    publication: 'University of Toronto Press',
    note: 'Time-binding vs. space-binding media model structuring the Order of the Iron Quill.',
    fictional: false
  },
  {
    id: 'bib-8',
    authors: 'Lamport, L., Shostak, R., & Pease, M.',
    year: '1982',
    title: 'The Byzantine Generals Problem',
    publication: 'ACM TOPLAS, 4(3), 382–401',
    note: 'Primary formal lens for analyzing split-view routing capture in Act I.',
    fictional: false
  },
  {
    id: 'bib-9',
    authors: 'Ostrom, Elinor',
    year: '1990',
    title: 'Governing the Commons',
    publication: 'Cambridge University Press',
    note: 'Polycentric institutional template for the twelve regional chapters of the Builders’ Guild.',
    fictional: false
  },
  {
    id: 'bib-10',
    authors: 'Ricoeur, Paul',
    year: '1984',
    title: 'Time and Narrative, Volume 1',
    publication: 'University of Chicago Press',
    note: 'Theoretical bridge between cryptographic chronicle and civic mythopoesis.',
    fictional: false
  },
  {
    id: 'bib-11',
    authors: 'Scott, James C.',
    year: '1998',
    title: 'Seeing Like a State',
    publication: 'Yale University Press',
    note: 'Distinction between authoritarian legibility and resilient local metis.',
    fictional: false
  },
  {
    id: 'bib-12',
    authors: 'Vance, Eleanor M.',
    year: '2025',
    title: 'Submarine Choke Points and Civic Time: Preliminary Notes on the Solstice Corpus',
    publication: 'Stanford Interdisciplinary Monograph Series IV (Fictional)',
    note: 'Primary framing dossier for The Obsidian Archive narrative and screenplay.',
    fictional: true
  },
  {
    id: 'bib-13',
    authors: 'Al-Mansoor, Farah & Lindholm, Tomas',
    year: '2026',
    title: 'Tungsten & Transit: Harmonizing Cold-Storage Provenance with Optical Epoch Beacons',
    publication: 'Geneva-Samarkand Joint Technical Folio (Fictional)',
    note: 'Archival primary document cited in Chapters II, V, and VIII.',
    fictional: true
  },
  {
    id: 'bib-14',
    authors: 'Kaelen, Mara (ed. Open Splice Maintainers)',
    year: '2026',
    title: 'Betterment of Humanity: Protocol Specification & Public Witness Notes',
    publication: 'Distributed Public Mirror, OA-SPEC-1.0 (Fictional)',
    note: 'Open-source repository specification accompanying the dramatic screenplay.',
    fictional: true
  }
];
