import React, { useEffect, useRef, useState } from 'react';
import { Crown, Download, RotateCcw, Sparkles } from 'lucide-react';
import { PAGEANT_CHALLENGES } from '../content/manifest';
import {
  evaluateLookForChallenge,
  findWardrobeItem,
  getPosterDimensions,
} from '../game/rules';
import type {
  MichelleLookState,
  PosterAspect,
  RhythmSummary,
  ThemeTag,
} from '../types/queenhouse';

interface PosterModalProps {
  look: MichelleLookState;
  challengeId: ThemeTag;
  snapshotDataUrl: string | null;
  rhythmSummary?: RhythmSummary | null;
  onPlayAgain: () => void;
  onBackToRoom: () => void;
}

const ASPECT_OPTIONS: PosterAspect[] = ['4:5', '1:1', '9:16'];

export const PosterModal: React.FC<PosterModalProps> = ({
  look,
  challengeId,
  snapshotDataUrl,
  rhythmSummary,
  onPlayAgain,
  onBackToRoom,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [posterHeadline, setPosterHeadline] = useState("I'M THE QUEEN");
  const [editionLabel, setEditionLabel] = useState('Royal Edition · 2026');
  const [aspect, setAspect] = useState<PosterAspect>('4:5');

  const evaluation = evaluateLookForChallenge(look, challengeId);
  const challenge =
    PAGEANT_CHALLENGES.find((c) => c.id === challengeId) ?? PAGEANT_CHALLENGES[0];
  const dress = findWardrobeItem(look.dressId);
  const crown = findWardrobeItem(look.crownId);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dims = getPosterDimensions(aspect);
    const w = dims.width;
    const h = dims.height;
    canvas.width = w;
    canvas.height = h;

    const drawPoster = (img?: HTMLImageElement) => {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#1a0b14');
      bg.addColorStop(0.5, '#59153c');
      bg.addColorStop(1, '#e0218a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Compute responsive photo frame per aspect ratio
      const marginX = 48;
      const topY = aspect === '9:16' ? 175 : 138;
      const footerReserve = aspect === '1:1' ? 168 : aspect === '9:16' ? 270 : 210;
      const frameW = w - marginX * 2;
      const frameH = Math.max(240, h - topY - footerReserve);

      if (img) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(marginX, topY, frameW, frameH, 18);
        ctx.clip();
        const scale = Math.max(frameW / img.width, frameH / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, marginX + (frameW - dw) / 2, topY + (frameH - dh) / 2, dw, dh);
        ctx.restore();
      }

      // Gold double collector frame
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 10;
      ctx.strokeRect(20, 20, w - 40, h - 40);
      ctx.strokeStyle = 'rgba(247, 231, 206, 0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(34, 34, w - 68, h - 68);

      // Header lockup
      ctx.fillStyle = '#f7e7ce';
      ctx.textAlign = 'center';
      ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('MICHELLE RELAYZE · QUEENHOUSE', w / 2, 70);

      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${aspect === '1:1' ? 38 : 44}px "Playfair Display", Georgia, serif`;
      ctx.fillText(posterHeadline.trim() || "I'M THE QUEEN", w / 2, 118);

      // Bottom Scrim + Credits
      const scrimTop = h - footerReserve - 20;
      const scrim = ctx.createLinearGradient(0, scrimTop, 0, h - 30);
      scrim.addColorStop(0, 'rgba(26, 11, 20, 0)');
      scrim.addColorStop(0.45, 'rgba(26, 11, 20, 0.9)');
      scrim.addColorStop(1, 'rgba(26, 11, 20, 0.98)');
      ctx.fillStyle = scrim;
      ctx.fillRect(34, scrimTop, w - 68, h - scrimTop - 30);

      const baseTextY = h - footerReserve + 48;
      ctx.fillStyle = '#f6c3db';
      ctx.font = 'italic 600 22px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(editionLabel.trim() || 'Royal Edition · 2026', w / 2, baseTextY);

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${dress.name} · ${crown.name}`, w / 2, baseTextY + 40);

      ctx.fillStyle = '#d4af37';
      ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        `${evaluation.grade.toUpperCase()} · ${evaluation.score}/100`,
        w / 2,
        baseTextY + 80
      );

      ctx.fillStyle = 'rgba(246, 195, 219, 0.8)';
      ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        'LA GATA COQUETA · MUSIC PROD. BELENTANI · GET READY FOR THE CROWN',
        w / 2,
        h - 52
      );
    };

    if (snapshotDataUrl) {
      const img = new Image();
      img.onload = () => drawPoster(img);
      img.src = snapshotDataUrl;
    } else {
      drawPoster();
    }
  }, [
    snapshotDataUrl,
    posterHeadline,
    editionLabel,
    aspect,
    dress.name,
    crown.name,
    evaluation.grade,
    evaluation.score,
  ]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `michelle-relayze-queen-${aspect.replace(':', 'x')}.png`;
    link.href = url;
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto queen-scroll p-4 sm:p-6"
      style={{ backgroundColor: 'rgba(18, 6, 13, 0.88)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Coronación y Póster de Reina"
    >
      <div
        className="w-full max-w-4xl rounded-2xl border-2 border-[#d4af37]/70 p-6 sm:p-8 shadow-2xl grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center"
        style={{ backgroundColor: '#220b19' }}
      >
        {/* Left: Client-Side Poster Preview */}
        <div className="md:col-span-5 flex flex-col items-center gap-3">
          <canvas
            ref={canvasRef}
            className="max-h-[380px] w-auto max-w-full rounded-xl border border-[#d4af37]/60 shadow-xl"
          />

          {/* Aspect Format Switcher */}
          <div className="flex items-center gap-1.5 rounded-xl bg-[#180711] p-1 border border-white/10">
            {ASPECT_OPTIONS.map((opt) => {
              const info = getPosterDimensions(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAspect(opt)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    aspect === opt
                      ? 'bg-[#e0218a] text-white'
                      : 'text-[#f6c3db] hover:text-white'
                  }`}
                >
                  {info.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Victory Metrics & Poster Customizer */}
        <div className="md:col-span-7 space-y-4">
          <div>
            <p className="text-xs tracking-[0.2em] text-[#f7e7ce] uppercase">
              Coronación Completada · {challenge.venue}
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#fff9fc]">
              ¡Reina de la Noche!
            </h2>
            <p className="mt-2 text-sm text-[#f6c3db]/90">{evaluation.feedback}</p>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-xl border border-white/10 bg-[#180711] p-3.5 text-center">
            <div>
              <p className="text-[11px] uppercase text-[#f6c3db]/70">Puntuación</p>
              <p className="mt-0.5 font-mono-tabular text-xl font-bold text-[#f7e7ce]">
                {evaluation.score}/100
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase text-[#f6c3db]/70">Coherencia</p>
              <p className="mt-0.5 font-mono-tabular text-xl font-bold text-[#e0218a]">
                {evaluation.matchedThemeCount}/6
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase text-[#f6c3db]/70">Rango</p>
              <p className="mt-0.5 text-sm font-bold text-white leading-7">
                {evaluation.grade}
              </p>
            </div>
          </div>

          {rhythmSummary && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d4af37]/45 bg-[#180711] px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-[#f7e7ce]">
                Ritmo en Pasarela · {rhythmSummary.grade}
              </span>
              <span className="font-mono-tabular text-[#fff9fc]">
                {rhythmSummary.score.toLocaleString()} pts · {rhythmSummary.accuracy}% · x{rhythmSummary.maxCombo}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs text-[#f6c3db]">
              Título del Póster
              <input
                type="text"
                maxLength={22}
                value={posterHeadline}
                onChange={(e) => setPosterHeadline(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#180711] px-3 py-2 text-xs text-white"
              />
            </label>

            <label className="block text-xs text-[#f6c3db]">
              Edición
              <input
                type="text"
                maxLength={32}
                value={editionLabel}
                onChange={(e) => setEditionLabel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#180711] px-3 py-2 text-xs text-white"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 rounded-xl bg-[#d4af37] px-5 py-3 text-xs font-bold text-[#1a0b14] transition-colors hover:bg-[#e8c652] cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Descargar Póster PNG</span>
            </button>

            <button
              type="button"
              data-start="true"
              onClick={onPlayAgain}
              className="inline-flex items-center gap-2 rounded-xl bg-[#e0218a] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#c51877] cursor-pointer"
            >
              <Crown className="w-4 h-4" aria-hidden="true" />
              <span>Preparar Nuevo Look</span>
            </button>

            <button
              type="button"
              onClick={onBackToRoom}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-xs font-medium text-[#f6c3db] transition-colors hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Seguir Explorando</span>
            </button>
          </div>

          <p className="text-[11px] text-[#f6c3db]/65 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#d4af37]" aria-hidden="true" />
            <span>Composición generada 100% en tu navegador.</span>
          </p>
        </div>
      </div>
    </div>
  );
};
