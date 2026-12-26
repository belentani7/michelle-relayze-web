import { defaultQuality, QUALITY_KEY, renderRatio, type Quality } from './graphics';
import gsap from 'gsap';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { FXAAPass } from 'three/addons/postprocessing/FXAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { synthEngine, type SynthTrackId } from '../audio/synthEngine';
import { CAMERA_PRESETS, DEFAULT_DOG_STYLE, ROOM_OBJECTS } from '../content/manifest';
import { getElevatorFloorY } from '../game/rules';
import type {
  CameraPresetId,
  DogStyleState,
  LightingMood,
  MansionWingId,
  MichelleLookState,
  RoomObjectId,
} from '../types/queenhouse';
import { GlamCompanionDog } from './companionDog';
import { createStudioEnvironmentScene } from './studioEnvironment';
import { type AvatarAnimationMode, MichelleDollAvatar } from './michelleAvatar';
import { type BuiltRoom, buildMichelleRoom } from './roomBuilder';
import { type GlitterUniformHandle, OpticalLiquidChromaticShader } from './shaders';
import {
  createCDCoverTexture,
  createContactShadowTexture,
  createHairStrandTexture,
  createRadialGlowTexture,
  createSatinWeaveBumpTexture,
  createSoftBlushTexture,
} from './textures';

export interface StageCallbacks {
  onHoverObject: (id: RoomObjectId | null) => void;
  onSelectObject: (id: RoomObjectId) => void;
  onTourInterrupted?: () => void;
}

const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _tourPos = new THREE.Vector3();
const _tourLook = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _hipWorldPos = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererName = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
  } catch {
    return true;
  }
}

export class QueenStage {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private raycaster = new THREE.Raycaster();
  private startMs = performance.now();
  private lastTickMs = performance.now();

  private readonly mobile = matchMedia('(pointer:coarse), (max-width:760px)').matches;
  private readonly softMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private footlights?: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;

  private quality: Quality;
  private baseSpotIntensity = 0;
  private readonly baseSpotColor = new THREE.Color();

  public getQuality() {
    return this.quality;
  }

  public setQuality(quality: Quality) {
    this.quality = quality;
    try { localStorage.setItem(QUALITY_KEY, quality); } catch { /* Session only */ }
    this.slowFrameStreak = this.fastFrameStreak = this.qualityCooldownMs = 0;
    this.builtRoom.setMirrorSize(this.mirrorSize());
    this.handleResize();
  }

  private mirrorSize() {
    return this.quality === 'max' ? (this.mobile ? 768 : 1024) : 512;
  }

  private resolution(width: number, height: number) {
    return renderRatio({ width, height, dpr: window.devicePixelRatio || 1,
      maxSize: this.renderer.capabilities.maxTextureSize,
      mobile: this.mobile, software: this.isSoftwareGl, quality: this.quality });
  }

  private isSoftwareGl: boolean;
  private isDisposed = false;
  private isPaused = false;
  private isHidden = false;

  private qualityCooldownMs = 0;
  private slowFrameStreak = 0;
  private fastFrameStreak = 0;
  private readonly onVisibilityChange = () => {
    this.isHidden = document.hidden;
    if (!this.isHidden) this.lastTickMs = performance.now();
  };
  private frameId = 0;
  private resizeObserver: ResizeObserver;
  private lastHoverCheck = 0;

  private builtRoom: BuiltRoom;
  private avatar: MichelleDollAvatar;
  private companionDog: GlamCompanionDog;
  private callbacks: StageCallbacks;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private stageSpotLight: THREE.SpotLight;
  private browLight: THREE.PointLight;
  private activeWing: MansionWingId = 'bedroom';
  private lightTween = { t: 1 };
  private lightFrom = {
    hemiI: 0.4,
    keyI: 0.8,
    rimI: 0.45,
    fillI: 0.3,
    spotI: 0.7,
    browI: 0.6,
    exposure: 1.0,
    fog: 0.017,
    hemiHex: 0xf2e6ec,
    keyHex: 0xfff3e2,
    rimHex: 0xd9a7be,
    fillHex: 0xd8e4f2,
    bgHex: 0x1e0a17,
  };
  private envMapTex: THREE.Texture;
  private shadowTex: THREE.Texture;
  private avatarSatinTex: THREE.Texture;
  private avatarHairTex: THREE.Texture;
  private avatarBlushTex: THREE.Texture;
  private perfumeGlowTex: THREE.Texture;

  private activeMood: LightingMood = 'daylight';
  private avatarMode: AvatarAnimationMode = 'idle';
  private isMusicPlaying = false;
  private isCdHighlighted = false;
  private isCameraGliding = false;
  private isCinematicTour = false;
  private tourProgress = 0;
  private tourPosCurve: THREE.CatmullRomCurve3;
  private tourLookCurve: THREE.CatmullRomCurve3;

  private doorsOpenProgress = 0;
  private doorsOpenTarget = 0;
  private doorAnimState = { open: 0 };
  private elevatorTargetY = 0.08;
  private cdLidProgress = 0;
  private hoveredObjectId: RoomObjectId | null = null;
  private pointerRippleStrength = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private flashBurstTimer = 0;

  private perfumePoints: THREE.Points;
  private perfumePos: Float32Array;
  private perfumeVel: Float32Array;
  private perfumeLife = 0;

  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private opticalPass: ShaderPass | null = null;

  private cdTextures: Record<SynthTrackId, THREE.CanvasTexture>;

  constructor(
    container: HTMLElement,
    initialLook: MichelleLookState,
    startOpen: boolean,
    callbacks: StageCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();
    let saved: string | null = null;
    try { saved = localStorage.getItem(QUALITY_KEY); } catch { /* Private browsing */ }
    this.quality = defaultQuality(saved, this.mobile, this.isSoftwareGl);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    const canCompose = !this.isSoftwareGl && (this.renderer.extensions.has('EXT_color_buffer_float')
      || this.renderer.extensions.has('EXT_color_buffer_half_float'));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Neutral conserva el rosa saturado y evita el viraje a amarillo/blanco de ACES.
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    const pixelRatio = this.resolution(container.clientWidth,container.clientHeight);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Scene & Horizon Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1e0a17);
    this.scene.fog = new THREE.FogExp2(0x1e0a17, 0.013);

    // Entorno de estudio horneado una sola vez (softbox, tira cenital, acento rosa y flag oscuro).
    const studioEnv = createStudioEnvironmentScene();
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envMapTex = pmremGenerator.fromScene(studioEnv.scene, 0.035, 0.1, 100).texture;
    studioEnv.dispose();
    this.scene.environment = this.envMapTex;
    this.scene.environmentIntensity = 1.12;
    pmremGenerator.dispose();

    // Camera & Initial Box or Overview Framing
    const aspect = width / height;
    this.camera = new THREE.PerspectiveCamera(aspect < 0.95 ? 56 : 40, aspect, 0.1, 95);
    const initialPreset = startOpen ? CAMERA_PRESETS.overview : CAMERA_PRESETS['box-intro'];
    this.camera.position.set(...initialPreset.position);

    this.doorsOpenProgress = startOpen ? 1 : 0;
    this.doorsOpenTarget = startOpen ? 1 : 0;

    // Controls covering full multi-wing mansion
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...initialPreset.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 0.65;
    this.controls.maxDistance = 22.0;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.minPolarAngle = 0.18;
    this.controls.minAzimuthAngle = -Math.PI * 0.62;
    this.controls.maxAzimuthAngle = Math.PI * 0.72;
    this.controls.addEventListener('start', () => {
      this.isCameraGliding = false;
      if (this.isCinematicTour) {
        this.isCinematicTour = false;
        this.callbacks.onTourInterrupted?.();
      }
    });

    // Cinematic Spline Tour across all 4 Mansion Wings
    this.tourPosCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.0, 2.5, 8.8),
        new THREE.Vector3(-4.2, 3.0, 4.6),
        new THREE.Vector3(-1.4, 3.3, 3.4),
        new THREE.Vector3(4.5, 3.8, 3.8),
        new THREE.Vector3(11.6, 6.2, 6.2),
        new THREE.Vector3(11.4, 3.6, 7.6),
        new THREE.Vector3(8.2, 5.8, 10.6),
      ],
      true
    );
    this.tourLookCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.0, 1.4, 1.5),
        new THREE.Vector3(-3.35, 1.2, 0.4),
        new THREE.Vector3(-1.0, 1.6, -2.2),
        new THREE.Vector3(3.4, 1.4, -0.2),
        new THREE.Vector3(7.9, 3.1, -0.6),
        new THREE.Vector3(7.6, 1.8, -1.2),
        new THREE.Vector3(1.5, 1.6, 0.4),
      ],
      true
    );

    // Rig cinematográfico: ambiente controlado + luz clave con sombras + relleno + borde + foco de escena.
    this.hemiLight = new THREE.HemisphereLight(0xf2e6ec, 0x4a2a3e, 0.4);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff3e2, 0.8);
    this.keyLight.position.set(6.5, 9.5, 8.0);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.left = -12;
    this.keyLight.shadow.camera.right = 14;
    this.keyLight.shadow.camera.top = 12;
    this.keyLight.shadow.camera.bottom = -10;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 32;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.03;
    this.keyLight.shadow.radius = 3;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xd9a7be, 0.45);
    this.rimLight.position.set(-6, 5.5, -5);
    this.scene.add(this.rimLight);

    // Luz de relleno frontal: recupera detalle sin aplanar el contraste.
    this.fillLight = new THREE.DirectionalLight(0xd8e4f2, 0.3);
    this.fillLight.position.set(-2, 3.2, 9);
    this.scene.add(this.fillLight);

    this.stageSpotLight = new THREE.SpotLight(0xffe9e2, 0.7, 22, 0.42, 0.84, 1.4);
    this.stageSpotLight.position.set(0.6, 5.0, 3.2);
    this.stageSpotLight.target.position.set(0, 1.0, -0.2);
    this.scene.add(this.stageSpotLight);
    this.scene.add(this.stageSpotLight.target);

    // Luz de acento (brow) sobre el punto de interés de cada ala.
    this.browLight = new THREE.PointLight(0xffd9e6, 0.6, 12, 1.6);
    this.browLight.position.set(0, 2.8, 1.5);
    this.scene.add(this.browLight);

    // Pearl dust above the runway, with a transparent radial falloff.
    const dust = new THREE.BufferGeometry();
    const coords = [];
    for(let i=1;i<=180;i++){
      const radius = 1.65 + (i*37%91)/24;
      coords.push(Math.sin(i*2.4)*radius, .24+(i*53%127)/24, Math.cos(i*2.4)*radius);
    }
    dust.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    const pearl = document.createElement('canvas');
    pearl.width=pearl.height=64;
    const c=pearl.getContext('2d')!;
    const falloff=c.createRadialGradient(32,32,0,32,32,32);
    falloff.addColorStop(0,'#fffdf5');
    falloff.addColorStop(.21,'#ffd7afbd');
    falloff.addColorStop(1,'#ff95bb00');
    c.fillStyle=falloff;c.fillRect(0,0,64,64);
    const hues = new Float32Array(coords.length);
    for(let i=0;i<coords.length;i+=3){
      new THREE.Color(['#ffafcb','#ffe1a0','#bcdfff'][i/3%3]).toArray(hues,i);
    }
    dust.setAttribute('color',new THREE.BufferAttribute(hues,3));
    this.footlights=new THREE.Points(dust,new THREE.PointsMaterial({
      map:new THREE.CanvasTexture(pearl),vertexColors:true,transparent:true,depthWrite:false,
      blending:THREE.AdditiveBlending,size:.035,opacity:.22
    }));
    this.scene.add(this.footlights);

    // Build Multi-Wing Room & Avatar
    const anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.shadowTex = createContactShadowTexture();
    this.avatarSatinTex = createSatinWeaveBumpTexture(anisotropy);
    this.avatarHairTex = createHairStrandTexture(anisotropy);
    this.avatarBlushTex = createSoftBlushTexture();
    this.builtRoom = buildMichelleRoom(
      anisotropy,
      this.shadowTex,
      canCompose,
      pixelRatio,
      this.mirrorSize()
    );
    this.scene.add(this.builtRoom.roomGroup);

    this.cdTextures = {
      'la-gata-coqueta': createCDCoverTexture('la-gata-coqueta', anisotropy),
      'im-the-queen': createCDCoverTexture('im-the-queen', anisotropy),
    };

    this.avatar = new MichelleDollAvatar(
      this.shadowTex,
      this.avatarSatinTex,
      this.avatarHairTex,
      this.avatarBlushTex
    );
    this.avatar.group.position.set(0, 0.075, -0.4);
    this.avatar.applyLook(initialLook);
    this.scene.add(this.avatar.group);

    this.companionDog = new GlamCompanionDog(this.shadowTex, DEFAULT_DOG_STYLE);
    this.companionDog.group.position.set(-1.05, 0, 0.35);
    this.companionDog.group.rotation.y = 0.42;
    this.companionDog.group.traverse((child) => {
      child.userData.objectId = 'glam-dog';
      if (child instanceof THREE.Mesh) {
        this.builtRoom.interactables.push(child);
      }
    });
    this.builtRoom.objectGroups.set('glam-dog', this.companionDog.group);
    this.scene.add(this.companionDog.group);

    // Interactive Perfume Mist Burst Particle Cloud around Michelle (soft radial droplets)
    const perfumeCount = 96;
    this.perfumePos = new Float32Array(perfumeCount * 3);
    this.perfumeVel = new Float32Array(perfumeCount * 3);
    const perfumeGeo = new THREE.BufferGeometry();
    perfumeGeo.setAttribute('position', new THREE.BufferAttribute(this.perfumePos, 3));
    this.perfumeGlowTex = createRadialGlowTexture();
    const perfumeMat = new THREE.PointsMaterial({
      color: 0xffd6ec,
      map: this.perfumeGlowTex,
      size: 0.085,
      transparent: true,
      alphaTest: 0.01,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.perfumePoints = new THREE.Points(perfumeGeo, perfumeMat);
    this.perfumePoints.visible = false;
    this.perfumePoints.frustumCulled = false;
    this.scene.add(this.perfumePoints);

    this.doorsOpenProgress = startOpen ? 1 : 0;
    this.doorsOpenTarget = startOpen ? 1 : 0;
    this.doorAnimState.open = this.doorsOpenProgress;
    this.applyDoorTransforms(this.doorsOpenProgress);

    // Hardware Post-Processing Pipeline (Bloom + Optical Liquid Chromatic Aberration)
    if (canCompose) {
      // Avoid multisampling both HDR buffers. FXAA needs the sRGB output below.
      const composerTarget = new THREE.WebGLRenderTarget(width, height, {
        type: THREE.HalfFloatType,
      });
      this.composer = new EffectComposer(this.renderer, composerTarget);
      this.composer.setPixelRatio(pixelRatio);
      this.composer.setSize(width, height);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.floor(width / 2), Math.floor(height / 2)),
        0.12,
        0.45,
        0.82
      );
      this.composer.addPass(this.bloomPass);

      this.opticalPass = new ShaderPass(OpticalLiquidChromaticShader);
      this.composer.addPass(this.opticalPass);
      this.composer.addPass(new OutputPass());
      this.composer.addPass(new FXAAPass());

      this.renderer.compile(this.scene, this.camera);
    }

    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('click', this.handleClick);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.applyLightingMood('daylight', true);
    this.tick();
  }

  private applyDoorTransforms(openFactor: number) {
    const swingAngle = openFactor * 1.92; // Swing outward 110 deg
    this.builtRoom.wings.collectorLeftDoor.rotation.y = -swingAngle;
    this.builtRoom.wings.collectorRightDoor.rotation.y = swingAngle;
    this.builtRoom.wings.collectorHeader.position.y = 3.38 + openFactor * 1.8;
    this.builtRoom.wings.collectorHeader.visible = openFactor < 0.99;
    this.frameTitle();
  }

  private frameTitle() {
    const title = 1 - this.doorsOpenProgress;
    // Center the pet on its cushion in the suite. On narrow covers the
    // cushion stays just outside the frame until the camera pulls back.
    const portrait = this.camera.aspect < 0.95;
    const coverX = portrait ? -1.36 : -0.78;
    this.companionDog.group.position.x = THREE.MathUtils.lerp(-1.05, coverX, title);
    if (title <= 0) {
      this.camera.clearViewOffset();
      return;
    }
    const { clientWidth: w, clientHeight: h } = this.container;
    if (!w || !h) return;
    const stacked = w / h < 0.95;
    this.camera.setViewOffset(w, h, stacked ? 0 : -w * 0.19 * title,
      stacked ? h * 0.19 * title : 0, w, h);
  }

  public openCollectorBoxAndEnter(presetId: CameraPresetId = 'overview') {
    this.doorsOpenTarget = 1;
    gsap.killTweensOf(this.doorAnimState);
    gsap.to(this.doorAnimState, {
      open: 1,
      duration: this.softMotion.matches ? 0 : 1.05,
      ease: 'power3.out',
      onUpdate: () => {
        this.doorsOpenProgress = this.doorAnimState.open;
        this.applyDoorTransforms(this.doorsOpenProgress);
      },
    });
    this.focusPreset(presetId, this.softMotion.matches);
  }

  public closeCollectorBoxForTitle() {
    this.isCinematicTour = false;
    this.doorsOpenTarget = 0;
    this.avatarMode = 'idle';
    gsap.killTweensOf(this.doorAnimState);
    gsap.to(this.doorAnimState, {
      open: 0,
      duration: this.softMotion.matches ? 0 : 0.9,
      ease: 'power2.inOut',
      onUpdate: () => {
        this.doorsOpenProgress = this.doorAnimState.open;
        this.applyDoorTransforms(this.doorsOpenProgress);
      },
    });
    this.focusPreset('box-intro', this.softMotion.matches);
  }

  public setCinematicTour(enabled: boolean) {
    this.isCinematicTour = enabled;
    if (enabled) {
      this.isCameraGliding = false;
      this.doorsOpenTarget = 1;
    }
  }

  public focusWing(wingId: MansionWingId, presetId: CameraPresetId) {
    this.isCinematicTour = false;
    this.doorsOpenTarget = 1;
    this.focusPreset(presetId, this.softMotion.matches);
    this.setActiveWing(wingId);
  }

  public setActiveWing(wingId: MansionWingId) {
    if (wingId === this.activeWing) return;
    this.activeWing = wingId;
    this.elevatorTargetY = getElevatorFloorY(wingId);
    this.applyLightingMood(this.activeMood, false);
  }

  public setPaused(paused: boolean) {
    this.isPaused = paused;
  }

  public setLook(look: MichelleLookState) {
    this.avatar.applyLook(look);
  }

  public setDogStyle(style: DogStyleState) {
    this.companionDog.applyStyle(style);
  }

  public triggerDogTrick(trick: 'spin' | 'jump') {
    this.companionDog.triggerTrick(trick);
  }

  public triggerCelebrationPulse() {
    this.avatar.triggerPosePulse();
    this.flashBurstTimer = 0.45;
  }

  public triggerPerfumeSpray() {
    const center = this.avatar.getWorldHipCenter(_hipWorldPos);
    const count = this.perfumePos.length / 3;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.06 + Math.random() * 0.14;
      this.perfumePos[i * 3] = center.x + Math.cos(a) * r;
      this.perfumePos[i * 3 + 1] = center.y + Math.random() * 0.42;
      this.perfumePos[i * 3 + 2] = center.z + Math.sin(a) * r;

      this.perfumeVel[i * 3] = Math.cos(a) * (0.28 + Math.random() * 0.48);
      this.perfumeVel[i * 3 + 1] = 0.14 + Math.random() * 0.42;
      this.perfumeVel[i * 3 + 2] = Math.sin(a) * (0.28 + Math.random() * 0.48);
    }
    (this.perfumePoints.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    this.perfumeLife = 1.0;
    this.perfumePoints.visible = true;
  }

  public setAvatarMode(mode: AvatarAnimationMode) {
    this.avatarMode = mode;
  }

  public setCdHighlighted(highlighted: boolean) {
    this.isCdHighlighted = highlighted;
  }

  public setMusicState(playing: boolean, trackId: SynthTrackId) {
    this.isMusicPlaying = playing;
    const mat = this.builtRoom.cdCoverMesh.material as THREE.MeshBasicMaterial;
    mat.map = this.cdTextures[trackId];
    mat.needsUpdate = true;
  }

  public setLightingMood(mood: LightingMood) {
    this.activeMood = mood;
    this.applyLightingMood(mood, false);
  }

  /**
   * Perfil de luz por ala: cada capítulo de la mansión tiene su carácter.
   * (Suite: mañana editorial · Vestíbulo: noche dorada · Pasarela: foco de gala
   *  · Estudio: cabina cálida · Azotea: noche fría con acento rosa.)
   */
  private wingLightProfile(wing: MansionWingId) {
    switch (wing) {
      case 'foyer':
        return {
          hemi: [0xffe4c8, 0.18], key: [0xffe2bc, 1.0], rim: [0xe8b56a, 0.62], fill: [0xf2e4cf, 0.14],
          spot: [0xffdfb0, 0.95], brow: [0xffc06a, 0.55], exposure: 0.98, fog: 0.009, bg: 0x12070d,
          spotPos: [7.8, 5.4, 3.6] as [number, number, number], spotTarget: [8.0, 1.2, -1.4] as [number, number, number],
          browPos: [8.6, 3.4, 1.4] as [number, number, number],
        };
      case 'catwalk':
        return {
          hemi: [0xf0e2f2, 0.14], key: [0xfff2e6, 1.0], rim: [0xff7fb8, 0.85], fill: [0xdcd8f0, 0.1],
          spot: [0xfff1f6, 1.15], brow: [0xff9fcf, 0.7], exposure: 1.0, fog: 0.013, bg: 0x0d040b,
          spotPos: [0.2, 6.0, 5.6] as [number, number, number], spotTarget: [0, 1.1, 4.6] as [number, number, number],
          browPos: [0, 3.6, 6.6] as [number, number, number],
        };
      case 'studio':
        return {
          hemi: [0xffe9dc, 0.18], key: [0xffd9b8, 1.0], rim: [0xd9b8ff, 0.5], fill: [0xffe4d2, 0.14],
          spot: [0xffd2a8, 0.95], brow: [0xffb98a, 0.65], exposure: 0.99, fog: 0.016, bg: 0x0a0507,
          spotPos: [7.0, 4.6, 5.4] as [number, number, number], spotTarget: [7.4, 1.0, 5.4] as [number, number, number],
          browPos: [7.6, 2.6, 6.2] as [number, number, number],
        };
      case 'rooftop':
        return {
          hemi: [0xd9dcff, 0.18], key: [0xf2e9ff, 0.85], rim: [0xff86c0, 0.85], fill: [0xc8d8ff, 0.14],
          spot: [0xff9bd0, 0.8], brow: [0xff8fc6, 0.5], exposure: 1.0, fog: 0.009, bg: 0x080512,
          spotPos: [8.0, 6.6, 3.0] as [number, number, number], spotTarget: [7.9, 3.2, -0.3] as [number, number, number],
          browPos: [8.6, 5.0, 1.8] as [number, number, number],
        };
      default:
        return {
          hemi: [0xf2e2ea, 0.2], key: [0xfff0dc, 1.05], rim: [0xe8a8c8, 0.62], fill: [0xdce4f2, 0.16],
          spot: [0xffe6dc, 0.95], brow: [0xffc9dc, 0.5], exposure: 1.0, fog: 0.009, bg: 0x150711,
          spotPos: [0.4, 5.0, 3.2] as [number, number, number], spotTarget: [0, 1.0, -0.4] as [number, number, number],
          browPos: [-0.75, 2.2, 1.05] as [number, number, number],
        };
    }
  }

  private applyLightingMood(mood: LightingMood, immediate = false) {
    const p = this.wingLightProfile(this.activeWing);
    // Ajuste por estado de iluminación (día / cabaret / pasarela)
    const moodMul =
      mood === 'cabaret'
        ? { hemi: 0.82, key: 0.8, rim: 1.25, fill: 0.8, spot: 1.45, exposure: 0.97, rimHex: 0xd6337f, keyHex: 0xffe2ee }
        : mood === 'runway'
          ? { hemi: 0.88, key: 1.08, rim: 1.3, fill: 0.9, spot: 1.55, exposure: 1.03, rimHex: 0xffc36b, keyHex: 0xfff2dc }
          : null;

    const target = {
      hemiI: p.hemi[1] * (moodMul?.hemi ?? 1),
      keyI: 1.23 * p.key[1] * (moodMul?.key ?? 1),
      rimI: 1.6 * p.rim[1] * (moodMul?.rim ?? 1),
      fillI: p.fill[1] * (moodMul?.fill ?? 1),
      spotI: 14 * p.spot[1] * (moodMul?.spot ?? 1),
      browI: 4.5 * p.brow[1] * (moodMul?.spot ?? 1),
      exposure: p.exposure * (moodMul?.exposure ?? 1),
      fog: p.fog,
      hemiHex: p.hemi[0],
      keyHex: moodMul?.keyHex ?? p.key[0],
      rimHex: moodMul?.rimHex ?? p.rim[0],
      fillHex: p.fill[0],
      bgHex: p.bg,
    };

    // Posiciones del foco y el acento (instantáneas: definen la composición)
    this.baseSpotColor.setHex(mood === 'cabaret' ? 0xffafd3 : mood === 'runway' ? 0xffe6bc : p.spot[0]);
    this.browLight.color.setHex(p.brow[0]);
    this.stageSpotLight.position.set(...p.spotPos);
    this.stageSpotLight.target.position.set(...p.spotTarget);
    this.stageSpotLight.target.updateMatrixWorld();
    this.browLight.position.set(...p.browPos);

    if (immediate) {
      this.lightTween.t = 1;
      Object.assign(this.lightFrom, target);
      this.commitLight(target);
      return;
    }
    // Transición suave (desde el estado actual)
    this.lightFrom.hemiI = this.hemiLight.intensity;
    this.lightFrom.keyI = this.keyLight.intensity;
    this.lightFrom.rimI = this.rimLight.intensity;
    this.lightFrom.fillI = this.fillLight.intensity;
    this.lightFrom.spotI = this.baseSpotIntensity;
    this.lightFrom.browI = this.browLight.intensity;
    this.lightFrom.exposure = this.renderer.toneMappingExposure;
    this.lightFrom.fog = (this.scene.fog as THREE.FogExp2).density;
    this.lightFrom.hemiHex = this.hemiLight.color.getHex();
    this.lightFrom.keyHex = this.keyLight.color.getHex();
    this.lightFrom.rimHex = this.rimLight.color.getHex();
    this.lightFrom.fillHex = this.fillLight.color.getHex();
    this.lightFrom.bgHex = (this.scene.background as THREE.Color).getHex();
    this.lightTarget = target;
    this.lightTween.t = 0;
  }

  private lightTarget = {
    hemiI: 0.4, keyI: 0.8, rimI: 0.45, fillI: 0.3, spotI: 0.7, browI: 0.6, exposure: 1.0, fog: 0.013,
    hemiHex: 0xf2e6ec, keyHex: 0xfff3e2, rimHex: 0xd9a7be, fillHex: 0xd8e4f2, bgHex: 0x1e0a17,
  };

  private commitLight(t: typeof this.lightTarget) {
    this.hemiLight.intensity = t.hemiI;
    this.keyLight.intensity = t.keyI;
    this.rimLight.intensity = t.rimI;
    this.fillLight.intensity = t.fillI;
    this.baseSpotIntensity = t.spotI;
    this.browLight.intensity = t.browI;
    this.hemiLight.color.setHex(t.hemiHex);
    this.keyLight.color.setHex(t.keyHex);
    this.rimLight.color.setHex(t.rimHex);
    this.fillLight.color.setHex(t.fillHex);
    this.renderer.toneMappingExposure = t.exposure;
    const bg = t.bgHex;
    (this.scene.background as THREE.Color).setHex(bg);
    (this.scene.fog as THREE.FogExp2).color.setHex(bg);
    (this.scene.fog as THREE.FogExp2).density = t.fog;
  }

  private stepLightTween(dt: number) {
    if (this.lightTween.t >= 1) return;
    this.lightTween.t = Math.min(1, this.lightTween.t + dt / 0.9);
    const k = this.lightTween.t;
    const e = k * k * (3 - 2 * k);
    const a = this.lightFrom;
    const b = this.lightTarget;
    const mixHex = (x: number, y: number) => new THREE.Color(x).lerp(new THREE.Color(y), e).getHex();
    this.commitLight({
      hemiI: a.hemiI + (b.hemiI - a.hemiI) * e,
      keyI: a.keyI + (b.keyI - a.keyI) * e,
      rimI: a.rimI + (b.rimI - a.rimI) * e,
      fillI: a.fillI + (b.fillI - a.fillI) * e,
      spotI: a.spotI + (b.spotI - a.spotI) * e,
      browI: a.browI + (b.browI - a.browI) * e,
      exposure: a.exposure + (b.exposure - a.exposure) * e,
      fog: a.fog + (b.fog - a.fog) * e,
      hemiHex: mixHex(a.hemiHex, b.hemiHex),
      keyHex: mixHex(a.keyHex, b.keyHex),
      rimHex: mixHex(a.rimHex, b.rimHex),
      fillHex: mixHex(a.fillHex, b.fillHex),
      bgHex: mixHex(a.bgHex, b.bgHex),
    });
  }

  public focusPreset(presetId: CameraPresetId, immediate = false) {
    this.isCinematicTour = false;
    const preset = CAMERA_PRESETS[presetId] ?? CAMERA_PRESETS.overview;
    _desiredCamPos.set(...preset.position);
    _desiredTarget.set(...preset.target);
    if (immediate) {
      this.isCameraGliding = false;
      this.camera.position.copy(_desiredCamPos);
      this.controls.target.copy(_desiredTarget);
      this.controls.update();
    } else {
      this.isCameraGliding = true;
    }
  }

  public nudgeOrbit(dx: number, dy: number) {
    this.isCameraGliding = false;
    this.isCinematicTour = false;
    const offset = this.camera.position.clone().sub(this.controls.target);
    const spherical = new THREE.Spherical().setFromVector3(offset);
    spherical.theta = THREE.MathUtils.clamp(
      spherical.theta + dx,
      this.controls.minAzimuthAngle,
      this.controls.maxAzimuthAngle
    );
    spherical.phi = THREE.MathUtils.clamp(
      spherical.phi + dy,
      this.controls.minPolarAngle,
      this.controls.maxPolarAngle
    );
    offset.setFromSpherical(spherical);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }

  private renderFrame() {
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }

  public captureCurrentFrame(): string {
    this.renderFrame();
    const screen = this.renderer.domElement;
    const frame = document.createElement('canvas');
    const maxSide = this.quality === 'max' ? 2560 : 1440;
    const scale = Math.min(1, maxSide / Math.max(screen.width, screen.height));
    frame.width=Math.max(1,Math.round(screen.width*scale));
    frame.height=Math.max(1,Math.round(screen.height*scale));
    frame.getContext('2d')!.drawImage(screen,0,0,frame.width,frame.height);
    return frame.toDataURL('image/jpeg',.95);
  }

  public captureSnapshot(): string {
    gsap.killTweensOf(this.doorAnimState);
    this.isCinematicTour = false;
    this.doorsOpenTarget = 1;
    this.doorsOpenProgress = 1;
    this.doorAnimState.open = 1;
    this.applyDoorTransforms(1);
    this.avatar.snapPoseForCoronation();
    this.focusPreset('coronation', true);
    this.renderFrame();
    return this.renderer.domElement.toDataURL('image/png');
  }

  private handleResize = () => {
    if (this.isDisposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.95 ? 56 : 40;
    this.camera.updateProjectionMatrix();
    this.frameTitle();
    this.applyPixelRatio(this.resolution(w,h));
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
  };

  private updateRayFromEvent(event: PointerEvent | MouseEvent): RoomObjectId | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    if (this.opticalPass) {
      this.opticalPass.uniforms.uMouse.value.set(
        (event.clientX - rect.left) / rect.width,
        1 - (event.clientY - rect.top) / rect.height
      );
      this.pointerRippleStrength = 1.0;
    }
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.builtRoom.interactables, false);
    if (hits.length > 0) {
      return (hits[0].object.userData.objectId as RoomObjectId) ?? null;
    }
    return null;
  }

  private handlePointerMove = (event: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 50) return;
    this.lastHoverCheck = now;
    const id = this.updateRayFromEvent(event);
    if (id !== this.hoveredObjectId) {
      this.hoveredObjectId = id;
      this.renderer.domElement.style.cursor = id ? 'pointer' : 'grab';

      if (id) {
        const objMeta = ROOM_OBJECTS.find((o) => o.id === id);
        if (objMeta) {
          this.builtRoom.hoverHalo.visible = true;
          this.builtRoom.hoverHalo.position.set(
            objMeta.worldPosition[0],
            objMeta.worldPosition[1] > 2.2 ? 2.79 : 0.03,
            objMeta.worldPosition[2]
          );
          (this.builtRoom.hoverHalo.material as THREE.MeshBasicMaterial).color.set(
            objMeta.highlightColor
          );
        }
      } else {
        this.builtRoom.hoverHalo.visible = false;
      }

      this.callbacks.onHoverObject(id);
    }
  };

  private handlePointerDown = (event: PointerEvent) => {
    this.pointerDownPos.x = event.clientX;
    this.pointerDownPos.y = event.clientY;
  };

  private handleClick = (event: MouseEvent) => {
    const dx = event.clientX - this.pointerDownPos.x;
    const dy = event.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return;
    const id = this.updateRayFromEvent(event);
    if (id) {
      this.callbacks.onSelectObject(id);
    }
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.isPaused = true;
  };

  private handleContextRestored = () => {
    this.isPaused = false;
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.isDisposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.isDisposed) return;
    const nowMs = performance.now();
    const rawDt = (nowMs - this.lastTickMs) * 0.001;
    this.lastTickMs = nowMs;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    const elapsed = (nowMs - this.startMs) * 0.001;

    // Pestaña oculta: no gastamos GPU; al volver, seguimos sin saltos.
    if (this.isHidden) {
      this.frameId = requestAnimationFrame(this.tick);
      return;
    }

    // Calidad automática: si el frame tarda > 34 ms de forma sostenida, baja píxel ratio.
    if (this.quality === 'auto' && !this.isSoftwareGl && !this.isPaused) {
      this.qualityCooldownMs = Math.max(0, this.qualityCooldownMs - rawDt * 1000);
      if (rawDt > 0.034) {
        this.slowFrameStreak += 1;
        this.fastFrameStreak = 0;
      } else {
        this.fastFrameStreak += 1;
        this.slowFrameStreak = 0;
      }
      if (this.qualityCooldownMs <= 0) {
        const current = this.renderer.getPixelRatio();
        const limit = this.resolution(this.container.clientWidth, this.container.clientHeight);
        if (this.slowFrameStreak > 40 && current > 0.85) {
          this.applyPixelRatio(Math.max(0.8, current - 0.15));
          this.slowFrameStreak = 0;
          this.qualityCooldownMs = 2500;
        } else if (this.fastFrameStreak > 240 && current < limit && document.hidden === false) {
          this.applyPixelRatio(Math.min(limit, current + 0.1));
          this.fastFrameStreak = 0;
          this.qualityCooldownMs = 4000;
        }
      }
    }

    if (!this.isPaused) {
      // Fallback sync if GSAP isn't tweening
      if (!gsap.isTweening(this.doorAnimState) && Math.abs(this.doorsOpenProgress - this.doorsOpenTarget) > 0.002) {
        this.doorsOpenProgress = THREE.MathUtils.damp(
          this.doorsOpenProgress,
          this.doorsOpenTarget,
          4.5,
          dt
        );
        this.doorAnimState.open = this.doorsOpenProgress;
        this.applyDoorTransforms(this.doorsOpenProgress);
      }

      // Smooth Golden Panoramic Elevator travel
      const cabin = this.builtRoom.wings.elevatorCabin;
      cabin.position.y = THREE.MathUtils.damp(cabin.position.y, this.elevatorTargetY, 3.2, dt);

      // Smooth Hinged CD Jewel Case opening & Holographic Disc rise
      const shouldOpenCd = this.isMusicPlaying || this.isCdHighlighted ? 1 : 0;
      this.cdLidProgress = THREE.MathUtils.damp(this.cdLidProgress, shouldOpenCd, 5.2, dt);
      this.builtRoom.cdJewelLid.rotation.x = -this.cdLidProgress * 1.48;

      // Camera glide OR Cinematic CatmullRomCurve3 Tour
      if (this.isCinematicTour) {
        this.tourProgress = (this.tourProgress + dt * 0.036) % 1;
        this.tourPosCurve.getPointAt(this.tourProgress, _tourPos);
        this.tourLookCurve.getPointAt(this.tourProgress, _tourLook);
        const alpha = 1 - Math.exp(-3.6 * dt);
        this.camera.position.lerp(_tourPos, alpha);
        this.controls.target.lerp(_tourLook, alpha);
      } else if (this.isCameraGliding) {
        const alpha = 1 - Math.exp(-5.5 * Math.min(rawDt, 1));
        this.camera.position.lerp(_desiredCamPos, alpha);
        this.controls.target.lerp(_desiredTarget, alpha);
        if (
          this.camera.position.distanceTo(_desiredCamPos) < 0.025 &&
          this.controls.target.distanceTo(_desiredTarget) < 0.025
        ) {
          this.camera.position.copy(_desiredCamPos);
          this.controls.target.copy(_desiredTarget);
          this.isCameraGliding = false;
        }
      }

      this.controls.update();
      this.stepLightTween(Math.min(rawDt, 1));

      // Audio-reactive music table & custom GLSL shader uniforms
      const energy = this.isMusicPlaying
        ? synthEngine.getEnergyBands()
        : { bass: 0, mid: 0, high: 0 };

      this.avatar.animate(elapsed, dt, this.avatarMode, energy.mid);
      this.companionDog.animate(elapsed, dt, energy.bass, this.avatarMode === 'runway');
      this.flashBurstTimer = Math.max(0, this.flashBurstTimer - dt);

      // Animate 3D Recording Studio Mixing Desk VU Bars
      const vuBars = this.builtRoom.wings.studioVuBars;
      for (let i = 0; i < vuBars.length; i++) {
        const bar = vuBars[i];
        const bandVal = i % 3 === 0 ? energy.bass : i % 3 === 1 ? energy.mid : energy.high;
        const idlePulse = 0.24 + Math.abs(Math.sin(elapsed * 2.2 + i * 0.6)) * 0.16;
        const scaleY = this.isMusicPlaying ? 0.35 + bandVal * 1.45 : idlePulse;
        bar.scale.y = scaleY;
        bar.position.y = 0.86 + scaleY * 0.12;
      }

      // Animate Rosa Reina pink glitter on room fabrics
      for (let i = 0; i < this.builtRoom.glitterMaterials.length; i++) {
        const gu = this.builtRoom.glitterMaterials[i].userData.glitterUniforms as
          | GlitterUniformHandle
          | undefined;
        if (gu) {
          gu.uGlitterTime.value = elapsed;
          gu.uGlitterEnergy.value = energy.mid;
        }
      }

      // Animate Optical Liquid Pink Crystal Sculptures
      for (let i = 0; i < this.builtRoom.wings.liquidGlassMats.length; i++) {
        const mat = this.builtRoom.wings.liquidGlassMats[i];
        mat.uniforms.uTime.value = elapsed + i * 0.8;
        mat.uniforms.uEnergy.value = energy.high;
      }

      this.builtRoom.spinningDisc.rotation.y += dt * (this.isMusicPlaying ? 4.2 : 0.75);
      this.builtRoom.spinningDisc.position.y =
        0.16 +
        this.cdLidProgress * 0.14 +
        Math.sin(elapsed * 2.2) * 0.015 +
        energy.bass * 0.03;

      this.builtRoom.holoDiscMat.uniforms.uTime.value = elapsed;
      this.builtRoom.holoDiscMat.uniforms.uEnergy.value = energy.mid;

      this.builtRoom.wings.poolWaterMat.uniforms.uTime.value = elapsed;
      this.builtRoom.wings.poolFloat.position.y = 2.75 + Math.sin(elapsed * 1.9) * 0.024;
      this.builtRoom.wings.poolFloat.rotation.y = Math.sin(elapsed * 0.6) * 0.25;

      this.builtRoom.sparkleMat.uniforms.uTime.value = elapsed;
      this.builtRoom.sparkleMat.uniforms.uEnergy.value = energy.high;

      // Volumetric Spotlight Cones animation
      const beamStrength =
        this.avatarMode === 'runway'
          ? 0.56
          : this.activeMood === 'cabaret' || this.isMusicPlaying
            ? 0.44 + energy.bass * 0.35
            : 0.2;
      this.builtRoom.wings.volumetricBeamMats.forEach((mat, idx) => {
        mat.uniforms.uTime.value = elapsed + idx * 0.7;
        mat.uniforms.uIntensity.value = beamStrength;
      });
      this.builtRoom.wings.volumetricCones.forEach((cone, idx) => {
        cone.rotation.z = Math.sin(elapsed * (0.9 + idx * 0.15)) * 0.12;
      });

      // Paparazzi Camera Flashes during Runway Walk or Rhythm Celebrations
      this.builtRoom.wings.paparazziFlashMeshes.forEach((bulb, idx) => {
        const mat = bulb.material as THREE.MeshStandardMaterial;
        if (this.flashBurstTimer > 0) {
          mat.emissiveIntensity = 2.4;
        } else if (this.avatarMode === 'runway') {
          const pulse = Math.sin(elapsed * 9.5 + idx * 1.9);
          mat.emissiveIntensity = pulse > 0.86 ? 2.2 : 0.22;
        } else {
          mat.emissiveIntensity = 0.2;
        }
      });

      // Stage spotlight & chandelier crystal motion
      if (this.isMusicPlaying) {
        // Color de escena con tinte suave, sin arco iris chillón
        const hue = 0.82 + Math.sin(elapsed * 0.45) * 0.09;
        this.stageSpotLight.color.setHSL(hue, 0.42, 0.82);
        this.stageSpotLight.intensity = this.baseSpotIntensity * (1 + energy.bass * 0.38);
      } else {
        this.stageSpotLight.color.copy(this.baseSpotColor);
        this.stageSpotLight.intensity = this.baseSpotIntensity;
      }

      for (const spot of this.builtRoom.stageSpotMeshes) {
        const mat = spot.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 0.55 + energy.mid * 1.4;
      }

      for (const gem of this.builtRoom.chandelierGems) {
        gem.rotation.y += dt * 0.9;
      }

      // Hover Halo pulse
      if (this.builtRoom.hoverHalo.visible) {
        const s = 1 + Math.sin(elapsed * 5.0) * 0.1;
        this.builtRoom.hoverHalo.scale.set(s, s, 1);
      }

      // Interactive Perfume Mist Burst decay & motion
      if (this.perfumeLife > 0) {
        this.perfumeLife = Math.max(0, this.perfumeLife - dt * 0.65);
        const pCount = this.perfumePos.length / 3;
        for (let i = 0; i < pCount; i++) {
          this.perfumePos[i * 3] += this.perfumeVel[i * 3] * dt;
          this.perfumePos[i * 3 + 1] += this.perfumeVel[i * 3 + 1] * dt;
          this.perfumePos[i * 3 + 2] += this.perfumeVel[i * 3 + 2] * dt;
          this.perfumeVel[i * 3 + 1] -= 0.12 * dt;
        }
        (this.perfumePoints.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
        (this.perfumePoints.material as THREE.PointsMaterial).opacity = this.perfumeLife * 0.92;
        if (this.perfumeLife <= 0.01) {
          this.perfumePoints.visible = false;
        }
      }

      if(this.footlights && !this.softMotion.matches){
        this.footlights.material.size=THREE.MathUtils.damp(this.footlights.material.size,.055+.065*energy.high,8,dt);
        this.footlights.rotation.y+=dt*.035;
        this.footlights.position.y=Math.sin(elapsed*.42)*.12;
        this.footlights.material.opacity=.45+energy.bass*.4;
      }
      // Optical post-processing uniforms
      if (this.opticalPass) {
        this.pointerRippleStrength = THREE.MathUtils.damp(this.pointerRippleStrength, 0, 3.8, dt);
        this.opticalPass.uniforms.uTime.value = elapsed;
        this.opticalPass.uniforms.uMouseRipple.value = this.pointerRippleStrength;
        this.opticalPass.uniforms.uAberration.value =
          this.avatarMode === 'runway' || this.isMusicPlaying
            ? 0.0012 + energy.bass * 0.0009
            : this.mobile ? 0.0002 : 0.0006;
      }
      if (this.bloomPass) {
        this.bloomPass.strength =
          this.activeMood === 'cabaret' ? 0.16 : this.avatarMode === 'runway' ? 0.15 : 0.1;
        this.bloomPass.radius = 0.45;
        this.bloomPass.threshold = 0.86;
      }
    }

    this.renderFrame();

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private applyPixelRatio(ratio: number) {
    if (this.renderer.getPixelRatio() === ratio) return;
    this.renderer.setPixelRatio(ratio);
    this.composer?.setPixelRatio(ratio);
    this.builtRoom.sparkleMat.uniforms.uPixelRatio.value = ratio;
  }

  public getPixelRatio(): number {
    return this.renderer.getPixelRatio();
  }

  public dispose() {
    this.isDisposed = true;
    gsap.killTweensOf(this.doorAnimState);
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('resize', this.handleResize);
    this.footlights?.geometry.dispose();
    this.footlights?.material.map?.dispose();
    this.footlights?.material.dispose();
    if (this.footlights) {
      this.scene.remove(this.footlights);
      this.footlights = undefined;
    }
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('click', this.handleClick);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.controls.dispose();
    this.composer?.passes.forEach(pass => pass.dispose());
    this.composer?.dispose();
    this.keyLight.shadow.dispose();
    this.avatar.dispose();
    this.companionDog.dispose();
    this.builtRoom.dispose();
    this.perfumePoints.geometry.dispose();
    (this.perfumePoints.material as THREE.Material).dispose();
    this.perfumeGlowTex.dispose();
    this.shadowTex.dispose();
    this.avatarSatinTex.dispose();
    this.avatarHairTex.dispose();
    this.avatarBlushTex.dispose();
    this.envMapTex.dispose();
    this.cdTextures['la-gata-coqueta'].dispose();
    this.cdTextures['im-the-queen'].dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
