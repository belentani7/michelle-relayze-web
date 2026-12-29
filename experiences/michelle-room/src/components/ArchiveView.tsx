import React from 'react';
import { ArrowLeft, ExternalLink, Music2, Crown, Film, Sparkles } from 'lucide-react';
import {
  DISCOGRAPHY,
  QUEEN_DOLLS_EDITIONS,
  ROOM_OBJECTS,
  SOCIAL_LINKS,
} from '../content/manifest';

interface ArchiveViewProps {
  stageUnavailable?: boolean;
  onClose: () => void;
  onJumpToObject: (id: (typeof ROOM_OBJECTS)[number]['id']) => void;
}

export const ArchiveView: React.FC<ArchiveViewProps> = ({ onClose, onJumpToObject, stageUnavailable = false }) => {
  return (
    <div
      className="fixed inset-0 z-40 overflow-y-auto queen-scroll p-4 sm:p-8"
      style={{ backgroundColor: '#1a0b14' }}
      role={stageUnavailable ? "main" : "dialog"}
      aria-modal={stageUnavailable ? undefined : true}
      aria-label="Archivo Editorial 2D de Michelle Relayze"
    >
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d4af37]/30 pb-6">
          <div>
            <p className="text-xs tracking-[0.2em] text-[#f7e7ce] uppercase">
              Archivo Editorial y Accesibilidad 2D · QUEENHOUSE
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#fff9fc]">
              Michelle Relayze — Universo Verificado
            </h1>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-xl bg-[#e0218a] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#c51877] cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{stageUnavailable ? "Reintentar 3D" : "Volver a la Habitación 3D"}</span>
          </button>
        </div>

        <p className="mt-4 text-sm text-[#f6c3db]">Archivo editorial en revisión. La habitación y el avatar son interpretaciones artísticas; el sonido interactivo no es el máster oficial.</p>
        {stageUnavailable && (
          <p role="status" className="mt-6 rounded-xl border border-[#d4af37]/35 bg-[#250f1d] p-4 text-sm text-[#fff9fc]">
            El entorno 3D no se ha podido iniciar en este dispositivo. Puedes explorar el archivo editorial 2D o reintentar el arranque 3D.
          </p>
        )}

        {/* Discography Section */}
        <section className="mt-8">
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-[#f7e7ce]">
            <Music2 className="w-5 h-5 text-[#e0218a]" aria-hidden="true" />
            <span>Discografía y Música</span>
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {DISCOGRAPHY.map((track) => (
              <article
                key={track.id}
                className="rounded-xl border border-[#d4af37]/35 bg-[#250f1d] p-5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-xl font-bold text-[#fff9fc]">
                    {track.title}
                  </h3>
                  <span className="text-xs text-[#f7e7ce]">{track.releaseDate}</span>
                </div>
                <p className="mt-1 text-xs text-[#f6c3db]">
                  {track.artist} · {track.musicProduction}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#fff9fc]/90">
                  {track.story}
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {track.streamingLinks.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#f7e7ce] hover:text-[#e0218a]"
                    >
                      <span>{link.label}</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Pageant Titles & Queen Dolls */}
        <section className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-[#d4af37]/35 bg-[#250f1d] p-5">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-[#f7e7ce]">
              <Crown className="w-5 h-5 text-[#d4af37]" aria-hidden="true" />
              <span>Coronas y Certámenes</span>
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-[#fff9fc]/90">
              <li>
                <strong className="text-[#f7e7ce]">2024 · Miss T Supranational (Italia):</strong>{' '}
                Primera mujer en la historia en recibir el título internacional.
              </li>
              <li>
                <strong className="text-[#f7e7ce]">2019 · Miss Trans Spain &amp; Miss Congeniality:</strong>{' '}
                Representante de España en Miss Trans Star International (Barcelona).
              </li>
              <li>
                <strong className="text-[#f7e7ce]">Uruguay &amp; Perú:</strong>{' '}
                1.ª Reina Suplente en Perú (Miss Best Smile, Miss Photogenic, Miss Best Body) y
                representación en Miss Ocean Club (Punta del Este).
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-[#d4af37]/35 bg-[#250f1d] p-5">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-[#f7e7ce]">
              <Film className="w-5 h-5 text-[#e0218a]" aria-hidden="true" />
              <span>Televisión, Cine y Queen Dolls</span>
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-[#fff9fc]/90">
              <li>
                <strong className="text-[#f7e7ce]">La Casa de las Reinas (2023):</strong>{' '}
                Creadora, directora y conductora del primer reality trans del mundo (5 episodios,
                10 concursantes, gala Sala Aquarella).
              </li>
              <li>
                <strong className="text-[#f7e7ce]">Cine (IMDb nm13960144):</strong>{' '}
                <em>Mátame</em> (2025, Pau Canivell), <em>Nocturnas</em> (2023),{' '}
                <em>Heels Over Wheels</em> (2022).
              </li>
              {QUEEN_DOLLS_EDITIONS.map((q) => (
                <li key={q.edition}>
                  <strong className="text-[#f7e7ce]">{q.edition}:</strong> {q.guests} — {q.focus}.
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* All 16 Interactive Room Objects */}
        <section className="mt-10">
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-[#f7e7ce]">
            <Sparkles className="w-5 h-5 text-[#e0218a]" aria-hidden="true" />
            <span>Índice Completo de Objetos de la Habitación</span>
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ROOM_OBJECTS.map((obj) => (
              <div
                key={obj.id}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#250f1d] p-4"
              >
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#f7e7ce]">
                    {obj.yearOrEra}
                  </p>
                  <h3 className="mt-1 font-display text-lg font-bold text-[#fff9fc]">
                    {obj.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#f6c3db]">{obj.subtitle}</p>
                  <p className="mt-2 text-xs leading-relaxed text-[#fff9fc]/80">
                    {obj.storyParagraphs[0]}
                  </p>
                </div>
                {!stageUnavailable && (
                <button
                  type="button"
                  onClick={() => onJumpToObject(obj.id)}
                  className="mt-4 w-full rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-[#f7e7ce] transition-colors hover:bg-[#e0218a] hover:text-white cursor-pointer"
                >
                  Enfocar en 3D
                </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Official Verified Links */}
        <footer className="mt-10 border-t border-white/10 pt-6 pb-8">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[#f7e7ce]">
            Canales Oficiales Verificados
          </h2>
          <div className="mt-3 flex flex-wrap gap-4">
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-[#f6c3db] hover:text-[#e0218a]"
              >
                <span>{link.label}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            ))}
          </div>
        </footer>
      </div>
    </div>
  );
};
