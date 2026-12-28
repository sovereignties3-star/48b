import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { ArchiveView } from '../types';

interface HeaderBarProps {
  activeView: ArchiveView;
  onSelectView: (view: ArchiveView) => void;
  onOpenManuscript: () => void;
}

const NAV_ITEMS: { view: ArchiveView; label: string }[] = [
  { view: 'monograph', label: 'Monograph' },
  { view: 'chapters', label: 'Chapters' },
  { view: 'screenplay', label: 'Screenplay' },
  { view: 'factions', label: 'Factions' },
  { view: 'api', label: 'API Spec' },
];

export function HeaderBar({ activeView, onSelectView, onOpenManuscript }: HeaderBarProps) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const updateProgress = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)));
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    return () => window.removeEventListener('scroll', updateProgress);
  }, [activeView]);

  const handleNav = (view: ArchiveView) => {
    onSelectView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-paper/95 dark:bg-obsidian/95 backdrop-blur-sm border-b border-paper-border dark:border-obsidian-border">
      <div className="max-w-[1280px] mx-auto px-5 md:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('monograph')}
          className="font-display text-xl md:text-2xl font-semibold tracking-tight text-paper-ink dark:text-obsidian-ink whitespace-nowrap shrink-0 cursor-pointer"
        >
          The Obsidian Archive
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNav(item.view)}
                className={`text-sm font-serif whitespace-nowrap shrink-0 py-1 border-b transition-colors cursor-pointer ${
                  isActive
                    ? 'text-bronze dark:text-brass border-bronze dark:border-brass font-medium'
                    : 'text-paper-muted dark:text-obsidian-muted border-transparent hover:text-paper-ink dark:hover:text-obsidian-ink hover:border-paper-border dark:hover:border-obsidian-border'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenManuscript}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-medium tracking-wide bg-paper-ink text-paper hover:bg-bronze dark:bg-obsidian-ink dark:text-obsidian dark:hover:bg-brass transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Read Manuscript
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden p-2 text-paper-ink dark:text-obsidian-ink cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-paper-border dark:border-obsidian-border bg-paper dark:bg-obsidian px-5 py-4 flex flex-col gap-3"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.view}
              type="button"
              onClick={() => handleNav(item.view)}
              className={`text-left py-2 text-base font-serif border-b border-paper-border/50 dark:border-obsidian-border/50 cursor-pointer ${
                activeView === item.view
                  ? 'text-bronze dark:text-brass font-medium'
                  : 'text-paper-ink dark:text-obsidian-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenManuscript();
            }}
            className="mt-2 py-2.5 px-4 text-sm font-medium bg-paper-ink text-paper dark:bg-obsidian-ink dark:text-obsidian cursor-pointer"
          >
            Read Manuscript
          </button>
        </nav>
      )}

      {/* Subtle reading progress hairline */}
      <div className="h-[2px] w-full bg-transparent overflow-hidden" aria-hidden="true">
        <div
          className="h-full bg-bronze dark:bg-brass transition-transform duration-150 origin-left"
          style={{ transform: `scaleX(${scrollProgress / 100})` }}
        />
      </div>
    </header>
  );
}
