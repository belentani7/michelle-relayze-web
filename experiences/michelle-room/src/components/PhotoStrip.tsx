import { useCallback, useEffect, useRef, useState } from 'react';

type PoseId = 'overview' | 'mirror' | 'studio-booth';
type Props = {
  highResolution: boolean;
  pose: (id: PoseId) => void;
  capture: () => string | undefined;
  close: () => void;
  trackId?: string;
};

const SHOTS_KEY = 'michelle_room_photostrip_v1';
const MAX_SHOTS = 3;

const finishes = [
  ['Champán', '#fff2dd', '#45102a', 'none'],
  ['Nocturna', '#1a0b19', '#ffdbb0', 'saturate(1.3) contrast(1.08)'],
  ['Plata', '#f6f6f4', '#151515', 'grayscale(1) contrast(1.12)'],
] as const;

const poses: { id: PoseId; label: string }[] = [
  { id: 'overview', label: 'Sala' },
  { id: 'mirror', label: 'Espejo' },
  { id: 'studio-booth', label: 'Estudio' },
];

function loadShots(): string[] {
  try {
    const raw = sessionStorage.getItem(SHOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s) => typeof s === 'string' && s.startsWith('data:image')).slice(0, MAX_SHOTS);
  } catch {
    return [];
  }
}

function saveShots(shots: string[]) {
  try {
    if (shots.length === 0) sessionStorage.removeItem(SHOTS_KEY);
    else sessionStorage.setItem(SHOTS_KEY, JSON.stringify(shots));
  } catch {
    // sessionStorage lleno o bloqueado: la tira sigue viva en memoria
  }
}

interface Hit {
  x: number;
  y: number;
  r: number;
}

/** Busca un destello (cabeza) en la miniatura para dibujar el latido de la corona. */
function findCrownSpot(img: HTMLImageElement): Hit | null {
  try {
    const w = 96;
    const h = 96;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    let sumX = 0;
    let sumY = 0;
    let n = 0;
    for (let y = 0; y < h * 0.6; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        // Destellos dorados o muy claros
        if (r > 200 && g > 160 && b < 200 && r - b > 20) {
          sumX += x;
          sumY += y;
          n++;
        }
      }
    }
    if (n < 6) return null;
    const cx = sumX / n / w;
    const cy = sumY / n / h;
    if (cx < 0.08 || cx > 0.92 || cy < 0.05 || cy > 0.8) return null;
    return { x: cx, y: cy, r: 0.04 + Math.min(0.06, (n / 600) * 0.06) };
  } catch {
    return null;
  }
}

export function PhotoStrip({ pose, capture, close, trackId, highResolution }: Props) {
  const [shots, setShots] = useState<string[]>(() => loadShots());
  const [finish, setFinish] = useState(0);
  const [message, setMessage] = useState('Elige el encuadre y pulsa Capturar.');
  const [busy, setBusy] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [shareReady, setShareReady] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const timerRef = useRef<number | null>(null);
  const [, paper, ink, filter] = finishes[finish];

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    el.showModal();
    return () => el.close();
  }, []);

  useEffect(() => {
    saveShots(shots);
  }, [shots]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    []
  );

  // Use share when the browser supports Web Share API with files
  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    try {
      setCanShare(typeof navigator.share === 'function' && typeof navigator.canShare === 'function');
    } catch {
      setCanShare(false);
    }
  }, []);

  const snap = useCallback(() => {
    if (countdown > 0) return;
    try {
      const url = capture();
      if (!url || url === 'data:,') throw new Error('capture vacía');
      setShots((prev) => {
        const next = prev.length >= MAX_SHOTS ? [...prev.slice(1), url] : [...prev, url];
        return next;
      });
      setMessage(
        shots.length + 1 >= MAX_SHOTS
          ? 'Tira completa. Puedes guardar, compartir o repetir la última toma.'
          : 'Foto capturada. Cambia de plano o vuelve a capturar.'
      );
    } catch {
      setMessage('No se pudo capturar la escena. Vuelve a intentarlo.');
    }
  }, [capture, countdown, shots.length]);

  const poseThenSnap = useCallback(
    (id: PoseId) => {
      if (countdown > 0) return;
      pose(id);
      setCountdown(3);
      setMessage('¡Sonríe! Capturamos en 3…');
      let n = 3;
      const step = () => {
        n -= 1;
        setCountdown(n);
        if (n > 0) {
          timerRef.current = window.setTimeout(step, 700);
        } else {
          timerRef.current = window.setTimeout(() => {
            timerRef.current = null;
            setCountdown(0);
            snap();
          }, 450);
        }
      };
      timerRef.current = window.setTimeout(step, 700);
    },
    [countdown, pose, snap]
  );

  const buildSheet = useCallback(async (): Promise<HTMLCanvasElement> => {
    const sheet = document.createElement('canvas');
    const n = shots.length;
    const density = highResolution ? 2 : 1;
    const height = 200 + 1010 * n;
    sheet.width = 1080 * density;
    sheet.height = height * density;
    const ctx = sheet.getContext('2d');
    if (!ctx) throw new Error('sin canvas');
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    ctx.scale(density, density);
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = ink;
    ctx.font = 'italic 64px Georgia';
    ctx.fillText('Michelle Relayze', 55, 90);
    ctx.font = '25px sans-serif';
    ctx.fillText('THE QUEEN’S COLLECTION', 55, height - 29);
    for (const [i, url] of shots.entries()) {
      const pic = new Image();
      pic.src = url;
      await pic.decode();
      const scale = Math.min(980 / pic.width, 980 / pic.height);
      const w = pic.width * scale;
      const h = pic.height * scale;
      const y = 140 + i * 1010;
      ctx.fillStyle = '#160c14';
      ctx.fillRect(50, y, 980, 980);
      ctx.filter = filter;
      ctx.drawImage(pic, (1080 - w) / 2, y + (980 - h) / 2, w, h);
      ctx.filter = 'none';
      // Latido de la corona: un puntito dorado que respira sobre el destello
      const spot = findCrownSpot(pic);
      if (spot) {
        const px = (1080 - w) / 2 + spot.x * w;
        const py = y + (980 - h) / 2 + spot.y * h;
        const radius = Math.max(2, 0.06 * spot.r * Math.min(w, h));
        const pulse = 0.28 + 0.18 * Math.sin((i + 1) * 1.7);
        ctx.beginPath();
        ctx.arc(px, py, radius * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 236, 180, ${pulse})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 249, 214, 0.95)';
        ctx.fill();
      }
    }
    return sheet;
  }, [filter, ink, paper, shots, highResolution]);

  async function save() {
    if (busy || shots.length === 0) return;
    setBusy(true);
    setShareReady(null);
    try {
      const sheet = await buildSheet();
      const dataUrl = sheet.toDataURL('image/jpeg', 0.95);
      setShareReady(dataUrl);
      const link = document.createElement('a');
      link.download = 'Michelle-Relayze-' + Date.now() + '.jpg';
      link.href = dataUrl;
      link.click();
      setMessage('Foto preparada para descargar.');
    } catch {
      setMessage('No se pudo crear la foto. Prueba con una toma.');
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    if (busy || shots.length === 0) return;
    setBusy(true);
    try {
      const sheet = await buildSheet();
      const blob = await new Promise<Blob | null>((resolve) =>
        sheet.toBlob((b) => resolve(b), 'image/jpeg', 0.92)
      );
      if (!blob) throw new Error('sin blob');
      const file = new File([blob], 'Michelle-Relayze.jpg', { type: 'image/jpeg' });
      const nav = navigator as Navigator & {
        canShare?: (data: { files?: File[] }) => boolean;
        share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>;
      };
      if (nav.share && nav.canShare?.({ files: [file] })) {
        await nav.share({
          files: [file],
          title: 'Michelle Relayze — The Queen’s Collection',
          text: 'Mi tira del fotomatón de Michelle Relayze ✦',
        });
        setMessage('Tira compartida.');
      } else {
        const dataUrl = sheet.toDataURL('image/jpeg', 0.92);
        setShareReady(dataUrl);
        setMessage('Tu navegador no permite compartir: usa Guardar JPG.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setMessage(/abort|cancel/i.test(msg) ? 'Compartir cancelado.' : 'No se pudo compartir la foto.');
    } finally {
      setBusy(false);
    }
  }

  function undo() {
    if (shots.length === 0) return;
    setShots((prev) => prev.slice(0, -1));
    setMessage('Última toma retirada.');
  }

  function discardAll() {
    if (shots.length === 0) return;
    setShots([]);
    setMessage('Tira descartada. Empieza de nuevo cuando quieras.');
  }

  const busyCapture = countdown > 0 || busy;
  const captureDisabled = busyCapture || shots.length >= MAX_SHOTS;
  const noShots = busy || shots.length === 0;

  return (
    <dialog
      ref={dialog}
      onCancel={close}
      aria-label="Fotomatón"
      data-track={trackId ?? ''}
      style={{
        position: 'fixed',
        inset: 'auto 0 0',
        margin: '0 auto',
        padding: '14px 14px max(16px,env(safe-area-inset-bottom))',
        width: 'min(100%,600px)',
        maxWidth: '100%',
        maxHeight: '52dvh',
        overflow: 'auto',
        borderRadius: '24px 24px 0 0',
        background: paper,
        color: ink,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong>Fotomatón · {shots.length}/{MAX_SHOTS}</strong>
        <button onClick={close} style={{ padding: 12 }}>
          Cerrar
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '6px 0' }}>
        {poses.map(({ id, label }) => (
          <button
            key={id}
            style={{ minHeight: 44 }}
            disabled={busyCapture}
            onClick={() => poseThenSnap(id)}
          >
            {countdown > 0 ? `${label} · ${countdown}` : label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        {shots.map((url, i) => (
          <img
            key={i}
            src={url}
            alt={'Toma ' + (i + 1)}
            style={{ width: '18%', height: 70, objectFit: 'contain', background: '#160c14', filter }}
          />
        ))}
        <select
          aria-label="Acabado"
          style={{ minWidth: 0, padding: 8, color: ink, background: paper }}
          value={finish}
          onChange={(e) => setFinish(+e.target.value)}
        >
          {finishes.map(([label], i) => (
            <option key={label} value={i}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <p role="status" style={{ fontSize: 13, margin: '8px 0' }}>
        {message}
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <button
          disabled={captureDisabled}
          style={{
            border: '1px solid',
            borderRadius: 24,
            minHeight: 44,
            padding: '6px 12px',
            opacity: captureDisabled ? 0.5 : 1,
          }}
          onClick={snap}
        >
          Capturar
        </button>
        <button
          disabled={noShots}
          style={{ border: '1px solid', borderRadius: 24, minHeight: 44, padding: '6px 12px', opacity: noShots ? 0.5 : 1 }}
          onClick={undo}
        >
          Deshacer
        </button>
        <button
          disabled={noShots}
          style={{ border: '1px solid', borderRadius: 24, minHeight: 44, padding: '6px 12px', opacity: noShots ? 0.5 : 1 }}
          onClick={discardAll}
        >
          Descartar
        </button>
        <button
          disabled={noShots}
          style={{ border: '1px solid', borderRadius: 24, minHeight: 44, padding: '6px 12px', opacity: noShots ? 0.5 : 1 }}
          onClick={save}
        >
          {busy ? 'Guardando…' : 'Guardar JPG'}
        </button>
        {canShare && (
          <button
            disabled={noShots}
            style={{ border: '1px solid', borderRadius: 24, minHeight: 44, padding: '6px 12px', opacity: noShots ? 0.5 : 1 }}
            onClick={share}
          >
            Compartir
          </button>
        )}
      </div>

      {shareReady && (
        <p style={{ fontSize: 11, marginTop: 6, opacity: 0.75 }}>
          Tira lista ({Math.round(shareReady.length / 1024)} KB). Si la descarga no empezó, vuelve a pulsar Guardar JPG.
        </p>
      )}
    </dialog>
  );
}
