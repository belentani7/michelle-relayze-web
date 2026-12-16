import * as THREE from 'three';
import type { DogStyleState } from '../types/queenhouse';

export class GlamCompanionDog {
  public readonly group = new THREE.Group();
  private dogPivot = new THREE.Group();
  private headGroup = new THREE.Group();
  private tailGroup = new THREE.Group();
  private leftEar = new THREE.Group();
  private rightEar = new THREE.Group();
  private collarGroup = new THREE.Group();

  private furMat: THREE.MeshPhysicalMaterial;
  private vestMat: THREE.MeshPhysicalMaterial;
  private bowMat: THREE.MeshPhysicalMaterial;
  private collarMat: THREE.MeshStandardMaterial;
  private jewelMat: THREE.MeshPhysicalMaterial;
  private bedMat: THREE.MeshPhysicalMaterial;
  private bedTrimMat: THREE.MeshStandardMaterial;
  private noseMat: THREE.MeshPhysicalMaterial;
  private eyeMat: THREE.MeshPhysicalMaterial;
  private catchlightMat: THREE.MeshBasicMaterial;
  private cheekMat: THREE.MeshStandardMaterial;
  private shadowPlane: THREE.Mesh;

  private trickKind: 'none' | 'spin' | 'jump' = 'none';
  private trickTime = 0;

  constructor(shadowTexture: THREE.Texture, initialStyle: DogStyleState) {
    this.group.name = 'glam-dog';
    this.group.userData.objectId = 'glam-dog';

    this.shadowPlane = new THREE.Mesh(
      new THREE.CircleGeometry(0.36, 24),
      new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      })
    );
    this.shadowPlane.rotation.x = -Math.PI / 2;
    this.shadowPlane.position.y = 0.015;
    this.group.add(this.shadowPlane);

    this.furMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialStyle.coatHex),
      roughness: 0.65,
      metalness: 0.02,
      sheen: 0.9,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color(0xfff9f5),
    });

    this.vestMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialStyle.outfitHex),
      roughness: 0.25,
      metalness: 0,
      sheen: 0.95,
      sheenRoughness: 0.22,
      sheenColor: new THREE.Color(0xffe0f2),
    });

    this.bowMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialStyle.bowHex),
      roughness: 0.24,
      metalness: 0,
      sheen: 0.95,
      clearcoat: 0.28,
    });

    this.collarMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.18,
      metalness: 0.92,
    });

    this.jewelMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff8f5,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      iridescence: 0.6,
    });

    this.bedMat = new THREE.MeshPhysicalMaterial({
      color: 0xd85a9f,
      roughness: 0.42,
      metalness: 0,
      sheen: 0.9,
      sheenColor: new THREE.Color(0xffcce8),
    });

    this.bedTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.2,
      metalness: 0.9,
    });

    this.noseMat = new THREE.MeshPhysicalMaterial({
      color: 0x160a10,
      roughness: 0.14,
      clearcoat: 1.0,
    });

    this.eyeMat = new THREE.MeshPhysicalMaterial({
      color: 0x1b0b12,
      roughness: 0.06,
      clearcoat: 1.0,
    });

    this.catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.cheekMat = new THREE.MeshStandardMaterial({
      color: 0xff7eb9,
      roughness: 0.8,
      transparent: true,
      opacity: 0.48,
    });

    this.buildTuftedBed();
    this.buildPupBody();
    this.group.add(this.dogPivot);
    this.applyStyle(initialStyle);
  }

  private buildTuftedBed() {
    const bedGroup = new THREE.Group();
    const cushionBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.35, 0.08, 28),
      this.bedMat
    );
    cushionBase.position.y = 0.05;
    cushionBase.castShadow = true;
    cushionBase.receiveShadow = true;
    bedGroup.add(cushionBase);

    const bolster = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 12, 28), this.bedMat);
    bolster.rotation.x = Math.PI / 2;
    bolster.position.y = 0.095;
    bedGroup.add(bolster);

    const goldPiping = new THREE.Mesh(
      new THREE.TorusGeometry(0.325, 0.012, 8, 28),
      this.bedTrimMat
    );
    goldPiping.rotation.x = Math.PI / 2;
    goldPiping.position.y = 0.082;
    bedGroup.add(goldPiping);

    this.group.add(bedGroup);
  }

  private buildPupBody() {
    // Grounded neatly on top of satin bed cushion (y = 0.09)
    this.dogPivot.position.set(0, 0.09, 0);

    // Sculpted torso + satin couture coat vest
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.14, 8, 16), this.furMat);
    torso.rotation.x = Math.PI / 2.35;
    torso.position.set(0, 0.135, -0.02);
    torso.castShadow = true;
    this.dogPivot.add(torso);

    const coutureVest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082, 0.098, 0.13, 18),
      this.vestMat
    );
    coutureVest.rotation.x = 0.24;
    coutureVest.position.set(0, 0.145, -0.01);
    coutureVest.castShadow = true;
    this.dogPivot.add(coutureVest);

    // Chest fluff puff
    const chestFluff = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), this.furMat);
    chestFluff.scale.set(1.02, 0.92, 0.92);
    chestFluff.position.set(0, 0.185, 0.055);
    this.dogPivot.add(chestFluff);

    // 4 cute paws seated gracefully
    for (const side of [-1, 1]) {
      const frontLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.095, 6, 10), this.furMat);
      frontLeg.position.set(side * 0.054, 0.075, 0.072);
      frontLeg.castShadow = true;
      this.dogPivot.add(frontLeg);

      const frontPaw = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), this.furMat);
      frontPaw.scale.set(1.0, 0.72, 1.2);
      frontPaw.position.set(side * 0.054, 0.02, 0.084);
      this.dogPivot.add(frontPaw);

      const backHaunch = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), this.furMat);
      backHaunch.position.set(side * 0.068, 0.062, -0.065);
      this.dogPivot.add(backHaunch);

      const backPaw = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), this.furMat);
      backPaw.scale.set(1.0, 0.72, 1.25);
      backPaw.position.set(side * 0.072, 0.02, -0.02);
      this.dogPivot.add(backPaw);
    }

    // Fluffy Pom-Pom Wagging Tail
    this.tailGroup.position.set(0, 0.105, -0.115);
    const tailStem = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.055, 6, 8), this.furMat);
    tailStem.rotation.x = -0.65;
    tailStem.position.set(0, 0.035, -0.02);
    this.tailGroup.add(tailStem);
    const tailPom = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), this.furMat);
    tailPom.position.set(0, 0.072, -0.044);
    this.tailGroup.add(tailPom);
    this.dogPivot.add(this.tailGroup);

    // Collar + Pendant group
    this.collarGroup.position.set(0, 0.225, 0.042);
    this.collarGroup.rotation.x = 0.22;
    this.dogPivot.add(this.collarGroup);

    // Sculpted Head + Fluffy Ears + Satin Ribbon Bow
    this.headGroup.position.set(0, 0.29, 0.065);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.09, 18, 16), this.furMat);
    cranium.scale.set(1.04, 0.96, 0.96);
    cranium.castShadow = true;
    this.headGroup.add(cranium);

    const topPoof = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), this.furMat);
    topPoof.scale.set(1.1, 0.78, 0.95);
    topPoof.position.set(0, 0.068, -0.005);
    this.headGroup.add(topPoof);

    // Snout & button nose
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), this.furMat);
    snout.scale.set(1.05, 0.82, 1.05);
    snout.position.set(0, -0.022, 0.072);
    this.headGroup.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), this.noseMat);
    nose.scale.set(1.25, 0.85, 0.9);
    nose.position.set(0, -0.01, 0.112);
    this.headGroup.add(nose);

    for (const side of [-1, 1]) {
      // Expressive Eyes with catchlight
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), this.eyeMat);
      eye.position.set(side * 0.036, 0.012, 0.078);
      this.headGroup.add(eye);

      const catchlight = new THREE.Mesh(
        new THREE.SphereGeometry(0.0052, 6, 6),
        this.catchlightMat
      );
      catchlight.position.set(side * 0.04, 0.018, 0.092);
      this.headGroup.add(catchlight);

      // Soft blush cheeks
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), this.cheekMat);
      cheek.scale.set(1.2, 0.7, 0.4);
      cheek.position.set(side * 0.054, -0.016, 0.068);
      this.headGroup.add(cheek);

      // Articulated Fluffy Poodle Ears
      const earPivot = side === -1 ? this.leftEar : this.rightEar;
      earPivot.position.set(side * 0.088, 0.032, -0.005);
      const earUpper = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), this.furMat);
      earUpper.scale.set(0.75, 1.25, 0.88);
      earUpper.position.set(side * 0.012, -0.038, 0);
      earPivot.add(earUpper);

      const earCurl = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), this.furMat);
      earCurl.scale.set(0.86, 1.0, 0.92);
      earCurl.position.set(side * 0.018, -0.088, 0.004);
      earPivot.add(earCurl);
      this.headGroup.add(earPivot);
    }

    // Twin-loop Satin Ribbon Bow + Diamond Knot on Head
    const bowGroup = new THREE.Group();
    bowGroup.position.set(0.022, 0.112, 0.024);
    bowGroup.rotation.z = -0.22;
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.044, 10), this.bowMat);
      loop.rotation.z = side * (Math.PI / 2);
      loop.position.set(side * 0.024, 0, 0);
      bowGroup.add(loop);
    }
    const bowGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.012, 0), this.jewelMat);
    bowGem.position.set(0, 0, 0.008);
    bowGroup.add(bowGem);
    this.headGroup.add(bowGroup);

    this.dogPivot.add(this.headGroup);
  }

  public applyStyle(style: DogStyleState) {
    this.furMat.color.set(style.coatHex);
    this.vestMat.color.set(style.outfitHex);
    this.bowMat.color.set(style.bowHex);

    while (this.collarGroup.children.length > 0) {
      const child = this.collarGroup.children[0];
      this.collarGroup.remove(child);
      if (child instanceof THREE.Mesh) child.geometry.dispose();
    }

    if (style.collarStyle === 'pearl') {
      const count = 12;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), this.jewelMat);
        bead.position.set(Math.cos(a) * 0.068, 0, Math.sin(a) * 0.068);
        this.collarGroup.add(bead);
      }
      const charm = new THREE.Mesh(new THREE.OctahedronGeometry(0.017, 0), this.collarMat);
      charm.position.set(0, -0.018, 0.072);
      this.collarGroup.add(charm);
    } else if (style.collarStyle === 'diamond') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.008, 8, 22), this.jewelMat);
      band.rotation.x = Math.PI / 2;
      this.collarGroup.add(band);
      for (let i = -1; i <= 1; i++) {
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.014, 0), this.jewelMat);
        gem.position.set(i * 0.022, -0.012, 0.072);
        this.collarGroup.add(gem);
      }
    } else {
      const goldBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.01, 8, 24),
        this.collarMat
      );
      goldBand.rotation.x = Math.PI / 2;
      this.collarGroup.add(goldBand);
      const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 0), this.bowMat);
      heart.position.set(0, -0.018, 0.074);
      this.collarGroup.add(heart);
    }

    this.group.traverse((obj) => {
      obj.userData.objectId = 'glam-dog';
    });
  }

  public triggerTrick(trick: 'spin' | 'jump') {
    this.trickKind = trick;
    this.trickTime = 0;
  }

  public animate(time: number, dt: number, energyBass = 0, isRunwayActive = false) {
    const wagSpeed = isRunwayActive || energyBass > 0.25 ? 11.5 : 5.5;
    this.tailGroup.rotation.z = Math.sin(time * wagSpeed) * 0.42;

    if (this.trickKind !== 'none') {
      this.trickTime += dt;
      if (this.trickKind === 'jump') {
        const dur = 0.72;
        if (this.trickTime >= dur) {
          this.trickKind = 'none';
          this.dogPivot.position.y = 0.09;
          this.dogPivot.rotation.y = 0;
        } else {
          const p = this.trickTime / dur;
          this.dogPivot.position.y = 0.09 + Math.sin(p * Math.PI) * 0.28;
          this.dogPivot.rotation.y = Math.sin(p * Math.PI * 2) * 0.18;
          this.leftEar.rotation.z = -0.25 * Math.sin(p * Math.PI);
          this.rightEar.rotation.z = 0.25 * Math.sin(p * Math.PI);
        }
      } else {
        const dur = 0.85;
        if (this.trickTime >= dur) {
          this.trickKind = 'none';
          this.dogPivot.position.y = 0.09;
          this.dogPivot.rotation.y = 0;
        } else {
          const p = this.trickTime / dur;
          this.dogPivot.rotation.y = p * Math.PI * 2;
          this.dogPivot.position.y = 0.09 + Math.sin(p * Math.PI) * 0.12;
        }
      }
      return;
    }

    // Subtle music bounce + happy head tilt
    this.dogPivot.position.y = 0.09 + energyBass * 0.025 + Math.sin(time * 2.8) * 0.006;
    this.headGroup.rotation.z = Math.sin(time * 1.4) * 0.08;
    this.headGroup.rotation.y = Math.sin(time * 0.85) * 0.12;
    this.leftEar.rotation.z = -0.05 - Math.abs(Math.sin(time * 2.2)) * 0.05;
    this.rightEar.rotation.z = 0.05 + Math.abs(Math.sin(time * 2.2)) * 0.05;
  }

  public dispose() {
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  }
}
