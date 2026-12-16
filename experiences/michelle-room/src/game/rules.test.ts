import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyLookChange,
  calculateRoomDiscoveryProgress,
  computeRhythmResult,
  createInitialLookHistory,
  createRandomLookForTheme,
  deleteSavedLook,
  evaluateLookForChallenge,
  evaluateRhythmHit,
  formatMiauProposal,
  generateRhythmChart,
  getElevatorFloorY,
  getItemsBySlot,
  getPosterDimensions,
  getSongMilestoneCue,
  redoLookChange,
  resolvePbrMaterialSpec,
  sanitizeDogStyle,
  sanitizeLookState,
  undoLookChange,
  upsertSavedLook,
} from './rules';
import { DEFAULT_DOG_STYLE, DEFAULT_LOOK } from '../content/manifest';

test('evaluateLookForChallenge rewards coherent Supranational look with high score', () => {
  const evalResult = evaluateLookForChallenge(
    {
      dressId: 'dress-supranational-gold',
      hairId: 'hair-royal-updo',
      makeupId: 'makeup-champagne-nude',
      heelsId: 'heels-gold-strappy',
      crownId: 'crown-supranational',
      jewelryId: 'jewelry-diamond-choker',
    },
    'supranational-gold'
  );

  assert.equal(evalResult.matchedThemeCount, 6);
  assert.equal(evalResult.score, 100);
  assert.equal(evalResult.grade, 'Reina Suprema');
});

test('look history supports apply, undo, and redo deterministically including dye & material overrides', () => {
  const initial = createInitialLookHistory();
  const next = applyLookChange(initial, {
    ...initial.current,
    dressId: 'dress-gata-coqueta-cabaret',
    fabricFinish: 'satin',
    dressPrimaryOverride: '#D85A9F',
  });
  assert.equal(next.current.dressId, 'dress-gata-coqueta-cabaret');
  assert.equal(next.current.fabricFinish, 'satin');
  assert.equal(next.current.dressPrimaryOverride, '#D85A9F');
  assert.equal(next.past.length, 1);

  const undone = undoLookChange(next);
  assert.equal(undone.current.dressId, initial.current.dressId);
  assert.equal(undone.future.length, 1);

  const redone = redoLookChange(undone);
  assert.equal(redone.current.dressPrimaryOverride, '#D85A9F');
});

test('createRandomLookForTheme returns valid non-empty IDs for every slot', () => {
  const look = createRandomLookForTheme('gata-coqueta');
  assert.ok(look.dressId);
  assert.ok(look.hairId);
  assert.ok(look.makeupId);
  assert.ok(look.heelsId);
  assert.ok(look.crownId);
  assert.ok(look.jewelryId);
});

test('formatMiauProposal clamps guests and avoids inventing prices', () => {
  const text = formatMiauProposal({
    eventType: 'Show Drag & Vedette',
    city: 'Barcelona',
    guests: 184,
    venueStyle: 'Sala Aquarella',
    services: ['Música en vivo', 'Queen Dolls Showcase'],
  });

  assert.match(text, /180 invitados/);
  assert.match(text, /Barcelona/);
  assert.match(text, /presupuesto se confirman tras revisión/);
  assert.equal(/€|\$/.test(text), false);
});

test('calculateRoomDiscoveryProgress deduplicates discovered object IDs', () => {
  const progress = calculateRoomDiscoveryProgress([
    'cd-gata-coqueta',
    'cd-gata-coqueta',
    'crown-vitrine',
  ]);
  assert.equal(progress.discovered, 2);
  assert.ok(progress.total >= 10);
  assert.ok(progress.percentage > 0 && progress.percentage <= 100);
});

test('getPosterDimensions returns exact aspect ratios and getElevatorFloorY maps wings cleanly', () => {
  assert.deepEqual(getPosterDimensions('4:5'), { width: 640, height: 800, label: '4:5 Póster' });
  assert.deepEqual(getPosterDimensions('1:1'), { width: 720, height: 720, label: '1:1 Feed' });
  assert.deepEqual(getPosterDimensions('9:16'), { width: 630, height: 1120, label: '9:16 Story' });

  assert.equal(getElevatorFloorY('rooftop'), 2.7);
  assert.equal(getElevatorFloorY('bedroom'), 1.15);
  assert.equal(getElevatorFloorY('foyer'), 0.08);
  assert.equal(getElevatorFloorY('studio'), 0.08);
});

test('DEFAULT_LOOK features signature blonde hair and Satén PBR spec matches roughness 0.25, metalness 0', () => {
  assert.equal(DEFAULT_LOOK.hairId, 'hair-platinum-waves');
  assert.equal(DEFAULT_LOOK.fabricFinish, 'satin');
  const hairOptions = getItemsBySlot('hair');
  assert.ok(hairOptions.some((h) => h.id === 'hair-platinum-waves' && /Rubio/i.test(h.name)));

  const satinSpec = resolvePbrMaterialSpec('satin');
  assert.equal(satinSpec.material, 'Satén');
  assert.equal(satinSpec.roughness, 0.25);
  assert.equal(satinSpec.metalness, 0);
});

test('getSongMilestoneCue cycles through 4 iconic cues at 124 BPM', () => {
  assert.equal(getSongMilestoneCue(0.5, 124).cue, '¿Pintalabios? ¡Puesto!');
  assert.equal(getSongMilestoneCue(4.2, 124).cue, '¿Los tacones? ¡Puestos!');
  assert.equal(getSongMilestoneCue(8.2, 124).cue, '¿El perfume? ¡Puesto!');
  assert.equal(getSongMilestoneCue(12.2, 124).cue, '¿La corona? ¡Por supuesto!');
});

test('sanitizeLookState and sanitizeDogStyle recover cleanly from corrupted storage values', () => {
  const safeLook = sanitizeLookState({
    dressId: 'non-existent-id',
    fabricFinish: 'invalid' as never,
    pose: 'unknown' as never,
    blushIntensity: 5,
  });
  assert.equal(safeLook.dressId, DEFAULT_LOOK.dressId);
  assert.equal(safeLook.fabricFinish, 'satin');
  assert.equal(safeLook.pose, 'classic');
  assert.equal(safeLook.blushIntensity, 1);

  const safeDog = sanitizeDogStyle({
    name: '   ',
    collarStyle: 'broken' as never,
  });
  assert.equal(safeDog.name, DEFAULT_DOG_STYLE.name);
  assert.equal(safeDog.collarStyle, 'pearl');
});

test('saved lookbook upsert and delete manage saved looks deterministically', () => {
  const list1 = upsertSavedLook([], 'Gala Dorada', DEFAULT_LOOK, DEFAULT_DOG_STYLE);
  assert.equal(list1.length, 1);
  assert.equal(list1[0].name, 'Gala Dorada');

  const list2 = upsertSavedLook(list1, 'Gala Dorada', { ...DEFAULT_LOOK, pose: 'diva-wave' });
  assert.equal(list2.length, 1);
  assert.equal(list2[0].look.pose, 'diva-wave');

  const list3 = deleteSavedLook(list2, list2[0].id);
  assert.equal(list3.length, 0);
});

test('rhythm chart generation, hit timing evaluation, and result grading behave deterministically', () => {
  const chart = generateRhythmChart('la-gata-coqueta', 118, 24);
  assert.equal(chart.length, 24);
  assert.ok(chart[1].timeSec > chart[0].timeSec);

  assert.equal(evaluateRhythmHit(0.08), 'perfect');
  assert.equal(evaluateRhythmHit(0.24), 'good');
  assert.equal(evaluateRhythmHit(0.5), 'miss');

  const res = computeRhythmResult({ perfect: 22, good: 2, miss: 0 }, 24);
  assert.equal(res.grade, 'Reina del Ritmo');
  assert.ok(res.accuracy >= 95);
  assert.ok(res.score > 7000);
});
