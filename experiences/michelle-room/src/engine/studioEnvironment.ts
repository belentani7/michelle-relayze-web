/**
 * Entorno de estudio horneado (técnica "Lightformer" + flag oscuro).
 *
 * Referencia técnica: pmndrs/drei Lightformer/Environment y el montaje de
 * iluminación de ksajayar/interactive-3d-product-showcase (MIT):
 * un escenario de paneles emisivos se pasa una sola vez a PMREMGenerator y
 * da reflejos nítidos y controlados al metal, al mármol y al vidrio, sin
 * archivos HDRI ni coste por fotograma.
 *
 * Se construye como escena Three.js pura (sin R3F ni drei).
 */
import * as THREE from 'three';

interface PanelSpec {
  color: number;
  intensity: number;
  position: [number, number, number];
  scale: [number, number];
  rotation?: [number, number, number];
  lookAtOrigin?: boolean;
}

const PANELS: PanelSpec[] = [
  // Softbox principal: luz cálida amplia desde arriba-derecha.
  { color: 0xfff1e0, intensity: 2.1, position: [1.5, 7.0, 4.0], scale: [12, 6], rotation: [-Math.PI / 3, 0, 0] },
  // Tira cenital estrecha: raya de brillo limpia en oro, mármol y cristal.
  { color: 0xffffff, intensity: 3.4, position: [2.0, 7.6, 0.4], scale: [14, 1.1], rotation: [-Math.PI / 2.1, 0, 0.12] },
  // Hero streak diagonal (referencia: Lightformer estrecho de interactive-3d-product-showcase):
  // una raya alargada a ~45° que recorre el borde superior de la falda y los metales.
  { color: 0xffffff, intensity: 2.8, position: [-4.5, 5.2, 5.2], scale: [8, 0.9], rotation: [-Math.PI / 4, 0, 0] },
  // Relleno frío lateral: da forma a los cantos que miran al oeste.
  { color: 0xcbd6ea, intensity: 0.95, position: [-7.5, 3.2, 1.5], scale: [9, 5.5], lookAtOrigin: true },
  // Acento rosa couture en el este: tiñe cromados y sedas.
  { color: 0xd65a9c, intensity: 0.85, position: [7.5, 2.6, -0.5], scale: [7, 4.5], lookAtOrigin: true },
  // Kicker dorado bajo: separa la base de los muebles.
  { color: 0xffd9a0, intensity: 0.6, position: [-2.5, 1.0, 6.5], scale: [6, 2], lookAtOrigin: true },
  // Rebote cálido del suelo.
  { color: 0x3a1e2a, intensity: 0.5, position: [0, -5.5, 0], scale: [24, 24], rotation: [Math.PI / 2, 0, 0] },
  // Flag oscuro cercano: recorta el reflejo y da contraste de tarjeta negra.
  { color: 0x050308, intensity: 1.0, position: [0.5, 1.0, 4.6], scale: [9, 6], lookAtOrigin: true },
];

export interface StudioEnvironmentHandle {
  scene: THREE.Scene;
  dispose: () => void;
}

export function createStudioEnvironmentScene(): StudioEnvironmentHandle {
  const scene = new THREE.Scene();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // Cáscara oscura ciruela: continuidad de reflejos en vez de negro absoluto.
  const shellGeo = new THREE.BoxGeometry(36, 24, 36);
  const shellMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0x140a12),
    side: THREE.BackSide,
    toneMapped: false,
  });
  const shell = new THREE.Mesh(shellGeo, shellMat);
  shell.position.y = 2;
  scene.add(shell);
  geometries.push(shellGeo);
  materials.push(shellMat);

  const panelGeo = new THREE.PlaneGeometry(1, 1);
  geometries.push(panelGeo);

  for (const spec of PANELS) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(spec.color).multiplyScalar(spec.intensity),
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(panelGeo, mat);
    mesh.position.set(...spec.position);
    mesh.scale.set(spec.scale[0], spec.scale[1], 1);
    if (spec.rotation) mesh.rotation.set(...spec.rotation);
    if (spec.lookAtOrigin) mesh.lookAt(0, 0.8, 0);
    scene.add(mesh);
    materials.push(mat);
  }

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
  };

  return { scene, dispose };
}
