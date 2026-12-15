import React, { useState } from 'react';
import {
  Bookmark,
  Crown,
  Dog,
  Palette,
  RotateCcw,
  Shuffle,
  Sparkles,
  SprayCan,
  Trash2,
  Undo2,
  Redo2,
  X,
} from 'lucide-react';
import { PAGEANT_CHALLENGES } from '../content/manifest';
import {
  evaluateLookForChallenge,
  FABRIC_FINISH_SPECS,
  getItemsBySlot,
  resolvePbrMaterialSpec,
} from '../game/rules';
import type {
  AvatarPoseId,
  DogCollarStyle,
  DogStyleState,
  FabricFinishMode,
  MichelleLookState,
  SavedLookEntry,
  ThemeTag,
  WardrobeSlot,
} from '../types/queenhouse';

export type DressUpTabId = WardrobeSlot | 'pet';

interface DressUpPanelProps {
  isOpen: boolean;
  activeSlot: DressUpTabId;
  look: MichelleLookState;
  dogStyle: DogStyleState;
  savedLooks: SavedLookEntry[];
  challengeId: ThemeTag;
  canUndo: boolean;
  canRedo: boolean;
  onChangeSlot: (slot: DressUpTabId) => void;
  onChangeChallenge: (id: ThemeTag) => void;
  onSelectItem: (slot: WardrobeSlot, itemId: string) => void;
  onUpdateLook: (patch: Partial<MichelleLookState>) => void;
  onUpdateDogStyle: (patch: Partial<DogStyleState>) => void;
  onTriggerDogTrick: (trick: 'jump' | 'spin') => void;
  onSaveLook: (name: string) => void;
  onLoadSavedLook: (entry: SavedLookEntry) => void;
  onDeleteSavedLook: (id: string) => void;
  onSprayPerfume: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onRandomize: () => void;
  onReset: () => void;
  onLaunchRunway: () => void;
  onClose: () => void;
}

const SLOT_TABS: { id: DressUpTabId; label: string }[] = [
  { id: 'dress', label: 'Vestidos' },
  { id: 'hair', label: 'Peinado' },
  { id: 'makeup', label: 'Maquillaje' },
  { id: 'heels', label: 'Tacones' },
  { id: 'crown', label: 'Coronas' },
  { id: 'jewelry', label: 'Joyas' },
  { id: 'pet', label: 'Mascota' },
];

const POSE_OPTIONS: { id: AvatarPoseId; label: string }[] = [
  { id: 'classic', label: 'Clásica' },
  { id: 'hip-pop', label: 'Hip Pop' },
  { id: 'diva-wave', label: 'Saludo Diva' },
  { id: 'crown-salute', label: 'Corona Real' },
];

const FINISH_MODES: FabricFinishMode[] = ['satin', 'glitter', 'velvet', 'matte'];

const DOG_COATS = [
  { hex: '#F7E7CE', name: 'Champagne' },
  { hex: '#FFF9FC', name: 'Blanco Nieve' },
  { hex: '#E3B778', name: 'Caramelo Dorado' },
  { hex: '#F6C3DB', name: 'Rosa Algodón' },
  { hex: '#4B362A', name: 'Chocolate' },
];

const DOG_ACCENT_COLORS = ['#E0218A', '#D4AF37', '#F6C3DB', '#C8102E', '#FFF5FA', '#C084FC'];

const EXTENDED_DYE_PALETTE: { hex: string; name: string }[] = [
  { hex: '#D85A9F', name: 'Satén Rosa' },
  { hex: '#E0218A', name: 'Rosa Reina' },
  { hex: '#F6C3DB', name: 'Blush Perla' },
  { hex: '#FFF5FA', name: 'Marfil Seda' },
  { hex: '#DFB04C', name: 'Rubio Platino' },
  { hex: '#F6DC8C', name: 'Reflejo Sol' },
  { hex: '#C9933B', name: 'Rubio Miel' },
  { hex: '#D4AF37', name: 'Oro Imperial' },
  { hex: '#C8102E', name: 'Rojo Vedette' },
  { hex: '#9B1148', name: 'Carmesí Gala' },
  { hex: '#C084FC', name: 'Lavanda Pop' },
  { hex: '#38BDF8', name: 'Azul Zafiro' },
  { hex: '#C98474', name: 'Nude Champagne' },
  { hex: '#1D1119', name: 'Negro Medianoche' },
];

export const DressUpPanel: React.FC<DressUpPanelProps> = ({
  isOpen,
  activeSlot,
  look,
  dogStyle,
  savedLooks,
  challengeId,
  canUndo,
  canRedo,
  onChangeSlot,
  onChangeChallenge,
  onSelectItem,
  onUpdateLook,
  onUpdateDogStyle,
  onTriggerDogTrick,
  onSaveLook,
  onLoadSavedLook,
  onDeleteSavedLook,
  onSprayPerfume,
  onUndo,
  onRedo,
  onRandomize,
  onReset,
  onLaunchRunway,
  onClose,
}) => {
  const [dyeChannel, setDyeChannel] = useState<1 | 2>(1);
  const [lookNameInput, setLookNameInput] = useState('');

  if (!isOpen) return null;

  const isPetTab = activeSlot === 'pet';
  const items = isPetTab ? [] : getItemsBySlot(activeSlot);
  const currentId =
    activeSlot === 'dress'
      ? look.dressId
      : activeSlot === 'hair'
        ? look.hairId
        : activeSlot === 'makeup'
          ? look.makeupId
          : activeSlot === 'heels'
            ? look.heelsId
            : activeSlot === 'crown'
              ? look.crownId
              : look.jewelryId;

  const evaluation = evaluateLookForChallenge(look, challengeId);
  const activeChallenge =
    PAGEANT_CHALLENGES.find((c) => c.id === challengeId) ?? PAGEANT_CHALLENGES[0];
  const activeFinish = look.fabricFinish ?? 'satin';
  const activeFinishSpec = resolvePbrMaterialSpec(activeFinish);
  const activePose = look.pose ?? 'classic';

  const supportsColorDye =
    activeSlot === 'dress' ||
    activeSlot === 'hair' ||
    activeSlot === 'makeup' ||
    activeSlot === 'heels';

  const activeDyeHex =
    activeSlot === 'dress'
      ? dyeChannel === 1
        ? look.dressPrimaryOverride
        : look.dressSecondaryOverride
      : activeSlot === 'hair'
        ? dyeChannel === 1
          ? look.hairPrimaryOverride
          : look.hairHighlightOverride
        : activeSlot === 'makeup'
          ? look.lipColorOverride
          : activeSlot === 'heels'
            ? look.heelColorOverride
            : undefined;

  const handlePickDye = (hex: string) => {
    if (activeSlot === 'dress') {
      onUpdateLook(
        dyeChannel === 1
          ? { dressPrimaryOverride: hex }
          : { dressSecondaryOverride: hex }
      );
    } else if (activeSlot === 'hair') {
      onUpdateLook(
        dyeChannel === 1
          ? { hairPrimaryOverride: hex }
          : { hairHighlightOverride: hex }
      );
    } else if (activeSlot === 'makeup') {
      onUpdateLook({ lipColorOverride: hex });
    } else if (activeSlot === 'heels') {
      onUpdateLook({ heelColorOverride: hex });
    }
  };

  return (
    <aside
      className="fixed left-3 sm:left-4 top-[4.5rem] sm:top-[5.5rem] bottom-[8.25rem] sm:bottom-[8.75rem] z-20 w-[calc(100vw-1.5rem)] sm:w-[calc(100vw-2rem)] max-w-md flex flex-col overflow-hidden rounded-2xl border border-[#d4af37]/55 shadow-2xl"
      style={{ backgroundColor: 'rgba(26, 11, 20, 0.95)' }}
      aria-label="Vestidor y Beauty Lab — Get Ready for the Crown"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-3">
        <div>
          <p className="text-[11px] font-medium tracking-[0.16em] text-[#f7e7ce] uppercase">
            Get Ready for the Crown · Beauty Lab
          </p>
          <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-bold text-[#fff9fc]">
            Estudio de Estilismo
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar estudio de estilismo"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 text-[#f6c3db] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Challenge Selector + Coherence Meter */}
      <div className="border-b border-white/10 px-5 py-2 space-y-1.5 bg-[#240d1b]">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs text-[#f6c3db] font-medium" htmlFor="challenge-select">
            Reto de Certamen:
          </label>
          <span className="font-mono-tabular text-xs font-bold text-[#f7e7ce]">
            {evaluation.score}/100 · {evaluation.grade}
          </span>
        </div>

        <select
          id="challenge-select"
          value={challengeId}
          onChange={(e) => onChangeChallenge(e.target.value as ThemeTag)}
          className="w-full rounded-xl border border-[#d4af37]/40 bg-[#180711] px-3 py-1.5 text-xs font-medium text-white"
        >
          {PAGEANT_CHALLENGES.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {ch.title}
            </option>
          ))}
        </select>

        <p className="text-[11px] text-[#f6c3db]/85">{activeChallenge.brief}</p>
      </div>

      {/* Slot Tabs (responsive grid including Mascota) */}
      <div className="grid grid-cols-4 gap-1 border-b border-white/10 px-4 py-2">
        {SLOT_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeSlot(tab.id)}
            className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap text-center ${
              activeSlot === tab.id
                ? 'bg-[#e0218a] text-white'
                : 'bg-white/5 text-[#f6c3db] hover:bg-white/15 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Scrollable Studio Body */}
      <div className="flex-1 overflow-y-auto queen-scroll px-4 py-3 space-y-3">
        {/* Attitude Pose Switcher (for Michelle) */}
        {!isPetTab && (
          <div className="rounded-xl border border-white/10 bg-[#240d1b] p-2.5 space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#f7e7ce]">
              Pose en Pasarela y Espejo
            </span>
            <div className="grid grid-cols-4 gap-1">
              {POSE_OPTIONS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onUpdateLook({ pose: p.id })}
                  className={`rounded-lg px-1.5 py-1 text-[10px] font-semibold transition-colors cursor-pointer truncate ${
                    activePose === p.id
                      ? 'bg-[#e0218a] text-white'
                      : 'bg-white/5 text-[#f6c3db] hover:bg-white/15'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Dedicated 3D Fashion Dog Companion Styling Tab */}
        {isPetTab && (
          <div className="space-y-3">
            <div className="rounded-xl border border-[#e0218a]/40 bg-[#240d1b] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f7e7ce]">
                  <Dog className="w-4 h-4 text-[#ff85c0]" aria-hidden="true" />
                  <span>Mascota Fashion Queenhouse</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onTriggerDogTrick('jump')}
                    className="rounded-lg bg-[#e0218a] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#c51877] cursor-pointer"
                  >
                    ¡Saltar!
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerDogTrick('spin')}
                    className="rounded-lg border border-[#d4af37]/60 bg-[#180711] px-2.5 py-1 text-[11px] font-semibold text-[#f7e7ce] hover:bg-[#3a162c] cursor-pointer"
                  >
                    Giro 360°
                  </button>
                </div>
              </div>

              <label className="block text-[11px] text-[#f6c3db]">
                Nombre de la perrita
                <input
                  type="text"
                  maxLength={18}
                  value={dogStyle.name}
                  onChange={(e) => onUpdateDogStyle({ name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#180711] px-3 py-1.5 text-xs text-white"
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-[11px] text-[#f6c3db]">Pelaje</span>
                <div className="grid grid-cols-5 gap-2">
                  {DOG_COATS.map((coat) => (
                    <button
                      key={coat.hex}
                      type="button"
                      title={coat.name}
                      aria-label={`Pelaje ${coat.name}`}
                      onClick={() => onUpdateDogStyle({ coatHex: coat.hex })}
                      className={`h-7 rounded-md border cursor-pointer ${
                        dogStyle.coatHex.toLowerCase() === coat.hex.toLowerCase()
                          ? 'border-white ring-2 ring-[#e0218a]'
                          : 'border-white/25'
                      }`}
                      style={{ backgroundColor: coat.hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] text-[#f6c3db]">Lazo Satinado</span>
                <div className="grid grid-cols-6 gap-2">
                  {DOG_ACCENT_COLORS.map((hex) => (
                    <button
                      key={`bow-${hex}`}
                      type="button"
                      aria-label={`Lazo color ${hex}`}
                      onClick={() => onUpdateDogStyle({ bowHex: hex })}
                      className={`h-7 rounded-md border cursor-pointer ${
                        dogStyle.bowHex.toLowerCase() === hex.toLowerCase()
                          ? 'border-white ring-2 ring-[#e0218a]'
                          : 'border-white/25'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] text-[#f6c3db]">Abrigo Couture</span>
                <div className="grid grid-cols-6 gap-2">
                  {DOG_ACCENT_COLORS.map((hex) => (
                    <button
                      key={`vest-${hex}`}
                      type="button"
                      aria-label={`Abrigo color ${hex}`}
                      onClick={() => onUpdateDogStyle({ outfitHex: hex })}
                      className={`h-7 rounded-md border cursor-pointer ${
                        dogStyle.outfitHex.toLowerCase() === hex.toLowerCase()
                          ? 'border-white ring-2 ring-[#d4af37]'
                          : 'border-white/25'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] text-[#f6c3db]">Collar Joya</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['pearl', 'gold', 'diamond'] as DogCollarStyle[]).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => onUpdateDogStyle({ collarStyle: style })}
                      className={`rounded-lg py-1.5 text-[11px] font-semibold cursor-pointer ${
                        dogStyle.collarStyle === style
                          ? 'bg-[#d4af37] text-[#1a0b14]'
                          : 'bg-white/5 text-[#f6c3db] hover:bg-white/15'
                      }`}
                    >
                      {style === 'pearl' ? 'Perlas' : style === 'gold' ? 'Oro' : 'Diamantes'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Material Finish Selector (Satén 0.25 / Glitter / Terciopelo / Mate) */}
        {activeSlot === 'dress' && (
          <div className="rounded-xl border border-[#d4af37]/30 bg-[#240d1b] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#f7e7ce]">
                Tejido PBR · {activeFinishSpec.material}
              </span>
              <span className="font-mono-tabular text-[10px] text-[#f6c3db]/85">
                R:{activeFinishSpec.roughness} · M:{activeFinishSpec.metalness}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {FINISH_MODES.map((mode) => {
                const spec = FABRIC_FINISH_SPECS[mode];
                const isSelected = activeFinish === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateLook({ fabricFinish: mode })}
                    className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#d4af37] text-[#1a0b14]'
                        : 'bg-white/5 text-[#f6c3db] hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    {spec.material}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Beauty Lab Sliders & Perfume Spray (Maquillaje tab) */}
        {activeSlot === 'makeup' && (
          <div className="rounded-xl border border-[#e0218a]/35 bg-[#240d1b] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#f7e7ce]">
                Beauty Lab Facial
              </span>
              <button
                type="button"
                onClick={onSprayPerfume}
                className="inline-flex items-center gap-1 rounded-lg bg-[#e0218a] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#c51877] cursor-pointer"
              >
                <SprayCan className="w-3.5 h-3.5" aria-hidden="true" />
                <span>¡Perfume Puesto!</span>
              </button>
            </div>

            <label className="block text-[11px] text-[#f6c3db]">
              Rubor / Colorete ({Math.round((look.blushIntensity ?? 0.75) * 100)}%)
              <input
                type="range"
                min={0.15}
                max={1}
                step={0.05}
                value={look.blushIntensity ?? 0.75}
                onChange={(e) => onUpdateLook({ blushIntensity: Number(e.target.value) })}
                className="mt-1 w-full accent-[#e0218a]"
              />
            </label>

            <label className="block text-[11px] text-[#f6c3db]">
              Gloss Labial ({Math.round((look.lipGlossIntensity ?? 0.92) * 100)}%)
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={look.lipGlossIntensity ?? 0.92}
                onChange={(e) => onUpdateLook({ lipGlossIntensity: Number(e.target.value) })}
                className="mt-1 w-full accent-[#d4af37]"
              />
            </label>
          </div>
        )}

        {/* Select Color (1 / 2) Palette Extended Dyeing Grid */}
        {supportsColorDye && (
          <div className="rounded-xl border border-white/15 bg-[#240d1b] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#f7e7ce]" aria-hidden="true" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#f7e7ce]">
                  Paleta de Tinte
                </span>
              </div>

              {(activeSlot === 'dress' || activeSlot === 'hair') && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDyeChannel(1)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                      dyeChannel === 1
                        ? 'bg-[#e0218a] text-white'
                        : 'bg-white/10 text-[#f6c3db]'
                    }`}
                  >
                    1 · Base
                  </button>
                  <button
                    type="button"
                    onClick={() => setDyeChannel(2)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                      dyeChannel === 2
                        ? 'bg-[#e0218a] text-white'
                        : 'bg-white/10 text-[#f6c3db]'
                    }`}
                  >
                    2 · Reflejo
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {EXTENDED_DYE_PALETTE.map((swatch) => {
                const isActive = activeDyeHex?.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={swatch.name}
                    aria-label={`Teñir con ${swatch.name}`}
                    onClick={() => handlePickDye(swatch.hex)}
                    className={`h-7 w-full rounded-md border transition-transform cursor-pointer ${
                      isActive
                        ? 'scale-105 border-white ring-2 ring-[#e0218a]'
                        : 'border-white/25 hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Catalog Items */}
        {!isPetTab && (
          <div className="space-y-2">
            {items.map((item) => {
              const isSelected = item.id === currentId;
              const matchesTheme = item.themes.includes(challengeId);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectItem(activeSlot, item.id)}
                  className={`w-full flex items-center gap-3 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#e0218a] bg-[#e0218a]/20'
                      : 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10'
                  }`}
                >
                  <div
                    className="h-9 w-9 shrink-0 rounded-lg border border-white/25"
                    style={{
                      background: `linear-gradient(135deg, ${item.primaryHex} 0%, ${item.secondaryHex} 100%)`,
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#fff9fc] truncate">
                        {item.name}
                      </p>
                      {matchesTheme && (
                        <span className="text-[10px] font-semibold text-[#f7e7ce] whitespace-nowrap">
                          ★ Temática
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#f6c3db]/85 truncate">{item.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Lookbook Guardar / Cargar Looks */}
        <div className="rounded-xl border border-[#d4af37]/30 bg-[#240d1b] p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#f7e7ce]">
            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Lookbook Guardado ({savedLooks.length})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              maxLength={28}
              value={lookNameInput}
              onChange={(e) => setLookNameInput(e.target.value)}
              placeholder="Ej. Gala Barcelona..."
              aria-label="Nombre del look para guardar"
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#180711] px-2.5 py-1.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => {
                onSaveLook(lookNameInput);
                setLookNameInput('');
              }}
              className="rounded-lg bg-[#e0218a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c51877] cursor-pointer whitespace-nowrap"
            >
              Guardar
            </button>
          </div>
          {savedLooks.length > 0 && (
            <div className="space-y-1.5 max-h-28 overflow-y-auto queen-scroll">
              {savedLooks.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#180711] px-2.5 py-1.5"
                >
                  <button
                    type="button"
                    onClick={() => onLoadSavedLook(entry)}
                    className="min-w-0 flex-1 text-left text-xs font-medium text-[#fff9fc] hover:text-[#f6c3db] truncate cursor-pointer"
                  >
                    {entry.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSavedLook(entry.id)}
                    aria-label={`Eliminar look ${entry.name}`}
                    className="text-[#f6c3db]/70 hover:text-[#ff66b5] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions: Undo/Redo/Random + Launch Runway */}
      <div className="border-t border-white/10 px-4 py-3 space-y-2.5 bg-[#200a17]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Deshacer cambio"
              title="Deshacer"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-[#f6c3db] transition-colors hover:bg-white/10 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <Undo2 className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              aria-label="Rehacer cambio"
              title="Rehacer"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-[#f6c3db] transition-colors hover:bg-white/10 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <Redo2 className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onReset}
              aria-label="Restaurar look inicial"
              title="Restaurar"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-[#f6c3db] transition-colors hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={onRandomize}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#f6c3db]/35 px-3 py-2 text-xs font-medium text-[#f6c3db] transition-colors hover:bg-white/10 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sorpréndeme</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onLaunchRunway}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] px-4 py-3 text-xs font-bold text-[#1a0b14] transition-colors hover:bg-[#e6c34d] cursor-pointer"
        >
          <Crown className="w-4 h-4" aria-hidden="true" />
          <span>Desfilar en Pasarela y Coronar</span>
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
};
