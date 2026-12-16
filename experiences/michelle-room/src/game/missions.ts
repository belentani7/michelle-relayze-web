/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Misiones de Reina — objetivos de exploración y estilismo.
 * Cordura pura: sin DOM, sin React. Fácil de testear con `node --test`.
 */

import type {
  LightableMood,
  MissionId,
  MissionProgress,
  MissionReward,
  MissionState,
  QueenMission,
  RoomObjectId,
  ThemeTag,
} from '../types/queenhouse';

export interface MissionSnapshot {
  discoveredCount: number;
  totalCount: number;
  wingsVisited: string[];
  themesTried: ThemeTag[];
  rhythmBestScore: number;
  hasSavedLook: boolean;
  hasCapturedPhoto: boolean;
  hasWonCoronation: boolean;
  lightingMoodsSeen: LightableMood[];
}

export const MISSION_REWARDS: Record<MissionId, MissionReward> = {
  'first-steps': { title: 'Paso de Reina', badge: '✦', congrats: 'Has abierto tu primera historia.' },
  'mansion-tour': { title: 'Dueña de la Casa', badge: '♛', congrats: 'Conoces los cinco alas de la mansión.' },
  'story-hunter': { title: 'Coleccionista', badge: '✧', congrats: 'Has descubierto más de la mitad del museo.' },
  'gala-look': { title: 'Estilista Real', badge: '❦', congrats: 'Cinco retos de certamen probados.' },
  'lookbook': { title: 'Curadora', badge: '✎', congrats: 'Tu primer look guardado en el lookbook.' },
  'rhythm-star': { title: 'Estrella del Ritmo', badge: '♪', congrats: 'Puntuación alta en el juego de ritmo.' },
  'photo-diva': { title: 'Diva de Cámara', badge: '◉', congrats: 'Primera foto tomada en el fotomatón.' },
  'queen-crowned': { title: 'Reina Coronada', badge: '♕', congrats: 'Has sido coronada en la pasarela.' },
  'night-owl': { title: 'Reina de la Noche', badge: '☾', congrats: 'Has probado las tres iluminaciones.' },
};

export const QUEEN_MISSIONS: QueenMission[] = [
  {
    id: 'first-steps',
    title: 'Primer paso',
    description: 'Abre tu primera historia en la mansión.',
    goal: 1,
    metric: 'discovered',
    reward: MISSION_REWARDS['first-steps'],
  },
  {
    id: 'mansion-tour',
    title: 'Recorre la mansión',
    description: 'Visita las cinco alas: suite, vestíbulo, pasarela, azotea y estudio.',
    goal: 5,
    metric: 'wings',
    reward: MISSION_REWARDS['mansion-tour'],
  },
  {
    id: 'story-hunter',
    title: 'Cazadora de historias',
    description: 'Descubre la mitad del museo (10 objetos).',
    goal: 10,
    metric: 'discovered',
    reward: MISSION_REWARDS['story-hunter'],
  },
  {
    id: 'gala-look',
    title: 'Estilista de certamen',
    description: 'Prueba los cinco retos de Look con el vestidor.',
    goal: 5,
    metric: 'themes',
    reward: MISSION_REWARDS['gala-look'],
  },
  {
    id: 'lookbook',
    title: 'Guarda un look',
    description: 'Guarda tu primer look en el lookbook.',
    goal: 1,
    metric: 'savedLook',
    reward: MISSION_REWARDS['lookbook'],
  },
  {
    id: 'rhythm-star',
    title: 'Estrella del ritmo',
    description: 'Consigue 1.500 puntos en el Juego Ritmo.',
    goal: 1500,
    metric: 'rhythmScore',
    reward: MISSION_REWARDS['rhythm-star'],
  },
  {
    id: 'photo-diva',
    title: 'Diva de cámara',
    description: 'Toma una foto en el fotomatón.',
    goal: 1,
    metric: 'photo',
    reward: MISSION_REWARDS['photo-diva'],
  },
  {
    id: 'queen-crowned',
    title: 'Reina coronada',
    description: 'Llega a la coronación en la pasarela.',
    goal: 1,
    metric: 'crowned',
    reward: MISSION_REWARDS['queen-crowned'],
  },
  {
    id: 'night-owl',
    title: 'Reina de la noche',
    description: 'Prueba las tres iluminaciones: día, cabaret y pasarela.',
    goal: 3,
    metric: 'moods',
    reward: MISSION_REWARDS['night-owl'],
  },
];

export function createMissionState(): MissionState {
  const completed = {} as Record<MissionId, boolean>;
  for (const m of QUEEN_MISSIONS) completed[m.id] = false;
  return { completed };
}

export function getMissionValue(mission: QueenMission, snap: MissionSnapshot): number {
  switch (mission.metric) {
    case 'discovered':
      return Math.min(snap.discoveredCount, snap.totalCount);
    case 'wings':
      return new Set(snap.wingsVisited).size;
    case 'themes':
      return new Set(snap.themesTried).size;
    case 'savedLook':
      return snap.hasSavedLook ? 1 : 0;
    case 'rhythmScore':
      return snap.rhythmBestScore;
    case 'photo':
      return snap.hasCapturedPhoto ? 1 : 0;
    case 'crowned':
      return snap.hasWonCoronation ? 1 : 0;
    case 'moods':
      return new Set(snap.lightingMoodsSeen).size;
  }
}

export function evaluateMissions(prev: MissionState, snap: MissionSnapshot): MissionProgress[] {
  return QUEEN_MISSIONS.map((mission) => {
    const value = Math.max(0, getMissionValue(mission, snap));
    const progress = Math.min(1, mission.goal > 0 ? value / mission.goal : 1);
    const wasDone = prev.completed[mission.id] === true;
    const done = wasDone || value >= mission.goal;
    return {
      mission,
      value,
      goal: mission.goal,
      progress,
      done,
      justCompleted: done && !wasDone,
    };
  });
}

export function applyMissionSnapshot(prev: MissionState, snap: MissionSnapshot): {
  state: MissionState;
  progress: MissionProgress[];
  newlyCompleted: MissionProgress[];
} {
  const progress = evaluateMissions(prev, snap);
  const newlyCompleted = progress.filter((p) => p.justCompleted);
  if (newlyCompleted.length === 0) {
    return { state: prev, progress, newlyCompleted };
  }
  const completed = { ...prev.completed };
  for (const p of newlyCompleted) completed[p.mission.id] = true;
  return { state: { completed }, progress, newlyCompleted };
}

export function loadMissionState(raw: unknown): MissionState {
  const base = createMissionState();
  if (!raw || typeof raw !== 'object') return base;
  const rec = raw as { completed?: Record<string, unknown> };
  if (!rec.completed || typeof rec.completed !== 'object') return base;
  for (const m of QUEEN_MISSIONS) {
    base.completed[m.id] = rec.completed[m.id] === true;
  }
  return base;
}

export function missionProgressPercent(progress: MissionProgress[]): number {
  if (progress.length === 0) return 0;
  const done = progress.filter((p) => p.done).length;
  return Math.round((done / progress.length) * 100);
}

/** Atajo para tests: ¿qué misión se completa al descubrir un objeto? */
export function missionForObject(_id: RoomObjectId): MissionId {
  return 'first-steps';
}
