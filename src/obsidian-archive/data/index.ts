import { CHAPTERS_ACT_1 } from './chaptersAct1';
import { CHAPTERS_ACT_2 } from './chaptersAct2';
import { CHAPTERS_ACT_3 } from './chaptersAct3';
import { BIBLIOGRAPHY_ENTRIES, FACTION_DOSSIERS, GLOSSARY_ENTRIES, TOPOLOGY_LAYERS } from './factionsAndApparatus';
import type { Chapter, ScreenplayScene } from '../types';

export const ALL_CHAPTERS: Chapter[] = [
  ...CHAPTERS_ACT_1,
  ...CHAPTERS_ACT_2,
  ...CHAPTERS_ACT_3,
];

export const ALL_SCENES: ScreenplayScene[] = ALL_CHAPTERS.flatMap((chapter) => chapter.scenes);

export const TOTAL_RUNTIME_MIN = ALL_SCENES.reduce((sum, s) => sum + s.runtimeMin, 0);

export const TOTAL_READING_MIN = ALL_CHAPTERS.reduce((sum, c) => sum + c.readingMinutes, 0);

export const ACT_META = [
  {
    act: 1 as const,
    roman: 'Act I',
    title: 'The Fracture of the Ledger',
    subtitle: 'Chapters I–III · Seizure of tempo, awakening of the Iron Quill, and coastal enclave defense',
  },
  {
    act: 2 as const,
    roman: 'Act II',
    title: 'The Meridian Awakening',
    subtitle: 'Chapters IV–VI · Builders’ Guild solidarity, pulsar chronometry, and zero-knowledge witness',
  },
  {
    act: 3 as const,
    roman: 'Act III',
    title: 'Reconstruction of the Spire',
    subtitle: 'Chapters VII–IX · Constitutional covenant, raising the Spire of Tyre, and living myth',
  },
];

export { BIBLIOGRAPHY_ENTRIES, FACTION_DOSSIERS, GLOSSARY_ENTRIES, TOPOLOGY_LAYERS };
