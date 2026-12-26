import { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { ARCHIVAL_PLATES } from '../assets';
import { ACT_META, ALL_CHAPTERS, TOPOLOGY_LAYERS, TOTAL_READING_MIN, TOTAL_RUNTIME_MIN } from '../data';
import type { ArchiveView } from '../types';
import { ArchivalImage } from './ArchivalImage';

interface MonographHomeProps {
  onOpenChapter: (chapterId: string) => void;
  onSelectView: (view: ArchiveView) => void;
  onOpenSearch: () => void;
  bookmarks: string[];
}

export function MonographHome({
  onOpenChapter,
  onSelectView,
  onOpenSearch,
  bookmarks,
}: MonographHomeProps) {
  const [selectedLayerId, setSelectedLayerId] = useState<string>(TOPOLOGY_LAYERS[0].id);
  const selectedLayer = TOPOLOGY_LAYERS.find((l) => l.id === selectedLayerId) ?? TOPOLOGY_LAYERS[0];

  const leadChapter = ALL_CHAPTERS[0];

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-10 md:py-16 space-y-16 md:space-y-24">
      {/* Editorial Frontispiece Hero (2-column balanced split) */}
      <section aria-labelledby="hero-title" className="space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted tracking-wide">
                Folder: The Obsidian Archive · Series IV · Stanford Monograph
              </p>

              <h1
                id="hero-title"
                className="font-display font-medium text-paper-ink dark:text-obsidian-ink editorial-balance leading-[1.03]"
                style={{ fontSize: 'clamp(2.65rem, 4.8vw, 4.25rem)' }}
              >
                Betterment of Humanity
              </h1>

              <p className="font-display italic text-xl md:text-2xl text-bronze dark:text-brass leading-snug">
                An Epic Sci-Fi Thriller, Screenplay Outline, and Interdisciplinary Dissertation on Institutional Resilience
              </p>

              <div className="pt-2 border-t border-paper-border dark:border-obsidian-border space-y-3">
                <p className="text-[15.5px] leading-[1.72] text-paper-ink/90 dark:text-obsidian-ink/90">
                  Framed through the analytical lens of fictional Stanford scholar{' '}
                  <strong className="font-semibold">Prof. Eleanor M. Vance, Ph.D.</strong>, this nine-chapter monograph
                  examines how myth-making, ancient archival orders, and an open-source verification protocol resist
                  adversarial capture of global infrastructure.
                </p>
                <p className="text-xs font-mono text-paper-muted dark:text-obsidian-muted">
                  Comparative Literature · Distributed Systems · Geopolitical History
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onOpenChapter('chapter-1')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium bg-paper-ink text-paper hover:bg-bronze dark:bg-obsidian-ink dark:text-obsidian dark:hover:bg-brass transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Begin Chapter I</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onSelectView('screenplay')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium border border-paper-border dark:border-obsidian-border text-paper-ink dark:text-obsidian-ink hover:border-bronze dark:hover:border-brass transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>View Screenplay</span>
              </button>

              <button
                type="button"
                onClick={onOpenSearch}
                className="inline-flex items-center gap-1.5 py-2 text-sm text-paper-muted dark:text-obsidian-muted hover:text-paper-ink dark:hover:text-obsidian-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>Search Archive</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-stretch">
            <ArchivalImage
              plate={ARCHIVAL_PLATES.spire}
              priority
              className="h-full flex flex-col justify-between"
            />
          </div>
        </div>

        {/* Full-width 4-column unboxed archival dossier strip */}
        <dl className="grid grid-cols-2 lg:grid-cols-4 border-y border-paper-border dark:border-obsidian-border py-6 gap-y-6 gap-x-8">
          <div>
            <dt className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">Manuscript Structure</dt>
            <dd className="font-display text-2xl md:text-3xl font-medium text-paper-ink dark:text-obsidian-ink mt-1 tabular-nums">
              9 Chapters · 3 Acts
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">Screenplay Outline</dt>
            <dd className="font-display text-2xl md:text-3xl font-medium text-paper-ink dark:text-obsidian-ink mt-1 tabular-nums">
              19 Scenes · {TOTAL_RUNTIME_MIN} min
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">Dormant Orders & Entities</dt>
            <dd className="font-display text-2xl md:text-3xl font-medium text-paper-ink dark:text-obsidian-ink mt-1 tabular-nums">
              5 Orders · 1 Protocol
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">Estimated Study Time</dt>
            <dd className="font-display text-2xl md:text-3xl font-medium text-paper-ink dark:text-obsidian-ink mt-1 tabular-nums">
              {TOTAL_READING_MIN} min · {bookmarks.length} Saved
            </dd>
          </div>
        </dl>
      </section>

      {/* Framing Scholar Thesis & Asymmetric Methodological Overview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        <div className="lg:col-span-4 space-y-3">
          <p className="font-mono text-xs text-bronze dark:text-brass">Dissertation Abstract</p>
          <h2 className="font-display text-3xl md:text-4xl font-medium text-paper-ink dark:text-obsidian-ink leading-tight editorial-balance">
            How Myth Sustains Verifiable Systems
          </h2>
          <p className="text-sm text-paper-muted dark:text-obsidian-muted pt-2 border-t border-paper-border dark:border-obsidian-border leading-relaxed">
            Prof. Eleanor M. Vance · Chair of Comparative Narratology, Distributed Systems & Geopolitical History (Fictional)
          </p>
        </div>

        <div className="lg:col-span-8 space-y-6 max-w-[68ch]">
          <p className="drop-cap text-[16.5px] leading-[1.82] text-paper-ink dark:text-obsidian-ink">
            When historians of technology study systemic failure, they gravitate toward broken servers, expired
            certificates, or misconfigured routing tables. Yet the dramatic corpus assembled inside The Obsidian Archive
            argues that civilizational resilience depends equally upon a second, older layer: the shared narrative
            vocabulary that persuades disparate institutions to refuse comfortable falsehoods during periods of acute
            crisis. In this near-future speculative thriller, The Adversary captures global infrastructure not through
            firepower, but through unilateral speed—forcing every citizen to choose between frictionless obedience and
            exhausting verification.
          </p>
          <p className="text-[16.5px] leading-[1.82] text-paper-ink/90 dark:text-obsidian-ink/90">
            In response, the High Directorate awakens its dormant covenants: the etched alloy vaults of the{' '}
            <em>Order of the Iron Quill</em>, the air-gapped coastal relays of the <em>Citadel Watch</em>, the twelve
            regional workshops of the <em>Builders’ Guild</em>, and the pulsar-calibrated observatories of the{' '}
            <em>Wardens of the Brass Meridian</em>. At the center stands solo architect Mara Kaelen’s open-source
            application, <em>Betterment of Humanity</em>—bridging classical mythopoesis and cryptographic engineering
            to re-ratify <em>The Sovereign</em> and rebuild the sunlit <em>Spire of Tyre</em>.
          </p>

          <blockquote className="my-8 py-6 border-y border-paper-border dark:border-obsidian-border">
            <p className="font-display italic text-2xl md:text-[27px] text-paper-ink dark:text-obsidian-ink leading-snug">
              “A society cannot survive on infallible math alone, nor on noble legend alone. It endures when its stories
              make verification feel like civic dignity.”
            </p>
            <footer className="mt-3 font-mono text-xs text-paper-muted dark:text-obsidian-muted">
              Prof. Eleanor M. Vance · Introductory Lecture to the Obsidian Corpus
            </footer>
          </blockquote>
        </div>
      </section>

      {/* Interactive Spire of Tyre & Brass Meridian Resilience Topology */}
      <section className="space-y-8 border-t border-paper-border dark:border-obsidian-border pt-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">
              Fig. A · Interactive Architectural Schematic
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-medium text-paper-ink dark:text-obsidian-ink">
              The Six Layers of Institutional Resilience
            </h2>
          </div>
          <p className="text-sm text-paper-muted dark:text-obsidian-muted max-w-sm">
            Select any structural stratum below to inspect its primary threat vector, invariant defense, and role in the
            screenplay arc.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Clean archival drafting-table SVG */}
          <div className="lg:col-span-7 bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border p-5 md:p-8">
            <svg
              viewBox="0 0 640 420"
              className="w-full h-auto select-none"
              role="img"
              aria-label="Layered schematic of the Spire of Tyre institutional resilience model"
            >
              {/* Subtle meridian coordinate arcs */}
              <circle cx="320" cy="210" r="192" fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="1" />
              <circle cx="320" cy="210" r="145" fill="none" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 5" strokeWidth="1" />
              <line x1="320" y1="12" x2="320" y2="408" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1" />

              {TOPOLOGY_LAYERS.map((layer, idx) => {
                const isSelected = layer.id === selectedLayerId;
                const y = 32 + idx * 60;
                const inset = (5 - idx) * 26;
                const x = 58 + inset;
                const width = 524 - inset * 2;
                const height = 46;

                return (
                  <g
                    key={layer.id}
                    onClick={() => setSelectedLayerId(layer.id)}
                    className="cursor-pointer transition-opacity"
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedLayerId(layer.id);
                      }
                    }}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={width}
                      height={height}
                      className={
                        isSelected
                          ? 'fill-bronze/15 dark:fill-brass/20 stroke-bronze dark:stroke-brass'
                          : 'fill-paper dark:fill-obsidian stroke-paper-border dark:stroke-obsidian-border hover:stroke-bronze/60 dark:hover:stroke-brass/60'
                      }
                      strokeWidth={isSelected ? 1.8 : 1}
                    />
                    <text
                      x={x + 14}
                      y={y + 20}
                      className="font-mono text-[10px] fill-paper-muted dark:fill-obsidian-muted tabular-nums"
                    >
                      {layer.index}
                    </text>
                    <text
                      x={320}
                      y={y + 21}
                      textAnchor="middle"
                      className={`font-serif text-[13px] ${
                        isSelected
                          ? 'fill-paper-ink dark:fill-obsidian-ink font-semibold'
                          : 'fill-paper-ink/85 dark:fill-obsidian-ink/85'
                      }`}
                    >
                      {layer.label}
                    </text>
                    <text
                      x={320}
                      y={y + 36}
                      textAnchor="middle"
                      className="font-mono text-[9px] fill-paper-muted dark:fill-obsidian-muted"
                    >
                      {layer.subtitle}
                    </text>
                  </g>
                );
              })}

              {/* Small astrolabe crown indicator */}
              <circle
                cx="320"
                cy="18"
                r="6"
                className="fill-bronze dark:fill-brass"
              />
            </svg>
          </div>

          {/* Layer analytical panel */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="font-mono text-xs text-bronze dark:text-brass tabular-nums">
                Stratum {selectedLayer.index} · {selectedLayer.factionRef}
              </div>
              <h3 className="font-display text-3xl font-medium text-paper-ink dark:text-obsidian-ink">
                {selectedLayer.label}
              </h3>
              <p className="text-sm italic text-paper-muted dark:text-obsidian-muted">
                {selectedLayer.subtitle}
              </p>

              <dl className="divide-y divide-paper-border dark:divide-obsidian-border border-y border-paper-border dark:border-obsidian-border text-sm">
                <div className="py-3.5 space-y-1">
                  <dt className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">Primary Threat Vector</dt>
                  <dd className="leading-relaxed text-paper-ink dark:text-obsidian-ink">{selectedLayer.threatVector}</dd>
                </div>
                <div className="py-3.5 space-y-1">
                  <dt className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">Resilience Invariant</dt>
                  <dd className="leading-relaxed text-paper-ink dark:text-obsidian-ink">
                    {selectedLayer.resilienceInvariant}
                  </dd>
                </div>
                <div className="py-3.5 space-y-1">
                  <dt className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">Narrative Function</dt>
                  <dd className="leading-relaxed text-paper-ink dark:text-obsidian-ink">{selectedLayer.narrativeRole}</dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap gap-2">
              {TOPOLOGY_LAYERS.map((layer) => (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setSelectedLayerId(layer.id)}
                  className={`px-3 py-1.5 text-xs font-mono border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    layer.id === selectedLayerId
                      ? 'bg-paper-ink text-paper border-paper-ink dark:bg-obsidian-ink dark:text-obsidian dark:border-obsidian-ink'
                      : 'border-paper-border dark:border-obsidian-border text-paper-muted dark:text-obsidian-muted hover:text-paper-ink dark:hover:text-obsidian-ink'
                  }`}
                >
                  {layer.index}. {layer.label.replace('Order of the ', '').replace('Wardens of the ', '')}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3-Tier Editorial Salience: Lead Chapter + Three Acts + Full Ledger */}
      <section className="space-y-12 border-t border-paper-border dark:border-obsidian-border pt-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">Table of Contents</p>
            <h2 className="font-display text-3xl md:text-4xl font-medium text-paper-ink dark:text-obsidian-ink mt-1">
              Nine Chapters Across Three Acts
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onSelectView('factions')}
            className="inline-flex items-center gap-1.5 text-sm text-bronze dark:text-brass hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Explore Institutional Codex</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Tier 1: Lead Chapter */}
        <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pb-10 border-b border-paper-border dark:border-obsidian-border">
          <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted tabular-nums">
                Chapter {leadChapter.roman} · Act I · {leadChapter.accession} · {leadChapter.readingMinutes} min read
              </p>
              <h3 className="font-display text-3xl md:text-4xl font-medium text-paper-ink dark:text-obsidian-ink leading-tight">
                {leadChapter.title}
              </h3>
              <p className="text-sm italic text-paper-muted dark:text-obsidian-muted">{leadChapter.subtitle}</p>
              <p className="text-[15.5px] leading-[1.75] text-paper-ink/90 dark:text-obsidian-ink/90 pt-1">
                {leadChapter.abstract}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onOpenChapter(leadChapter.id)}
                className="inline-flex items-center gap-2 text-sm font-medium text-bronze dark:text-brass hover:underline cursor-pointer"
              >
                <span>Open Chapter I & Screenplay Excerpt</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ArchivalImage plate={ARCHIVAL_PLATES.quill} showCaption />
          </div>
        </article>

        {/* Tier 2: Secondary Visual Act Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-10 border-b border-paper-border dark:border-obsidian-border">
          {ACT_META.map((act) => {
            const plate =
              act.act === 1
                ? ARCHIVAL_PLATES.citadel
                : act.act === 2
                  ? ARCHIVAL_PLATES.guild
                  : ARCHIVAL_PLATES.meridian;
            const firstChapter = ALL_CHAPTERS.find((c) => c.act === act.act)!;

            return (
              <article key={act.act} className="flex flex-col space-y-4">
                <ArchivalImage plate={plate} showCaption={false} enableZoom={false} />
                <div className="space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted">
                      {act.roman} · Chapters {act.act === 1 ? 'I–III' : act.act === 2 ? 'IV–VI' : 'VII–IX'}
                    </p>
                    <h3 className="font-display text-2xl font-medium text-paper-ink dark:text-obsidian-ink">
                      {act.title}
                    </h3>
                    <p className="text-sm text-paper-muted dark:text-obsidian-muted leading-relaxed">
                      {act.subtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenChapter(firstChapter.id)}
                    className="pt-2 inline-flex items-center gap-1.5 text-sm text-bronze dark:text-brass hover:underline w-fit cursor-pointer"
                  >
                    <span>Begin {act.roman}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Tier 3: Full Compact Archival Chapter Ledger */}
        <div className="divide-y divide-paper-border dark:divide-obsidian-border border-b border-paper-border dark:border-obsidian-border">
          {ALL_CHAPTERS.map((ch) => {
            const isSaved = bookmarks.includes(ch.id);
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onOpenChapter(ch.id)}
                className="w-full py-5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-baseline text-left group hover:bg-paper-surface/70 dark:hover:bg-obsidian-surface/60 px-2 transition-colors cursor-pointer"
              >
                <span className="md:col-span-2 font-mono text-xs text-paper-muted dark:text-obsidian-muted tabular-nums">
                  Ch. {ch.roman} · Act {ch.act}
                </span>
                <div className="md:col-span-6 space-y-0.5">
                  <h4 className="font-display text-2xl font-medium text-paper-ink dark:text-obsidian-ink group-hover:text-bronze dark:group-hover:text-brass transition-colors">
                    {ch.title}
                  </h4>
                  <p className="text-sm text-paper-muted dark:text-obsidian-muted">{ch.subtitle}</p>
                </div>
                <span className="md:col-span-2 text-xs text-paper-muted dark:text-obsidian-muted">
                  {ch.scenes.length} scenes · {ch.readingMinutes} min
                </span>
                <span className="md:col-span-2 md:text-right font-mono text-xs text-bronze dark:text-brass">
                  {isSaved ? 'Bookmarked · Open' : 'Open Chapter'}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
