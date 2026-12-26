import heroSpireTyre from '../assets/images/hero_spire_tyre_1798312599264.jpg';
import orderIronQuill from '../assets/images/order_iron_quill_1798312599600.jpg';
import citadelWatchEnclave from '../assets/images/citadel_watch_enclave_1798312599925.jpg';
import buildersGuildWorkshop from '../assets/images/builders_guild_workshop_1798312600698.jpg';
import brassMeridianOrrery from '../assets/images/brass_meridian_orrery_1798312600652.jpg';
import type { ArchivalPlate, PlateId } from './types';

export const ARCHIVAL_PLATES: Record<PlateId, ArchivalPlate> = {
  spire: {
    id: 'spire',
    figLabel: 'Plate I',
    title: 'The Reconstructed Spire of Tyre at Dusk',
    caption:
      'Architectural reconstruction plate of the terraced limestone headland and meridian ring apparatus erected during the third phase of the civic restoration.',
    credit: 'Archival Survey, Levant Coastal Directorate',
    accession: 'OA-IMG-001',
    aspectClass: 'aspect-[16/9]',
    src: heroSpireTyre,
  },
  quill: {
    id: 'quill',
    figLabel: 'Plate II',
    title: 'Subterranean Palimpsest Vault, Order of the Iron Quill',
    caption:
      'Custodian verifying etched tungsten provenance plates beside pre-collapse vellum indices. Note the absence of external optical uplinks.',
    credit: 'Geneva-Alexandria Custody Collection',
    accession: 'OA-IMG-002',
    aspectClass: 'aspect-[4/3]',
    src: orderIronQuill,
  },
  citadel: {
    id: 'citadel',
    figLabel: 'Plate III',
    title: 'Northern Relay Bastion, Citadel Watch',
    caption:
      'Air-gapped coastal observatory carved into basalt cliff strata above the North Atlantic trench, serving as a cold-start routing sanctuary.',
    credit: 'Bergen Maritime Enclave Monograph',
    accession: 'OA-IMG-003',
    aspectClass: 'aspect-[4/3]',
    src: citadelWatchEnclave,
  },
  guild: {
    id: 'guild',
    figLabel: 'Plate IV',
    title: 'Regional Chapter Drafting Hall, Builders’ Guild',
    caption:
      'Cross-disciplinary artisans inspecting physical fiber splice manifests and solar mesh transceiver boards prior to regional deployment.',
    credit: 'Rotterdam-Kyoto Guild Commons',
    accession: 'OA-IMG-004',
    aspectClass: 'aspect-[4/3]',
    src: buildersGuildWorkshop,
  },
  meridian: {
    id: 'meridian',
    figLabel: 'Plate V',
    title: 'Geodesic Calibration Astrolabe, Wardens of the Brass Meridian',
    caption:
      'Reference vernier instrument employed to verify epoch drift across disconnected timekeeping observatories after the routing fracture.',
    credit: 'Stanford Comparative Systems Exhibit',
    accession: 'OA-IMG-005',
    aspectClass: 'aspect-square',
    src: brassMeridianOrrery,
  },
};
