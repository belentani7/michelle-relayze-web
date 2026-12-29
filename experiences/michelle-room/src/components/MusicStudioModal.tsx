import React, { useEffect, useState } from 'react';
import {
  Camera,
  Cat,
  Crown,
  Dog,
  FileText,
  Pause,
  Play,
  Sliders,
  Sparkles,
  SprayCan,
  X,
} from 'lucide-react';
import { synthEngine, type StudioStemsState, type SynthTrackId } from '../audio/synthEngine';
import { DISCOGRAPHY } from '../content/manifest';
import type { StudioStemKey } from '../types/queenhouse';

interface MusicStudioModalProps {
  isOpen: boolean;
  activeTrackId: SynthTrackId;
  isMusicPlaying: boolean;
  onSelectTrack: (trackId: SynthTrackId) => void;
  onToggleMusic: () => void;
  onJumpToStudioBooth: () => void;
  onSprayPerfume: () => void;
  onDogTrick: () => void;
  onTriggerPosePulse: () => void;
  onClose: () => void;
}

const STEM_LABELS: { key: StudioStemKey; label: string }[] = [
  { key: 'drums', label: 'Batería' },
  { key: 'bass', label: 'Bajo' },
  { key: 'lead', label: 'Melodía' },
  { key: 'pad', label: 'Coros & Pad' },
];

export const MusicStudioModal: React.FC<MusicStudioModalProps> = ({
  isOpen,
  activeTrackId,
  isMusicPlaying,
  onSelectTrack,
  onToggleMusic,
  onJumpToStudioBooth,
  onSprayPerfume,
  onDogTrick,
  onTriggerPosePulse,
  onClose,
}) => {
  const [stems, setStems] = useState<StudioStemsState>(() => synthEngine.getStems());
  const [bpm, setBpm] = useState<number>(() => synthEngine.getActiveBpm());
  const [bars, setBars] = useState<number[]>(() => Array(16).fill(0.15));

  useEffect(() => {
    setBpm(synthEngine.getActiveBpm());
  }, [activeTrackId, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const id = window.setInterval(() => {
      setBars(synthEngine.getSpectrumBars(16));
    }, 65);
    return () => window.clearInterval(id);
  }, [isOpen]);

  if (!isOpen) return null;

  const activeTrack = DISCOGRAPHY.find((t) => t.id === activeTrackId) ?? DISCOGRAPHY[0];

  const handleToggleStem = (key: StudioStemKey) => {
    const next = !stems[key];
    synthEngine.setStemEnabled(key, next);
    setStems(synthEngine.getStems());
    synthEngine.playClick();
  };

  const handleBpmChange = (nextBpm: number) => {
    setBpm(nextBpm);
    synthEngine.setBpmOverride(nextBpm);
  };

  return (
    <aside
      className="fixed right-3 sm:right-4 top-[4.5rem] sm:top-[5.5rem] bottom-[8.25rem] sm:bottom-[8.75rem] z-20 w-[calc(100vw-1.5rem)] sm:w-[calc(100vw-2rem)] max-w-md flex flex-col overflow-hidden rounded-2xl border border-[#d4af37]/60 shadow-2xl"
      style={{ backgroundColor: 'rgba(26, 11, 20, 0.96)' }}
      aria-label="Estudio Musical y Mesa BELENTANI"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-3.5">
        <div>
          <p className="text-[11px] font-medium tracking-[0.16em] text-[#f7e7ce] uppercase">
            Estudio Musical · Prod. BELENTANI
          </p>
          <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-[#fff9fc]">
            Cabina &amp; Mesa de Mezclas
          </h2>
          <p className="mt-1 text-xs text-[#f6c3db]">Audio sintetizado del juego, no grabaciones oficiales.</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar estudio musical"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 text-[#f6c3db] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Studio Controls */}
      <div className="flex-1 overflow-y-auto queen-scroll px-5 py-4 space-y-4">
        {/* Track Selector + Transport */}
        <div className="rounded-xl border border-[#e0218a]/50 bg-[#250e1c] p-3.5 space-y-3">
          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#180711] p-1">
            {DISCOGRAPHY.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => onSelectTrack(track.id)}
                className={`rounded-md px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer truncate ${
                  activeTrackId === track.id
                    ? 'bg-[#e0218a] text-white'
                    : 'text-[#f6c3db] hover:text-white'
                }`}
              >
                {track.title}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-base font-bold text-white truncate">
                {activeTrack.title}
              </p>
              <p className="text-xs text-[#f6c3db] truncate">
                {activeTrack.artist} · {activeTrack.musicProduction}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleMusic}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#e0218a] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#c51877] cursor-pointer"
            >
              {isMusicPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reproducir</span>
                </>
              )}
            </button>
          </div>

          {/* 16-Bar Spectrum Visualizer */}
          <div
            className="flex h-16 items-end gap-1 rounded-lg border border-white/10 bg-[#14060e] px-2.5 py-2"
            aria-label="Visualizador de espectro musical"
          >
            {bars.map((val, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-t-sm transition-all duration-75"
                style={{
                  height: `${Math.round(val * 100)}%`,
                  background:
                    idx % 2 === 0
                      ? 'linear-gradient(180deg, #ff85c0 0%, #e0218a 100%)'
                      : 'linear-gradient(180deg, #fff4d2 0%, #d4af37 100%)',
                }}
              />
            ))}
          </div>
        </div>

        {/* Stems Mixer + BPM */}
        <div className="rounded-xl border border-[#d4af37]/35 bg-[#250e1c] p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#f7e7ce]">
              <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
              Pistas de Mezcla
            </span>
            <span className="font-mono-tabular text-xs text-[#f6c3db]">{bpm} BPM</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {STEM_LABELS.map((s) => {
              const active = stems[s.key];
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => handleToggleStem(s.key)}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#e0218a] bg-[#e0218a]/25 text-white'
                      : 'border-white/10 bg-[#180711] text-[#f6c3db]/60'
                  }`}
                >
                  <span>{s.label}</span>
                  <span className="text-[10px] uppercase">
                    {active ? 'ON' : 'MUTE'}
                  </span>
                </button>
              );
            })}
          </div>

          <label className="block text-xs text-[#f6c3db]">
            Velocidad / Tempo ({bpm} BPM)
            <input
              type="range"
              min={96}
              max={140}
              step={1}
              value={bpm}
              onChange={(e) => handleBpmChange(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#d4af37]"
            />
          </label>
        </div>

        {/* Playable Studio Soundboard & 3D Triggers */}
        <div className="rounded-xl border border-white/15 bg-[#250e1c] p-3.5 space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#f7e7ce]">
            Sampler &amp; Efectos en Vivo
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                synthEngine.playMeow();
                onTriggerPosePulse();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#e0218a]/50 bg-[#321226] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#491936] cursor-pointer"
            >
              <Cat className="w-3.5 h-3.5 text-[#ff85c0]" aria-hidden="true" />
              <span>¡Miau Coqueta!</span>
            </button>

            <button
              type="button"
              onClick={() => {
                synthEngine.playBark();
                onDogTrick();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#f6c3db]/40 bg-[#321226] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#491936] cursor-pointer"
            >
              <Dog className="w-3.5 h-3.5 text-[#f7e7ce]" aria-hidden="true" />
              <span>Guau Princesa</span>
            </button>

            <button
              type="button"
              onClick={() => {
                synthEngine.playPerfumeChiff();
                onSprayPerfume();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#f7e7ce]/40 bg-[#321226] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#491936] cursor-pointer"
            >
              <SprayCan className="w-3.5 h-3.5 text-[#f7e7ce]" aria-hidden="true" />
              <span>Bruma Perfume</span>
            </button>

            <button
              type="button"
              onClick={() => {
                synthEngine.playVocalChop();
                onTriggerPosePulse();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/50 bg-[#321226] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#491936] cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 text-[#d4af37]" aria-hidden="true" />
              <span>Acorde Diva</span>
            </button>
          </div>
        </div>

        {/* Letra de Cabina para Ensayo */}
        {activeTrack.lyricsExcerpt.length > 0 && (
          <div className="rounded-xl border border-[#d4af37]/30 bg-[#250e1c] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#f7e7ce]">
                <FileText className="w-3.5 h-3.5 text-[#e0218a]" aria-hidden="true" />
                <span>Letra de Ensayo · {activeTrack.keySignature}</span>
              </span>
            </div>
            <div className="max-h-32 overflow-y-auto queen-scroll rounded-lg border border-white/10 bg-[#14060e] px-3 py-2.5 space-y-1 text-xs leading-relaxed text-[#fff9fc]/90 italic">
              {activeTrack.lyricsExcerpt.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          </div>
        )}

        {/* Camera shortcut to physical 3D Vocal Booth & Softbox Studio */}
        <button
          type="button"
          onClick={onJumpToStudioBooth}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] px-4 py-2.5 text-xs font-bold text-[#1a0b14] transition-colors hover:bg-[#e8c652] cursor-pointer"
        >
          <Camera className="w-4 h-4" aria-hidden="true" />
          <span>Enfocar Cabina Vocal y Photocall 3D</span>
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
};
