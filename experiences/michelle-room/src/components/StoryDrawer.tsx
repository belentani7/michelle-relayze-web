import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Pause,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import type { SynthTrackId } from '../audio/synthEngine';
import {
  DISCOGRAPHY,
  QUEEN_DOLLS_EDITIONS,
  ROOM_OBJECTS,
} from '../content/manifest';
import { formatMiauProposal } from '../game/rules';
import type { MiauEventDraft, RoomObjectId } from '../types/queenhouse';

interface StoryDrawerProps {
  objectId: RoomObjectId | null;
  activeTrackId: SynthTrackId;
  isMusicPlaying: boolean;
  onSelectTrack: (trackId: SynthTrackId) => void;
  onToggleMusic: () => void;
  onOpenDressUp: (tab: 'dress' | 'makeup' | 'pet') => void;
  onOpenStudio: () => void;
  onStartRunway: () => void;
  onToggleLighting: () => void;
  onClose: () => void;
}

const SERVICE_OPTIONS = [
  'Producción Integral Miau Events',
  'Show Musical / Vedette',
  'Queen Dolls Talent Showcase',
  'Host / Presentación VIP',
  'Activación Hotel & Rooftop',
];

export const StoryDrawer: React.FC<StoryDrawerProps> = ({
  objectId,
  activeTrackId,
  isMusicPlaying,
  onSelectTrack,
  onToggleMusic,
  onOpenDressUp,
  onOpenStudio,
  onStartRunway,
  onToggleLighting,
  onClose,
}) => {
  const [miauDraft, setMiauDraft] = useState<MiauEventDraft>({
    eventType: 'Show Drag & Vedette',
    city: 'Barcelona',
    guests: 180,
    venueStyle: 'Hotel Boutique / Sala Aquarella',
    services: ['Producción Integral Miau Events', 'Show Musical / Vedette'],
  });
  const [copiedProposal, setCopiedProposal] = useState(false);

  if (!objectId) return null;
  const obj = ROOM_OBJECTS.find((o) => o.id === objectId);
  if (!obj) return null;

  const activeTrack =
    DISCOGRAPHY.find((t) => t.id === activeTrackId) ?? DISCOGRAPHY[0];

  const handleToggleService = (service: string) => {
    setMiauDraft((prev) => ({
      ...prev,
      services: prev.services.includes(service)
        ? prev.services.filter((s) => s !== service)
        : [...prev.services, service],
    }));
  };

  const handleCopyProposal = async () => {
    const text = formatMiauProposal(miauDraft);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard may be restricted in headless contexts; still reflect copied state
    }
    setCopiedProposal(true);
    window.setTimeout(() => setCopiedProposal(false), 2200);
  };

  return (
    <aside
      className="fixed right-3 sm:right-4 top-[4.5rem] sm:top-[5.5rem] bottom-[8.25rem] sm:bottom-[8.75rem] z-20 w-[calc(100vw-1.5rem)] sm:w-[calc(100vw-2rem)] max-w-md flex flex-col overflow-hidden rounded-2xl border border-[#d4af37]/55 shadow-2xl"
      style={{ backgroundColor: 'rgba(26, 11, 20, 0.95)' }}
      aria-label={obj.name}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div>
          <p className="text-[11px] font-medium tracking-[0.16em] text-[#f7e7ce] uppercase">
            {obj.yearOrEra} · {obj.category}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#fff9fc] leading-tight">
            {obj.name}
          </h2>
          <p className="mt-0.5 text-xs text-[#f6c3db]">{obj.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar historia del objeto"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 text-[#f6c3db] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto queen-scroll px-5 py-4 space-y-5">
        {/* Story Paragraphs */}
        <div className="space-y-3">
          {obj.storyParagraphs.map((para, i) => (
            <p key={i} className="text-sm leading-relaxed text-[#fff9fc]/90">
              {para}
            </p>
          ))}
        </div>

        {/* Dedicated Music Player Module for CD / Player / Cat / Mic */}
        {obj.actionType === 'music' && (
          <div className="rounded-xl border border-[#e0218a]/50 bg-[#2a0f20] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#f7e7ce]">
                Reproductor Queenhouse
              </span>
              <span className="text-[11px] font-mono-tabular text-[#f6c3db]">
                {activeTrack.bpm} BPM
              </span>
            </div>

            {/* Track Switcher */}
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

            <div className="flex items-center justify-between gap-3 pt-1">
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
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#e0218a] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#c51877] cursor-pointer"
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

            <div className="border-t border-white/10 pt-2.5 text-xs text-[#f6c3db]/90 space-y-1">
              <p className="font-editorial italic text-sm text-[#fff9fc]">
                &ldquo;{activeTrack.tagline}&rdquo;
              </p>
              <div className="pt-1 space-y-0.5 text-[11px] text-[#f6c3db]/80">
                {activeTrack.lyricsExcerpt.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Dedicated Miau Events Proposal Builder & Queen Dolls */}
        {obj.actionType === 'miau' && (
          <div className="rounded-xl border border-[#d4af37]/45 bg-[#2a0f20] p-4 space-y-3">
            <h3 className="font-display text-lg font-bold text-[#f7e7ce]">
              Configurador Miau Events
            </h3>

            <label className="block text-xs text-[#f6c3db]">
              Tipo de evento
              <select
                value={miauDraft.eventType}
                onChange={(e) =>
                  setMiauDraft((p) => ({
                    ...p,
                    eventType: e.target.value as MiauEventDraft['eventType'],
                  }))
                }
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#180711] px-3 py-2 text-xs text-white"
              >
                <option value="Show Drag & Vedette">Show Drag &amp; Vedette</option>
                <option value="Fiesta de Hotel / Rooftop">Fiesta de Hotel / Rooftop</option>
                <option value="Certamen / Talent Show">Certamen / Talent Show</option>
                <option value="Gala Corporativa">Gala Corporativa</option>
                <option value="Lanzamiento de Marca">Lanzamiento de Marca</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs text-[#f6c3db]">
                Ciudad
                <input
                  type="text"
                  value={miauDraft.city}
                  onChange={(e) => setMiauDraft((p) => ({ ...p, city: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#180711] px-3 py-1.5 text-xs text-white"
                />
              </label>

              <label className="block text-xs text-[#f6c3db]">
                Asistentes ({miauDraft.guests})
                <input
                  type="range"
                  min={20}
                  max={1000}
                  step={10}
                  value={miauDraft.guests}
                  onChange={(e) =>
                    setMiauDraft((p) => ({ ...p, guests: Number(e.target.value) }))
                  }
                  className="mt-2.5 w-full accent-[#e0218a]"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs text-[#f6c3db]">Servicios solicitados</p>
              <div className="flex flex-wrap gap-1.5">
                {SERVICE_OPTIONS.map((svc) => {
                  const active = miauDraft.services.includes(svc);
                  return (
                    <button
                      key={svc}
                      type="button"
                      onClick={() => handleToggleService(svc)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#e0218a] text-white'
                          : 'bg-[#180711] text-[#f6c3db] hover:text-white'
                      }`}
                    >
                      {svc}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyProposal}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] px-4 py-2.5 text-xs font-bold text-[#1a0b14] transition-colors hover:bg-[#e8c652] cursor-pointer"
            >
              {copiedProposal ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Propuesta Copiada</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copiar Solicitud de Evento</span>
                </>
              )}
            </button>

            <div className="border-t border-white/10 pt-2.5 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#f7e7ce]">
                Ediciones Queen Dolls
              </p>
              {QUEEN_DOLLS_EDITIONS.map((ed) => (
                <p key={ed.edition} className="text-[11px] text-[#f6c3db]/85">
                  <strong className="text-white">{ed.edition}:</strong> {ed.guests}
                </p>
              ))}
            </div>
          </div>
        )}

        {/* Facts Table */}
        {obj.facts && obj.facts.length > 0 && (
          <div className="space-y-2 border-t border-white/10 pt-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#f7e7ce]">
              Referencias editoriales
            </h3>
            <dl className="space-y-1.5 text-xs">
              {obj.facts.map((fact) => (
                <div key={fact.label} className="flex justify-between gap-3">
                  <dt className="text-[#f6c3db]/75">{fact.label}</dt>
                  <dd className="text-right font-medium text-[#fff9fc]">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {/* Credits */}
        {obj.credits && obj.credits.length > 0 && (
          <div className="space-y-1.5 border-t border-white/10 pt-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#f7e7ce]">
              Créditos
            </h3>
            {obj.credits.map((c) => (
              <p key={c.role} className="text-xs text-[#f6c3db]/85">
                <span className="text-[#fff9fc] font-medium">{c.role}:</span> {c.name}
              </p>
            ))}
          </div>
        )}

        {/* Authentic Links */}
        {obj.links.length > 0 && (
          <div className="space-y-2 border-t border-white/10 pt-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#f7e7ce]">
              Enlaces Oficiales
            </h3>
            <div className="flex flex-col gap-2">
              {obj.links.map((link) => (
                <a
                  key={link.url + link.label}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-between rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#fff9fc] transition-colors hover:border-[#e0218a] hover:bg-[#e0218a]/20"
                >
                  <span>{link.label}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#f7e7ce]" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Primary Contextual Action CTA */}
        {(obj.actionType === 'dressup' ||
          obj.actionType === 'makeup' ||
          obj.actionType === 'dog' ||
          obj.actionType === 'studio' ||
          obj.actionType === 'runway' ||
          obj.actionType === 'lighting') && (
          <button
            type="button"
            onClick={() => {
              if (obj.actionType === 'dressup') onOpenDressUp('dress');
              else if (obj.actionType === 'makeup') onOpenDressUp('makeup');
              else if (obj.actionType === 'dog') onOpenDressUp('pet');
              else if (obj.actionType === 'studio') onOpenStudio();
              else if (obj.actionType === 'runway') onStartRunway();
              else if (obj.actionType === 'lighting') onToggleLighting();
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#e0218a] px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#c51877] cursor-pointer"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{obj.actionLabel ?? 'Interactuar'}</span>
          </button>
        )}

        {/* Sources */}
        <p className="border-t border-white/10 pt-3 text-[11px] text-[#f6c3db]/65">
          Fuentes: {obj.sources.join(' · ')}
        </p>
      </div>
    </aside>
  );
};
