import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ALL_CHAPTERS, ALL_SCENES, FACTION_DOSSIERS, GLOSSARY_ENTRIES } from '../data';
import { IDENTITY_DEFINITION_NAMES, IDENTITY_ENDPOINTS } from '../data/identityServicesSwagger';
import { API_CATALOG, type ApiSpecId } from '../data/swaggerCatalog';
import type { ArchiveView } from '../types';

interface SearchResult {
  id: string;
  kind: 'Chapter' | 'Scene' | 'Faction' | 'Glossary' | 'API' | 'Schema';
  title: string;
  subtitle: string;
  onSelect: () => void;
}

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenChapter: (chapterId: string) => void;
  onSelectView: (view: ArchiveView) => void;
  onSelectApiSpec?: (specId: ApiSpecId) => void;
}

export function SearchModal({
  isOpen,
  onClose,
  onOpenChapter,
  onSelectView,
  onSelectApiSpec,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResult[] = [];

    for (const ch of ALL_CHAPTERS) {
      const hay = `${ch.title} ${ch.subtitle} ${ch.abstract} ${ch.location} ${ch.paragraphs.join(' ')}`.toLowerCase();
      if (!q || hay.includes(q)) {
        list.push({
          id: `ch-${ch.id}`,
          kind: 'Chapter',
          title: `Chapter ${ch.roman}: ${ch.title}`,
          subtitle: ch.subtitle,
          onSelect: () => {
            onOpenChapter(ch.id);
            onClose();
          },
        });
      }
    }

    for (const api of API_CATALOG) {
      const hay = `${api.title} ${api.shortLabel} ${api.summary} ${api.repoPath} swagger openapi ${api.authSummary ?? ''}`.toLowerCase();
      if (!q || hay.includes(q)) {
        list.push({
          id: `catalog-${api.id}`,
          kind: 'API',
          title: `${api.title} (Swagger ${api.swaggerVersion} · ${api.version})`,
          subtitle: `${api.endpointCount.toLocaleString()} endpoints · ${api.tagCount} tags · ${api.schemaCount.toLocaleString()} schemas`,
          onSelect: () => {
            if (onSelectApiSpec) onSelectApiSpec(api.id);
            else onSelectView('api');
            onClose();
          },
        });
      }
    }

    if (q) {
      for (const sc of ALL_SCENES) {
        const hay = `${sc.slugline} ${sc.beatSummary} ${sc.location}`.toLowerCase();
        if (hay.includes(q)) {
          list.push({
            id: `sc-${sc.id}`,
            kind: 'Scene',
            title: `Scene ${sc.sceneNumber} — ${sc.slugline}`,
            subtitle: sc.beatSummary,
            onSelect: () => {
              onSelectView('screenplay');
              onClose();
            },
          });
        }
      }

      for (const fac of FACTION_DOSSIERS) {
        const hay = `${fac.name} ${fac.classification} ${fac.mandate} ${fac.summary}`.toLowerCase();
        if (hay.includes(q)) {
          list.push({
            id: `fac-${fac.id}`,
            kind: 'Faction',
            title: fac.name,
            subtitle: fac.classification,
            onSelect: () => {
              onSelectView('factions');
              onClose();
            },
          });
        }
      }

      for (const g of GLOSSARY_ENTRIES) {
        const hay = `${g.term} ${g.definition} ${g.category}`.toLowerCase();
        if (hay.includes(q)) {
          list.push({
            id: `gl-${g.term}`,
            kind: 'Glossary',
            title: g.term,
            subtitle: g.definition,
            onSelect: () => {
              onSelectView('colophon');
              onClose();
            },
          });
        }
      }

      for (const ep of IDENTITY_ENDPOINTS) {
        const hay = `${ep.method} ${ep.path} ${ep.operationId} ${ep.tag}`.toLowerCase();
        if (hay.includes(q)) {
          list.push({
            id: `api-${ep.id}`,
            kind: 'API',
            title: `${ep.method} ${ep.path}`,
            subtitle: `Identity Services API · ${ep.tag} · ${ep.operationId}`,
            onSelect: () => {
              if (onSelectApiSpec) onSelectApiSpec('identity');
              else onSelectView('api');
              onClose();
            },
          });
        }
      }

      for (const name of IDENTITY_DEFINITION_NAMES) {
        if (name.toLowerCase().includes(q)) {
          list.push({
            id: `schema-${name}`,
            kind: 'Schema',
            title: name,
            subtitle: 'Identity Services API Swagger 2.0 definition',
            onSelect: () => {
              if (onSelectApiSpec) onSelectApiSpec('identity');
              else onSelectView('api');
              onClose();
            },
          });
        }
      }
    }

    return list.slice(0, 14);
  }, [query, onOpenChapter, onSelectView, onSelectApiSpec, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search The Obsidian Archive"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-obsidian/70 pt-20 px-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-paper dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-paper-border dark:border-obsidian-border">
          <Search className="w-4 h-4 text-paper-muted dark:text-obsidian-muted shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chapters, scenes, orders, terms, or API endpoints..."
            className="w-full bg-transparent text-sm text-paper-ink dark:text-obsidian-ink placeholder:text-paper-muted/70 dark:placeholder:text-obsidian-muted/70 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 text-paper-muted hover:text-paper-ink dark:text-obsidian-muted dark:hover:text-obsidian-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-paper-border/70 dark:divide-obsidian-border/70">
          {results.length === 0 ? (
            <p className="py-10 text-center text-sm text-paper-muted dark:text-obsidian-muted">
              No archival entries match “{query}”.
            </p>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onSelect}
                className="w-full px-5 py-3.5 text-left hover:bg-paper-surface dark:hover:bg-obsidian transition-colors cursor-pointer space-y-0.5"
              >
                <p className="font-mono text-[10.5px] text-bronze dark:text-brass">{item.kind}</p>
                <p className="font-display text-xl text-paper-ink dark:text-obsidian-ink">{item.title}</p>
                <p className="text-xs text-paper-muted dark:text-obsidian-muted line-clamp-2">{item.subtitle}</p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
