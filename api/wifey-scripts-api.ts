import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { Request, Response } from 'express';
import { pinJsonArtifactToIpfs } from './ipfs-drive-api';

export interface WifeyPageEntry {
  id: string;
  slug: string;
  numberLabel: string;
  orderIndex: number;
  category: 'portrait' | 'movie-character' | 'index';
  name: string;
  subtitle: string;
  title: string;
  greeting: string;
  signOff: string;
  paragraphs: string[];
  excerpt: string;
  rawMarkdown: string;
  wordCount: number;
  relativePath: string;
}

export interface ScriptDialogueLine {
  character: string;
  parenthetical?: string;
  line: string;
}

export interface HollywoodScene {
  id: string;
  sceneNumber: number;
  slugline: string;
  location: string;
  timeOfDay: 'DAY' | 'NIGHT' | 'SUNSET' | 'DAWN' | 'GOLDEN HOUR';
  needleDrop: string;
  action: string;
  dialogue: ScriptDialogueLine[];
  transition: string;
}

export interface HollywoodBacheloretteScript {
  id: string;
  title: string;
  tagline: string;
  logline: string;
  destination: string;
  genreVibe: string;
  chaosTwist: string;
  leadBrideId: string;
  leadBrideName: string;
  castIds: string[];
  castNames: string[];
  runtimePages: number;
  rating: string;
  soundtrack: { cue: string; track: string; mood: string; sceneNumber: number }[];
  scenes: HollywoodScene[];
  ipfsCid?: string;
  createdAt: string;
  updatedAt: string;
}

interface WifeyScriptsState {
  scripts: HollywoodBacheloretteScript[];
  pinnedCids: Record<string, string>;
  updatedAt: string;
}

const STATE_DIR = path.resolve(process.cwd(), '.kronos-state');
const STATE_FILE = path.join(STATE_DIR, 'wifey-hollywood-scripts.json');

function resolveWifeyRoots(): string[] {
  const candidates = [
    path.resolve(process.cwd(), "wife's"),
    path.resolve('/app/applet', "wife's"),
    path.resolve("/wife's"),
  ];
  return candidates.filter((dir) => fs.existsSync(dir));
}

function formatNameFromFilename(filename: string): { numberLabel: string; orderIndex: number; fallbackName: string } {
  const base = filename.replace(/\.md$/i, '');
  const match = base.match(/^(\d+)_(.+)$/);
  if (!match) {
    return { numberLabel: 'IDX', orderIndex: 0, fallbackName: base };
  }
  const orderIndex = Number(match[1]);
  const words = match[2]
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1));
  return {
    numberLabel: match[1].padStart(2, '0'),
    orderIndex,
    fallbackName: words.join(' '),
  };
}

function parseWifeyMarkdownFile(
  filePath: string,
  relativePath: string,
  category: WifeyPageEntry['category']
): WifeyPageEntry {
  const raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw.split(/\r?\n/);
  const filename = path.basename(filePath);
  const { numberLabel, orderIndex, fallbackName } = formatNameFromFilename(filename);

  const headingLine = lines.find((l) => l.trim().startsWith('# ')) || `# ${fallbackName}`;
  const cleanTitle = headingLine.replace(/^#\s+/, '').replace(/\*/g, '').trim();

  let name = fallbackName;
  let subtitle = category === 'movie-character' ? 'Iconic Film Character' : 'Hollywood & Music Muse';

  if (category === 'index') {
    name = relativePath.includes('movie_characters') ? 'Movie Characters Index (20)' : 'Wifey Roster Index (40)';
    subtitle = 'Collection Directory';
  } else {
    const toMatch = cleanTitle.match(/^To\s+(.+?)(?:\s+\((.+)\))?$/i);
    if (toMatch) {
      name = toMatch[1].trim();
      if (toMatch[2]) {
        subtitle = toMatch[2].trim();
      }
    }
  }

  const bodyLines = lines
    .slice(lines.indexOf(headingLine) + 1)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('>') && !l.startsWith('|') && l !== '---');

  let greeting = '';
  let signOff = '';
  const paragraphs: string[] = [];

  if (category !== 'index' && bodyLines.length >= 3) {
    greeting = bodyLines[0];
    const lastTwo = bodyLines.slice(-2);
    if (lastTwo[0].endsWith(',') || lastTwo[0].length < 48) {
      signOff = lastTwo.join(' · ').replace(/  +/g, ' ');
      paragraphs.push(...bodyLines.slice(1, -2));
    } else {
      paragraphs.push(...bodyLines.slice(1));
    }
  } else {
    paragraphs.push(...bodyLines);
  }

  const plainJoined = paragraphs.join(' ').replace(/\s+/g, ' ').trim();
  const excerpt = plainJoined.slice(0, 180) + (plainJoined.length > 180 ? '…' : '');
  const wordCount = raw.split(/\s+/).filter(Boolean).length;

  const prefix = category === 'movie-character' ? 'mc-' : category === 'index' ? 'idx-' : 'p-';
  const slug = filename.replace(/\.md$/i, '');
  const id = `${prefix}${relativePath.includes('movie_characters') && category === 'index' ? 'movie-characters-' : ''}${slug}`;

  return {
    id,
    slug,
    numberLabel: category === 'movie-character' ? `MC-${numberLabel}` : numberLabel,
    orderIndex,
    category,
    name,
    subtitle,
    title: cleanTitle,
    greeting,
    signOff,
    paragraphs: paragraphs.length > 0 ? paragraphs : [raw.trim()],
    excerpt: excerpt || cleanTitle,
    rawMarkdown: raw,
    wordCount,
    relativePath,
  };
}

export function loadAllWifeyPages(): WifeyPageEntry[] {
  const roots = resolveWifeyRoots();
  if (roots.length === 0) return [];
  const root = roots[0];
  const entries: WifeyPageEntry[] = [];

  const rootFiles = fs
    .readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith('.md'))
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const file of rootFiles) {
    const isReadme = file.name.toLowerCase() === 'readme.md';
    entries.push(
      parseWifeyMarkdownFile(
        path.join(root, file.name),
        `wife's/${file.name}`,
        isReadme ? 'index' : 'portrait'
      )
    );
  }

  const mcDir = path.join(root, 'movie_characters');
  if (fs.existsSync(mcDir)) {
    const mcFiles = fs
      .readdirSync(mcDir, { withFileTypes: true })
      .filter((d) => d.isFile() && d.name.endsWith('.md'))
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const file of mcFiles) {
      const isReadme = file.name.toLowerCase() === 'readme.md';
      entries.push(
        parseWifeyMarkdownFile(
          path.join(mcDir, file.name),
          `wife's/movie_characters/${file.name}`,
          isReadme ? 'index' : 'movie-character'
        )
      );
    }
  }

  return entries;
}

function createSeededHollywoodScripts(now: string): HollywoodBacheloretteScript[] {
  return [
    {
      id: 'script-sunset-strip-diamonds',
      title: 'Sunset Strip & Diamonds: The Beverly Hills Bachelorette',
      tagline: 'One missing Cartier heirloom. Five Hollywood icons. Zero chill before the rehearsal dinner.',
      logline:
        'When a chartered flight diverts from Aspen to Van Nuys, Margot Robbie, Zendaya, Sydney Sweeney, Ana de Armas, and Jennifer Lopez hijack a pink Beverly Hills bungalow weekend—turning an innocent champagne brunch into an A-list caper down Rodeo Drive.',
      destination: 'Beverly Hills Hotel & Rodeo Drive',
      genreVibe: '90s/00s Glossy Studio Rom-Com',
      chaosTwist: 'Lost Vintage Cartier Ring & Paparazzi Golf-Cart Chase',
      leadBrideId: 'p-07_margot_robbie',
      leadBrideName: 'Margot Robbie',
      castIds: [
        'p-01_zendaya',
        'p-05_sydney_sweeney',
        'p-06_ana_de_armas',
        'p-09_jennifer_lopez',
        'p-23_sabrina_carpenter',
      ],
      castNames: ['Zendaya', 'Sydney Sweeney', 'Ana de Armas', 'Jennifer Lopez', 'Sabrina Carpenter'],
      runtimePages: 114,
      rating: 'PG-13 / Studio Feature',
      soundtrack: [
        { cue: 'Opening Poolside Arrival', track: 'Golden Hour Drive — Neon Sunset Mix', mood: 'Champagne Glam', sceneNumber: 1 },
        { cue: 'Bungalow 5 Wardrobe Montage', track: 'Espresso & Velvet — Synth Pop Reprise', mood: 'Upbeat Couture', sceneNumber: 2 },
        { cue: 'Rodeo Drive Sprint', track: 'Waiting For Tonight — Hollywood Brass Edit', mood: 'High-Octane Dance', sceneNumber: 3 },
        { cue: 'Griffith Observatory Toast', track: 'City Lights Forever — Acoustic Strings', mood: 'Romantic Finale', sceneNumber: 4 },
      ],
      scenes: [
        {
          id: 'sc-bh-1',
          sceneNumber: 1,
          slugline: 'EXT. BEVERLY HILLS HOTEL BUNGALOWS - GOLDEN HOUR',
          location: 'Bungalow 5 Private Courtyard',
          timeOfDay: 'GOLDEN HOUR',
          needleDrop: '♪ MUSIC CUE: Warm brass horns swell over crashing poolside laughter.',
          action:
            'Palm fronds throw razor-sharp golden stripes across terracotta tile. MARGOT ROBBIE (radiant, oversized vintage sunglasses perched on her nose) steps out onto the terrace holding two crystal coupes while ZENDAYA unboxes a towering vintage Polaroid camera.',
          dialogue: [
            {
              character: 'MARGOT ROBBIE',
              parenthetical: 'raising a coupe toward the sunset',
              line: 'Rule one of this weekend: nobody mentions seating charts, flight delays, or exes named Todd. We are strictly operating on cinematic logic until Monday.',
            },
            {
              character: 'ZENDAYA',
              parenthetical: 'snapping a Polaroid mid-laugh',
              line: 'Relax. Sydney already bribed the concierge with espresso martinis, and J.Lo brought enough fur-trimmed robes to costume a three-film franchise.',
            },
            {
              character: 'SYDNEY SWEENEY',
              parenthetical: 'emerging from the cabana with an open vintage briefcase',
              line: 'Speaking of franchises—has anyone seen the velvet box that was sitting next to the ice bucket five minutes ago?',
            },
          ],
          transition: 'SMASH CUT TO:',
        },
        {
          id: 'sc-bh-2',
          sceneNumber: 2,
          slugline: 'INT. BUNGALOW 5 LIVING ROOM - MOMENTS LATER',
          location: 'Beverly Hills Suite',
          timeOfDay: 'NIGHT',
          needleDrop: '♪ MUSIC CUE: Crisp disco bassline kicks in as silk garment bags unzip.',
          action:
            'ANA DE ARMAS inspects the velvet cushion like a veteran detective under a crystal chandelier while JENNIFER LOPEZ calmly slips into sequined heels without breaking stride.',
          dialogue: [
            {
              character: 'ANA DE ARMAS',
              line: 'Let us trace the champagne trail. One concierge cart, three dessert trays, and a suspiciously charming guy from Paramount who asked if we needed extra limes.',
            },
            {
              character: 'JENNIFER LOPEZ',
              parenthetical: 'checking the terrace rail',
              line: 'He was driving valet cart number four. And judging by the tire mark on the hibiscus petal, he headed straight down Sunset toward Chateau Marmont.',
            },
            {
              character: 'SABRINA CARPENTER',
              parenthetical: 'tossing car keys in the air',
              line: 'Good thing my convertible fits six if nobody breathes during left turns. Grab the glitter clutch—we are pulling a bachelorette rescue.',
            },
          ],
          transition: 'CUT TO:',
        },
        {
          id: 'sc-bh-3',
          sceneNumber: 3,
          slugline: 'EXT. SUNSET BOULEVARD & CHATEAU DRIVEWAY - NIGHT',
          location: 'Sunset Strip',
          timeOfDay: 'NIGHT',
          needleDrop: '♪ MUSIC CUE: Up-tempo Beverly Hills synth & brass percussion drives the headlights.',
          action:
            'Top down, scarves fluttering in warm Santa Ana wind, the pastel convertible weaves cleanly up Sunset past marquee lights. Paparazzi flashes pop as the girls execute a spotless valet handoff—and spot the missing ring box gleaming on a silver tray beside a mistaken dessert order.',
          dialogue: [
            {
              character: 'ZENDAYA',
              line: 'Wait—that is literally just our pistachio tiramisu order sitting inside the jewelry box sleeve.',
            },
            {
              character: 'MARGOT ROBBIE',
              parenthetical: 'opening the ring box with theatrical slowness',
              line: 'Every diamond accounted for. Plus two complimentary cannolis. This is already the greatest film of the year.',
            },
          ],
          transition: 'DISSOLVE TO:',
        },
        {
          id: 'sc-bh-4',
          sceneNumber: 4,
          slugline: 'EXT. GRIFFITH OBSERVATORY OVERLOOK - DAWN',
          location: 'Hollywood Hills Overlook',
          timeOfDay: 'DAWN',
          needleDrop: '♪ MUSIC CUE: Soaring strings wash over the Los Angeles basin as sunrise hits the Hollywood Sign.',
          action:
            'City lights soften into lavender fog below. The entire squad leans against the stone balustrade, barefoot with heels dangling from two fingers, toasting the morning skyline.',
          dialogue: [
            {
              character: 'MARGOT ROBBIE',
              parenthetical: 'eyes bright',
              line: 'To the women who turn every wrong turn into a headline worth keeping. Next stop—actually getting married.',
            },
            {
              character: 'ALL',
              line: 'To forever—and better valet tickets!',
            },
          ],
          transition: 'FADE OUT.',
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'script-chateau-malibu-convertible',
      title: 'Chasing Daylight on Mulholland Drive',
      tagline: 'Five microphones. One coastal highway. Forty-eight unforgettable hours in Malibu.',
      logline:
        'Dua Lipa, Olivia Rodrigo, Chappell Roan, Tate McRae, and Emma Stone ditch a stuffy studio afterparty for a spontaneous Pacific Coast Highway road trip—ending in an unannounced rooftop concert overlooking Malibu Pier.',
      destination: 'Malibu Oceanfront Glass Villa',
      genreVibe: 'Sunset Strip Rock-Pop Musical',
      chaosTwist: 'Surprise Helicopter Lift & Acoustic Pier Finale',
      leadBrideId: 'p-08_dua_lipa',
      leadBrideName: 'Dua Lipa',
      castIds: [
        'p-03_olivia_rodrigo',
        'p-25_chappell_roan',
        'p-11_tate_mcrae',
        'p-19_emma_stone',
        'p-32_taylor_swift',
      ],
      castNames: ['Olivia Rodrigo', 'Chappell Roan', 'Tate McRae', 'Emma Stone', 'Taylor Swift'],
      runtimePages: 108,
      rating: 'PG-13 / Musical Comedy',
      soundtrack: [
        { cue: 'PCH Highway Top-Down', track: 'Levitating Through Malibu — Coastline Mix', mood: 'Electric Disco', sceneNumber: 1 },
        { cue: 'Cliffside Villa Soundcheck', track: 'Good 4 Midnight — Guitar & Synth Riff', mood: 'Anthemic Pop-Rock', sceneNumber: 2 },
        { cue: 'Pier Lantern Finale', track: 'Pink Pony Sunset — Full Band Encore', mood: 'Euphoric Chorus', sceneNumber: 3 },
      ],
      scenes: [
        {
          id: 'sc-mal-1',
          sceneNumber: 1,
          slugline: 'EXT. PACIFIC COAST HIGHWAY - LATE AFTERNOON',
          location: 'Pacific Coast Highway',
          timeOfDay: 'SUNSET',
          needleDrop: '♪ MUSIC CUE: Crisp analog synth drums thunder from the dashboard speakers.',
          action:
            'A champagne-silver 1966 convertible hugs the coastal cliffs as Pacific waves detonate into white foam below. DUA LIPA adjusts the rearview mirror while EMMA STONE maps espresso stops on a paper napkin.',
          dialogue: [
            {
              character: 'EMMA STONE',
              line: 'According to this napkin, we are either twenty minutes from a private Malibu villa or ten minutes from accidentally auditioning for a surf commercial.',
            },
            {
              character: 'DUA LIPA',
              line: 'Either way, the lighting is unreal. Crank the bridge one more notch, Olivia.',
            },
            {
              character: 'OLIVIA RODRIGO',
              parenthetical: 'tuning a travel acoustic from the backseat',
              line: 'Already on it. Chappell wrote four new choruses between Santa Monica and Point Dume.',
            },
          ],
          transition: 'CUT TO:',
        },
        {
          id: 'sc-mal-2',
          sceneNumber: 2,
          slugline: 'EXT. MALIBU CLIFFSIDE GLASS VILLA TERRACE - NIGHT',
          location: 'Malibu Cliff Terrace',
          timeOfDay: 'NIGHT',
          needleDrop: '♪ MUSIC CUE: Full horn section & club bass pulse across cantilevered ocean glass.',
          action:
            'TATE MCRAE maps out a tabletop choreography beat across the teak dining deck while CHAPPELL ROAN and TAYLOR SWIFT harmonize beside fire bowls overlooking dark surf.',
          dialogue: [
            {
              character: 'CHAPPELL ROAN',
              line: 'Tell me someone actually packed extra rhinestones because the neon spotlight on the pier just flickered on.',
            },
            {
              character: 'TAYLOR SWIFT',
              parenthetical: 'handing over a silver acoustic guitar',
              line: 'Twelve extra cases in the trunk. Let us give the Pacific Coast the bachelorette encore it deserves.',
            },
          ],
          transition: 'DISSOLVE TO:',
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'script-studio-lot-multiverse',
      title: 'Soundstage 16: Iconic Movie Characters After Hours',
      tagline: 'After the studio gates lock, twenty cinema legends throw their own Hollywood premiere.',
      logline:
        'Mia Dolan, Barbie, Natasha Romanoff, Chani, and Andy Sachs slip off adjacent Hollywood studio soundstages at midnight to stage an impossible multi-genre bachelorette inside a classic backlot street.',
      destination: 'Paramount & Warner Bros. Backlot After Dark',
      genreVibe: 'High-Fashion Action Comedy',
      chaosTwist: 'Golf-Cart Chase Through Backlot Rain Machines',
      leadBrideId: 'mc-02_mia_dolan_la_la_land',
      leadBrideName: 'Mia Dolan',
      castIds: [
        'mc-03_barbie',
        'mc-05_natasha_romanoff',
        'mc-01_chani_dune',
        'mc-12_andy_sachs',
        'mc-20_amelie_poulain',
      ],
      castNames: ['Barbie', 'Natasha Romanoff', 'Chani', 'Andy Sachs', 'Amélie Poulain'],
      runtimePages: 122,
      rating: 'PG-13 / Meta Adventure',
      soundtrack: [
        { cue: 'Backlot Gate Breach', track: 'Overture on Lot 16 — Big Band Jazz', mood: 'Cinema Magic', sceneNumber: 1 },
        { cue: 'Rain-Machine Golf Cart Drift', track: 'Technicolor Chase — Orchestral Funk', mood: 'Playful Action', sceneNumber: 2 },
      ],
      scenes: [
        {
          id: 'sc-lot-1',
          sceneNumber: 1,
          slugline: 'EXT. PARAMOUNT BACKLOT NEW YORK STREET - MIDNIGHT',
          location: 'Soundstage 16 Courtyard',
          timeOfDay: 'NIGHT',
          needleDrop: '♪ MUSIC CUE: Classic sweeping Hollywood jazz strings ring off faux-brownstone stoops.',
          action:
            'Klieg spotlights slice upward into silver mist. MIA DOLAN steps out from Stage 16 in emerald satin, greeted by BARBIE driving an electric pink studio tram with NATASHA ROMANOFF riding shotgun.',
          dialogue: [
            {
              character: 'MIA DOLAN',
              parenthetical: 'laughing beneath a streetlamp',
              line: 'Wait—how did you get clearance for the classic musical street AND the rain towers on the same call sheet?',
            },
            {
              character: 'BARBIE',
              line: 'I am every kind of executive producer tonight. Hop on—Chani and Andy already commandeered the craft-services espresso machine.',
            },
            {
              character: 'NATASHA ROMANOFF',
              parenthetical: 'checking a watch',
              line: 'Security changes shifts in eleven minutes. Plenty of time for one choreographed number and a skyline toast.',
            },
          ],
          transition: 'FADE OUT.',
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function loadState(): WifeyScriptsState {
  const now = new Date().toISOString();
  if (!fs.existsSync(STATE_DIR)) {
    fs.mkdirSync(STATE_DIR, { recursive: true });
  }
  if (fs.existsSync(STATE_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) as Partial<WifeyScriptsState>;
      if (Array.isArray(parsed.scripts) && parsed.scripts.length > 0) {
        return {
          scripts: parsed.scripts,
          pinnedCids: parsed.pinnedCids || {},
          updatedAt: parsed.updatedAt || now,
        };
      }
    } catch {
      // fall through to clean seed
    }
  }
  const seeded: WifeyScriptsState = {
    scripts: createSeededHollywoodScripts(now),
    pinnedCids: {},
    updatedAt: now,
  };
  fs.writeFileSync(STATE_FILE, JSON.stringify(seeded, null, 2));
  return seeded;
}

function saveState(state: WifeyScriptsState) {
  state.updatedAt = new Date().toISOString();
  if (!fs.existsSync(STATE_DIR)) {
    fs.mkdirSync(STATE_DIR, { recursive: true });
  }
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

export const wifeyScriptsRouter = express.Router();

// GET /api/wifey/pages — returns all rendered markdown pages from /wife's and /wife's/movie_characters + active Hollywood scripts
wifeyScriptsRouter.get('/pages', (_req: Request, res: Response) => {
  try {
    const pages = loadAllWifeyPages();
    const state = loadState();
    const portraitsCount = pages.filter((p) => p.category === 'portrait').length;
    const movieCharactersCount = pages.filter((p) => p.category === 'movie-character').length;
    res.json({
      success: true,
      counts: {
        total: pages.length,
        portraits: portraitsCount,
        movieCharacters: movieCharactersCount,
        indexes: pages.filter((p) => p.category === 'index').length,
        scripts: state.scripts.length,
      },
      pages,
      scripts: state.scripts,
      pinnedCids: state.pinnedCids,
    });
  } catch (err: unknown) {
    res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Unable to read /wife\'s pages.',
    });
  }
});

// POST /api/wifey/scripts/generate — generates a multi-scene Hollywood Ultimate Bachelorette script from selected Wifey pages
wifeyScriptsRouter.post('/scripts/generate', (req: Request, res: Response) => {
  try {
    const pages = loadAllWifeyPages();
    const state = loadState();
    const now = new Date().toISOString();

    const leadBrideId = String(req.body?.leadBrideId || 'p-01_zendaya');
    const leadPage = pages.find((p) => p.id === leadBrideId) || pages.find((p) => p.category === 'portrait') || pages[0];
    const requestedCastIds: string[] = Array.isArray(req.body?.castIds)
      ? req.body.castIds.map(String).slice(0, 6)
      : [];

    const castPages = requestedCastIds
      .map((cid) => pages.find((p) => p.id === cid))
      .filter((p): p is WifeyPageEntry => Boolean(p) && p!.id !== leadPage?.id);

    if (castPages.length === 0) {
      const defaults = pages.filter((p) => p.category !== 'index' && p.id !== leadPage?.id).slice(0, 4);
      castPages.push(...defaults);
    }

    const destination = String(req.body?.destination || 'Beverly Hills Hotel & Rodeo Drive').slice(0, 140);
    const genreVibe = String(req.body?.genreVibe || '90s/00s Glossy Studio Rom-Com').slice(0, 120);
    const chaosTwist = String(req.body?.chaosTwist || 'Lost Vintage Cartier Ring & Paparazzi Golf-Cart Chase').slice(0, 160);
    const customTitle = String(req.body?.title || '').trim();

    const leadName = leadPage?.name || 'Margot Robbie';
    const leadUpper = leadName.toUpperCase();
    const co1 = castPages[0]?.name || 'Zendaya';
    const co2 = castPages[1]?.name || 'Sydney Sweeney';
    const co3 = castPages[2]?.name || co1;
    const shortDest = destination.split('&')[0].trim().toUpperCase();

    const title =
      customTitle ||
      `${leadName}'s Hollywood Midnight: The ${destination.split(' ')[0]} Bachelorette`;

    const castNames = castPages.map((c) => c.name);
    const tagline = `${genreVibe}. ${castNames.length + 1} unstoppable legends. One chaotic twist at ${destination}.`;
    const logline = `${leadName} gathers ${castNames.join(', ')} at ${destination} for a glamorous pre-wedding weekend—only for "${chaosTwist}" to turn the night into an iconic Hollywood feature.`;

    const leadExcerptHint = leadPage?.excerpt ? leadPage.excerpt.slice(0, 95) : 'starlight glamour';
    const slugId = `script-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;

    const scenes: HollywoodScene[] = [
      {
        id: `sc-${Date.now().toString(36)}-1`,
        sceneNumber: 1,
        slugline: `EXT. ${shortDest} TERRACE - GOLDEN HOUR`,
        location: destination,
        timeOfDay: 'GOLDEN HOUR',
        needleDrop: `♪ MUSIC CUE: Classic ${genreVibe} overture sweeps across sunset palm silhouettes.`,
        action: `Camera glides past crystal champagne coupes and string lights onto ${leadUpper}, radiant under late-afternoon California gold (${leadExcerptHint}). Beside her, ${co1.toUpperCase()} unrolls an itinerary stamped CONFIDENTIAL: BACHELORETTE.`,
        dialogue: [
          {
            character: leadUpper,
            parenthetical: 'clinking glasses with the table',
            line: `I promised myself a quiet weekend at ${destination}. Naturally, I invited everyone here, which guarantees quiet is canceled.`,
          },
          {
            character: co1.toUpperCase(),
            parenthetical: 'grinning behind vintage frames',
            line: `Quiet is for indie dramas. Tonight is a big-budget studio release, and ${co2} already booked the spotlight.`,
          },
        ],
        transition: 'CUT TO:',
      },
      {
        id: `sc-${Date.now().toString(36)}-2`,
        sceneNumber: 2,
        slugline: `INT. ${shortDest} PENTHOUSE SUITE - NIGHT`,
        location: `${destination} Main Salon`,
        timeOfDay: 'NIGHT',
        needleDrop: '♪ MUSIC CUE: High-gloss bass groove pulses as silk dresses & velvet jackets emerge.',
        action: `${co2.toUpperCase()} bursts in holding a silver VIP keycard while ${co3.toUpperCase()} turns up the suite stereo. Instant chaos hits when they trigger the evening's headline twist: ${chaosTwist}.`,
        dialogue: [
          {
            character: co2.toUpperCase(),
            line: `Okay—nobody panic, and nobody check TMZ, but "${chaosTwist}" just became our official plot for the next three hours.`,
          },
          {
            character: co3.toUpperCase(),
            parenthetical: 'grabbing her evening clutch without hesitation',
            line: `Say less. Five minutes to fix eyeliner, ten minutes to commandeer the getaway car. Lead the way, bride.`,
          },
          {
            character: leadUpper,
            line: `You know what? Every great Hollywood story starts with terrible timing. Let's roll cameras.`,
          },
        ],
        transition: 'SMASH CUT TO:',
      },
      {
        id: `sc-${Date.now().toString(36)}-3`,
        sceneNumber: 3,
        slugline: `EXT. HOLLYWOOD HILLS & SUNSET OVERLOOK - DAWN`,
        location: 'Hollywood Hills Skyline',
        timeOfDay: 'DAWN',
        needleDrop: '♪ MUSIC CUE: Triumphant cinema strings rise with the sunrise.',
        action: `Breathless and laughing after pulling off the wildest night in Los Angeles, ${leadUpper} and her squad (${castNames.join(', ')}) toast over the waking Hollywood skyline as pink light spills over the hills.`,
        dialogue: [
          {
            character: leadUpper,
            parenthetical: 'raising the final espresso cup',
            line: `If anyone asks what happened between midnight and sunrise, tell them to buy a ticket opening weekend.`,
          },
          {
            character: co1.toUpperCase(),
            line: `To the ultimate bride—and the greatest bachelorette script ever filmed.`,
          },
        ],
        transition: 'FADE OUT.',
      },
    ];

    const newScript: HollywoodBacheloretteScript = {
      id: slugId,
      title,
      tagline,
      logline,
      destination,
      genreVibe,
      chaosTwist,
      leadBrideId: leadPage?.id || leadBrideId,
      leadBrideName: leadName,
      castIds: castPages.map((c) => c.id),
      castNames,
      runtimePages: 112 + castNames.length * 2,
      rating: 'PG-13 / Hollywood Studio Feature',
      soundtrack: [
        { cue: 'Opening Golden Hour', track: `${genreVibe} — Main Title Theme`, mood: 'Golden Glam', sceneNumber: 1 },
        { cue: 'Twist Sequence', track: `${destination.split(' ')[0]} After Midnight`, mood: 'High Energy', sceneNumber: 2 },
        { cue: 'Sunrise Credits', track: 'Hollywood Skyline Finale', mood: 'Warm & Iconic', sceneNumber: 3 },
      ],
      scenes,
      createdAt: now,
      updatedAt: now,
    };

    const ipfsProof = pinJsonArtifactToIpfs({
      name: `hollywood-script-${slugId}`,
      priceUsd: 15,
      description: `Hollywood Ultimate Bachelorette Script: ${title}`,
      data: {
        scriptId: newScript.id,
        title: newScript.title,
        leadBrideName: newScript.leadBrideName,
        castNames: newScript.castNames,
        destination: newScript.destination,
        scenesCount: newScript.scenes.length,
        createdAt: now,
      },
    });
    newScript.ipfsCid = ipfsProof.cid;

    state.scripts.unshift(newScript);
    state.pinnedCids[newScript.id] = ipfsProof.cid;
    saveState(state);

    return res.status(201).json({
      success: true,
      script: newScript,
      ipfsCid: ipfsProof.cid,
    });
  } catch (err: unknown) {
    return res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Script generation failed.',
    });
  }
});

// POST /api/wifey/scripts/:scriptId/scenes — append a custom scene into an existing Hollywood screenplay
wifeyScriptsRouter.post('/scripts/:scriptId/scenes', (req: Request, res: Response) => {
  try {
    const state = loadState();
    const script = state.scripts.find((s) => s.id === req.params.scriptId);
    if (!script) {
      return res.status(404).json({ success: false, error: 'Hollywood script not found.' });
    }

    const slugline = String(req.body?.slugline || `EXT. ${script.destination.toUpperCase()} - NIGHT`).slice(0, 140);
    const timeOfDay = (['DAY', 'NIGHT', 'SUNSET', 'DAWN', 'GOLDEN HOUR'].includes(String(req.body?.timeOfDay))
      ? String(req.body?.timeOfDay)
      : 'NIGHT') as HollywoodScene['timeOfDay'];
    const needleDrop = String(req.body?.needleDrop || '♪ MUSIC CUE: Crisp Hollywood strings swell.').slice(0, 160);
    const action = String(req.body?.action || '').trim().slice(0, 800);
    if (!action) {
      return res.status(400).json({ success: false, error: 'Scene action description is required.' });
    }

    const speaker = String(req.body?.speaker || script.leadBrideName).toUpperCase().slice(0, 80);
    const line = String(req.body?.dialogueLine || 'Cue the spotlights—we are not wrapping this scene early.').slice(0, 500);

    const nextScene: HollywoodScene = {
      id: `sc-${Date.now().toString(36)}`,
      sceneNumber: script.scenes.length + 1,
      slugline,
      location: script.destination,
      timeOfDay,
      needleDrop,
      action,
      dialogue: [{ character: speaker, line }],
      transition: 'CUT TO:',
    };

    script.scenes.push(nextScene);
    script.runtimePages += 4;
    script.updatedAt = new Date().toISOString();
    saveState(state);

    return res.status(201).json({ success: true, script, scene: nextScene });
  } catch (err: unknown) {
    return res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'Unable to append scene.',
    });
  }
});

// POST /api/wifey/pin — pins any Wifey page or Hollywood script onto Kronos IPFS
wifeyScriptsRouter.post('/pin', (req: Request, res: Response) => {
  try {
    const state = loadState();
    const targetId = String(req.body?.id || '');
    const kind = req.body?.kind === 'script' ? 'script' : 'page';

    if (kind === 'script') {
      const script = state.scripts.find((s) => s.id === targetId) || state.scripts[0];
      if (!script) return res.status(404).json({ success: false, error: 'Script not found.' });
      const proof = pinJsonArtifactToIpfs({
        name: `hollywood-bachelorette-${script.id}`,
        priceUsd: 15,
        description: `Pinned Hollywood Bachelorette Script: ${script.title}`,
        data: script as unknown as Record<string, unknown>,
      });
      script.ipfsCid = proof.cid;
      state.pinnedCids[script.id] = proof.cid;
      saveState(state);
      return res.json({ success: true, id: script.id, ipfsCid: proof.cid, token: proof.token });
    }

    const pages = loadAllWifeyPages();
    const page = pages.find((p) => p.id === targetId) || pages[0];
    if (!page) return res.status(404).json({ success: false, error: 'Wifey page not found.' });

    const proof = pinJsonArtifactToIpfs({
      name: `wifey-page-${page.slug}`,
      priceUsd: 10,
      description: `Pinned Wifey Page: ${page.title}`,
      data: {
        id: page.id,
        name: page.name,
        title: page.title,
        subtitle: page.subtitle,
        category: page.category,
        rawMarkdown: page.rawMarkdown,
      },
    });
    state.pinnedCids[page.id] = proof.cid;
    saveState(state);
    return res.json({ success: true, id: page.id, ipfsCid: proof.cid, token: proof.token });
  } catch (err: unknown) {
    return res.status(500).json({
      success: false,
      error: err instanceof Error ? err.message : 'IPFS pinning failed.',
    });
  }
});
