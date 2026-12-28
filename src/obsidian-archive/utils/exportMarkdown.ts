import { ALL_CHAPTERS, BIBLIOGRAPHY_ENTRIES, FACTION_DOSSIERS, GLOSSARY_ENTRIES } from '../data';
import type { ReaderAnnotation } from '../types';

function triggerDownload(filename: string, content: string, mime = 'text/markdown;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportFullManuscript(annotations: ReaderAnnotation[]) {
  const lines: string[] = [
    '# The Obsidian Archive — Betterment of Humanity',
    '',
    '**Genre:** Epic Sci-Fi Thriller / Screenplay & Interdisciplinary Dissertation Monograph',
    '**Framing Scholar:** Prof. Eleanor M. Vance, Ph.D. (Fictional) — Comparative Literature, Distributed Systems & Geopolitical History, Stanford University',
    '**Series:** Folder: The Obsidian Archive · Monograph Series IV',
    '',
    '---',
    '',
  ];

  for (const ch of ALL_CHAPTERS) {
    lines.push(`## Act ${ch.act}: ${ch.actTitle} — Chapter ${ch.roman}: ${ch.title}`);
    lines.push(`*${ch.subtitle}*`);
    lines.push('');
    lines.push(`Accession: ${ch.accession} · Location: ${ch.location} · Epoch: ${ch.epoch}`);
    lines.push('');
    lines.push(`> ${ch.abstract}`);
    lines.push('');
    for (const p of ch.paragraphs) {
      lines.push(p);
      lines.push('');
    }
    lines.push(`> "${ch.pullQuote.text}"`);
    lines.push(`> — ${ch.pullQuote.attribution}`);
    lines.push('');
    lines.push('### Structural Cross-Reference');
    lines.push(`- **Distributed Systems Principle:** ${ch.crossRef.systemsPrinciple} — ${ch.crossRef.systemsAnalysis}`);
    lines.push(`- **Comparative Mythic Motif:** ${ch.crossRef.mythicMotif} — ${ch.crossRef.mythicAnalysis}`);
    lines.push(`- **Historical Analogue:** ${ch.crossRef.historicalAnalogue}`);
    lines.push('');
    lines.push('### Screenplay Sequence Excerpts');
    lines.push('');
    for (const sc of ch.scenes) {
      lines.push(`#### Scene ${sc.sceneNumber} — ${sc.slugline} (${sc.runtimeMin} min)`);
      lines.push(`*Beat:* ${sc.beatSummary}`);
      lines.push(`*Camera & Sound:* ${sc.cameraAndSound}`);
      lines.push('');
      for (const el of sc.elements) {
        if (el.type === 'action') lines.push(el.text);
        if (el.type === 'character') {
          lines.push(`**${el.name}**${el.parenthetical ? ` (${el.parenthetical})` : ''}`);
        }
        if (el.type === 'dialogue') lines.push(`> ${el.text}`);
        if (el.type === 'transition') lines.push(`*${el.text}*`);
        if (el.type === 'note') lines.push(`\`${el.text}\``);
        lines.push('');
      }
    }
    lines.push('### Footnotes');
    for (const fn of ch.footnotes) {
      lines.push(`[${fn.marker}] (${fn.discipline}) ${fn.citation} — ${fn.note}`);
    }
    lines.push('');
    const chapterNotes = annotations.filter((n) => n.chapterId === ch.id);
    if (chapterNotes.length > 0) {
      lines.push('### Reader Margin Notes');
      for (const n of chapterNotes) {
        lines.push(`- (${new Date(n.createdAt).toLocaleDateString()}) ${n.text}`);
      }
      lines.push('');
    }
    lines.push('---');
    lines.push('');
  }

  lines.push('## Institutional Codex Summary');
  lines.push('');
  for (const fac of FACTION_DOSSIERS) {
    lines.push(`### ${fac.name} (${fac.accession})`);
    lines.push(`${fac.classification} · ${fac.seat}`);
    lines.push('');
    lines.push(fac.summary);
    lines.push('');
  }

  lines.push('## Selected Glossary');
  lines.push('');
  for (const g of GLOSSARY_ENTRIES) {
    lines.push(`- **${g.term}** (*${g.category}*, ${g.chapterRef}): ${g.definition}`);
  }
  lines.push('');

  lines.push('## Bibliography');
  lines.push('');
  for (const b of BIBLIOGRAPHY_ENTRIES) {
    lines.push(`- ${b.authors} (${b.year}). *${b.title}*. ${b.publication}.`);
  }

  triggerDownload('Betterment-of-Humanity-Obsidian-Archive.md', lines.join('\n'));
}

export function exportScreenplayOnly() {
  const lines: string[] = [
    'TITLE: BETTERMENT OF HUMANITY',
    'SUBTITLE: THE OBSIDIAN ARCHIVE — MASTER SCREENPLAY OUTLINE & KEY SEQUENCES',
    'FRAMED BY: PROF. ELEANOR M. VANCE (STANFORD UNIVERSITY, FICTIONAL DOSSIER)',
    '',
    '===',
    '',
  ];

  for (const ch of ALL_CHAPTERS) {
    lines.push(`# ACT ${ch.act}: ${ch.actTitle.toUpperCase()} — CHAPTER ${ch.roman}: ${ch.title.toUpperCase()}`);
    lines.push('');
    for (const sc of ch.scenes) {
      lines.push(`## ${sc.sceneNumber}. ${sc.slugline}`);
      lines.push(`[Estimated Runtime: ${sc.runtimeMin} min | Location: ${sc.location}]`);
      lines.push(`[Beat: ${sc.beatSummary}]`);
      lines.push('');
      for (const el of sc.elements) {
        if (el.type === 'action') lines.push(el.text);
        if (el.type === 'character') {
          lines.push(`    ${el.name}${el.parenthetical ? `\n    (${el.parenthetical})` : ''}`);
        }
        if (el.type === 'dialogue') lines.push(`  "${el.text}"`);
        if (el.type === 'transition') lines.push(`> ${el.text}`);
        if (el.type === 'note') lines.push(`[[${el.text}]]`);
        lines.push('');
      }
    }
  }

  triggerDownload('Betterment-of-Humanity-Screenplay.md', lines.join('\n'));
}
