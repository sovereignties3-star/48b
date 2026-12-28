import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ARCHIVAL_PLATES } from '../assets';
import { ALL_CHAPTERS, FACTION_DOSSIERS } from '../data';
import { ArchivalImage } from './ArchivalImage';

interface FactionsViewProps {
  onOpenChapter: (chapterId: string) => void;
}

export function FactionsView({ onOpenChapter }: FactionsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(FACTION_DOSSIERS[0].id);
  const selected = FACTION_DOSSIERS.find((f) => f.id === selectedId) ?? FACTION_DOSSIERS[0];

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-10 md:py-14 space-y-12">
      <header className="space-y-3 border-b border-paper-border dark:border-obsidian-border pb-8 max-w-3xl">
        <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">
          Institutional Codex · {FACTION_DOSSIERS.length} Primary Entries
        </p>
        <h1
          className="font-display font-medium text-paper-ink dark:text-obsidian-ink editorial-balance leading-[1.06]"
          style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
        >
          Dormant Orders, Principals &amp; Covenants
        </h1>
        <p className="text-[15.5px] leading-relaxed text-paper-muted dark:text-obsidian-muted">
          Each institution inside The Obsidian Archive operates simultaneously as a literary archetype, a historical
          analogue, and a distinct defensive layer within distributed systems architecture.
        </p>
      </header>

      {/* Inter-Order Activation Schematic */}
      <section className="bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border p-5 md:p-8 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">
            Fig. B · Activation &amp; Counter-Balance Network
          </p>
          <p className="text-xs text-paper-muted dark:text-obsidian-muted">
            Click any node to inspect its institutional dossier below
          </p>
        </div>

        <svg
          viewBox="0 0 820 260"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Schematic linking the High Directorate, dormant orders, Betterment of Humanity, The Adversary, and The Sovereign"
        >
          {/* Connection hairlines */}
          <line x1="150" y1="130" x2="410" y2="130" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" />
          <line x1="410" y1="130" x2="670" y2="130" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" />
          <line x1="410" y1="130" x2="290" y2="48" stroke="currentColor" strokeOpacity="0.24" strokeWidth="1.2" />
          <line x1="410" y1="130" x2="530" y2="48" stroke="currentColor" strokeOpacity="0.24" strokeWidth="1.2" />
          <line x1="410" y1="130" x2="290" y2="212" stroke="currentColor" strokeOpacity="0.24" strokeWidth="1.2" />
          <line x1="410" y1="130" x2="530" y2="212" stroke="currentColor" strokeOpacity="0.24" strokeWidth="1.2" />

          {[
            { id: 'high-directorate', x: 150, y: 130, label: 'High Directorate', sub: 'Quorum' },
            { id: 'betterment-of-humanity', x: 410, y: 130, label: 'Betterment of Humanity', sub: 'Open Protocol' },
            { id: 'the-sovereign', x: 670, y: 130, label: 'The Sovereign', sub: 'Spire of Tyre' },
            { id: 'iron-quill', x: 290, y: 48, label: 'Order of the Iron Quill', sub: 'Provenance' },
            { id: 'citadel-watch', x: 530, y: 48, label: 'Citadel Watch', sub: 'Isolation' },
            { id: 'builders-guild', x: 290, y: 212, label: 'Builders’ Guild', sub: 'Physical Commons' },
            { id: 'brass-meridian', x: 530, y: 212, label: 'Brass Meridian', sub: 'Chronometry' },
          ].map((node) => {
            const active = selectedId === node.id;
            return (
              <g
                key={node.id}
                onClick={() => setSelectedId(node.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-pressed={active}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(node.id);
                  }
                }}
              >
                <rect
                  x={node.x - 84}
                  y={node.y - 24}
                  width="168"
                  height="48"
                  className={
                    active
                      ? 'fill-paper-ink dark:fill-obsidian-ink stroke-bronze dark:stroke-brass'
                      : 'fill-paper dark:fill-obsidian stroke-paper-border dark:stroke-obsidian-border hover:stroke-bronze dark:hover:stroke-brass'
                  }
                  strokeWidth={active ? 1.8 : 1}
                />
                <text
                  x={node.x}
                  y={node.y - 2}
                  textAnchor="middle"
                  className={`font-serif text-[12px] ${
                    active ? 'fill-paper dark:fill-obsidian font-medium' : 'fill-paper-ink dark:fill-obsidian-ink'
                  }`}
                >
                  {node.label}
                </text>
                <text
                  x={node.x}
                  y={node.y + 13}
                  textAnchor="middle"
                  className={`font-mono text-[9.5px] ${
                    active
                      ? 'fill-paper/75 dark:fill-obsidian/75'
                      : 'fill-paper-muted dark:fill-obsidian-muted'
                  }`}
                >
                  {node.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </section>

      {/* Master-Detail Codex Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <nav
          aria-label="Institutional entries"
          className="lg:col-span-4 divide-y divide-paper-border dark:divide-obsidian-border border-y border-paper-border dark:border-obsidian-border"
        >
          {FACTION_DOSSIERS.map((fac) => {
            const active = fac.id === selectedId;
            return (
              <button
                key={fac.id}
                type="button"
                onClick={() => setSelectedId(fac.id)}
                className={`w-full py-4 px-3 text-left transition-colors cursor-pointer space-y-1 ${
                  active
                    ? 'bg-paper-surface dark:bg-obsidian-surface'
                    : 'hover:bg-paper-surface/50 dark:hover:bg-obsidian-surface/50'
                }`}
              >
                <p className="font-mono text-[11px] text-bronze dark:text-brass tabular-nums">{fac.accession}</p>
                <p className="font-display text-2xl font-medium text-paper-ink dark:text-obsidian-ink leading-tight">
                  {fac.name}
                </p>
                <p className="text-xs text-paper-muted dark:text-obsidian-muted">{fac.classification}</p>
              </button>
            );
          })}
        </nav>

        <article className="lg:col-span-8 space-y-8">
          <div className="space-y-3 border-b border-paper-border dark:border-obsidian-border pb-6">
            <p className="font-mono text-xs text-bronze dark:text-brass tabular-nums">
              {selected.accession} · {selected.classification}
            </p>
            <h2 className="font-display text-4xl font-medium text-paper-ink dark:text-obsidian-ink">{selected.name}</h2>
            <p className="text-base italic text-paper-muted dark:text-obsidian-muted">{selected.mandate}</p>
          </div>

          {selected.plateId && (
            <ArchivalImage plate={ARCHIVAL_PLATES[selected.plateId]} className="max-w-2xl" />
          )}

          <p className="text-[16px] leading-[1.82] text-paper-ink dark:text-obsidian-ink max-w-[68ch]">
            {selected.summary}
          </p>

          {/* Accession Metadata Definition List */}
          <dl className="divide-y divide-paper-border dark:divide-obsidian-border border-y border-paper-border dark:border-obsidian-border text-sm">
            {[
              { label: 'Primary Seat', value: selected.seat },
              { label: 'Historical Charter', value: selected.era },
              { label: 'Distributed Systems Role', value: selected.systemsRole },
              { label: 'Historical Analogue', value: selected.historicalAnalogue },
              { label: 'Literary Archetype', value: selected.literaryArchetype },
              { label: 'Known Failure Mode', value: selected.failureMode },
            ].map((row) => (
              <div key={row.label} className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-6">
                <dt className="sm:col-span-4 font-mono text-xs text-paper-muted dark:text-obsidian-muted">{row.label}</dt>
                <dd className="sm:col-span-8 text-paper-ink dark:text-obsidian-ink leading-relaxed">{row.value}</dd>
              </div>
            ))}
          </dl>

          <div className="space-y-3">
            <h3 className="font-display text-2xl font-medium text-paper-ink dark:text-obsidian-ink">
              Standing Protocols &amp; Safeguards
            </h3>
            <ul className="space-y-2 list-disc pl-5 text-[15px] text-paper-ink/90 dark:text-obsidian-ink/90 leading-relaxed">
              {selected.keyProtocols.map((p, idx) => (
                <li key={idx}>{p}</li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-paper-border dark:border-obsidian-border space-y-3">
            <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">Featured Chapters</p>
            <div className="flex flex-wrap gap-3">
              {selected.relatedChapters.map((chId) => {
                const ch = ALL_CHAPTERS.find((c) => c.id === chId);
                if (!ch) return null;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onOpenChapter(ch.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-mono border border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink hover:border-bronze dark:hover:border-brass transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>
                      Ch. {ch.roman}: {ch.title}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
