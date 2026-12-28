import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Copy,
  Database,
  Download,
  Film,
  Heart,
  Music,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  auth,
  collection,
  db,
  doc,
  getDocs,
  handleFirestoreError,
  limit,
  OperationType,
  query,
  serverTimestamp,
  setDoc,
  signInWithGooglePopup,
  where,
} from '../firebase';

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

const HOLLYWOOD_DESTINATIONS = [
  'Beverly Hills Hotel & Rodeo Drive',
  'Chateau Marmont & Sunset Strip',
  'Malibu Oceanfront Glass Villa',
  'Paramount & Warner Bros. Backlot After Dark',
  'Palm Springs Mid-Century Desert Estate',
  'Las Vegas Caesars Sky Villa',
];

const HOLLYWOOD_VIBES = [
  '90s/00s Glossy Studio Rom-Com',
  'Hangover-Style Neon Hollywood Capers',
  'Old Hollywood Champagne Screwball',
  'High-Fashion Action Comedy',
  'Sunset Strip Rock-Pop Musical',
];

const HOLLYWOOD_TWISTS = [
  'Lost Vintage Cartier Ring & Paparazzi Golf-Cart Chase',
  'Surprise Helicopter Lift to Catalina Island',
  'Paramount Soundstage Midnight Flashmob',
  'Mistaken Billionaire Yacht Boarding at Marina del Rey',
  'Fake Engagement Ring Swap at Nobu Malibu',
];

const LETTERS_HERO_IMAGE = '/src/assets/images/wifey_letters_desk_1798325459197.jpg';

export const WifeyHollywoodHub: React.FC = () => {
  const [section, setSection] = useState<'pages' | 'scripts' | 'soundtrack'>('pages');
  const [loading, setLoading] = useState<boolean>(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string; cid?: string } | null>(null);

  const [pages, setPages] = useState<WifeyPageEntry[]>([]);
  const [scripts, setScripts] = useState<HollywoodBacheloretteScript[]>([]);
  const [pinnedCids, setPinnedCids] = useState<Record<string, string>>({});

  // Wifey Pages reader state
  const [pageFilter, setPageFilter] = useState<'all' | 'portrait' | 'movie-character' | 'index'>('all');
  const [pageSearch, setPageSearch] = useState<string>('');
  const [selectedPageId, setSelectedPageId] = useState<string>('');
  const [readerTheme, setReaderTheme] = useState<'obsidian' | 'parchment' | 'noir'>('obsidian');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Hollywood Script Studio state
  const [selectedScriptId, setSelectedScriptId] = useState<string>('');
  const [showBuilder, setShowBuilder] = useState<boolean>(false);
  const [showAddScene, setShowAddScene] = useState<boolean>(false);
  const [tableReadMode, setTableReadMode] = useState<boolean>(false);
  const [activeSceneIdx, setActiveSceneIdx] = useState<number>(0);
  const [highlightSpeaker, setHighlightSpeaker] = useState<string>('');

  const [builderForm, setBuilderForm] = useState({
    title: '',
    leadBrideId: 'p-07_margot_robbie',
    castIds: ['p-01_zendaya', 'p-05_sydney_sweeney', 'p-06_ana_de_armas', 'p-23_sabrina_carpenter'] as string[],
    destination: HOLLYWOOD_DESTINATIONS[0],
    genreVibe: HOLLYWOOD_VIBES[0],
    chaosTwist: HOLLYWOOD_TWISTS[0],
  });

  const [sceneDraft, setSceneDraft] = useState({
    slugline: 'EXT. SUNSET BOULEVARD ROOFTOP LOUNGE - NIGHT',
    timeOfDay: 'NIGHT' as HollywoodScene['timeOfDay'],
    needleDrop: '♪ MUSIC CUE: Electric guitar & Beverly Hills synth bass shimmer.',
    action: '',
    speaker: '',
    dialogueLine: '',
  });

  const [firestoreCount, setFirestoreCount] = useState<number>(0);
  const [heroImageError, setHeroImageError] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/wifey/pages');
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setPages(data.pages || []);
      setScripts(data.scripts || []);
      setPinnedCids(data.pinnedCids || {});

      if (data.pages?.length > 0) {
        setSelectedPageId((prev) =>
          data.pages.some((p: WifeyPageEntry) => p.id === prev)
            ? prev
            : data.pages.find((p: WifeyPageEntry) => p.category === 'portrait')?.id || data.pages[0].id
        );
      }
      if (data.scripts?.length > 0) {
        setSelectedScriptId((prev) =>
          data.scripts.some((s: HollywoodBacheloretteScript) => s.id === prev) ? prev : data.scripts[0].id
        );
      }
    } catch (err: unknown) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to load Wifey pages & Hollywood scripts.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const currentUser = auth.currentUser;
    if (!currentUser?.uid || !currentUser.emailVerified) return;
    const q = query(
      collection(db, 'stored_records'),
      where('userId', '==', currentUser.uid),
      where('accountGroup', '==', 'wifey-hollywood-scripts'),
      limit(15)
    );
    getDocs(q)
      .then((snap) => setFirestoreCount(snap.size))
      .catch(() => {});
  }, [scripts.length]);

  const castablePages = useMemo(() => pages.filter((p) => p.category !== 'index'), [pages]);

  const filteredPages = useMemo(() => {
    const q = pageSearch.trim().toLowerCase();
    return pages.filter((p) => {
      if (pageFilter !== 'all' && p.category !== pageFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q)
      );
    });
  }, [pages, pageFilter, pageSearch]);

  const activePage = useMemo(() => {
    return pages.find((p) => p.id === selectedPageId) || filteredPages[0] || pages[0] || null;
  }, [pages, filteredPages, selectedPageId]);

  const activePageIndex = useMemo(() => {
    if (!activePage) return -1;
    return filteredPages.findIndex((p) => p.id === activePage.id);
  }, [filteredPages, activePage]);

  const activeScript = useMemo(() => {
    return scripts.find((s) => s.id === selectedScriptId) || scripts[0] || null;
  }, [scripts, selectedScriptId]);

  useEffect(() => {
    setActiveSceneIdx(0);
    setHighlightSpeaker('');
    if (activeScript) {
      setSceneDraft((prev) => ({
        ...prev,
        speaker: activeScript.leadBrideName,
      }));
    }
  }, [selectedScriptId, activeScript?.id]);

  const portraitCount = useMemo(() => pages.filter((p) => p.category === 'portrait').length, [pages]);
  const characterCount = useMemo(() => pages.filter((p) => p.category === 'movie-character').length, [pages]);

  const handleCopyText = (id: string, content: string) => {
    navigator.clipboard.writeText(content).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleCastInHollywoodScript = (page: WifeyPageEntry) => {
    if (page.category === 'index') return;
    setBuilderForm((prev) => {
      const alreadyCast = prev.castIds.includes(page.id) || prev.leadBrideId === page.id;
      const nextCast = alreadyCast ? prev.castIds : [page.id, ...prev.castIds].slice(0, 6);
      return { ...prev, castIds: nextCast };
    });
    setSection('scripts');
    setShowBuilder(true);
    setBanner({
      kind: 'success',
      text: `Added ${page.name} to your Hollywood Bachelorette script cast.`,
    });
  };

  const handlePinToIpfs = async (id: string, kind: 'page' | 'script', label: string) => {
    setBusyAction(`pin-${id}`);
    setBanner(null);
    try {
      const res = await fetch('/api/wifey/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, kind }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'IPFS pin failed');
      setPinnedCids((prev) => ({ ...prev, [id]: data.ipfsCid }));
      setBanner({
        kind: 'success',
        text: `Pinned "${label}" to Kronos IPFS gateway.`,
        cid: data.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Unable to pin to IPFS.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleGenerateScript = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('generate-script');
    setBanner(null);
    try {
      const res = await fetch('/api/wifey/scripts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(builderForm),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Hollywood script generation failed');
      setScripts((prev) => [data.script, ...prev.filter((s) => s.id !== data.script.id)]);
      setSelectedScriptId(data.script.id);
      if (data.ipfsCid) {
        setPinnedCids((prev) => ({ ...prev, [data.script.id]: data.ipfsCid }));
      }
      setShowBuilder(false);
      setBanner({
        kind: 'success',
        text: `Created Hollywood Bachelorette screenplay "${data.script.title}" (${data.script.scenes.length} scenes).`,
        cid: data.ipfsCid,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Script generation failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleAppendScene = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeScript || !sceneDraft.action.trim()) return;
    setBusyAction('add-scene');
    setBanner(null);
    try {
      const res = await fetch(`/api/wifey/scripts/${activeScript.id}/scenes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sceneDraft),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to add scene');
      setScripts((prev) => prev.map((s) => (s.id === data.script.id ? data.script : s)));
      setSceneDraft((prev) => ({ ...prev, action: '', dialogueLine: '' }));
      setShowAddScene(false);
      setActiveSceneIdx(data.script.scenes.length - 1);
      setBanner({
        kind: 'success',
        text: `Appended Scene ${data.scene.sceneNumber} to "${data.script.title}".`,
      });
    } catch (err: unknown) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Unable to append scene.' });
    } finally {
      setBusyAction(null);
    }
  };

  const formatFountainText = (script: HollywoodBacheloretteScript): string => {
    const header = [
      `Title: ${script.title}`,
      `Credit: Hollywood Bachelorette Studio App`,
      `Draft date: ${new Date(script.updatedAt).toLocaleDateString()}`,
      `Setting: ${script.destination}`,
      `Starring: ${script.leadBrideName}, ${script.castNames.join(', ')}`,
      ``,
      `FADE IN:`,
      ``,
    ];
    const body = script.scenes.flatMap((sc) => [
      sc.slugline,
      ``,
      sc.needleDrop,
      ``,
      sc.action,
      ``,
      ...sc.dialogue.flatMap((d) => [
        `\t\t\t\t${d.character}`,
        ...(d.parenthetical ? [`\t\t\t(${d.parenthetical})`] : []),
        `\t\t${d.line}`,
        ``,
      ]),
      `\t\t\t\t\t\t\t\t${sc.transition}`,
      ``,
    ]);
    return [...header, ...body].join('\n');
  };

  const handleDownloadFountain = (script: HollywoodBacheloretteScript) => {
    const text = formatFountainText(script);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${script.id}.fountain`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleSyncToFirestore = async (script: HollywoodBacheloretteScript) => {
    setBusyAction(`fs-${script.id}`);
    setBanner(null);
    try {
      let currentUser = auth.currentUser;
      if (!currentUser) {
        const res = await signInWithGooglePopup();
        currentUser = res.user;
      }
      if (!currentUser || !currentUser.emailVerified) {
        setBanner({
          kind: 'error',
          text: 'Verified Google Sign-In is required to sync Hollywood scripts to Firestore.',
        });
        return;
      }
      const safeId = `hw_${script.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 110)}`;
      const docRef = doc(db, 'stored_records', safeId);
      try {
        await setDoc(docRef, {
          id: safeId,
          userId: currentUser.uid,
          accountGroup: 'wifey-hollywood-scripts',
          entityType: 'HollywoodScript',
          payload: {
            scriptId: script.id,
            title: script.title.slice(0, 200),
            leadBrideName: script.leadBrideName,
            castNames: script.castNames.slice(0, 10),
            destination: script.destination,
            genreVibe: script.genreVibe,
            scenesCount: script.scenes.length,
            ipfsCid: pinnedCids[script.id] || script.ipfsCid || '',
          },
          status: 'synced',
          provenance: 'kronos-wifey-hollywood',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `stored_records/${safeId}`);
      }
      setFirestoreCount((c) => c + 1);
      setBanner({
        kind: 'success',
        text: `Synced "${script.title}" to Firebase Firestore stored_records.`,
      });
    } catch (err: unknown) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Firestore sync failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const toggleCastMember = (pageId: string) => {
    setBuilderForm((prev) => {
      if (prev.leadBrideId === pageId) return prev;
      const exists = prev.castIds.includes(pageId);
      if (exists) {
        return { ...prev, castIds: prev.castIds.filter((id) => id !== pageId) };
      }
      if (prev.castIds.length >= 6) return prev;
      return { ...prev, castIds: [...prev.castIds, pageId] };
    });
  };

  const readerSurfaceClass =
    readerTheme === 'parchment'
      ? 'bg-[#F7F4EE] text-[#1C1917] border-[#D6CFC2]'
      : readerTheme === 'noir'
      ? 'bg-[#120A0E] text-[#F5E6EA] border-[#4A1D2E]'
      : 'bg-[#0D1117] text-[#E6EDF3] border-[#30363D]';

  const displayedScenes = useMemo(() => {
    if (!activeScript) return [];
    if (!tableReadMode) return activeScript.scenes;
    const boundedIdx = Math.max(0, Math.min(activeSceneIdx, activeScript.scenes.length - 1));
    return activeScript.scenes[boundedIdx] ? [activeScript.scenes[boundedIdx]] : [];
  }, [activeScript, tableReadMode, activeSceneIdx]);

  return (
    <div id="wifey-hollywood-hub" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 text-[#C9D1D9]">
      {/* Split-Screen Editorial Hero + Full-Width 4-Column Metric Strip Below */}
      <section className="space-y-4">
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#8B949E]">
                <span className="text-amber-300 font-semibold">Wifey Pages Collection</span>
                <span aria-hidden="true">·</span>
                <span>{portraitCount || 40} Tribute Letters</span>
                <span aria-hidden="true">·</span>
                <span>{characterCount || 20} Movie Character Letters</span>
                <span aria-hidden="true">·</span>
                <span>Hollywood Script Studio</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight editorial-balance leading-[1.12]">
                The Wifey Pages &amp; Hollywood Ultimate Bachelorette Script Studio
              </h1>

              <p className="font-serif text-sm sm:text-[15px] text-[#B8C0CC] max-w-2xl leading-relaxed">
                Read all 60 hand-crafted markdown letters and indexes from the Wifey repository, cast any portrait or silver-screen icon straight into a multi-scene Hollywood bachelorette feature screenplay, run live table reads, and export or pin scripts to IPFS and Firestore.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSection('scripts');
                  setShowBuilder(true);
                }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Clapperboard className="w-4 h-4" />
                <span>Build Hollywood Bachelorette Script</span>
              </button>

              <button
                type="button"
                onClick={() => setSection('pages')}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-amber-300" />
                <span>Read All {pages.length || 62} Wifey Pages</span>
              </button>

              <button
                type="button"
                onClick={() => void loadData()}
                className="flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#0D1117] hover:bg-[#21262D] border border-[#30363D] text-xs font-semibold text-[#C9D1D9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[260px] bg-[#0D1117] border-t lg:border-t-0 lg:border-l border-[#30363D]">
            {!heroImageError ? (
              <img
                src={LETTERS_HERO_IMAGE}
                alt="Hand-deckled cotton love letters ribboned beside a brass fountain pen"
                referrerPolicy="no-referrer"
                onError={() => setHeroImageError(true)}
                className="w-full h-full lg:h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-[260px] bg-gradient-to-br from-[#1C1418] via-[#121620] to-[#1A1610] flex flex-col items-center justify-center p-6 text-center">
                <Film className="w-8 h-8 text-amber-300 mb-2" />
                <p className="font-display text-xl text-white">Wifey Letters &amp; Hollywood Scripts</p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0C10]/90 via-[#0A0C10]/25 to-transparent pointer-events-none" />
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2 text-xs">
              <div>
                <p className="font-display text-lg font-semibold text-white leading-tight">
                  60 Letters · Beverly Hills to Soundstage 16
                </p>
                <p className="text-[11px] text-[#D0D7DE]">
                  Tap any tribute page to read or cast the lead into a Hollywood screenplay.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Metrics Row Below Hero Split */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4">
            <p className="text-xs text-[#8B949E]">Portrait Tribute Pages</p>
            <p className="text-2xl font-bold text-white font-mono tabular-nums mt-1">{portraitCount}</p>
            <p className="text-[11px] text-[#8B949E] mt-0.5">Live from /wife&apos;s/01–40</p>
          </div>
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4">
            <p className="text-xs text-[#8B949E]">Iconic Movie Characters</p>
            <p className="text-2xl font-bold text-amber-300 font-mono tabular-nums mt-1">{characterCount}</p>
            <p className="text-[11px] text-[#8B949E] mt-0.5">Dune, La La Land, Barbie &amp; more</p>
          </div>
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4">
            <p className="text-xs text-[#8B949E]">Hollywood Script Apps</p>
            <p className="text-2xl font-bold text-rose-400 font-mono tabular-nums mt-1">{scripts.length}</p>
            <p className="text-[11px] text-[#8B949E] mt-0.5">Multi-scene bachelorette features</p>
          </div>
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4">
            <p className="text-xs text-[#8B949E]">IPFS &amp; Firestore Sync</p>
            <p className="text-2xl font-bold text-emerald-400 font-mono tabular-nums mt-1">
              {Object.keys(pinnedCids).length} / {firestoreCount}
            </p>
            <p className="text-[11px] text-[#8B949E] mt-0.5">Pinned CIDs · Cloud records</p>
          </div>
        </div>
      </section>

      {banner && (
        <div
          className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
            banner.kind === 'success'
              ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
          }`}
        >
          <span>{banner.text}</span>
          {banner.cid && (
            <a
              href={`/ipfs/${banner.cid}`}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-cyan-300 hover:underline whitespace-nowrap shrink-0"
            >
              /ipfs/{banner.cid.slice(0, 14)}…
            </a>
          )}
        </div>
      )}

      {/* Workspace Mode Segmented Switch */}
      <div className="flex flex-wrap items-center gap-2 bg-[#161B22] border border-[#30363D] p-2 rounded-xl">
        <button
          type="button"
          onClick={() => setSection('pages')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            section === 'pages' ? 'bg-amber-600 text-white' : 'text-[#8B949E] hover:text-white hover:bg-[#21262D]'
          }`}
        >
          <Heart className="w-3.5 h-3.5" />
          <span>Wifey Pages Archive ({pages.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSection('scripts')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            section === 'scripts' ? 'bg-rose-600 text-white' : 'text-[#8B949E] hover:text-white hover:bg-[#21262D]'
          }`}
        >
          <Clapperboard className="w-3.5 h-3.5" />
          <span>Hollywood Bachelorette Script Apps ({scripts.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSection('soundtrack')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            section === 'soundtrack' ? 'bg-emerald-600 text-white' : 'text-[#8B949E] hover:text-white hover:bg-[#21262D]'
          }`}
        >
          <Music className="w-3.5 h-3.5" />
          <span>Cast Lineup &amp; Soundtrack Cues</span>
        </button>
      </div>

      {/* SECTION 1: WIFEY PAGES ARCHIVE & READER */}
      {section === 'pages' && (
        <div className="space-y-5">
          {/* Search & Category Controls */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All Pages (${pages.length})` },
                  { id: 'portrait', label: `40 Tribute Portraits (${portraitCount})` },
                  { id: 'movie-character', label: `20 Movie Characters (${characterCount})` },
                  { id: 'index', label: 'Index READMEs' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPageFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    pageFilter === f.id
                      ? 'bg-[#21262D] text-white border border-amber-400/60'
                      : 'text-[#8B949E] hover:text-white border border-transparent'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-3.5 h-3.5 text-[#8B949E] absolute left-3 top-2.5" />
              <input
                type="text"
                value={pageSearch}
                onChange={(e) => setPageSearch(e.target.value)}
                placeholder="Search name, film, or letter..."
                className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Roster Grid */}
            <div className="lg:col-span-5 space-y-2.5 max-h-[760px] overflow-y-auto pr-1">
              {loading && pages.length === 0 ? (
                <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-6 text-center text-xs text-[#8B949E]">
                  Loading all 62 Wifey markdown pages...
                </div>
              ) : filteredPages.length === 0 ? (
                <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-6 text-center text-xs text-[#8B949E]">
                  No Wifey pages match &quot;{pageSearch}&quot;.
                </div>
              ) : (
                filteredPages.map((p) => {
                  const isSelected = activePage?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPageId(p.id)}
                      className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer space-y-1.5 ${
                        isSelected
                          ? 'bg-[#1D222B] border-amber-400/80 text-white'
                          : 'bg-[#161B22] border-[#30363D] hover:border-[#4B5563] text-[#C9D1D9]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#8B949E]">
                        <span>
                          {p.numberLabel} · {p.subtitle}
                        </span>
                        <span className="tabular-nums">{p.wordCount} words</span>
                      </div>
                      <h3 className="font-display text-xl font-semibold text-white leading-snug">{p.name}</h3>
                      <p className="text-xs text-[#9BA3B0] line-clamp-2 leading-relaxed">{p.excerpt}</p>
                    </button>
                  );
                })
              )}
            </div>

            {/* Active Letter Reader */}
            <div className="lg:col-span-7">
              {activePage ? (
                <article className={`rounded-2xl border p-6 sm:p-8 space-y-6 transition-colors ${readerSurfaceClass}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-current/15 pb-4">
                    <div className="space-y-1">
                      <p className="text-xs font-mono opacity-75">
                        {activePage.numberLabel} · {activePage.subtitle} · {activePage.relativePath}
                      </p>
                      <h2 className="font-display text-3xl font-semibold tracking-tight">{activePage.title}</h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['obsidian', 'parchment', 'noir'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setReaderTheme(t)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize cursor-pointer whitespace-nowrap shrink-0 border ${
                            readerTheme === t ? 'border-amber-400 font-semibold' : 'border-current/20 opacity-75 hover:opacity-100'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {activePage.greeting && (
                    <p className="font-display text-2xl italic opacity-90">{activePage.greeting}</p>
                  )}

                  <div className="space-y-4 font-serif text-[15px] sm:text-base leading-relaxed max-w-[68ch]">
                    {activePage.paragraphs.map((para, idx) => (
                      <p key={idx} className={idx === 0 && activePage.category !== 'index' ? 'drop-cap' : ''}>
                        {para}
                      </p>
                    ))}
                  </div>

                  {activePage.signOff && (
                    <p className="font-display text-xl italic opacity-90 pt-2">{activePage.signOff}</p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-current/15">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={activePageIndex <= 0}
                        onClick={() => {
                          if (activePageIndex > 0) setSelectedPageId(filteredPages[activePageIndex - 1].id);
                        }}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-current/20 text-xs font-medium disabled:opacity-35 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Previous</span>
                      </button>
                      <button
                        type="button"
                        disabled={activePageIndex < 0 || activePageIndex >= filteredPages.length - 1}
                        onClick={() => {
                          if (activePageIndex < filteredPages.length - 1) {
                            setSelectedPageId(filteredPages[activePageIndex + 1].id);
                          }
                        }}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-current/20 text-xs font-medium disabled:opacity-35 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {activePage.category !== 'index' && (
                        <button
                          type="button"
                          onClick={() => handleCastInHollywoodScript(activePage)}
                          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Clapperboard className="w-3.5 h-3.5" />
                          <span>Cast in Hollywood Script</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopyText(activePage.id, activePage.rawMarkdown)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-current/20 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {copiedId === activePage.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedId === activePage.id ? 'Copied' : 'Copy'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={busyAction === `pin-${activePage.id}`}
                        onClick={() => void handlePinToIpfs(activePage.id, 'page', activePage.name)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>{pinnedCids[activePage.id] ? 'Pinned to IPFS' : 'Pin to IPFS'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: HOLLYWOOD ULTIMATE BACHELORETTE MOVIE SCRIPT APPS */}
      {section === 'scripts' && (
        <div className="space-y-5">
          {/* Script Switcher + Actions Header */}
          <div className="bg-[#161B22] border border-[#30363D] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {scripts.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelectedScriptId(sc.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors text-left cursor-pointer whitespace-nowrap shrink-0 ${
                    activeScript?.id === sc.id
                      ? 'bg-rose-600 text-white'
                      : 'bg-[#0D1117] text-[#C9D1D9] border border-[#30363D] hover:border-rose-400/60'
                  }`}
                >
                  {sc.title}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowBuilder((v) => !v)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{showBuilder ? 'Close Script App Builder' : 'New Hollywood Script App'}</span>
              </button>

              <button
                type="button"
                onClick={() => setTableReadMode((v) => !v)}
                className={`px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  tableReadMode
                    ? 'bg-emerald-600 border-emerald-500 text-white'
                    : 'bg-[#0D1117] border-[#30363D] text-[#C9D1D9] hover:text-white'
                }`}
              >
                {tableReadMode ? 'Full Screenplay View' : 'Scene-by-Scene Table Read'}
              </button>
            </div>
          </div>

          {/* Custom Hollywood Ultimate Bachelorette Script App Builder */}
          {showBuilder && (
            <form onSubmit={handleGenerateScript} className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-white">
                    Create Custom Hollywood Bachelorette Movie Script
                  </h2>
                  <p className="text-xs text-[#8B949E] mt-0.5">
                    Pick your Lead Bride and Bridesquad from all 60 Wifey Pages, set the Los Angeles / Hollywood location, and compile an exportable multi-scene screenplay.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#8B949E] mb-1">Movie Title (optional)</label>
                  <input
                    type="text"
                    placeholder="Chateau Sunset: The Final Toast"
                    value={builderForm.title}
                    onChange={(e) => setBuilderForm((p) => ({ ...p, title: e.target.value }))}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white focus:border-rose-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#8B949E] mb-1">Lead Bride / Honoree</label>
                  <select
                    value={builderForm.leadBrideId}
                    onChange={(e) => setBuilderForm((p) => ({ ...p, leadBrideId: e.target.value }))}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
                  >
                    {castablePages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.category === 'movie-character' ? p.subtitle : p.numberLabel})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#8B949E] mb-1">Hollywood Destination</label>
                  <select
                    value={builderForm.destination}
                    onChange={(e) => setBuilderForm((p) => ({ ...p, destination: e.target.value }))}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
                  >
                    {HOLLYWOOD_DESTINATIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#8B949E] mb-1">Genre &amp; Tone</label>
                  <select
                    value={builderForm.genreVibe}
                    onChange={(e) => setBuilderForm((p) => ({ ...p, genreVibe: e.target.value }))}
                    className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
                  >
                    {HOLLYWOOD_VIBES.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#8B949E] mb-1">Plot Twist / Chaos Catalyst</label>
                <select
                  value={builderForm.chaosTwist}
                  onChange={(e) => setBuilderForm((p) => ({ ...p, chaosTwist: e.target.value }))}
                  className="w-full bg-[#0D1117] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
                >
                  {HOLLYWOOD_TWISTS.map((tw) => (
                    <option key={tw} value={tw}>
                      {tw}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#C9D1D9]">
                  Select Bridesquad Co-Stars ({builderForm.castIds.length}/6 selected across 60 Wifey Pages)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5 max-h-44 overflow-y-auto p-2 bg-[#0D1117] border border-[#30363D] rounded-xl">
                  {castablePages.map((p) => {
                    const isLead = builderForm.leadBrideId === p.id;
                    const isCast = builderForm.castIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={isLead}
                        onClick={() => toggleCastMember(p.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-left truncate cursor-pointer border ${
                          isLead
                            ? 'bg-amber-600/30 border-amber-400 text-amber-200'
                            : isCast
                            ? 'bg-rose-600 border-rose-400 text-white'
                            : 'bg-[#161B22] border-[#30363D] text-[#9BA3B0] hover:text-white'
                        }`}
                      >
                        {isLead ? `★ ${p.name}` : p.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBuilder(false)}
                  className="px-4 py-2 rounded-lg border border-[#30363D] text-xs font-semibold text-[#C9D1D9] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyAction === 'generate-script'}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Clapperboard className="w-3.5 h-3.5" />
                  <span>{busyAction === 'generate-script' ? 'Writing Screenplay...' : 'Generate Hollywood Script App'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Active Screenplay Stage */}
          {activeScript && (
            <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6 space-y-6">
              {/* Movie Script Title Sheet */}
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-[#30363D] pb-5">
                <div className="space-y-2 max-w-3xl">
                  <p className="text-xs font-mono text-amber-300">
                    {activeScript.rating} · {activeScript.destination} · {activeScript.genreVibe} ·{' '}
                    <span className="tabular-nums">{activeScript.runtimePages} pages</span>
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                    {activeScript.title}
                  </h2>
                  <p className="text-sm font-serif italic text-[#D0D7DE]">{activeScript.tagline}</p>
                  <p className="text-xs text-[#9BA3B0] leading-relaxed">{activeScript.logline}</p>
                  <p className="text-xs text-[#C9D1D9]">
                    <span className="text-[#8B949E]">Starring:</span>{' '}
                    <strong className="text-white">{activeScript.leadBrideName}</strong>, {activeScript.castNames.join(', ')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowAddScene((v) => !v)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Scene</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyText(activeScript.id, formatFountainText(activeScript))}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0D1117] hover:bg-[#21262D] border border-[#30363D] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copiedId === activeScript.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === activeScript.id ? 'Copied' : 'Copy Script'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadFountain(activeScript)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0D1117] hover:bg-[#21262D] border border-[#30363D] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export .fountain</span>
                  </button>

                  <button
                    type="button"
                    disabled={busyAction === `pin-${activeScript.id}`}
                    onClick={() => void handlePinToIpfs(activeScript.id, 'script', activeScript.title)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{pinnedCids[activeScript.id] || activeScript.ipfsCid ? 'Re-Pin IPFS' : 'Pin to IPFS'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={busyAction === `fs-${activeScript.id}`}
                    onClick={() => void handleSyncToFirestore(activeScript)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#21262D] hover:bg-[#30363D] border border-[#30363D] text-cyan-300 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Database className="w-3.5 h-3.5" />
                    <span>{busyAction === `fs-${activeScript.id}` ? 'Syncing...' : 'Save to Firestore'}</span>
                  </button>
                </div>
              </div>

              {/* Append Scene Form */}
              {showAddScene && (
                <form onSubmit={handleAppendScene} className="bg-[#0D1117] border border-[#30363D] rounded-xl p-4 space-y-3">
                  <h3 className="text-sm font-bold text-white">Append New Hollywood Scene</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={sceneDraft.slugline}
                      onChange={(e) => setSceneDraft((p) => ({ ...p, slugline: e.target.value.toUpperCase() }))}
                      placeholder="EXT. CHATEAU MARMONT POOL - NIGHT"
                      className="md:col-span-2 bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono"
                    />
                    <select
                      value={sceneDraft.timeOfDay}
                      onChange={(e) => setSceneDraft((p) => ({ ...p, timeOfDay: e.target.value as HollywoodScene['timeOfDay'] }))}
                      className="bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono"
                    >
                      <option value="GOLDEN HOUR">GOLDEN HOUR</option>
                      <option value="DAY">DAY</option>
                      <option value="SUNSET">SUNSET</option>
                      <option value="NIGHT">NIGHT</option>
                      <option value="DAWN">DAWN</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    value={sceneDraft.needleDrop}
                    onChange={(e) => setSceneDraft((p) => ({ ...p, needleDrop: e.target.value }))}
                    placeholder="♪ MUSIC CUE: ..."
                    className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-amber-300 font-mono"
                  />
                  <textarea
                    required
                    rows={2}
                    value={sceneDraft.action}
                    onChange={(e) => setSceneDraft((p) => ({ ...p, action: e.target.value }))}
                    placeholder="Describe camera movement, wardrobe, and comedic stage action..."
                    className="w-full bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
                  />
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={sceneDraft.speaker}
                      onChange={(e) => setSceneDraft((p) => ({ ...p, speaker: e.target.value }))}
                      placeholder="Character speaking"
                      className="bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white font-mono uppercase"
                    />
                    <input
                      type="text"
                      value={sceneDraft.dialogueLine}
                      onChange={(e) => setSceneDraft((p) => ({ ...p, dialogueLine: e.target.value }))}
                      placeholder="Opening dialogue line for this scene..."
                      className="md:col-span-2 bg-[#161B22] border border-[#30363D] rounded-lg px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddScene(false)}
                      className="px-3 py-1.5 rounded-lg border border-[#30363D] text-xs text-[#8B949E] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busyAction === 'add-scene' || !sceneDraft.action.trim()}
                      className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      {busyAction === 'add-scene' ? 'Saving...' : 'Save Scene to Script'}
                    </button>
                  </div>
                </form>
              )}

              {/* Speaker Spotlight Filter + Table Read Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-[#8B949E] mr-1">Spotlight Character:</span>
                  <button
                    type="button"
                    onClick={() => setHighlightSpeaker('')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      highlightSpeaker === '' ? 'bg-[#21262D] text-white font-semibold' : 'text-[#8B949E] hover:text-white'
                    }`}
                  >
                    All Cast
                  </button>
                  {[activeScript.leadBrideName, ...activeScript.castNames].map((castName) => {
                    const upper = castName.toUpperCase();
                    return (
                      <button
                        key={castName}
                        type="button"
                        onClick={() => setHighlightSpeaker(highlightSpeaker === upper ? '' : upper)}
                        className={`px-2.5 py-1 rounded-md cursor-pointer whitespace-nowrap ${
                          highlightSpeaker === upper
                            ? 'bg-amber-600 text-white font-semibold'
                            : 'text-[#C9D1D9] hover:text-white bg-[#0D1117] border border-[#30363D]'
                        }`}
                      >
                        {castName}
                      </button>
                    );
                  })}
                </div>

                {tableReadMode && (
                  <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                    <button
                      type="button"
                      disabled={activeSceneIdx <= 0}
                      onClick={() => setActiveSceneIdx((i) => Math.max(0, i - 1))}
                      className="px-2.5 py-1 rounded-md bg-[#0D1117] border border-[#30363D] disabled:opacity-40 cursor-pointer"
                    >
                      Prev Scene
                    </button>
                    <span>
                      Scene {activeSceneIdx + 1} / {activeScript.scenes.length}
                    </span>
                    <button
                      type="button"
                      disabled={activeSceneIdx >= activeScript.scenes.length - 1}
                      onClick={() => setActiveSceneIdx((i) => Math.min(activeScript.scenes.length - 1, i + 1))}
                      className="px-2.5 py-1 rounded-md bg-[#0D1117] border border-[#30363D] disabled:opacity-40 cursor-pointer"
                    >
                      Next Scene
                    </button>
                  </div>
                )}
              </div>

              {/* Screenplay Manuscript Pages */}
              <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-6 sm:p-10 space-y-10 font-mono text-[13px] leading-relaxed">
                <p className="text-xs text-[#8B949E] uppercase tracking-wider">FADE IN:</p>

                {displayedScenes.map((scene) => (
                  <div key={scene.id} className="space-y-5 border-b border-[#21262D] last:border-b-0 pb-8 last:pb-0">
                    <div className="space-y-1">
                      <p className="text-xs text-amber-300 tabular-nums">
                        SCENE {scene.sceneNumber} · {scene.location} · {scene.timeOfDay}
                      </p>
                      <h3 className="text-sm sm:text-base font-bold text-white uppercase tracking-wide">
                        {scene.slugline}
                      </h3>
                      <p className="text-xs text-cyan-300 italic">{scene.needleDrop}</p>
                    </div>

                    <p className="text-[#D0D7DE] max-w-3xl">{scene.action}</p>

                    <div className="space-y-5 max-w-xl mx-auto">
                      {scene.dialogue.map((dlg, idx) => {
                        const isDimmed = highlightSpeaker !== '' && dlg.character.toUpperCase() !== highlightSpeaker;
                        return (
                          <div
                            key={idx}
                            className={`space-y-1 transition-opacity ${isDimmed ? 'opacity-30' : 'opacity-100'}`}
                          >
                            <p className="text-center font-bold text-white tracking-wider">{dlg.character}</p>
                            {dlg.parenthetical && (
                              <p className="text-center text-xs text-[#8B949E]">({dlg.parenthetical})</p>
                            )}
                            <p className="text-[#E6EDF3] text-left sm:px-6">{dlg.line}</p>
                          </div>
                        );
                      })}
                    </div>

                    <p className="text-right text-xs font-bold text-[#8B949E] uppercase">{scene.transition}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: CAST LINEUP & SOUNDTRACK CUE BOARD */}
      {section === 'soundtrack' && activeScript && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-[#161B22] border border-[#30363D] rounded-xl p-6 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-mono text-amber-300">Musical &amp; Needle-Drop Cue Sheet</p>
              <h2 className="font-display text-2xl font-semibold text-white">{activeScript.title}</h2>
            </div>

            <div className="space-y-3">
              {activeScript.soundtrack.map((track, i) => (
                <div key={i} className="bg-[#0D1117] border border-[#30363D] rounded-lg p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-mono text-[#8B949E] tabular-nums">
                      Scene {track.sceneNumber} · {track.mood}
                    </p>
                    <p className="text-sm font-semibold text-white mt-0.5">{track.track}</p>
                    <p className="text-xs text-[#9BA3B0]">{track.cue}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSection('scripts');
                      setTableReadMode(true);
                      setActiveSceneIdx(Math.max(0, track.sceneNumber - 1));
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#21262D] hover:bg-[#30363D] text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Jump to Scene
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#161B22] border border-[#30363D] rounded-xl p-6 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-mono text-rose-400">Starring Ensemble · Linked Wifey Pages</p>
              <h2 className="font-display text-2xl font-semibold text-white">Bridesquad &amp; Cast Call Sheet</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[activeScript.leadBrideId, ...activeScript.castIds].map((cid, index) => {
                const matched = pages.find((p) => p.id === cid);
                if (!matched) return null;
                return (
                  <div key={cid} className="bg-[#0D1117] border border-[#30363D] rounded-lg p-4 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-mono text-amber-300">
                        {index === 0 ? 'Lead Bride' : 'Bridesquad'} · {matched.numberLabel}
                      </p>
                      <h3 className="font-display text-xl font-semibold text-white mt-0.5">{matched.name}</h3>
                      <p className="text-xs text-[#8B949E] mt-1 line-clamp-2">{matched.excerpt}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPageId(matched.id);
                        setSection('pages');
                      }}
                      className="text-left text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                    >
                      Open Wifey Letter →
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WifeyHollywoodHub;
