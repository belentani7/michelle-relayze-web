import React from 'react';
import {
  BookOpen,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronUp,
  Compass,
  Crown,
  Disc3,
  Dog,
  Gamepad2,
  Moon,
  Pause,
  RotateCcw,
  Shirt,
  Sliders,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Camera,
  Clapperboard,
} from 'lucide-react';
import { MANSION_WINGS, ROOM_OBJECTS } from '../content/manifest';
import type { LightingMood, MansionWingId, RoomObjectId } from '../types/queenhouse';

interface RoomHUDProps {
  hoveredObjectId: RoomObjectId | null;
  selectedObjectId: RoomObjectId | null;
  activeWing: MansionWingId;
  isCinematicTour: boolean;
  discoveredCount: number;
  totalCount: number;
  lightingMood: LightingMood;
  isMuted: boolean;
  isMusicPlaying: boolean;
  isDockCollapsed: boolean;
  onToggleDock: () => void;
  onToggleLighting: () => void;
  onToggleMute: () => void;
  onToggleTour: () => void;
  onSelectWing: (wingId: MansionWingId) => void;
  onOpenArchive: () => void;
  onPause: () => void;
  isTheaterMode?: boolean;
  onToggleTheater?: () => void;
  onSelectObject: (id: RoomObjectId) => void;
  onOpenDressUp: () => void;
  onOpenDogDressUp: () => void;
  onOpenMusic: () => void;
  onPhoto: () => void;
  onOpenStudio: () => void;
  onOpenRhythmGame: () => void;
  onOpenMiau: () => void;
  onStartRunway: () => void;
  onResetCamera: () => void;
}

export const RoomHUD: React.FC<RoomHUDProps> = ({
  hoveredObjectId,
  selectedObjectId,
  activeWing,
  isCinematicTour,
  discoveredCount,
  totalCount,
  lightingMood,
  isMuted,
  isMusicPlaying,
  isDockCollapsed,
  onToggleDock,
  onToggleLighting,
  onToggleMute,
  onToggleTour,
  onSelectWing,
  onOpenArchive,
  onPause,
  isTheaterMode = false,
  onToggleTheater,
  onSelectObject,
  onOpenDressUp,
  onOpenDogDressUp,
  onOpenMusic,
  onPhoto,
  onOpenStudio,
  onOpenRhythmGame,
  onOpenMiau,
  onStartRunway,
  onResetCamera,
}) => {
  const hoveredObj = hoveredObjectId
    ? ROOM_OBJECTS.find((o) => o.id === hoveredObjectId)
    : null;

  return (
    <div className="queen-hud pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
      {/* Top Perimeter Bar: Left Identity + Right Compact Utilities */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left Brand + Discovery Counter */}
        <div
          className="pointer-events-auto rounded-xl border border-[#d4af37]/40 px-3 py-2 sm:px-4 sm:py-2.5"
          style={{ backgroundColor: 'rgba(26, 11, 20, 0.88)' }}
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-3">
            <span className="font-display text-sm sm:text-lg font-bold tracking-tight text-[#fff9fc] whitespace-nowrap">
              QUEENHOUSE · MICHELLE
            </span>
            <span className="text-[11px] sm:text-xs text-[#f7e7ce] font-mono-tabular whitespace-nowrap">
              {discoveredCount}/{totalCount} historias
            </span>
          </div>
          <p className="hidden sm:block mt-0.5 text-[11px] text-[#f6c3db]/80">
            Get Ready for the Crown · Mansión 3D Interactiva
          </p>
        </div>

        {/* Center Hover Prompt when pointing at 3D object */}
        {hoveredObj && (
          <div
            className="hidden md:flex items-center gap-2 rounded-xl border border-[#e0218a]/70 px-4 py-2 text-xs text-[#fff9fc]"
            style={{ backgroundColor: 'rgba(26, 11, 20, 0.92)' }}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#f7e7ce]" aria-hidden="true" />
            <span className="font-semibold">{hoveredObj.name}</span>
            <span className="text-[#f6c3db]">· {hoveredObj.subtitle}</span>
          </div>
        )}

        {/* Top-Right Compact Utility Icon Buttons: rejilla 4+3 en móvil, fila en escritorio */}
        <div className="pointer-events-auto grid grid-cols-4 justify-items-end gap-1 sm:flex sm:items-center sm:gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleTour();
            }}
            aria-label={isCinematicTour ? 'Detener Tour 3D' : 'Iniciar Tour Cinemático 3D'}
            title="Tour Cinemático 3D"
            className={`flex h-9 sm:h-10 items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              isCinematicTour
                ? 'border-[#e0218a] bg-[#e0218a] text-white'
                : 'border-[#d4af37]/40 text-[#f7e7ce] hover:bg-[#3a162c]'
            }`}
            style={
              isCinematicTour ? undefined : { backgroundColor: 'rgba(26, 11, 20, 0.88)' }
            }
          >
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span className="hidden md:inline">
              {isCinematicTour ? 'Parar Tour' : 'Tour 3D'}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onResetCamera();
            }}
            aria-label="Vista general de la mansión"
            title="Vista general"
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[#d4af37]/40 text-[#f7e7ce] transition-colors hover:bg-[#3a162c] cursor-pointer"
            style={{ backgroundColor: 'rgba(26, 11, 20, 0.88)' }}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleLighting();
            }}
            aria-label={`Cambiar iluminación (actual: ${lightingMood})`}
            title="Iluminación (Día / Cabaret / Pasarela)"
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[#d4af37]/40 text-[#f7e7ce] transition-colors hover:bg-[#3a162c] cursor-pointer"
            style={{ backgroundColor: 'rgba(26, 11, 20, 0.88)' }}
          >
            {lightingMood === 'daylight' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-[#ff85c8]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={isMuted ? 'Activar sonido [M]' : 'Silenciar sonido [M]'}
            title="Sonido [M]"
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[#d4af37]/40 text-[#f7e7ce] transition-colors hover:bg-[#3a162c] cursor-pointer"
            style={{ backgroundColor: 'rgba(26, 11, 20, 0.88)' }}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-[#f6c3db]/70" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#e0218a]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenArchive();
            }}
            aria-label="Modo Archivo 2D accesible"
            title="Archivo 2D"
            className="flex h-9 sm:h-10 items-center gap-1.5 rounded-xl border border-[#d4af37]/40 px-2.5 sm:px-3 text-xs font-medium text-[#f7e7ce] transition-colors hover:bg-[#3a162c] cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: 'rgba(26, 11, 20, 0.88)' }}
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Archivo 2D</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pausa [P]"
            title="Pausa [P]"
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[#d4af37]/40 text-[#f7e7ce] transition-colors hover:bg-[#3a162c] cursor-pointer"
            style={{ backgroundColor: 'rgba(26, 11, 20, 0.88)' }}
          >
            <Pause className="w-4 h-4" aria-hidden="true" />
          </button>

          {onToggleTheater && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleTheater();
              }}
              aria-pressed={isTheaterMode}
              aria-label={isTheaterMode ? 'Salir del modo cine [C]' : 'Modo cine [C]'}
              title="Modo cine [C] — oculta el HUD"
              className={`flex h-9 sm:h-10 items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                isTheaterMode
                  ? 'border-[#e0218a] bg-[#e0218a] text-white'
                  : 'border-[#d4af37]/40 text-[#f7e7ce] hover:bg-[#3a162c]'
              }`}
              style={isTheaterMode ? undefined : { backgroundColor: 'rgba(26, 11, 20, 0.88)' }}
            >
              <Clapperboard className="w-4 h-4" aria-hidden="true" />
              <span className="hidden md:inline">{isTheaterMode ? 'Salir cine' : 'Modo cine'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Collapsible Control Dock (Zero Center Occlusion) */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={onToggleDock}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-[#d4af37]/40 px-3 py-1 text-[11px] font-medium text-[#f7e7ce] transition-colors hover:bg-[#3a162c] cursor-pointer"
          style={{ backgroundColor: 'rgba(26, 11, 20, 0.9)' }}
        >
          {isDockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mostrar Controles [H]</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ocultar Controles [H]</span>
            </>
          )}
        </button>

        {!isDockCollapsed && (
          <div
            className="pointer-events-auto w-full max-w-5xl rounded-2xl border border-[#d4af37]/50 px-3 py-2.5 shadow-xl space-y-2"
            style={{ backgroundColor: 'rgba(26, 11, 20, 0.92)' }}
          >
            {/* Row 1: Primary Experience Tabs + Golden Elevator Wings */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-[760px]:overflow-x-auto max-[760px]:flex-nowrap min-w-0">
                <button
                  type="button"
                  onClick={onOpenDressUp}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#e0218a] px-2.5 sm:px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#c51877] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Shirt className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Vestidor</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenDogDressUp}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#ff85c0]/50 bg-[#2d1022] px-2.5 sm:px-3 py-2 text-xs font-medium text-[#fff9fc] transition-colors hover:bg-[#411732] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Dog className="w-3.5 h-3.5 text-[#ff85c0]" aria-hidden="true" />
                  <span>Mascota</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenMusic}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#e0218a]/60 bg-[#2d1022] px-2.5 sm:px-3 py-2 text-xs font-medium text-[#fff9fc] transition-colors hover:bg-[#411732] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Disc3
                    className={`w-3.5 h-3.5 text-[#f6c3db] ${isMusicPlaying ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isMusicPlaying ? 'Sonando · CD' : 'CD La Gata'}</span>
                </button>

                <button
                  type="button"
                  onClick={onPhoto}
                  aria-label="Abrir Fotomatón"
                  className="inline-flex items-center gap-1.5 shrink-0 rounded-xl border border-[#ffe4cd]/60 bg-[#ffe4cd] px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#321328] transition-colors hover:bg-[#fff1e2] cursor-pointer whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Fotomatón</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenStudio}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#f7e7ce]/40 bg-[#250f1d] px-2.5 sm:px-3 py-2 text-xs font-medium text-[#f7e7ce] transition-colors hover:bg-[#38162c] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Sliders className="w-3.5 h-3.5 text-[#d4af37]" aria-hidden="true" />
                  <span>Estudio</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenRhythmGame}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#e0218a] bg-[#3a1228] px-2.5 sm:px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#521838] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Gamepad2 className="w-3.5 h-3.5 text-[#f7e7ce]" aria-hidden="true" />
                  <span>Juego Ritmo</span>
                </button>

                <button
                  type="button"
                  onClick={onStartRunway}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4af37]/60 bg-[#2d1a10] px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#f7e7ce] transition-colors hover:bg-[#422718] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Crown className="w-3.5 h-3.5 text-[#d4af37]" aria-hidden="true" />
                  <span>Pasarela</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenMiau}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#f6c3db]/30 bg-[#250f1d] px-2.5 sm:px-3 py-2 text-xs font-medium text-[#f6c3db] transition-colors hover:bg-[#38162c] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Miau Events</span>
                </button>
              </div>

              {/* Golden Elevator / Mansion Wings Quick Selector */}
              <div className="flex items-center gap-1 overflow-x-auto queen-scroll">
                <Building2 className="w-3.5 h-3.5 text-[#d4af37] shrink-0 mr-1 hidden sm:block" aria-hidden="true" />
                {MANSION_WINGS.map((wing) => {
                  const isCurrent = activeWing === wing.id;
                  return (
                    <button
                      key={wing.id}
                      type="button"
                      onClick={() => onSelectWing(wing.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isCurrent
                          ? 'bg-[#d4af37] text-[#1a0b14]'
                          : 'bg-[#2a1020] text-[#f7e7ce] hover:bg-[#3d1830]'
                      }`}
                    >
                      {wing.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 2: Quick Object Explorer Strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto queen-scroll pt-1.5 border-t border-white/10">
              {ROOM_OBJECTS.map((obj) => {
                const isActive = selectedObjectId === obj.id;
                return (
                  <button
                    key={obj.id}
                    type="button"
                    onClick={() => onSelectObject(obj.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#e0218a] text-white'
                        : 'bg-white/5 text-[#f6c3db] hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    {obj.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
