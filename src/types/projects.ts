import type {
  CustomLayer,
  ExitAnimationType,
  LayerAnimationType,
  LayerFontFamily,
  LayerKind,
} from './layers';
import type {
  AspectRatioId,
  CameraPresetId,
  CompositionId,
  DurationOption,
  PaletteId,
  SceneFontId,
  StudioProps,
} from './studio';

export const MAX_PROJECT_NAME_LENGTH = 80;
export const MAX_LAYERS_PER_PROJECT = 40;
export const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

const VALID_COMPOSITIONS: CompositionId[] = [
  'sololoco3d',
  'meadow3d',
  'pueblo',
  'gyro3d',
  'monoliths3d',
  'editorial',
  'data',
  'blank',
];
const VALID_EXIT_ANIMS: ExitAnimationType[] = ['none', 'fade', 'slide-down', 'shrink'];
const VALID_LAYER_FONTS: LayerFontFamily[] = ['display', 'serif', 'mono'];
const VALID_PALETTES: PaletteId[] = ['obsidiana', 'marfil', 'cobalto', 'grafito'];
const VALID_FONTS: SceneFontId[] = ['display', 'serif'];
const VALID_FPS: Array<24 | 30 | 60> = [24, 30, 60];
const VALID_DURATIONS: DurationOption[] = [4, 6, 8, 10, 45, 50, 60, 90, 150];
const VALID_ASPECT_RATIOS: AspectRatioId[] = ['16:9', '2.39:1', '1:1', '9:16'];
const VALID_CAMERAS: CameraPresetId[] = ['orbit', 'top', 'low'];
const VALID_LAYER_KINDS: LayerKind[] = [
  'circle',
  'rect',
  'triangle',
  'star',
  'heart',
  'arrow',
  'line',
  'cloud',
  'house',
  'tree',
  'bird',
  'sun',
  'moon',
  'person',
  'bicycle',
  'lamp',
  'text',
];
const VALID_ANIMATIONS: LayerAnimationType[] = [
  'none',
  'fade',
  'slide-up',
  'slide-left',
  'bounce',
  'float',
  'spin',
  'pulse',
  'drift',
];

export interface PersistedProjectProps {
  title: string;
  subtitle: string;
  kicker: string;
  paletteId: PaletteId;
  sceneFont: SceneFontId;
  damping: number;
  stiffness: number;
  showGuides: boolean;
  showGrain: boolean;
  fps: 24 | 30 | 60;
  durationSec: DurationOption;
  aspectRatio: AspectRatioId;
  cameraPreset: CameraPresetId;
  spinSpeed: number;
  voiceEnabled: boolean;
  bgColor?: string;
  fadeEdges?: boolean;
}

export interface StudioProject {
  id: string;
  ownerId: string;
  name: string;
  compositionId: CompositionId;
  props: PersistedProjectProps;
  layers: CustomLayer[];
  createdAtMs: number;
  updatedAtMs: number;
  isLocalOnly?: boolean;
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'unsaved' | 'error';

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function sanitizeProjectId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  return VALID_ID_REGEX.test(cleaned) && cleaned.length > 0
    ? cleaned
    : `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function generateProjectId(): string {
  return `proj-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function sanitizeProjectName(raw: string): string {
  const trimmed = raw.trim().slice(0, MAX_PROJECT_NAME_LENGTH);
  return trimmed.length > 0 ? trimmed : 'Proyecto sin título';
}

export function sanitizeCompositionId(raw: string): CompositionId {
  return VALID_COMPOSITIONS.includes(raw as CompositionId)
    ? (raw as CompositionId)
    : 'pueblo';
}

export function sanitizePropsForFirestore(
  props: StudioProps,
  voiceEnabledFallback = true
): PersistedProjectProps {
  const result: PersistedProjectProps = {
    title: String(props.title ?? '').slice(0, 80),
    subtitle: String(props.subtitle ?? '').slice(0, 200),
    kicker: String(props.kicker ?? '').slice(0, 60),
    paletteId: VALID_PALETTES.includes(props.paletteId) ? props.paletteId : 'obsidiana',
    sceneFont: VALID_FONTS.includes(props.sceneFont) ? props.sceneFont : 'display',
    damping: clamp(Number(props.damping), 1, 100),
    stiffness: clamp(Number(props.stiffness), 10, 500),
    showGuides: Boolean(props.showGuides),
    showGrain: Boolean(props.showGrain),
    fps: VALID_FPS.includes(props.fps) ? props.fps : 30,
    durationSec: VALID_DURATIONS.includes(props.durationSec) ? props.durationSec : 6,
    aspectRatio: VALID_ASPECT_RATIOS.includes(props.aspectRatio) ? props.aspectRatio : '16:9',
    cameraPreset: VALID_CAMERAS.includes(props.cameraPreset) ? props.cameraPreset : 'orbit',
    spinSpeed: clamp(Number(props.spinSpeed), 0.1, 5),
    voiceEnabled: Boolean(props.voiceEnabled ?? voiceEnabledFallback),
  };
  if (typeof props.bgColor === 'string' && props.bgColor.trim().length >= 4) {
    result.bgColor = props.bgColor.trim().slice(0, 16);
  }
  if (typeof props.fadeEdges === 'boolean') {
    result.fadeEdges = props.fadeEdges;
  }
  return result;
}

export function sanitizeLayerForFirestore(layer: CustomLayer): CustomLayer {
  const startSec = clamp(Number(layer.startSec), 0, 150);
  const endSec = clamp(Number(layer.endSec), startSec, 150);
  const base: CustomLayer = {
    id: sanitizeProjectId(layer.id),
    name: String(layer.name || 'Capa').slice(0, 60),
    kind: VALID_LAYER_KINDS.includes(layer.kind) ? layer.kind : 'circle',
    x: Math.round(clamp(Number(layer.x), 0, 100) * 10) / 10,
    y: Math.round(clamp(Number(layer.y), 0, 100) * 10) / 10,
    scale: Math.round(clamp(Number(layer.scale), 0.2, 4) * 100) / 100,
    rotation: Math.round(clamp(Number(layer.rotation), -180, 180)),
    opacity: Math.round(clamp(Number(layer.opacity), 0, 1) * 100) / 100,
    color: String(layer.color || '#F2B705').slice(0, 16),
    visible: Boolean(layer.visible),
    locked: Boolean(layer.locked),
    flipX: Boolean(layer.flipX),
    flipY: Boolean(layer.flipY),
    shadow: Boolean(layer.shadow),
    fontFamily: VALID_LAYER_FONTS.includes(layer.fontFamily as LayerFontFamily)
      ? (layer.fontFamily as LayerFontFamily)
      : 'display',
    startSec: Math.round(startSec * 100) / 100,
    endSec: Math.round(endSec * 100) / 100,
    animation: VALID_ANIMATIONS.includes(layer.animation) ? layer.animation : 'float',
    exitAnimation: VALID_EXIT_ANIMS.includes(layer.exitAnimation as ExitAnimationType)
      ? (layer.exitAnimation as ExitAnimationType)
      : 'fade',
    animSpeed: Math.round(clamp(Number(layer.animSpeed), 0.2, 3) * 10) / 10,
  };
  if (typeof layer.text === 'string') {
    base.text = layer.text.slice(0, 120);
  }
  return base;
}

export function sanitizeLayersForFirestore(layers: CustomLayer[]): CustomLayer[] {
  return layers.slice(0, MAX_LAYERS_PER_PROJECT).map(sanitizeLayerForFirestore);
}

export function buildProjectPayloadHash(
  name: string,
  compositionId: CompositionId,
  props: PersistedProjectProps,
  layers: CustomLayer[]
): string {
  return JSON.stringify({ name, compositionId, props, layers });
}

export function formatProjectDate(ms: number): string {
  try {
    const d = new Date(ms);
    return d.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}
