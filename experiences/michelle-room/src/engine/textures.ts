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
  ctx.fillStyle = '#f1eae4';
  ctx.fillRect(0, 0, 512, 512);

  // Damero de mármol marfil y greige con junta de latón
  const tile = 128;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const isAlt = (x + y) % 2 === 1;
      ctx.fillStyle = isAlt ? '#e6dbd3' : '#f6f0eb';
      ctx.fillRect(x * tile, y * tile, tile, tile);

      ctx.strokeStyle = 'rgba(160, 132, 92, 0.4)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * tile + 1, y * tile + 1, tile - 2, tile - 2);
    }
  }

  // Vetas de mármol gris cálido
  ctx.strokeStyle = 'rgba(126, 104, 116, 0.16)';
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

  return finalizeColorTexture(canvas, anisotropy, 3, 3);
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

export function createSkylineTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#120718');
  sky.addColorStop(0.55, '#3b1236');
  sky.addColorStop(1, '#c93a84');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 512);

  // Organic scattered stars
  for (let i = 0; i < 95; i++) {
    const hashX = Math.abs(Math.sin(i * 12.9898 + 4.1414) * 43758.5453) % 1;
    const hashY = Math.abs(Math.sin(i * 78.233 + 1.732) * 24634.6345) % 1;
    const sx = Math.floor(hashX * 504) + 4;
    const sy = Math.floor(hashY * 265) + 8;
    const size = i % 7 === 0 ? 3.5 : i % 3 === 0 ? 2.5 : 1.5;
    ctx.fillStyle = i % 4 === 0 ? '#f7e7ce' : 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(sx, sy, size, size);
  }

  // Moon
  ctx.fillStyle = '#fff4d2';
  ctx.beginPath();
  ctx.arc(390, 110, 32, 0, Math.PI * 2);
  ctx.fill();

  // Barcelona skyline silhouettes (including W Hotel sail & Torre Glories inspired forms)
  ctx.fillStyle = '#180916';
  const buildings = [
    [0, 340, 64, 172],
    [60, 300, 52, 212],
    [110, 355, 68, 157],
    [182, 260, 44, 252],
    [232, 330, 80, 182],
    [320, 290, 62, 222],
    [388, 345, 58, 167],
    [445, 315, 67, 197],
  ];
  for (const [bx, by, bw, bh] of buildings) {
    ctx.fillRect(bx, by, bw, bh);
    // Warm window lights
    ctx.fillStyle = 'rgba(247, 231, 206, 0.45)';
    for (let wy = by + 16; wy < 490; wy += 22) {
      for (let wx = bx + 10; wx < bx + bw - 12; wx += 14) {
        if ((wx + wy) % 3 !== 0) {
          ctx.fillRect(wx, wy, 5, 8);
        }
      }
    }
    ctx.fillStyle = '#180916';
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
  grad.addColorStop(0, 'rgba(26, 11, 20, 0.52)');
  grad.addColorStop(0.55, 'rgba(26, 11, 20, 0.2)');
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
  ctx.fillStyle = '#1f7f86';
  ctx.fillRect(0, 0, 256, 256);

  // Mosaico aqua y turquesa: contraste complementario con la ciudad rosa.
  const cell = 32;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const shade = (x + y) % 3 === 0 ? '#8ad9d2' : (x + y) % 2 === 0 ? '#2fa3a8' : '#238c96';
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
  grad.addColorStop(0, '#f8e6f1');
  grad.addColorStop(0.32, '#fff8fc');
  grad.addColorStop(0.58, '#e8cadc');
  grad.addColorStop(0.85, '#fdf2f8');
  grad.addColorStop(1, '#d8b4ca');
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
