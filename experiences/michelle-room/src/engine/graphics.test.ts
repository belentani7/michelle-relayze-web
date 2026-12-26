import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultQuality, renderRatio } from './graphics';
import { gownGeometry } from './couture';

test('la preferencia válida prevalece sobre el perfil recomendado', () => {
  assert.equal(defaultQuality(null, false, false), 'max');
  assert.equal(defaultQuality(null, true, false), 'auto');
  assert.equal(defaultQuality('unknown', false, true), 'auto');
  assert.equal(defaultQuality('max', true, true), 'max');
  assert.equal(defaultQuality('auto', false, false), 'auto');
});

test('la calidad máxima aumenta el detalle sin exceder el presupuesto', () => {
  for (const mobile of [true, false]) {
    for (const software of [true, false]) {
      const ratio = (width: number, height: number, dpr: number, quality: 'max'|'auto') =>
        renderRatio({ width, height, dpr, mobile, software, quality, maxSize: 4096 });
      assert.ok(ratio(800, 600, 1, 'max') > ratio(800, 600, 1, 'auto'));
      for (const [w,h] of [[390,844],[3840,2160],[9000,160],[1,1]]) {
        const scale = ratio(w, h, 4, 'max');
        assert.ok(scale > 0 && scale * Math.max(w, h) <= 4096);
        assert.ok(scale ** 2 * w * h <= (software ? 1800000 : mobile ? 2200000 : 5000000) + 1);
      }
    }
  }
});

test('falda y tul cierran la costura y mantienen el tul sobre el satén', () => {
  const satin = gownGeometry(false);
  const tulle = gownGeometry(true);
  const a = satin.getAttribute('position');
  const b = tulle.getAttribute('position');
  const n = satin.getAttribute('normal');
  const stride = satin.parameters.points.length;
  for (let i = 0; i < a.count; i++) {
    assert.ok(Math.hypot(a.getX(i), a.getZ(i)) < Math.hypot(b.getX(i), b.getZ(i)));
    assert.ok(n.getX(i)*a.getX(i) + n.getZ(i)*a.getZ(i) > 0);
    if (i < stride) {
      const j = a.count - stride + i;
      assert.ok(Math.abs(a.getX(i) - a.getX(j)) < 1e-6);
      assert.ok(Math.abs(n.getX(i) - n.getX(j)) < 1e-6);
    }
  }
});
