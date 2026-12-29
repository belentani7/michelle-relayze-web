export type Quality = 'max' | 'auto';
export const QUALITY_KEY = 'michelle-room:graphics';

export function defaultQuality(saved: string | null, mobile: boolean, software: boolean): Quality {
  if (saved === 'max' || saved === 'auto') return saved;
  return mobile || software ? 'auto' : 'max';
}

interface Display {
  width: number;
  height: number;
  dpr: number;
  maxSize: number;
  mobile: boolean;
  software: boolean;
  quality: Quality;
}

// Keep HDR color, depth and bloom allocations bounded independently of screen density.
export function renderRatio({ width, height, dpr, maxSize, mobile, software, quality }: Display) {
  const max = quality === 'max';
  const budget = software ? (max ? 1800000 : 1100000)
    : mobile ? (max ? 2200000 : 850000) : (max ? 5000000 : 2600000);
  const preferred = software ? (max ? 1.35 : 1)
    : max ? Math.min(2.5, Math.max(1.5, dpr)) : Math.min(mobile ? 1.5 : 2, dpr);
  return Math.min(preferred, Math.sqrt(budget / Math.max(1, width * height)),
    maxSize / Math.max(1, width, height));
}
