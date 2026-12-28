import type { Chapter } from '../types';

export const CHAPTERS_ACT_3: Chapter[] = [
  {
    id: 'chapter-7',
    roman: 'VII',
    number: 7,
    act: 3,
    actTitle: 'Reconstruction of the Spire',
    title: 'Return of The Sovereign',
    subtitle: 'Constitutional Mythopoesis and the Refusal of the One-Man Crown',
    accession: 'OA-MS-03.01',
    readingMinutes: 11,
    location: 'Assembly Hall of the High Directorate',
    epoch: 'Year 2 · Month 1',
    factions: ['The Sovereign', 'The High Directorate', 'Order of the Iron Quill', 'Citadel Watch', 'The Builders’ Guild', 'Wardens of the Brass Meridian'],
    plateId: 'quill',
    abstract:
      'As the Adversary’s regime fractures under collective refusal, factions debate the ancient prophecy foretelling the return of The Sovereign. Prof. Vance reveals the narrative’s crowning structural twist: The Sovereign is never a returning monarch, but a ratified civic covenant.',
    paragraphs: [
      'Throughout the preceding six chapters, every dormant order invokes the impending return of The Sovereign with hushed reverence. First-time readers—and indeed, many characters inside the screenplay—anticipate the emergence of a hidden heir, a deposed chancellor, or a benevolent artificial intelligence descending to reclaim the mantle of planetary order. Chapter VII executes what comparative literature scholars recognize as the supreme anti-monarchical subversion: when the High Directorate opens the sealed bronze reliquary of the Sovereign Charter, there is no crown inside, no bloodline, and no executive override password.[1]',
      'Instead, the velvet tray holds four interlocking brass key-halves—each useless without the others—surrounding a single mirror of polished obsidian. Inscribed along the bevel is the constitutional definition drafting the entire Obsidian Archive: The Sovereign is not a person waiting to be rescued, nor an office capable of being seized, but the lawful, verifiable equilibrium produced when citizens, archivists, guardians, builders, and timekeepers refuse to surrender accountability to a single chair.[2]',
      'From a distributed systems standpoint, this resolution closes the architectural loop opened in Lisbon. Any architecture claiming to save humanity by installing a smarter, kinder autocrat merely resets the clock toward the next Adversary. By turning The Sovereign into a distributed multi-signature covenant—threshold-ratified across the Order of the Iron Quill, the Citadel Watch, the Builders’ Guild, the Wardens of the Brass Meridian, and public nodes running Betterment of Humanity—the Directorate guarantees that sovereignty exists strictly as an active civic verb, never as an inheritable noun.[3]',
      'The emotional crescendo belongs to Mara Kaelen. Invited by the High Directorate to accept lifetime stewardship over the unified ledger, she looks down into the obsidian mirror and publicly destroys her original maintainer signing key—placing the project permanently under open polycentric governance.'
    ],
    pullQuote: {
      text: 'The trap of every savior myth is expecting a better king to cure the geometry of the throne.',
      attribution: 'Prof. Eleanor M. Vance, Chapter VII Analytical Commentary'
    },
    footnotes: [
      {
        id: 'fn-7-1',
        marker: 1,
        discipline: 'Comparative Literature',
        citation: 'Campbell, J. (1949). The Hero with a Thousand Faces. Pantheon Books.',
        note: 'Deliberately bends the "return of the king" monomyth into a collective civic return—displacing singular destiny with distributed stewardship.'
      },
      {
        id: 'fn-7-2',
        marker: 2,
        discipline: 'Geopolitical History',
        citation: 'Hobbes, T. (1651). Leviathan; contrasted with Spinoza, B. (1670). Tractatus Theologico-Politicus.',
        note: 'Replaces Hobbes’s undivided mortal god with Spinoza’s democratic equilibrium of counter-balancing civil faculties.'
      },
      {
        id: 'fn-7-3',
        marker: 3,
        discipline: 'Distributed Systems',
        citation: 'Shamir, A. (1979). "How to Share a Secret." Communications of the ACM, 22(11), 612–613.',
        note: 'Threshold cryptography ensures no single order—not even the High Directorate alone—can unilaterally rewrite root constitutional covenants.'
      }
    ],
    crossRef: {
      systemsPrinciple: 'Threshold Governance & Key-Ceremony Abdication',
      systemsAnalysis:
        'Removing founder privileges eliminates the last single point of failure. Multi-party threshold signatures enforce constitutional separation of powers mathematically across distinct institutional threat models.',
      mythicMotif: 'The Empty Throne & The Mirror of the Republic',
      mythicAnalysis:
        'Echoing Arthurian reliquaries inverted into republican ritual, the relic revealed at the climax reflects the assembly back to itself—naming mutual responsibility as the true crown.',
      historicalAnalogue: 'The Cincinnatus Precedent & Open-Source Foundation Transfers'
    },
    scenes: [
      {
        id: 'sc-7-1',
        sceneNumber: '14',
        act: 3,
        chapterId: 'chapter-7',
        slugline: 'INT. GREAT ROTUNDA OF THE HIGH DIRECTORATE - DAY',
        setting: 'INT',
        timeOfDay: 'DAY',
        location: 'Vienna Rotunda',
        factions: ['The High Directorate', 'The Sovereign', 'Order of the Iron Quill', 'Citadel Watch', 'The Builders’ Guild', 'Wardens of the Brass Meridian'],
        runtimeMin: 7,
        beatSummary: 'Representatives from all four awakened orders unseal the Sovereign reliquary and discover not a ruler’s seal, but a polished obsidian mirror and four brass key-halves.',
        cameraAndSound: 'High overhead crane slowly descending toward a sunlit marble floor; quiet hush of forty delegates holding their breath.',
        elements: [
          { type: 'action', text: 'Chancellor Sato lifts the bronze lid. No scroll of succession. No gilded crown. Only a matte disk of volcanic glass ringed with four empty brass sockets.' },
          { type: 'character', name: 'LINDHOLM' },
          { type: 'dialogue', text: 'There is no returning monarch.' },
          { type: 'character', name: 'HALVORSEN', parenthetical: 'looking down at her reflection in the stone' },
          { type: 'dialogue', text: 'No. There is only what happens when none of us blinks first.' }
        ]
      },
      {
        id: 'sc-7-2',
        sceneNumber: '15',
        act: 3,
        chapterId: 'chapter-7',
        slugline: 'INT. SAME - CONTINUOUS',
        setting: 'INT',
        timeOfDay: 'DAY',
        location: 'Vienna Rotunda',
        factions: ['Betterment of Humanity', 'The High Directorate'],
        runtimeMin: 4,
        beatSummary: 'Mara declines lifetime root stewardship and snaps her personal hardware maintainer token in half on the marble ledge.',
        cameraAndSound: 'Extreme close-up on two dull halves of brushed steel resting beside warm limestone dust; soft sharp snap echoing across the rotunda.',
        elements: [
          { type: 'character', name: 'MARA' },
          { type: 'dialogue', text: 'If humanity ever needs me alive to keep its ledger honest, I failed the first line of code.' },
          { type: 'action', text: 'She snaps the hardware key cleanly in two and walks calmly backward into the crowd of Guild engineers.' }
        ]
      }
    ]
  },
  {
    id: 'chapter-8',
    roman: 'VIII',
    number: 8,
    act: 3,
    actTitle: 'Reconstruction of the Spire',
    title: 'Raising the Spire of Tyre',
    subtitle: 'Monumental Architecture as Public Root-of-Trust',
    accession: 'OA-MS-03.02',
    readingMinutes: 12,
    location: 'Terraced Headland of Ancient Tyre',
    epoch: 'Year 3 · Solstice Equinox',
    factions: ['The Builders’ Guild', 'Wardens of the Brass Meridian', 'Order of the Iron Quill', 'Citadel Watch', 'The Sovereign'],
    plateId: 'spire',
    abstract:
      'On the sunlit limestone headland of the legendary Mediterranean port, all four orders raise the reconstructed Spire of Tyre—neither a weapon nor a corporate headquarters, but a civic observatory, public archive, and open optical meridian beacon.',
    paragraphs: [
      'Why does a global systems thriller conclude by building stone? This question anchors Prof. Vance’s penultimate analytical essay. After three years of covert optical splices, air-gapped coastal enclaves, and anonymous cryptographic proofs, the reunited High Directorate authorizes the reconstruction of the lost Spire of Tyre upon terraced cliffs overlooking the eastern Mediterranean. In historical memory, ancient Tyre stood as a crossroads of maritime craft, purple dye guilds, and fearless navigation—a city whose wealth flowed through exchange rather than continental conquest.[1]',
      'Architecturally, the new Spire refuses every visual cliché of authoritarian brutalism or corporate glass. Its dark fluted obsidian core encloses the Order of the Iron Quill’s deepest archival gallery of etched global statutes; spiral bands of brushed bronze house the Wardens’ calibrated meridian verniers catching dusk sunlight across the bay; subterranean basalt vaults serve as a publicly audited cold-start node tended jointly by the Citadel Watch and twelve rotating Guild chapters; and the terraced stone plazas below remain permanently open to students, fishers, engineers, and skeptics without security turnstiles.[2]',
      'In the screenplay’s culminating sequence, the final bronze meridian ring locks into position just as twilight cools the Mediterranean horizon. There is no triumphalist fireworks display and no speech declaring victory over human fallibility. Instead, municipal bells and optical lighthouses echo sequentially from Lisbon to Bergen, Alexandria, Kyoto, Nairobi, and Valparaíso—each checking the exact same equinox signature emitted from the Spire’s crown against its own local copy of Betterment of Humanity.[3]',
      'The myth has become walkable infrastructure. Future generations will climb those warm limestone steps not to venerate a savior, but to verify with their own eyes how ordinary tradespeople, archivists, and programmers rebuilt trust out of ash and geometry.'
    ],
    pullQuote: {
      text: 'Transparency requires a room with unlocked doors, a roof that outlasts its builders, and stairs wide enough for critics to climb together.',
      attribution: 'Dedication Plaque, South Colonnade of the Spire of Tyre'
    },
    footnotes: [
      {
        id: 'fn-8-1',
        marker: 1,
        discipline: 'Geopolitical History',
        citation: 'Aubet, M. E. (2001). The Phoenicians and the West. Cambridge University Press.',
        note: 'Ancient Tyre pioneered maritime trade reciprocity across heterogeneous coastal polities without enforcing unitary imperial culture.'
      },
      {
        id: 'fn-8-2',
        marker: 2,
        discipline: 'Comparative Literature',
        citation: 'Mumford, L. (1961). The City in History. Harcourt, Brace & World.',
        note: 'Mumford frames civic architecture as "a theater of social action"—the Spire literally externalizes institutional checks and balances into stone and brass.'
      },
      {
        id: 'fn-8-3',
        marker: 3,
        discipline: 'Distributed Systems',
        citation: 'Nakamoto / Open-Verification Lineage Synthesis (Vance Working Paper #14).',
        note: 'Publicly auditable monuments solve the "first-contact bootstrap problem" for newcomers joining a long-running global consensus network.'
      }
    ],
    crossRef: {
      systemsPrinciple: 'Public Auditability & Physical Trust Commons',
      systemsAnalysis:
        'A root-of-trust hidden in private bunkers invites paranoia. Placing the genesis observatory inside an accessible civic landmark invites continuous, peaceful public inspection.',
      mythicMotif: 'The Rebuilt Tower Without Hubris (Anti-Babel)',
      mythicAnalysis:
        'Where the Babel myth warns against towers built to impose a single coerced tongue, the Spire of Tyre celebrates a common verification language that keeps every regional voice intact.',
      historicalAnalogue: 'The Library of Alexandria, Greenwich Royal Observatory & Open Public Parks'
    },
    scenes: [
      {
        id: 'sc-8-1',
        sceneNumber: '16',
        act: 3,
        chapterId: 'chapter-8',
        slugline: 'EXT. TERRACED HEADLAND OF TYRE - TWILIGHT',
        setting: 'EXT',
        timeOfDay: 'TWILIGHT',
        location: 'Spire of Tyre',
        factions: ['The Builders’ Guild', 'Wardens of the Brass Meridian', 'Order of the Iron Quill', 'Citadel Watch', 'The Sovereign'],
        runtimeMin: 7,
        beatSummary: 'The final brushed-brass meridian ring settles smoothly around the obsidian and limestone spire as hundreds of regional artisans watch in hushed awe.',
        cameraAndSound: 'Sweeping wide vista mirroring Plate I; sea surf far below, fading into a single resonant bronze chime.',
        elements: [
          { type: 'action', text: 'Warm amber dusk washes over Mediterranean olive terraces and colonnaded stone stairs. Guild riggers unhook guide cables from the uppermost bronze spiral band wrapping the towering spire.' },
          { type: 'character', name: 'AL-MANSOOR' },
          { type: 'dialogue', text: 'Three seconds to equinox alignment.' },
          { type: 'action', text: 'A beam of reflected sunset slides precisely down the central meridian groove, lighting the open arched threshold at the plaza base.' },
          { type: 'character', name: 'MATEUS', parenthetical: 'wiping limestone dust from his forehead' },
          { type: 'dialogue', text: 'It’s straight.' }
        ]
      },
      {
        id: 'sc-8-2',
        sceneNumber: '17',
        act: 3,
        chapterId: 'chapter-8',
        slugline: 'EXT. HARBOR PROMENADE (GLOBAL MONTAGE) - DUSK',
        setting: 'EXT',
        timeOfDay: 'DUSK',
        location: 'Lisbon · Bergen · Kyoto · Nairobi',
        factions: ['Betterment of Humanity', 'The Builders’ Guild'],
        runtimeMin: 4,
        beatSummary: 'Across every continent, ordinary citizens check their phones and e-ink public boards—quietly resuming daily life on verified, uncaptured ground.',
        cameraAndSound: 'Gentle sequence of natural ambient portraits: harbor ferries departing, hospital signage steady, library lamps glowing warm.',
        elements: [
          { type: 'action', text: 'In Lisbon, a baker lifts fresh loaves beside a small brass transit plaque showing the exact meridian minute. In Kyoto, commuters glance up at a wooden notice board matching Rotterdam’s cargo manifest. Nobody cheers—they simply trust the hour again.' }
        ]
      }
    ]
  },
  {
    id: 'chapter-9',
    roman: 'IX',
    number: 9,
    act: 3,
    actTitle: 'Reconstruction of the Spire',
    title: 'Coda: Resilience as Living Myth',
    subtitle: 'Concluding Dissertation Synthesis — On Stories That Keep Protocols Honest',
    accession: 'OA-MS-03.03',
    readingMinutes: 9,
    location: 'Stanford Green Library Reading Room',
    epoch: 'Epilogue · Present Retrospective',
    factions: ['Betterment of Humanity', 'The Sovereign', 'The High Directorate'],
    plateId: 'meridian',
    abstract:
      'Returning to the academic framing voice, Prof. Eleanor M. Vance closes the monograph by evaluating what remains after the crisis cools: why mathematical perfection cannot save a cynical society, and why myth must remain humble enough to be audited.',
    paragraphs: [
      'When doctoral committees examine speculative monographs like The Obsidian Archive, they inevitably pose a sober final question: what endures once the metaphor of the Spire fades back into concrete, and once the poetic titles of Iron Quill and Brass Meridian yield to ordinary civil-service job descriptions? The answer proposed by this dissertation is deceptively plain. No cryptographic primitive—not even the most elegant zero-knowledge construction imagined in Lisbon—can defend a civilization that has ceased to care whether a document is genuine.[1]',
      'Conversely, no grand foundational myth survives long once insulated from audit. History overflows with noble stories turned hollow because priests, financiers, or technologists prohibited outsiders from inspecting the clockwork behind the curtain. The enduring achievement of Betterment of Humanity lies in refusing that separation. Its protocol supplies the grammar of verification; the four awakened orders supply the institutional memory, physical craft, defensive discipline, and cosmic humility required to keep that grammar legible across generations.[2]',
      'In the final silent frame of the screenplay, years after the reconstruction of Tyre, a young graduate student climbs the limestone headland carrying a battered brass caliper and an open-source tablet. She pauses beside the south colonnade, notices a microscopic discrepancy between two historical annotations etched along a bronze ring, and pulls out a stylus to open a public issue ticket. The system is not finished. It was never meant to be finished. Resilience, understood both as distributed-systems theorem and as living epic, begins the moment a stranger discovers she has standing to question the archive—and finds the door unlocked.[3]'
    ],
    pullQuote: {
      text: 'The highest tribute a civilization can pay to truth is not to lock it inside an impenetrable vault, but to teach every newcomer how to check its measurements.',
      attribution: 'Prof. Eleanor M. Vance, Stanford University — Concluding Lecture, Folder: The Obsidian Archive'
    },
    footnotes: [
      {
        id: 'fn-9-1',
        marker: 1,
        discipline: 'Distributed Systems',
        citation: 'Clark, D. D. (1988). "The Design Philosophy of the DARPA Internet Protocols." ACM SIGCOMM.',
        note: 'Reminds engineers that durable networks prioritize survivability and shared accountability over idealized centralized optimization.'
      },
      {
        id: 'fn-9-2',
        marker: 2,
        discipline: 'Comparative Literature',
        citation: 'MacIntyre, A. (1981). After Virtue. University of Notre Dame Press.',
        note: 'Virtue survives through living "practices" sustained by self-correcting communities—precisely the triad of Guild, Archive, and Watch.'
      },
      {
        id: 'fn-9-3',
        marker: 3,
        discipline: 'Geopolitical History',
        citation: 'Scott, J. C. (1998). Seeing Like a State. Yale University Press.',
        note: 'Contrasts brittle authoritarian legibility with adaptive, locally grounded civic knowledge ("metis") symbolized in the open plaza of Tyre.'
      }
    ],
    crossRef: {
      systemsPrinciple: 'Continuous Adversarial Auditability & Graceful Evolution',
      systemsAnalysis:
        'A truly resilient protocol never claims final perfection; it maintains low-friction forkability, clear human-readable proofs, and open issue resolution across generational turnover.',
      mythicMotif: 'The Open Threshold & The Next Scholar',
      mythicAnalysis:
        'Ending on an inquisitive newcomer rather than a statue turns epic closure into an open covenant—handing the brass caliper from the hero to the reader.',
      historicalAnalogue: 'Public Peer Review, Scientific Reproducibility & Constitutional Amendments'
    },
    scenes: [
      {
        id: 'sc-9-1',
        sceneNumber: '18',
        act: 3,
        chapterId: 'chapter-9',
        slugline: 'INT. STANFORD READING ROOM - LATE AFTERNOON',
        setting: 'INT',
        timeOfDay: 'AFTERNOON',
        location: 'Stanford University (Fictional Framing)',
        factions: ['Betterment of Humanity', 'The Sovereign'],
        runtimeMin: 4,
        beatSummary: 'Prof. Vance closes her annotated leather monograph beside a small brass meridian astrolabe on a sunlit oak desk, framing the entire saga as a teaching case.',
        cameraAndSound: 'Static warm golden framing; faint rustle of cotton rag paper turning shut, fading into distant campus bells.',
        elements: [
          { type: 'action', text: 'Sunlight falls obliquely across stacks of printed commit logs, classical folios, and a replica brass astrolabe. PROF. ELEANOR M. VANCE (56) caps her fountain pen beside the final line.' },
          { type: 'character', name: 'PROF. VANCE', parenthetical: 'V.O. over slow dissolve to Tyre headland' },
          { type: 'dialogue', text: 'We wrote this archive so future engineers would remember what their grandparents knew by heart: myths keep people awake long enough to mend the ledger.' }
        ]
      },
      {
        id: 'sc-9-2',
        sceneNumber: '19',
        act: 3,
        chapterId: 'chapter-9',
        slugline: 'EXT. SOUTH COLONNADE, SPIRE OF TYRE - MORNING',
        setting: 'EXT',
        timeOfDay: 'MORNING',
        location: 'Spire of Tyre',
        factions: ['Betterment of Humanity', 'Order of the Iron Quill'],
        runtimeMin: 3,
        beatSummary: 'A young student spots a minor historical transcription drift on an etched plaque and calmly files a public verification patch.',
        cameraAndSound: 'Clean sea breeze, distant gull call, crisp graphite scratch on pocket field notebook.',
        elements: [
          { type: 'action', text: 'A STUDENT (20) kneels beside a sunlit bronze ring, compares a line of etched digits against her open-source reader, smiles faintly, and taps "PROPOSE CORRECTION."' },
          { type: 'action', text: 'The camera drifts upward past limestone terraces toward the calm horizon as morning light sweeps the open arches of the Spire.' },
          { type: 'transition', text: 'FADE OUT. END OF MANUSCRIPT.' }
        ]
      }
    ]
  }
];
