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
  const [canvas, ctx] = makeCanvas(1024, 1024);
  const W = 1024;
  const H = 1024;

  // Deep Mediterranean night sky warming into a Rosa Reina horizon glow
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0b0414');
  sky.addColorStop(0.36, '#1d0827');
  sky.addColorStop(0.58, '#4a1243');
  sky.addColorStop(0.72, '#9a2a6c');
  sky.addColorStop(0.8, '#e06a9e');
  sky.addColorStop(1, '#2a0a20');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Warm city glow rising behind the skyline
  const horizonGlow = ctx.createRadialGradient(540, 790, 20, 540, 790, 520);
  horizonGlow.addColorStop(0, 'rgba(255, 196, 150, 0.55)');
  horizonGlow.addColorStop(0.35, 'rgba(255, 110, 172, 0.28)');
  horizonGlow.addColorStop(1, 'rgba(255, 110, 172, 0)');
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, 300, W, 724);

  // Moon with soft halo
  const moonX = 792;
  const moonY = 188;
  const moonHalo = ctx.createRadialGradient(moonX, moonY, 20, moonX, moonY, 150);
  moonHalo.addColorStop(0, 'rgba(255, 240, 208, 0.55)');
  moonHalo.addColorStop(0.4, 'rgba(255, 214, 226, 0.18)');
  moonHalo.addColorStop(1, 'rgba(255, 214, 226, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3d4';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(240, 210, 188, 0.4)';
  ctx.beginPath();
  ctx.arc(moonX - 12, moonY - 8, 8, 0, Math.PI * 2);
  ctx.arc(moonX + 14, moonY + 12, 5, 0, Math.PI * 2);
  ctx.fill();

  // Scattered stars with a few four-point sparkles
  for (let i = 0; i < 240; i++) {
    const hashX = Math.abs(Math.sin(i * 12.9898 + 4.1414) * 43758.5453) % 1;
    const hashY = Math.abs(Math.sin(i * 78.233 + 1.732) * 24634.6345) % 1;
    const sx = hashX * (W - 16) + 8;
    const sy = hashY * 600 + 10;
    const size = i % 11 === 0 ? 4.2 : i % 4 === 0 ? 2.8 : 1.6;
    ctx.fillStyle = i % 5 === 0 ? '#ffe7bf' : 'rgba(255, 255, 255, 0.85)';
    if (i % 23 === 0) {
      ctx.fillRect(sx - size * 2.2, sy, size * 4.4, 1.4);
      ctx.fillRect(sx, sy - size * 2.2, 1.4, size * 4.4);
    }
    ctx.fillRect(sx, sy, size, size);
  }

  // Soft magenta cloud wisps drifting above the horizon
  for (let i = 0; i < 9; i++) {
    const cx = (i * 137 + 90) % W;
    const cy = 560 + (i % 3) * 38;
    const rx = 150 + (i % 4) * 44;
    const ry = 20 + (i % 3) * 8;
    const cloud = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    cloud.addColorStop(0, 'rgba(255, 150, 196, 0.16)');
    cloud.addColorStop(1, 'rgba(255, 150, 196, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = cloud;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Distant hills / Collserola ridge
  ctx.fillStyle = '#250b28';
  ctx.beginPath();
  ctx.moveTo(0, 806);
  for (let x = 0; x <= W; x += 64) {
    const ridge = 760 + Math.sin(x * 0.006 + 1.2) * 34 + Math.sin(x * 0.017) * 12;
    ctx.lineTo(x, ridge);
  }
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Mid-distance skyline layer
  const drawBuilding = (
    bx: number,
    by: number,
    bw: number,
    bh: number,
    base: string,
    winColor: string,
    alpha: number
  ) => {
    ctx.fillStyle = base;
    ctx.fillRect(bx, by, bw, bh);
    // Rooftop antenna / crown
    if (bw > 70) {
      ctx.fillRect(bx + bw * 0.46, by - 22, 4, 22);
    }
    ctx.fillStyle = winColor;
    ctx.globalAlpha = alpha;
    for (let wy = by + 18; wy < by + bh - 14; wy += 26) {
      for (let wx = bx + 12; wx < bx + bw - 14; wx += 18) {
        const lit = Math.abs(Math.sin(wx * 1.7 + wy * 0.9)) > 0.36;
        if (lit) ctx.fillRect(wx, wy, 7, 11);
      }
    }
    ctx.globalAlpha = 1;
  };

  const farBuildings: [number, number, number, number][] = [
    [-10, 690, 88, 340],
    [86, 646, 62, 380],
    [160, 720, 86, 310],
    [258, 610, 54, 420],
    [326, 700, 96, 330],
    [436, 660, 64, 370],
    [520, 726, 78, 300],
    [612, 640, 58, 390],
    [686, 700, 94, 330],
    [792, 668, 62, 360],
    [868, 712, 88, 320],
    [960, 676, 70, 350],
  ];
  for (const [x, y, w, h] of farBuildings) {
    drawBuilding(x, y, w, h, '#2c1030', 'rgba(255, 224, 176, 0.75)', 0.6);
  }

  // Sagrada Familia inspired spires (left cluster)
  ctx.fillStyle = '#1a081d';
  const spires = [
    [120, 610, 30, 420],
    [166, 560, 26, 470],
    [210, 630, 30, 400],
    [252, 590, 24, 440],
  ];
  for (const [sx, sy, sw, sh] of spires) {
    ctx.beginPath();
    ctx.moveTo(sx, sy + sh);
    ctx.lineTo(sx + sw / 2, sy - 30);
    ctx.lineTo(sx + sw, sy + sh);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 216, 160, 0.55)';
    for (let wy = sy + 26; wy < sy + sh - 20; wy += 40) {
      ctx.fillRect(sx + sw / 2 - 3, wy, 6, 12);
    }
    ctx.fillStyle = '#1a081d';
  }

  // Torre Glories inspired bullet tower
  const torreX = 534;
  const torreBaseY = 950;
  const torreH = 290;
  const torreGrad = ctx.createLinearGradient(torreX - 34, 0, torreX + 34, 0);
  torreGrad.addColorStop(0, '#1c0922');
  torreGrad.addColorStop(0.5, '#35123d');
  torreGrad.addColorStop(1, '#170718');
  ctx.fillStyle = torreGrad;
  ctx.beginPath();
  ctx.moveTo(torreX - 34, torreBaseY);
  ctx.lineTo(torreX - 34, torreBaseY - torreH + 46);
  ctx.quadraticCurveTo(torreX, torreBaseY - torreH - 16, torreX + 34, torreBaseY - torreH + 46);
  ctx.lineTo(torreX + 34, torreBaseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 126, 198, 0.55)';
  for (let wy = torreBaseY - torreH + 50; wy < torreBaseY - 20; wy += 22) {
    for (let wx = torreX - 24; wx <= torreX + 20; wx += 12) {
      if (Math.abs(Math.sin(wx * 0.8 + wy)) > 0.42) ctx.fillRect(wx, wy, 6, 9);
    }
  }
  ctx.fillStyle = '#ffe6b8';
  ctx.fillRect(torreX - 2, torreBaseY - torreH - 28, 4, 20);

  // W Hotel inspired sail (right of centre)
  const sailX = 708;
  const sailBaseY = 952;
  ctx.fillStyle = '#1a0820';
  ctx.beginPath();
  ctx.moveTo(sailX - 44, sailBaseY);
  ctx.lineTo(sailX - 40, sailBaseY - 300);
  ctx.quadraticCurveTo(sailX + 4, sailBaseY - 392, sailX + 64, sailBaseY - 412);
  ctx.quadraticCurveTo(sailX + 44, sailBaseY - 230, sailX + 54, sailBaseY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 150, 198, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    ctx.beginPath();
    ctx.moveTo(sailX - 40 + t * 86, sailBaseY - 8);
    ctx.quadraticCurveTo(
      sailX - 20 + t * 70,
      sailBaseY - 200,
      sailX + 6 + t * 48,
      sailBaseY - 300 - t * 70
    );
    ctx.stroke();
  }

  // Foreground skyline silhouettes with lit windows
  const nearBuildings: [number, number, number, number][] = [
    [0, 760, 110, 270],
    [104, 806, 76, 230],
    [300, 786, 90, 250],
    [398, 830, 64, 210],
    [466, 780, 78, 250],
    [586, 820, 86, 220],
    [668, 796, 54, 240],
    [766, 772, 96, 260],
    [858, 814, 70, 230],
    [928, 786, 100, 250],
  ];
  for (const [x, y, w, h] of nearBuildings) {
    drawBuilding(x, y, w, h, '#110515', 'rgba(255, 226, 178, 0.92)', 0.85);
  }

  // Glowing coastal promenade reflection at the base
  const water = ctx.createLinearGradient(0, 920, 0, H);
  water.addColorStop(0, 'rgba(255, 126, 182, 0.28)');
  water.addColorStop(0.5, 'rgba(70, 18, 56, 0.5)');
  water.addColorStop(1, '#160613');
  ctx.fillStyle = water;
  ctx.fillRect(0, 920, W, H - 920);
  for (let i = 0; i < 28; i++) {
    const rx = (i * 73 + 30) % W;
    const ry = 934 + (i % 6) * 13;
    const rw = 18 + (i % 5) * 16;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 214, 160, 0.35)' : 'rgba(255, 140, 196, 0.28)';
    ctx.fillRect(rx, ry, rw, 2);
  }

  // Gentle vignette so the panel melts into the night staging
  const vignette = ctx.createRadialGradient(W / 2, H * 0.56, 260, W / 2, H * 0.56, 720);
  vignette.addColorStop(0, 'rgba(8, 2, 10, 0)');
  vignette.addColorStop(1, 'rgba(8, 2, 10, 0.72)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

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
