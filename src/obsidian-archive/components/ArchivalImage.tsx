import { useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import type { ArchivalPlate } from '../types';

interface ArchivalImageProps {
  plate: ArchivalPlate;
  className?: string;
  showCaption?: boolean;
  priority?: boolean;
  enableZoom?: boolean;
}

export function ArchivalImage({
  plate,
  className = '',
  showCaption = true,
  priority = false,
  enableZoom = true,
}: ArchivalImageProps) {
  const [hasError, setHasError] = useState(false);
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  return (
    <>
      <figure className={`m-0 ${className}`}>
        <div
          className={`relative overflow-hidden bg-paper-surface dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border ${plate.aspectClass} group`}
        >
          {!hasError ? (
            <img
              src={plate.src}
              alt={plate.title}
              loading={priority ? 'eager' : 'lazy'}
              referrerPolicy="no-referrer"
              onError={() => setHasError(true)}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.015]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-paper-surface to-paper-border/50 dark:from-obsidian-surface dark:to-obsidian-border/40">
              <svg
                viewBox="0 0 64 64"
                className="w-12 h-12 mb-3 text-bronze dark:text-brass opacity-70"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                aria-hidden="true"
              >
                <circle cx="32" cy="32" r="24" />
                <circle cx="32" cy="32" r="14" />
                <line x1="8" y1="32" x2="56" y2="32" />
                <line x1="32" y1="8" x2="32" y2="56" />
              </svg>
              <p className="font-display text-xl text-paper-ink dark:text-obsidian-ink">{plate.title}</p>
              <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted mt-1">{plate.accession}</p>
            </div>
          )}

          {enableZoom && !hasError && (
            <button
              type="button"
              onClick={() => setIsZoomOpen(true)}
              aria-label={`Inspect ${plate.title}`}
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono bg-obsidian/80 text-obsidian-ink hover:bg-obsidian transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Inspect Plate</span>
            </button>
          )}
        </div>

        {showCaption && (
          <figcaption className="mt-2.5 flex flex-col gap-1 border-t border-paper-border/60 dark:border-obsidian-border/70 pt-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-paper-muted dark:text-obsidian-muted">
              <span className="font-mono tabular-nums">{plate.figLabel} · {plate.accession}</span>
              <span>{plate.credit}</span>
            </div>
            <p className="text-xs italic font-serif text-paper-muted dark:text-obsidian-muted leading-relaxed">
              {plate.title} — {plate.caption}
            </p>
          </figcaption>
        )}
      </figure>

      {isZoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={plate.title}
          onClick={() => setIsZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/92 p-4 md:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl w-full bg-paper dark:bg-obsidian-surface border border-paper-border dark:border-obsidian-border p-4 md:p-6"
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-paper-border dark:border-obsidian-border mb-4">
              <div>
                <p className="font-mono text-xs text-paper-muted dark:text-obsidian-muted tabular-nums">
                  {plate.figLabel} · {plate.accession} · {plate.credit}
                </p>
                <h3 className="font-display text-2xl font-medium text-paper-ink dark:text-obsidian-ink mt-0.5">
                  {plate.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsZoomOpen(false)}
                aria-label="Close plate viewer"
                className="p-2 text-paper-muted hover:text-paper-ink dark:text-obsidian-muted dark:hover:text-obsidian-ink transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-hidden bg-obsidian flex items-center justify-center">
              <img
                src={plate.src}
                alt={plate.title}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
            <p className="mt-3 text-sm italic text-paper-muted dark:text-obsidian-muted leading-relaxed">
              {plate.caption}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
