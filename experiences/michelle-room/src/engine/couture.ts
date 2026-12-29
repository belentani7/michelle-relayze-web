import * as THREE from 'three';

const tau = Math.PI * 2;
const segments = 144;

// Recompute both sides of the UV seam together after shaping the cloth.
function finishSeam(geo: THREE.LatheGeometry) {
  geo.computeVertexNormals();
  const normals = geo.getAttribute('normal');
  const stride = geo.parameters.points.length;
  const left = new THREE.Vector3();
  const right = new THREE.Vector3();
  for (let i = 0; i < stride; i++) {
    const j = normals.count - stride + i;
    left.fromBufferAttribute(normals, i).add(right.fromBufferAttribute(normals, j)).normalize();
    normals.setXYZ(i, left.x, left.y, left.z);
    normals.setXYZ(j, left.x, left.y, left.z);
  }
  return geo;
}

function drape(angle: number, t: number) {
  const phase = angle * 16 + 0.62 * t + 0.45 * Math.sin(angle * 3);
  return 1 + (0.035 + t * 0.048) * (Math.cos(phase) - 0.31 * Math.cos(phase * 2));
}

export function gownGeometry(tulle: boolean) {
  const profile = Array.from({ length: 33 }, (_, i) => {
    const t = 1 - i / 32;
    const radius = 0.134 + 0.40 * Math.sin(t ** 1.18 * Math.PI / 2);
    return new THREE.Vector2(radius + (tulle ? 0.006 + 0.012 * t : 0), 0.98 - 0.92 * t);
  });
  const geo = new THREE.LatheGeometry(profile, segments);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const a = tau * Math.floor(i / profile.length) / segments;
    const t = (0.98 - pos.getY(i)) / 0.92;
    const fold = drape(a, t);
    pos.setXYZ(i, pos.getX(i) * fold, pos.getY(i), pos.getZ(i) * fold);
  }
  return finishSeam(geo);
}

export function hemGeometry() {
  const edge = Array.from({ length: segments }, (_, i) => {
    const a = tau * i / segments;
    const r = 0.552 * drape(a, 1);
    return new THREE.Vector3(Math.sin(a) * r, 0.062, Math.cos(a) * r);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), segments, 0.008, 6, true);
}

export function bodiceGeometry() {
  const profile = [
    [0.147, 0.95], [0.127, 0.98], [0.111, 1.035], [0.119, 1.11],
    [0.138, 1.17], [0.149, 1.225], [0.147, 1.257], [0.142, 1.292],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(profile, 64);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const neckline = y > 1.28 && z > 0 ? 0.029 * Math.exp(-((x / 0.034) ** 2)) : 0;
    const contour = z > 0 ? 0.024 * Math.exp(-(((y - 1.224) / 0.062) ** 2)) : 0;
    pos.setXYZ(i, x * 1.06, y - neckline, z * (0.85 + contour * 8));
  }
  return finishSeam(geo);
}

export function curtainGeometry(width: number, height: number) {
  const geo = new THREE.PlaneGeometry(width, height, 72, 24);
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    const t = uv.getY(i);
    const u = uv.getX(i);
    const gather = Math.exp(-(((t - 0.39) / 0.15) ** 2));
    const wave = Math.sin(tau * (u * 6 + 0.13 * Math.sin(t * 5 + u * 3)));
    pos.setXYZ(i, pos.getX(i) * (1 - 0.57 * gather),
      pos.getY(i) + (1 - t) ** 7 * wave * 0.012,
      width * (0.10 * wave + 0.065 * Math.cos(t * 6)) * (1 - 0.5 * gather));
  }
  geo.computeVertexNormals();
  return geo;
}

// Variable-radius locks follow the curve's local frame, tapering to a fine tip.
export function hairLock(path: THREE.CatmullRomCurve3, radius: number) {
  const geo = new THREE.TubeGeometry(path, 32, radius, 10, false);
  const position = geo.getAttribute('position');
  const center = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  for (let ring = 0; ring <= 32; ring++) {
    const t = ring / 32;
    path.getPointAt(t, center);
    const scale = 1 - 0.96 * t ** 4;
    for (let j = 0; j <= 10; j++) {
      const i = ring * 11 + j;
      vertex.fromBufferAttribute(position, i).sub(center).multiplyScalar(scale).add(center);
      position.setXYZ(i, vertex.x, vertex.y, vertex.z);
    }
  }
  return geo;
}

export function armGeometry(side: number) {
  // Wrist to shoulder. Offsets describe the pose within the shoulder pivot.
  const rings = [
    [0.015, -0.423, 0.03, 0.094], [0.018, -0.387, 0.039, 0.078],
    [0.026, -0.302, 0.063, 0.04], [0.027, -0.26, 0.071, 0.021],
    [0.025, -0.22, 0.072, 0.008], [0.029, -0.17, 0.056, 0.003],
    [0.035, -0.09, 0.033, 0], [0.039, -0.04, 0.016, 0],
    [0.042, -0.008, 0, 0], [0.038, 0.018, -0.012, 0], [0.014, 0.032, -0.022, 0],
  ];
  const geo = new THREE.LatheGeometry(rings.map(([r,y]) => new THREE.Vector2(r, y)), 24);
  const position = geo.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const [, , x, z] = rings[i % rings.length];
    position.setXYZ(i, position.getX(i) + side*x, position.getY(i), position.getZ(i) + z);
  }
  return finishSeam(geo);
}
