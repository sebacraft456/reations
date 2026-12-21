import type { CustomLayer } from './layers';

export type CompositionId =
  | 'sololoco3d'
  | 'meadow3d'
  | 'pueblo'
  | 'gyro3d'
  | 'monoliths3d'
  | 'editorial'
  | 'data'
  | 'blank';

export type AspectRatioId = '16:9' | '2.39:1' | '1:1' | '9:16';

export type SceneFontId = 'display' | 'serif';

export type PaletteId = 'obsidiana' | 'marfil' | 'cobalto' | 'grafito';

export type CameraPresetId = 'orbit' | 'top' | 'low';

export type DurationOption = 4 | 6 | 8 | 10 | 45 | 50 | 60 | 90 | 150;

export interface ScenePalette {
  id: PaletteId;
  name: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  line: string;
  isLight?: boolean;
}

export interface SequenceTrack {
  id: string;
  label: string;
  startRatio: number;
  endRatio: number;
  color: string;
}

export interface CompositionConfig {
  id: CompositionId;
  name: string;
  shortName: string;
  description: string;
  is3d?: boolean;
  isFilm?: boolean;
  isBlank?: boolean;
  defaultDurationSec: DurationOption;
  defaultTitle: string;
  defaultSubtitle: string;
  defaultKicker: string;
  defaultPalette: PaletteId;
  defaultFont: SceneFontId;
  tracks: SequenceTrack[];
}

export interface StudioProps {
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
  voiceEnabled?: boolean;
  bgColor?: string;
  fadeEdges?: boolean;
}

export interface RemotionSceneInputProps {
  title: string;
  subtitle: string;
  kicker: string;
  palette: ScenePalette;
  sceneFont: SceneFontId;
  damping: number;
  stiffness: number;
  showGuides: boolean;
  showGrain: boolean;
  cameraPreset: CameraPresetId;
  spinSpeed: number;
  voiceEnabled?: boolean;
  bgColor?: string;
  fadeEdges?: boolean;
  customLayers?: CustomLayer[];
}

export const PALETTES: Record<PaletteId, ScenePalette> = {
  obsidiana: {
    id: 'obsidiana',
    name: 'Cálido dorado',
    background: '#09090B',
    surface: '#141418',
    text: '#F4F4F5',
    muted: '#A1A1AA',
    accent: '#F2B705',
    line: 'rgba(244, 244, 245, 0.14)',
  },
  marfil: {
    id: 'marfil',
    name: 'Sepia suave',
    background: '#F4F1EA',
    surface: '#E9E4D9',
    text: '#141311',
    muted: '#5D5A52',
    accent: '#C83E2B',
    line: 'rgba(20, 19, 17, 0.14)',
    isLight: true,
  },
  cobalto: {
    id: 'cobalto',
    name: 'Azul misterioso',
    background: '#0B132B',
    surface: '#142042',
    text: '#F1F5F9',
    muted: '#94A3B8',
    accent: '#5BC0BE',
    line: 'rgba(241, 245, 249, 0.15)',
  },
  grafito: {
    id: 'grafito',
    name: 'Grafito Cálido',
    background: '#171715',
    surface: '#22221E',
    text: '#F5F2EB',
    muted: '#A8A29E',
    accent: '#E07A5F',
    line: 'rgba(245, 242, 235, 0.15)',
  },
};

export const ASPECT_RATIOS: Record<
  AspectRatioId,
  { label: string; width: number; height: number; display: string }
> = {
  '16:9': { label: 'Horizontal', width: 1280, height: 720, display: '16:9' },
  '2.39:1': { label: 'Anamórfico 35mm', width: 1280, height: 536, display: '2.39:1' },
  '1:1': { label: 'Cuadrado', width: 960, height: 960, display: '1:1' },
  '9:16': { label: 'Vertical', width: 720, height: 1280, display: '9:16' },
};

export const CAMERA_PRESETS: Array<{ id: CameraPresetId; label: string }> = [
  { id: 'orbit', label: 'Órbita' },
  { id: 'top', label: 'Cenital' },
  { id: 'low', label: 'Baja' },
];

export const COMPOSITIONS: Record<CompositionId, CompositionConfig> = {
  sololoco3d: {
    id: 'sololoco3d',
    name: 'Cap. 1 · Solo un loco',
    shortName: 'Solo un loco',
    description:
      'Capítulo continuo 3D 2.39:1 (2:30): pradera → despertar → cocina y mamá → acera y autobús → avistamiento dorado y persecución → monolito de cristal, jefe y ascensores → luna llena.',
    is3d: true,
    isFilm: true,
    defaultDurationSec: 150,
    defaultTitle: '',
    defaultSubtitle: '',
    defaultKicker: '',
    defaultPalette: 'cobalto',
    defaultFont: 'serif',
    tracks: [
      { id: 't0', label: 'Pradera', startRatio: 0, endRatio: 0.036, color: '#22C55E' },
      { id: 't1', label: 'Despertar y manos', startRatio: 0.036, endRatio: 0.115, color: '#3B82F6' },
      { id: 't2', label: 'Cocina y vestíbulo', startRatio: 0.155, endRatio: 0.26, color: '#D97706' },
      { id: 't3', label: 'Acera y parada', startRatio: 0.26, endRatio: 0.395, color: '#64748B' },
      { id: 't4', label: 'Autobús y reloj', startRatio: 0.395, endRatio: 0.585, color: '#5BC0BE' },
      { id: 't5', label: 'El avistamiento', startRatio: 0.585, endRatio: 0.69, color: '#EAB308' },
      { id: 't6', label: 'Persecución', startRatio: 0.69, endRatio: 0.77, color: '#E07A5F' },
      { id: 't7', label: 'Monolito y papel', startRatio: 0.77, endRatio: 0.895, color: '#475569' },
      { id: 't8', label: 'Luz de la luna', startRatio: 0.895, endRatio: 1, color: '#6366F1' },
    ],
  },
  meadow3d: {
    id: 'meadow3d',
    name: 'Pradera 35mm',
    shortName: 'Pradera 3D',
    description:
      'Escena 3D realista 2.39:1: cielo con cirros, 26.000 briznas con sombra de nubes, flores silvestres, roble con follaje recortado y protagonista con halo sutil.',
    is3d: true,
    defaultDurationSec: 10,
    defaultTitle: '',
    defaultSubtitle: '',
    defaultKicker: '35mm · 2.39:1',
    defaultPalette: 'cobalto',
    defaultFont: 'serif',
    tracks: [
      { id: 'sky', label: 'Cielo y sol', startRatio: 0, endRatio: 1, color: '#3B82F6' },
      { id: 'wide', label: 'Plano general', startRatio: 0, endRatio: 0.24, color: '#22C55E' },
      { id: 'pov', label: 'Caminata POV', startRatio: 0.18, endRatio: 1, color: '#EAB308' },
      { id: 'wind', label: 'Ráfagas de hierba', startRatio: 0.28, endRatio: 1, color: '#16A34A' },
    ],
  },
  pueblo: {
    id: 'pueblo',
    name: 'En este pueblo...',
    shortName: 'En este pueblo...',
    description: 'Animación ilustrada cuadro por cuadro con personajes, ciclista, alfarero, campanas, farolas y subtítulos cinéticos.',
    isFilm: true,
    defaultDurationSec: 50,
    defaultTitle: 'En este pueblo...',
    defaultSubtitle: 'Vienes a acordarte de quién eres.',
    defaultKicker: 'Cortometraje · 50 segundos',
    defaultPalette: 'obsidiana',
    defaultFont: 'serif',
    tracks: [
      { id: 'esc1', label: '01 · El Gancho', startRatio: 0, endRatio: 0.1, color: '#D97706' },
      { id: 'esc2', label: '02 · Detalle cotidiano', startRatio: 0.08, endRatio: 0.296, color: '#F2B705' },
      { id: 'esc3', label: '03 · El Contraste', startRatio: 0.276, endRatio: 0.616, color: '#B45309' },
      { id: 'esc4', label: '04 · Giro emocional', startRatio: 0.596, endRatio: 0.796, color: '#E07A5F' },
      { id: 'esc5', label: '05 · El Cierre', startRatio: 0.776, endRatio: 1, color: '#3B5998' },
    ],
  },
  gyro3d: {
    id: 'gyro3d',
    name: 'Giroscopio 3D',
    shortName: 'Giroscopio 3D',
    description: 'Escultura mecánica PBR con anillos metálicos concéntricos, núcleo prismático e iluminación de estudio.',
    is3d: true,
    defaultDurationSec: 6,
    defaultTitle: 'Precisión en 3D',
    defaultSubtitle: 'Anillos cepillados, reflejos físicos e instanciación sincronizada con cada fotograma.',
    defaultKicker: 'Escena 3D · Three.js + Remotion',
    defaultPalette: 'obsidiana',
    defaultFont: 'display',
    tracks: [
      { id: 'env', label: 'Luz y entorno', startRatio: 0, endRatio: 1, color: '#3F3F46' },
      { id: 'rings', label: 'Anillos gimbal', startRatio: 0, endRatio: 0.96, color: '#F2B705' },
      { id: 'core', label: 'Núcleo y satélites', startRatio: 0.08, endRatio: 1, color: '#D97706' },
      { id: 'copy', label: 'Títulos en marco', startRatio: 0.14, endRatio: 0.92, color: '#71717A' },
    ],
  },
  monoliths3d: {
    id: 'monoliths3d',
    name: 'Monolitos 3D',
    shortName: 'Monolitos 3D',
    description: 'Galería arquitectónica de 49 pilares biselados en onda armónica con corona flotante.',
    is3d: true,
    defaultDurationSec: 6,
    defaultTitle: 'Arquitectura viva',
    defaultSubtitle: 'Matriz de monolitos instanciados modulada por ondas radiales y profundidad atmosférica.',
    defaultKicker: 'Escena 3D · Galería Cinética',
    defaultPalette: 'grafito',
    defaultFont: 'serif',
    tracks: [
      { id: 'floor', label: 'Pedestal y niebla', startRatio: 0, endRatio: 1, color: '#3F3F46' },
      { id: 'pillars', label: 'Onda de monolitos', startRatio: 0, endRatio: 1, color: '#E07A5F' },
      { id: 'crown', label: 'Corona geométrica', startRatio: 0.1, endRatio: 0.95, color: '#F2B705' },
      { id: 'copy', label: 'Títulos en marco', startRatio: 0.16, endRatio: 0.9, color: '#78716C' },
    ],
  },
  editorial: {
    id: 'editorial',
    name: 'Presentación Editorial',
    shortName: 'Editorial',
    description: 'Apertura tipográfica con cortinas suaves, resortes escalonados y cierre equilibrado.',
    defaultDurationSec: 6,
    defaultTitle: 'Diseño en movimiento',
    defaultSubtitle: 'Historias visuales construidas fotograma a fotograma con precisión de código.',
    defaultKicker: 'Estudio Cuadro · Colección 2026',
    defaultPalette: 'obsidiana',
    defaultFont: 'serif',
    tracks: [
      { id: 'bg', label: 'Fondo y textura', startRatio: 0, endRatio: 1, color: '#3F3F46' },
      { id: 'intro', label: 'Cortina y firma', startRatio: 0, endRatio: 0.34, color: '#F2B705' },
      { id: 'title', label: 'Titular escalonado', startRatio: 0.12, endRatio: 0.85, color: '#D97706' },
      { id: 'outro', label: 'Cierre y subtítulo', startRatio: 0.36, endRatio: 1, color: '#71717A' },
    ],
  },
  data: {
    id: 'data',
    name: 'Historia de Datos',
    shortName: 'Datos',
    description: 'Curva SVG progresiva, barras comparativas con resorte y contadores tabulares.',
    defaultDurationSec: 6,
    defaultTitle: 'Crecimiento anual',
    defaultSubtitle: 'Evolución trimestral del rendimiento creativo durante los últimos cuatro periodos.',
    defaultKicker: 'Informe Anual · 2026',
    defaultPalette: 'cobalto',
    defaultFont: 'display',
    tracks: [
      { id: 'bg', label: 'Retícula técnica', startRatio: 0, endRatio: 1, color: '#3F3F46' },
      { id: 'header', label: 'Encabezado y cifra', startRatio: 0, endRatio: 0.45, color: '#5BC0BE' },
      { id: 'bars', label: 'Barras animadas', startRatio: 0.14, endRatio: 0.86, color: '#F2B705' },
      { id: 'curve', label: 'Trazo de tendencia', startRatio: 0.25, endRatio: 1, color: '#64748B' },
    ],
  },
  blank: {
    id: 'blank',
    name: 'Lienzo en blanco',
    shortName: 'Vacío',
    description: 'Plantilla vacía personalizable para armar tu video desde cero con formas, figuras y texto por fotogramas.',
    isBlank: true,
    defaultDurationSec: 6,
    defaultTitle: 'Proyecto nuevo',
    defaultSubtitle: '',
    defaultKicker: '',
    defaultPalette: 'obsidiana',
    defaultFont: 'display',
    tracks: [
      { id: 'bg', label: 'Fondo libre', startRatio: 0, endRatio: 1, color: '#3F3F46' },
    ],
  },
};

export function getFontFamily(sceneFont: SceneFontId): string {
  return sceneFont === 'serif'
    ? '"Fraunces", Georgia, serif'
    : '"Bricolage Grotesque", system-ui, sans-serif';
}

export function formatTimecode(frame: number, fps: number): string {
  const safeFrame = Math.max(0, Math.floor(frame));
  const totalSeconds = Math.floor(safeFrame / fps);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const remainderFrames = safeFrame % fps;
  return [
    String(minutes).padStart(2, '0'),
    String(seconds).padStart(2, '0'),
    String(remainderFrames).padStart(2, '0'),
  ].join(':');
}
