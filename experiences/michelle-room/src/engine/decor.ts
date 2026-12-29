import * as THREE from 'three';

// Arch in local coordinates. Reflector samples the projected view while the
// software mirror uses the same silhouette with normalized texture coordinates.
function arch(radius: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-radius, 0.1);
  shape.lineTo(radius, 0.1);
  shape.lineTo(radius, 1.77);
  shape.absarc(0, 1.77, radius, 0, Math.PI);
  shape.closePath();
  return shape;
}

export function mirrorPane() {
  const geometry = new THREE.ShapeGeometry(arch(0.624), 36);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, position.getX(i) / 1.248 + 0.5, position.getY(i) / 2.394);
  }
  return geometry;
}

export function addMirrorFrame(parent: THREE.Group, gold: THREE.Material, glow: THREE.Texture) {
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(arch(0.737), {
    depth: 0.08, bevelSize: 0.018, bevelThickness: 0.014, bevelSegments: 3, curveSegments: 36,
  }), gold);
  frame.position.z = -0.05;
  frame.castShadow = true;
  parent.add(frame);

  const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffdfb8).multiplyScalar(1.7) });
  for (const radius of [0.626, 0.735]) {
    const path = new THREE.CurvePath<THREE.Vector3>();
    const point = (angle: number) => new THREE.Vector3(radius * Math.cos(angle), 1.77 + radius * Math.sin(angle), 0.054);
    path.add(new THREE.LineCurve3(new THREE.Vector3(radius, 0.11, 0.054), point(0)));
    for (let i = 0; i < 56; i++) {
      path.add(new THREE.LineCurve3(point(i * Math.PI / 56), point((i + 1) * Math.PI / 56)));
    }
    path.add(new THREE.LineCurve3(point(Math.PI), new THREE.Vector3(-radius, 0.11, 0.054)));
    parent.add(new THREE.Mesh(new THREE.TubeGeometry(path, 160, 0.008, 6), radius < 0.7 ? strip : gold));
  }

  const lights: THREE.Vector3[] = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) lights.push(new THREE.Vector3(side * 0.68, 0.25 + 0.19 * i, 0.075));
  }
  for (let i = 0; i <= 12; i++) {
    const a = i * Math.PI / 12;
    lights.push(new THREE.Vector3(0.68 * Math.cos(a), 1.77 + 0.68 * Math.sin(a), 0.075));
  }
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.033, 12, 8), strip, lights.length);
  const halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.32, 0.32),
    new THREE.MeshBasicMaterial({ map: glow, color: 0xffb16d, transparent: true, opacity: 0.38,
      blending: THREE.AdditiveBlending, depthWrite: false }), lights.length);
  const matrix = new THREE.Matrix4();
  lights.forEach(({x, y, z}, i) => {
    bulbs.setMatrixAt(i, matrix.makeTranslation(x, y, z));
    halos.setMatrixAt(i, matrix.makeTranslation(x, y, z + 0.035));
  });
  parent.add(bulbs, halos);
}
