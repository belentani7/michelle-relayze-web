export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type LightingMood = 'daylight' | 'cabaret' | 'runway';

export type MansionWingId = 'bedroom' | 'foyer' | 'catwalk' | 'rooftop' | 'studio';

export type PosterAspect = '4:5' | '1:1' | '9:16';

export type LightableMood = 'daylight' | 'cabaret' | 'runway';

export type MissionId =
  | 'first-steps'
  | 'mansion-tour'
  | 'story-hunter'
  | 'gala-look'
  | 'lookbook'
  | 'rhythm-star'
  | 'photo-diva'
  | 'queen-crowned'
  | 'night-owl';

export type MissionMetric =
  | 'discovered'
  | 'wings'
  | 'themes'
  | 'savedLook'
  | 'rhythmScore'
  | 'photo'
  | 'crowned'
  | 'moods';

export interface MissionReward {
  title: string;
  badge: string;
  congrats: string;
}

export interface QueenMission {
  id: MissionId;
  title: string;
  description: string;
  goal: number;
  metric: MissionMetric;
  reward: MissionReward;
}

export interface MissionProgress {
  mission: QueenMission;
  value: number;
  goal: number;
  progress: number;
  done: boolean;
  justCompleted: boolean;
}

export interface MissionState {
  completed: Record<MissionId, boolean>;
}

export type RoomObjectId =
  | 'cd-gata-coqueta'
  | 'cd-player'
  | 'wardrobe'
  | 'vanity'
  | 'mirror'
  | 'crown-vitrine'
  | 'tv-reinas'
  | 'suitcase'
  | 'diary'
  | 'laptop-miau'
  | 'pink-phone'
  | 'cat-figurine'
  | 'microphone'
  | 'clapperboard'
  | 'roses'
  | 'bed-pillow'
  | 'elevator-queen'
  | 'pink-pool'
  | 'glam-dog'
  | 'recording-studio';

export type CameraPresetId =
  | 'box-intro'
  | 'overview'
  | 'music-table'
  | 'wardrobe'
  | 'vanity'
  | 'mirror'
  | 'beauty-closeup'
  | 'crowns'
  | 'tv-lounge'
  | 'bed-corner'
  | 'desk-miau'
  | 'grand-foyer'
  | 'rooftop-pool'
  | 'runway'
  | 'coronation'
  | 'dog-corner'
  | 'studio-booth';

export type FabricFinishMode = 'satin' | 'glitter' | 'velvet' | 'matte';

export type AvatarPoseId = 'classic' | 'hip-pop' | 'diva-wave' | 'crown-salute';

export type DogCollarStyle = 'pearl' | 'gold' | 'diamond';

export type StudioStemKey = 'drums' | 'bass' | 'lead' | 'pad';

export interface DogStyleState {
  name: string;
  coatHex: string;
  bowHex: string;
  collarStyle: DogCollarStyle;
  outfitHex: string;
}

export interface VerifiedLink {
  label: string;
  url: string;
  platform: string;
}

export interface RoomObjectStory {
  id: RoomObjectId;
  name: string;
  subtitle: string;
  category: 'music' | 'fashion' | 'legacy' | 'cinema' | 'empire' | 'biography';
  cameraPreset: CameraPresetId;
  worldPosition: [number, number, number];
  interactionRadius: number;
  highlightColor: string;
  yearOrEra: string;
  storyParagraphs: string[];
  credits?: { role: string; name: string }[];
  facts?: { label: string; value: string }[];
  links: VerifiedLink[];
  sources: string[];
  actionType: 'story' | 'music' | 'dressup' | 'makeup' | 'miau' | 'runway' | 'lighting' | 'dog' | 'studio';
  actionLabel?: string;
}

export interface TrackEntry {
  id: 'im-the-queen' | 'la-gata-coqueta';
  title: string;
  artist: string;
  musicProduction: string;
  releaseDate: string;
  status: 'released' | 'upcoming-preview';
  bpm: number;
  keySignature: string;
  tagline: string;
  story: string;
  lyricsExcerpt: string[];
  credits: { role: string; name: string }[];
  streamingLinks: VerifiedLink[];
  accentHex: string;
}

export type WardrobeSlot = 'dress' | 'hair' | 'makeup' | 'heels' | 'crown' | 'jewelry';

export type ThemeTag =
  | 'pink-princess'
  | 'supranational-gold'
  | 'cabaret-diva'
  | 'gata-coqueta'
  | 'red-carpet';

export interface WardrobeItem {
  id: string;
  slot: WardrobeSlot;
  name: string;
  subtitle: string;
  primaryHex: string;
  secondaryHex: string;
  finish: 'satin' | 'velvet' | 'sequin' | 'metallic' | 'gloss' | 'pearl';
  silhouette: 'ballgown' | 'mermaid' | 'cabaret' | 'mini' | 'waves' | 'ponytail' | 'updo' | 'bob' | 'classic' | 'tiara' | 'imperial' | 'choker' | 'drops';
  themes: ThemeTag[];
  inspiredBy: string;
}

export interface MichelleLookState {
  dressId: string;
  hairId: string;
  makeupId: string;
  heelsId: string;
  crownId: string;
  jewelryId: string;
  fabricFinish?: FabricFinishMode;
  pose?: AvatarPoseId;
  dressPrimaryOverride?: string;
  dressSecondaryOverride?: string;
  hairPrimaryOverride?: string;
  hairHighlightOverride?: string;
  lipColorOverride?: string;
  heelColorOverride?: string;
  blushIntensity?: number;
  lipGlossIntensity?: number;
}

export interface SavedLookEntry {
  id: string;
  name: string;
  look: MichelleLookState;
  dogStyle?: DogStyleState;
  createdAt: string;
}

export type RhythmLaneIndex = 0 | 1 | 2 | 3;

export interface RhythmNote {
  id: string;
  timeSec: number;
  lane: RhythmLaneIndex;
  label: string;
}

export type RhythmJudgement = 'perfect' | 'good' | 'miss';

export interface RhythmSummary {
  score: number;
  maxCombo: number;
  accuracy: number;
  grade: 'Reina del Ritmo' | 'Estrella Pop' | 'Diva en Escena' | 'En Ensayo';
}

export interface PageantChallenge {
  id: ThemeTag;
  title: string;
  subtitle: string;
  brief: string;
  venue: string;
  accentHex: string;
}

export interface LookEvaluation {
  score: number;
  maxScore: number;
  grade: 'Reina Suprema' | 'Estrella de Pasarela' | 'Ícono Glam' | 'Estilo en Camino';
  matchedThemeCount: number;
  feedback: string;
  highlights: string[];
}

export interface MiauEventDraft {
  eventType: 'Gala Corporativa' | 'Fiesta de Hotel / Rooftop' | 'Show Drag & Vedette' | 'Certamen / Talent Show' | 'Lanzamiento de Marca';
  city: string;
  guests: number;
  venueStyle: string;
  services: string[];
}
