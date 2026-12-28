import { useState } from 'react';
import { Download, Moon, Sun, Trash2 } from 'lucide-react';
import { ALL_CHAPTERS, BIBLIOGRAPHY_ENTRIES, GLOSSARY_ENTRIES } from '../data';
import type { ReaderAnnotation } from '../types';
import { exportFullManuscript, exportScreenplayOnly } from '../utils/exportMarkdown';

interface ColophonViewProps {
  isDark: boolean;
  onToggleTheme: () => void;
  bookmarks: string[];
  onToggleBookmark: (chapterId: string) => void;
  annotations: ReaderAnnotation[];
  onDeleteAnnotation: (id: string) => void;
  onOpenChapter: (chapterId: string) => void;
}

export function ColophonView({
  isDark,
  onToggleTheme,
  bookmarks,
  onToggleBookmark,
  annotations,
  onDeleteAnnotation,
  onOpenChapter,
}: ColophonViewProps) {
  const [glossaryFilter, setGlossaryFilter] = useState<string>('all');

  const filteredGlossary =
    glossaryFilter === 'all'
      ? GLOSSARY_ENTRIES
      : GLOSSARY_ENTRIES.filter((g) => g.category === glossaryFilter);

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-10 md:py-14 space-y-16">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-paper-border dark:border-obsidian-border pb-8">
        <div className="space-y-3 max-w-3xl">
          <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">
            Scholarly Apparatus &amp; Reader Folio
          </p>
          <h1
            className="font-display font-medium text-paper-ink dark:text-obsidian-ink editorial-balance leading-[1.06]"
            style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
          >
            Colophon, Bibliography &amp; Glossary
          </h1>
          <p className="text-[15.5px] leading-relaxed text-paper-muted dark:text-obsidian-muted">
            Methodological disclosures, export utilities, saved bookmarks, personal margin notes, and reference
            citations supporting The Obsidian Archive.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink hover:border-bronze dark:hover:border-brass transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{isDark ? 'Switch to Light Paper' : 'Switch to Dark Obsidian'}</span>
          </button>

          <button
            type="button"
            onClick={() => exportFullManuscript(annotations)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-paper-ink text-paper hover:bg-bronze dark:bg-obsidian-ink dark:text-obsidian dark:hover:bg-brass transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Full Manuscript</span>
          </button>
        </div>
      </header>

      {/* Reader Saved Folio (Bookmarks + Notes) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b border-paper-border dark:border-obsidian-border">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-3xl font-medium text-paper-ink dark:text-obsidian-ink">
            Bookmarked Chapters ({bookmarks.length})
          </h2>
          {bookmarks.length === 0 ? (
            <p className="text-sm text-paper-muted dark:text-obsidian-muted leading-relaxed">
              No chapters bookmarked yet. Open any chapter to save it to your local reading folio.
            </p>
          ) : (
            <ul className="divide-y divide-paper-border dark:divide-obsidian-border border-y border-paper-border dark:border-obsidian-border">
              {bookmarks.map((chId) => {
                const ch = ALL_CHAPTERS.find((c) => c.id === chId);
                if (!ch) return null;
                return (
                  <li key={ch.id} className="py-3.5 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => onOpenChapter(ch.id)}
                      className="text-left group cursor-pointer"
                    >
                      <p className="font-mono text-[11px] text-bronze dark:text-brass">Chapter {ch.roman}</p>
                      <p className="font-display text-xl text-paper-ink dark:text-obsidian-ink group-hover:underline">
                        {ch.title}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(ch.id)}
                      className="text-xs font-mono text-paper-muted hover:text-bronze dark:text-obsidian-muted dark:hover:text-brass cursor-pointer shrink-0"
                    >
                      Remove
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="pt-4">
            <button
              type="button"
              onClick={exportScreenplayOnly}
              className="inline-flex items-center gap-2 text-xs font-mono text-bronze dark:text-brass hover:underline cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Screenplay-Only Markdown</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-3xl font-medium text-paper-ink dark:text-obsidian-ink">
            Personal Marginalia ({annotations.length})
          </h2>
          {annotations.length === 0 ? (
            <p className="text-sm text-paper-muted dark:text-obsidian-muted leading-relaxed">
              Your local scholar notes will collect here automatically as you annotate chapters.
            </p>
          ) : (
            <ul className="divide-y divide-paper-border dark:divide-obsidian-border border-y border-paper-border dark:border-obsidian-border">
              {annotations.map((note) => {
                const ch = ALL_CHAPTERS.find((c) => c.id === note.chapterId);
                return (
                  <li key={note.id} className="py-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-paper-muted dark:text-obsidian-muted">
                      <button
                        type="button"
                        onClick={() => ch && onOpenChapter(ch.id)}
                        className="text-bronze dark:text-brass hover:underline cursor-pointer"
                      >
                        {ch ? `Chapter ${ch.roman}: ${ch.title}` : note.chapterId}
                      </button>
                      <span className="tabular-nums">{new Date(note.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm text-paper-ink dark:text-obsidian-ink leading-relaxed">{note.text}</p>
                    <button
                      type="button"
                      onClick={() => onDeleteAnnotation(note.id)}
                      className="inline-flex items-center gap-1 text-xs text-paper-muted hover:text-bronze dark:text-obsidian-muted dark:hover:text-brass cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete note</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Interdisciplinary Glossary */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">Key Terminology</p>
            <h2 className="font-display text-3xl font-medium text-paper-ink dark:text-obsidian-ink mt-1">
              Interdisciplinary Glossary
            </h2>
          </div>

          <div className="inline-flex flex-wrap items-center p-1 bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border">
            {['all', 'Distributed Systems', 'Institutional History', 'Mythopoesis'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setGlossaryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-mono whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  glossaryFilter === cat
                    ? 'bg-paper dark:bg-obsidian text-paper-ink dark:text-obsidian-ink font-medium'
                    : 'text-paper-muted dark:text-obsidian-muted hover:text-paper-ink dark:hover:text-obsidian-ink'
                }`}
              >
                {cat === 'all' ? 'All Terms' : cat}
              </button>
            ))}
          </div>
        </div>

        <dl className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-8 border-t border-paper-border dark:border-obsidian-border pt-8">
          {filteredGlossary.map((entry) => (
            <div key={entry.term} className="space-y-2">
              <p className="font-mono text-[11px] text-bronze dark:text-brass">
                {entry.category} · {entry.chapterRef}
              </p>
              <dt className="font-display text-2xl font-medium text-paper-ink dark:text-obsidian-ink">{entry.term}</dt>
              <dd className="text-sm text-paper-muted dark:text-obsidian-muted leading-relaxed">{entry.definition}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Annotated Bibliography */}
      <section className="space-y-6 pt-10 border-t border-paper-border dark:border-obsidian-border">
        <div className="space-y-1">
          <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">Works Cited</p>
          <h2 className="font-display text-3xl font-medium text-paper-ink dark:text-obsidian-ink">
            Annotated Bibliography
          </h2>
        </div>

        <ol className="divide-y divide-paper-border dark:divide-obsidian-border border-y border-paper-border dark:border-obsidian-border list-none p-0 m-0">
          {BIBLIOGRAPHY_ENTRIES.map((b) => (
            <li key={b.id} className="py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-baseline">
              <span className="md:col-span-2 font-mono text-xs text-paper-muted dark:text-obsidian-muted tabular-nums">
                {b.year} · {b.fictional ? 'Archival Fiction' : 'Reference'}
              </span>
              <div className="md:col-span-10 space-y-1">
                <p className="text-[15px] text-paper-ink dark:text-obsidian-ink">
                  {b.authors}. <em className="font-serif italic">{b.title}</em>. {b.publication}.
                </p>
                <p className="text-xs text-paper-muted dark:text-obsidian-muted">{b.note}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Methodological Disclosure */}
      <section className="bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border p-6 md:p-8 space-y-3 text-sm leading-relaxed text-paper-muted dark:text-obsidian-muted max-w-4xl">
        <p className="font-mono text-xs text-paper-ink dark:text-obsidian-ink">Archival Disclosure &amp; Colophon</p>
        <p>
          Set in <strong className="text-paper-ink dark:text-obsidian-ink">Cormorant Garamond</strong>,{' '}
          <strong className="text-paper-ink dark:text-obsidian-ink">Source Serif 4</strong>, and{' '}
          <strong className="text-paper-ink dark:text-obsidian-ink">IBM Plex Mono</strong>. Prof. Eleanor M. Vance,
          the High Directorate, the Order of the Iron Quill, the Citadel Watch, the Builders’ Guild, the Wardens of
          the Brass Meridian, The Adversary, The Sovereign, the Spire of Tyre, Mara Kaelen, and the{' '}
          <em>Betterment of Humanity</em> specification are original fictional creations framed alongside genuine
          scholarship in comparative literature, distributed systems, and geopolitical history.
        </p>
      </section>
    </div>
  );
}
