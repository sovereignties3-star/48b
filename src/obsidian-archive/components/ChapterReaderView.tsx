import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, Minus, Plus, Trash2 } from 'lucide-react';
import { ARCHIVAL_PLATES } from '../assets';
import { ALL_CHAPTERS } from '../data';
import type { ReaderAnnotation, ScreenplayScene } from '../types';
import { ArchivalImage } from './ArchivalImage';

interface ChapterReaderViewProps {
  chapterId: string;
  onSelectChapter: (chapterId: string) => void;
  bookmarks: string[];
  onToggleBookmark: (chapterId: string) => void;
  annotations: ReaderAnnotation[];
  onAddAnnotation: (chapterId: string, text: string) => void;
  onDeleteAnnotation: (id: string) => void;
  onOpenFactions: () => void;
}

function renderParagraphWithFootnotes(
  text: string,
  activeFootnote: number | null,
  onSelectFootnote: (marker: number) => void
) {
  const parts = text.split(/(\[\d+\])/g);
  return parts.map((part, idx) => {
    const match = part.match(/^\[(\d+)\]$/);
    if (!match) return <span key={idx}>{part}</span>;
    const marker = Number(match[1]);
    const isActive = activeFootnote === marker;
    return (
      <sup key={idx} className="ml-0.5 mr-0.5">
        <button
          type="button"
          onClick={() => onSelectFootnote(marker)}
          aria-label={`Read footnote ${marker}`}
          className={`font-mono text-[11px] leading-none px-1 py-0.5 transition-colors cursor-pointer ${
            isActive
              ? 'bg-bronze text-paper dark:bg-brass dark:text-obsidian'
              : 'text-bronze dark:text-brass hover:underline'
          }`}
        >
          {marker}
        </button>
      </sup>
    );
  });
}

function ScreenplayExcerptBlock({ scene }: { scene: ScreenplayScene }) {
  return (
    <div className="bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border p-5 md:p-8 space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-paper-border dark:border-obsidian-border">
        <div className="font-mono text-xs text-paper-ink dark:text-obsidian-ink font-medium">
          Scene {scene.sceneNumber} · {scene.slugline}
        </div>
        <div className="font-mono text-xs text-paper-muted dark:text-obsidian-muted tabular-nums">
          Act {scene.act} · Est. {scene.runtimeMin} min
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-paper-muted dark:text-obsidian-muted pb-3 border-b border-paper-border/60 dark:border-obsidian-border/60">
        <p>
          <span className="font-mono text-paper-ink dark:text-obsidian-ink">Dramatic Beat:</span> {scene.beatSummary}
        </p>
        <p>
          <span className="font-mono text-paper-ink dark:text-obsidian-ink">Camera &amp; Sound:</span>{' '}
          {scene.cameraAndSound}
        </p>
      </div>

      <div className="font-mono text-[13.5px] leading-[1.68] text-paper-ink dark:text-obsidian-ink space-y-3.5 max-w-[66ch] mx-auto pt-1">
        {scene.elements.map((el, i) => {
          if (el.type === 'action') {
            return <p key={i} className="text-paper-ink/90 dark:text-obsidian-ink/90">{el.text}</p>;
          }
          if (el.type === 'character') {
            return (
              <div key={i} className="pt-2 pl-[18%] md:pl-[26%]">
                <p className="font-medium tracking-wide">{el.name}</p>
                {el.parenthetical && (
                  <p className="text-xs italic text-paper-muted dark:text-obsidian-muted -ml-3">({el.parenthetical})</p>
                )}
              </div>
            );
          }
          if (el.type === 'dialogue') {
            return (
              <p key={i} className="pl-[8%] pr-[8%] md:pl-[14%] md:pr-[14%] text-paper-ink dark:text-obsidian-ink">
                {el.text}
              </p>
            );
          }
          if (el.type === 'transition') {
            return (
              <p key={i} className="text-right text-xs text-paper-muted dark:text-obsidian-muted pt-2 tracking-wider">
                {el.text}
              </p>
            );
          }
          return (
            <p
              key={i}
              className="text-xs text-bronze dark:text-brass border-y border-paper-border/70 dark:border-obsidian-border/70 py-2"
            >
              {el.text}
            </p>
          );
        })}
      </div>
    </div>
  );
}

export function ChapterReaderView({
  chapterId,
  onSelectChapter,
  bookmarks,
  onToggleBookmark,
  annotations,
  onAddAnnotation,
  onDeleteAnnotation,
  onOpenFactions,
}: ChapterReaderViewProps) {
  const [fontScale, setFontScale] = useState<'normal' | 'large' | 'xlarge'>('normal');
  const [activeFootnote, setActiveFootnote] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const chapterIndex = Math.max(
    0,
    ALL_CHAPTERS.findIndex((c) => c.id === chapterId)
  );
  const chapter = ALL_CHAPTERS[chapterIndex];
  const prevChapter = chapterIndex > 0 ? ALL_CHAPTERS[chapterIndex - 1] : null;
  const nextChapter = chapterIndex < ALL_CHAPTERS.length - 1 ? ALL_CHAPTERS[chapterIndex + 1] : null;
  const isBookmarked = bookmarks.includes(chapter.id);

  const chapterNotes = useMemo(
    () => annotations.filter((a) => a.chapterId === chapter.id),
    [annotations, chapter.id]
  );

  const bodySizeClass =
    fontScale === 'xlarge'
      ? 'text-[19px] leading-[1.86]'
      : fontScale === 'large'
        ? 'text-[17.5px] leading-[1.84]'
        : 'text-[16px] leading-[1.8]';

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteDraft.trim();
    if (!trimmed) return;
    onAddAnnotation(chapter.id, trimmed);
    setNoteDraft('');
  };

  const switchChapter = (id: string) => {
    setActiveFootnote(null);
    onSelectChapter(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-8 md:py-12 space-y-10">
      {/* Chapter Horizontal Selector Rail */}
      <div className="border-b border-paper-border dark:border-obsidian-border pb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {ALL_CHAPTERS.map((ch) => {
            const active = ch.id === chapter.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => switchChapter(ch.id)}
                className={`px-3 py-1.5 text-xs font-mono whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-paper-ink text-paper dark:bg-obsidian-ink dark:text-obsidian'
                    : 'text-paper-muted dark:text-obsidian-muted hover:text-paper-ink dark:hover:text-obsidian-ink hover:bg-paper-surface dark:hover:bg-obsidian-surface'
                }`}
              >
                Ch. {ch.roman}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="inline-flex items-center border border-paper-border dark:border-obsidian-border">
            <button
              type="button"
              onClick={() => setFontScale((s) => (s === 'xlarge' ? 'large' : 'normal'))}
              disabled={fontScale === 'normal'}
              aria-label="Decrease reading font size"
              className="px-2.5 py-1.5 text-paper-muted hover:text-paper-ink disabled:opacity-35 dark:text-obsidian-muted dark:hover:text-obsidian-ink cursor-pointer disabled:cursor-not-allowed"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-mono text-paper-muted dark:text-obsidian-muted border-x border-paper-border dark:border-obsidian-border">
              Type
            </span>
            <button
              type="button"
              onClick={() => setFontScale((s) => (s === 'normal' ? 'large' : 'xlarge'))}
              disabled={fontScale === 'xlarge'}
              aria-label="Increase reading font size"
              className="px-2.5 py-1.5 text-paper-muted hover:text-paper-ink disabled:opacity-35 dark:text-obsidian-muted dark:hover:text-obsidian-ink cursor-pointer disabled:cursor-not-allowed"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onToggleBookmark(chapter.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isBookmarked
                ? 'border-bronze text-bronze dark:border-brass dark:text-brass bg-bronze/5 dark:bg-brass/10'
                : 'border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink hover:border-bronze dark:hover:border-brass'
            }`}
          >
            {isBookmarked ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
            <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
          </button>
        </div>
      </div>

      {/* Chapter Title Header */}
      <header className="space-y-4 max-w-4xl">
        <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted tabular-nums">
          Act {chapter.act}: {chapter.actTitle} · Chapter {chapter.roman} · {chapter.accession} · {chapter.epoch} ·{' '}
          {chapter.readingMinutes} min read
        </p>
        <h1
          className="font-display font-medium text-paper-ink dark:text-obsidian-ink editorial-balance leading-[1.06]"
          style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)' }}
        >
          {chapter.title}
        </h1>
        <p className="font-display italic text-xl md:text-2xl text-bronze dark:text-brass">{chapter.subtitle}</p>
        <p className="text-sm text-paper-muted dark:text-obsidian-muted pt-1">
          Setting: {chapter.location} · Participating Orders: {chapter.factions.join(' · ')}
        </p>
      </header>

      {/* Asymmetric 70/30 Editorial Reading Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start pt-4 border-t border-paper-border dark:border-obsidian-border">
        {/* Main Essay & Screenplay Column (70%) */}
        <article className="lg:col-span-8 space-y-10 min-w-0">
          <div className="space-y-6 max-w-[68ch]">
            <p className="text-sm italic text-paper-muted dark:text-obsidian-muted leading-relaxed pb-4 border-b border-paper-border/60 dark:border-obsidian-border/60">
              Abstract — {chapter.abstract}
            </p>

            {chapter.paragraphs.map((para, index) => (
              <p
                key={index}
                className={`${bodySizeClass} text-paper-ink dark:text-obsidian-ink ${index === 0 ? 'drop-cap' : ''}`}
              >
                {renderParagraphWithFootnotes(para, activeFootnote, setActiveFootnote)}
              </p>
            ))}
          </div>

          {/* Hairline-framed pull quote (zero left accent bar) */}
          <blockquote className="py-7 border-y border-paper-border dark:border-obsidian-border max-w-[68ch]">
            <p className="font-display italic text-2xl md:text-[28px] leading-snug text-paper-ink dark:text-obsidian-ink">
              “{chapter.pullQuote.text}”
            </p>
            <footer className="mt-3 font-mono text-xs text-paper-muted dark:text-obsidian-muted">
              {chapter.pullQuote.attribution}
            </footer>
          </blockquote>

          {/* Archival Plate */}
          <ArchivalImage plate={ARCHIVAL_PLATES[chapter.plateId]} className="max-w-3xl" />

          {/* Systems & Myth Structural Cross-Reference */}
          <section className="space-y-5 pt-6 border-t border-paper-border dark:border-obsidian-border">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-2xl md:text-3xl font-medium text-paper-ink dark:text-obsidian-ink">
                Interdisciplinary Structural Analysis
              </h2>
              <button
                type="button"
                onClick={onOpenFactions}
                className="text-xs font-mono text-bronze dark:text-brass hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                View Codex
              </button>
            </div>

            <dl className="divide-y divide-paper-border dark:divide-obsidian-border border-y border-paper-border dark:border-obsidian-border">
              <div className="py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6">
                <dt className="md:col-span-4 font-mono text-xs text-lapis dark:text-brass">
                  Distributed Systems Principle
                </dt>
                <dd className="md:col-span-8 space-y-1">
                  <p className="font-medium text-paper-ink dark:text-obsidian-ink">
                    {chapter.crossRef.systemsPrinciple}
                  </p>
                  <p className="text-sm text-paper-muted dark:text-obsidian-muted leading-relaxed">
                    {chapter.crossRef.systemsAnalysis}
                  </p>
                </dd>
              </div>
              <div className="py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6">
                <dt className="md:col-span-4 font-mono text-xs text-bronze dark:text-brass">
                  Comparative Mythic Motif
                </dt>
                <dd className="md:col-span-8 space-y-1">
                  <p className="font-medium text-paper-ink dark:text-obsidian-ink">{chapter.crossRef.mythicMotif}</p>
                  <p className="text-sm text-paper-muted dark:text-obsidian-muted leading-relaxed">
                    {chapter.crossRef.mythicAnalysis}
                  </p>
                </dd>
              </div>
              <div className="py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6">
                <dt className="md:col-span-4 font-mono text-xs text-paper-muted dark:text-obsidian-muted">
                  Historical Analogue
                </dt>
                <dd className="md:col-span-8 text-sm text-paper-ink dark:text-obsidian-ink">
                  {chapter.crossRef.historicalAnalogue}
                </dd>
              </div>
            </dl>
          </section>

          {/* Embedded Screenplay Sequences */}
          <section className="space-y-6 pt-6 border-t border-paper-border dark:border-obsidian-border">
            <div className="space-y-1">
              <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">
                Screenplay Adaptation · Chapter {chapter.roman}
              </p>
              <h2 className="font-display text-2xl md:text-3xl font-medium text-paper-ink dark:text-obsidian-ink">
                Key Scenes &amp; Script Excerpts
              </h2>
            </div>

            <div className="space-y-6">
              {chapter.scenes.map((scene) => (
                <ScreenplayExcerptBlock key={scene.id} scene={scene} />
              ))}
            </div>
          </section>
        </article>

        {/* Right Margin Rail: Footnotes & Personal Marginalia (30%) */}
        <aside className="lg:col-span-4 space-y-10 lg:sticky lg:top-24">
          <section className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-paper-border dark:border-obsidian-border pb-2">
              <h3 className="font-display text-xl font-medium text-paper-ink dark:text-obsidian-ink">
                Margin Notes &amp; Citations
              </h3>
              {activeFootnote !== null && (
                <button
                  type="button"
                  onClick={() => setActiveFootnote(null)}
                  className="text-xs font-mono text-paper-muted dark:text-obsidian-muted hover:text-paper-ink cursor-pointer"
                >
                  Clear Focus
                </button>
              )}
            </div>

            <ol className="space-y-4 list-none p-0 m-0">
              {chapter.footnotes.map((fn) => {
                const isFocused = activeFootnote === fn.marker;
                return (
                  <li
                    key={fn.id}
                    onClick={() => setActiveFootnote(fn.marker)}
                    className={`p-3.5 border transition-colors cursor-pointer space-y-1.5 ${
                      isFocused
                        ? 'bg-paper-surface dark:bg-obsidian-surface border-bronze dark:border-brass'
                        : 'border-transparent hover:border-paper-border dark:hover:border-obsidian-border'
                    }`}
                  >
                    <p className="font-mono text-[11px] text-bronze dark:text-brass tabular-nums">
                      Note {fn.marker} · {fn.discipline}
                    </p>
                    <p className="text-xs leading-relaxed text-paper-ink dark:text-obsidian-ink">{fn.citation}</p>
                    <p className="text-xs italic leading-relaxed text-paper-muted dark:text-obsidian-muted">{fn.note}</p>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Local Scholar Marginalia */}
          <section className="space-y-4 pt-6 border-t border-paper-border dark:border-obsidian-border">
            <h3 className="font-display text-xl font-medium text-paper-ink dark:text-obsidian-ink">
              Personal Marginalia
            </h3>
            <p className="text-xs text-paper-muted dark:text-obsidian-muted leading-relaxed">
              Record private commentary for this chapter. Notes remain stored locally in your browser.
            </p>

            <form onSubmit={handleSaveNote} className="space-y-2.5">
              <label htmlFor="marginalia-input" className="sr-only">
                Add a margin note
              </label>
              <textarea
                id="marginalia-input"
                rows={3}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Write an analytical note or scene observation..."
                className="w-full p-3 text-sm bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink placeholder:text-paper-muted/70 dark:placeholder:text-obsidian-muted/70 focus:outline-none focus:border-bronze dark:focus:border-brass resize-y"
              />
              <button
                type="submit"
                disabled={!noteDraft.trim()}
                className="w-full py-2 px-4 text-xs font-medium bg-paper-ink text-paper hover:bg-bronze disabled:opacity-40 dark:bg-obsidian-ink dark:text-obsidian dark:hover:bg-brass transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                Save Margin Note
              </button>
            </form>

            {chapterNotes.length > 0 && (
              <ul className="divide-y divide-paper-border dark:divide-obsidian-border border-t border-paper-border dark:border-obsidian-border pt-1">
                {chapterNotes.map((note) => (
                  <li key={note.id} className="py-3 space-y-1.5">
                    <p className="text-sm text-paper-ink dark:text-obsidian-ink leading-relaxed">{note.text}</p>
                    <div className="flex items-center justify-between text-xs text-paper-muted dark:text-obsidian-muted">
                      <span className="font-mono tabular-nums">
                        {new Date(note.createdAt).toLocaleDateString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteAnnotation(note.id)}
                        aria-label="Delete margin note"
                        className="inline-flex items-center gap-1 hover:text-bronze dark:hover:text-brass cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>

      {/* Previous / Next Chapter Navigation */}
      <nav
        aria-label="Chapter pagination"
        className="pt-8 border-t border-paper-border dark:border-obsidian-border grid grid-cols-1 sm:grid-cols-2 gap-6"
      >
        {prevChapter ? (
          <button
            type="button"
            onClick={() => switchChapter(prevChapter.id)}
            className="text-left group space-y-1 cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-paper-muted dark:text-obsidian-muted">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous · Chapter {prevChapter.roman}</span>
            </span>
            <p className="font-display text-2xl font-medium text-paper-ink dark:text-obsidian-ink group-hover:text-bronze dark:group-hover:text-brass transition-colors">
              {prevChapter.title}
            </p>
          </button>
        ) : (
          <div />
        )}

        {nextChapter ? (
          <button
            type="button"
            onClick={() => switchChapter(nextChapter.id)}
            className="sm:text-right group space-y-1 cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-paper-muted dark:text-obsidian-muted">
              <span>Next · Chapter {nextChapter.roman}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
            <p className="font-display text-2xl font-medium text-paper-ink dark:text-obsidian-ink group-hover:text-bronze dark:group-hover:text-brass transition-colors">
              {nextChapter.title}
            </p>
          </button>
        ) : (
          <div />
        )}
      </nav>
    </div>
  );
}
