import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Download } from 'lucide-react';
import { ALL_CHAPTERS, ALL_SCENES } from '../data';
import { exportScreenplayOnly } from '../utils/exportMarkdown';

interface ScreenplayViewProps {
  onOpenChapter: (chapterId: string) => void;
}

export function ScreenplayView({ onOpenChapter }: ScreenplayViewProps) {
  const [actFilter, setActFilter] = useState<'all' | '1' | '2' | '3'>('all');
  const [settingFilter, setSettingFilter] = useState<'all' | 'INT' | 'EXT'>('all');
  const [factionFilter, setFactionFilter] = useState<string>('all');
  const [expandedSceneId, setExpandedSceneId] = useState<string>(ALL_SCENES[0].id);

  const uniqueFactions = useMemo(() => {
    const set = new Set<string>();
    for (const sc of ALL_SCENES) {
      for (const f of sc.factions) set.add(f);
    }
    return Array.from(set).sort();
  }, []);

  const filteredScenes = useMemo(() => {
    return ALL_SCENES.filter((sc) => {
      if (actFilter !== 'all' && String(sc.act) !== actFilter) return false;
      if (settingFilter !== 'all' && sc.setting !== settingFilter) return false;
      if (factionFilter !== 'all' && !sc.factions.includes(factionFilter)) return false;
      return true;
    });
  }, [actFilter, settingFilter, factionFilter]);

  const filteredRuntime = filteredScenes.reduce((sum, s) => sum + s.runtimeMin, 0);

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-10 md:py-14 space-y-10">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-paper-border dark:border-obsidian-border pb-8">
        <div className="space-y-3 max-w-3xl">
          <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted tabular-nums">
            Master Screenplay Outline · {filteredScenes.length} Scenes Selected · Est. {filteredRuntime} min
          </p>
          <h1
            className="font-display font-medium text-paper-ink dark:text-obsidian-ink editorial-balance leading-[1.06]"
            style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
          >
            Betterment of Humanity — Script Breakdown
          </h1>
          <p className="text-[15.5px] leading-relaxed text-paper-muted dark:text-obsidian-muted">
            Three-act theatrical adaptation outline pairing each dissertation chapter with sluglines, camera and acoustic
            direction, dramatic beats, and formatted script excerpts.
          </p>
        </div>

        <button
          type="button"
          onClick={exportScreenplayOnly}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-paper-ink text-paper hover:bg-bronze dark:bg-obsidian-ink dark:text-obsidian dark:hover:bg-brass transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Download Screenplay</span>
        </button>
      </header>

      {/* Clean interactive segmented controls (functional filters) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Filter by Act"
            className="inline-flex items-center p-1 bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border"
          >
            {(['all', '1', '2', '3'] as const).map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setActFilter(val)}
                className={`px-3 py-1.5 text-xs font-mono whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  actFilter === val
                    ? 'bg-paper dark:bg-obsidian text-paper-ink dark:text-obsidian-ink font-medium'
                    : 'text-paper-muted dark:text-obsidian-muted hover:text-paper-ink dark:hover:text-obsidian-ink'
                }`}
              >
                {val === 'all' ? 'All Acts' : `Act ${val}`}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Filter by Setting"
            className="inline-flex items-center p-1 bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border"
          >
            {(['all', 'INT', 'EXT'] as const).map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setSettingFilter(val)}
                className={`px-3 py-1.5 text-xs font-mono whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  settingFilter === val
                    ? 'bg-paper dark:bg-obsidian text-paper-ink dark:text-obsidian-ink font-medium'
                    : 'text-paper-muted dark:text-obsidian-muted hover:text-paper-ink dark:hover:text-obsidian-ink'
                }`}
              >
                {val === 'all' ? 'INT & EXT' : val}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="faction-select" className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">
            Order
          </label>
          <select
            id="faction-select"
            value={factionFilter}
            onChange={(e) => setFactionFilter(e.target.value)}
            className="px-3 py-2 text-xs font-mono bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink focus:outline-none focus:border-bronze dark:focus:border-brass cursor-pointer"
          >
            <option value="all">All Factions</option>
            {uniqueFactions.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Scene Matrix */}
      {filteredScenes.length === 0 ? (
        <div className="py-16 text-center border-y border-paper-border dark:border-obsidian-border space-y-3">
          <p className="font-display text-2xl text-paper-ink dark:text-obsidian-ink">No matching scenes</p>
          <p className="text-sm text-paper-muted dark:text-obsidian-muted">
            Adjust the act, interior/exterior, or faction filter to inspect screenplay excerpts.
          </p>
          <button
            type="button"
            onClick={() => {
              setActFilter('all');
              setSettingFilter('all');
              setFactionFilter('all');
            }}
            className="mt-2 px-4 py-2 text-xs font-medium border border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink hover:border-bronze cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-paper-border dark:divide-obsidian-border border-y border-paper-border dark:border-obsidian-border">
          {filteredScenes.map((scene) => {
            const isOpen = expandedSceneId === scene.id;
            const parentChapter = ALL_CHAPTERS.find((c) => c.id === scene.chapterId);

            return (
              <div key={scene.id} className="transition-colors">
                <button
                  type="button"
                  onClick={() => setExpandedSceneId(isOpen ? '' : scene.id)}
                  aria-expanded={isOpen}
                  className="w-full py-5 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline text-left hover:bg-paper-surface/60 dark:hover:bg-obsidian-surface/60 px-2 transition-colors cursor-pointer"
                >
                  <span className="md:col-span-1 font-mono text-xs text-bronze dark:text-brass tabular-nums">
                    Sc. {scene.sceneNumber}
                  </span>
                  <div className="md:col-span-6 space-y-1">
                    <p className="font-mono text-sm font-medium text-paper-ink dark:text-obsidian-ink">
                      {scene.slugline}
                    </p>
                    <p className="text-sm text-paper-muted dark:text-obsidian-muted">{scene.beatSummary}</p>
                  </div>
                  <span className="md:col-span-3 text-xs text-paper-muted dark:text-obsidian-muted">
                    {scene.factions.slice(0, 2).join(' · ')}
                  </span>
                  <div className="md:col-span-2 flex items-center md:justify-end gap-3 font-mono text-xs text-paper-muted dark:text-obsidian-muted tabular-nums">
                    <span>{scene.runtimeMin} min</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-paper-ink dark:text-obsidian-ink" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="bg-paper-surface dark:bg-obsidian-surface px-4 py-6 md:px-8 md:py-8 border-t border-paper-border/60 dark:border-obsidian-border/60 space-y-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-4 text-xs text-paper-muted dark:text-obsidian-muted pb-3 border-b border-paper-border dark:border-obsidian-border">
                      <span>
                        <strong className="font-mono text-paper-ink dark:text-obsidian-ink">Camera &amp; Sound:</strong>{' '}
                        {scene.cameraAndSound}
                      </span>
                      {parentChapter && (
                        <button
                          type="button"
                          onClick={() => onOpenChapter(parentChapter.id)}
                          className="font-mono text-bronze dark:text-brass hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Read Chapter {parentChapter.roman}: {parentChapter.title}
                        </button>
                      )}
                    </div>

                    <div className="font-mono text-[13.5px] leading-[1.7] text-paper-ink dark:text-obsidian-ink space-y-3.5 max-w-[66ch] mx-auto">
                      {scene.elements.map((el, i) => {
                        if (el.type === 'action') return <p key={i}>{el.text}</p>;
                        if (el.type === 'character') {
                          return (
                            <div key={i} className="pt-2 pl-[18%] md:pl-[26%]">
                              <p className="font-medium tracking-wide">{el.name}</p>
                              {el.parenthetical && (
                                <p className="text-xs italic text-paper-muted dark:text-obsidian-muted -ml-3">
                                  ({el.parenthetical})
                                </p>
                              )}
                            </div>
                          );
                        }
                        if (el.type === 'dialogue') {
                          return (
                            <p key={i} className="pl-[8%] pr-[8%] md:pl-[14%] md:pr-[14%]">
                              {el.text}
                            </p>
                          );
                        }
                        if (el.type === 'transition') {
                          return (
                            <p
                              key={i}
                              className="text-right text-xs text-paper-muted dark:text-obsidian-muted pt-2 tracking-wider"
                            >
                              {el.text}
                            </p>
                          );
                        }
                        return (
                          <p
                            key={i}
                            className="text-xs text-bronze dark:text-brass border-y border-paper-border dark:border-obsidian-border py-2"
                          >
                            {el.text}
                          </p>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
