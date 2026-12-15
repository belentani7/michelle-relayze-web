import gsap from 'gsap';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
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
import { type AvatarAnimationMode, MichelleDollAvatar } from './michelleAvatar';
import { type BuiltRoom, buildMichelleRoom } from './roomBuilder';
import {
  createStudioBackdropMaterial,
  type GlitterUniformHandle,
  OpticalLiquidChromaticShader,
} from './shaders';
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
  onMemory:(n:number)=>void;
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

  private isSoftwareGl: boolean;
  private isDisposed = false;
  private isPaused = false;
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
  private stageSpotLight: THREE.SpotLight;
  private studioTarget?: THREE.WebGLRenderTarget;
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
  private backdropMat: THREE.ShaderMaterial;
  private backdropMesh: THREE.Mesh;
  private stageBaseGroup: THREE.Group;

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

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    const pixelRatio = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Scene & Horizon Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a0b14);
    this.scene.fog = new THREE.FogExp2(0x2b0f22, 0.0145);

    // Infinite gradient photo-studio backdrop behind the floating dollhouse
    this.backdropMat = createStudioBackdropMaterial();
    this.backdropMesh = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), this.backdropMat);
    this.backdropMesh.renderOrder = -10;
    this.scene.add(this.backdropMesh);

    // Studio Environment Reflections (RoomEnvironment), tempered so pastel
    // surfaces keep their saturation instead of washing out to white.
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envMapTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMapTex;
    this.scene.environmentIntensity = 0.26;
    pmremGenerator.dispose();
    if(!this.isSoftwareGl)new HDRLoader().load('./studio.hdr',hdr=>{
      if(this.isDisposed){hdr.dispose();return}
      hdr.mapping=THREE.EquirectangularReflectionMapping;
      const generator=new THREE.PMREMGenerator(this.renderer);
      this.studioTarget=generator.fromEquirectangular(hdr);
      this.scene.environment=this.studioTarget.texture;
      hdr.dispose();generator.dispose();
    },undefined,()=>{/* procedural reflections remain available */});

    // Camera & Initial Box or Overview Framing
    const aspect = width / height;
    this.camera = new THREE.PerspectiveCamera(aspect < 0.85 ? 58 : 45, aspect, 0.1, 95);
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

    // 3-Point Warm/Cool Studio Lighting (calibrated for ACES + pastel PBR)
    this.hemiLight = new THREE.HemisphereLight(0xffe6f4, 0x2a1122, 0.26);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1dc, 0.58);
    this.keyLight.position.set(7.5, 10.5, 7.5);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.left = -10;
    this.keyLight.shadow.camera.right = 12;
    this.keyLight.shadow.camera.top = 10;
    this.keyLight.shadow.camera.bottom = -10;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xff7ec6, 0.42);
    this.rimLight.position.set(-6, 5.5, -5);
    this.scene.add(this.rimLight);

    this.stageSpotLight = new THREE.SpotLight(0xffd6ec, 0.55, 16, Math.PI / 4.5, 0.5, 1.35);
    this.stageSpotLight.position.set(0, 4.6, 3.2);
    this.stageSpotLight.target.position.set(0, 1.1, 0.4);
    this.stageSpotLight.castShadow = false;
    this.scene.add(this.stageSpotLight);
    this.scene.add(this.stageSpotLight.target);

    // Build Multi-Wing Room & Avatar
    const anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.shadowTex = createContactShadowTexture();
    this.avatarSatinTex = createSatinWeaveBumpTexture(anisotropy);
    this.avatarHairTex = createHairStrandTexture(anisotropy);
    this.avatarBlushTex = createSoftBlushTexture();
    this.builtRoom = buildMichelleRoom(
      anisotropy,
      this.shadowTex,
      !this.isSoftwareGl,
      pixelRatio
    );
    this.scene.add(this.builtRoom.roomGroup);

    // Grounding runway plinth: a dark lacquered editorial stage disc with a
    // champagne-gold rim so the whole dollhouse sits inside a lit fashion set
    // rather than floating in empty space.
    this.stageBaseGroup = new THREE.Group();
    const stageLacquer = new THREE.MeshPhysicalMaterial({
      color: 0x1c0a18,
      roughness: 0.3,
      metalness: 0.4,
      clearcoat: 0.85,
      clearcoatRoughness: 0.24,
      envMapIntensity: 0.65,
    });
    const stageDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(12.9, 13.15, 0.34, 80),
      stageLacquer
    );
    stageDisc.position.set(2.4, -0.39, 0.9);
    stageDisc.receiveShadow = true;
    this.stageBaseGroup.add(stageDisc);

    const stageRimMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.22,
      metalness: 0.92,
    });
    const stageRim = new THREE.Mesh(
      new THREE.TorusGeometry(12.92, 0.036, 10, 120),
      stageRimMat
    );
    stageRim.rotation.x = Math.PI / 2;
    stageRim.position.set(2.4, -0.215, 0.9);
    this.stageBaseGroup.add(stageRim);

    const stageInnerRim = new THREE.Mesh(
      new THREE.TorusGeometry(9.6, 0.018, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0xff7ec6, transparent: true, opacity: 0.55 })
    );
    stageInnerRim.rotation.x = Math.PI / 2;
    stageInnerRim.position.set(2.4, -0.216, 0.9);
    this.stageBaseGroup.add(stageInnerRim);
    this.scene.add(this.stageBaseGroup);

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
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.setPixelRatio(pixelRatio);
      this.composer.setSize(width, height);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.floor(width / 2), Math.floor(height / 2)),
        0.18,
        0.3,
        0.95
      );
      this.composer.addPass(this.bloomPass);

      this.opticalPass = new ShaderPass(OpticalLiquidChromaticShader);
      this.composer.addPass(this.opticalPass);
      this.composer.addPass(new OutputPass());

      this.renderer.compile(this.scene, this.camera);
    }

    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('click', this.handleClick);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.applyLightingMood('daylight');
    this.tick();
  }

  private applyDoorTransforms(openFactor: number) {
    const swingAngle = openFactor * 1.92; // Swing outward 110 deg
    this.builtRoom.wings.collectorLeftDoor.rotation.y = -swingAngle;
    this.builtRoom.wings.collectorRightDoor.rotation.y = swingAngle;
    this.builtRoom.wings.collectorHeader.position.y = 3.38 + openFactor * 0.16;
  }

  public openCollectorBoxAndEnter(presetId: CameraPresetId = 'overview') {
    this.doorsOpenTarget = 1;
    gsap.killTweensOf(this.doorAnimState);
    gsap.to(this.doorAnimState, {
      open: 1,
      duration: 1.05,
      ease: 'power3.out',
      onUpdate: () => {
        this.doorsOpenProgress = this.doorAnimState.open;
        this.applyDoorTransforms(this.doorsOpenProgress);
      },
    });
    this.focusPreset(presetId, false);
  }

  public closeCollectorBoxForTitle() {
    this.isCinematicTour = false;
    this.doorsOpenTarget = 0;
    this.avatarMode = 'idle';
    gsap.killTweensOf(this.doorAnimState);
    gsap.to(this.doorAnimState, {
      open: 0,
      duration: 0.9,
      ease: 'power2.inOut',
      onUpdate: () => {
        this.doorsOpenProgress = this.doorAnimState.open;
        this.applyDoorTransforms(this.doorsOpenProgress);
      },
    });
    this.focusPreset('box-intro', false);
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
    this.elevatorTargetY = getElevatorFloorY(wingId);
    this.focusPreset(presetId, false);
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
    if (!playing && this.isMusicPlaying) this.applyLightingMood(this.activeMood);
    this.isMusicPlaying = playing;
    const mat = this.builtRoom.cdCoverMesh.material as THREE.MeshBasicMaterial;
    mat.map = this.cdTextures[trackId];
    mat.needsUpdate = true;
  }

  public setLightingMood(mood: LightingMood) {
    this.activeMood = mood;
    this.applyLightingMood(mood);
  }

  private applyLightingMood(mood: LightingMood) {
    const fog = this.scene.fog as THREE.FogExp2;
    const backdropTop = this.backdropMat.uniforms.uTopColor.value as THREE.Color;
    const backdropMid = this.backdropMat.uniforms.uMidColor.value as THREE.Color;
    const backdropBottom = this.backdropMat.uniforms.uBottomColor.value as THREE.Color;

    if (mood === 'daylight') {
      // Soft editorial morning: rose-plum studio, pearl key light, blush rim
      this.scene.background = new THREE.Color(0x22101c);
      fog.color.setHex(0x2d1124);
      fog.density = 0.0135;
      backdropTop.setHex(0x170814);
      backdropMid.setHex(0x35112a);
      backdropBottom.setHex(0x7a2f5d);
      this.renderer.toneMappingExposure = 0.82;
      this.scene.environmentIntensity = 0.26;
      this.hemiLight.color.setHex(0xffe6f4);
      this.hemiLight.groundColor.setHex(0x2a1122);
      this.hemiLight.intensity = 0.26;
      this.keyLight.color.setHex(0xfff1dc);
      this.keyLight.intensity = 0.58;
      this.rimLight.color.setHex(0xff7ec6);
      this.rimLight.intensity = 0.4;
      this.stageSpotLight.color.setHex(0xffd6ec);
      this.stageSpotLight.intensity = 0.55;
    } else if (mood === 'cabaret') {
      // Velvet night: crimson shadows, hot magenta rim, theatrical spotlight
      this.scene.background = new THREE.Color(0x0f040b);
      fog.color.setHex(0x140510);
      fog.density = 0.0165;
      backdropTop.setHex(0x0b0309);
      backdropMid.setHex(0x2b0920);
      backdropBottom.setHex(0x7d1050);
      this.renderer.toneMappingExposure = 0.88;
      this.scene.environmentIntensity = 0.2;
      this.hemiLight.color.setHex(0xffd2e8);
      this.hemiLight.groundColor.setHex(0x1b0714);
      this.hemiLight.intensity = 0.2;
      this.keyLight.color.setHex(0xffc7e2);
      this.keyLight.intensity = 0.42;
      this.rimLight.color.setHex(0xe0218a);
      this.rimLight.intensity = 0.85;
      this.stageSpotLight.color.setHex(0xff9ad4);
      this.stageSpotLight.intensity = 1.05;
    } else {
      // Crown runway: champagne-gold key, warm amber rim, dusk horizon
      this.scene.background = new THREE.Color(0x140811);
      fog.color.setHex(0x1d0a15);
      fog.density = 0.015;
      backdropTop.setHex(0x10050e);
      backdropMid.setHex(0x32111f);
      backdropBottom.setHex(0x784a24);
      this.renderer.toneMappingExposure = 0.88;
      this.scene.environmentIntensity = 0.24;
      this.hemiLight.color.setHex(0xfff2df);
      this.hemiLight.groundColor.setHex(0x221019);
      this.hemiLight.intensity = 0.24;
      this.keyLight.color.setHex(0xfff1d2);
      this.keyLight.intensity = 0.54;
      this.rimLight.color.setHex(0xd4af37);
      this.rimLight.intensity = 0.75;
      this.stageSpotLight.color.setHex(0xffe6b8);
      this.stageSpotLight.intensity = 1.05;
    }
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

  public captureSnapshot(): string {
    gsap.killTweensOf(this.doorAnimState);
    this.isCinematicTour = false;
    this.doorsOpenTarget = 1;
    this.doorsOpenProgress = 1;
    this.doorAnimState.open = 1;
    this.applyDoorTransforms(1);
    this.avatar.snapPoseForCoronation();
    this.focusPreset('coronation', true);
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  private handleResize = () => {
    if (this.isDisposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.85 ? 58 : 45;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.floor(w / 2), Math.floor(h / 2));
    }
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
      const hit=this.raycaster.intersectObjects(this.builtRoom.interactables,false)[0];
      if(hit?.object.userData.memory!==undefined)this.callbacks.onMemory(hit.object.userData.memory);
      else this.callbacks.onSelectObject(id);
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
    if(this.isPaused){this.frameId=window.setTimeout(this.tick,90);return}
    const nowMs = performance.now();
    const rawDt = (nowMs - this.lastTickMs) * 0.001;
    this.lastTickMs = nowMs;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    const elapsed = (nowMs - this.startMs) * 0.001;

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
        const alpha = 1 - Math.exp(-5.5 * dt);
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
          ? 0.46
          : this.activeMood === 'cabaret' || this.isMusicPlaying
            ? 0.34 + energy.bass * 0.3
            : 0.13;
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
          mat.emissiveIntensity = 4.6;
        } else if (this.avatarMode === 'runway') {
          const pulse = Math.sin(elapsed * 9.5 + idx * 1.9);
          mat.emissiveIntensity = pulse > 0.86 ? 4.2 : 0.25;
        } else {
          mat.emissiveIntensity = 0.2;
        }
      });

      // Stage spotlight & chandelier crystal motion
      if (this.isMusicPlaying) {
        const lamp = this.stageSpotLight;
        const warmth = 0.5 + 0.5 * Math.sin(elapsed * 0.64);
        lamp.color.setRGB(1, 0.36 + warmth * 0.36, 0.63 - warmth * 0.22);
        const target = 1.15 + Math.min(1, energy.bass) * 0.85;
        lamp.intensity += (target - lamp.intensity) * (target > lamp.intensity ? 0.24 : 0.075);
      }

      this.backdropMat.uniforms.uTime.value = elapsed;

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

      // Optical post-processing uniforms
      if (this.opticalPass) {
        this.pointerRippleStrength = THREE.MathUtils.damp(this.pointerRippleStrength, 0, 3.8, dt);
        this.opticalPass.uniforms.uTime.value = elapsed;
        this.opticalPass.uniforms.uMouseRipple.value = this.pointerRippleStrength;
        this.opticalPass.uniforms.uAberration.value =
          this.avatarMode === 'runway' || this.isMusicPlaying
            ? 0.0028 + energy.bass * 0.0022
            : 0.0018;
      }
      if (this.bloomPass) {
        const baseBloom = this.activeMood === 'cabaret' ? 0.26 : this.activeMood === 'runway' ? 0.24 : 0.18;
        this.bloomPass.strength = this.avatarMode === 'runway' ? baseBloom + 0.05 : baseBloom;
      }
    }

    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.isDisposed = true;
    gsap.killTweensOf(this.doorAnimState);
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('click', this.handleClick);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.controls.dispose();
    this.composer?.dispose();
    this.backdropMesh.geometry.dispose();
    this.backdropMat.dispose();
    this.stageBaseGroup.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        const mat = child.material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else {
          mat.dispose();
        }
      }
    });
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
    this.studioTarget?.dispose();
    this.envMapTex.dispose();
    this.cdTextures['la-gata-coqueta'].dispose();
    this.cdTextures['im-the-queen'].dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
