import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMissionSnapshot,
  createMissionState,
  evaluateMissions,
  loadMissionState,
  type MissionSnapshot,
} from './missions.ts';

const emptySnap: MissionSnapshot = {
  discoveredCount: 0,
  totalCount: 20,
  wingsVisited: [],
  themesTried: [],
  rhythmBestScore: 0,
  hasSavedLook: false,
  hasCapturedPhoto: false,
  hasWonCoronation: false,
  lightingMoodsSeen: [],
};

test('estado inicial: ninguna misión completada', () => {
  const state = createMissionState();
  const progress = evaluateMissions(state, emptySnap);
  assert.equal(progress.length, 9);
  assert.ok(progress.every((p) => !p.done));
});

test('descubrir 1 objeto completa first-steps y detecta justCompleted', () => {
  const prev = createMissionState();
  const res = applyMissionSnapshot(prev, { ...emptySnap, discoveredCount: 1 });
  assert.equal(res.newlyCompleted.length, 1);
  assert.equal(res.newlyCompleted[0].mission.id, 'first-steps');
  assert.equal(res.state.completed['first-steps'], true);
  // Repetir no vuelve a marcar justCompleted
  const again = applyMissionSnapshot(res.state, { ...emptySnap, discoveredCount: 1 });
  assert.equal(again.newlyCompleted.length, 0);
});

test('visitar las cinco alas completa mansion-tour', () => {
  const snap: MissionSnapshot = {
    ...emptySnap,
    wingsVisited: ['bedroom', 'foyer', 'catwalk', 'rooftop', 'studio', 'studio'],
  };
  const progress = evaluateMissions(createMissionState(), snap);
  const tour = progress.find((p) => p.mission.id === 'mansion-tour')!;
  assert.equal(tour.done, true);
  assert.equal(tour.value, 5);
});

test('puntuación de ritmo: 1500 o más completa rhythm-star', () => {
  const snap: MissionSnapshot = { ...emptySnap, rhythmBestScore: 1600 };
  const progress = evaluateMissions(createMissionState(), snap);
  assert.equal(progress.find((p) => p.mission.id === 'rhythm-star')!.done, true);
  const low = evaluateMissions(createMissionState(), { ...emptySnap, rhythmBestScore: 900 });
  assert.equal(low.find((p) => p.mission.id === 'rhythm-star')!.done, false);
});

test('loadMissionState sanea datos corruptos', () => {
  const state = loadMissionState({ completed: { 'first-steps': true, bogus: true } });
  assert.equal(state.completed['first-steps'], true);
  assert.equal(state.completed['photo-diva'], false);
  assert.deepEqual(Object.keys(state.completed).length, 9);
});
