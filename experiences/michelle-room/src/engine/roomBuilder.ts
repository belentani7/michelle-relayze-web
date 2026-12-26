import { addMirrorFrame, mirrorPane } from './decor';
import { curtainGeometry, gownGeometry } from './couture';
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import type { RoomObjectId } from '../types/queenhouse';
import { PALETTE } from './artDirection';
import { buildMansionWings, type BuiltMansionWings } from './mansionWings';
import {
  applyPinkGlitterShader,
  createHolographicDiscMaterial,
  createSparklePointsMaterial,
} from './shaders';
import {
  createBrushedMetalRoughnessTexture,
  createCDCoverTexture,
  createMarbleFloorTexture,
  createSuiteWall,
  createPaneling,
  createRugTexture,
  createShelfLining,
  createRadialGlowTexture,
  createMarqueeTexture,
  createPlasterBumpTexture,
  createPhotoFrameTexture,
  createQuiltedVelvetTexture,
  createSatinWeaveBumpTexture,
  createSkylineTexture,
  createStudioMirrorFallbackTexture,
  createTVScreenTexture,
} from './textures';

export interface BuiltRoom {
  roomGroup: THREE.Group;
  interactables: THREE.Object3D[];
  objectGroups: Map<RoomObjectId, THREE.Group>;
  spinningDisc: THREE.Group;
  cdJewelLid: THREE.Group;
  cdCoverMesh: THREE.Mesh;
  holoDiscMat: THREE.ShaderMaterial;
  chandelierGems: THREE.Mesh[];
  stageSpotMeshes: THREE.Mesh[];
  marqueeMeshes: THREE.Mesh[];
  glitterPoints: THREE.Points;
  sparkleMat: THREE.ShaderMaterial;
  glitterMaterials: THREE.MeshStandardMaterial[];
  hoverHalo: THREE.Mesh;
  wings: BuiltMansionWings;
  setMirrorSize: (size: number) => void;
  dispose: () => void;
}

function tagInteractable(group: THREE.Group, id: RoomObjectId, interactables: THREE.Object3D[]) {
  group.userData.objectId = id;
  group.traverse((child) => {
    child.userData.objectId = id;
    if (child instanceof THREE.Mesh) {
      interactables.push(child);
    }
  });
}

function addContactShadow(
  parent: THREE.Object3D,
  shadowTexture: THREE.Texture,
  radius: number,
  y = 0.015
) {
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 1.6, 40),
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = y;
  parent.add(disc);
}

export function buildMichelleRoom(
  anisotropy: number,
  shadowTexture: THREE.Texture,
  useRealReflector = true,
  pixelRatio = 1,
  mirrorSize = 512
): BuiltRoom {
  const roomGroup = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const objectGroups = new Map<RoomObjectId, THREE.Group>();
  const disposableTextures: THREE.Texture[] = [];
  const chandelierGems: THREE.Mesh[] = [];
  const stageSpotMeshes: THREE.Mesh[] = [];
  const marqueeMeshes: THREE.Mesh[] = [];

  const registerTex = <T extends THREE.Texture>(t: T): T => {
    disposableTextures.push(t);
    return t;
  };

  // Shared Architectural Materials
  const floorTex = registerTex(createMarbleFloorTexture(anisotropy));
  const velvetTex = registerTex(createQuiltedVelvetTexture(anisotropy));
  const skylineTex = registerTex(createSkylineTexture(anisotropy));
  const tvTex = registerTex(createTVScreenTexture(anisotropy));
  const cdLaGataTex = registerTex(createCDCoverTexture('la-gata-coqueta', anisotropy));
  const cdQueenTex = registerTex(createCDCoverTexture('im-the-queen', anisotropy));
  const marqueeTex = registerTex(createMarqueeTexture(anisotropy));
  const satinWeaveTex = registerTex(createSatinWeaveBumpTexture(anisotropy));
  const studioMirrorTex = registerTex(createStudioMirrorFallbackTexture(anisotropy));

  const wallMat = new THREE.MeshStandardMaterial({
    color: PALETTE.plaster,
    roughness: 0.9,
    metalness: 0.02,
    bumpMap: registerTex(createPlasterBumpTexture(anisotropy)),
    bumpScale: 0.02,
  });
  const wainscotMat = new THREE.MeshStandardMaterial({
    color: PALETTE.plasterLight,
    roughness: 0.72,
    metalness: 0.04,
  });
  const brushedTex = registerTex(createBrushedMetalRoughnessTexture(anisotropy));
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf2bc74,
    roughness: 0.48,
    metalness: 0.76,
    roughnessMap: brushedTex,
  });
  const pinkChromeMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.roseDust,
    roughness: 0.26,
    metalness: 0.55,
    clearcoat: 0.8,
    emissive: new THREE.Color(0x4a0f30),
    emissiveIntensity: 0.08,
  });
  const satinPinkMat = applyPinkGlitterShader(
    new THREE.MeshPhysicalMaterial({
      color: PALETTE.roseDust,
      roughness: 0.34,
      metalness: 0,
      sheen: 0.85,
      anisotropy: 0.4,
      bumpMap: satinWeaveTex,
      bumpScale: 0.008,
      sheenColor: new THREE.Color(0xf4c9dd),
    }),
    { density: 48.0, intensity: 0.12, glitterColor: 0xffc6e4 }
  );
  const velvetPinkMat = applyPinkGlitterShader(
    new THREE.MeshPhysicalMaterial({
      color: 0x9a2f63,
      roughness: 0.78,
      metalness: 0.04,
      sheen: 0.8,
      sheenColor: new THREE.Color(0xe9a9c9),
    }),
    { density: 48.0, intensity: 0.12, glitterColor: 0xffc6e4 }
  );
  const glitterMaterials: THREE.MeshStandardMaterial[] = [satinPinkMat, velvetPinkMat];
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xead9e2,
    roughness: 0.06,
    metalness: 0.1,
    transparent: true,
    opacity: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false,
  });

  // 1. Floor & Runway Pedestal (disjoint Y offsets >= 0.02)
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(10.4, 0.2, 7.4),
    new THREE.MeshStandardMaterial({
      color: 0xd9cdd4,
      map: floorTex,
      roughness: 0.3,
      metalness: 0.05,
    })
  );
  floor.position.set(0, -0.1, -0.7);
  floor.receiveShadow = true;
  roomGroup.add(floor);

  // Suelo de escena: la mansión deja de flotar en el vacío y refleja el entorno.
  const stageGround = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({
      color: 0x140a12,
      roughness: 0.46,
      metalness: 0.35,
    })
  );
  stageGround.rotation.x = -Math.PI / 2;
  stageGround.position.set(2.5, -0.205, 0.5);
  roomGroup.add(stageGround);

  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(2.05, 2.1, 0.03, 100),
    new THREE.MeshPhysicalMaterial({
      map: registerTex(createRugTexture(anisotropy)), roughness: 0.85,
      sheen: 0.55, sheenColor: new THREE.Color(0xf8abc2),
    })
  );
  rug.position.set(0, 0.018, 0.05);
  rug.receiveShadow = true;
  roomGroup.add(rug);

  const runwayPlatform = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.82, 0.06, 96),
    new THREE.MeshPhysicalMaterial({
      color: PALETTE.marble,
      roughness: 0.2,
      metalness: 0.12,
      clearcoat: 0.7,
    })
  );
  runwayPlatform.position.set(0, 0.045, -0.4);
  runwayPlatform.receiveShadow = true;
  roomGroup.add(runwayPlatform);

  const runwayRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.02, 10, 112),
    goldMat
  );
  runwayRim.rotation.x = Math.PI / 2;
  runwayRim.position.set(0, 0.075, -0.4);
  roomGroup.add(runwayRim);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.805, 0.009, 8, 112),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc284).multiplyScalar(1.7) }));
  halo.rotation.x = Math.PI / 2;
  halo.position.set(0, 0.042, -0.4);
  roomGroup.add(halo);
  const baseShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity: 0.72, depthWrite: false }));
  baseShadow.rotation.x = -Math.PI / 2;
  baseShadow.position.set(0, 0.035, -0.4);
  roomGroup.add(baseShadow);

  // 2. Back & Left Architectural Walls (Dollhouse open cutaway)
  const wallpaper = wallMat.clone();
  wallpaper.color.setHex(0xffffff);
  wallpaper.map = registerTex(createSuiteWall(anisotropy));
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.4, 4.4, 0.24), wallpaper);
  backWall.position.set(0, 2.2, -4.3);
  backWall.receiveShadow = true;
  roomGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.4, 7.4), wallMat);
  leftWall.position.set(-5.1, 2.2, -0.7);
  leftWall.receiveShadow = true;
  roomGroup.add(leftWall);

  const carvedPanel = new THREE.MeshStandardMaterial({
    map: registerTex(createPaneling(anisotropy)), roughness: 0.47,
  });
  const backWainscot = new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.15, 0.06), carvedPanel);
  backWainscot.receiveShadow = true;
  backWainscot.position.set(0, 0.575, -4.16);
  roomGroup.add(backWainscot);

  const leftWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.15, 7.2), carvedPanel);
  leftWainscot.position.set(-4.96, 0.575, -0.7);
  roomGroup.add(leftWainscot);

  const crownMoldingBack = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.14, 0.14), goldMat);
  crownMoldingBack.position.set(0, 4.32, -4.15);
  roomGroup.add(crownMoldingBack);

  const crownMoldingLeft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 7.3), goldMat);
  crownMoldingLeft.position.set(-4.95, 4.32, -0.7);
  roomGroup.add(crownMoldingLeft);

  // Molduras arquitectónicas: zócalo oscuro, friso dorado y pilastras con capitel.
  const baseboardMat = new THREE.MeshStandardMaterial({ color: 0x2a1622, roughness: 0.55, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xdcc4d2, roughness: 0.62, metalness: 0.04 });

  const backBaseboard = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.16, 0.08), baseboardMat);
  backBaseboard.position.set(0, 0.08, -4.14);
  roomGroup.add(backBaseboard);
  const leftBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 7.2), baseboardMat);
  leftBaseboard.position.set(-4.95, 0.08, -0.7);
  roomGroup.add(leftBaseboard);

  const backRail = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.055, 0.07), goldMat);
  backRail.position.set(0, 1.17, -4.14);
  roomGroup.add(backRail);
  const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, 7.2), goldMat);
  leftRail.position.set(-4.95, 1.17, -0.7);
  roomGroup.add(leftRail);

  for (const px of [-4.35, -1.45, 1.25, 4.55]) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.02, 0.1), trimMat);
    pilaster.position.set(px, 2.75, -4.15);
    roomGroup.add(pilaster);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.14), goldMat);
    cap.position.set(px, 4.2, -4.1);
    roomGroup.add(cap);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.14), trimMat);
    foot.position.set(px, 1.28, -4.1);
    roomGroup.add(foot);
  }
  for (const pz of [-3.75, 2.35]) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.02, 0.16), trimMat);
    pilaster.position.set(-4.97, 2.75, pz);
    roomGroup.add(pilaster);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), goldMat);
    cap.position.set(-4.92, 4.2, pz);
    roomGroup.add(cap);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.22), trimMat);
    foot.position.set(-4.92, 1.28, pz);
    roomGroup.add(foot);
  }

  // Apliques de pared: brazo dorado + tulipa de cristal esmerilado encendida.
  const sconceGlassMat = new THREE.MeshStandardMaterial({
    color: 0xfff0dc,
    emissive: new THREE.Color(0xffd6a8),
    emissiveIntensity: 0.9,
    roughness: 0.28,
  });
  const addBackSconce = (x: number, y: number) => {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 16), goldMat);
    plate.rotation.x = Math.PI / 2;
    plate.position.set(x, y, -4.16);
    roomGroup.add(plate);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.14), goldMat);
    arm.position.set(x, y, -4.06);
    roomGroup.add(arm);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.045, 0.19, 12, 1, true), sconceGlassMat);
    cup.position.set(x, y + 0.12, -3.98);
    roomGroup.add(cup);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), sconceGlassMat);
    glow.position.set(x, y + 0.17, -3.98);
    roomGroup.add(glow);
  };
  addBackSconce(-3.72, 2.4);
  addBackSconce(0.95, 2.45);

  const leftPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 16), goldMat);
  leftPlate.rotation.z = Math.PI / 2;
  leftPlate.position.set(-4.97, 2.4, -2.55);
  roomGroup.add(leftPlate);
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.035), goldMat);
  leftArm.position.set(-4.87, 2.4, -2.55);
  roomGroup.add(leftArm);
  const leftCup = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.045, 0.19, 12, 1, true), sconceGlassMat);
  leftCup.position.set(-4.79, 2.52, -2.55);
  roomGroup.add(leftCup);

  // 3. Arched French Window with Barcelona Skyline & Sheer Curtains
  const windowGroup = new THREE.Group();
  windowGroup.position.set(3.2, 2.25, -4.12);

  const skyBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 2.2),
    new THREE.MeshBasicMaterial({ map: skylineTex })
  );
  skyBackdrop.position.z = 0.02;
  windowGroup.add(skyBackdrop);

  const frameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.35, 0.1), goldMat);
  frameLeft.position.x = -0.9;
  windowGroup.add(frameLeft);
  const frameRight = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.35, 0.1), goldMat);
  frameRight.position.x = 0.9;
  windowGroup.add(frameRight);
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.1), goldMat);
  frameTop.position.y = 1.15;
  windowGroup.add(frameTop);
  const frameBot = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.14), goldMat);
  frameBot.position.y = -1.12;
  windowGroup.add(frameBot);

  for (const side of [-1, 1]) {
    const curtain = new THREE.Mesh(
      curtainGeometry(0.68, 2.8),
      satinPinkMat
    );
    curtain.position.set(side * 1.02, -0.05, 0.19);
    windowGroup.add(curtain);
  }
  roomGroup.add(windowGroup);

  // 4. Sculpted 3D "MICHELLE" Chrome-Pink Marquee Plaque above the canopy bed
  const marqueeGroup = new THREE.Group();
  marqueeGroup.position.set(-0.2, 3.55, -4.08);
  const marqueeBorder = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.88, 0.08), goldMat);
  marqueeGroup.add(marqueeBorder);

  const marqueeFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.48, 0.78),
    new THREE.MeshBasicMaterial({ map: marqueeTex })
  );
  marqueeFace.position.z = 0.045;
  marqueeGroup.add(marqueeFace);
  marqueeMeshes.push(marqueeFace);
  roomGroup.add(marqueeGroup);

  // 5. Crystal Chandelier overhead
  const chandelier = new THREE.Group();
  chandelier.position.set(0, 4.3, -0.4);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 8), goldMat);
  chain.position.y = -0.22;
  chandelier.add(chain);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.025, 8, 28), goldMat);
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = -0.5;
  chandelier.add(ring1);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.065, 0),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(0xffd9ec),
        emissiveIntensity: 0.25,
        roughness: 0.06,
        metalness: 0.1,
        clearcoat: 1.0,
      })
    );
    gem.position.set(Math.cos(a) * 0.55, -0.62, Math.sin(a) * 0.55);
    chandelier.add(gem);
    chandelierGems.push(gem);
  }
  roomGroup.add(chandelier);

  // 6. Framed Editorial Portraits on Walls
  const photoConfigs = [
    { pos: [-2.7, 2.6, -4.13] as [number, number, number], title: 'MISS T', sub: 'SUPRANATIONAL 24', hex: '#d4af37' },
    { pos: [-4.93, 2.55, -0.2] as [number, number, number], rotY: Math.PI / 2, title: "I'M THE", sub: 'QUEEN · 2026', hex: '#e0218a' },
    { pos: [-4.93, 2.55, 1.3] as [number, number, number], rotY: Math.PI / 2, title: 'LA GATA', sub: 'PROD. BELENTANI', hex: '#9b1148' },
  ];
  for (const cfg of photoConfigs) {
    const frameGroup = new THREE.Group();
    frameGroup.position.set(...cfg.pos);
    if (cfg.rotY) frameGroup.rotation.y = cfg.rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.06), goldMat);
    frameGroup.add(frame);
    const tex = registerTex(createPhotoFrameTexture(cfg.title, cfg.sub, cfg.hex, anisotropy));
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.84),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    art.position.z = 0.035;
    frameGroup.add(art);
    roomGroup.add(frameGroup);
  }

  // ==================== INTERACTIVE HERO OBJECTS ====================

  // [A] Royal Canopy Bed & Day/Night Pillow ('bed-pillow')
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-0.2, 0, -3.15);
  addContactShadow(bedGroup, shadowTexture, 1.4);

  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.42, 1.95), wainscotMat);
  bedFrame.position.y = 0.21;
  bedFrame.castShadow = true;
  bedGroup.add(bedFrame);

  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.24, 1.82), satinPinkMat);
  mattress.position.y = 0.54;
  mattress.castShadow = true;
  bedGroup.add(mattress);

  const quiltedHeadboard = new THREE.Mesh(
    new THREE.BoxGeometry(2.46, 1.45, 0.16),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: velvetTex,
      roughness: 0.65,
    })
  );
  quiltedHeadboard.position.set(0, 1.05, -0.92);
  bedGroup.add(quiltedHeadboard);

  // Canopy Gold Posts + Silk Drapery Frame
  for (const px of [-1.18, 1.18]) {
    for (const pz of [-0.94, 0.94]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.55, 10), goldMat);
      post.position.set(px, 1.32, pz);
      bedGroup.add(post);
    }
    const sideSilk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.2, 10), satinPinkMat);
    sideSilk.position.set(px, 1.4, -0.82);
    bedGroup.add(sideSilk);
  }
  for (const barZ of [-0.94, 0.94]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 8), goldMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 2.58, barZ);
    bedGroup.add(bar);
  }

  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 0.42), pinkChromeMat);
  pillow.position.set(0, 0.74, -0.58);
  pillow.rotation.x = 0.22;
  bedGroup.add(pillow);

  tagInteractable(bedGroup, 'bed-pillow', interactables);
  objectGroups.set('bed-pillow', bedGroup);
  roomGroup.add(bedGroup);

  // [B] Suitcase ('suitcase') & Diary ('diary') beside bed
  const suitcaseGroup = new THREE.Group();
  suitcaseGroup.position.set(-2.55, 0, -3.1);
  addContactShadow(suitcaseGroup, shadowTexture, 0.55);
  const caseBody = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.54, 0.46), satinPinkMat);
  caseBody.position.y = 0.27;
  caseBody.castShadow = true;
  suitcaseGroup.add(caseBody);
  const caseBand = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.48), goldMat);
  caseBand.position.y = 0.36;
  suitcaseGroup.add(caseBand);
  const caseHandle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 16, Math.PI), goldMat);
  caseHandle.position.y = 0.54;
  suitcaseGroup.add(caseHandle);
  tagInteractable(suitcaseGroup, 'suitcase', interactables);
  objectGroups.set('suitcase', suitcaseGroup);
  roomGroup.add(suitcaseGroup);

  const diaryGroup = new THREE.Group();
  diaryGroup.position.set(-1.75, 0.7, -2.55);
  const diaryCover = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.5), velvetPinkMat);
  diaryCover.castShadow = true;
  diaryGroup.add(diaryCover);
  const diaryClasp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.12), goldMat);
  diaryClasp.position.x = 0.18;
  diaryGroup.add(diaryClasp);
  tagInteractable(diaryGroup, 'diary', interactables);
  objectGroups.set('diary', diaryGroup);
  roomGroup.add(diaryGroup);

  // [C] Music Table + Y2K Translucent Pink CD Player + Hinged CD Jewel Case + Holographic Shader Disc
  const musicTable = new THREE.Group();
  musicTable.position.set(-3.35, 0, 0.55);
  addContactShadow(musicTable, shadowTexture, 0.72);
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.06, 28), wainscotMat);
  tableTop.position.y = 0.78;
  tableTop.castShadow = true;
  musicTable.add(tableTop);
  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.28, 0.76, 16), goldMat);
  tableLeg.position.y = 0.38;
  musicTable.add(tableLeg);
  roomGroup.add(musicTable);

  // Y2K CD Player
  const playerGroup = new THREE.Group();
  playerGroup.position.set(-3.42, 0.82, 0.32);
  const playerBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.18, 0.42),
    new THREE.MeshPhysicalMaterial({
      color: 0xc24586,
      roughness: 0.24,
      metalness: 0.15,
      transparent: true,
      opacity: 0.85,
      clearcoat: 1.0,
    })
  );
  playerBase.position.y = 0.09;
  playerBase.castShadow = true;
  playerGroup.add(playerBase);

  for (const side of [-1, 1]) {
    const speaker = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16), goldMat);
    speaker.rotation.x = Math.PI / 2;
    speaker.position.set(side * 0.2, 0.1, 0.21);
    playerGroup.add(speaker);
  }
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 24), glassMat);
  lid.position.set(0, 0.19, 0);
  playerGroup.add(lid);

  tagInteractable(playerGroup, 'cd-player', interactables);
  objectGroups.set('cd-player', playerGroup);
  roomGroup.add(playerGroup);

  // La Gata Coqueta Hinged Jewel Case + Custom Holographic Shader Disc
  const cdGroup = new THREE.Group();
  cdGroup.position.set(-3.35, 0.82, 0.94);

  const jewelTray = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.025, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x24081a, roughness: 0.3 })
  );
  jewelTray.position.y = 0.0125;
  cdGroup.add(jewelTray);

  // Hinged Transparent Lid Group pivoted at back (-0.17)
  const cdJewelLid = new THREE.Group();
  cdJewelLid.position.set(0, 0.025, -0.17);
  const lidGlass = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.018, 0.34), glassMat);
  lidGlass.position.set(0, 0.009, 0.17);
  cdJewelLid.add(lidGlass);
  const cdCoverMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.33, 0.31),
    new THREE.MeshBasicMaterial({ map: cdLaGataTex })
  );
  cdCoverMesh.rotation.x = -Math.PI / 2;
  cdCoverMesh.position.set(0, 0.019, 0.17);
  cdJewelLid.add(cdCoverMesh);
  cdGroup.add(cdJewelLid);

  // Holographic Iridescent Disc (custom GLSL shader)
  const spinningDisc = new THREE.Group();
  spinningDisc.position.set(0, 0.18, -0.02);
  const holoDiscMat = createHolographicDiscMaterial();
  const discMesh = new THREE.Mesh(new THREE.RingGeometry(0.035, 0.155, 36), holoDiscMat);
  discMesh.rotation.x = -Math.PI / 3;
  spinningDisc.add(discMesh);
  cdGroup.add(spinningDisc);

  // Adjacent standing Golden CD plaque for "I'm the Queen"
  const queenCdStand = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.28),
    new THREE.MeshBasicMaterial({ map: cdQueenTex })
  );
  queenCdStand.position.set(-0.42, 0.16, -0.08);
  queenCdStand.rotation.y = 0.45;
  cdGroup.add(queenCdStand);

  tagInteractable(cdGroup, 'cd-gata-coqueta', interactables);
  objectGroups.set('cd-gata-coqueta', cdGroup);
  roomGroup.add(cdGroup);

  // Pearl Cat Figurine ("La Gata Coqueta")
  const catGroup = new THREE.Group();
  catGroup.position.set(-3.0, 0.82, 0.18);
  const catBody = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 14), satinPinkMat);
  catBody.position.y = 0.1;
  catGroup.add(catBody);
  const catHead = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), satinPinkMat);
  catHead.position.y = 0.22;
  catGroup.add(catHead);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.06, 6), goldMat);
    ear.position.set(side * 0.04, 0.28, 0);
    catGroup.add(ear);
  }
  tagInteractable(catGroup, 'cat-figurine', interactables);
  objectGroups.set('cat-figurine', catGroup);
  roomGroup.add(catGroup);

  // [D] Haute Couture Wardrobe Closet ('wardrobe')
  const wardrobeGroup = new THREE.Group();
  wardrobeGroup.position.set(-4.05, 0, -2.0);
  wardrobeGroup.rotation.y = Math.PI / 5;
  addContactShadow(wardrobeGroup, shadowTexture, 1.15);

  const closetBack = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.75, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x4d1f39, roughness: 0.8 }));
  closetBack.receiveShadow = true;
  closetBack.position.set(0, 1.375, -0.35);
  closetBack.castShadow = true;
  wardrobeGroup.add(closetBack);

  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.75, 0.72), wainscotMat);
    pillar.position.set(side * 0.82, 1.375, -0.05);
    wardrobeGroup.add(pillar);
  }
  const topCrown = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.16, 0.8), goldMat);
  topCrown.position.set(0, 2.8, -0.05);
  wardrobeGroup.add(topCrown);

  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 10), goldMat);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, 2.35, -0.05);
  wardrobeGroup.add(rail);

  const gownColors = [0xb0346f, 0xb9924a, 0xd9a7be, 0x6e1c45];
  gownColors.forEach((hex, idx) => {
    const xPos = -0.48 + idx * 0.32;
    const gownMat = new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.4, sheen: 0.7 });

    const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 6), goldMat);
    hook.position.set(xPos, 2.28, -0.05);
    wardrobeGroup.add(hook);

    const hangerBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.04), goldMat);
    hangerBar.position.set(xPos, 2.21, -0.05);
    wardrobeGroup.add(hangerBar);

    const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.051, 0.34, 24), gownMat);
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.032, 24), goldMat);
    sash.position.set(xPos, 1.855, -0.05);
    wardrobeGroup.add(sash);
    bodice.position.set(xPos, 2.02, -0.05);
    bodice.scale.set(1, 1, 0.58);
    wardrobeGroup.add(bodice);

    const skirt = new THREE.Mesh(gownGeometry(false), gownMat);
    skirt.position.set(xPos, 0.87, -0.05);
    skirt.scale.set(0.29, 1, 0.22);
    skirt.castShadow = true;
    wardrobeGroup.add(skirt);
  });

  tagInteractable(wardrobeGroup, 'wardrobe', interactables);
  objectGroups.set('wardrobe', wardrobeGroup);
  roomGroup.add(wardrobeGroup);

  // [E] Beauty Lab Vanity ('vanity')
  const vanityGroup = new THREE.Group();
  vanityGroup.position.set(3.6, 0, -1.75);
  vanityGroup.rotation.y = -Math.PI / 5;
  addContactShadow(vanityGroup, shadowTexture, 0.9);

  const vanityDesk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.72), wainscotMat);
  vanityDesk.position.y = 0.82;
  vanityDesk.castShadow = true;
  vanityGroup.add(vanityDesk);
  for (const lx of [-0.62, 0.62]) {
    for (const lz of [-0.26, 0.26]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.76, 8), goldMat);
      leg.position.set(lx, 0.38, lz);
      vanityGroup.add(leg);
    }
  }
  const vanityMirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.98, 0.08), goldMat);
  vanityMirrorFrame.position.set(0, 1.38, -0.25);
  vanityGroup.add(vanityMirrorFrame);

  // Hollywood Vanity Bulbs along frame
  for (let b = -2; b <= 2; b++) {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfff4d2,
        emissive: new THREE.Color(0xffe7a8),
        emissiveIntensity: 0.55,
      })
    );
    bulb.position.set(b * 0.22, 1.82, -0.2);
    vanityGroup.add(bulb);
  }

  const vanityMirrorGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 0.84),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: studioMirrorTex,
      metalness: 0.55,
      roughness: 0.1,
      clearcoat: 1.0,
    })
  );
  vanityMirrorGlass.position.set(0, 1.38, -0.2);
  vanityGroup.add(vanityMirrorGlass);

  // Pearl organizer tray under beauty props
  const pearlTray = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.016, 0.18),
    new THREE.MeshPhysicalMaterial({
      color: 0xe8d9e0,
      roughness: 0.22,
      metalness: 0.1,
      clearcoat: 0.7,
      sheen: 0.3,
    })
  );
  pearlTray.position.set(-0.26, 0.898, 0.14);
  vanityGroup.add(pearlTray);

  for (let i = 0; i < 4; i++) {
    const lip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.12, 10),
      i % 2 === 0 ? pinkChromeMat : goldMat
    );
    lip.position.set(-0.37 + i * 0.075, 0.96, 0.14);
    vanityGroup.add(lip);
  }

  // Gold brush cup holding 3 makeup brushes
  const brushCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.032, 0.1, 14),
    goldMat
  );
  brushCup.position.set(0.14, 0.94, 0.12);
  vanityGroup.add(brushCup);

  const brushOffsets: [number, number, number][] = [
    [-0.012, 0.01, 0.14],
    [0.01, -0.008, -0.12],
    [0.004, 0.012, 0.06],
  ];
  for (const [bx, bz, tilt] of brushOffsets) {
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.005, 0.13, 8),
      goldMat
    );
    handle.position.set(0.14 + bx, 1.02, 0.12 + bz);
    handle.rotation.z = tilt;
    vanityGroup.add(handle);

    const bristle = new THREE.Mesh(
      new THREE.SphereGeometry(0.016, 10, 8),
      satinPinkMat
    );
    bristle.scale.set(1, 1.35, 1);
    bristle.position.set(0.14 + bx - Math.sin(tilt) * 0.07, 1.09, 0.12 + bz);
    vanityGroup.add(bristle);
  }

  // Open Couture Eyeshadow Palette with pastel pans
  const paletteBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.016, 0.11),
    pinkChromeMat
  );
  paletteBase.position.set(0.02, 0.898, 0.24);
  vanityGroup.add(paletteBase);

  const paletteLid = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.012, 0.105),
    goldMat
  );
  paletteLid.position.set(0.02, 0.952, 0.188);
  paletteLid.rotation.x = -1.15;
  vanityGroup.add(paletteLid);

  const panColors = [0xf6c3db, 0xd4af37, 0xe0218a, 0xfff4d2, 0xc084fc, 0x9b1148];
  panColors.forEach((hex, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const pan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.006, 10),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35 })
    );
    pan.position.set(-0.03 + col * 0.05, 0.909, 0.215 + row * 0.048);
    vanityGroup.add(pan);
  });

  const perfume = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.09, 0),
    new THREE.MeshPhysicalMaterial({ color: PALETTE.crystal, roughness: 0.1, clearcoat: 1, envMapIntensity: 1.2 })
  );
  perfume.position.set(0.38, 0.98, 0.12);
  vanityGroup.add(perfume);

  tagInteractable(vanityGroup, 'vanity', interactables);
  objectGroups.set('vanity', vanityGroup);
  roomGroup.add(vanityGroup);

  // [F] 360 Runway Mirror Arch ('mirror') behind pedestal (Real Reflector on GPU!)
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(0, 0, -1.45);
  mirrorGroup.rotation.y = 0.145;
  const archBase = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 0.24), goldMat);
  archBase.position.y = 0.07;
  mirrorGroup.add(archBase);
  addMirrorFrame(mirrorGroup, goldMat, registerTex(createRadialGlowTexture()));

  let archGlass: THREE.Mesh;
  if (useRealReflector) {
    const reflector = new Reflector(mirrorPane(), {
      clipBias: 0.003,
      textureWidth: mirrorSize,
      textureHeight: mirrorSize,
      multisample: 0,
      color: 0xc9b8c0,
    });
    archGlass = reflector;
  } else {
    archGlass = new THREE.Mesh(
      mirrorPane(),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: studioMirrorTex,
        metalness: 0.35,
        roughness: 0.08,
        clearcoat: 1.0,
      })
    );
  }
  archGlass.position.z = 0.05;
  mirrorGroup.add(archGlass);

  tagInteractable(mirrorGroup, 'mirror', interactables);
  objectGroups.set('mirror', mirrorGroup);
  roomGroup.add(mirrorGroup);

  // [F2] Boutique Floating Wig Shelves & Illuminated Translucent Shoe Pedestals (Image 1 inspired)
  const boutiqueDisplayGroup = new THREE.Group();
  boutiqueDisplayGroup.position.set(1.62, 0, -1.42);
  boutiqueDisplayGroup.rotation.y = -0.26;
  addContactShadow(boutiqueDisplayGroup, shadowTexture, 0.88);

  const displayBackPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 2.28, 0.06),
    new THREE.MeshPhysicalMaterial({
      map: registerTex(createShelfLining(anisotropy)),
      emissive: new THREE.Color(0x331523),
      roughness: 0.5,
      metalness: 0.15,
      clearcoat: 0.4,
    })
  );
  displayBackPanel.material.emissiveMap = displayBackPanel.material.map;
  displayBackPanel.position.set(0, 1.18, -0.18);
  boutiqueDisplayGroup.add(displayBackPanel);

  const displayTrim = new THREE.Mesh(new THREE.BoxGeometry(1.58, 2.34, 0.04), goldMat);
  displayTrim.position.set(0, 1.18, -0.2);
  boutiqueDisplayGroup.add(displayTrim);

  // Two Illuminated Floating Wig Shelves + 4 Sculpted Mannequin Hair Busts
  const shelfY = [1.85, 1.28];
  const wigPalette = [
    [0xdfb04c, 0xf6dc8c], // Signature Blonde Waves
    [0xf472b6, 0xffcbe6], // Rose Couture
    [0xc9933b, 0xf7df92], // Honey Blonde
    [0xfff5d1, 0xe8b86d], // Platinum Pearl
  ];
  shelfY.forEach((sy, sIdx) => {
    const shelf = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.05, 0.34),
      new THREE.MeshPhysicalMaterial({
        color: 0xd9bfd0,
        emissive: new THREE.Color(0xc06a95),
        emissiveIntensity: 0.08,
        roughness: 0.2,
        transparent: true,
        opacity: 0.86,
      })
    );
    shelf.position.set(0, sy, -0.02);
    boutiqueDisplayGroup.add(shelf);
    const railLight = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.012, 0.016),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffdb9f).multiplyScalar(1.4) }));
    railLight.position.set(0, sy - 0.02, 0.15);
    boutiqueDisplayGroup.add(railLight);

    for (let w = 0; w < 4; w++) {
      const wx = -0.46 + w * 0.31;
      const [hairMain] = wigPalette[(w + sIdx) % wigPalette.length];
      const bustMat = new THREE.MeshStandardMaterial({ color: 0xd9c4d0, roughness: 0.5 });
      const wigMat = new THREE.MeshPhysicalMaterial({
        color: hairMain,
        roughness: 0.34,
        sheen: 0.6,
      });

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.042, 0.14, 10), bustMat);
      neck.position.set(wx, sy + 0.09, 0.01);
      boutiqueDisplayGroup.add(neck);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), bustMat);
      head.scale.set(0.9, 1.12, 0.95);
      head.position.set(wx, sy + 0.21, 0.01);
      boutiqueDisplayGroup.add(head);

      const wigCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
        wigMat
      );
      wigCap.position.set(wx, sy + 0.22, 0.005);
      wigCap.rotation.x = -0.2;
      boutiqueDisplayGroup.add(wigCap);

      const wigFall = new THREE.Mesh(new THREE.SphereGeometry(0.073, 16, 12), wigMat);
      wigFall.scale.set(1.03, 1.45 + w * 0.17, 0.7);
      wigFall.position.set(wx, sy + 0.16, -0.037);
      boutiqueDisplayGroup.add(wigFall);
    }
  });

  // Illuminated Translucent Circular Shoe Pedestals with Designer Heel Pairs
  const shoeColors = [0xa8326e, 0xb9924a, 0xe8dbe2, 0x220c1b];
  for (let p = 0; p < 4; p++) {
    const px = -0.48 + p * 0.32;
    const pz = p % 2 === 0 ? 0.14 : 0.02;
    const pedHeight = p % 2 === 0 ? 0.32 : 0.56;

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.15, pedHeight, 20),
      new THREE.MeshPhysicalMaterial({
        color: 0xffeef8,
        emissive: new THREE.Color(0xff9ad2),
        emissiveIntensity: 0.24,
        roughness: 0.14,
        transparent: true,
        opacity: 0.65,
      })
    );
    pedestal.position.set(px, pedHeight * 0.5 + 0.02, pz);
    boutiqueDisplayGroup.add(pedestal);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.012, 8, 22), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(px, pedHeight + 0.025, pz);
    boutiqueDisplayGroup.add(rim);

    const shoeMat = new THREE.MeshPhysicalMaterial({
      color: shoeColors[p],
      roughness: 0.18,
      metalness: p === 1 ? 0.85 : 0.25,
      clearcoat: 1.0,
    });
    for (const sSide of [-0.042, 0.042]) {
      const vamp = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.028, 0.1), shoeMat);
      vamp.position.set(px + sSide, pedHeight + 0.055, pz + 0.01);
      vamp.rotation.x = 0.22;
      boutiqueDisplayGroup.add(vamp);

      const spike = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.004, 0.075, 6), shoeMat);
      spike.position.set(px + sSide, pedHeight + 0.05, pz - 0.032);
      boutiqueDisplayGroup.add(spike);
    }
  }

  tagInteractable(boutiqueDisplayGroup, 'wardrobe', interactables);
  roomGroup.add(boutiqueDisplayGroup);

  // [G] Crown Museum Vitrine ('crown-vitrine') + Roses ('roses')
  const crownVitrine = new THREE.Group();
  crownVitrine.position.set(3.35, 0, 0.7);
  addContactShadow(crownVitrine, shadowTexture, 0.65);

  const vitrineBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.98, 20), wainscotMat);
  vitrineBase.position.y = 0.49;
  vitrineBase.castShadow = true;
  crownVitrine.add(vitrineBase);
  const vitrineTopRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 8, 24), goldMat);
  vitrineTopRim.rotation.x = Math.PI / 2;
  vitrineTopRim.position.y = 0.98;
  crownVitrine.add(vitrineTopRim);

  for (let c = -1; c <= 1; c++) {
    const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.014, 8, 16), goldMat);
    crownBand.rotation.x = Math.PI / 2;
    crownBand.position.set(c * 0.22, 1.06 + (c === 0 ? 0.14 : 0), c === 0 ? 0 : 0.06);
    crownVitrine.add(crownBand);
    const crownPeak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 6), goldMat);
    crownPeak.position.set(c * 0.22, 1.13 + (c === 0 ? 0.14 : 0), c === 0 ? 0 : 0.06);
    crownVitrine.add(crownPeak);
  }
  const glassDome = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.62, 20), glassMat);
  glassDome.position.y = 1.3;
  crownVitrine.add(glassDome);

  tagInteractable(crownVitrine, 'crown-vitrine', interactables);
  objectGroups.set('crown-vitrine', crownVitrine);
  roomGroup.add(crownVitrine);

  const rosesGroup = new THREE.Group();
  rosesGroup.position.set(3.18, 0, 1.45);
  addContactShadow(rosesGroup, shadowTexture, 0.35);
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.48, 14), goldMat);
  vase.position.y = 0.24;
  rosesGroup.add(vase);
  for (let r = 0; r < 6; r++) {
    const angle = (r / 6) * Math.PI * 2;
    const rose = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), velvetPinkMat);
    rose.position.set(Math.cos(angle) * 0.08, 0.56 + (r % 2) * 0.05, Math.sin(angle) * 0.08);
    rosesGroup.add(rose);
  }
  tagInteractable(rosesGroup, 'roses', interactables);
  objectGroups.set('roses', rosesGroup);
  roomGroup.add(rosesGroup);

  // [H] Miau Events Desk, Pink Laptop ('laptop-miau') & Pink Phone ('pink-phone')
  const deskGroup = new THREE.Group();
  deskGroup.position.set(3.7, 0, -0.35);
  deskGroup.rotation.y = -Math.PI / 2.3;
  addContactShadow(deskGroup, shadowTexture, 0.72);
  const miauDesk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.58), wainscotMat);
  miauDesk.position.y = 0.76;
  deskGroup.add(miauDesk);
  for (const sx of [-0.45, 0.45]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.46), goldMat);
    leg.position.set(sx, 0.37, 0);
    deskGroup.add(leg);
  }
  roomGroup.add(deskGroup);

  const laptopGroup = new THREE.Group();
  laptopGroup.position.set(3.7, 0.81, -0.35);
  laptopGroup.rotation.y = -Math.PI / 2.3;
  const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.3), pinkChromeMat);
  laptopGroup.add(lapBase);
  const lapScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.28, 0.02),
    new THREE.MeshStandardMaterial({
      color: 0x240b19,
      emissive: new THREE.Color(0xe0218a),
      emissiveIntensity: 0.28,
      roughness: 0.2,
    })
  );
  lapScreen.position.set(0, 0.14, -0.14);
  lapScreen.rotation.x = -0.18;
  laptopGroup.add(lapScreen);
  tagInteractable(laptopGroup, 'laptop-miau', interactables);
  objectGroups.set('laptop-miau', laptopGroup);
  roomGroup.add(laptopGroup);

  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(3.55, 0.82, 0.05);
  phoneGroup.rotation.y = -Math.PI / 3;
  const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.18), pinkChromeMat);
  phoneGroup.add(phoneBody);
  const phoneScreen = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.01, 0.13), goldMat);
  phoneScreen.position.y = 0.015;
  phoneGroup.add(phoneScreen);
  tagInteractable(phoneGroup, 'pink-phone', interactables);
  objectGroups.set('pink-phone', phoneGroup);
  roomGroup.add(phoneGroup);

  // [I] Retro Pink CRT TV ('tv-reinas') & Cinema Clapperboard ('clapperboard')
  // Positioned cleanly in South-East Studio Corner so Catwalk Center stays completely clear!
  const tvGroup = new THREE.Group();
  tvGroup.position.set(3.35, 0, 2.35);
  tvGroup.rotation.y = -Math.PI * 0.72;
  addContactShadow(tvGroup, shadowTexture, 0.72);

  const tvStand = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 0.56), wainscotMat);
  tvStand.position.y = 0.225;
  tvGroup.add(tvStand);
  const tvCabinet = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.68, 0.48), satinPinkMat);
  tvCabinet.position.y = 0.79;
  tvCabinet.castShadow = true;
  tvGroup.add(tvCabinet);
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.52),
    new THREE.MeshBasicMaterial({ map: tvTex })
  );
  tvScreen.position.set(0, 0.79, 0.246);
  tvGroup.add(tvScreen);
  for (const side of [-1, 1]) {
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 6), goldMat);
    antenna.position.set(side * 0.14, 1.26, 0);
    antenna.rotation.z = -side * 0.42;
    tvGroup.add(antenna);
  }
  tagInteractable(tvGroup, 'tv-reinas', interactables);
  objectGroups.set('tv-reinas', tvGroup);
  roomGroup.add(tvGroup);

  const clapGroup = new THREE.Group();
  clapGroup.position.set(2.45, 0, 2.5);
  clapGroup.rotation.y = -Math.PI * 0.8;
  addContactShadow(clapGroup, shadowTexture, 0.32);
  const clapBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.34, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x1a0b14, roughness: 0.4 })
  );
  clapBoard.position.y = 0.17;
  clapGroup.add(clapBoard);
  const clapStick = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.05), goldMat);
  clapStick.position.set(0, 0.37, 0);
  clapStick.rotation.z = 0.2;
  clapGroup.add(clapStick);
  tagInteractable(clapGroup, 'clapperboard', interactables);
  objectGroups.set('clapperboard', clapGroup);
  roomGroup.add(clapGroup);

  // [J] Golden Vedette Microphone on Stand ('microphone')
  const micGroup = new THREE.Group();
  micGroup.position.set(-2.35, 0, 1.9);
  addContactShadow(micGroup, shadowTexture, 0.32);
  const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 18), goldMat);
  micBase.position.y = 0.02;
  micGroup.add(micBase);
  const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.32, 10), goldMat);
  micPole.position.y = 0.68;
  micGroup.add(micPole);
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), pinkChromeMat);
  micHead.position.y = 1.38;
  micGroup.add(micHead);
  tagInteractable(micGroup, 'microphone', interactables);
  objectGroups.set('microphone', micGroup);
  roomGroup.add(micGroup);

  // Stage Spotlight Pillars (reactive to music)
  for (const sx of [-1.75, 1.75]) {
    const spotHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.11, 0.22, 12),
      new THREE.MeshStandardMaterial({
        color: 0xe0218a,
        emissive: new THREE.Color(0xe0218a),
        emissiveIntensity: 0.4,
        roughness: 0.2,
      })
    );
    spotHousing.position.set(sx, 3.8, -0.2);
    spotHousing.lookAt(0, 1.0, -0.4);
    roomGroup.add(spotHousing);
    stageSpotMeshes.push(spotHousing);
  }

  // Interactive Hover Glow Halo Ring (snaps under hovered 3D object)
  const hoverHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.58, 32),
    new THREE.MeshBasicMaterial({
      color: 0xff85c8,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  hoverHalo.rotation.x = -Math.PI / 2;
  hoverHalo.visible = false;
  roomGroup.add(hoverHalo);

  // Motas de champán muy discretas: sólo un toque, no confeti.
  const glitterCount = 70;
  const glitterPos = new Float32Array(glitterCount * 3);
  const glitterPhase = new Float32Array(glitterCount);
  const glitterScale = new Float32Array(glitterCount);
  const glitterColors = new Float32Array(glitterCount * 3);
  const cPink = new THREE.Color(0xff74be);
  const cGold = new THREE.Color(0xf7e7ce);
  const cWhite = new THREE.Color(0xffffff);

  for (let i = 0; i < glitterCount; i++) {
    glitterPos[i * 3] = -4.5 + Math.random() * 15.2;
    glitterPos[i * 3 + 1] = 0.35 + Math.random() * 4.8;
    glitterPos[i * 3 + 2] = -4.0 + Math.random() * 11.8;
    glitterPhase[i] = Math.random() * Math.PI * 2;
    glitterScale[i] = 0.45 + Math.random() * 0.55;
    const chosen = i % 3 === 0 ? cGold : i % 2 === 0 ? cPink : cWhite;
    glitterColors[i * 3] = chosen.r;
    glitterColors[i * 3 + 1] = chosen.g;
    glitterColors[i * 3 + 2] = chosen.b;
  }

  const glitterGeo = new THREE.BufferGeometry();
  glitterGeo.setAttribute('position', new THREE.BufferAttribute(glitterPos, 3));
  glitterGeo.setAttribute('aPhase', new THREE.BufferAttribute(glitterPhase, 1));
  glitterGeo.setAttribute('aScale', new THREE.BufferAttribute(glitterScale, 1));
  glitterGeo.setAttribute('aColor', new THREE.BufferAttribute(glitterColors, 3));

  const sparkleMat = createSparklePointsMaterial();
  sparkleMat.uniforms.uPixelRatio.value = pixelRatio;
  const glitterPoints = new THREE.Points(glitterGeo, sparkleMat);
  glitterPoints.frustumCulled = false;
  roomGroup.add(glitterPoints);

  // Compose Multi-Wing Mansion Extensions
  const wings = buildMansionWings(anisotropy, interactables, objectGroups, {
    goldMat,
    wainscotMat,
    wallMat,
    satinPinkMat,
    velvetPinkMat,
    pinkChromeMat,
    glassMat,
  });
  roomGroup.add(wings.wingsGroup);

  const dispose = () => {
    if (archGlass instanceof Reflector) archGlass.getRenderTarget().dispose();
    wings.dispose();
    disposableTextures.forEach((t) => t.dispose());
    roomGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        if (obj instanceof THREE.InstancedMesh) obj.dispose();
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
    roomGroup,
    interactables,
    objectGroups,
    spinningDisc,
    cdJewelLid,
    cdCoverMesh,
    holoDiscMat,
    chandelierGems,
    stageSpotMeshes,
    marqueeMeshes,
    glitterPoints,
    sparkleMat,
    glitterMaterials,
    hoverHalo,
    wings,
    setMirrorSize: size => {
      if (archGlass instanceof Reflector) archGlass.getRenderTarget().setSize(size, size);
    },
    dispose,
  };
}
