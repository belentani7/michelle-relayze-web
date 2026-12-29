/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Quality } from '../engine/graphics';
import React, { useState } from 'react';
import { Cat, Music, Play, RotateCcw, Sliders, Sparkles } from 'lucide-react';
import { synthEngine } from '../audio/synthEngine';

interface PauseModalProps {
  discoveredCount: number;
  totalCount: number;
  quality: Quality;
  onQuality: (quality: Quality) => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnToBox: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  discoveredCount,
  totalCount,
  quality,
  onQuality,
  onResume,
  onRestart,
  onReturnToBox,
}) => {
  const [musicVol, setMusicVol] = useState(() => synthEngine.getMusicVolume());
  const [meowVol, setMeowVol] = useState(() => synthEngine.getMeowVolume());
  const [sparkleVol, setSparkleVol] = useState(() => synthEngine.getSparkleVolume());

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center p-4 overflow-y-auto queen-scroll"
      style={{ backgroundColor: 'rgba(18, 6, 13, 0.88)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Menú de pausa"
    >
      <div
        className="my-auto w-full max-w-md rounded-2xl border border-[#d4af37]/60 p-6 sm:p-7 text-center shadow-2xl space-y-5"
        style={{ backgroundColor: '#220b19' }}
      >
        <div>
          <p className="text-xs tracking-[0.2em] text-[#f7e7ce] uppercase">
            Michelle&apos;s Room · Pausa
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#fff9fc]">
            Entre Bastidores
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-[#f6c3db]/85">
            Has descubierto{' '}
            <span className="font-mono-tabular font-semibold text-[#fff9fc]">
              {discoveredCount} de {totalCount}
            </span>{' '}
            historias interactivas en la habitación.
          </p>
        </div>

        <fieldset className="text-left">
          <legend className="text-sm font-bold text-[#f7e7ce]">Calidad gráfica</legend>
          <div className="mt-2 flex gap-2">
            {(['auto', 'max'] as const).map(mode => (
              <button type="button" key={mode} aria-pressed={quality === mode}
                onClick={() => onQuality(mode)}
                className="min-h-11 flex-1 cursor-pointer rounded-xl border border-[#f5ce92]/60 text-sm font-semibold text-[#fff5eb] aria-pressed:bg-[#f5ce92] aria-pressed:text-[#220b19]">
                {mode === 'max' ? 'Máxima' : 'Automática'}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-[#f6c3db]">
            {quality === 'max' ? 'Mayor definición en la escena y las fotos. Consume más batería.'
              : 'Ajusta la resolución para mantener la fluidez.'}
          </p>
        </fieldset>

        {/* Sound Effect Volume Mixer Panel */}
        <div className="rounded-xl border border-[#d4af37]/40 bg-[#180711] p-4 text-left space-y-3.5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-2">
            <Sliders className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
            <span className="text-xs font-bold text-[#f7e7ce] uppercase tracking-wider">
              Mezclador de Audio &amp; SFX
            </span>
          </div>

          {/* Music Volume */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-[#f6c3db]">
              <span className="flex items-center gap-1.5 font-medium">
                <Music className="w-3.5 h-3.5 text-[#e0218a]" aria-hidden="true" />
                <span>Música Synth</span>
              </span>
              <span className="font-mono-tabular text-[#fff9fc]">
                {Math.round(musicVol * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={musicVol}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setMusicVol(v);
                synthEngine.setMusicVolume(v);
              }}
              aria-label="Volumen de Música Synth"
              className="w-full accent-[#e0218a] cursor-pointer"
            />
          </div>

          {/* Meow & Bark Volume */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-[#f6c3db]">
              <span className="flex items-center gap-1.5 font-medium">
                <Cat className="w-3.5 h-3.5 text-[#f7e7ce]" aria-hidden="true" />
                <span>Maullidos &amp; Guau</span>
              </span>
              <span className="font-mono-tabular text-[#fff9fc]">
                {Math.round(meowVol * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={meowVol}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setMeowVol(v);
                synthEngine.setMeowVolume(v);
              }}
              aria-label="Volumen de Maullidos y Guau"
              className="w-full accent-[#d4af37] cursor-pointer"
            />
          </div>

          {/* Sparkles & Clicks Volume */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-[#f6c3db]">
              <span className="flex items-center gap-1.5 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-[#ff85c8]" aria-hidden="true" />
                <span>Brillos &amp; Clics SFX</span>
              </span>
              <span className="font-mono-tabular text-[#fff9fc]">
                {Math.round(sparkleVol * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={sparkleVol}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setSparkleVol(v);
                synthEngine.setSparkleVolume(v);
              }}
              aria-label="Volumen de Brillos y Clics"
              className="w-full accent-[#ff85c8] cursor-pointer"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#e0218a] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#c51877] cursor-pointer"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>Continuar en la Habitación</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#d4af37]/50 bg-[#2f1223] px-5 py-3 text-sm font-medium text-[#f7e7ce] transition-colors hover:bg-[#411830] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reiniciar Look y Cámara</span>
          </button>

          <button
            type="button"
            onClick={onReturnToBox}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-transparent px-5 py-3 text-sm font-medium text-[#f6c3db] transition-colors hover:bg-white/10 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Volver a la Caja de Colección</span>
          </button>
        </div>
      </div>
    </div>
  );
};
