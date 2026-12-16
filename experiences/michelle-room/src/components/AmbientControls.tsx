/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * AmbientControls.tsx — botón flotante para encender el ambiente sonoro y
 * regular su volumen. Compacto, accesible y sin dependencias externas.
 * El deslizador se despliega bajo demanda para no tapar la escena 3D.
 */
import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Music2, Music4 } from 'lucide-react';

interface AmbientControlsProps {
  enabled: boolean;
  volume: number;
  onToggle: () => void;
  onVolumeChange: (v: number) => void;
}

export const AmbientControls: React.FC<AmbientControlsProps> = ({
  enabled,
  volume,
  onToggle,
  onVolumeChange,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="pointer-events-auto relative flex items-center gap-1 rounded-2xl border border-[#d4af37]/45 px-1.5 py-1.5 shadow-xl"
      style={{ backgroundColor: 'rgba(26, 11, 20, 0.9)' }}
      role="group"
      aria-label="Sonido ambiente"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={enabled}
        aria-label={enabled ? 'Apagar sonido ambiente' : 'Encender sonido ambiente'}
        title="Sonido ambiente"
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4af37]/40 text-[#f7e7ce] transition-colors hover:bg-[#3a162c] cursor-pointer"
      >
        {enabled ? (
          <Music2 className="w-4 h-4 text-[#e0218a]" aria-hidden="true" />
        ) : (
          <Music4 className="w-4 h-4 text-[#f6c3db]/70" aria-hidden="true" />
        )}
      </button>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Ajustar volumen del sonido ambiente"
        title="Volumen ambiente"
        className="flex h-9 w-6 items-center justify-center rounded-xl text-[#f6c3db]/80 transition-colors hover:bg-[#3a162c] cursor-pointer"
      >
        {open ? (
          <ChevronUp className="w-4 h-4" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-4 h-4" aria-hidden="true" />
        )}
      </button>
      {open && (
        <div
          className="absolute right-0 top-full z-50 mt-2 flex items-center gap-2 rounded-2xl border border-[#d4af37]/45 px-3 py-2 shadow-xl"
          style={{ backgroundColor: 'rgba(26, 11, 20, 0.94)' }}
        >
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(volume * 100)}
            onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
            aria-label="Volumen del sonido ambiente"
            className="h-9 w-28 cursor-pointer accent-[#e0218a]"
          />
          <span className="w-8 text-right text-[11px] font-semibold tabular-nums text-[#f7e7ce]">
            {Math.round(volume * 100)}%
          </span>
        </div>
      )}
    </div>
  );
};
