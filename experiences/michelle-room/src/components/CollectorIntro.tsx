import React from 'react';
import { Briefcase, Crown, Sparkles } from 'lucide-react';

interface CollectorIntroProps {
  onStart: () => void;
  onDirectMiau: () => void;
}

export const CollectorIntro: React.FC<CollectorIntroProps> = ({
  onStart,
  onDirectMiau,
}) => {
  return (
    <div
      className="queen-intro pointer-events-none fixed inset-0 z-30 flex flex-col justify-end md:justify-center p-4 sm:p-8"
      role="dialog"
      aria-label="The Queen's Collection — Michelle Relayze"
    >
      {/* Left-docked Collector Crest Panel — keeps the live 3D Collector's Box visible center-right */}
      <div
        className="pointer-events-auto relative w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#d4af37]/75 p-5 sm:p-7 shadow-2xl"
        style={{
          background:
            'linear-gradient(155deg, rgba(42, 12, 30, 0.94) 0%, rgba(22, 8, 17, 0.96) 100%)',
          boxShadow:
            '0 24px 64px rgba(0, 0, 0, 0.65), inset 0 0 0 1px rgba(247, 231, 206, 0.16)',
        }}
      >
        <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-[#f7e7ce]/15" />

        <div className="relative z-10 flex flex-col items-start text-left">
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] text-[#f7e7ce] uppercase">
            <Crown className="w-3.5 h-3.5 text-[#d4af37]" aria-hidden="true" />
            <span>The Queen&apos;s Collection · Edición 2026</span>
          </div>

          <h1 className="mt-2.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#fff9fc] leading-[1.06]">
            MICHELLE RELAYZE
          </h1>
          <p className="mt-1 font-editorial text-lg sm:text-xl italic text-[#f6c3db]">
            Mansión Queenhouse · Get Ready for the Crown
          </p>

          <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#f6c3db]/90">
            Abre la vitrina de coleccionista y explora su mansión 3D interactiva: suite de alta
            costura, vestíbulo con ascensor dorado, azotea sobre Barcelona, reproductor{' '}
            <span className="text-[#fff9fc] font-semibold">La Gata Coqueta</span> (Prod. BELENTANI)
            e <span className="text-[#fff9fc] font-semibold">I&apos;m the Queen</span>, y pasarela
            real.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 w-full">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e0218a] px-5 py-3 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#c51877] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f7e7ce] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Abrir Caja y Entrar</span>
            </button>

            <button
              type="button"
              onClick={onDirectMiau}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#d4af37]/60 bg-[#2a1020] px-4 py-3 text-xs sm:text-sm font-medium text-[#f7e7ce] transition-colors hover:bg-[#3a162c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4af37] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Briefcase className="w-4 h-4" aria-hidden="true" />
              <span>Miau Events</span>
            </button>
          </div>

          <p className="mt-4 text-[11px] text-[#f6c3db]/70">
            Experiencia artística de ficción · Audio sintetizado · Edición en desarrollo
          </p>
        </div>
      </div>
    </div>
  );
};
