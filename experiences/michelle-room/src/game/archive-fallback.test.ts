import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ArchiveView } from '../components/ArchiveView';

const actions = { onClose: () => undefined, onJumpToObject: () => undefined };

test('archivo alternativo muestra contenido y reintento sin controles 3D inoperantes', () => {
  const html = renderToStaticMarkup(React.createElement(ArchiveView, { ...actions, stageUnavailable: true }));
  assert.match(html, /role="main"/);
  assert.match(html, /role="status"/);
  assert.match(html, /Reintentar 3D/);
  assert.match(html, /Discografía y Música/);
  assert.doesNotMatch(html, /Enfocar en 3D|aria-modal/);
});

test('el archivo modal normal conserva sus controles 3D', () => {
  const html = renderToStaticMarkup(React.createElement(ArchiveView, actions));
  assert.match(html, /role="dialog"/);
  assert.match(html, /aria-modal="true"/);
  assert.match(html, /Enfocar en 3D/);
  assert.match(html, /Volver a la Habitación 3D/);
});
