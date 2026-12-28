export type ArchiveView = 'monograph' | 'chapters' | 'screenplay' | 'factions' | 'api' | 'colophon';

export type ActNumber = 1 | 2 | 3;

export type PlateId = 'spire' | 'quill' | 'citadel' | 'guild' | 'meridian';

export interface ArchivalPlate {
  id: PlateId;
  figLabel: string;
  title: string;
  caption: string;
  credit: string;
  accession: string;
  aspectClass: string;
  src: string;
}

export interface Footnote {
  id: string;
  marker: number;
  citation: string;
  note: string;
  discipline: 'Comparative Literature' | 'Distributed Systems' | 'Geopolitical History';
}

export type ScriptElement =
  | { type: 'action'; text: string }
  | { type: 'character'; name: string; parenthetical?: string }
  | { type: 'dialogue'; text: string }
  | { type: 'transition'; text: string }
  | { type: 'note'; text: string };

export interface ScreenplayScene {
  id: string;
  sceneNumber: string;
  act: ActNumber;
  chapterId: string;
  slugline: string;
  setting: 'INT' | 'EXT' | 'INT./EXT.';
  timeOfDay: string;
  location: string;
  factions: string[];
  runtimeMin: number;
  beatSummary: string;
  cameraAndSound: string;
  elements: ScriptElement[];
}

export interface SystemsCrossRef {
  systemsPrinciple: string;
  systemsAnalysis: string;
  mythicMotif: string;
  mythicAnalysis: string;
  historicalAnalogue: string;
}

export interface Chapter {
  id: string;
  roman: string;
  number: number;
  act: ActNumber;
  actTitle: string;
  title: string;
  subtitle: string;
  accession: string;
  readingMinutes: number;
  location: string;
  epoch: string;
  factions: string[];
  plateId: PlateId;
  abstract: string;
  paragraphs: string[];
  pullQuote: {
    text: string;
    attribution: string;
  };
  footnotes: Footnote[];
  crossRef: SystemsCrossRef;
  scenes: ScreenplayScene[];
}

export interface FactionDossier {
  id: string;
  accession: string;
  name: string;
  classification: string;
  mandate: string;
  seat: string;
  era: string;
  systemsRole: string;
  historicalAnalogue: string;
  literaryArchetype: string;
  plateId?: PlateId;
  summary: string;
  keyProtocols: string[];
  failureMode: string;
  relatedChapters: string[];
}

export interface TopologyLayer {
  id: string;
  index: string;
  label: string;
  subtitle: string;
  factionRef: string;
  threatVector: string;
  resilienceInvariant: string;
  narrativeRole: string;
  colorTone: 'bronze' | 'lapis' | 'stone';
}

export interface GlossaryEntry {
  term: string;
  category: 'Mythopoesis' | 'Distributed Systems' | 'Institutional History';
  definition: string;
  chapterRef: string;
}

export interface BibliographyEntry {
  id: string;
  authors: string;
  year: string;
  title: string;
  publication: string;
  note: string;
  fictional: boolean;
}

export interface ReaderAnnotation {
  id: string;
  chapterId: string;
  text: string;
  createdAt: string;
}
