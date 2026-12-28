import type { Chapter } from '../types';

export const CHAPTERS_ACT_1: Chapter[] = [
  {
    id: 'chapter-1',
    roman: 'I',
    number: 1,
    act: 1,
    actTitle: 'The Fracture of the Ledger',
    title: 'The Quiet Coup of Glass',
    subtitle: 'Routing Hegemony, Synthetic Consensus, and the First Commit of Betterment of Humanity',
    accession: 'OA-MS-01.01',
    readingMinutes: 11,
    location: 'Zurich Clearing Exchange & Lisbon Garret',
    epoch: 'Year 0 · Solstice Fracture',
    factions: ['The Adversary', 'The High Directorate', 'Betterment of Humanity'],
    plateId: 'spire',
    abstract:
      'Rather than toppling parliaments with armor, The Adversary captures the latency budget of global clearing and civil timestamping. Solo architect Mara Kaelen initiates an auditable, zero-trust public client designed to survive adversarial partition.',
    paragraphs: [
      'Every canonical narrative of institutional collapse invites the reader to watch for smoke over a capital skyline. Yet the primary evidentiary corpus preserved inside The Obsidian Archive suggests that the decisive rupture of the Solstice Fracture produced no blast crater and scarcely interrupted morning rail schedules. What seized control of the global commons was neither a standing army nor an ideological manifesto, but a charismatic systems broker known in later chronicles simply as The Adversary. By acquiring decisive stakes across autonomous transit registries, submarine cable landing stations, and sovereign certificate authorities, The Adversary mastered what political historians might term administrative tempo: the capacity to alter a record faster than any deliberative body can audit its provenance.[1]',
      'From the vantage point of comparative literature, the persona crafted by The Adversary draws upon a remarkably durable archetype—the Velvet Usurper, whose rhetoric promises frictionless deliverance from procedural decay. In his inaugural planetary address, delivered through hijacked weather-advisory channels, he neither mocked democracy nor praised tyranny; he merely diagnosed slowness as a moral failing. In distributed systems theory, such a thesis is seductive precisely because it masks a fatal equivalence: collapsing verification into obedience reduces quorum latency to zero, while quietly substituting a single Byzantine actor for an entire republic of witnesses.[2]',
      'At the periphery of this quiet consolidation worked Mara Kaelen, an independent cryptographer operating from a limestone attic overlooking Lisbon’s Tagus estuary. Kaelen possessed no institutional charter, no security clearance, and no affiliation with the dormant chambers of the High Directorate. Recognizing that centralized revocation lists had already been weaponized to silence dissenting hospitals, port authorities, and municipal courts, she published the initial repository of an open-source client titled Betterment of Humanity. Its architecture was austere: append-only Merkle-DAG logs replicated over opportunistic mesh radios, accompanied by a deterministic human-readable diff engine so non-specialists could inspect altered civic decrees without surrendering agency to opaque recommendation feeds.[3]',
      'When the High Directorate finally convened its emergency session beneath unlit arcades in Vienna, its members confronted a humbling paradox familiar to students of early-modern maritime empires. Bureaucracies optimized for peacetime legitimacy lack the cryptographic memory required to reconstitute trust once their primary registries are forged. Faced with a leader who had converted glass fiber into an instrument of epistemic capture, the Directorate turned backward in time—activating charters drafted centuries earlier for precisely the contingency of catastrophic forgetting.'
    ],
    pullQuote: {
      text: 'Empires rarely fall when their walls break; they fall the morning a citizen cannot prove that yesterday’s decree was written before today’s signature.',
      attribution: 'Prof. Eleanor M. Vance, Stanford Seminar Notes on Epistemic Sovereignty, Vol. IV'
    },
    footnotes: [
      {
        id: 'fn-1-1',
        marker: 1,
        discipline: 'Geopolitical History',
        citation: 'Vance, E. M. (2025). "Submarine Choke Points and Civic Time." Journal of Institutional Resilience, 18(2), 41–78.',
        note: 'Demonstrates that eleven coastal cable landing corridors carried 83% of notarized civil timestamp traffic immediately preceding the Solstice Fracture.'
      },
      {
        id: 'fn-1-2',
        marker: 2,
        discipline: 'Distributed Systems',
        citation: 'Lamport, L., Shostak, R., & Pease, M. (1982). "The Byzantine Generals Problem." ACM TOPLAS, 4(3), 382–401.',
        note: 'Applied here metaphorically and formally: when an adversary controls both message ordering and equivocation detection, honest nodes appear mutually incoherent.'
      },
      {
        id: 'fn-1-3',
        marker: 3,
        discipline: 'Comparative Literature',
        citation: 'Ricoeur, P. (1984). Time and Narrative, Vol. 1. University of Chicago Press.',
        note: 'Ricoeur’s distinction between chronicle and emplotment illuminates how Betterment of Humanity transforms raw hash proofs into intelligible civic memory.'
      }
    ],
    crossRef: {
      systemsPrinciple: 'Split-Horizon Trust & Equivocation Defense',
      systemsAnalysis:
        'The Adversary achieves global capture by presenting mutually incompatible states to different jurisdictions simultaneously (classic split-view attack). Betterment of Humanity counters with content-addressed Merkle trees gossiped peer-to-peer so any divergence triggers an immediate mathematical contradiction.',
      mythicMotif: 'The Silver-Tongued Usurper & The Humble Artificer',
      mythicAnalysis:
        'Classical epics juxtapose monumental palace magic against a solitary craftsperson working with honest iron. Kaelen’s Lisbon workshop deliberately recasts Prometheus not as a thief of fire, but as a publisher of reproducible source code.',
      historicalAnalogue: '14th-Century Venetian Notary Guilds & Early Double-Entry Verification'
    },
    scenes: [
      {
        id: 'sc-1-1',
        sceneNumber: '01',
        act: 1,
        chapterId: 'chapter-1',
        slugline: 'INT. ZURICH GLOBAL CLEARING ATRIUM - PRE-DAWN',
        setting: 'INT',
        timeOfDay: 'PRE-DAWN',
        location: 'Zurich Clearing Exchange',
        factions: ['The Adversary'],
        runtimeMin: 4,
        beatSummary: 'The Adversary seamlessly rewrites maritime routing manifests in front of silent regulators, framing centralization as mercy.',
        cameraAndSound: 'Static architectural wide shot; only the dry click of mechanical departure slats falling out of sync across a glass hall.',
        elements: [
          { type: 'action', text: 'Pale winter light spills across travertine stairs. Above a hundred darkened trading desks, a wall of brass-rimmed departure boards flips three maritime ports from OPEN to RE-KEYED.' },
          { type: 'character', name: 'THE ADVERSARY', parenthetical: 'over warm atrium speakers, unhurried' },
          { type: 'dialogue', text: 'Do not mistake revision for violence, gentlemen. Yesterday your ships burned half a season waiting on seven committees to agree on the hour of high tide. I simply removed the hesitation.' },
          { type: 'action', text: 'A senior regulator reaches for an encrypted desk phone. The handset chimes twice—returning his own recorded voice from three hours prior.' },
          { type: 'transition', text: 'HARD CUT TO:' }
        ]
      },
      {
        id: 'sc-1-2',
        sceneNumber: '02',
        act: 1,
        chapterId: 'chapter-1',
        slugline: 'INT. LISBON ROOFTOP GARRET - NIGHT',
        setting: 'INT',
        timeOfDay: 'NIGHT',
        location: 'Lisbon Estuary',
        factions: ['Betterment of Humanity'],
        runtimeMin: 5,
        beatSummary: 'Mara Kaelen signs the genesis commit of Betterment of Humanity as harbor beacon frequencies begin drifting across the Tagus.',
        cameraAndSound: 'Handheld 35mm macro on pencil graphite over paper state diagrams; distant foghorn harmonic blending with cooling fan hum.',
        elements: [
          { type: 'action', text: 'Rain needles tall shuttered windows. MARA KAELEN (34), eyes inked with exhaustion, compares two printed municipal charters side by side under a brass task lamp. One paragraph has vanished without a revision stamp.' },
          { type: 'character', name: 'MARA' },
          { type: 'dialogue', text: 'They didn’t burn the archive. They just made every copy forget what the previous edition cost.' },
          { type: 'action', text: 'She strikes a single wooden key on a worn mechanical terminal. Across the harbor, two ferry transponders answer her tiny rooftop dipole with a pale amber parity pulse.' },
          { type: 'note', text: 'ON SCREEN: REPOSITORY INITIALIZED — "betterment-of-humanity / genesis.merkle"' }
        ]
      },
      {
        id: 'sc-1-3',
        sceneNumber: '03',
        act: 1,
        chapterId: 'chapter-1',
        slugline: 'INT. HIGH DIRECTORATE CHAMBER, VIENNA - DAWN',
        setting: 'INT',
        timeOfDay: 'DAWN',
        location: 'Vienna',
        factions: ['The High Directorate'],
        runtimeMin: 4,
        beatSummary: 'Realizing its modern network credentials are compromised, the High Directorate unseals three dormant parchment charters.',
        cameraAndSound: 'Slow push-in across an oval walnut table; heavy wax crack amplified cleanly in dead silence.',
        elements: [
          { type: 'action', text: 'Five elderly councillors sit in wool overcoats—the radiators disabled to keep thermal imaging blind. At the center rests a slate box engraved with a compass rose.' },
          { type: 'character', name: 'CHANCELLOR SATO' },
          { type: 'dialogue', text: 'Our treaties are intact, yet no server on earth will swear they remain unedited. Call the Iron Quill. Unseal the Citadel. Tell the Guild the modern era has lost its memory.' }
        ]
      }
    ]
  },
  {
    id: 'chapter-2',
    roman: 'II',
    number: 2,
    act: 1,
    actTitle: 'The Fracture of the Ledger',
    title: 'Awakening the Iron Quill',
    subtitle: 'Archival Vanguards, Tungsten Palimpsests, and the Poetics of Provenance',
    accession: 'OA-MS-01.02',
    readingMinutes: 10,
    location: 'Subterranean Vaults, Geneva & Alexandria',
    epoch: 'Year 0 · Month 2',
    factions: ['Order of the Iron Quill', 'The High Directorate', 'Betterment of Humanity'],
    plateId: 'quill',
    abstract:
      'When volatile magnetic storage becomes politically malleable, the High Directorate summons the Order of the Iron Quill—keepers of physically etched primary statutes who reconcile classical philology with cryptographic hashing.',
    paragraphs: [
      'Among the institutional bodies catalogued in this study, none provokes sharper skepticism from contemporary engineers than the Order of the Iron Quill. Popular histories dismiss them as monastic antiquarians, yet field transcripts recovered from their Geneva and Alexandria galleries reveal a remarkably rigorous synthesis of paleography and fault-tolerant storage engineering. Founded after the Great Archive Fire of the nineteenth-century maritime treaties, the Order operated under a single austere axiom: no fact entrusted solely to volatile electrons can survive an empire determined to revise its own autobiography.[1]',
      'Beneath vaults lined with acid-free linen folios and laser-etched tungsten-carbide plates, custodians perform a ritual that literary scholars immediately recognize as textual criticism transposed into information security. Rather than trusting a centralized database index, every statute, land deed, vaccine batch registry, and maritime boundary chart is stored alongside its philological lineage—witness signatures, margin erasures, ink oxidation records, and SHA-3 digest carvings struck directly into dark alloy strips. What Mara Kaelen’s software accomplished through gossip protocols, the Iron Quill achieved through geological durability.[2]',
      'The dramatic pivot of Chapter II occurs when Archivist-Major Tomas Lindholm receives a low-bandwidth packet forwarded through a shortwave amateur band from Lisbon: Kaelen’s genesis specification for Betterment of Humanity. Initially wary of another digital savior promising frictionless unity, Lindholm inspects the code’s refusal to grant administrative overwrite privileges even to its own author. By embedding immutable physical plate hashes from the Iron Quill’s tungsten catalog directly into Kaelen’s public anchor set, the ancient vanguard effectively furnishes an open-source application with three centuries of tamper-evident gravity.[3]',
      'In mythopoeic terms, this alliance resolves one of modern science fiction’s most persistent anxieties: the false binary between ancestral memory and open-source innovation. Kaelen does not discard the archive as obsolete ballast, nor does the Iron Quill hoard provenance behind ecclesiastical Latin. Together, they establish a shared civic grammar in which the past acts as a cryptographic witness against present-tense fabrication.'
    ],
    pullQuote: {
      text: 'A library that cannot outlive the ruler who dislikes its footnotes is merely a waiting room for propaganda.',
      attribution: 'Tomas Lindholm, First Letter to the Lisbon Maintainer (Archive Folio II-B)'
    },
    footnotes: [
      {
        id: 'fn-2-1',
        marker: 1,
        discipline: 'Geopolitical History',
        citation: 'Innis, H. A. (1951). The Bias of Communication. University of Toronto Press.',
        note: 'Harold Innis’s classic contrast between time-binding media (stone, parchment, etched alloy) and space-binding media (fiber optics, broadcast radio) underpins the entire Quill doctrine.'
      },
      {
        id: 'fn-2-2',
        marker: 2,
        discipline: 'Distributed Systems',
        citation: 'Haber, S., & Stornetta, W. S. (1991). "How to Time-Stamp a Digital Document." Journal of Cryptology, 3(2), 99–111.',
        note: 'The Order’s etched tungsten strips instantiate an offline predecessor of linked cryptographic timestamping anchored in physical witness media.'
      },
      {
        id: 'fn-2-3',
        marker: 3,
        discipline: 'Comparative Literature',
        citation: 'Benjamin, W. (1968). "The Work of Art in the Age of Mechanical Reproduction." Illuminations.',
        note: 'The narrative deliberately reclaims "aura" as verifiable provenance—not an exclusionary relic, but a communal defense against deep-historical forgery.'
      }
    ],
    crossRef: {
      systemsPrinciple: 'Immutable Genesis Anchoring & Cold Storage Roots',
      systemsAnalysis:
        'Long-lived cryptographic networks require out-of-band root anchors immune to online key rotation hijacks. The Iron Quill’s etched plates function as air-gapped trust roots that bootstrap newly deployed mesh clients.',
      mythicMotif: 'The Blind Chronicler & The Stolen Scroll',
      mythicAnalysis:
        'From Tiresias to Alexandria’s scribal halls, custodians who withdraw from court politics preserve the inconvenient truth that restores rightful order in Act III.',
      historicalAnalogue: 'Monastic Scriptoria & The Domesday Book Preservation Protocols'
    },
    scenes: [
      {
        id: 'sc-2-1',
        sceneNumber: '04',
        act: 1,
        chapterId: 'chapter-2',
        slugline: 'INT. GENEVA PALIMPSEST VAULT - DAY',
        setting: 'INT',
        timeOfDay: 'DAY',
        location: 'Geneva Vault IV',
        factions: ['Order of the Iron Quill'],
        runtimeMin: 5,
        beatSummary: 'Archivist-Major Lindholm rejects a digital sync order signed with a forged Directorate key, exposing the erasure in real time.',
        cameraAndSound: 'Shallow focus gliding over rows of etched dark alloy plates; brass dividers tapping softly against vellum.',
        elements: [
          { type: 'action', text: 'Shafts of dust-threaded light fall onto a monolithic limestone desk. A courier places a sleek tablet beside an iron-bound ledger. LINDHOLM (68) inspects neither the screen nor the courier’s badge—he inspects the wax stamp.' },
          { type: 'character', name: 'COURIER' },
          { type: 'dialogue', text: 'The Zurich exchange updated the coastal sovereignty table overnight. They need Geneva to sign the mirror.' },
          { type: 'character', name: 'LINDHOLM' },
          { type: 'dialogue', text: 'Your font is modern. Your seal is crisp. And your revision omits the signature of four dead men who spent eleven winters drafting the original harbor accord. Take your mirror back to the glass tower.' }
        ]
      },
      {
        id: 'sc-2-2',
        sceneNumber: '05',
        act: 1,
        chapterId: 'chapter-2',
        slugline: 'INT. ALEXANDRIA READING GALLERY - NIGHT',
        setting: 'INT',
        timeOfDay: 'NIGHT',
        location: 'Alexandria Sub-Vault',
        factions: ['Order of the Iron Quill', 'Betterment of Humanity'],
        runtimeMin: 5,
        beatSummary: 'Scribes manually transcribe Mara’s Genesis hash onto fresh alloy plates and broadcast the Quill root signature over high-frequency radio.',
        cameraAndSound: 'Rhythmic scrape of diamond stylus on tungsten steel paired with rising shortwave static harmonics.',
        elements: [
          { type: 'action', text: 'Young archivists sit shoulder to shoulder beneath amber pendant bulbs, cross-checking sixty-four hexadecimal characters aloud in three languages—Arabic, French, and English—so no single ear can misread a digit.' },
          { type: 'character', name: 'LINDHOLM', parenthetical: 'leaning over the drafting table' },
          { type: 'dialogue', text: 'Who is this Mara Kaelen? She writes specifications like a monk and patches protocols like a smuggler.' },
          { type: 'character', name: 'JUNIOR ARCHIVIST NADIA' },
          { type: 'dialogue', text: 'She isn’t asking us to obey her code, sir. She gave us the right to fork it the instant she lies.' }
        ]
      }
    ]
  },
  {
    id: 'chapter-3',
    roman: 'III',
    number: 3,
    act: 1,
    actTitle: 'The Fracture of the Ledger',
    title: 'The Sovereign Enclave',
    subtitle: 'Air-Gapped Defense, Partition Tolerance, and the Citadel Watch',
    accession: 'OA-MS-01.03',
    readingMinutes: 12,
    location: 'Bergen Sea Cliffs & Valparaíso Relay',
    epoch: 'Year 0 · Month 4',
    factions: ['Citadel Watch', 'The Adversary', 'Order of the Iron Quill'],
    plateId: 'citadel',
    abstract:
      'As The Adversary floods commercial fiber corridors with synthetic emergency alerts to induce panic, the Citadel Watch activates its basalt coastal observatories, intentionally severing external uplinks to maintain a clean room for civic verification.',
    paragraphs: [
      'If the Order of the Iron Quill governs vertical continuity across time, the Citadel Watch governs lateral defense across hostile space. Constructed in brutalist limestone and dark bronze along volcanic shelves in Bergen, Valparaíso, and Hokkaido, its coastal bastions appear in satellite surveys as retired hydrographic weather stations. In reality, they constitute a sovereign security enclave trained for one unglamorous maneuver: deliberate disconnection. Where corporate cloud doctrines equate uptime with virtue, the Watch holds that during an epistemic flood, remaining connected to a poisoned upstream pipe is indistinguishable from surrender.[1]',
      'In the third month of the crisis, The Adversary unleashes Operation Quiet Tide—a synchronized wave of fabricated banking halts, forged municipal evacuation orders, and cloned voice memos targeting regional water directors. Conventional fact-checking institutions collapse under the asymmetric cost of refutation. It is at this inflection point that Commander Ingrid Halvorsen seals the heavy bronze air-gap shutters of the Bergen observatory, shifting the enclave to optical line-of-sight laser links and shielded satellite pass windows calibrated against the Iron Quill’s anchor digests.[2]',
      'Literary scholars observing this sequence note its structural kinship with siege literature—from the walls of Ilium to the winter redoubts of early-modern chronicle drama. Yet the screenplay deliberately subverts martial heroism. There is no cavalry charge across the headland. Instead, defense takes the form of sober triage: verifying a single uncorrupted shipment of pediatric insulin, quarantining spoofed routing tables, and patiently refusing to retransmit unverified rumors even when silence feels politically intolerable.[3]',
      'By the close of Act I, the three initial threads of The Obsidian Archive lock into place. Mara Kaelen has forged the open verification language of Betterment of Humanity; the Iron Quill has furnished unyielding historical roots; and the Citadel Watch has carved out physical sanctuaries where truth can breathe without being drowned in synthetic volume. What remains missing is reach—the human hands required to carry the network inland across every continent.'
    ],
    pullQuote: {
      text: 'The hardest command in any crisis is not to strike back, but to pull the cable from the wall until the echo dies.',
      attribution: 'Commander Ingrid Halvorsen, Bergen Enclave Standing Orders, Art. VII'
    },
    footnotes: [
      {
        id: 'fn-3-1',
        marker: 1,
        discipline: 'Distributed Systems',
        citation: 'Brewer, E. (2012). "CAP Twelve Years Later: How the Rules Have Changed." IEEE Computer, 45(2), 23–29.',
        note: 'Citadel Watch explicitly chooses consistency (CP) over immediate global availability during active Byzantine flooding, preventing poisoned state propagation.'
      },
      {
        id: 'fn-3-2',
        marker: 2,
        discipline: 'Geopolitical History',
        citation: 'Braudel, F. (1972). The Mediterranean and the Mediterranean World. Harper & Row.',
        note: 'Coastal relay networks mirror Braudel’s observation that enduring defensive trade networks relied on rocky headlands with defensible sightlines.'
      },
      {
        id: 'fn-3-3',
        marker: 3,
        discipline: 'Comparative Literature',
        citation: 'Frye, N. (1957). Anatomy of Criticism. Princeton University Press.',
        note: 'The "winter enclave" functions as an inverted green world—a stark sanctuary where distorted civic symbols are stripped down before comedic or epic renewal.'
      }
    ],
    crossRef: {
      systemsPrinciple: 'Intentional Partitioning & Rate-Limited Quarantine',
      systemsAnalysis:
        'When adversarial noise saturates bandwidth, indiscriminate mesh forwarding amplifies collapse. Citadel Watch enforces strict cryptographic proof-of-provenance quotas before any external packet enters domestic clearing rings.',
      mythicMotif: 'The Watchtower on the Sea Cliff',
      mythicAnalysis:
        'Echoing lighthouse mythology across Nordic and Mediterranean traditions, the enclave survives through ascetic vigilance—trading comfort for uncorrupted sight.',
      historicalAnalogue: 'Hanseatic Coastal Kontors & Neutral Quarantine Islands (Lazarettos)'
    },
    scenes: [
      {
        id: 'sc-3-1',
        sceneNumber: '06',
        act: 1,
        chapterId: 'chapter-3',
        slugline: 'EXT. BERGEN BASALT OBSERVATORY - DAWN',
        setting: 'EXT',
        timeOfDay: 'DAWN',
        location: 'Bergen Sea Cliffs',
        factions: ['Citadel Watch'],
        runtimeMin: 4,
        beatSummary: 'Steel storm doors lock across the sea cliff bastion as North Atlantic swells crash beneath the dark bronze parabolic dome.',
        cameraAndSound: 'High aerial pull-back through sea mist; wind shearing across concrete planes, punctuated by one deep hydraulic latch.',
        elements: [
          { type: 'action', text: 'A narrow concrete ramp connects the cliff observatory to the mainland. Two technicians wheel a steel trunk stamped with the compass mark of the Iron Quill inside before the blast shutter rolls shut.' },
          { type: 'character', name: 'HALVORSEN', parenthetical: 'radioing mainland port' },
          { type: 'dialogue', text: 'Sever uplink four through nine. If a voice arrives sounding like mine with an emergency withdrawal order, burn the transcript.' }
        ]
      },
      {
        id: 'sc-3-2',
        sceneNumber: '07',
        act: 1,
        chapterId: 'chapter-3',
        slugline: 'INT. CITADEL SIGNAL GALLERY - NIGHT',
        setting: 'INT',
        timeOfDay: 'NIGHT',
        location: 'Bergen Enclave',
        factions: ['Citadel Watch', 'The Adversary'],
        runtimeMin: 6,
        beatSummary: 'Watch analysts isolate a forged medical diversion alert using Mara’s deterministic diff tool while The Adversary attempts a psychological breach.',
        cameraAndSound: 'Warm slate glass lit only by monochrome paper-printout terminals; sharp metronomic tick of manual verification stamps.',
        elements: [
          { type: 'action', text: 'An urgent audio message plays through a tinny brass speaker—flawlessly mimicking a regional health minister ordering three tankers dumped offshore. Half the room tenses.' },
          { type: 'character', name: 'ANALYST KOWALSKI' },
          { type: 'dialogue', text: 'Voice cadence matches ninety-nine percent. But check the Betterment diff—the pharmacy serial block wasn’t signed by the port authority. It predates the ship’s manifest by eleven minutes.' },
          { type: 'character', name: 'HALVORSEN' },
          { type: 'dialogue', text: 'Good. Send the signed denial to the Builders’ Guild. Let the people who actually lay the cable tell the port what is real.' },
          { type: 'transition', text: 'FADE TO BLACK — END OF ACT I.' }
        ]
      }
    ]
  }
];
