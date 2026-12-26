import * as THREE from 'three';
import type { SynthTrackId } from '../audio/synthEngine';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createMarbleFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#fff5fa';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle checkerboard blush & pearl tiles
  const tile = 128;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const isAlt = (x + y) % 2 === 1;
      ctx.fillStyle = isAlt ? '#fce4f1' : '#fffafc';
      ctx.fillRect(x * tile, y * tile, tile, tile);

      ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * tile + 1, y * tile + 1, tile - 2, tile - 2);
    }
  }

  // Soft marble veining
  ctx.strokeStyle = 'rgba(224, 33, 138, 0.08)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    let cx = (i * 53) % 512;
    let cy = (i * 97) % 512;
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += 40;
      cy += ((i + s) % 2 === 0 ? 1 : -1) * 26;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  const [slab, surface] = makeCanvas(1536, 1024);
  surface.fillStyle = surface.createPattern(canvas, 'repeat')!;
  surface.fillRect(0, 0, 1536, 1024);
  // One UV island spans the whole 10.4 × 7.4 m floor. Occlusion at the walls
  // and under the furniture stays fixed when the camera or the lights move.
  for (const [x, z, width, depth] of [
    [-5, -0.7, 1.1, 8], [0, -4.25, 10, 1.4], [-4.05, -2, 1.57, 1.2],
    [-2.55, -3.1, 0.81, 0.59], [-0.2, -3.15, 2.35, 1.9], [0, 0, 2.8, 2.8],
    [1.62, -1.42, 1.3, 0.72], [3.6, -1.75, 1.4, 1.14], [3.7, -0.35, 1.36, 0.8],
  ]) {
    pool(surface, (x + 5.2) * 148, (z + 4.4) * 138, width * 148, depth * 138, '#22071fbb');
  }
  return finalizeColorTexture(slab, anisotropy);
}

export function createQuiltedVelvetTexture(
  anisotropy: number,
  baseHex = '#f6c3db',
  seamHex = '#d989b4'
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const step = 64;
  ctx.strokeStyle = seamHex;
  ctx.lineWidth = 2;
  for (let i = -256; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, 256);
    ctx.lineTo(i + 256, 0);
    ctx.stroke();
  }

  // Pearl tufts at intersections
  for (let y = 0; y <= 256; y += step / 2) {
    for (let x = 0; x <= 256; x += step / 2) {
      if ((Math.round(x / (step / 2)) + Math.round(y / (step / 2))) % 2 === 0) {
        ctx.fillStyle = '#fff5fa';
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  return finalizeColorTexture(canvas, anisotropy, 2, 2);
}

export function createCDCoverTexture(
  trackId: SynthTrackId,
  anisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);

  if (trackId === 'la-gata-coqueta') {
    grad.addColorStop(0, '#2a081d');
    grad.addColorStop(0.5, '#b8156e');
    grad.addColorStop(1, '#e0218a');
  } else {
    grad.addColorStop(0, '#1a0b14');
    grad.addColorStop(0.55, '#59153c');
    grad.addColorStop(1, '#d4af37');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Holographic rings
  for (let r = 60; r <= 230; r += 34) {
    ctx.strokeStyle =
      trackId === 'la-gata-coqueta'
        ? 'rgba(247, 231, 206, 0.25)'
        : 'rgba(212, 175, 55, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Gold editorial border
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, 472, 472);

  ctx.fillStyle = '#f7e7ce';
  ctx.textAlign = 'center';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MICHELLE RELAYZE', 256, 84);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 44px "Playfair Display", Georgia, serif';
  if (trackId === 'la-gata-coqueta') {
    ctx.fillText('LA GATA', 256, 235);
    ctx.fillText('COQUETA', 256, 288);
    ctx.fillStyle = '#f6c3db';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('MUSIC PRODUCTION · BELENTANI', 256, 434);
  } else {
    ctx.fillText("I'M THE", 256, 235);
    ctx.fillText('QUEEN', 256, 288);
    ctx.fillStyle = '#f7e7ce';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SINGLE OFICIAL · OCT 2026', 256, 434);
  }

  return finalizeColorTexture(canvas, anisotropy);
}

export function createSkylineTexture(anisotropy: number, panorama = false): THREE.CanvasTexture {
  const width = panorama ? 1536 : 768;
  const [canvas, ctx] = makeCanvas(width, 1024);
  const sky = ctx.createLinearGradient(0, 0, 0, 1024);
  sky.addColorStop(0, '#100e26');
  sky.addColorStop(0.35, '#45214e');
  sky.addColorStop(0.54, '#ad4b75');
  sky.addColorStop(0.69, '#fdae88');
  sky.addColorStop(1, '#281334');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, 1024);

  let seed = 1207;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < width / 4; i++) {
    const size = 0.6 + random() ** 3 * 2.4;
    ctx.fillStyle = i % 4 === 0 ? '#fffade' : '#f7d8f595';
    ctx.fillRect(random() * width, random() * 480, size, size);
  }

  // The moon is framed by the suite window. Keep the wide exterior sky clear
  // so both views can be in the same shot during the runway tour.
  if (!panorama) {
    const x = width * 0.7;
    pool(ctx, x, 248, 275, 275, '#feb8b73d');
    pool(ctx, x, 248, 110, 110, '#ffe2b881');
    ctx.fillStyle = '#fff4d2';
    ctx.beginPath();
    ctx.arc(x, 248, 42, 0, Math.PI * 2);
    ctx.fill();
  }

  // Successive layers of rooftops recede into the warm haze.
  for (const [layer, tone] of ['#813864', '#58264c', '#321834', '#1d112a'].entries()) {
    let left = 0;
    while (left < width) {
      const w = Math.round(14 + layer * 9 + random() * (34 + 15 * layer));
      const top = Math.floor(570 + layer * 63 - random() * (100 + 47 * layer));
      ctx.fillStyle = tone;
      ctx.fillRect(left, top, w + 1, 1024 - top);
      ctx.fillRect(left + w * 0.16, top - 8, w * 0.68, 9);
      if (random() < 0.3) ctx.fillRect(left + 9, top - 32, 2, 32);
      const step = 7 + layer * 3;
      for (let y = top + 8; y < 1020; y += step * 1.22) {
        for (let u = left + 6; u < left + w - 6; u += step) {
          if (random() < 0.56) continue;
          ctx.fillStyle = random() < 0.16 ? '#efb5cd83' : '#ffda99be';
          ctx.fillRect(u, y, step * 0.48, step * 0.34);
        }
      }
      left += w;
    }
  }
  return finalizeColorTexture(canvas, anisotropy);
}

export function createTVScreenTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 384);
  const grad = ctx.createLinearGradient(0, 0, 512, 384);
  grad.addColorStop(0, '#2c0a21');
  grad.addColorStop(1, '#e0218a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);

  // Subtle CRT scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (let y = 0; y < 384; y += 6) {
    ctx.fillRect(0, y, 512, 2);
  }

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, 476, 348);

  ctx.fillStyle = '#f7e7ce';
  ctx.textAlign = 'center';
  ctx.font = '700 36px "Playfair Display", Georgia, serif';
  ctx.fillText('LA CASA DE', 256, 152);
  ctx.fillText('LAS REINAS', 256, 198);

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('1.er REALITY TRANS DEL MUNDO · 2023', 256, 250);
  ctx.fillStyle = '#f6c3db';
  ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SALA AQUARELLA · BARCELONA', 256, 286);

  return finalizeColorTexture(canvas, anisotropy);
}

export function createPhotoFrameTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  anisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 320);
  const grad = ctx.createLinearGradient(0, 0, 0, 320);
  grad.addColorStop(0, '#2a0f20');
  grad.addColorStop(1, accentHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 320);

  ctx.strokeStyle = '#f7e7ce';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 228, 292);

  // Stylized crown emblem
  ctx.fillStyle = '#f7e7ce';
  ctx.beginPath();
  ctx.moveTo(88, 130);
  ctx.lineTo(98, 92);
  ctx.lineTo(128, 114);
  ctx.lineTo(158, 92);
  ctx.lineTo(168, 130);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '700 22px "Playfair Display", Georgia, serif';
  ctx.fillText(title, 128, 188);

  ctx.fillStyle = '#f7e7ce';
  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, 128, 226);

  return finalizeColorTexture(canvas, anisotropy);
}

export function createMarqueeTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 256);
  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#2b091d');
  grad.addColorStop(0.5, '#5b133e');
  grad.addColorStop(1, '#2b091d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 996, 228);

  // Subtle gold marquee bulbs along top and bottom border
  for (let x = 44; x <= 980; x += 44) {
    for (const y of [32, 224]) {
      ctx.fillStyle = '#fff5d1';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#e0218a';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ff99cf';
  ctx.font = '700 108px "Playfair Display", Georgia, serif';
  ctx.fillText('MICHELLE', 512, 134);

  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff5fa';
  ctx.lineWidth = 2;
  ctx.strokeText('MICHELLE', 512, 134);

  return finalizeColorTexture(canvas, anisotropy);
}

export function createBrushedMetalRoughnessTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#9a9a9a';
  ctx.fillRect(0, 0, 256, 256);
  // Cepillado horizontal: miles de micro-arañazos alineados, como latón pulido a mano.
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 1400; i++) {
    const y = rnd() * 256;
    const x = rnd() * 256;
    const len = 24 + rnd() * 140;
    const shade = Math.floor(110 + rnd() * 110);
    ctx.strokeStyle = `rgba(${shade},${shade},${shade},0.55)`;
    ctx.lineWidth = 0.6 + rnd() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rnd() - 0.5) * 1.4);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createPlasterBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 4242;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  // Grano de yeso pintado: manchas suaves de altura, sin ruido duro.
  for (let i = 0; i < 4200; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const r = 2 + rnd() * 9;
    const g = Math.floor(98 + rnd() * 60);
    ctx.fillStyle = `rgba(${g},${g},${g},0.15)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(26, 11, 20, 0.8)');
  grad.addColorStop(0.48, 'rgba(26, 11, 20, 0.44)');
  grad.addColorStop(1, 'rgba(26, 11, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createRunwayFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 1024);
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#2a0b1d');
  grad.addColorStop(0.12, '#140610');
  grad.addColorStop(0.5, '#25091a');
  grad.addColorStop(0.88, '#140610');
  grad.addColorStop(1, '#2a0b1d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  // Pink & gold marble veining across catwalk
  for (let i = 0; i < 24; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(224, 33, 138, 0.16)' : 'rgba(212, 175, 55, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let x = (i * 43) % 512;
    let y = (i * 89) % 1024;
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (s % 2 === 0 ? 1 : -1) * 48;
      y += 65;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Gold edge inlay stripes
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(28, 0, 10, 1024);
  ctx.fillRect(474, 0, 10, 1024);

  // Subtle queen pink center runner glow
  ctx.fillStyle = 'rgba(224, 33, 138, 0.25)';
  ctx.fillRect(246, 0, 20, 1024);

  return finalizeColorTexture(canvas, anisotropy, 1, 2);
}

export function createCollectorPedimentTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 256);
  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#e0218a');
  grad.addColorStop(0.5, '#ff6ebc');
  grad.addColorStop(1, '#c21873');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = '#f7e7ce';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 996, 228);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff5d1';
  ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText("THE QUEEN'S COLLECTION · EDICIÓN 2026", 512, 72);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 84px "Playfair Display", Georgia, serif';
  ctx.fillText('MICHELLE RELAYZE', 512, 162);

  ctx.fillStyle = '#fff5fa';
  ctx.font = 'italic 600 28px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Get Ready for the Crown', 512, 214);

  return finalizeColorTexture(canvas, anisotropy);
}

export function createQueenDollsNeonTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#180612';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#e0218a';
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 16, 480, 224);

  ctx.textAlign = 'center';
  ctx.shadowColor = '#e0218a';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ff99cf';
  ctx.font = '700 54px "Playfair Display", Georgia, serif';
  ctx.fillText('QUEEN DOLLS', 256, 114);

  ctx.shadowColor = '#d4af37';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#f7e7ce';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('ROOFTOP VIP · BARCELONA', 256, 174);

  return finalizeColorTexture(canvas, anisotropy);
}

export function createPhotocallTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#2a091d');
  grad.addColorStop(0.55, '#59153c');
  grad.addColorStop(1, '#b8156e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 476, 476);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(247, 231, 206, 0.22)';
  ctx.font = '700 26px "Playfair Display", Georgia, serif';
  for (let row = 80; row <= 440; row += 90) {
    ctx.fillText('QUEENHOUSE · MIAU EVENTS', 256, row);
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 50px "Playfair Display", Georgia, serif';
  ctx.fillText('THE QUEEN', 256, 235);
  ctx.fillStyle = '#f7e7ce';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MICHELLE RELAYZE · PHOTOCALL', 256, 286);

  return finalizeColorTexture(canvas, anisotropy);
}

export function createPoolTileTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#b8156e';
  ctx.fillRect(0, 0, 256, 256);

  const cell = 32;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const shade = (x + y) % 3 === 0 ? '#f472b6' : (x + y) % 2 === 0 ? '#e0218a' : '#d61f7f';
      ctx.fillStyle = shade;
      ctx.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
    }
  }
  return finalizeColorTexture(canvas, anisotropy, 3, 2);
}

export function createSatinWeaveBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  // Fine warp & weft directional sheen threads (linear data texture)
  for (let y = 0; y < 256; y += 2) {
    const shade = y % 4 === 0 ? 156 : 112;
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = 'rgba(220, 220, 220, 0.22)';
    ctx.fillRect(x, 0, 1, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createRadialGlowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.35, 'rgba(255, 214, 238, 0.85)');
  grad.addColorStop(0.75, 'rgba(247, 231, 206, 0.25)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createSoftBlushTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(244, 114, 182, 0.92)');
  grad.addColorStop(0.45, 'rgba(244, 114, 182, 0.42)');
  grad.addColorStop(1, 'rgba(244, 114, 182, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createHairStrandTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 3) {
    const shade = 104 + Math.round(Math.sin(x * 0.7) * 32);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(x, 0, 2, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createStudioMirrorFallbackTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 768);
  const grad = ctx.createLinearGradient(0, 0, 512, 768);
  grad.addColorStop(0, '#422139');
  grad.addColorStop(0.32, '#bd8da1');
  grad.addColorStop(0.58, '#6d425e');
  grad.addColorStop(0.85, '#381a33');
  grad.addColorStop(1, '#8e445b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 768);

  // Diagonal luxury glass reflection streaks
  ctx.save();
  ctx.translate(256, 384);
  ctx.rotate(-0.45);
  const streak1 = ctx.createLinearGradient(-120, 0, 120, 0);
  streak1.addColorStop(0, 'rgba(255,255,255,0)');
  streak1.addColorStop(0.5, 'rgba(255,255,255,0.45)');
  streak1.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = streak1;
  ctx.fillRect(-140, -500, 220, 1000);
  ctx.restore();

  // Subtle gilded bevel inner highlight
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 484, 740);

  return finalizeColorTexture(canvas, anisotropy);
}

// Static pools of light, baked once into the suite finishes for both render paths.
function pool(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w, h);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

export function createSuiteWall(anisotropy: number) {
  const [canvas, ctx] = makeCanvas(1536, 640);
  const wash = ctx.createLinearGradient(0, 0, 0, 640);
  wash.addColorStop(0, '#4b1f37');
  wash.addColorStop(0.08, '#a35b78');
  wash.addColorStop(0.4, '#842f58');
  wash.addColorStop(0.8, '#47132c');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 1536, 640);
  for (let x = 0; x < 1536; x += 64) {
    ctx.strokeStyle = '#ffdcc931';
    ctx.lineWidth = 1.4;
    for (let y = -48; y < 512; y += 96) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 32, y + 48);
      ctx.lineTo(x + 64, y);
      ctx.moveTo(x, y);
      ctx.lineTo(x + 32, y - 48);
      ctx.lineTo(x + 64, y);
      ctx.stroke();
      ctx.fillStyle = '#ffdeb84a';
      ctx.fillRect(x - 2, y - 2, 4, 4);
    }
  }
  for (const x of [219, 908]) {
    pool(ctx, x, 232, 184, 255, '#ffb17aba');
    pool(ctx, x, 258, 65, 98, '#fff3cabf');
  }
  pool(ctx, 738, 128, 370, 130, '#f979b495');
  pool(ctx, 1240, 285, 254, 255, '#ba93ff70');
  return finalizeColorTexture(canvas, anisotropy);
}

export function createRugTexture(anisotropy: number) {
  const [canvas, ctx] = makeCanvas(1024, 1024);
  ctx.fillStyle = '#a8486f';
  ctx.fillRect(0, 0, 1024, 1024);
  pool(ctx, 512, 512, 530, 530, '#f98db1');
  pool(ctx, 512, 400, 313, 315, '#2b031ecf');
  pool(ctx, 512, 219, 268, 95, '#290619b0');
  pool(ctx, 886, 204, 266, 175, '#31041cb5');
  for (const r of [456, 470, 497]) {
    ctx.beginPath();
    ctx.strokeStyle = '#ffdc9eb5';
    ctx.arc(512, 512, r, 0, Math.PI * 2);
    ctx.lineWidth = r === 470 ? 5 : 2;
    ctx.stroke();
  }
  ctx.translate(512, 512);
  ctx.fillStyle = '#ffe1b3';
  for (let i = 0; i < 96; i++) {
    ctx.rotate(Math.PI / 48);
    ctx.beginPath();
    ctx.moveTo(0, 475);
    ctx.lineTo(4, 484);
    ctx.lineTo(0, 493);
    ctx.lineTo(-4, 484);
    ctx.fill();
  }
  return finalizeColorTexture(canvas, anisotropy);
}

export function createShelfLining(anisotropy: number) {
  const [canvas, ctx] = makeCanvas(512, 768);
  ctx.fillStyle = '#290d22';
  ctx.fillRect(0, 0, 512, 768);
  for (let x = 0; x < 512; x += 13) {
    ctx.fillStyle = '#f2b68c24';
    ctx.fillRect(x, 0, 3, 768);
  }
  for (const y of [0, 158, 352]) {
    pool(ctx, 256, y, 415, 198, '#ff8b668a');
    pool(ctx, 256, y, 384, 74, '#ffe4a8d1');
    ctx.fillStyle = '#ffe9bb';
    ctx.fillRect(8, y, 496, 6);
  }
  return finalizeColorTexture(canvas, anisotropy);
}

export function createPaneling(anisotropy: number) {
  const [canvas, ctx] = makeCanvas(384, 320);
  const grad = ctx.createLinearGradient(0, 0, 0, 320);
  grad.addColorStop(0, '#7a4659');
  grad.addColorStop(0.15, '#d5949f');
  grad.addColorStop(0.73, '#a66b7f');
  grad.addColorStop(1, '#472033');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 384, 320);
  for (const [margin, tone] of [[22, '#744457'], [25, '#eab592'], [30, '#6d3648'], [39, '#ddaa95']] as const) {
    ctx.strokeStyle = tone;
    ctx.lineWidth = 3;
    ctx.strokeRect(margin, margin, 384 - 2*margin, 320 - 2*margin);
  }
  return finalizeColorTexture(canvas, anisotropy, 8, 1);
}
