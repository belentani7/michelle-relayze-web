/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * MissionChip — muestra el progreso de Misiones de Reina.
 * - Chip compacto arriba a la izquierda con el porcentaje.
 * - Panel desplegable con la lista y barra de progreso por misión.
 * - Botón opcional para silenciar avisos.
 */
import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Trophy, Volume2, VolumeX } from 'lucide-react';
import { missionProgressPercent } from '../game/missions';
import type { MissionProgress } from '../types/queenhouse';

interface MissionChipProps {
  progress: MissionProgress[];
  soundOn: boolean;
  onToggleSound: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const MissionChip: React.FC<MissionChipProps> = ({
  progress,
  soundOn,
  onToggleSound,
  open: openProp,
  onOpenChange,
}) => {
  const [openState, setOpenState] = useState(false);
  const open = openProp ?? openState;
  const setOpen = (next: boolean | ((p: boolean) => boolean)) => {
    const value = typeof next === 'function' ? next(open) : next;
    if (openProp === undefined) setOpenState(value);
    onOpenChange?.(value);
  };
  const percent = missionProgressPercent(progress);
  const doneCount = progress.filter((p) => p.done).length;

  return (
    <div className="pointer-events-auto">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setOpen((p) => !p)}
          aria-expanded={open}
          aria-controls="mission-panel"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4af37]/50 px-2.5 py-1.5 text-[11px] font-semibold text-[#f7e7ce] transition-colors hover:bg-[#3a162c] cursor-pointer"
          style={{ backgroundColor: 'rgba(26, 11, 20, 0.88)' }}
        >
          <Trophy className="w-3.5 h-3.5 text-[#d4af37]" aria-hidden="true" />
          <span>Misiones</span>
          <span className="text-[#f6c3db] font-mono-tabular">
            {doneCount}/{progress.length}
          </span>
          {open ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundOn ? 'Silenciar avisos de misión' : 'Activar avisos de misión'}
          title={soundOn ? 'Avisos de misión: on' : 'Avisos de misión: off'}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4af37]/40 text-[#f7e7ce] transition-colors hover:bg-[#3a162c] cursor-pointer"
          style={{ backgroundColor: 'rgba(26, 11, 20, 0.88)' }}
        >
          {soundOn ? (
            <Volume2 className="w-4 h-4 text-[#e0218a]" aria-hidden="true" />
          ) : (
            <VolumeX className="w-4 h-4 text-[#f6c3db]/70" aria-hidden="true" />
          )}
        </button>
      </div>

      {open && (
        <div
          id="mission-panel"
          className="mt-1.5 w-[min(340px,82vw)] rounded-2xl border border-[#d4af37]/50 p-3 shadow-2xl"
          style={{ backgroundColor: 'rgba(26, 11, 20, 0.95)' }}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-[#fff9fc]">Misiones de Reina</span>
            <span className="text-[11px] font-mono-tabular text-[#f7e7ce]">{percent}%</span>
          </div>
          <div
            className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progreso de misiones"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#e0218a] to-[#d4af37] transition-[width] duration-500"
              style={{ width: `${percent}%` }}
            />
          </div>
          <ul className="space-y-2 max-h-[40dvh] overflow-y-auto queen-scroll pr-1">
            {progress.map(({ mission, value, goal, progress: p, done }) => (
              <li key={mission.id} className="text-left">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-semibold ${done ? 'text-[#d4af37]' : 'text-[#fff9fc]'}`}>
                    {mission.reward.badge} {mission.title}
                  </span>
                  <span className="text-[10px] font-mono-tabular text-[#f6c3db]">
                    {Math.min(value, goal)}/{goal}
                  </span>
                </div>
                <p className="text-[10px] leading-snug text-[#f6c3db]/75">{mission.description}</p>
                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ${
                      done ? 'bg-[#d4af37]' : 'bg-[#e0218a]/80'
                    }`}
                    style={{ width: `${Math.round(p * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
