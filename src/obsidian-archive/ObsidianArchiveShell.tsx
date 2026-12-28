import { useEffect, useState } from 'react';
import { HeaderBar } from './components/HeaderBar';
import { MonographHome } from './components/MonographHome';
import { ChapterReaderView } from './components/ChapterReaderView';
import { ScreenplayView } from './components/ScreenplayView';
import { FactionsView } from './components/FactionsView';
import { ColophonView } from './components/ColophonView';
import { IdentityApiView } from './components/IdentityApiView';
import { SearchModal } from './components/SearchModal';
import { exportFullManuscript } from './utils/exportMarkdown';
import type { ApiSpecId } from './data/swaggerCatalog';
import type { ArchiveView, ReaderAnnotation } from './types';

const STORAGE_KEYS = {
  theme: 'obsidian-archive-theme',
  bookmarks: 'obsidian-archive-bookmarks',
  annotations: 'obsidian-archive-annotations',
  lastChapter: 'obsidian-archive-last-chapter',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface ObsidianArchiveShellProps {
  initialView?: ArchiveView;
  initialApiSpecId?: ApiSpecId;
}

export function ObsidianArchiveShell({
  initialView = 'monograph',
  initialApiSpecId = 'crm',
}: ObsidianArchiveShellProps) {
  const [activeView, setActiveView] = useState<ArchiveView>(initialView);
  const [activeChapterId, setActiveChapterId] = useState<string>(() =>
    loadJson<string>(STORAGE_KEYS.lastChapter, 'chapter-1')
  );
  const [isDark, setIsDark] = useState<boolean>(() => {
    const stored = loadJson<string | null>(STORAGE_KEYS.theme, null);
    return stored === null ? true : stored === 'dark';
  });
  const [bookmarks, setBookmarks] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_KEYS.bookmarks, [])
  );
  const [annotations, setAnnotations] = useState<ReaderAnnotation[]>(() =>
    loadJson<ReaderAnnotation[]>(STORAGE_KEYS.annotations, [])
  );
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeApiSpecId, setActiveApiSpecId] = useState<ApiSpecId>(initialApiSpecId);

  useEffect(() => {
    setActiveView(initialView);
  }, [initialView]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(isDark ? 'dark' : 'light'));
    } catch {
      // Ignore storage quota errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
    } catch {
      // Ignore storage quota errors
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.annotations, JSON.stringify(annotations));
    } catch {
      // Ignore storage quota errors
    }
  }, [annotations]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.lastChapter, JSON.stringify(activeChapterId));
    } catch {
      // Ignore storage quota errors
    }
  }, [activeChapterId]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const handleOpenChapter = (chapterId: string) => {
    setActiveChapterId(chapterId);
    setActiveView('chapters');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleBookmark = (chapterId: string) => {
    setBookmarks((prev) =>
      prev.includes(chapterId) ? prev.filter((id) => id !== chapterId) : [...prev, chapterId]
    );
  };

  const handleAddAnnotation = (chapterId: string, text: string) => {
    const entry: ReaderAnnotation = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      chapterId,
      text,
      createdAt: new Date().toISOString(),
    };
    setAnnotations((prev) => [entry, ...prev]);
  };

  const handleDeleteAnnotation = (id: string) => {
    setAnnotations((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className={isDark ? 'dark' : ''}>
      <div className="min-h-[calc(100vh-140px)] flex flex-col rounded-2xl overflow-hidden border border-paper-border dark:border-obsidian-border bg-paper text-paper-ink dark:bg-obsidian dark:text-obsidian-ink font-serif transition-colors duration-200">
        <HeaderBar
          activeView={activeView}
          onSelectView={setActiveView}
          onOpenManuscript={() => handleOpenChapter(activeChapterId)}
        />

        <div className="flex-1">
          {activeView === 'monograph' && (
            <MonographHome
              onOpenChapter={handleOpenChapter}
              onSelectView={setActiveView}
              onOpenSearch={() => setIsSearchOpen(true)}
              bookmarks={bookmarks}
            />
          )}

          {activeView === 'chapters' && (
            <ChapterReaderView
              chapterId={activeChapterId}
              onSelectChapter={setActiveChapterId}
              bookmarks={bookmarks}
              onToggleBookmark={handleToggleBookmark}
              annotations={annotations}
              onAddAnnotation={handleAddAnnotation}
              onDeleteAnnotation={handleDeleteAnnotation}
              onOpenFactions={() => {
                setActiveView('factions');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {activeView === 'screenplay' && <ScreenplayView onOpenChapter={handleOpenChapter} />}

          {activeView === 'factions' && <FactionsView onOpenChapter={handleOpenChapter} />}

          {activeView === 'api' && (
            <IdentityApiView
              initialSpecId={activeApiSpecId}
              onSpecChange={setActiveApiSpecId}
            />
          )}

          {activeView === 'colophon' && (
            <ColophonView
              isDark={isDark}
              onToggleTheme={() => setIsDark((prev) => !prev)}
              bookmarks={bookmarks}
              onToggleBookmark={handleToggleBookmark}
              annotations={annotations}
              onDeleteAnnotation={handleDeleteAnnotation}
              onOpenChapter={handleOpenChapter}
            />
          )}
        </div>

        <footer className="mt-16 border-t border-paper-border dark:border-obsidian-border bg-paper-surface/60 dark:bg-obsidian-surface/60">
          <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1">
              <p className="font-display text-lg font-medium text-paper-ink dark:text-obsidian-ink">
                The Obsidian Archive — Betterment of Humanity
              </p>
              <p className="text-xs text-paper-muted dark:text-obsidian-muted">
                Embedded inside Kronos Apex OS · Framed via Prof. Eleanor M. Vance (Fictional)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs font-mono text-paper-muted dark:text-obsidian-muted">
              <button
                type="button"
                onClick={() => {
                  setActiveView('colophon');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-paper-ink dark:hover:text-obsidian-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Colophon
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('api');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-paper-ink dark:hover:text-obsidian-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                API Specs
              </button>
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="hover:text-paper-ink dark:hover:text-obsidian-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Search Archive
              </button>
              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                className="hover:text-paper-ink dark:hover:text-obsidian-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isDark ? 'Light Paper' : 'Dark Obsidian'}
              </button>
              <button
                type="button"
                onClick={() => exportFullManuscript(annotations)}
                className="hover:text-bronze dark:hover:text-brass transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Export Manuscript
              </button>
            </div>
          </div>
        </footer>

        <SearchModal
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          onOpenChapter={handleOpenChapter}
          onSelectView={(view) => {
            setActiveView(view);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSelectApiSpec={(specId) => {
            setActiveApiSpecId(specId);
            setActiveView('api');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </div>
    </div>
  );
}

export default ObsidianArchiveShell;
