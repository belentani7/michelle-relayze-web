import * as THREE from 'three';
import type { RoomObjectId } from '../types/queenhouse';
import {
  createLiquidOpticalGlassMaterial,
  createPinkPoolWaterMaterial,
  createVolumetricBeamMaterial,
} from './shaders';
import {
  createCollectorPedimentTexture,
  createMarbleFloorTexture,
  createPhotocallTexture,
  createPoolTileTexture,
  createQueenDollsNeonTexture,
  createRunwayFloorTexture,
  createSkylineTexture,
} from './textures';

export interface BuiltMansionWings {
  wingsGroup: THREE.Group;
  collectorLeftDoor: THREE.Group;
  collectorRightDoor: THREE.Group;
  collectorHeader: THREE.Group;
  elevatorCabin: THREE.Group;
  poolFloat: THREE.Group;
  poolWaterMat: THREE.ShaderMaterial;
  liquidGlassMats: THREE.ShaderMaterial[];
  volumetricBeamMats: THREE.ShaderMaterial[];
  volumetricCones: THREE.Mesh[];
  paparazziFlashMeshes: THREE.Mesh[];
  studioVuBars: THREE.Mesh[];
  dispose: () => void;
}

function tagGroup(group: THREE.Group, id: RoomObjectId, interactables: THREE.Object3D[]) {
  group.userData.objectId = id;
  group.traverse((child) => {
    child.userData.objectId = id;
    if (child instanceof THREE.Mesh) {
      interactables.push(child);
    }
  });
}

export function buildMansionWings(
  anisotropy: number,
  interactables: THREE.Object3D[],
  objectGroups: Map<RoomObjectId, THREE.Group>,
  sharedMaterials: {
    goldMat: THREE.MeshStandardMaterial;
    wainscotMat: THREE.MeshStandardMaterial;
    wallMat: THREE.MeshStandardMaterial;
    satinPinkMat: THREE.MeshPhysicalMaterial;
    velvetPinkMat: THREE.MeshPhysicalMaterial;
    pinkChromeMat: THREE.MeshPhysicalMaterial;
    glassMat: THREE.MeshPhysicalMaterial;
  }
): BuiltMansionWings {
  const wingsGroup = new THREE.Group();
  const disposableTextures: THREE.Texture[] = [];
  const liquidGlassMats: THREE.ShaderMaterial[] = [];
  const volumetricBeamMats: THREE.ShaderMaterial[] = [];
  const volumetricCones: THREE.Mesh[] = [];
  const paparazziFlashMeshes: THREE.Mesh[] = [];
  const studioVuBars: THREE.Mesh[] = [];

  const registerTex = <T extends THREE.Texture>(t: T): T => {
    disposableTextures.push(t);
    return t;
  };

  const { goldMat, wainscotMat, wallMat, satinPinkMat, velvetPinkMat, pinkChromeMat, glassMat } =
    sharedMaterials;

  const runwayTex = registerTex(createRunwayFloorTexture(anisotropy));
  const pedimentTex = registerTex(createCollectorPedimentTexture(anisotropy));
  const queenDollsTex = registerTex(createQueenDollsNeonTexture(anisotropy));
  const photocallTex = registerTex(createPhotocallTexture(anisotropy));
  const poolTileTex = registerTex(createPoolTileTexture(anisotropy));
  const barcelonaSkyTex = registerTex(createSkylineTexture(anisotropy));
  const wingMarbleTex = registerTex(createMarbleFloorTexture(anisotropy));
  const wingMarbleMat = new THREE.MeshStandardMaterial({
    color: 0xe9bfd5,
    map: wingMarbleTex,
    roughness: 0.28,
    metalness: 0.07,
  });

  // ==================== 1. GRAND FOYER & SWEEPING STAIRCASE (EAST WING) ====================
  const foyerFloor = new THREE.Mesh(
    new THREE.BoxGeometry(6.0, 0.2, 7.4),
    wingMarbleMat
  );
  foyerFloor.position.set(8.1, -0.1, -0.7);
  foyerFloor.receiveShadow = true;
  wingsGroup.add(foyerFloor);

  const foyerBackWall = new THREE.Mesh(new THREE.BoxGeometry(6.0, 5.1, 0.24), wallMat);
  foyerBackWall.position.set(8.1, 2.55, -4.3);
  foyerBackWall.receiveShadow = true;
  wingsGroup.add(foyerBackWall);

  // Foyer architectural panelling: marble wainscot, champagne chair rail,
  // tall gilded wall frames, crown cornice and crystal sconces.
  const foyerWainscot = new THREE.Mesh(new THREE.BoxGeometry(5.86, 0.98, 0.06), wainscotMat);
  foyerWainscot.position.set(8.1, 0.67, -4.16);
  wingsGroup.add(foyerWainscot);

  const foyerChairRail = new THREE.Mesh(new THREE.BoxGeometry(5.94, 0.07, 0.12), goldMat);
  foyerChairRail.position.set(8.1, 1.18, -4.13);
  wingsGroup.add(foyerChairRail);

  const foyerBaseboard = new THREE.Mesh(new THREE.BoxGeometry(5.94, 0.12, 0.1), goldMat);
  foyerBaseboard.position.set(8.1, 0.12, -4.13);
  wingsGroup.add(foyerBaseboard);

  const foyerCornice = new THREE.Mesh(new THREE.BoxGeometry(5.94, 0.16, 0.18), goldMat);
  foyerCornice.position.set(8.1, 5.02, -4.12);
  wingsGroup.add(foyerCornice);

  const foyerPanelCenters = [5.95, 7.3, 8.65, 10.0];
  const panelBarW = 0.045;
  const panelDepth = 0.05;
  for (const px of foyerPanelCenters) {
    const panelW = 1.06;
    const panelBottom = 1.46;
    const panelTop = 4.84;
    const panelH = panelTop - panelBottom;
    const panelZ = -4.165;
    const verticalBar = new THREE.BoxGeometry(panelBarW, panelH, panelDepth);
    for (const side of [-1, 1]) {
      const bar = new THREE.Mesh(verticalBar, goldMat);
      bar.position.set(px + side * (panelW / 2), (panelBottom + panelTop) / 2, panelZ);
      wingsGroup.add(bar);
    }
    const horizontalBar = new THREE.BoxGeometry(panelW, panelBarW, panelDepth);
    for (const y of [panelBottom, panelTop]) {
      const bar = new THREE.Mesh(horizontalBar, goldMat);
      bar.position.set(px, y, panelZ);
      wingsGroup.add(bar);
    }
  }

  const sconceCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xfff4dc,
    emissive: new THREE.Color(0xffd3a0),
    emissiveIntensity: 0.95,
    roughness: 0.18,
  });
  for (const sx of [6.62, 9.32]) {
    for (const sy of [2.05, 4.5]) {
      const sconceBack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.03, 16),
        goldMat
      );
      sconceBack.rotation.x = Math.PI / 2;
      sconceBack.position.set(sx, sy, -4.13);
      wingsGroup.add(sconceBack);
      const sconceArm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 8), goldMat);
      sconceArm.position.set(sx, sy + 0.11, -4.04);
      wingsGroup.add(sconceArm);
      const sconceCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.075, 0),
        sconceCrystalMat
      );
      sconceCrystal.position.set(sx, sy + 0.25, -4.02);
      wingsGroup.add(sconceCrystal);
    }
  }

  // Foyer crystal pendant suspended beneath the terrace ceiling
  const foyerPendant = new THREE.Group();
  foyerPendant.position.set(8.1, 2.56, -1.05);
  const pendantChain = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8), goldMat);
  pendantChain.position.y = -0.14;
  foyerPendant.add(pendantChain);
  const pendantRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 8, 24), goldMat);
  pendantRing.rotation.x = Math.PI / 2;
  pendantRing.position.y = -0.32;
  foyerPendant.add(pendantRing);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), sconceCrystalMat);
    drop.position.set(Math.cos(a) * 0.34, -0.4, Math.sin(a) * 0.34);
    foyerPendant.add(drop);
  }
  wingsGroup.add(foyerPendant);

  // Archway columns connecting Main Suite to Grand Foyer
  for (const colZ of [-3.9, 1.9]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 4.4, 16), wainscotMat);
    col.position.set(5.15, 2.2, colZ);
    wingsGroup.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.46), goldMat);
    cap.position.set(5.15, 4.32, colZ);
    wingsGroup.add(cap);
  }

  // Sweeping Staircase ascending to Rooftop Terrace (y: 0 -> 2.7) with side stringer & rail
  const stairGroup = new THREE.Group();
  const stepsCount = 12;
  const railPoints: THREE.Vector3[] = [];
  for (let i = 0; i < stepsCount; i++) {
    const t = i / (stepsCount - 1);
    const stepY = 0.12 + t * 2.48;
    const angle = -0.35 + t * 1.15;
    const radius = 1.95;
    const sx = 6.95 - Math.cos(angle) * radius * 0.55;
    const sz = 1.15 - t * 2.65;

    const tread = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 0.34), wainscotMat);
    tread.position.set(sx, stepY, sz);
    tread.rotation.y = angle * 0.38;
    tread.castShadow = true;
    tread.receiveShadow = true;
    stairGroup.add(tread);

    const riserGold = new THREE.Mesh(new THREE.BoxGeometry(1.17, 0.03, 0.36), goldMat);
    riserGold.position.set(sx, stepY + 0.06, sz);
    riserGold.rotation.y = angle * 0.38;
    stairGroup.add(riserGold);

    const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 8), goldMat);
    baluster.position.set(sx - 0.52, stepY + 0.38, sz);
    stairGroup.add(baluster);
    railPoints.push(new THREE.Vector3(sx - 0.52, stepY + 0.7, sz));
  }
  const railCurve = new THREE.CatmullRomCurve3(railPoints);
  const handrail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 24, 0.032, 8, false), goldMat);
  stairGroup.add(handrail);
  const stringerPoints = railPoints.map((p) => new THREE.Vector3(p.x + 0.52, p.y - 0.72, p.z));
  const stringerCurve = new THREE.CatmullRomCurve3(stringerPoints);
  const stringer = new THREE.Mesh(new THREE.TubeGeometry(stringerCurve, 24, 0.06, 8, false), wainscotMat);
  stairGroup.add(stringer);
  wingsGroup.add(stairGroup);

  // ==================== 2. GOLDEN PANORAMIC ELEVATOR ('elevator-queen') ====================
  const elevatorGroup = new THREE.Group();
  elevatorGroup.position.set(10.1, 0, -2.95);

  const shaftBase = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.1, 1.55), goldMat);
  shaftBase.position.y = 0.05;
  elevatorGroup.add(shaftBase);

  for (const px of [-0.75, 0.75]) {
    for (const pz of [-0.68, 0.68]) {
      const shaftPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.15, 10), goldMat);
      shaftPillar.position.set(px, 2.575, pz);
      elevatorGroup.add(shaftPillar);
    }
  }

  const shaftCrown = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 1.65), goldMat);
  shaftCrown.position.y = 5.18;
  elevatorGroup.add(shaftCrown);

  // Sliding Glass & Gold Cabin
  const elevatorCabin = new THREE.Group();
  elevatorCabin.position.set(0, 0.08, 0);

  const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 1.24), velvetPinkMat);
  cabinFloor.position.y = 0.04;
  elevatorCabin.add(cabinFloor);

  const cabinBack = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.75, 0.06), pinkChromeMat);
  cabinBack.position.set(0, 0.94, -0.58);
  elevatorCabin.add(cabinBack);

  const cabinGlassFront = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 1.68), glassMat);
  cabinGlassFront.position.set(0, 0.94, 0.58);
  elevatorCabin.add(cabinGlassFront);

  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 1.28), goldMat);
  cabinRoof.position.y = 1.82;
  elevatorCabin.add(cabinRoof);

  elevatorGroup.add(elevatorCabin);
  tagGroup(elevatorGroup, 'elevator-queen', interactables);
  objectGroups.set('elevator-queen', elevatorGroup);
  wingsGroup.add(elevatorGroup);

  // ==================== 3. UPPER ROOFTOP PINK POOL TERRACE ('pink-pool') ====================
  const terraceY = 2.68;
  const terraceGroup = new THREE.Group();
  terraceGroup.position.set(0, 0, 0);

  // Support Columns under Terrace
  for (const cx of [5.4, 10.7]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, terraceY, 12), wainscotMat);
    col.position.set(cx, terraceY / 2, 2.25);
    terraceGroup.add(col);
  }

  // Terrace Deck Slabs framing recessed Pool Basin (x: 6.2..9.6, z: -1.8..1.2)
  const deckMat = wingMarbleMat;
  const deckNorth = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.22, 2.3), deckMat);
  deckNorth.position.set(8.1, terraceY, -3.0);
  terraceGroup.add(deckNorth);

  const deckSouth = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.22, 1.3), deckMat);
  deckSouth.position.set(8.1, terraceY, 1.9);
  terraceGroup.add(deckSouth);

  const deckWest = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.22, 3.1), deckMat);
  deckWest.position.set(5.7, terraceY, -0.3);
  terraceGroup.add(deckWest);

  const deckEast = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 3.1), deckMat);
  deckEast.position.set(10.3, terraceY, -0.3);
  terraceGroup.add(deckEast);

  // Pool Basin Floor & Mosaic Walls
  const poolBasinGroup = new THREE.Group();
  const poolTileMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: poolTileTex,
    roughness: 0.22,
  });
  const poolFloor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 3.0), poolTileMat);
  poolFloor.position.set(7.9, terraceY - 0.34, -0.3);
  poolBasinGroup.add(poolFloor);

  for (const wallZ of [-1.8, 1.2]) {
    const pWall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.42, 0.1), poolTileMat);
    pWall.position.set(7.9, terraceY - 0.14, wallZ);
    poolBasinGroup.add(pWall);
  }
  for (const wallX of [6.2, 9.6]) {
    const pWall = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 3.0), poolTileMat);
    pWall.position.set(wallX, terraceY - 0.14, -0.3);
    poolBasinGroup.add(pWall);
  }

  // Animated Pink Pool Water Shader Plane
  const poolWaterMat = createPinkPoolWaterMaterial();
  const poolWater = new THREE.Mesh(new THREE.PlaneGeometry(3.32, 2.92, 24, 24), poolWaterMat);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(7.9, terraceY + 0.04, -0.3);
  poolBasinGroup.add(poolWater);

  // Gold Pool Coping Rim
  const poolRimFront = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.06, 0.14), goldMat);
  poolRimFront.position.set(7.9, terraceY + 0.12, 1.24);
  poolBasinGroup.add(poolRimFront);
  const poolRimBack = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.06, 0.14), goldMat);
  poolRimBack.position.set(7.9, terraceY + 0.12, -1.84);
  poolBasinGroup.add(poolRimBack);

  // Floating Sculpted Pink Ring & Flamingo Neck
  const poolFloat = new THREE.Group();
  poolFloat.position.set(7.8, terraceY + 0.07, -0.2);
  const floatRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.1, 12, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xff66b5, roughness: 0.16, clearcoat: 1.0 })
  );
  floatRing.rotation.x = Math.PI / 2;
  poolFloat.add(floatRing);
  const flamNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.32, 10), pinkChromeMat);
  flamNeck.position.set(0.24, 0.18, 0);
  flamNeck.rotation.z = -0.25;
  poolFloat.add(flamNeck);
  const flamHead = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), pinkChromeMat);
  flamHead.position.set(0.29, 0.34, 0);
  poolFloat.add(flamHead);
  poolBasinGroup.add(poolFloat);

  // Glass Terrace Balustrade
  const frontRailGlass = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.75), glassMat);
  frontRailGlass.position.set(8.1, terraceY + 0.48, 2.52);
  terraceGroup.add(frontRailGlass);
  const frontRailGold = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.05, 0.06), goldMat);
  frontRailGold.position.set(8.1, terraceY + 0.87, 2.52);
  terraceGroup.add(frontRailGold);

  // Queen Dolls Neon Stand + Rooftop Daybed (clear of elevator shaft)
  const daybed = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.65, 0.24, 24), satinPinkMat);
  daybed.position.set(10.2, terraceY + 0.22, 1.35);
  poolBasinGroup.add(daybed);

  const neonBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(1.85, 0.92),
    new THREE.MeshBasicMaterial({ map: queenDollsTex })
  );
  neonBoard.position.set(7.6, terraceY + 1.15, -4.08);
  poolBasinGroup.add(neonBoard);

  tagGroup(poolBasinGroup, 'pink-pool', interactables);
  objectGroups.set('pink-pool', poolBasinGroup);
  terraceGroup.add(poolBasinGroup);
  wingsGroup.add(terraceGroup);

  // ==================== 4. 3D BARCELONA NIGHT PANORAMA BEHIND TERRACE ====================
  const panoramaGroup = new THREE.Group();
  panoramaGroup.position.set(8.1, 1.8, -6.2);
  const skyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 7.5),
    new THREE.MeshBasicMaterial({ map: barcelonaSkyTex })
  );
  skyPanel.position.y = 1.6;
  panoramaGroup.add(skyPanel);

  // Gilded loggia frame + mullions so the panorama reads as a grand open
  // terrace window instead of a floating rectangular backdrop.
  const loggiaZ = 0.16;
  const loggiaTop = new THREE.Mesh(new THREE.BoxGeometry(11.94, 0.26, 0.44), goldMat);
  loggiaTop.position.set(0, 5.48, loggiaZ);
  panoramaGroup.add(loggiaTop);
  const loggiaSill = new THREE.Mesh(new THREE.BoxGeometry(11.94, 0.28, 0.44), goldMat);
  loggiaSill.position.set(0, -2.3, loggiaZ);
  panoramaGroup.add(loggiaSill);
  for (const px of [-5.98, -2.96, 0, 2.96, 5.98]) {
    const pilaster = new THREE.Mesh(
      new THREE.BoxGeometry(px === 0 ? 0.14 : 0.22, 7.78, 0.42),
      goldMat
    );
    pilaster.position.set(px, 1.6, loggiaZ);
    panoramaGroup.add(pilaster);
  }
  const loggiaTransom = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.1, 0.28), goldMat);
  loggiaTransom.position.set(0, 3.7, loggiaZ - 0.02);
  panoramaGroup.add(loggiaTransom);

  // Warm cove light tucked under the loggia cornice
  const coveStrip = new THREE.Mesh(
    new THREE.BoxGeometry(11.2, 0.045, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xffd9a8 })
  );
  coveStrip.position.set(0, 5.32, 0.36);
  panoramaGroup.add(coveStrip);

  // Velvet drapes framing the outer edges of the loggia
  for (const side of [-1, 1]) {
    for (let p = 0; p < 3; p++) {
      const drape = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.21, 7.1, 12),
        velvetPinkMat
      );
      drape.position.set(side * (5.62 + p * 0.16), 1.55, 0.42 - p * 0.06);
      panoramaGroup.add(drape);
    }
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 8, 18), goldMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(side * 5.78, 0.35, 0.36);
    panoramaGroup.add(tie);
  }

  // Extruded W-Hotel inspired 3D sail + illuminated spire
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(1.2, 0);
  sailShape.quadraticCurveTo(1.35, 2.6, 0.2, 4.4);
  sailShape.lineTo(0, 4.4);
  sailShape.closePath();

  const sailGeo = new THREE.ExtrudeGeometry(sailShape, { depth: 0.45, bevelEnabled: false });
  const sailTower = new THREE.Mesh(
    sailGeo,
    new THREE.MeshPhysicalMaterial({ color: 0x2c112a, metalness: 0.75, roughness: 0.2, clearcoat: 0.9 })
  );
  sailTower.position.set(2.8, -1.6, 0.6);
  panoramaGroup.add(sailTower);

  const spire = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.45, 2.4, 8, 16),
    new THREE.MeshStandardMaterial({
      color: 0x3b1535,
      emissive: new THREE.Color(0xe0218a),
      emissiveIntensity: 0.35,
      roughness: 0.25,
    })
  );
  spire.position.set(-2.6, 0.2, 0.65);
  panoramaGroup.add(spire);
  wingsGroup.add(panoramaGroup);

  // ==================== 5. EXTENDED CATWALK RUNWAY & PHOTOCALL STAGE ====================
  const catwalkGroup = new THREE.Group();

  const catwalkDeck = new THREE.Mesh(
    new THREE.BoxGeometry(3.1, 0.16, 6.2),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: runwayTex,
      roughness: 0.16,
      metalness: 0.25,
      clearcoat: 0.95,
    })
  );
  catwalkDeck.position.set(0, -0.06, 5.2);
  catwalkDeck.receiveShadow = true;
  catwalkGroup.add(catwalkDeck);

  // Gold Stanchions & Velvet Ropes flanking Runway
  for (const side of [-1, 1]) {
    for (const rz of [2.6, 4.3, 6.0, 7.7]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.78, 10), goldMat);
      post.position.set(side * 1.48, 0.39, rz);
      catwalkGroup.add(post);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), goldMat);
      finial.position.set(side * 1.48, 0.8, rz);
      catwalkGroup.add(finial);
    }
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 5.1, 8), velvetPinkMat);
    rope.rotation.x = Math.PI / 2;
    rope.position.set(side * 1.48, 0.66, 5.15);
    catwalkGroup.add(rope);
  }

  // Sculpted Pleated Velvet Theatre Drapes tucked cleanly outside Catwalk Arch
  for (const side of [-1, 1]) {
    for (let p = 0; p < 3; p++) {
      const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 3.5, 12), velvetPinkMat);
      drape.position.set(side * (2.95 + p * 0.14), 1.75, 1.92 - p * 0.08);
      catwalkGroup.add(drape);
    }
    const tieback = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 16), goldMat);
    tieback.rotation.x = Math.PI / 2;
    tieback.position.set(side * 3.08, 1.35, 1.85);
    catwalkGroup.add(tieback);

    // Optical Liquid Pink Crystal Sculptural Totem Pedestal (glass holo luxury accent)
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.72, 20), wainscotMat);
    plinth.position.set(side * 2.25, 0.36, 2.35);
    catwalkGroup.add(plinth);
    const plinthRim = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.018, 8, 24), goldMat);
    plinthRim.rotation.x = Math.PI / 2;
    plinthRim.position.set(side * 2.25, 0.72, 2.35);
    catwalkGroup.add(plinthRim);

    const liquidCrystalMat = createLiquidOpticalGlassMaterial(0xff7ec8, 0xfff5d4);
    liquidGlassMats.push(liquidCrystalMat);
    const crystalKnot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.19, 0.058, 64, 12, 2, 3),
      liquidCrystalMat
    );
    crystalKnot.position.set(side * 2.25, 1.12, 2.35);
    catwalkGroup.add(crystalKnot);
  }

  // Volumetric Spotlight Cones (Additive GLSL)
  const coneGeo = new THREE.ConeGeometry(1.1, 4.4, 24, 1, true);
  coneGeo.translate(0, -2.2, 0);
  const beamConfigs = [
    { pos: [-2.1, 4.1, 3.4] as [number, number, number], target: [0, 0.2, 4.0] as [number, number, number], hex: 0xff80c8 },
    { pos: [2.1, 4.1, 3.4] as [number, number, number], target: [0, 0.2, 4.0] as [number, number, number], hex: 0xf7e7ce },
    { pos: [-2.1, 4.1, 6.2] as [number, number, number], target: [0, 0.2, 5.6] as [number, number, number], hex: 0xf7e7ce },
    { pos: [2.1, 4.1, 6.2] as [number, number, number], target: [0, 0.2, 5.6] as [number, number, number], hex: 0xe0218a },
  ];
  for (const cfg of beamConfigs) {
    const beamMat = createVolumetricBeamMaterial(cfg.hex);
    const cone = new THREE.Mesh(coneGeo, beamMat);
    cone.position.set(...cfg.pos);
    cone.lookAt(...cfg.target);
    cone.rotateX(-Math.PI / 2);
    catwalkGroup.add(cone);
    volumetricBeamMats.push(beamMat);
    volumetricCones.push(cone);
  }

  // Paparazzi Tripod Cameras with Flash Bulbs along Runway
  const tripodCoords: [number, number, number][] = [
    [-1.95, 0, 4.2],
    [1.95, 0, 4.8],
    [-1.95, 0, 6.8],
    [1.95, 0, 7.2],
  ];
  for (const [tx, ty, tz] of tripodCoords) {
    const camGroup = new THREE.Group();
    camGroup.position.set(tx, ty, tz);
    camGroup.lookAt(0, 1.1, tz - 0.5);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.09, 1.15, 8), goldMat);
    pole.position.y = 0.58;
    camGroup.add(pole);
    const camBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.14, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x1a0b14, roughness: 0.3, metalness: 0.7 })
    );
    camBody.position.y = 1.2;
    camGroup.add(camBody);
    const flashBulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.08, 0.04),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(0xfff4d2),
        emissiveIntensity: 0.2,
      })
    );
    flashBulb.position.set(0, 1.32, 0.08);
    camGroup.add(flashBulb);
    paparazziFlashMeshes.push(flashBulb);
    catwalkGroup.add(camGroup);
  }

  // 3D Photocall Arch ('THE QUEEN · MIAU EVENTS') on Catwalk West Flank
  const photocallGroup = new THREE.Group();
  photocallGroup.position.set(-2.95, 0, 5.2);
  photocallGroup.rotation.y = Math.PI / 4;
  const photocallFrame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.35, 0.12), goldMat);
  photocallFrame.position.y = 1.18;
  photocallGroup.add(photocallFrame);
  const photocallFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.98, 2.15),
    new THREE.MeshBasicMaterial({ map: photocallTex })
  );
  photocallFace.position.set(0, 1.18, 0.065);
  photocallGroup.add(photocallFace);
  catwalkGroup.add(photocallGroup);

  wingsGroup.add(catwalkGroup);

  // ==================== 6. MONUMENTAL 3D COLLECTOR'S BOX DOUBLE DOORS ====================
  const collectorBoxGroup = new THREE.Group();
  collectorBoxGroup.position.set(0, 0, 1.65);

  const buildDoorLeaf = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 1.92, 0, 0);

    const doorWidth = 1.9;
    const doorHeight = 2.95;
    const xCenter = -side * (doorWidth / 2);

    const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(doorWidth - 0.12, doorHeight - 0.16), glassMat);
    glassPane.position.set(xCenter, doorHeight / 2, 0);
    pivot.add(glassPane);

    // Gold Perimeter Trim (transparent crystal center so Michelle is never bisected!)
    const outerBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, doorHeight, 0.08), goldMat);
    outerBar.position.set(0, doorHeight / 2, 0);
    pivot.add(outerBar);
    const innerEdge = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, doorHeight - 0.12, 0.03),
      new THREE.MeshPhysicalMaterial({ color: 0xfff4d2, metalness: 0.7, roughness: 0.15, transparent: true, opacity: 0.45 })
    );
    innerEdge.position.set(-side * (doorWidth - 0.015), doorHeight / 2, 0);
    pivot.add(innerEdge);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(doorWidth, 0.08, 0.08), goldMat);
    topBar.position.set(xCenter, doorHeight, 0);
    pivot.add(topBar);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(doorWidth, 0.12, 0.08), goldMat);
    botBar.position.set(xCenter, 0.06, 0);
    pivot.add(botBar);

    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.24, 10),
      goldMat
    );
    handle.position.set(-side * (doorWidth - 0.07), 1.24, 0.045);
    pivot.add(handle);

    return pivot;
  };

  const collectorLeftDoor = buildDoorLeaf(-1);
  const collectorRightDoor = buildDoorLeaf(1);
  collectorBoxGroup.add(collectorLeftDoor);
  collectorBoxGroup.add(collectorRightDoor);

  // Top Collector Pediment Marquee above Double Doors
  const collectorHeader = new THREE.Group();
  collectorHeader.position.set(0, 3.38, 0);
  const headerFrame = new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.88, 0.16), goldMat);
  collectorHeader.add(headerFrame);
  const headerFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.86, 0.74),
    new THREE.MeshBasicMaterial({ map: pedimentTex })
  );
  headerFace.position.z = 0.086;
  collectorHeader.add(headerFace);
  collectorBoxGroup.add(collectorHeader);

  wingsGroup.add(collectorBoxGroup);

  // ==================== 7. RECORDING & PHOTO STUDIO ANNEX ('recording-studio') ====================
  const studioGroup = new THREE.Group();
  studioGroup.position.set(6.8, 0, 5.4);

  const studioDeck = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 0.16, 3.8),
    new THREE.MeshStandardMaterial({ color: 0xfff5fa, roughness: 0.24, metalness: 0.08 })
  );
  studioDeck.position.set(0, -0.06, 0);
  studioDeck.receiveShadow = true;
  studioGroup.add(studioDeck);

  const studioCarpet = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.025, 3.2),
    velvetPinkMat
  );
  studioCarpet.position.set(0, 0.032, 0);
  studioCarpet.receiveShadow = true;
  studioGroup.add(studioCarpet);

  // Glass Vocal Recording Booth (Left side of Studio Annex)
  const boothGroup = new THREE.Group();
  boothGroup.position.set(-1.15, 0.045, 0.1);

  const boothFloor = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.05, 1.65), goldMat);
  boothFloor.position.y = 0.025;
  boothGroup.add(boothFloor);

  for (const bx of [-0.78, 0.78]) {
    for (const bz of [-0.78, 0.78]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 2.35, 10), goldMat);
      post.position.set(bx, 1.18, bz);
      boothGroup.add(post);
    }
  }
  const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.1, 1.72), goldMat);
  boothRoof.position.y = 2.36;
  boothGroup.add(boothRoof);

  // Acoustic back panel in pink/gold diamond pattern
  const acousticBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 2.2, 0.08),
    satinPinkMat
  );
  acousticBack.position.set(0, 1.15, -0.76);
  boothGroup.add(acousticBack);

  const boothGlassLeft = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.15), glassMat);
  boothGlassLeft.rotation.y = Math.PI / 2;
  boothGlassLeft.position.set(-0.78, 1.15, 0);
  boothGroup.add(boothGlassLeft);

  const boothGlassRight = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.15), glassMat);
  boothGlassRight.rotation.y = Math.PI / 2;
  boothGlassRight.position.set(0.78, 1.15, 0);
  boothGroup.add(boothGlassRight);

  // Studio Condenser Microphone + Pop Filter + Rose-Gold Headphones
  const micStandBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 16), goldMat);
  micStandBase.position.set(0, 0.07, 0);
  boothGroup.add(micStandBase);
  const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 1.45, 8), goldMat);
  micPole.position.set(0, 0.8, 0);
  boothGroup.add(micPole);
  const condenserBody = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.16, 12), pinkChromeMat);
  condenserBody.position.set(0, 1.54, 0.05);
  boothGroup.add(condenserBody);
  const popFilter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.01, 16),
    new THREE.MeshStandardMaterial({ color: 0x1a0b14, roughness: 0.65 })
  );
  popFilter.rotation.x = Math.PI / 2;
  popFilter.position.set(0, 1.54, 0.16);
  boothGroup.add(popFilter);
  const popRim = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.008, 8, 20), goldMat);
  popRim.position.set(0, 1.54, 0.16);
  boothGroup.add(popRim);
  studioGroup.add(boothGroup);

  // Illuminated 24-Fader BELENTANI Mixing Console (Center-Right)
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(0.95, 0.045, -0.55);

  const deskStand = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.78, 0.78), wainscotMat);
  deskStand.position.y = 0.39;
  deskStand.castShadow = true;
  consoleGroup.add(deskStand);

  const mixerSurface = new THREE.Mesh(
    new THREE.BoxGeometry(1.66, 0.08, 0.68),
    new THREE.MeshPhysicalMaterial({ color: 0x240b19, roughness: 0.24, metalness: 0.55, clearcoat: 0.8 })
  );
  mixerSurface.position.set(0, 0.81, 0.02);
  mixerSurface.rotation.x = 0.18;
  consoleGroup.add(mixerSurface);

  // Tactile Faders + Reactive Glowing VU Meter Bars
  for (let i = 0; i < 8; i++) {
    const fx = -0.63 + i * 0.18;
    const faderTrack = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 0.32), goldMat);
    faderTrack.position.set(fx, 0.86, 0.12);
    faderTrack.rotation.x = 0.18;
    consoleGroup.add(faderTrack);

    const knob = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.045), pinkChromeMat);
    knob.position.set(fx, 0.88, 0.04 + (i % 3) * 0.06);
    consoleGroup.add(knob);

    const vuBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.24, 0.03),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0xff66b5 : 0xf7e7ce,
        emissive: new THREE.Color(i % 2 === 0 ? 0xe0218a : 0xd4af37),
        emissiveIntensity: 0.9,
        roughness: 0.2,
      })
    );
    vuBar.position.set(fx, 0.98, -0.24);
    consoleGroup.add(vuBar);
    studioVuBars.push(vuBar);
  }

  // Twin Studio Monitor Speakers flanking Mixing Desk
  for (const sx of [-0.95, 0.95]) {
    const spk = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.38, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x1a0b14, roughness: 0.3, metalness: 0.45 })
    );
    spk.position.set(sx, 1.0, -0.2);
    consoleGroup.add(spk);
    const woofer = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 8, 18), goldMat);
    woofer.position.set(sx, 0.96, -0.076);
    consoleGroup.add(woofer);
  }
  studioGroup.add(consoleGroup);

  // Photography Softbox Stand & Seamless Pink Backdrop, tucked against the
  // rear wall so it frames the studio instead of blocking the camera view.
  const photoBackdrop = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 2.25, 0.12),
    new THREE.MeshBasicMaterial({ map: photocallTex })
  );
  photoBackdrop.position.set(1.66, 1.15, -1.5);
  photoBackdrop.rotation.y = 0.3;
  studioGroup.add(photoBackdrop);

  const softboxGroup = new THREE.Group();
  softboxGroup.position.set(2.02, 0.045, 0.3);
  softboxGroup.lookAt(1.66, 1.1, -1.5);
  const softPole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.04, 1.65, 8), goldMat);
  softPole.position.y = 0.82;
  softboxGroup.add(softPole);
  const softHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.38, 0.14),
    new THREE.MeshStandardMaterial({
      color: 0xfff9fc,
      emissive: new THREE.Color(0xfff1d6),
      emissiveIntensity: 0.95,
    })
  );
  softHead.position.y = 1.68;
  softboxGroup.add(softHead);
  studioGroup.add(softboxGroup);

  tagGroup(studioGroup, 'recording-studio', interactables);
  objectGroups.set('recording-studio', studioGroup);
  wingsGroup.add(studioGroup);

  const dispose = () => {
    disposableTextures.forEach((t) => t.dispose());
    wingsGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  };

  return {
    wingsGroup,
    collectorLeftDoor,
    collectorRightDoor,
    collectorHeader,
    elevatorCabin,
    poolFloat,
    poolWaterMat,
    liquidGlassMats,
    volumetricBeamMats,
    volumetricCones,
    paparazziFlashMeshes,
    studioVuBars,
    dispose,
  };
}
