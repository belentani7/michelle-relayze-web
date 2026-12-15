import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Crown, RotateCcw, Sparkles, Trophy, X } from 'lucide-react';
import { synthEngine, type SynthTrackId } from '../audio/synthEngine';
import {
  computeRhythmResult,
  evaluateRhythmHit,
  generateRhythmChart,
  RHYTHM_LANES,
} from '../game/rules';
import type { RhythmLaneIndex, RhythmNote, RhythmSummary } from '../types/queenhouse';

interface RhythmGameOverlayProps {
  isOpen: boolean;
  trackId: SynthTrackId;
  bestScore: number;
  onBestScore: (score: number) => void;
  onHitCue: (lane: RhythmLaneIndex) => void;
  onCompleteCoronation: (summary: RhythmSummary) => void;
  onClose: () => void;
}

const NOTE_TRAVEL_SEC = 1.9;

export const RhythmGameOverlay: React.FC<RhythmGameOverlayProps> = ({
  isOpen,
  trackId,
  bestScore,
  onBestScore,
  onHitCue,
  onCompleteCoronation,
  onClose,
}) => {
  const [notes, setNotes] = useState<RhythmNote[]>([]);
  const [hitIds, setHitIds] = useState<Set<string>>(() => new Set());
  const [missedIds, setMissedIds] = useState<Set<string>>(() => new Set());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [counts, setCounts] = useState({ perfect: 0, good: 0, miss: 0 });
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [feedback, setFeedback] = useState<string>('¡Pulsa A / S / D / F o toca los íconos!');
  const [summary, setSummary] = useState<RhythmSummary | null>(null);

  const startMsRef = useRef<number>(0);
  const hitIdsRef = useRef<Set<string>>(hitIds);
  hitIdsRef.current = hitIds;
  const missedIdsRef = useRef<Set<string>>(missedIds);
  missedIdsRef.current = missedIds;
  const countsRef = useRef(counts);
  countsRef.current = counts;
  const maxComboRef = useRef(maxCombo);
  maxComboRef.current = maxCombo;

  const startRound = useCallback(() => {
    const bpm = synthEngine.getDefaultBpm(trackId);
    const chart = generateRhythmChart(trackId, bpm, 24);
    setNotes(chart);
    const emptyHits = new Set<string>();
    const emptyMisses = new Set<string>();
    setHitIds(emptyHits);
    setMissedIds(emptyMisses);
    hitIdsRef.current = emptyHits;
    missedIdsRef.current = emptyMisses;
    setElapsedSec(0);
    setCounts({ perfect: 0, good: 0, miss: 0 });
    countsRef.current = { perfect: 0, good: 0, miss: 0 };
    setCombo(0);
    setMaxCombo(0);
    maxComboRef.current = 0;
    setSummary(null);
    setFeedback('¡A brillar en la pasarela!');
    startMsRef.current = performance.now();
  }, [trackId]);

  useEffect(() => {
    if (!isOpen) return;
    startRound();
  }, [isOpen, startRound]);

  // Game loop updating active notes and auto-marking passed notes as missed
  useEffect(() => {
    if (!isOpen || notes.length === 0 || summary) return;
    const lastNoteTime = notes[notes.length - 1].timeSec;

    const timer = window.setInterval(() => {
      const nowSec = (performance.now() - startMsRef.current) * 0.001;
      setElapsedSec(nowSec);

      let newlyMissed = 0;
      const nextMissed = new Set(missedIdsRef.current);
      for (const n of notes) {
        if (
          !hitIdsRef.current.has(n.id) &&
          !nextMissed.has(n.id) &&
          nowSec - n.timeSec > 0.36
        ) {
          nextMissed.add(n.id);
          newlyMissed += 1;
        }
      }
      if (newlyMissed > 0) {
        setMissedIds(nextMissed);
        setCombo(0);
        setCounts((c) => ({ ...c, miss: c.miss + newlyMissed }));
        setFeedback('¡Sigue el compás!');
      }

      if (nowSec > lastNoteTime + 0.9) {
        const res = computeRhythmResult(countsRef.current, maxComboRef.current);
        setSummary(res);
        if (res.score > bestScore) {
          onBestScore(res.score);
        }
        synthEngine.playFanfare();
      }
    }, 32);

    return () => window.clearInterval(timer);
  }, [isOpen, notes, summary, bestScore, onBestScore]);

  const handleTriggerLane = useCallback(
    (lane: RhythmLaneIndex) => {
      if (!isOpen || summary) return;
      const nowSec = (performance.now() - startMsRef.current) * 0.001;
      const candidates = notes.filter(
        (n) =>
          n.lane === lane &&
          !hitIdsRef.current.has(n.id) &&
          !missedIdsRef.current.has(n.id)
      );

      let closest: RhythmNote | null = null;
      let bestDelta = Infinity;
      for (const cand of candidates) {
        const d = Math.abs(nowSec - cand.timeSec);
        if (d < bestDelta) {
          bestDelta = d;
          closest = cand;
        }
      }

      if (!closest || bestDelta > 0.36) {
        synthEngine.playClick();
        setCombo(0);
        setFeedback('¡Ritmo adelantado!');
        return;
      }

      const judgement = evaluateRhythmHit(bestDelta);
      const nextHits = new Set(hitIdsRef.current);
      nextHits.add(closest.id);
      setHitIds(nextHits);

      if (judgement === 'miss') {
        setCombo(0);
        setCounts((c) => ({ ...c, miss: c.miss + 1 }));
        setFeedback('¡Casi! Intenta al centro');
        return;
      }

      onHitCue(lane);
      if (judgement === 'perfect') {
        synthEngine.playSparkle();
        setFeedback('¡REINA PERFECTA!');
      } else {
        synthEngine.playClick();
        setFeedback('¡GLAM EN RITMO!');
      }

      setCounts((c) => ({
        ...c,
        perfect: judgement === 'perfect' ? c.perfect + 1 : c.perfect,
        good: judgement === 'good' ? c.good + 1 : c.good,
      }));
      setCombo((prev) => {
        const next = prev + 1;
        setMaxCombo((m) => Math.max(m, next));
        return next;
      });
    },
    [isOpen, summary, notes, onHitCue]
  );

  // Keyboard bindings A/S/D/F and 1/2/3/4
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'a' || k === '1') {
        e.preventDefault();
        handleTriggerLane(0);
      } else if (k === 's' || k === '2') {
        e.preventDefault();
        handleTriggerLane(1);
      } else if (k === 'd' || k === '3') {
        e.preventDefault();
        handleTriggerLane(2);
      } else if (k === 'f' || k === '4') {
        e.preventDefault();
        handleTriggerLane(3);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, handleTriggerLane]);

  if (!isOpen) return null;

  const liveScore = counts.perfect * 300 + counts.good * 150 + maxCombo * 50;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[4.5rem] bottom-4 z-20 flex flex-col justify-between px-3 sm:px-6">
      {/* Top Compact Scoreboard */}
      <div
        className="pointer-events-auto mx-auto flex w-full max-w-2xl items-center justify-between gap-3 rounded-2xl border border-[#d4af37]/70 px-4 py-2.5 shadow-2xl"
        style={{ backgroundColor: 'rgba(26, 11, 20, 0.94)' }}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#f7e7ce]">
            <Trophy className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
            <span className="font-mono-tabular text-sm">{liveScore} pts</span>
          </div>
          <span className="rounded-lg bg-[#e0218a] px-2.5 py-0.5 text-[11px] font-bold text-white font-mono-tabular">
            Combo x{combo}
          </span>
          <span className="hidden sm:inline text-xs font-semibold text-[#f6c3db]">
            {feedback}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden md:inline text-[11px] text-[#f7e7ce]/80 font-mono-tabular">
            Récord: {Math.max(bestScore, liveScore)}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Salir del juego de pasarela"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-[#f6c3db] hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom 4-Lane Rhythm Track or End Summary */}
      {summary ? (
        <div
          className="pointer-events-auto mx-auto w-full max-w-lg rounded-2xl border-2 border-[#d4af37]/80 p-5 text-center shadow-2xl space-y-3"
          style={{ backgroundColor: 'rgba(26, 11, 20, 0.96)' }}
        >
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#f7e7ce] uppercase">
            Desfile Rítmico Completado
          </p>
          <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {summary.grade}
          </h3>
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-[#180711] p-3">
            <div>
              <p className="text-[10px] uppercase text-[#f6c3db]/70">Puntuación</p>
              <p className="font-mono-tabular text-lg font-bold text-[#f7e7ce]">{summary.score}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-[#f6c3db]/70">Precisión</p>
              <p className="font-mono-tabular text-lg font-bold text-[#e0218a]">{summary.accuracy}%</p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-[#f6c3db]/70">Combo Máx</p>
              <p className="font-mono-tabular text-lg font-bold text-white">x{summary.maxCombo}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onCompleteCoronation(summary)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#d4af37] px-5 py-2.5 text-xs font-bold text-[#1a0b14] hover:bg-[#e8c652] cursor-pointer"
            >
              <Crown className="w-4 h-4" aria-hidden="true" />
              <span>Coronar y Crear Póster</span>
            </button>
            <button
              type="button"
              onClick={startRound}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e0218a]/60 bg-[#2d1022] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#411732] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Repetir</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          className="pointer-events-auto mx-auto w-full max-w-2xl rounded-2xl border border-[#d4af37]/60 p-3 shadow-2xl"
          style={{ backgroundColor: 'rgba(26, 11, 20, 0.92)' }}
        >
          {/* 4-Lane Highway */}
          <div className="relative h-36 sm:h-40 w-full overflow-hidden rounded-xl border border-white/10 bg-[#14060e]">
            {/* Target Hit Zone Line */}
            <div className="absolute inset-x-0 bottom-3 h-7 border-y border-[#d4af37]/70 bg-[#e0218a]/15" />

            <div className="grid h-full grid-cols-4 divide-x divide-white/10">
              {RHYTHM_LANES.map((laneInfo) => {
                const laneNotes = notes.filter(
                  (n) =>
                    n.lane === laneInfo.lane &&
                    !hitIds.has(n.id) &&
                    !missedIds.has(n.id) &&
                    n.timeSec - elapsedSec <= NOTE_TRAVEL_SEC &&
                    n.timeSec - elapsedSec >= -0.35
                );
                return (
                  <div key={laneInfo.lane} className="relative h-full">
                    {laneNotes.map((n) => {
                      const progress = 1 - (n.timeSec - elapsedSec) / NOTE_TRAVEL_SEC;
                      const topPct = Math.max(0, Math.min(92, progress * 84));
                      return (
                        <div
                          key={n.id}
                          className="absolute left-1/2 -translate-x-1/2 flex h-7 w-[82%] items-center justify-center rounded-lg border border-white/50 text-[11px] font-bold text-[#1a0b14] shadow-md"
                          style={{
                            top: `${topPct}%`,
                            backgroundColor: laneInfo.accentHex,
                          }}
                        >
                          {laneInfo.shortLabel}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Hit Buttons */}
          <div className="mt-2.5 grid grid-cols-4 gap-2">
            {RHYTHM_LANES.map((laneInfo) => (
              <button
                key={laneInfo.lane}
                type="button"
                onClick={() => handleTriggerLane(laneInfo.lane)}
                className="flex flex-col items-center justify-center rounded-xl border border-[#d4af37]/45 bg-[#2a0f20] py-2 text-xs font-bold text-white transition-transform active:scale-95 hover:bg-[#3f1630] cursor-pointer"
              >
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#f7e7ce]" aria-hidden="true" />
                  <span>{laneInfo.label}</span>
                </span>
                <span className="mt-0.5 text-[10px] font-mono-tabular text-[#f6c3db]/80">
                  Tecla {laneInfo.keyHint}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
