/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {PhotoStrip} from './components/PhotoStrip';
import { AmbientControls } from './components/AmbientControls';
import { MissionChip } from './components/MissionChip';
import { ambientEngine, type AmbientZone } from './audio/ambientEngine';
import { applyMissionSnapshot, createMissionState, loadMissionState, type MissionSnapshot } from './game/missions';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { synthEngine, type SynthTrackId } from './audio/synthEngine';
import { ArchiveView } from './components/ArchiveView';
import { CollectorIntro } from './components/CollectorIntro';
import { DressUpPanel, type DressUpTabId } from './components/DressUpPanel';
import { MusicStudioModal } from './components/MusicStudioModal';
import { PauseModal } from './components/PauseModal';
import { PosterModal } from './components/PosterModal';
import { RhythmGameOverlay } from './components/RhythmGameOverlay';
import { RoomHUD } from './components/RoomHUD';
import { StoryDrawer } from './components/StoryDrawer';
import {
  DEFAULT_DOG_STYLE,
  DEFAULT_LOOK,
  MANSION_WINGS,
  ROOM_OBJECTS,
} from './content/manifest';
import type { Quality } from './engine/graphics';
import { QueenStage } from './engine/QueenStage';
import {
  applyLookChange,
  calculateRoomDiscoveryProgress,
  createInitialLookHistory,
  createRandomLookForTheme,
  deleteSavedLook,
  getSongMilestoneCue,
  redoLookChange,
  sanitizeDogStyle,
  sanitizeLookState,
  undoLookChange,
  upsertSavedLook,
  type LookHistoryState,
} from './game/rules';
import type {
  DogStyleState,
  GamePhase,
  LightingMood,
  MansionWingId,
  MichelleLookState,
  MissionState,
  RhythmLaneIndex,
  RhythmSummary,
  RoomObjectId,
  SavedLookEntry,
  ThemeTag,
  WardrobeSlot,
} from './types/queenhouse';

const LOOK_STORAGE_KEY = 'michelle_room_saved_look_v2';
const DOG_STORAGE_KEY = 'michelle_room_dog_style_v1';
const LOOKBOOK_STORAGE_KEY = 'michelle_room_lookbook_v1';
const RHYTHM_BEST_KEY = 'michelle_room_rhythm_best_v1';
const MISSIONS_STORAGE_KEY = 'michelle_room_missions_v1';
const MISSIONS_SOUND_KEY = 'michelle_room_missions_sound_v1';

function loadMissions(): MissionState {
  try {
    const raw = localStorage.getItem(MISSIONS_STORAGE_KEY);
    return raw ? loadMissionState(JSON.parse(raw)) : createMissionState();
  } catch {
    return createMissionState();
  }
}

function loadMissionSound(): boolean {
  try {
    return localStorage.getItem(MISSIONS_SOUND_KEY) !== '0';
  } catch {
    return true;
  }
}

function loadSavedLook(): MichelleLookState | undefined {
  try {
    const raw = localStorage.getItem(LOOK_STORAGE_KEY);
    if (!raw) return undefined;
    return sanitizeLookState(JSON.parse(raw) as Partial<MichelleLookState>);
  } catch {
    return undefined;
  }
}

function loadSavedDogStyle(): DogStyleState {
  try {
    const raw = localStorage.getItem(DOG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DOG_STYLE };
    return sanitizeDogStyle(JSON.parse(raw) as Partial<DogStyleState>);
  } catch {
    return { ...DEFAULT_DOG_STYLE };
  }
}

function loadSavedLookbook(): SavedLookEntry[] {
  try {
    const raw = localStorage.getItem(LOOKBOOK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry === 'object' && typeof entry.id === 'string')
      .slice(0, 12)
      .map((entry) => ({
        id: String(entry.id),
        name: typeof entry.name === 'string' ? entry.name.slice(0, 32) : 'Look Reina',
        look: sanitizeLookState(entry.look),
        dogStyle: entry.dogStyle ? sanitizeDogStyle(entry.dogStyle) : undefined,
        createdAt:
          typeof entry.createdAt === 'string' ? entry.createdAt : new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

function loadRhythmBestScore(): number {
  try {
    const raw = localStorage.getItem(RHYTHM_BEST_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : 0;
  } catch {
    return 0;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [quality, setQuality] = useState<Quality>('auto');
  const stageRef = useRef<QueenStage | null>(null);
  const coronationTimerRef = useRef<number | null>(null);

  const [phase, setPhase] = useState<GamePhase>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'playing';
    }
    return 'title';
  });

  const [lookHistory, setLookHistory] = useState<LookHistoryState>(() =>
    createInitialLookHistory(loadSavedLook())
  );
  const [dogStyle, setDogStyle] = useState<DogStyleState>(() => loadSavedDogStyle());
  const [savedLooks, setSavedLooks] = useState<SavedLookEntry[]>(() => loadSavedLookbook());
  const [rhythmBestScore, setRhythmBestScore] = useState<number>(() => loadRhythmBestScore());
  const [rhythmSummary, setRhythmSummary] = useState<RhythmSummary | null>(null);

  const [challengeId, setChallengeId] = useState<ThemeTag>('pink-princess');
  const [activeSlot, setActiveSlot] = useState<DressUpTabId>('dress');
  const [isDressUpOpen, setIsDressUpOpen] = useState(false);
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [isRhythmGameOpen, setIsRhythmGameOpen] = useState(false);

  const [hoveredObjectId, setHoveredObjectId] = useState<RoomObjectId | null>(null);
  const [selectedObjectId, setSelectedObjectId] = useState<RoomObjectId | null>(null);
  const [discoveredIds, setDiscoveredIds] = useState<RoomObjectId[]>([]);

  const [activeWing, setActiveWing] = useState<MansionWingId>('bedroom');
  const [isCinematicTour, setIsCinematicTour] = useState(false);
  const [lightingMood, setLightingMood] = useState<LightingMood>('daylight');
  const [isMuted, setIsMuted] = useState(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [activeTrackId, setActiveTrackId] = useState<SynthTrackId>('la-gata-coqueta');

  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [stageUnavailable, setStageUnavailable] = useState(false);
  const [isRunwayActive, setIsRunwayActive] = useState(false);
  const [photoOpen,setPhotoOpen]=useState(false);
  const [posterSnapshot, setPosterSnapshot] = useState<string | null>(null);
  const [musicElapsedSec, setMusicElapsedSec] = useState(0);
  const [missionState, setMissionState] = useState<MissionState>(() => loadMissions());
  const [missionSound, setMissionSound] = useState<boolean>(() => loadMissionSound());
  const [wingsVisited, setWingsVisited] = useState<MansionWingId[]>(['bedroom']);
  const [themesTried, setThemesTried] = useState<ThemeTag[]>(['pink-princess']);
  const [moodsSeen, setMoodsSeen] = useState<LightingMood[]>(['daylight']);
  const [hasCapturedPhoto, setHasCapturedPhoto] = useState(false);
  const [hasWonCoronation, setHasWonCoronation] = useState(false);
  const [ambientOn, setAmbientOn] = useState(false);
  const [ambientVolume, setAmbientVolume] = useState(0.55);
  const [theaterMode, setTheaterMode] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);

  // Sync game state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  // Persist mission progress
  useEffect(() => {
    try {
      localStorage.setItem(MISSIONS_STORAGE_KEY, JSON.stringify(missionState));
    } catch {
      // Ignore storage quota errors
    }
  }, [missionState]);

  useEffect(() => {
    try {
      localStorage.setItem(MISSIONS_SOUND_KEY, missionSound ? '1' : '0');
    } catch {
      // Ignore storage quota errors
    }
  }, [missionSound]);

  // Track exploration progress for missions
  useEffect(() => {
    setWingsVisited((prev) => (prev.includes(activeWing) ? prev : [...prev, activeWing]));
  }, [activeWing]);
  useEffect(() => {
    setThemesTried((prev) => (prev.includes(challengeId) ? prev : [...prev, challengeId]));
  }, [challengeId]);
  useEffect(() => {
    setMoodsSeen((prev) => (prev.includes(lightingMood) ? prev : [...prev, lightingMood]));
  }, [lightingMood]);

  // Evaluate missions whenever a tracked metric changes
  const missionSnap: MissionSnapshot = {
    discoveredCount: discoveredIds.length,
    totalCount: ROOM_OBJECTS.length,
    wingsVisited,
    themesTried,
    rhythmBestScore,
    hasSavedLook: savedLooks.length > 0,
    hasCapturedPhoto,
    hasWonCoronation,
    lightingMoodsSeen: moodsSeen,
  };
  const missionResult = applyMissionSnapshot(missionState, missionSnap);
  const [missionToast, setMissionToast] = useState<string | null>(null);
  useEffect(() => {
    if (missionResult.newlyCompleted.length === 0) return;
    setMissionState(missionResult.state);
    if (missionSound) synthEngine.playFanfare();
    const first = missionResult.newlyCompleted[0];
    setMissionToast(`✦ Misión completada: ${first.mission.title} — ${first.mission.reward.congrats}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missionResult.newlyCompleted.length, missionState, missionSound]);
  useEffect(() => {
    if (!missionToast) return;
    const id = window.setTimeout(() => setMissionToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [missionToast]);

  // Clear pending coronation timer on unmount
  useEffect(() => {
    return () => {
      if (coronationTimerRef.current !== null) {
        window.clearTimeout(coronationTimerRef.current);
      }
    };
  }, []);

  // Sync lyric milestone timer when music is playing
  useEffect(() => {
    if (!isMusicPlaying) {
      setMusicElapsedSec(0);
      return;
    }
    const startAt = performance.now();
    const timer = window.setInterval(() => {
      setMusicElapsedSec((performance.now() - startAt) * 0.001);
    }, 350);
    return () => window.clearInterval(timer);
  }, [isMusicPlaying, activeTrackId]);

  // Persist look to localStorage & sync 3D avatar
  useEffect(() => {
    try {
      localStorage.setItem(LOOK_STORAGE_KEY, JSON.stringify(lookHistory.current));
    } catch {
      // Ignore storage quota errors
    }
    stageRef.current?.setLook(lookHistory.current);
  }, [lookHistory.current]);

  // Persist dog style to localStorage & sync 3D companion dog
  useEffect(() => {
    try {
      localStorage.setItem(DOG_STORAGE_KEY, JSON.stringify(dogStyle));
    } catch {
      // Ignore storage quota errors
    }
    stageRef.current?.setDogStyle(dogStyle);
  }, [dogStyle]);

  // Persist saved lookbook presets
  useEffect(() => {
    try {
      localStorage.setItem(LOOKBOOK_STORAGE_KEY, JSON.stringify(savedLooks));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedLooks]);

  const handleSelectObject = useCallback((id: RoomObjectId) => {
    synthEngine.playClick();
    setIsCinematicTour(false);
    setIsRhythmGameOpen(false);
    setSelectedObjectId(id);
    setDiscoveredIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    stageRef.current?.setCdHighlighted(id === 'cd-gata-coqueta' || id === 'cd-player');

    const obj = ROOM_OBJECTS.find((o) => o.id === id);
    if (obj) {
      stageRef.current?.focusPreset(obj.cameraPreset);
    }

    if (id === 'cat-figurine') {
      synthEngine.playMeow();
      setIsStudioOpen(false);
      setIsDressUpOpen(false);
    } else if (id === 'glam-dog') {
      synthEngine.playBark();
      stageRef.current?.triggerDogTrick('jump');
      setSelectedObjectId(null);
      setIsStudioOpen(false);
      setActiveSlot('pet');
      setIsDressUpOpen(true);
    } else if (id === 'recording-studio') {
      setSelectedObjectId(null);
      setIsDressUpOpen(false);
      setIsStudioOpen(true);
      setActiveWing('studio');
      stageRef.current?.focusWing('studio', 'studio-booth');
    } else if (id === 'wardrobe') {
      setIsStudioOpen(false);
      setActiveSlot('dress');
      setIsDressUpOpen(true);
    } else if (id === 'vanity') {
      setIsStudioOpen(false);
      setActiveSlot('makeup');
      setIsDressUpOpen(true);
    } else if (id === 'mirror') {
      setIsStudioOpen(false);
      stageRef.current?.setAvatarMode('mirror-spin');
    } else if (id === 'elevator-queen') {
      setIsStudioOpen(false);
      setIsDressUpOpen(false);
      setActiveWing('foyer');
      stageRef.current?.focusWing('foyer', 'grand-foyer');
    } else if (id === 'pink-pool') {
      setIsStudioOpen(false);
      setIsDressUpOpen(false);
      setActiveWing('rooftop');
      stageRef.current?.focusWing('rooftop', 'rooftop-pool');
    } else {
      setIsStudioOpen(false);
      stageRef.current?.setAvatarMode('idle');
    }
  }, []);

  const selectObjectRef = useRef(handleSelectObject);
  selectObjectRef.current = handleSelectObject;

  // Mount Three.js WebGL scene once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const startOpen = phase === 'playing';
    let stage: QueenStage;
    try {
      stage = new QueenStage(mount, lookHistory.current, startOpen, {
        onHoverObject: (id) => setHoveredObjectId(id),
        onSelectObject: (id) => selectObjectRef.current(id),
        onTourInterrupted: () => setIsCinematicTour(false),
      });
    } catch (error) {
      console.warn('MICHELLE’S ROOM: 3D stage unavailable', error);
      mount.replaceChildren();
      setStageUnavailable(true);
      return;
    }
    setQuality(stage.getQuality());
    stage.setDogStyle(dogStyle);
    stageRef.current = stage;

    return () => {
      stage.dispose();
      stageRef.current = null;
    };
    // Mount once; look and dog updates flow via stageRef.current setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    stageRef.current?.setActiveWing(activeWing);
  }, [activeWing]);

  // Sync paused state & audio
  useEffect(() => {
    stageRef.current?.setPaused(phase === 'paused');
    if (phase === 'paused') {
      synthEngine.setMuted(true);
    } else {
      synthEngine.setMuted(isMuted);
    }
  }, [phase, isMuted]);

  // Sonido ambiente: se enciende a petición y cambia de color según el ala
  useEffect(() => {
    if (!ambientOn) {
      ambientEngine.stop();
      return;
    }
    ambientEngine.start(activeWing as AmbientZone);
    return () => ambientEngine.stop();
  }, [ambientOn]);

  useEffect(() => {
    ambientEngine.setZone(activeWing as AmbientZone);
  }, [activeWing]);

  useEffect(() => {
    ambientEngine.setVolume(ambientVolume);
  }, [ambientVolume]);

  useEffect(() => {
    ambientEngine.setMuted(isMuted);
  }, [isMuted]);

  useEffect(() => () => ambientEngine.dispose(), []);

  const enterRoom = useCallback((focusObject?: RoomObjectId) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    document.body.dataset.state = 'playing';
    setPhase('playing');
    synthEngine.playSparkle();
    if (focusObject) {
      stageRef.current?.openCollectorBoxAndEnter('desk-miau');
      selectObjectRef.current(focusObject);
    } else {
      stageRef.current?.openCollectorBoxAndEnter('overview');
    }
  }, []);

  const toggleMusic = useCallback(
    (forceTrack?: SynthTrackId) => {
      const nextTrack = forceTrack ?? activeTrackId;
      if (forceTrack) setActiveTrackId(forceTrack);

      if (isMusicPlaying && !forceTrack) {
        synthEngine.stopTrack();
        setIsMusicPlaying(false);
        stageRef.current?.setMusicState(false, nextTrack);
      } else {
        synthEngine.startTrack(nextTrack);
        setIsMusicPlaying(true);
        stageRef.current?.setMusicState(true, nextTrack);
        setLightingMood('cabaret');
        stageRef.current?.setLightingMood('cabaret');
      }
    },
    [activeTrackId, isMusicPlaying]
  );

  const toggleLighting = useCallback(() => {
    synthEngine.playClick();
    setLightingMood((prev) => {
      const next: LightingMood =
        prev === 'daylight' ? 'cabaret' : prev === 'cabaret' ? 'runway' : 'daylight';
      stageRef.current?.setLightingMood(next);
      return next;
    });
  }, []);

  const handleSelectWing = useCallback((wingId: MansionWingId) => {
    synthEngine.playClick();
    setIsCinematicTour(false);
    setSelectedObjectId(null);
    setIsDressUpOpen(false);
    setIsStudioOpen(false);
    setIsRhythmGameOpen(false);
    setIsRunwayActive(wingId === 'catwalk');
    setActiveWing(wingId);

    const wing = MANSION_WINGS.find((w) => w.id === wingId) ?? MANSION_WINGS[0];
    stageRef.current?.setAvatarMode(wingId === 'catwalk' ? 'runway' : 'idle');
    stageRef.current?.focusWing(wingId, wing.preset);
  }, []);

  const handleToggleTour = useCallback(() => {
    synthEngine.playSparkle();
    setSelectedObjectId(null);
    setIsDressUpOpen(false);
    setIsStudioOpen(false);
    setIsRhythmGameOpen(false);
    setIsCinematicTour((prev) => {
      const next = !prev;
      stageRef.current?.setCinematicTour(next);
      return next;
    });
  }, []);

  const openDressUpTab = useCallback((tab: DressUpTabId) => {
    synthEngine.playClick();
    setIsCinematicTour(false);
    setSelectedObjectId(null);
    setIsStudioOpen(false);
    setIsRhythmGameOpen(false);
    setActiveSlot(tab);
    setIsDressUpOpen(true);
    if (tab === 'pet') {
      synthEngine.playBark();
      stageRef.current?.triggerDogTrick('jump');
      stageRef.current?.focusPreset('dog-corner');
      stageRef.current?.setAvatarMode('idle');
    } else if (tab === 'makeup' || tab === 'hair') {
      stageRef.current?.focusPreset('beauty-closeup');
      stageRef.current?.setAvatarMode('idle');
    } else {
      stageRef.current?.focusPreset('mirror');
      stageRef.current?.setAvatarMode('mirror-spin');
    }
  }, []);

  const openStudioModal = useCallback(() => {
    synthEngine.playClick();
    setIsCinematicTour(false);
    setSelectedObjectId(null);
    setIsDressUpOpen(false);
    setIsRhythmGameOpen(false);
    setIsStudioOpen(true);
    setActiveWing('studio');
    stageRef.current?.focusWing('studio', 'studio-booth');
  }, []);

  const startRunwaySequence = useCallback(() => {
    synthEngine.playFanfare();
    setIsCinematicTour(false);
    setSelectedObjectId(null);
    setIsDressUpOpen(false);
    setIsStudioOpen(false);
    setIsRhythmGameOpen(false);
    setIsRunwayActive(true);
    setActiveWing('catwalk');
    stageRef.current?.setLightingMood('runway');
    setLightingMood('runway');
    stageRef.current?.setAvatarMode('runway');
    stageRef.current?.focusWing('catwalk', 'runway');
    if (!isMusicPlaying) {
      synthEngine.startTrack('im-the-queen');
      setActiveTrackId('im-the-queen');
      setIsMusicPlaying(true);
      stageRef.current?.setMusicState(true, 'im-the-queen');
    }
  }, [isMusicPlaying]);

  const openRhythmGame = useCallback(() => {
    synthEngine.playFanfare();
    setIsCinematicTour(false);
    setSelectedObjectId(null);
    setIsDressUpOpen(false);
    setIsStudioOpen(false);
    setIsRunwayActive(false);
    setIsRhythmGameOpen(true);
    setActiveWing('catwalk');
    stageRef.current?.setLightingMood('runway');
    setLightingMood('runway');
    stageRef.current?.setAvatarMode('runway');
    stageRef.current?.focusWing('catwalk', 'runway');
    if (!isMusicPlaying) {
      synthEngine.startTrack(activeTrackId);
      setIsMusicPlaying(true);
      stageRef.current?.setMusicState(true, activeTrackId);
    }
  }, [activeTrackId, isMusicPlaying]);

  const triggerCoronation = useCallback(() => {
    synthEngine.playShutter();
    synthEngine.playFanfare();
    setIsCinematicTour(false);
    setIsStudioOpen(false);
    setIsDressUpOpen(false);
    setIsRhythmGameOpen(false);
    stageRef.current?.setAvatarMode('coronation');
    stageRef.current?.focusPreset('coronation');

    try {
      void confetti({
        particleCount: 95,
        spread: 75,
        origin: { y: 0.62 },
        colors: ['#E0218A', '#F7E7CE', '#D4AF37', '#FFFFFF'],
      });
    } catch {
      // Confetti canvas optional in minimal environments
    }

    if (coronationTimerRef.current !== null) {
      window.clearTimeout(coronationTimerRef.current);
    }
    coronationTimerRef.current = window.setTimeout(() => {
      coronationTimerRef.current = null;
      const snap = stageRef.current?.captureSnapshot() ?? null;
      setPosterSnapshot(snap);
      setHasWonCoronation(true);
      setIsRunwayActive(false);
      document.body.dataset.state = 'gameover';
      setPhase('gameover');
    }, 350);
  }, []);

  const handleRhythmHitCue = useCallback((lane: RhythmLaneIndex) => {
    stageRef.current?.triggerCelebrationPulse();
    if (lane === 2) {
      stageRef.current?.triggerPerfumeSpray();
    } else if (lane === 3) {
      stageRef.current?.triggerDogTrick('jump');
    }
  }, []);

  const handleRhythmBestScore = useCallback((score: number) => {
    setRhythmBestScore(score);
    try {
      localStorage.setItem(RHYTHM_BEST_KEY, String(score));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  // Global keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (phase === 'title' && tag !== 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        enterRoom();
        return;
      }

      if (phase === 'playing') {
        // Con un panel abierto (Fotomatón, Vestidor, Estudio, Archivo) Esc lo cierra
        // y las teclas de juego no se disparan detrás.
        const anyPanelOpen = photoOpen || isDressUpOpen || isStudioOpen || isArchiveOpen || missionsOpen;
        // La ficha de objeto (seleccionar un chip del tour) también se cierra con Esc
        // sin activar la pausa.
        if (e.key === 'Escape' && selectedObjectId !== null) {
          e.preventDefault();
          setSelectedObjectId(null);
          return;
        }
        if (anyPanelOpen) {
          if (e.key === 'Escape') {
            e.preventDefault();
            setPhotoOpen(false);
            setIsDressUpOpen(false);
            setIsStudioOpen(false);
            setIsArchiveOpen(false);
            setMissionsOpen(false);
          }
          return;
        }
        if (e.key.toLowerCase() === 'c' && !isRhythmGameOpen) {
          setTheaterMode((prev) => !prev);
          setMissionsOpen(false);
          return;
        }
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          if (isRhythmGameOpen) {
            setIsRhythmGameOpen(false);
            stageRef.current?.setAvatarMode('idle');
            stageRef.current?.focusPreset('overview');
          } else if (theaterMode) {
            setTheaterMode(false);
          } else {
            setPhase('paused');
          }
        } else if (e.key.toLowerCase() === 'm') {
          setIsMuted((prev) => !prev);
        } else if (e.key.toLowerCase() === 'h' && !isRhythmGameOpen) {
          setIsDockCollapsed((prev) => !prev);
        } else if (
          e.key === 'ArrowLeft' ||
          (!isRhythmGameOpen && e.key.toLowerCase() === 'a')
        ) {
          setIsCinematicTour(false);
          stageRef.current?.nudgeOrbit(-0.14, 0);
        } else if (
          e.key === 'ArrowRight' ||
          (!isRhythmGameOpen && e.key.toLowerCase() === 'd')
        ) {
          setIsCinematicTour(false);
          stageRef.current?.nudgeOrbit(0.14, 0);
        } else if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
          setIsCinematicTour(false);
          stageRef.current?.nudgeOrbit(0, -0.08);
        } else if (
          e.key === 'ArrowDown' ||
          (!isRhythmGameOpen && e.key.toLowerCase() === 's')
        ) {
          setIsCinematicTour(false);
          stageRef.current?.nudgeOrbit(0, 0.08);
        }
      } else if (phase === 'paused' && (e.key === 'Escape' || e.key.toLowerCase() === 'p')) {
        e.preventDefault();
        setPhase('playing');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    enterRoom,
    isRhythmGameOpen,
    photoOpen,
    isDressUpOpen,
    isStudioOpen,
    isArchiveOpen,
    missionsOpen,
    selectedObjectId,
    theaterMode,
  ]);

  const discovery = calculateRoomDiscoveryProgress(discoveredIds);

  if (stageUnavailable) {
    return <ArchiveView stageUnavailable onClose={() => window.location.reload()} onJumpToObject={() => undefined} />;
  }

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#1a0b14]">
      {/* Dedicated Empty WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        data-testid="michelle-room-canvas"
        className="absolute inset-0 h-full w-full"
      />

      {/* Title Screen: Live 3D Collector's Box + Left-Docked Editorial Card */}
      {phase === 'title' && (
        <CollectorIntro
          onStart={() => enterRoom()}
          onDirectMiau={() => enterRoom('laptop-miau')}
        />
      )}

      {/* Active Gameplay HUD */}
      {phase === 'playing' && !isArchiveOpen && (
        <>
          {photoOpen && (
            <PhotoStrip
              highResolution={quality === 'max'}
              trackId={activeTrackId}
              pose={(id) => stageRef.current?.focusPreset(id)}
              capture={() => {
                setHasCapturedPhoto(true);
                return stageRef.current?.captureCurrentFrame();
              }}
              close={() => setPhotoOpen(false)}
            />
          )}
          <div className="pointer-events-none fixed top-[4.65rem] sm:top-24 left-4 sm:left-5 z-20">
            <MissionChip
              progress={missionResult.progress}
              soundOn={missionSound}
              onToggleSound={() => setMissionSound((p) => !p)}
              open={missionsOpen}
              onOpenChange={setMissionsOpen}
            />
          </div>
          {!theaterMode && !isRunwayActive && (
            <div className="pointer-events-none fixed top-[8.6rem] sm:top-[4.65rem] right-4 sm:right-5 z-20">
              <AmbientControls
                enabled={ambientOn}
                volume={ambientVolume}
                onToggle={() => setAmbientOn((p) => !p)}
                onVolumeChange={setAmbientVolume}
              />
            </div>
          )}
          {missionToast && (
            <div
              role="status"
              className="pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-30 rounded-full border border-[#d4af37] bg-[#1a0b14]/95 px-4 py-2 text-xs font-semibold text-[#f7e7ce] shadow-2xl"
            >
              {missionToast}
            </div>
          )}
          {theaterMode && (
            <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-center pb-4">
              <button
                type="button"
                onClick={() => setTheaterMode(false)}
                className="pointer-events-auto rounded-full border border-[#d4af37]/60 px-4 py-2 text-xs font-semibold text-[#f7e7ce] shadow-xl cursor-pointer transition-colors hover:bg-[#3a162c]"
                style={{ backgroundColor: 'rgba(26, 11, 20, 0.85)' }}
              >
                Salir del modo cine · C
              </button>
            </div>
          )}
          {!theaterMode && (
          <RoomHUD
            onPhoto={()=>setPhotoOpen(true)}
            hoveredObjectId={hoveredObjectId}
            selectedObjectId={selectedObjectId}
            activeWing={activeWing}
            isCinematicTour={isCinematicTour}
            discoveredCount={discovery.discovered}
            totalCount={discovery.total}
            lightingMood={lightingMood}
            isMuted={isMuted}
            isMusicPlaying={isMusicPlaying}
            isDockCollapsed={isDockCollapsed}
            onToggleDock={() => setIsDockCollapsed((p) => !p)}
            onToggleLighting={toggleLighting}
            onToggleMute={() => setIsMuted((p) => !p)}
            onToggleTour={handleToggleTour}
            onSelectWing={handleSelectWing}
            onOpenArchive={() => setIsArchiveOpen(true)}
            onPause={() => setPhase('paused')}
            onToggleTheater={() => setTheaterMode((p) => !p)}
            isTheaterMode={theaterMode}
            onSelectObject={handleSelectObject}
            onOpenDressUp={() => openDressUpTab('dress')}
            onOpenDogDressUp={() => openDressUpTab('pet')}
            onOpenMusic={() => handleSelectObject('cd-gata-coqueta')}
            onOpenStudio={openStudioModal}
            onOpenRhythmGame={openRhythmGame}
            onOpenMiau={() => handleSelectObject('laptop-miau')}
            onStartRunway={startRunwaySequence}
            onResetCamera={() => {
              setIsCinematicTour(false);
              setSelectedObjectId(null);
              setIsRunwayActive(false);
              setIsRhythmGameOpen(false);
              setActiveWing('bedroom');
              stageRef.current?.setCdHighlighted(false);
              stageRef.current?.setAvatarMode('idle');
              stageRef.current?.focusPreset('overview');
            }}
          />
          )}

          {/* Synchronized Lyric Cue Chip during Music Playback */}
          {isMusicPlaying && !isRunwayActive && !isRhythmGameOpen && (
            <div
              className="pointer-events-none fixed top-[4.65rem] left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 rounded-full border border-[#e0218a]/65 px-4 py-1.5 text-xs shadow-lg"
              style={{ backgroundColor: 'rgba(26, 11, 20, 0.9)' }}
            >
              <span className="font-display font-bold text-[#fff9fc]">
                {
                  getSongMilestoneCue(
                    musicElapsedSec,
                    synthEngine.getActiveBpm()
                  ).cue
                }
              </span>
              <span className="hidden sm:inline text-[11px] text-[#f6c3db]">
                ·{' '}
                {
                  getSongMilestoneCue(
                    musicElapsedSec,
                    synthEngine.getActiveBpm()
                  ).actionHint
                }
              </span>
            </div>
          )}

          {/* Runway Live Action Bar */}
          {isRunwayActive && !isRhythmGameOpen && (
            <div
              className="fixed top-[4.65rem] right-4 sm:right-5 z-20 flex items-center gap-2.5 rounded-2xl border border-[#d4af37] px-3.5 py-2 shadow-2xl"
              style={{ backgroundColor: 'rgba(26, 11, 20, 0.94)' }}
            >
              <span className="hidden sm:inline text-xs font-semibold text-[#f7e7ce] whitespace-nowrap">
                Desfile en Pasarela
              </span>
              <button
                type="button"
                onClick={openRhythmGame}
                className="rounded-xl border border-[#e0218a]/70 bg-[#e0218a]/25 px-3 py-2 text-xs font-semibold text-[#fff9fc] transition-colors hover:bg-[#e0218a]/45 cursor-pointer whitespace-nowrap shrink-0"
              >
                Juego Ritmo
              </button>
              <button
                type="button"
                onClick={() => {
                  setRhythmSummary(null);
                  triggerCoronation();
                }}
                className="rounded-xl bg-[#d4af37] px-4 py-2 text-xs font-bold text-[#1a0b14] transition-colors hover:bg-[#e8c652] cursor-pointer whitespace-nowrap shrink-0"
              >
                Coronar y Tomar Foto
              </button>
            </div>
          )}

          {/* Object Story Drawer */}
          <StoryDrawer
            objectId={selectedObjectId}
            activeTrackId={activeTrackId}
            isMusicPlaying={isMusicPlaying}
            onSelectTrack={(trackId) => toggleMusic(trackId)}
            onToggleMusic={() => toggleMusic()}
            onOpenDressUp={(tab) => {
              stageRef.current?.setCdHighlighted(false);
              openDressUpTab(tab);
            }}
            onOpenStudio={openStudioModal}
            onStartRunway={startRunwaySequence}
            onToggleLighting={toggleLighting}
            onClose={() => {
              setSelectedObjectId(null);
              stageRef.current?.setCdHighlighted(false);
              stageRef.current?.setAvatarMode('idle');
              stageRef.current?.focusPreset('overview');
            }}
          />

          {/* Interactive Recording Studio & Stem Mixer Drawer */}
          <MusicStudioModal
            isOpen={isStudioOpen}
            activeTrackId={activeTrackId}
            isMusicPlaying={isMusicPlaying}
            onSelectTrack={(trackId) => toggleMusic(trackId)}
            onToggleMusic={() => toggleMusic()}
            onJumpToStudioBooth={() => {
              setActiveWing('studio');
              stageRef.current?.focusWing('studio', 'studio-booth');
            }}
            onSprayPerfume={() => {
              synthEngine.playPerfumeChiff();
              stageRef.current?.triggerPerfumeSpray();
            }}
            onDogTrick={() => {
              synthEngine.playBark();
              stageRef.current?.triggerDogTrick('spin');
            }}
            onTriggerPosePulse={() => {
              synthEngine.playVocalChop();
              stageRef.current?.triggerCelebrationPulse();
            }}
            onClose={() => {
              setIsStudioOpen(false);
              stageRef.current?.focusPreset('overview');
            }}
          />

          {/* Dress-Up, Pose, Companion Dog & Lookbook Panel */}
          <DressUpPanel
            isOpen={isDressUpOpen}
            activeSlot={activeSlot}
            look={lookHistory.current}
            dogStyle={dogStyle}
            savedLooks={savedLooks}
            challengeId={challengeId}
            canUndo={lookHistory.past.length > 0}
            canRedo={lookHistory.future.length > 0}
            onChangeSlot={(nextSlot) => {
              setActiveSlot(nextSlot);
              if (nextSlot === 'pet') {
                stageRef.current?.focusPreset('dog-corner');
                stageRef.current?.setAvatarMode('idle');
              } else if (nextSlot === 'makeup' || nextSlot === 'hair') {
                stageRef.current?.focusPreset('beauty-closeup');
                stageRef.current?.setAvatarMode('idle');
              } else {
                stageRef.current?.focusPreset('mirror');
                stageRef.current?.setAvatarMode('mirror-spin');
              }
            }}
            onChangeChallenge={setChallengeId}
            onSelectItem={(slot, itemId) => {
              synthEngine.playSparkle();
              const keyMap: Record<WardrobeSlot, keyof MichelleLookState> = {
                dress: 'dressId',
                hair: 'hairId',
                makeup: 'makeupId',
                heels: 'heelsId',
                crown: 'crownId',
                jewelry: 'jewelryId',
              };
              const clearOverrides: Partial<MichelleLookState> =
                slot === 'dress'
                  ? { dressPrimaryOverride: undefined, dressSecondaryOverride: undefined }
                  : slot === 'hair'
                    ? { hairPrimaryOverride: undefined, hairHighlightOverride: undefined }
                    : slot === 'makeup'
                      ? { lipColorOverride: undefined }
                      : slot === 'heels'
                        ? { heelColorOverride: undefined }
                        : {};
              setLookHistory((prev) =>
                applyLookChange(prev, {
                  ...prev.current,
                  ...clearOverrides,
                  [keyMap[slot]]: itemId,
                })
              );
            }}
            onUpdateLook={(patch) => {
              setLookHistory((prev) =>
                applyLookChange(prev, {
                  ...prev.current,
                  ...patch,
                })
              );
            }}
            onUpdateDogStyle={(patch) => {
              synthEngine.playSparkle();
              setDogStyle((prev) => sanitizeDogStyle({ ...prev, ...patch }));
            }}
            onTriggerDogTrick={(trick) => {
              synthEngine.playBark();
              stageRef.current?.triggerDogTrick(trick);
            }}
            onSaveLook={(name) => {
              synthEngine.playSparkle();
              setSavedLooks((prev) => upsertSavedLook(prev, name, lookHistory.current, dogStyle));
            }}
            onLoadSavedLook={(entry) => {
              synthEngine.playSparkle();
              setLookHistory((prev) => applyLookChange(prev, entry.look));
              if (entry.dogStyle) {
                setDogStyle(sanitizeDogStyle(entry.dogStyle));
              }
            }}
            onDeleteSavedLook={(id) => {
              synthEngine.playClick();
              setSavedLooks((prev) => deleteSavedLook(prev, id));
            }}
            onSprayPerfume={() => {
              synthEngine.playPerfumeChiff();
              stageRef.current?.triggerPerfumeSpray();
            }}
            onUndo={() => setLookHistory((prev) => undoLookChange(prev))}
            onRedo={() => setLookHistory((prev) => redoLookChange(prev))}
            onRandomize={() => {
              synthEngine.playSparkle();
              setLookHistory((prev) =>
                applyLookChange(prev, {
                  ...createRandomLookForTheme(challengeId),
                  fabricFinish: prev.current.fabricFinish ?? 'satin',
                  pose: prev.current.pose ?? 'classic',
                })
              );
            }}
            onReset={() => {
              setLookHistory((prev) => applyLookChange(prev, DEFAULT_LOOK));
              setDogStyle({ ...DEFAULT_DOG_STYLE });
            }}
            onLaunchRunway={startRunwaySequence}
            onClose={() => {
              setIsDressUpOpen(false);
              stageRef.current?.setAvatarMode('idle');
              stageRef.current?.focusPreset('overview');
            }}
          />

          {/* Runway Rhythm & Pose Game */}
          <RhythmGameOverlay
            isOpen={isRhythmGameOpen}
            trackId={activeTrackId}
            bestScore={rhythmBestScore}
            onBestScore={handleRhythmBestScore}
            onHitCue={handleRhythmHitCue}
            onCompleteCoronation={(summary) => {
              setRhythmSummary(summary);
              triggerCoronation();
            }}
            onClose={() => {
              setIsRhythmGameOpen(false);
              stageRef.current?.setAvatarMode('idle');
              stageRef.current?.focusPreset('overview');
            }}
          />
        </>
      )}

      {/* Accessible 2D Archive Mode */}
      {isArchiveOpen && (
        <ArchiveView
          onClose={() => setIsArchiveOpen(false)}
          onJumpToObject={(id) => {
            setIsArchiveOpen(false);
            handleSelectObject(id);
          }}
        />
      )}

      {/* Pause Modal */}
      {phase === 'paused' && (
        <PauseModal
          quality={quality}
          onQuality={mode => {
            stageRef.current?.setQuality(mode);
            setQuality(mode);
          }}
          discoveredCount={discovery.discovered}
          totalCount={discovery.total}
          onResume={() => setPhase('playing')}
          onRestart={() => {
            setLookHistory(createInitialLookHistory());
            setDogStyle({ ...DEFAULT_DOG_STYLE });
            setSelectedObjectId(null);
            setIsDressUpOpen(false);
            setIsStudioOpen(false);
            setIsRhythmGameOpen(false);
            setIsRunwayActive(false);
            setIsCinematicTour(false);
            setActiveWing('bedroom');
            stageRef.current?.setCdHighlighted(false);
            stageRef.current?.setAvatarMode('idle');
            stageRef.current?.focusPreset('overview');
            setPhase('playing');
          }}
          onReturnToBox={() => {
            setIsRunwayActive(false);
            setSelectedObjectId(null);
            setIsDressUpOpen(false);
            setIsStudioOpen(false);
            setIsRhythmGameOpen(false);
            setIsCinematicTour(false);
            stageRef.current?.setCdHighlighted(false);
            setActiveWing('bedroom');
            stageRef.current?.closeCollectorBoxForTitle();
            setPhase('title');
          }}
        />
      )}

      {/* Coronation Victory & Poster Generator */}
      {phase === 'gameover' && (
        <PosterModal
          look={lookHistory.current}
          challengeId={challengeId}
          snapshotDataUrl={posterSnapshot}
          rhythmSummary={rhythmSummary}
          onPlayAgain={() => {
            document.body.dataset.state = 'playing';
            setRhythmSummary(null);
            setPhase('playing');
            setActiveSlot('dress');
            setIsDressUpOpen(true);
            stageRef.current?.setAvatarMode('mirror-spin');
            stageRef.current?.focusPreset('mirror');
          }}
          onBackToRoom={() => {
            document.body.dataset.state = 'playing';
            setPhase('playing');
            stageRef.current?.setAvatarMode('idle');
            stageRef.current?.focusPreset('overview');
          }}
        />
      )}
    </main>
  );
}
