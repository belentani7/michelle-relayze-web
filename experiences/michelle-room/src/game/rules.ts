import {
  DEFAULT_DOG_STYLE,
  DEFAULT_LOOK,
  PAGEANT_CHALLENGES,
  ROOM_OBJECTS,
  WARDROBE_CATALOG,
} from '../content/manifest';
import type {
  AvatarPoseId,
  DogCollarStyle,
  DogStyleState,
  FabricFinishMode,
  LookEvaluation,
  MansionWingId,
  MiauEventDraft,
  MichelleLookState,
  RhythmJudgement,
  RhythmLaneIndex,
  RhythmNote,
  RhythmSummary,
  RoomObjectId,
  SavedLookEntry,
  ThemeTag,
  WardrobeItem,
  WardrobeSlot,
} from '../types/queenhouse';

export function getItemsBySlot(slot: WardrobeSlot): WardrobeItem[] {
  return WARDROBE_CATALOG.filter((item) => item.slot === slot);
}

export function findWardrobeItem(id: string): WardrobeItem {
  return WARDROBE_CATALOG.find((item) => item.id === id) ?? WARDROBE_CATALOG[0];
}

const VALID_FINISHES: FabricFinishMode[] = ['satin', 'glitter', 'velvet', 'matte'];
const VALID_POSES: AvatarPoseId[] = ['classic', 'hip-pop', 'diva-wave', 'crown-salute'];
const VALID_COLLARS: DogCollarStyle[] = ['pearl', 'gold', 'diamond'];

function hasSlotItem(slot: WardrobeSlot, id?: string): boolean {
  return Boolean(id && WARDROBE_CATALOG.some((item) => item.slot === slot && item.id === id));
}

export function sanitizeLookState(partial?: Partial<MichelleLookState> | null): MichelleLookState {
  if (!partial || typeof partial !== 'object') {
    return { ...DEFAULT_LOOK };
  }
  return {
    dressId: hasSlotItem('dress', partial.dressId) ? partial.dressId! : DEFAULT_LOOK.dressId,
    hairId: hasSlotItem('hair', partial.hairId) ? partial.hairId! : DEFAULT_LOOK.hairId,
    makeupId: hasSlotItem('makeup', partial.makeupId) ? partial.makeupId! : DEFAULT_LOOK.makeupId,
    heelsId: hasSlotItem('heels', partial.heelsId) ? partial.heelsId! : DEFAULT_LOOK.heelsId,
    crownId: hasSlotItem('crown', partial.crownId) ? partial.crownId! : DEFAULT_LOOK.crownId,
    jewelryId: hasSlotItem('jewelry', partial.jewelryId)
      ? partial.jewelryId!
      : DEFAULT_LOOK.jewelryId,
    fabricFinish: VALID_FINISHES.includes(partial.fabricFinish as FabricFinishMode)
      ? partial.fabricFinish
      : DEFAULT_LOOK.fabricFinish,
    pose: VALID_POSES.includes(partial.pose as AvatarPoseId) ? partial.pose : DEFAULT_LOOK.pose,
    dressPrimaryOverride:
      typeof partial.dressPrimaryOverride === 'string' ? partial.dressPrimaryOverride : undefined,
    dressSecondaryOverride:
      typeof partial.dressSecondaryOverride === 'string' ? partial.dressSecondaryOverride : undefined,
    hairPrimaryOverride:
      typeof partial.hairPrimaryOverride === 'string' ? partial.hairPrimaryOverride : undefined,
    hairHighlightOverride:
      typeof partial.hairHighlightOverride === 'string' ? partial.hairHighlightOverride : undefined,
    lipColorOverride:
      typeof partial.lipColorOverride === 'string' ? partial.lipColorOverride : undefined,
    heelColorOverride:
      typeof partial.heelColorOverride === 'string' ? partial.heelColorOverride : undefined,
    blushIntensity:
      typeof partial.blushIntensity === 'number' && Number.isFinite(partial.blushIntensity)
        ? Math.max(0.15, Math.min(1, partial.blushIntensity))
        : DEFAULT_LOOK.blushIntensity,
    lipGlossIntensity:
      typeof partial.lipGlossIntensity === 'number' && Number.isFinite(partial.lipGlossIntensity)
        ? Math.max(0.1, Math.min(1, partial.lipGlossIntensity))
        : DEFAULT_LOOK.lipGlossIntensity,
  };
}

export function sanitizeDogStyle(partial?: Partial<DogStyleState> | null): DogStyleState {
  if (!partial || typeof partial !== 'object') {
    return { ...DEFAULT_DOG_STYLE };
  }
  return {
    name:
      typeof partial.name === 'string' && partial.name.trim().length > 0
        ? partial.name.trim().slice(0, 18)
        : DEFAULT_DOG_STYLE.name,
    coatHex: typeof partial.coatHex === 'string' ? partial.coatHex : DEFAULT_DOG_STYLE.coatHex,
    bowHex: typeof partial.bowHex === 'string' ? partial.bowHex : DEFAULT_DOG_STYLE.bowHex,
    collarStyle: VALID_COLLARS.includes(partial.collarStyle as DogCollarStyle)
      ? partial.collarStyle!
      : DEFAULT_DOG_STYLE.collarStyle,
    outfitHex: typeof partial.outfitHex === 'string' ? partial.outfitHex : DEFAULT_DOG_STYLE.outfitHex,
  };
}

export function evaluateLookForChallenge(
  look: MichelleLookState,
  challengeId: ThemeTag
): LookEvaluation {
  const slots: WardrobeItem[] = [
    findWardrobeItem(look.dressId),
    findWardrobeItem(look.hairId),
    findWardrobeItem(look.makeupId),
    findWardrobeItem(look.heelsId),
    findWardrobeItem(look.crownId),
    findWardrobeItem(look.jewelryId),
  ];

  const challenge =
    PAGEANT_CHALLENGES.find((c) => c.id === challengeId) ?? PAGEANT_CHALLENGES[0];

  let matchedThemeCount = 0;
  const highlights: string[] = [];

  for (const item of slots) {
    if (item.themes.includes(challengeId)) {
      matchedThemeCount += 1;
      highlights.push(`${item.name} encaja con ${challenge.title.split('·')[0].trim()}`);
    }
  }

  const dress = slots[0];
  const crown = slots[4];
  const heels = slots[3];
  const colorHarmonyBonus =
    dress.primaryHex === heels.primaryHex ||
    dress.secondaryHex === heels.primaryHex ||
    dress.secondaryHex === crown.primaryHex
      ? 12
      : 6;

  const completenessScore = 34;
  const coherenceScore = Math.round((matchedThemeCount / slots.length) * 54);
  const score = Math.min(100, completenessScore + coherenceScore + colorHarmonyBonus);

  let grade: LookEvaluation['grade'] = 'Estilo en Camino';
  if (score >= 92) grade = 'Reina Suprema';
  else if (score >= 78) grade = 'Estrella de Pasarela';
  else if (score >= 62) grade = 'Ícono Glam';

  const feedback =
    matchedThemeCount >= 5
      ? `¡Estilismo impecable para "${challenge.title}"! Armonía total de silueta, color y actitud escénica.`
      : matchedThemeCount >= 3
        ? `Propuesta sólida y muy personal. Ajustar ${6 - matchedThemeCount} detalles potenciará aún más la temática "${challenge.title}".`
        : `Fusión creativa arriesgada. Explora más piezas inspiradas en "${challenge.title}" para máxima coherencia editorial.`;

  return {
    score,
    maxScore: 100,
    grade,
    matchedThemeCount,
    feedback,
    highlights: highlights.slice(0, 4),
  };
}

export function createRandomLookForTheme(themeId?: ThemeTag): MichelleLookState {
  const pick = (slot: WardrobeSlot): string => {
    const all = getItemsBySlot(slot);
    if (themeId) {
      const themed = all.filter((item) => item.themes.includes(themeId));
      if (themed.length > 0 && Math.random() < 0.8) {
        return themed[Math.floor(Math.random() * themed.length)].id;
      }
    }
    return all[Math.floor(Math.random() * all.length)].id;
  };

  return {
    dressId: pick('dress'),
    hairId: pick('hair'),
    makeupId: pick('makeup'),
    heelsId: pick('heels'),
    crownId: pick('crown'),
    jewelryId: pick('jewelry'),
    pose: 'classic',
  };
}

export interface LookHistoryState {
  current: MichelleLookState;
  past: MichelleLookState[];
  future: MichelleLookState[];
}

export function createInitialLookHistory(initial?: Partial<MichelleLookState>): LookHistoryState {
  return {
    current: sanitizeLookState(initial),
    past: [],
    future: [],
  };
}

export interface PbrMaterialSpec {
  id: 'satin' | 'glitter' | 'velvet' | 'matte';
  label: string;
  material: 'Satén' | 'Glitter' | 'Terciopelo' | 'Mate';
  roughness: number;
  metalness: number;
  sheen: number;
  anisotropy: number;
  clearcoat: number;
  glitterIntensity: number;
}

export const FABRIC_FINISH_SPECS: Record<PbrMaterialSpec['id'], PbrMaterialSpec> = {
  satin: {
    id: 'satin',
    label: 'Satén',
    material: 'Satén',
    roughness: 0.25,
    metalness: 0,
    sheen: 0.95,
    anisotropy: 0.45,
    clearcoat: 0.18,
    glitterIntensity: 0.28,
  },
  glitter: {
    id: 'glitter',
    label: 'Highlight Glitter',
    material: 'Glitter',
    roughness: 0.2,
    metalness: 0.48,
    sheen: 0.85,
    anisotropy: 0.2,
    clearcoat: 0.45,
    glitterIntensity: 1.55,
  },
  velvet: {
    id: 'velvet',
    label: 'Terciopelo',
    material: 'Terciopelo',
    roughness: 0.72,
    metalness: 0,
    sheen: 1.0,
    anisotropy: 0.05,
    clearcoat: 0.0,
    glitterIntensity: 0.15,
  },
  matte: {
    id: 'matte',
    label: 'Mate Editorial',
    material: 'Mate',
    roughness: 0.86,
    metalness: 0,
    sheen: 0.25,
    anisotropy: 0.0,
    clearcoat: 0.0,
    glitterIntensity: 0.0,
  },
};

export function resolvePbrMaterialSpec(
  mode?: 'satin' | 'glitter' | 'velvet' | 'matte'
): PbrMaterialSpec {
  return FABRIC_FINISH_SPECS[mode ?? 'satin'] ?? FABRIC_FINISH_SPECS.satin;
}

export interface SongMilestoneCue {
  cue: string;
  actionHint: string;
  phaseIndex: number;
}

const GATA_COQUETA_CUES: SongMilestoneCue[] = [
  { cue: '¿Pintalabios? ¡Puesto!', actionHint: 'Beauty Lab · Labial Glossy', phaseIndex: 0 },
  { cue: '¿Los tacones? ¡Puestos!', actionHint: 'Vestidor · Tacones Cristal', phaseIndex: 1 },
  { cue: '¿El perfume? ¡Puesto!', actionHint: 'Tocador · Bruma Dorada', phaseIndex: 2 },
  { cue: '¿La corona? ¡Por supuesto!', actionHint: 'Pasarela · Coronación Final', phaseIndex: 3 },
];

export function getSongMilestoneCue(
  elapsedSec: number,
  bpm = 124
): SongMilestoneCue {
  const safeSec = Math.max(0, elapsedSec);
  const beatsPerSec = Math.max(60, bpm) / 60;
  const beatIndex = Math.floor(safeSec * beatsPerSec);
  const phaseIndex = Math.floor(beatIndex / 8) % GATA_COQUETA_CUES.length;
  return GATA_COQUETA_CUES[phaseIndex];
}

export function applyLookChange(
  history: LookHistoryState,
  nextLook: MichelleLookState
): LookHistoryState {
  const unchanged =
    history.current.dressId === nextLook.dressId &&
    history.current.hairId === nextLook.hairId &&
    history.current.makeupId === nextLook.makeupId &&
    history.current.heelsId === nextLook.heelsId &&
    history.current.crownId === nextLook.crownId &&
    history.current.jewelryId === nextLook.jewelryId &&
    history.current.fabricFinish === nextLook.fabricFinish &&
    history.current.pose === nextLook.pose &&
    history.current.dressPrimaryOverride === nextLook.dressPrimaryOverride &&
    history.current.dressSecondaryOverride === nextLook.dressSecondaryOverride &&
    history.current.hairPrimaryOverride === nextLook.hairPrimaryOverride &&
    history.current.hairHighlightOverride === nextLook.hairHighlightOverride &&
    history.current.lipColorOverride === nextLook.lipColorOverride &&
    history.current.heelColorOverride === nextLook.heelColorOverride &&
    history.current.blushIntensity === nextLook.blushIntensity &&
    history.current.lipGlossIntensity === nextLook.lipGlossIntensity;

  if (unchanged) return history;

  return {
    current: nextLook,
    past: [...history.past.slice(-19), history.current],
    future: [],
  };
}

export function undoLookChange(history: LookHistoryState): LookHistoryState {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  return {
    current: previous,
    past: history.past.slice(0, -1),
    future: [history.current, ...history.future],
  };
}

export function redoLookChange(history: LookHistoryState): LookHistoryState {
  if (history.future.length === 0) return history;
  const [next, ...rest] = history.future;
  return {
    current: next,
    past: [...history.past, history.current],
    future: rest,
  };
}

export function upsertSavedLook(
  list: SavedLookEntry[],
  name: string,
  look: MichelleLookState,
  dogStyle?: DogStyleState
): SavedLookEntry[] {
  const cleanName = name.trim() || `Look Reina #${list.length + 1}`;
  const entry: SavedLookEntry = {
    id: `look-${Date.now()}-${Math.round(Math.random() * 1000)}`,
    name: cleanName.slice(0, 32),
    look: sanitizeLookState(look),
    dogStyle: dogStyle ? sanitizeDogStyle(dogStyle) : undefined,
    createdAt: new Date().toISOString(),
  };
  return [entry, ...list.filter((item) => item.name.toLowerCase() !== cleanName.toLowerCase())].slice(
    0,
    12
  );
}

export function deleteSavedLook(list: SavedLookEntry[], id: string): SavedLookEntry[] {
  return list.filter((item) => item.id !== id);
}

export const RHYTHM_LANES: {
  lane: RhythmLaneIndex;
  keyHint: string;
  label: string;
  shortLabel: string;
  accentHex: string;
}[] = [
  { lane: 0, keyHint: 'A', label: 'Labial', shortLabel: 'Labial', accentHex: '#E0218A' },
  { lane: 1, keyHint: 'S', label: 'Tacones', shortLabel: 'Tacones', accentHex: '#FF66B5' },
  { lane: 2, keyHint: 'D', label: 'Perfume', shortLabel: 'Perfume', accentHex: '#F7E7CE' },
  { lane: 3, keyHint: 'F', label: 'Corona', shortLabel: 'Corona', accentHex: '#D4AF37' },
];

export function generateRhythmChart(
  trackId: 'im-the-queen' | 'la-gata-coqueta',
  bpm = 120,
  totalNotes = 28
): RhythmNote[] {
  const beatSec = 60 / Math.max(80, Math.min(160, bpm));
  const pattern: RhythmLaneIndex[] =
    trackId === 'la-gata-coqueta'
      ? [0, 2, 1, 3, 0, 1, 2, 3, 1, 2, 0, 3]
      : [0, 1, 2, 3, 2, 1, 0, 3, 0, 2, 1, 3];

  const notes: RhythmNote[] = [];
  for (let i = 0; i < totalNotes; i++) {
    const lane = pattern[i % pattern.length];
    const leadInSec = 1.8;
    const stepBeats = i % 4 === 3 ? 1.5 : 1.0;
    const prevTime = i === 0 ? leadInSec : notes[i - 1].timeSec;
    const timeSec = i === 0 ? leadInSec : Number((prevTime + beatSec * stepBeats).toFixed(3));
    notes.push({
      id: `note-${trackId}-${i}`,
      timeSec,
      lane,
      label: RHYTHM_LANES[lane].shortLabel,
    });
  }
  return notes;
}

export function evaluateRhythmHit(absDeltaSec: number): RhythmJudgement {
  if (absDeltaSec <= 0.16) return 'perfect';
  if (absDeltaSec <= 0.34) return 'good';
  return 'miss';
}

export function computeRhythmResult(
  counts: { perfect: number; good: number; miss: number },
  maxCombo: number
): RhythmSummary {
  const total = Math.max(1, counts.perfect + counts.good + counts.miss);
  const weightedHits = counts.perfect + counts.good * 0.65;
  const accuracy = Math.round((weightedHits / total) * 100);
  const score = counts.perfect * 300 + counts.good * 150 + maxCombo * 50;

  let grade: RhythmSummary['grade'] = 'En Ensayo';
  if (accuracy >= 88) grade = 'Reina del Ritmo';
  else if (accuracy >= 70) grade = 'Estrella Pop';
  else if (accuracy >= 50) grade = 'Diva en Escena';

  return { score, maxCombo, accuracy, grade };
}

export function formatMiauProposal(draft: MiauEventDraft): string {
  const cleanCity = draft.city.trim() || 'Barcelona';
  const cleanVenue = draft.venueStyle.trim() || 'Hotel boutique / Sala de eventos';
  const clampedGuests = Math.max(20, Math.min(1000, Math.round(draft.guests / 10) * 10));
  const servicesList =
    draft.services.length > 0 ? draft.services.join(', ') : 'Dirección artística integral';

  return [
    'SOLICITUD PRELIMINAR · MIAU EVENTS (Michelle Relayze)',
    `Tipo de evento: ${draft.eventType}`,
    `Ciudad: ${cleanCity}`,
    `Asistentes estimados: ${clampedGuests} invitados`,
    `Espacio deseado: ${cleanVenue}`,
    `Servicios solicitados: ${servicesList}`,
    'Nota: Propuesta conceptual orientativa. La disponibilidad y presupuesto se confirman tras revisión directa con Miau Events.',
  ].join('\n');
}

export function calculateRoomDiscoveryProgress(discoveredIds: RoomObjectId[]): {
  discovered: number;
  total: number;
  percentage: number;
} {
  const unique = new Set(discoveredIds);
  const total = ROOM_OBJECTS.length;
  const discovered = Math.min(total, unique.size);
  return {
    discovered,
    total,
    percentage: Math.round((discovered / total) * 100),
  };
}

export function getPosterDimensions(aspect: '4:5' | '1:1' | '9:16'): {
  width: number;
  height: number;
  label: string;
} {
  if (aspect === '1:1') {
    return { width: 720, height: 720, label: '1:1 Feed' };
  }
  if (aspect === '9:16') {
    return { width: 630, height: 1120, label: '9:16 Story' };
  }
  return { width: 640, height: 800, label: '4:5 Póster' };
}

export function getElevatorFloorY(wingId: MansionWingId): number {
  if (wingId === 'rooftop') return 2.7;
  if (wingId === 'bedroom') return 1.15;
  return 0.08;
}
