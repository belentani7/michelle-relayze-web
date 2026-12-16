import * as THREE from 'three';
import { findWardrobeItem, resolvePbrMaterialSpec } from '../game/rules';
import type { AvatarPoseId, MichelleLookState, WardrobeItem } from '../types/queenhouse';
import { applyPinkGlitterShader, type GlitterUniformHandle } from './shaders';

export type AvatarAnimationMode = 'idle' | 'mirror-spin' | 'runway' | 'coronation';

export class MichelleDollAvatar {
  public readonly group = new THREE.Group();
  private bodyPivot = new THREE.Group();
  private headGroup = new THREE.Group();
  private leftArm = new THREE.Group();
  private rightArm = new THREE.Group();
  private leftLeg = new THREE.Group();
  private rightLeg = new THREE.Group();

  private dressGroup = new THREE.Group();
  private hairGroup = new THREE.Group();
  private crownGroup = new THREE.Group();
  private jewelryGroup = new THREE.Group();
  private heelsLeftGroup = new THREE.Group();
  private heelsRightGroup = new THREE.Group();

  private skinMat: THREE.MeshPhysicalMaterial;
  private cheekMat: THREE.MeshStandardMaterial;
  private lipMat: THREE.MeshPhysicalMaterial;
  private eyeshadowMat: THREE.MeshStandardMaterial;
  private browMat: THREE.MeshStandardMaterial;
  private dressPrimaryMat: THREE.MeshPhysicalMaterial;
  private dressSecondaryMat: THREE.MeshPhysicalMaterial;
  private tulleMat: THREE.MeshPhysicalMaterial;
  private hairMat: THREE.MeshPhysicalMaterial;
  private hairHighlightMat: THREE.MeshPhysicalMaterial;
  private heelMat: THREE.MeshPhysicalMaterial;
  private soleMat: THREE.MeshStandardMaterial;
  private crownMetalMat: THREE.MeshStandardMaterial;
  private gemMat: THREE.MeshPhysicalMaterial;
  private sashMat: THREE.MeshPhysicalMaterial;
  private shadowPlane: THREE.Mesh;
  private eyelids: THREE.Mesh[] = [];

  private runwayPhase = 0;
  private activePose: AvatarPoseId = 'classic';
  private posePulse = 0;

  constructor(
    shadowTexture: THREE.Texture,
    satinWeaveTex?: THREE.Texture,
    hairStrandTex?: THREE.Texture,
    softBlushTex?: THREE.Texture
  ) {
    this.group.name = 'michelle-avatar';
    this.group.add(this.bodyPivot);

    // Contact shadow grounded at y = 0.016
    this.shadowPlane = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 28),
      new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      })
    );
    this.shadowPlane.rotation.x = -Math.PI / 2;
    this.shadowPlane.position.y = 0.016;
    this.group.add(this.shadowPlane);

    // Sculpted PBR Humanoid & Haute Couture Materials
    this.skinMat = new THREE.MeshPhysicalMaterial({
      color: 0xebb99b,
      roughness: 0.42,
      metalness: 0.02,
      clearcoat: 0.18,
      clearcoatRoughness: 0.52,
      sheen: 0.25,
      sheenColor: new THREE.Color(0xffe1cf),
      envMapIntensity: 0.4,
    });
    this.cheekMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      map: softBlushTex ?? null,
      roughness: 0.78,
      transparent: true,
      depthWrite: false,
      opacity: 0.75,
    });
    this.lipMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0218a,
      roughness: 0.14,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    this.eyeshadowMat = new THREE.MeshStandardMaterial({
      color: 0xe7a8c4,
      roughness: 0.5,
      metalness: 0.08,
      transparent: true,
      opacity: 0.55,
    });
    this.browMat = new THREE.MeshStandardMaterial({
      color: 0xb68b4c,
      roughness: 0.55,
      metalness: 0.05,
    });

    this.dressPrimaryMat = applyPinkGlitterShader(
      new THREE.MeshPhysicalMaterial({
        color: 0xd85a9f,
        roughness: 0.25,
        metalness: 0,
        sheen: 0.95,
        sheenRoughness: 0.24,
        sheenColor: new THREE.Color(0xffcbe6),
        anisotropy: 0.45,
        clearcoat: 0.18,
        bumpMap: satinWeaveTex ?? null,
        bumpScale: 0.009,
        envMapIntensity: 0.9,
      }),
      { density: 60.0, intensity: 0.1, glitterColor: 0xffc6e4 }
    );

    this.dressSecondaryMat = applyPinkGlitterShader(
      new THREE.MeshPhysicalMaterial({
        color: 0xf6c3db,
        roughness: 0.25,
        metalness: 0,
        clearcoat: 0.22,
        sheen: 0.85,
        anisotropy: 0.35,
        bumpMap: satinWeaveTex ?? null,
        bumpScale: 0.007,
        envMapIntensity: 0.8,
      }),
      { density: 62.0, intensity: 0.12, glitterColor: 0xf2e2c4 }
    );

    // Sobre-falda de tul translúcida (material propio para no alterar el satén base).
    this.tulleMat = new THREE.MeshPhysicalMaterial({
      color: 0xf6c3db,
      roughness: 0.42,
      metalness: 0,
      sheen: 0.6,
      sheenColor: new THREE.Color(0xffe4f0),
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.hairMat = new THREE.MeshPhysicalMaterial({
      color: 0xdfb04c,
      roughness: 0.34,
      metalness: 0.06,
      sheen: 0.55,
      sheenRoughness: 0.36,
      sheenColor: new THREE.Color(0xfff0b5),
      anisotropy: 0.55,
      bumpMap: hairStrandTex ?? null,
      bumpScale: 0.005,
      clearcoat: 0.16,
      clearcoatRoughness: 0.4,
      envMapIntensity: 0.85,
    });
    this.hairHighlightMat = new THREE.MeshPhysicalMaterial({
      color: 0xf6dc8c,
      roughness: 0.3,
      metalness: 0.08,
      sheen: 0.6,
      anisotropy: 0.55,
      bumpMap: hairStrandTex ?? null,
      bumpScale: 0.004,
      sheenColor: new THREE.Color(0xfff8de),
      envMapIntensity: 0.85,
    });

    this.heelMat = applyPinkGlitterShader(
      new THREE.MeshPhysicalMaterial({
        color: 0xe0218a,
        roughness: 0.15,
        metalness: 0.62,
        clearcoat: 1.0,
      }),
      { density: 75.0, intensity: 0.4, glitterColor: 0xffc6e4 }
    );

    this.soleMat = new THREE.MeshStandardMaterial({
      color: 0xf6c3db,
      roughness: 0.35,
      metalness: 0.12,
    });
    this.crownMetalMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.16,
      metalness: 0.95,
    });
    this.gemMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.05,
      metalness: 0.15,
      clearcoat: 1.0,
      iridescence: 1.0,
    });
    this.sashMat = applyPinkGlitterShader(
      new THREE.MeshPhysicalMaterial({
        color: 0xf7e7ce,
        roughness: 0.3,
        metalness: 0.24,
        sheen: 0.85,
        sheenColor: new THREE.Color(0xd4af37),
      }),
      { density: 60.0, intensity: 0.3, glitterColor: 0xe8cf9a }
    );

    this.buildBaseDoll();
  }

  private buildBaseDoll() {
    // 1. Sculpted Lathe Legs + Crystal Stiletto Heels
    const thighPoints = [
      new THREE.Vector2(0.044, -0.4),
      new THREE.Vector2(0.048, -0.28),
      new THREE.Vector2(0.06, -0.14),
      new THREE.Vector2(0.064, -0.02),
      new THREE.Vector2(0.048, 0.02),
    ];
    const thighGeo = new THREE.LatheGeometry(thighPoints, 16);

    const calfPoints = [
      new THREE.Vector2(0.026, -0.42),
      new THREE.Vector2(0.032, -0.32),
      new THREE.Vector2(0.045, -0.15),
      new THREE.Vector2(0.042, -0.03),
      new THREE.Vector2(0.038, 0.02),
    ];
    const calfGeo = new THREE.LatheGeometry(calfPoints, 16);

    const buildLeg = (legGroup: THREE.Group, heelGroup: THREE.Group, xOffset: number) => {
      legGroup.position.set(xOffset, 0.88, 0);
      const thigh = new THREE.Mesh(thighGeo, this.skinMat);
      thigh.scale.set(0.95, 1, 1.04);
      thigh.castShadow = true;
      legGroup.add(thigh);

      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.041, 12, 10), this.skinMat);
      knee.position.set(0, -0.41, 0.008);
      legGroup.add(knee);

      const calf = new THREE.Mesh(calfGeo, this.skinMat);
      calf.position.set(0, -0.41, 0);
      calf.castShadow = true;
      legGroup.add(calf);

      // High-fashion arch foot + manicured toe tips
      heelGroup.position.set(0, -0.84, 0.03);
      const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.09, 5, 10), this.skinMat);
      foot.rotation.x = Math.PI / 2.6;
      foot.position.set(0, 0.035, 0.035);
      heelGroup.add(foot);

      const vamp = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.032, 0.12), this.heelMat);
      vamp.position.set(0, 0.028, 0.04);
      vamp.rotation.x = 0.28;
      heelGroup.add(vamp);

      const platform = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.018, 0.14), this.soleMat);
      platform.position.set(0, 0.004, 0.035);
      heelGroup.add(platform);

      const spike = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.005, 0.095, 8), this.heelMat);
      spike.position.set(0, 0.022, -0.044);
      heelGroup.add(spike);

      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.006, 6, 14), this.heelMat);
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, 0.075, -0.01);
      heelGroup.add(strap);

      const buckleGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.011, 0), this.gemMat);
      buckleGem.position.set(0, 0.048, 0.072);
      heelGroup.add(buckleGem);

      legGroup.add(heelGroup);
      this.bodyPivot.add(legGroup);
    };

    buildLeg(this.leftLeg, this.heelsLeftGroup, -0.088);
    buildLeg(this.rightLeg, this.heelsRightGroup, 0.088);

    // 2. Sculpted Hourglass Female Torso via LatheGeometry
    const torsoProfile = [
      new THREE.Vector2(0.01, 0.84),
      new THREE.Vector2(0.132, 0.88),
      new THREE.Vector2(0.136, 0.94), // Hips
      new THREE.Vector2(0.098, 1.03), // Cinched waist
      new THREE.Vector2(0.106, 1.11), // Ribs
      new THREE.Vector2(0.136, 1.22), // Bust
      new THREE.Vector2(0.125, 1.3),  // Upper chest
      new THREE.Vector2(0.068, 1.345),// Clavicle base
      new THREE.Vector2(0.041, 1.38), // Neck base
      new THREE.Vector2(0.038, 1.45), // Neck top
    ];
    const torsoGeo = new THREE.LatheGeometry(torsoProfile, 24);
    const torso = new THREE.Mesh(torsoGeo, this.skinMat);
    torso.scale.set(1.06, 1.0, 0.82);
    torso.castShadow = true;
    this.bodyPivot.add(torso);

    // Subtle bust contour & collarbones
    for (const side of [-1, 1]) {
      const bustContour = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), this.skinMat);
      bustContour.scale.set(0.95, 0.86, 0.85);
      bustContour.position.set(side * 0.058, 1.22, 0.056);
      this.bodyPivot.add(bustContour);

      const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), this.skinMat);
      shoulderCap.position.set(side * 0.142, 1.3, 0);
      this.bodyPivot.add(shoulderCap);
    }

    // 3. Slender Sculpted Arms + Manicured Pink Nails
    const buildArm = (armGroup: THREE.Group, side: number) => {
      armGroup.position.set(side * 0.162, 1.3, 0);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.215, 6, 12), this.skinMat);
      upper.position.set(side * 0.036, -0.115, 0);
      upper.rotation.z = side * 0.24;
      upper.castShadow = true;
      armGroup.add(upper);

      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), this.skinMat);
      elbow.position.set(side * 0.065, -0.22, 0.01);
      armGroup.add(elbow);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.021, 0.205, 6, 12), this.skinMat);
      forearm.position.set(side * 0.05, -0.32, 0.055);
      forearm.rotation.z = -side * 0.2;
      forearm.rotation.x = -0.32;
      forearm.castShadow = true;
      armGroup.add(forearm);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), this.skinMat);
      hand.scale.set(0.68, 1.32, 0.45);
      hand.position.set(side * 0.028, -0.445, 0.098);
      armGroup.add(hand);

      const manicure = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), this.lipMat);
      manicure.scale.set(0.9, 0.45, 0.35);
      manicure.position.set(side * 0.028, -0.474, 0.102);
      armGroup.add(manicure);

      this.bodyPivot.add(armGroup);
    };
    buildArm(this.leftArm, -1);
    buildArm(this.rightArm, 1);

    // 4. Refined Editorial Face & Luminous Blonde-Glam Features
    this.headGroup.position.set(0, 1.52, 0.012);
    // Cabeza 10% menor: proporción más adulta (~7,3 cabezas) sin cambiar la identidad.
    this.headGroup.scale.setScalar(0.9);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.114, 24, 20), this.skinMat);
    skull.scale.set(0.9, 1.12, 0.95);
    skull.castShadow = true;
    this.headGroup.add(skull);

    // Rostro de un solo volumen (óvalo suave): se eliminó la esfera de mentón
    // superpuesta porque dejaba una costura visible en los primeros planos.

    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08 });
    const irisMat = new THREE.MeshPhysicalMaterial({
      color: 0x6b4b28,
      roughness: 0.08,
      clearcoat: 1.0,
    });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0b0509 });
    const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const lashMat = new THREE.MeshStandardMaterial({ color: 0x160a10, roughness: 0.45 });

    for (const side of [-1, 1]) {
      // Seamless airbrushed cheekbone blush gradient
      const cheek = new THREE.Mesh(
        new THREE.PlaneGeometry(0.052, 0.036),
        this.cheekMat
      );
      cheek.position.set(side * 0.056, -0.015, 0.092);
      cheek.rotation.y = side * 0.52;
      cheek.rotation.x = 0.08;
      this.headGroup.add(cheek);

      // Pearl Drop Signature Earrings (visible in Beauty Lab closeups)
      const pearlMat = new THREE.MeshPhysicalMaterial({
        color: 0xfff8f5,
        roughness: 0.14,
        clearcoat: 1.0,
        iridescence: 0.45,
      });
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), this.crownMetalMat);
      stud.position.set(side * 0.102, -0.018, 0.005);
      this.headGroup.add(stud);
      const pearlDrop = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), pearlMat);
      pearlDrop.scale.set(0.85, 1.35, 0.85);
      pearlDrop.position.set(side * 0.104, -0.04, 0.005);
      this.headGroup.add(pearlDrop);

      // Arched golden-blonde eyebrow
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0038, 0.03, 4, 8), this.browMat);
      brow.rotation.z = Math.PI / 2 - side * 0.16;
      brow.position.set(side * 0.04, 0.042, 0.104);
      this.headGroup.add(brow);

      // Eyeshadow & Blinking Eyelid
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), this.eyeshadowMat);
      lid.scale.set(1.1, 0.3, 0.42);
      lid.position.set(side * 0.04, 0.027, 0.097);
      this.headGroup.add(lid);
      this.eyelids.push(lid);

      // Sclera, Hazel-Amber Iris, Pupil & Catchlight Spark
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), eyeWhiteMat);
      eye.scale.set(1.2, 0.72, 0.52);
      eye.position.set(side * 0.04, 0.014, 0.102);
      this.headGroup.add(eye);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0089, 10, 10), irisMat);
      iris.position.set(side * 0.04, 0.014, 0.109);
      this.headGroup.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0038, 8, 8), pupilMat);
      pupil.position.set(side * 0.04, 0.014, 0.114);
      this.headGroup.add(pupil);

      const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.0023, 6, 6), catchlightMat);
      catchlight.position.set(side * 0.043, 0.018, 0.116);
      this.headGroup.add(catchlight);

      // Winged eyeliner + dramatic curl lashes
      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.0042, 0.011), lashMat);
      lash.position.set(side * 0.043, 0.022, 0.109);
      lash.rotation.z = side * 0.16;
      this.headGroup.add(lash);
    }

    // Delicate Sculpted Nose Bridge & Tip
    const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.0062, 0.024, 4, 8), this.skinMat);
    noseBridge.rotation.x = -0.2;
    noseBridge.position.set(0, -0.001, 0.111);
    this.headGroup.add(noseBridge);

    const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.0086, 10, 8), this.skinMat);
    noseTip.position.set(0, -0.013, 0.116);
    this.headGroup.add(noseTip);

    // Refined Glossy Cupid's-Bow Lips (delicate twin lobes + balanced lower lip)
    for (const lSide of [-1, 1]) {
      const bowLobe = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), this.lipMat);
      bowLobe.scale.set(1.32, 0.5, 0.42);
      bowLobe.position.set(lSide * 0.0068, -0.0395, 0.1025);
      this.headGroup.add(bowLobe);
    }

    const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 10), this.lipMat);
    lowerLip.scale.set(1.36, 0.5, 0.44);
    lowerLip.position.set(0, -0.05, 0.0995);
    this.headGroup.add(lowerLip);

    this.headGroup.add(this.hairGroup);
    this.headGroup.add(this.crownGroup);
    this.bodyPivot.add(this.headGroup);
    this.bodyPivot.add(this.dressGroup);
    this.bodyPivot.add(this.jewelryGroup);
  }

  public applyLook(look: MichelleLookState) {
    const dress = findWardrobeItem(look.dressId);
    const hair = findWardrobeItem(look.hairId);
    const makeup = findWardrobeItem(look.makeupId);
    const heels = findWardrobeItem(look.heelsId);
    const crown = findWardrobeItem(look.crownId);
    const jewelry = findWardrobeItem(look.jewelryId);

    this.activePose = look.pose ?? 'classic';
    this.updateMakeup(makeup, look);
    this.updateHeels(heels, look);
    this.rebuildDress(dress, look);
    this.rebuildHair(hair, look);
    this.rebuildCrown(crown);
    this.rebuildJewelry(jewelry);
  }

  public triggerPosePulse() {
    this.posePulse = 1.0;
  }

  public getWorldHipCenter(out: THREE.Vector3): THREE.Vector3 {
    this.group.updateWorldMatrix(true, false);
    this.bodyPivot.updateWorldMatrix(true, false);
    out.set(0, 1.08, 0);
    return this.bodyPivot.localToWorld(out);
  }

  private updateMakeup(makeup: WardrobeItem, look: MichelleLookState) {
    this.lipMat.color.set(look.lipColorOverride ?? makeup.primaryHex);
    this.eyeshadowMat.color.set(makeup.secondaryHex);

    const gloss = look.lipGlossIntensity ?? (makeup.finish === 'gloss' ? 0.95 : 0.45);
    this.lipMat.clearcoat = gloss;
    this.lipMat.roughness = THREE.MathUtils.lerp(0.55, 0.09, gloss);
    this.cheekMat.opacity = look.blushIntensity ?? 0.42;
  }

  private updateHeels(heels: WardrobeItem, look: MichelleLookState) {
    this.heelMat.color.set(look.heelColorOverride ?? heels.primaryHex);
    this.soleMat.color.set(heels.secondaryHex);
    this.heelMat.metalness = heels.finish === 'metallic' ? 0.88 : 0.42;
  }

  private clearGroup(group: THREE.Group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
      }
    }
  }

  private rebuildDress(dress: WardrobeItem, look: MichelleLookState) {
    this.clearGroup(this.dressGroup);
    const primaryHex = look.dressPrimaryOverride ?? dress.primaryHex;
    const secondaryHex = look.dressSecondaryOverride ?? dress.secondaryHex;

    this.dressPrimaryMat.color.set(primaryHex);
    this.dressSecondaryMat.color.set(secondaryHex);
    this.tulleMat.color.set(secondaryHex);
    this.dressPrimaryMat.sheenColor.set(secondaryHex);

    const gU = this.dressPrimaryMat.userData.glitterUniforms as GlitterUniformHandle | undefined;
    const finishMode = look.fabricFinish ?? (dress.finish === 'velvet' ? 'velvet' : dress.finish === 'sequin' ? 'glitter' : 'satin');
    const spec = resolvePbrMaterialSpec(finishMode);

    this.dressPrimaryMat.roughness = spec.roughness;
    this.dressPrimaryMat.metalness = spec.metalness;
    this.dressPrimaryMat.sheen = spec.sheen;
    this.dressPrimaryMat.anisotropy = spec.anisotropy;
    this.dressPrimaryMat.clearcoat = spec.clearcoat;
    this.dressPrimaryMat.iridescence = finishMode === 'glitter' ? 0.65 : finishMode === 'satin' ? 0.14 : 0.0;
    if (gU) {
      gU.uGlitterIntensity.value = spec.glitterIntensity;
    }

    // Sweetheart sculpted couture bodice
    const bodice = new THREE.Mesh(
      new THREE.CylinderGeometry(0.136, 0.106, 0.31, 22),
      this.dressPrimaryMat
    );
    bodice.scale.set(1.06, 1, 0.84);
    bodice.position.set(0, 1.12, 0.008);
    bodice.castShadow = true;
    this.dressGroup.add(bodice);

    // Crystal sweetheart bust cups
    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), this.dressPrimaryMat);
      cup.scale.set(0.95, 0.85, 0.85);
      cup.position.set(side * 0.056, 1.22, 0.054);
      this.dressGroup.add(cup);
    }

    // Jeweled Waistband Belt
    const belt = new THREE.Mesh(
      new THREE.TorusGeometry(0.114, 0.015, 8, 26),
      this.dressSecondaryMat
    );
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.02, 0.85, 1);
    belt.position.set(0, 0.97, 0.005);
    this.dressGroup.add(belt);

    // Detalles de alta costura comunes: broche joya en la cintura y bandas
    // drapeadas off-shoulder sobre los hombros.
    const broochRing = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 8, 18), this.crownMetalMat);
    broochRing.position.set(0, 0.972, 0.124);
    this.dressGroup.add(broochRing);
    const broochGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), this.gemMat);
    broochGem.scale.set(0.85, 1.15, 0.5);
    broochGem.position.set(0, 0.972, 0.13);
    this.dressGroup.add(broochGem);

    for (const side of [-1, 1]) {
      const swagCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.07, 1.305, 0.05),
        new THREE.Vector3(side * 0.135, 1.295, 0.03),
        new THREE.Vector3(side * 0.178, 1.235, -0.005),
        new THREE.Vector3(side * 0.17, 1.17, -0.035),
      ]);
      const swag = new THREE.Mesh(
        new THREE.TubeGeometry(swagCurve, 18, 0.024, 8, false),
        this.dressPrimaryMat
      );
      swag.castShadow = true;
      this.dressGroup.add(swag);
    }

    if (dress.silhouette === 'ballgown') {
      // Falda campana de curva continua (perfil torneado) en vez de dos conos apilados.
      // Perfil de abajo hacia arriba: LatheGeometry necesita este orden para que
      // las normales miren hacia fuera (si no, la falda se ve desde dentro).
      const skirtProfile = [
        new THREE.Vector2(0.505, 0.05),
        new THREE.Vector2(0.52, 0.08),
        new THREE.Vector2(0.49, 0.22),
        new THREE.Vector2(0.43, 0.4),
        new THREE.Vector2(0.34, 0.58),
        new THREE.Vector2(0.23, 0.76),
        new THREE.Vector2(0.15, 0.9),
        new THREE.Vector2(0.118, 0.98),
      ];
      const skirt = new THREE.Mesh(
        new THREE.LatheGeometry(skirtProfile, 48),
        this.dressPrimaryMat
      );
      skirt.castShadow = true;
      this.dressGroup.add(skirt);

      // Sobre-falda de tul con vuelo extra y borde translúcido.
      const tulleProfile = [
        new THREE.Vector2(0.57, 0.06),
        new THREE.Vector2(0.52, 0.18),
        new THREE.Vector2(0.43, 0.4),
        new THREE.Vector2(0.3, 0.62),
        new THREE.Vector2(0.16, 0.84),
      ];
      const tulle = new THREE.Mesh(
        new THREE.LatheGeometry(tulleProfile, 48),
        this.tulleMat
      );
      this.dressGroup.add(tulle);

      // Lazo trasero con colas de cinta que caen sobre la falda (se ve en pasarela).
      for (const side of [-1, 1]) {
        const tailCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.035, 0.965, -0.14),
          new THREE.Vector3(side * 0.07, 0.82, -0.225),
          new THREE.Vector3(side * 0.1, 0.62, -0.335),
          new THREE.Vector3(side * 0.13, 0.44, -0.45),
          new THREE.Vector3(side * 0.155, 0.27, -0.5),
        ]);
        const tail = new THREE.Mesh(
          new THREE.TubeGeometry(tailCurve, 22, 0.03, 8, false),
          this.dressSecondaryMat
        );
        tail.castShadow = true;
        this.dressGroup.add(tail);

        const loop = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), this.dressSecondaryMat);
        loop.scale.set(1.3, 0.7, 0.42);
        loop.position.set(side * 0.075, 0.985, -0.125);
        loop.rotation.z = side * 0.35;
        this.dressGroup.add(loop);
      }
      const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), this.dressSecondaryMat);
      bowKnot.position.set(0, 0.98, -0.14);
      this.dressGroup.add(bowKnot);

      const peplum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.23, 0.15, 26),
        this.dressSecondaryMat
      );
      peplum.position.set(0, 0.91, 0);
      this.dressGroup.add(peplum);

      const hemTrim = new THREE.Mesh(
        new THREE.TorusGeometry(0.515, 0.018, 8, 36),
        this.dressSecondaryMat
      );
      hemTrim.rotation.x = Math.PI / 2;
      hemTrim.position.set(0, 0.075, 0);
      this.dressGroup.add(hemTrim);
    } else if (dress.silhouette === 'mermaid') {
      const sheath = new THREE.Mesh(
        new THREE.CylinderGeometry(0.132, 0.158, 0.56, 22),
        this.dressPrimaryMat
      );
      sheath.scale.set(1.04, 1, 0.86);
      sheath.position.set(0, 0.68, 0);
      sheath.castShadow = true;
      this.dressGroup.add(sheath);

      const flare = new THREE.Mesh(
        new THREE.CylinderGeometry(0.156, 0.37, 0.38, 28),
        this.dressPrimaryMat
      );
      flare.position.set(0, 0.24, -0.02);
      flare.castShadow = true;
      this.dressGroup.add(flare);

      const train = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 0.5, 18),
        this.dressSecondaryMat
      );
      train.rotation.x = 0.58;
      train.position.set(0, 0.16, -0.23);
      this.dressGroup.add(train);
    } else if (dress.silhouette === 'cabaret') {
      const corsetPeplum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.122, 0.22, 0.23, 22),
        this.dressPrimaryMat
      );
      corsetPeplum.position.set(0, 0.85, 0);
      this.dressGroup.add(corsetPeplum);

      const featherBustle = new THREE.Mesh(
        new THREE.TorusGeometry(0.175, 0.058, 10, 22, Math.PI * 1.18),
        this.dressSecondaryMat
      );
      featherBustle.rotation.x = Math.PI / 2;
      featherBustle.rotation.z = Math.PI * 0.92;
      featherBustle.position.set(0, 0.88, -0.055);
      this.dressGroup.add(featherBustle);
    } else {
      const miniSkirt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.122, 0.24, 0.28, 22),
        this.dressPrimaryMat
      );
      miniSkirt.position.set(0, 0.82, 0);
      miniSkirt.castShadow = true;
      this.dressGroup.add(miniSkirt);

      const hem = new THREE.Mesh(
        new THREE.TorusGeometry(0.235, 0.018, 8, 28),
        this.dressSecondaryMat
      );
      hem.rotation.x = Math.PI / 2;
      hem.position.set(0, 0.68, 0);
      this.dressGroup.add(hem);
    }
  }

  private rebuildHair(hair: WardrobeItem, look: MichelleLookState) {
    this.clearGroup(this.hairGroup);
    const primaryHex = look.hairPrimaryOverride ?? hair.primaryHex;
    const highlightHex = look.hairHighlightOverride ?? hair.secondaryHex;

    this.hairMat.color.set(primaryHex);
    this.hairMat.sheenColor.set(highlightHex);
    this.hairHighlightMat.color.set(highlightHex);

    // Sculpted high-volume crown cap (never clipping forehead/eyes)
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.122, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.6),
      this.hairMat
    );
    cap.position.set(0, 0.025, -0.015);
    cap.rotation.x = -0.24;
    cap.castShadow = true;
    this.hairGroup.add(cap);

    // Glossy crown volume bouffant + curtain waves framing temples
    const crownLift = new THREE.Mesh(
      new THREE.SphereGeometry(0.098, 16, 12),
      this.hairHighlightMat
    );
    crownLift.scale.set(1.06, 0.72, 1.0);
    crownLift.position.set(0, 0.095, -0.018);
    this.hairGroup.add(crownLift);

    for (const side of [-1, 1]) {
      const curtainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.058, 0.102, 0.052),
        new THREE.Vector3(side * 0.102, 0.06, 0.07),
        new THREE.Vector3(side * 0.114, -0.02, 0.048),
        new THREE.Vector3(side * 0.118, -0.11, 0.018),
      ]);
      const curtainStrand = new THREE.Mesh(
        new THREE.TubeGeometry(curtainCurve, 14, 0.019, 8, false),
        side === 1 ? this.hairHighlightMat : this.hairMat
      );
      curtainStrand.castShadow = true;
      this.hairGroup.add(curtainStrand);
    }

    if (hair.silhouette === 'waves') {
      // Sculpted Hollywood cascading S-wave curls over shoulders & back
      const waveOffsets = [
        { x: -0.108, z: 0.012, len: -0.3, rad: 0.021, mat: this.hairMat },
        { x: 0.108, z: 0.012, len: -0.3, rad: 0.021, mat: this.hairMat },
        { x: -0.102, z: -0.035, len: -0.38, rad: 0.023, mat: this.hairHighlightMat },
        { x: 0.102, z: -0.035, len: -0.38, rad: 0.023, mat: this.hairHighlightMat },
        { x: -0.075, z: -0.075, len: -0.44, rad: 0.025, mat: this.hairMat },
        { x: 0.075, z: -0.075, len: -0.44, rad: 0.025, mat: this.hairMat },
        { x: -0.036, z: -0.1, len: -0.48, rad: 0.026, mat: this.hairHighlightMat },
        { x: 0.036, z: -0.1, len: -0.48, rad: 0.026, mat: this.hairMat },
        { x: 0.0, z: -0.108, len: -0.5, rad: 0.027, mat: this.hairHighlightMat },
      ];
      waveOffsets.forEach((w, idx) => {
        const sDir = idx % 2 === 0 ? 1 : -1;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(w.x * 0.82, 0.06, w.z),
          new THREE.Vector3(w.x * 1.1, -0.08, w.z - 0.02),
          new THREE.Vector3(w.x + sDir * 0.02, w.len * 0.58, w.z - 0.035),
          new THREE.Vector3(w.x - sDir * 0.015, w.len, w.z - 0.01),
        ]);
        const lockMesh = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 16, w.rad, 8, false),
          w.mat
        );
        lockMesh.castShadow = true;
        this.hairGroup.add(lockMesh);
      });
    } else if (hair.silhouette === 'ponytail') {
      const tie = new THREE.Mesh(
        new THREE.TorusGeometry(0.038, 0.01, 6, 14),
        this.dressSecondaryMat
      );
      tie.position.set(0, 0.115, -0.1);
      tie.rotation.x = -0.5;
      this.hairGroup.add(tie);

      for (const offset of [-0.028, 0, 0.028]) {
        const tailCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(offset * 0.4, 0.11, -0.105),
          new THREE.Vector3(offset * 1.1, 0.04, -0.18),
          new THREE.Vector3(offset * 1.4, -0.16, -0.21),
          new THREE.Vector3(offset * 0.8, -0.34, -0.16),
        ]);
        const strand = new THREE.Mesh(
          new THREE.TubeGeometry(tailCurve, 16, 0.032, 8, false),
          offset === 0 ? this.hairHighlightMat : this.hairMat
        );
        strand.castShadow = true;
        this.hairGroup.add(strand);
      }
    } else if (hair.silhouette === 'updo') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 14), this.hairMat);
      bun.position.set(0, 0.165, -0.045);
      this.hairGroup.add(bun);

      const braidRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.018, 8, 20),
        this.hairHighlightMat
      );
      braidRing.rotation.x = Math.PI / 2.2;
      braidRing.position.set(0, 0.145, -0.045);
      this.hairGroup.add(braidRing);
    } else {
      // Sleek asymmetrical editorial bob
      for (const side of [-1, 1]) {
        const bobCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.08, 0.07, -0.02),
          new THREE.Vector3(side * 0.125, -0.02, 0.01),
          new THREE.Vector3(side * 0.095, side === 1 ? -0.12 : -0.16, 0.035),
        ]);
        const bobLock = new THREE.Mesh(
          new THREE.TubeGeometry(bobCurve, 12, 0.036, 8, false),
          side === 1 ? this.hairHighlightMat : this.hairMat
        );
        this.hairGroup.add(bobLock);
      }
      const backBob = new THREE.Mesh(
        new THREE.CylinderGeometry(0.112, 0.105, 0.22, 14),
        this.hairMat
      );
      backBob.position.set(0, -0.06, -0.055);
      this.hairGroup.add(backBob);
    }
  }

  private rebuildCrown(crown: WardrobeItem) {
    this.clearGroup(this.crownGroup);
    this.crownMetalMat.color.set(crown.primaryHex);
    this.gemMat.color.set(crown.secondaryHex);

    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.012, 8, 24),
      this.crownMetalMat
    );
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.142, 0.01);
    this.crownGroup.add(band);

    const prongs = crown.silhouette === 'imperial' ? 7 : 5;
    for (let i = 0; i < prongs; i++) {
      const angle = (i / prongs) * Math.PI * 2;
      const height = i === 0 || i === prongs - 1 ? 0.075 : 0.052;
      const prong = new THREE.Mesh(
        new THREE.ConeGeometry(0.012, height, 6),
        this.crownMetalMat
      );
      prong.position.set(
        Math.sin(angle) * 0.084,
        0.165 + height * 0.35,
        Math.cos(angle) * 0.084 + 0.01
      );
      this.crownGroup.add(prong);

      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.013, 0), this.gemMat);
      gem.position.set(
        Math.sin(angle) * 0.084,
        0.18 + height * 0.55,
        Math.cos(angle) * 0.084 + 0.01
      );
      this.crownGroup.add(gem);
    }
  }

  private rebuildJewelry(jewelry: WardrobeItem) {
    this.clearGroup(this.jewelryGroup);
    this.gemMat.color.set(jewelry.primaryHex);
    this.sashMat.color.set(jewelry.secondaryHex);

    const choker = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.0075, 8, 20),
      this.gemMat
    );
    choker.rotation.x = Math.PI / 2;
    choker.position.set(0, 1.37, 0.008);
    this.jewelryGroup.add(choker);

    if (jewelry.silhouette === 'choker') {
      const sash = new THREE.Mesh(
        new THREE.TorusGeometry(0.118, 0.013, 6, 26),
        this.sashMat
      );
      sash.position.set(0, 1.11, 0.01);
      sash.rotation.set(0.18, 0.12, 0.68);
      sash.scale.set(0.96, 1.48, 0.78);
      this.jewelryGroup.add(sash);
    } else {
      for (const side of [-1, 1]) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), this.gemMat);
        drop.position.set(side * 0.112, 1.48, 0.02);
        this.jewelryGroup.add(drop);
      }
    }
  }

  public snapPoseForCoronation() {
    this.bodyPivot.position.set(0, 0, 0);
    this.bodyPivot.rotation.set(0, 0.12, 0);
    this.shadowPlane.position.set(0, 0.016, 0);
    this.headGroup.rotation.set(0, 0, 0);
    this.leftLeg.rotation.set(0.03, 0, 0);
    this.rightLeg.rotation.set(-0.03, 0, 0);
    this.leftArm.rotation.set(0, 0, 0);
    this.rightArm.rotation.set(-0.45, 0, 0);
    for (const lid of this.eyelids) {
      lid.scale.y = 0.56;
    }
  }

  public animate(time: number, dt: number, mode: AvatarAnimationMode, energyMid = 0) {
    // Update pink glitter shader uniforms on gown, heels & sash (zero allocations)
    const mats = [this.dressPrimaryMat, this.dressSecondaryMat, this.heelMat, this.sashMat];
    for (let i = 0; i < mats.length; i++) {
      const u = mats[i].userData.glitterUniforms as GlitterUniformHandle | undefined;
      if (u) {
        u.uGlitterTime.value = time;
        u.uGlitterEnergy.value = energyMid;
      }
    }

    // Natural periodic eyelid blink every ~3.8s
    const blinkCycle = time % 3.8;
    const isBlinking = blinkCycle > 3.66;
    const targetLidY = isBlinking ? 1.15 : 0.56;
    for (const lid of this.eyelids) {
      lid.scale.y = targetLidY;
    }

    this.posePulse = Math.max(0, this.posePulse - dt * 2.4);
    const pulseLift = Math.sin(this.posePulse * Math.PI) * 0.045;

    if (mode === 'runway') {
      this.runwayPhase += dt * 0.9;
      const rawWave = (Math.sin(this.runwayPhase - Math.PI / 2) + 1) * 0.5;
      const strideZ = rawWave * 4.8;
      const walkCycle = Math.sin(this.runwayPhase * 5.2);
      const atEndPause = rawWave > 0.92;

      this.bodyPivot.position.z = strideZ;
      this.shadowPlane.position.z = strideZ;
      this.bodyPivot.position.y = (atEndPause ? 0.01 : Math.abs(walkCycle) * 0.03) + pulseLift;
      this.bodyPivot.rotation.y = atEndPause
        ? Math.sin(time * 2.2) * 0.65
        : Math.sin(this.runwayPhase) < 0
          ? Math.PI
          : Math.sin(walkCycle) * 0.08;
      this.bodyPivot.rotation.z = 0;
      this.headGroup.rotation.y = atEndPause ? 0 : Math.sin(time * 1.4) * 0.08;

      const legSwing = atEndPause ? 0.04 : walkCycle * 0.34;
      this.leftLeg.rotation.x = legSwing;
      this.rightLeg.rotation.x = -legSwing;
      this.leftArm.rotation.set(atEndPause ? -0.15 : -walkCycle * 0.22, 0, 0);
      this.rightArm.rotation.set(atEndPause ? -0.38 : walkCycle * 0.22, 0, 0);
    } else if (mode === 'mirror-spin') {
      this.bodyPivot.position.set(0, Math.sin(time * 2.1) * 0.015 + pulseLift, 0);
      this.shadowPlane.position.set(0, 0.016, 0);
      this.bodyPivot.rotation.y += dt * 0.9;
      this.bodyPivot.rotation.z = this.activePose === 'hip-pop' ? -0.045 : 0;
      this.headGroup.rotation.y = 0;
      this.leftLeg.rotation.x = this.activePose === 'hip-pop' ? 0.09 : 0.05;
      this.rightLeg.rotation.x = this.activePose === 'hip-pop' ? -0.09 : -0.05;
      this.applyEditorialPoseArms(time);
    } else if (mode === 'coronation') {
      this.bodyPivot.position.set(0, Math.sin(time * 2.5) * 0.02 + pulseLift, 0);
      this.shadowPlane.position.set(0, 0.016, 0);
      this.bodyPivot.rotation.y = Math.sin(time * 0.8) * 0.22;
      this.bodyPivot.rotation.z = 0;
      this.headGroup.rotation.y = Math.sin(time * 0.9) * 0.08;
      this.rightArm.rotation.set(-0.55 + Math.sin(time * 3.5) * 0.12, 0, 0.22);
      this.leftArm.rotation.set(-0.18, 0, -0.14);
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
    } else {
      this.bodyPivot.position.set(0, Math.sin(time * 1.8) * 0.01 + pulseLift, 0);
      this.shadowPlane.position.set(0, 0.016, 0);
      this.bodyPivot.rotation.y = Math.sin(time * 0.55) * 0.14;
      // Contraposto suave: la cadera acompaña el balanceo, ya no es una pose rígida.
      this.bodyPivot.rotation.z =
        this.activePose === 'hip-pop' ? -0.04 : Math.sin(time * 0.55 + 0.5) * 0.018;
      this.headGroup.rotation.y = Math.sin(time * 0.4) * 0.06;
      this.leftLeg.rotation.x = this.activePose === 'hip-pop' ? 0.08 : 0.05;
      this.rightLeg.rotation.x = this.activePose === 'hip-pop' ? -0.08 : -0.02;
      this.applyEditorialPoseArms(time);
    }
  }

  private applyEditorialPoseArms(time: number) {
    if (this.activePose === 'hip-pop') {
      this.leftArm.rotation.set(0.05, 0, -0.34);
      this.rightArm.rotation.set(-0.22, 0, 0.18);
    } else if (this.activePose === 'diva-wave') {
      this.leftArm.rotation.set(Math.sin(time * 1.6) * 0.05, 0, -0.1);
      this.rightArm.rotation.set(-0.62 + Math.sin(time * 3.0) * 0.1, 0, 0.32);
    } else if (this.activePose === 'crown-salute') {
      this.leftArm.rotation.set(-0.42, 0, -0.22);
      this.rightArm.rotation.set(-0.42, 0, 0.22);
    } else {
      const sway = Math.sin(time * 1.8) * 0.025;
      // Brazos ligeramente separados y asimétricos: postura editorial relajada.
      this.leftArm.rotation.set(sway, 0, -0.14);
      this.rightArm.rotation.set(-0.08 - sway, 0, 0.1);
    }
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
