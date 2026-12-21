import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Check,
  Code2,
  Eye,
  FolderOpen,
  Mic,
  MicOff,
  Minimize2,
  Move,
  Pause,
  Play,
  RotateCcw,
  Save,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CanvasEditorOverlay } from './components/CanvasEditorOverlay';
import { ExportModal } from './components/ExportModal';
import { Inspector, type InspectorTab } from './components/Inspector';
import { ProjectsDrawer } from './components/ProjectsDrawer';
import { Timeline } from './components/Timeline';
import { auth, googleProvider, testConnection } from './lib/firebase';
import { StageComposition, type StageCompositionProps } from './remotion/StageComposition';
import {
  createUserProject,
  deleteUserProject,
  listUserProjects,
  renameUserProject,
  saveUserProject,
} from './services/projectsService';
import {
  createLayerFromKind,
  type CustomLayer,
  type ShapeCatalogItem,
} from './types/layers';
import {
  buildProjectPayloadHash,
  generateProjectId,
  sanitizeLayersForFirestore,
  sanitizeProjectName,
  sanitizePropsForFirestore,
  type SaveStatus,
  type StudioProject,
} from './types/projects';
import {
  ASPECT_RATIOS,
  COMPOSITIONS,
  PALETTES,
  formatTimecode,
  type AspectRatioId,
  type CompositionId,
  type StudioProps,
} from './types/studio';
import {
  DEFAULT_PUEBLO_AUDIO_MIX,
  puebloAudio,
  type PuebloAudioMix,
} from './utils/ambientAudio';
import {
  DEFAULT_MEADOW_AUDIO_MIX,
  meadowAudio,
  type MeadowAudioMix,
} from './utils/dreamAudio';
import {
  DEFAULT_SOLOLOCO_AUDIO_MIX,
  soloLocoAudio,
  type SoloLocoAudioMix,
} from './utils/soloLocoAudio';

const COMPOSITION_ORDER: CompositionId[] = [
  'sololoco3d',
  'meadow3d',
  'blank',
  'pueblo',
  'gyro3d',
  'monoliths3d',
  'editorial',
  'data',
];

function getDefaultPropsFor(id: CompositionId): StudioProps {
  const cfg = COMPOSITIONS[id];
  return {
    title: cfg.defaultTitle,
    subtitle: cfg.defaultSubtitle,
    kicker: cfg.defaultKicker,
    paletteId: cfg.defaultPalette,
    sceneFont: cfg.defaultFont,
    damping: 16,
    stiffness: 110,
    showGuides: id === 'blank',
    showGrain: id !== 'blank',
    fps: 30,
    durationSec: cfg.defaultDurationSec,
    aspectRatio: id === 'meadow3d' || id === 'sololoco3d' ? '2.39:1' : '16:9',
    cameraPreset: 'orbit',
    spinSpeed: 1,
    bgColor: id === 'blank' ? '#09090B' : undefined,
    fadeEdges: false,
  };
}

export default function App() {
  const [compositionId, setCompositionId] = useState<CompositionId>('sololoco3d');
  const [propsMap, setPropsMap] = useState<Record<CompositionId, StudioProps>>(() => ({
    sololoco3d: getDefaultPropsFor('sololoco3d'),
    meadow3d: getDefaultPropsFor('meadow3d'),
    blank: getDefaultPropsFor('blank'),
    pueblo: getDefaultPropsFor('pueblo'),
    gyro3d: getDefaultPropsFor('gyro3d'),
    monoliths3d: getDefaultPropsFor('monoliths3d'),
    editorial: getDefaultPropsFor('editorial'),
    data: getDefaultPropsFor('data'),
  }));

  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [loop, setLoop] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [meadowMix, setMeadowMix] = useState<MeadowAudioMix>(() => ({
    ...DEFAULT_MEADOW_AUDIO_MIX,
  }));
  const [soloLocoMix, setSoloLocoMix] = useState<SoloLocoAudioMix>(() => ({
    ...DEFAULT_SOLOLOCO_AUDIO_MIX,
  }));
  const [puebloMix, setPuebloMix] = useState<PuebloAudioMix>(() => ({
    ...DEFAULT_PUEBLO_AUDIO_MIX,
  }));
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const [layersMap, setLayersMap] = useState<Record<CompositionId, CustomLayer[]>>({
    sololoco3d: [],
    meadow3d: [],
    blank: [],
    pueblo: [],
    gyro3d: [],
    monoliths3d: [],
    editorial: [],
    data: [],
  });
  const [undoStack, setUndoStack] = useState<CustomLayer[][]>([]);
  const [redoStack, setRedoStack] = useState<CustomLayer[][]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('escena');
  const [editLayersMode, setEditLayersMode] = useState(true);

  // Firebase Auth & reusable projects state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [projects, setProjects] = useState<StudioProject[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [projectError, setProjectError] = useState<string | null>(null);
  const lastSavedHashRef = useRef<string>('');
  const skipNextAutoSaveRef = useRef(false);

  const playerRef = useRef<PlayerRef>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 800,
    height: 450,
  });

  const activeConfig = COMPOSITIONS[compositionId];
  const activeProps = propsMap[compositionId];
  const activeLayers = layersMap[compositionId];
  const activeFormat = ASPECT_RATIOS[activeProps.aspectRatio];
  const durationInFrames = activeProps.durationSec * activeProps.fps;
  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  );

  // Test Firestore connection once on boot & subscribe to Firebase Auth
  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load user's saved projects when signed in (keeping any session-only drafts)
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setProjects((prev) => prev.filter((p) => p.isLocalOnly));
      setSaveStatus('idle');
      return;
    }

    let cancelled = false;
    setLoadingProjects(true);
    setProjectError(null);

    listUserProjects(user.uid)
      .then((cloudProjects) => {
        if (cancelled) return;
        setProjects((prev) => {
          const locals = prev.filter((p) => p.isLocalOnly);
          return [...locals, ...cloudProjects];
        });
      })
      .catch(() => {
        if (cancelled) return;
        setProjectError('No se pudieron cargar tus proyectos de la nube.');
      })
      .finally(() => {
        if (!cancelled) setLoadingProjects(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Debounced autosave for active project (never writes on keystrokes/drags/playback ticks)
  useEffect(() => {
    if (!activeProjectId || !activeProject) return;

    const cleanProps = sanitizePropsForFirestore(activeProps, voiceEnabled);
    const cleanLayers = sanitizeLayersForFirestore(activeLayers);
    const nextHash = buildProjectPayloadHash(
      activeProject.name,
      compositionId,
      cleanProps,
      cleanLayers
    );

    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      lastSavedHashRef.current = nextHash;
      return;
    }

    if (nextHash === lastSavedHashRef.current) return;

    // Local-only draft: sync in memory immediately
    if (activeProject.isLocalOnly || !user) {
      lastSavedHashRef.current = nextHash;
      const now = Date.now();
      setProjects((prev) =>
        prev.map((p) =>
          p.id === activeProjectId
            ? {
                ...p,
                compositionId,
                props: cleanProps,
                layers: cleanLayers,
                updatedAtMs: now,
              }
            : p
        )
      );
      return;
    }

    setSaveStatus('unsaved');
    const targetId = activeProject.id;
    const targetName = activeProject.name;
    const timer = window.setTimeout(async () => {
      setSaveStatus('saving');
      setProjectError(null);
      try {
        await saveUserProject({
          id: targetId,
          name: targetName,
          compositionId,
          props: cleanProps,
          layers: cleanLayers,
        });
        lastSavedHashRef.current = nextHash;
        const now = Date.now();
        setProjects((prev) =>
          prev
            .map((p) =>
              p.id === targetId
                ? {
                    ...p,
                    compositionId,
                    props: cleanProps,
                    layers: cleanLayers,
                    updatedAtMs: now,
                  }
                : p
            )
            .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
        );
        setSaveStatus('saved');
      } catch {
        setSaveStatus('error');
        setProjectError('No se pudieron guardar los cambios en la nube.');
      }
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [
    activeProjectId,
    activeProject,
    user,
    compositionId,
    activeProps,
    activeLayers,
    voiceEnabled,
  ]);

  // Measure the available stage space so 16:9, 1:1, and 9:16 never collapse in flexbox
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const padX = isFullscreen ? 24 : 32;
      const padY = isFullscreen ? 20 : 24;
      const availW = Math.max(240, rect.width - padX);
      const availH = Math.max(220, rect.height - padY);

      const targetRatio = activeFormat.width / activeFormat.height;
      let width = availW;
      let height = width / targetRatio;

      if (height > availH) {
        height = availH;
        width = height * targetRatio;
      }

      if (!isFullscreen && activeProps.aspectRatio === '16:9' && width > 980) {
        width = 980;
        height = width / targetRatio;
      } else if (!isFullscreen && activeProps.aspectRatio === '2.39:1' && width > 1060) {
        width = 1060;
        height = width / targetRatio;
      }

      setStageSize({
        width: Math.max(180, Math.round(width)),
        height: Math.max(180, Math.round(height)),
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    window.addEventListener('resize', updateSize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [activeFormat.width, activeFormat.height, activeProps.aspectRatio, isFullscreen]);

  // Synchronize procedural Web Audio soundscapes for film scenes
  useEffect(() => {
    if (compositionId === 'pueblo' && audioEnabled && isPlaying) {
      meadowAudio.stop();
      soloLocoAudio.stop();
      puebloAudio.start();
    } else if (compositionId === 'meadow3d' && audioEnabled && isPlaying) {
      puebloAudio.stop();
      soloLocoAudio.stop();
      meadowAudio.start();
    } else if (compositionId === 'sololoco3d' && audioEnabled && isPlaying) {
      puebloAudio.stop();
      meadowAudio.stop();
      soloLocoAudio.start();
    } else {
      puebloAudio.stop();
      meadowAudio.stop();
      soloLocoAudio.stop();
    }
    return () => {
      puebloAudio.stop();
      meadowAudio.stop();
      soloLocoAudio.stop();
    };
  }, [compositionId, audioEnabled, isPlaying]);

  // Resume suspended Web Audio cleanly on first user gesture for 3D film scenes
  useEffect(() => {
    if (
      (compositionId !== 'meadow3d' && compositionId !== 'sololoco3d') ||
      !audioEnabled ||
      !isPlaying
    ) {
      return;
    }
    const unlock = () => {
      if (compositionId === 'meadow3d') meadowAudio.start();
      else soloLocoAudio.start();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [compositionId, audioEnabled, isPlaying]);

  // Push real-time mixer changes straight into Web Audio nodes
  useEffect(() => {
    meadowAudio.setMix(meadowMix);
  }, [meadowMix]);

  useEffect(() => {
    soloLocoAudio.setMix(soloLocoMix);
  }, [soloLocoMix]);

  useEffect(() => {
    puebloAudio.setMix(puebloMix);
  }, [puebloMix]);

  useEffect(() => {
    if (!audioEnabled || !isPlaying) return;
    const progress = currentFrame / Math.max(1, durationInFrames - 1);
    if (compositionId === 'pueblo') {
      puebloAudio.updateScriptTime(progress * 50);
    } else if (compositionId === 'meadow3d') {
      meadowAudio.updateProgress(progress, activeProps.spinSpeed);
    } else if (compositionId === 'sololoco3d') {
      soloLocoAudio.updateProgress(progress);
    }
  }, [compositionId, audioEnabled, isPlaying, currentFrame, durationInFrames, activeProps.spinSpeed]);

  const inputProps: StageCompositionProps = useMemo(
    () => ({
      compositionId,
      title: activeProps.title,
      subtitle: activeProps.subtitle,
      kicker: activeProps.kicker,
      palette: PALETTES[activeProps.paletteId],
      sceneFont: activeProps.sceneFont,
      damping: activeProps.damping,
      stiffness: activeProps.stiffness,
      showGuides: activeProps.showGuides,
      showGrain: activeProps.showGrain,
      cameraPreset: activeProps.cameraPreset,
      spinSpeed: activeProps.spinSpeed,
      voiceEnabled,
      bgColor: activeProps.bgColor,
      fadeEdges: activeProps.fadeEdges,
      customLayers: activeLayers,
    }),
    [compositionId, activeProps, voiceEnabled, activeLayers]
  );

  // Sync Remotion Player events with custom timeline controls
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    const handleFrameUpdate = (e: { detail: { frame: number } }) => {
      setCurrentFrame(e.detail.frame);
    };
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      if (!loop) setIsPlaying(false);
    };

    player.addEventListener('frameupdate', handleFrameUpdate);
    player.addEventListener('play', handlePlay);
    player.addEventListener('pause', handlePause);
    player.addEventListener('ended', handleEnded);

    return () => {
      player.removeEventListener('frameupdate', handleFrameUpdate);
      player.removeEventListener('play', handlePlay);
      player.removeEventListener('pause', handlePause);
      player.removeEventListener('ended', handleEnded);
    };
  }, [compositionId, activeProps.durationSec, activeProps.fps, loop]);

  const handleTogglePlay = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    if (player.isPlaying()) {
      player.pause();
    } else {
      player.play();
    }
  }, []);

  const handleRestart = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    player.seekTo(0);
    setCurrentFrame(0);
    player.play();
  }, []);

  const handleSeek = useCallback(
    (frame: number) => {
      const clamped = Math.min(Math.max(0, frame), durationInFrames - 1);
      setCurrentFrame(clamped);
      playerRef.current?.seekTo(clamped);
    },
    [durationInFrames]
  );

  const handleStep = useCallback(
    (delta: number) => {
      const player = playerRef.current;
      if (!player) return;
      if (player.isPlaying()) player.pause();
      const next = Math.min(Math.max(0, currentFrame + delta), durationInFrames - 1);
      setCurrentFrame(next);
      playerRef.current?.seekTo(next);
    },
    [currentFrame, durationInFrames]
  );

  const handleSelectComposition = useCallback((id: CompositionId) => {
    setCompositionId(id);
    setSelectedLayerId(null);
    setUndoStack([]);
    setRedoStack([]);
    setCurrentFrame(0);
    setIsPlaying(true);
  }, []);

  const pushUndoSnapshot = useCallback(() => {
    setUndoStack((prev) => [...prev.slice(-39), activeLayers.map((l) => ({ ...l }))]);
    setRedoStack([]);
  }, [activeLayers]);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, activeLayers.map((l) => ({ ...l }))]);
    setLayersMap((prev) => ({ ...prev, [compositionId]: previous }));
  }, [undoStack, activeLayers, compositionId]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, activeLayers.map((l) => ({ ...l }))]);
    setLayersMap((prev) => ({ ...prev, [compositionId]: next }));
  }, [redoStack, activeLayers, compositionId]);

  const handlePropChange = useCallback(
    <K extends keyof StudioProps>(key: K, value: StudioProps[K]) => {
      setPropsMap((prev) => ({
        ...prev,
        [compositionId]: {
          ...prev[compositionId],
          [key]: value,
        },
      }));
      if (key === 'durationSec') {
        const maxSec = value as number;
        setLayersMap((prev) => ({
          ...prev,
          [compositionId]: prev[compositionId].map((layer) => ({
            ...layer,
            endSec: Math.min(layer.endSec, maxSec),
            startSec: Math.min(layer.startSec, Math.max(0, maxSec - 0.5)),
          })),
        }));
        setCurrentFrame(0);
      } else if (key === 'fps') {
        setCurrentFrame(0);
      }
    },
    [compositionId]
  );

  const handleAddLayer = useCallback(
    (item: ShapeCatalogItem, atCurrentFrame = false) => {
      pushUndoSnapshot();
      const current = layersMap[compositionId];
      const currentSec = currentFrame / Math.max(1, activeProps.fps);
      const range = atCurrentFrame
        ? {
            startSec: Math.min(Math.max(0, activeProps.durationSec - 0.4), currentSec),
            endSec: Math.min(activeProps.durationSec, currentSec + 2.5),
          }
        : undefined;
      const nextLayer = createLayerFromKind(
        item,
        activeProps.durationSec,
        current.length,
        range
      );
      setLayersMap((prev) => ({
        ...prev,
        [compositionId]: [...prev[compositionId], nextLayer],
      }));
      setSelectedLayerId(nextLayer.id);
      setInspectorTab('capas');
      setEditLayersMode(true);
    },
    [
      pushUndoSnapshot,
      compositionId,
      activeProps.durationSec,
      activeProps.fps,
      currentFrame,
      layersMap,
    ]
  );

  const handleUpdateLayer = useCallback(
    (id: string, patch: Partial<CustomLayer>) => {
      setLayersMap((prev) => ({
        ...prev,
        [compositionId]: prev[compositionId].map((layer) =>
          layer.id === id ? { ...layer, ...patch } : layer
        ),
      }));
    },
    [compositionId]
  );

  const handleDeleteLayer = useCallback(
    (id: string) => {
      pushUndoSnapshot();
      setLayersMap((prev) => ({
        ...prev,
        [compositionId]: prev[compositionId].filter((layer) => layer.id !== id),
      }));
      setSelectedLayerId((prev) => (prev === id ? null : prev));
    },
    [pushUndoSnapshot, compositionId]
  );

  const handleDuplicateLayer = useCallback(
    (id: string) => {
      const source = layersMap[compositionId].find((layer) => layer.id === id);
      if (!source) return;
      pushUndoSnapshot();
      const dupId = `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const copy: CustomLayer = {
        ...source,
        id: dupId,
        name: `${source.name} (copia)`,
        x: Math.min(92, source.x + 4),
        y: Math.min(90, source.y + 4),
      };
      setLayersMap((prev) => ({
        ...prev,
        [compositionId]: [...prev[compositionId], copy],
      }));
      setSelectedLayerId(dupId);
    },
    [pushUndoSnapshot, compositionId, layersMap]
  );

  const handleSplitLayer = useCallback(
    (id: string) => {
      const source = layersMap[compositionId].find((layer) => layer.id === id);
      if (!source) return;
      const safeFps = Math.max(1, activeProps.fps);
      const startFrame = Math.round(source.startSec * safeFps);
      const endFrame = Math.round(source.endSec * safeFps);
      if (currentFrame <= startFrame + 2 || currentFrame >= endFrame - 2) return;

      pushUndoSnapshot();
      const splitSec = Math.round((currentFrame / safeFps) * 100) / 100;
      const partBId = `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const partB: CustomLayer = {
        ...source,
        id: partBId,
        name: `${source.name} (B)`,
        startSec: splitSec,
        endSec: source.endSec,
      };
      setLayersMap((prev) => ({
        ...prev,
        [compositionId]: [
          ...prev[compositionId].map((layer) =>
            layer.id === id ? { ...layer, endSec: splitSec } : layer
          ),
          partB,
        ],
      }));
      setSelectedLayerId(partBId);
    },
    [pushUndoSnapshot, compositionId, layersMap, activeProps.fps, currentFrame]
  );

  const handleReorderLayer = useCallback(
    (id: string, direction: 'up' | 'down') => {
      pushUndoSnapshot();
      setLayersMap((prev) => {
        const list = [...prev[compositionId]];
        const idx = list.findIndex((layer) => layer.id === id);
        if (idx === -1) return prev;
        const swapIdx = direction === 'up' ? idx + 1 : idx - 1;
        if (swapIdx < 0 || swapIdx >= list.length) return prev;
        [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
        return {
          ...prev,
          [compositionId]: list,
        };
      });
    },
    [pushUndoSnapshot, compositionId]
  );

  const handleSelectCanvasLayer = useCallback((id: string | null) => {
    setSelectedLayerId(id);
    if (id) {
      setInspectorTab('capas');
    }
  }, []);

  const handleResetProps = useCallback(() => {
    setPropsMap((prev) => ({
      ...prev,
      [compositionId]: getDefaultPropsFor(compositionId),
    }));
    setCurrentFrame(0);
    playerRef.current?.seekTo(0);
  }, [compositionId]);

  const applyProjectToStudio = useCallback((project: StudioProject) => {
    skipNextAutoSaveRef.current = true;
    const cleanProps = sanitizePropsForFirestore(project.props, project.props.voiceEnabled);
    const cleanLayers = sanitizeLayersForFirestore(project.layers);
    lastSavedHashRef.current = buildProjectPayloadHash(
      project.name,
      project.compositionId,
      cleanProps,
      cleanLayers
    );

    setCompositionId(project.compositionId);
    setPropsMap((prev) => ({
      ...prev,
      [project.compositionId]: cleanProps,
    }));
    setLayersMap((prev) => ({
      ...prev,
      [project.compositionId]: cleanLayers,
    }));
    setVoiceEnabled(cleanProps.voiceEnabled);
    setSelectedLayerId(null);
    setActiveProjectId(project.id);
    setSaveStatus(project.isLocalOnly ? 'idle' : 'saved');
    setCurrentFrame(0);
    setIsPlaying(true);
    setProjectsOpen(false);
  }, []);

  const handleSignIn = useCallback(async () => {
    setProjectError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setProjectError('No se pudo iniciar sesión con Google.');
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setProjectError(null);
    try {
      await signOut(auth);
      setActiveProjectId((prevId) => {
        const current = projects.find((p) => p.id === prevId);
        return current?.isLocalOnly ? prevId : null;
      });
      setSaveStatus('idle');
    } catch {
      setProjectError('No se pudo cerrar sesión.');
    }
  }, [projects]);

  const handleCreateProject = useCallback(
    async (params: {
      name: string;
      compositionId: CompositionId;
      aspectRatio: AspectRatioId;
    }) => {
      setProjectError(null);
      const id = generateProjectId();
      const safeName = sanitizeProjectName(params.name);
      const defaultScene = getDefaultPropsFor(params.compositionId);
      const cleanProps = sanitizePropsForFirestore(
        { ...defaultScene, aspectRatio: params.aspectRatio },
        true
      );
      const emptyLayers: CustomLayer[] = [];

      if (user) {
        try {
          const created = await createUserProject({
            id,
            ownerId: user.uid,
            name: safeName,
            compositionId: params.compositionId,
            props: cleanProps,
            layers: emptyLayers,
          });
          setProjects((prev) => [created, ...prev]);
          applyProjectToStudio(created);
        } catch {
          setProjectError('No se pudo crear el proyecto en la nube.');
        }
      } else {
        const now = Date.now();
        const localProj: StudioProject = {
          id,
          ownerId: 'local',
          name: safeName,
          compositionId: params.compositionId,
          props: cleanProps,
          layers: emptyLayers,
          createdAtMs: now,
          updatedAtMs: now,
          isLocalOnly: true,
        };
        setProjects((prev) => [localProj, ...prev]);
        applyProjectToStudio(localProj);
      }
    },
    [user, applyProjectToStudio]
  );

  const handleSaveCurrentAsProject = useCallback(
    async (name: string) => {
      setProjectError(null);
      const id = generateProjectId();
      const safeName = sanitizeProjectName(name);
      const cleanProps = sanitizePropsForFirestore(activeProps, voiceEnabled);
      const cleanLayers = sanitizeLayersForFirestore(activeLayers);

      if (user) {
        try {
          const created = await createUserProject({
            id,
            ownerId: user.uid,
            name: safeName,
            compositionId,
            props: cleanProps,
            layers: cleanLayers,
          });
          setProjects((prev) => [created, ...prev]);
          applyProjectToStudio(created);
        } catch {
          setProjectError('No se pudo guardar la copia en la nube.');
        }
      } else {
        const now = Date.now();
        const localProj: StudioProject = {
          id,
          ownerId: 'local',
          name: safeName,
          compositionId,
          props: cleanProps,
          layers: cleanLayers,
          createdAtMs: now,
          updatedAtMs: now,
          isLocalOnly: true,
        };
        setProjects((prev) => [localProj, ...prev]);
        applyProjectToStudio(localProj);
      }
    },
    [user, activeProps, voiceEnabled, activeLayers, compositionId, applyProjectToStudio]
  );

  const handleManualSave = useCallback(async () => {
    if (!user || !activeProject || activeProject.isLocalOnly) return;
    const cleanProps = sanitizePropsForFirestore(activeProps, voiceEnabled);
    const cleanLayers = sanitizeLayersForFirestore(activeLayers);
    const nextHash = buildProjectPayloadHash(
      activeProject.name,
      compositionId,
      cleanProps,
      cleanLayers
    );

    setSaveStatus('saving');
    setProjectError(null);
    try {
      await saveUserProject({
        id: activeProject.id,
        name: activeProject.name,
        compositionId,
        props: cleanProps,
        layers: cleanLayers,
      });
      lastSavedHashRef.current = nextHash;
      const now = Date.now();
      setProjects((prev) =>
        prev
          .map((p) =>
            p.id === activeProject.id
              ? {
                  ...p,
                  compositionId,
                  props: cleanProps,
                  layers: cleanLayers,
                  updatedAtMs: now,
                }
              : p
          )
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      );
      setSaveStatus('saved');
    } catch {
      setSaveStatus('error');
      setProjectError('No se pudieron guardar los cambios en la nube.');
    }
  }, [user, activeProject, activeProps, voiceEnabled, activeLayers, compositionId]);

  const handleRenameProject = useCallback(
    async (id: string, name: string) => {
      const target = projects.find((p) => p.id === id);
      if (!target) return;
      const safeName = sanitizeProjectName(name);
      setProjectError(null);

      if (!target.isLocalOnly && user) {
        try {
          await renameUserProject(id, safeName);
        } catch {
          setProjectError('No se pudo renombrar el proyecto.');
          return;
        }
      }

      const now = Date.now();
      setProjects((prev) =>
        prev.map((p) => (p.id === id ? { ...p, name: safeName, updatedAtMs: now } : p))
      );
      if (id === activeProjectId) {
        lastSavedHashRef.current = buildProjectPayloadHash(
          safeName,
          target.compositionId,
          target.props,
          target.layers
        );
      }
    },
    [projects, user, activeProjectId]
  );

  const handleDuplicateProject = useCallback(
    async (source: StudioProject) => {
      setProjectError(null);
      const id = generateProjectId();
      const copyName = sanitizeProjectName(`${source.name} (copia)`);
      const cleanProps = sanitizePropsForFirestore(source.props, source.props.voiceEnabled);
      const cleanLayers = sanitizeLayersForFirestore(source.layers);

      if (user) {
        try {
          const created = await createUserProject({
            id,
            ownerId: user.uid,
            name: copyName,
            compositionId: source.compositionId,
            props: cleanProps,
            layers: cleanLayers,
          });
          setProjects((prev) => [created, ...prev]);
        } catch {
          setProjectError('No se pudo duplicar el proyecto.');
        }
      } else {
        const now = Date.now();
        const copy: StudioProject = {
          id,
          ownerId: 'local',
          name: copyName,
          compositionId: source.compositionId,
          props: cleanProps,
          layers: cleanLayers,
          createdAtMs: now,
          updatedAtMs: now,
          isLocalOnly: true,
        };
        setProjects((prev) => [copy, ...prev]);
      }
    },
    [user]
  );

  const handleDeleteProject = useCallback(
    async (id: string) => {
      const target = projects.find((p) => p.id === id);
      if (!target) return;
      setProjectError(null);

      if (!target.isLocalOnly && user) {
        try {
          await deleteUserProject(id);
        } catch {
          setProjectError('No se pudo borrar el proyecto de la nube.');
          return;
        }
      }

      setProjects((prev) => prev.filter((p) => p.id !== id));
      if (activeProjectId === id) {
        setActiveProjectId(null);
        setSaveStatus('idle');
        lastSavedHashRef.current = '';
      }
    },
    [projects, user, activeProjectId]
  );

  const handleUploadLocalProject = useCallback(
    async (localProj: StudioProject) => {
      if (!user) return;
      setProjectError(null);
      try {
        const created = await createUserProject({
          id: localProj.id,
          ownerId: user.uid,
          name: localProj.name,
          compositionId: localProj.compositionId,
          props: localProj.props,
          layers: localProj.layers,
        });
        setProjects((prev) =>
          prev
            .map((p) => (p.id === localProj.id ? created : p))
            .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
        );
        if (activeProjectId === localProj.id) {
          setSaveStatus('saved');
          lastSavedHashRef.current = buildProjectPayloadHash(
            created.name,
            created.compositionId,
            created.props,
            created.layers
          );
        }
      } catch {
        setProjectError('No se pudo subir el proyecto a la nube.');
      }
    },
    [user, activeProjectId]
  );

  const handleToggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => {
      const next = !prev;
      try {
        if (next && !document.fullscreenElement && document.documentElement.requestFullscreen) {
          void document.documentElement.requestFullscreen().catch(() => {});
        } else if (!next && document.fullscreenElement && document.exitFullscreen) {
          void document.exitFullscreen().catch(() => {});
        }
      } catch {
        // Fallback smoothly to in-app fullscreen overlay when browser/iframe blocks native API
      }
      return next;
    });
  }, []);

  // Keep state synced if user exits native fullscreen with Esc
  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen((prev) => (prev ? false : prev));
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Global keyboard shortcuts for studio editing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isEditingText || exportOpen || projectsOpen) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStep(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStep(1);
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleRestart();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        handleToggleFullscreen();
      } else if (e.key === 'Escape' && isFullscreen) {
        e.preventDefault();
        handleToggleFullscreen();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedLayerId && !isFullscreen) {
        e.preventDefault();
        handleDeleteLayer(selectedLayerId);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    exportOpen,
    projectsOpen,
    isFullscreen,
    selectedLayerId,
    handleUndo,
    handleRedo,
    handleTogglePlay,
    handleStep,
    handleRestart,
    handleToggleFullscreen,
    handleDeleteLayer,
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0A0D] text-[#F4F4F5] lg:h-screen lg:overflow-hidden">
      {/* 3-Zone Top Bar Contract */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#232329] bg-[#0F0F13] px-4 sm:gap-6 sm:px-6">
        <div className="flex shrink-0 items-center gap-3">
          <a
            href="#estudio"
            onClick={(e) => {
              e.preventDefault();
              handleRestart();
            }}
            className="whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-[#F4F4F5]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Cuadro
          </a>

          <button
            type="button"
            onClick={() => setProjectsOpen(true)}
            aria-label="Abrir menú de proyectos"
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#2A2A33] bg-[#16161C] px-2.5 py-1.5 text-xs font-medium text-[#E4E4E7] transition-colors hover:border-[#F2B705]/70 hover:text-white"
          >
            <FolderOpen className="h-3.5 w-3.5 text-[#F2B705]" />
            <span className="max-w-[110px] truncate sm:max-w-[140px]">
              {activeProject ? activeProject.name : 'Proyectos'}
            </span>
          </button>
        </div>

        <nav
          aria-label="Composiciones de animación"
          className="flex items-center gap-4 overflow-x-auto sm:gap-6"
        >
          {COMPOSITION_ORDER.map((id) => {
            const cfg = COMPOSITIONS[id];
            const active = compositionId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectComposition(id)}
                className={`relative whitespace-nowrap shrink-0 py-1 text-sm transition-colors ${
                  active
                    ? 'font-medium text-[#F4F4F5]'
                    : 'text-[#8C8C96] hover:text-[#D4D4D8]'
                }`}
              >
                {cfg.shortName}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-[-13px] left-0 right-0 h-[2px] bg-[#F2B705]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {user && activeProject && !activeProject.isLocalOnly && (
            <button
              type="button"
              onClick={() => void handleManualSave()}
              disabled={saveStatus === 'saving'}
              title={
                saveStatus === 'saved'
                  ? 'Guardado en la nube'
                  : saveStatus === 'saving'
                  ? 'Guardando...'
                  : 'Guardar cambios'
              }
              aria-label="Guardar proyecto"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#2A2A33] bg-[#16161C] text-[#A1A1AA] transition-colors hover:border-[#3F3F46] hover:text-white disabled:opacity-60"
            >
              {saveStatus === 'saved' ? (
                <Check className="h-3.5 w-3.5 text-[#5BC0BE]" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md bg-[#F2B705] px-3.5 py-1.5 text-xs font-semibold text-[#0A0A0D] transition-colors hover:bg-[#FFD036]"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Exportar código</span>
            <span className="sm:hidden">Exportar</span>
          </button>
        </div>
      </header>

      {/* Main Studio Body */}
      <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        {/* Stage + Timeline Column */}
        <main
          id="estudio"
          className="flex min-w-0 flex-1 flex-col justify-between bg-[#0A0A0D] lg:min-h-0"
        >
          {/* Scene Context Strip */}
          <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-4 sm:px-6">
            <div className="min-w-0">
              <h1
                className="truncate text-base font-semibold tracking-tight text-[#F4F4F5]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {activeConfig.name}
              </h1>
              <p className="mt-0.5 truncate text-xs text-[#8C8C96]">
                {activeConfig.description}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3 font-mono text-[11px] tabular-nums text-[#71717A]">
              {activeLayers.length > 0 && (
                <button
                  type="button"
                  onClick={() => setEditLayersMode((prev) => !prev)}
                  className={`flex items-center gap-1.5 rounded border px-2 py-0.5 font-sans text-[11px] font-medium transition-colors ${
                    editLayersMode
                      ? 'border-[#F2B705]/60 bg-[#F2B705]/10 text-[#F2B705]'
                      : 'border-[#27272F] bg-[#141418] text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {editLayersMode ? (
                    <>
                      <Move className="h-3 w-3" />
                      <span>Mover objetos</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3 w-3" />
                      <span>Solo ver</span>
                    </>
                  )}
                </button>
              )}
              <span>{`${activeFormat.width} × ${activeFormat.height}`}</span>
              <span aria-hidden="true">·</span>
              <span>{`${activeProps.fps} fps`}</span>
              <span aria-hidden="true">·</span>
              <span>{`${activeProps.durationSec}s`}</span>
            </div>
          </div>

          {/* Remotion Player Viewport (promotes seamlessly to fullscreen cinema mode) */}
          <div
            className={
              isFullscreen
                ? 'fixed inset-0 z-50 flex flex-col bg-[#050507]'
                : 'contents'
            }
          >
            <div
              ref={stageRef}
              className={
                isFullscreen
                  ? 'flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 sm:p-5'
                  : 'flex min-h-[340px] flex-1 items-center justify-center overflow-hidden px-4 py-3 sm:px-6 lg:min-h-0'
              }
            >
              <div
                className={
                  isFullscreen
                    ? 'relative overflow-hidden bg-black shadow-2xl'
                    : 'relative overflow-hidden rounded-lg border border-[#232329] bg-black shadow-2xl'
                }
                style={{
                  width: stageSize.width,
                  height: stageSize.height,
                }}
              >
                <Player
                  key={`${compositionId}-${activeProps.fps}-${activeProps.durationSec}`}
                  ref={playerRef}
                  component={StageComposition}
                  inputProps={inputProps}
                  durationInFrames={durationInFrames}
                  compositionWidth={activeFormat.width}
                  compositionHeight={activeFormat.height}
                  fps={activeProps.fps}
                  loop={loop}
                  autoPlay
                  playbackRate={playbackRate}
                  clickToPlay
                  doubleClickToFullscreen
                  style={{
                    width: '100%',
                    height: '100%',
                  }}
                />
                <CanvasEditorOverlay
                  layers={activeLayers}
                  selectedLayerId={selectedLayerId}
                  editMode={!isFullscreen && editLayersMode}
                  currentFrame={currentFrame}
                  fps={activeProps.fps}
                  onSelectLayer={handleSelectCanvasLayer}
                  onMoveLayer={(id, x, y) => handleUpdateLayer(id, { x, y })}
                  onResizeLayer={(id, scale) => handleUpdateLayer(id, { scale })}
                  onInteractionStart={pushUndoSnapshot}
                />
              </div>
            </div>

            {isFullscreen && (
              <div className="flex shrink-0 items-center justify-between gap-4 border-t border-white/10 bg-[#0A0A0D] px-4 py-3 sm:px-6">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRestart}
                    title="Reiniciar (R)"
                    aria-label="Reiniciar"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-[#A1A1AA] transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    title={isPlaying ? 'Pausar (Espacio)' : 'Reproducir (Espacio)'}
                    aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
                    className="flex h-8 w-8 items-center justify-center rounded-md bg-[#F2B705] text-[#0A0A0D] transition-colors hover:bg-[#FFD036]"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="h-4 w-4 translate-x-0.5 fill-current" />
                    )}
                  </button>
                  <span className="ml-2 whitespace-nowrap font-mono text-xs tabular-nums text-[#E4E4E7]">
                    {`${formatTimecode(currentFrame, activeProps.fps)} / ${formatTimecode(durationInFrames, activeProps.fps)}`}
                  </span>
                </div>

                {/* Fullscreen scrubber */}
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, durationInFrames - 1)}
                  value={currentFrame}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  aria-label="Posición de reproducción"
                  className="studio-slider mx-2 hidden flex-1 sm:block"
                />

                <div className="flex items-center gap-2">
                  {activeConfig.isFilm && (
                    <>
                      {compositionId === 'pueblo' && (
                        <button
                          type="button"
                          onClick={() => setVoiceEnabled((prev) => !prev)}
                          title="Voz en off"
                          aria-label={voiceEnabled ? 'Silenciar voz' : 'Activar voz'}
                          className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-white/10 ${
                            voiceEnabled ? 'text-[#F2B705]' : 'text-[#71717A]'
                          }`}
                        >
                          {voiceEnabled ? (
                            <Mic className="h-4 w-4" />
                          ) : (
                            <MicOff className="h-4 w-4" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setAudioEnabled((prev) => !prev)}
                        title="Audio ambiente"
                        aria-label={audioEnabled ? 'Silenciar ambiente' : 'Activar ambiente'}
                        className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-white/10 ${
                          audioEnabled ? 'text-[#F2B705]' : 'text-[#71717A]'
                        }`}
                      >
                        {audioEnabled ? (
                          <Volume2 className="h-4 w-4" />
                        ) : (
                          <VolumeX className="h-4 w-4" />
                        )}
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={handleToggleFullscreen}
                    className="flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-white/10 px-3 text-xs font-medium text-white transition-colors hover:bg-white/20"
                  >
                    <Minimize2 className="h-3.5 w-3.5" />
                    <span>Salir</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Custom Multi-Track Timeline */}
          <Timeline
            currentFrame={currentFrame}
            durationInFrames={durationInFrames}
            fps={activeProps.fps}
            isPlaying={isPlaying}
            loop={loop}
            playbackRate={playbackRate}
            tracks={activeConfig.tracks}
            layers={activeLayers}
            selectedLayerId={selectedLayerId}
            canUndo={undoStack.length > 0}
            canRedo={redoStack.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onSelectLayer={handleSelectCanvasLayer}
            onUpdateLayerTiming={(id, startSec, endSec) =>
              handleUpdateLayer(id, { startSec, endSec })
            }
            onSplitLayerAtPlayhead={handleSplitLayer}
            onInteractionStart={pushUndoSnapshot}
            showAudioToggle={Boolean(activeConfig.isFilm)}
            audioEnabled={audioEnabled}
            onToggleAudio={() => setAudioEnabled((prev) => !prev)}
            voiceEnabled={voiceEnabled}
            onToggleVoice={
              compositionId === 'pueblo'
                ? () => setVoiceEnabled((prev) => !prev)
                : undefined
            }
            isFullscreen={isFullscreen}
            onToggleFullscreen={handleToggleFullscreen}
            onTogglePlay={handleTogglePlay}
            onRestart={handleRestart}
            onStep={handleStep}
            onSeek={handleSeek}
            onToggleLoop={() => setLoop((prev) => !prev)}
            onChangeRate={setPlaybackRate}
          />
        </main>

        {/* Right Live Inspector */}
        <Inspector
          compositionId={compositionId}
          props={activeProps}
          is3d={activeConfig.is3d}
          isFilm={activeConfig.isFilm}
          isBlank={activeConfig.isBlank}
          currentFrame={currentFrame}
          layers={activeLayers}
          selectedLayerId={selectedLayerId}
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          audioEnabled={audioEnabled}
          onToggleAudio={() => setAudioEnabled((prev) => !prev)}
          voiceEnabled={voiceEnabled}
          onToggleVoice={() => setVoiceEnabled((prev) => !prev)}
          meadowMix={meadowMix}
          onChangeMeadowMix={setMeadowMix}
          onPreviewChime={() => meadowAudio.triggerChimePreview()}
          onPreviewStep={() => meadowAudio.triggerStepPreview()}
          soloLocoMix={soloLocoMix}
          onChangeSoloLocoMix={setSoloLocoMix}
          onPreviewAlarm={() => soloLocoAudio.triggerAlarmPreview()}
          puebloMix={puebloMix}
          onChangePuebloMix={setPuebloMix}
          onPreviewBell={() => puebloAudio.playChurchBell(true)}
          onChange={handlePropChange}
          onReset={handleResetProps}
          onAddLayer={handleAddLayer}
          onSelectLayer={setSelectedLayerId}
          onUpdateLayer={handleUpdateLayer}
          onDeleteLayer={handleDeleteLayer}
          onDuplicateLayer={handleDuplicateLayer}
          onReorderLayer={handleReorderLayer}
          onSplitLayer={handleSplitLayer}
        />
      </div>

      {/* Export Modal */}
      <ExportModal
        isOpen={exportOpen}
        compositionId={compositionId}
        props={activeProps}
        layers={activeLayers}
        onClose={() => setExportOpen(false)}
      />

      {/* Reusable Projects Drawer */}
      <ProjectsDrawer
        isOpen={projectsOpen}
        user={user}
        authReady={authReady}
        projects={projects}
        activeProjectId={activeProjectId}
        loadingProjects={loadingProjects}
        saveStatus={saveStatus}
        errorMessage={projectError}
        onClose={() => setProjectsOpen(false)}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        onCreateProject={(params) => void handleCreateProject(params)}
        onSaveCurrentAsProject={(name) => void handleSaveCurrentAsProject(name)}
        onManualSave={() => void handleManualSave()}
        onOpenProject={applyProjectToStudio}
        onRenameProject={(id, name) => void handleRenameProject(id, name)}
        onDuplicateProject={(project) => void handleDuplicateProject(project)}
        onDeleteProject={(id) => void handleDeleteProject(id)}
        onUploadLocalProject={(project) => void handleUploadLocalProject(project)}
      />
    </div>
  );
}
