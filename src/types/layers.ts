export type LayerKind =
  | 'circle'
  | 'rect'
  | 'triangle'
  | 'star'
  | 'heart'
  | 'arrow'
  | 'line'
  | 'cloud'
  | 'house'
  | 'tree'
  | 'bird'
  | 'sun'
  | 'moon'
  | 'person'
  | 'bicycle'
  | 'lamp'
  | 'text';

export type LayerAnimationType =
  | 'none'
  | 'fade'
  | 'slide-up'
  | 'slide-left'
  | 'bounce'
  | 'float'
  | 'spin'
  | 'pulse'
  | 'drift';

export type ExitAnimationType = 'none' | 'fade' | 'slide-down' | 'shrink';

export type LayerFontFamily = 'display' | 'serif' | 'mono';

export interface CustomLayer {
  id: string;
  name: string;
  kind: LayerKind;
  x: number; // % of canvas width (0 - 100)
  y: number; // % of canvas height (0 - 100)
  scale: number; // 0.2 - 4
  rotation: number; // degrees (-180 - 180)
  opacity: number; // 0 - 1
  color: string;
  text?: string;
  visible: boolean;
  locked?: boolean;
  flipX?: boolean;
  flipY?: boolean;
  shadow?: boolean;
  fontFamily?: LayerFontFamily;
  startSec: number;
  endSec: number;
  animation: LayerAnimationType;
  exitAnimation?: ExitAnimationType;
  animSpeed: number; // 0.2 - 3
}

export interface ShapeCatalogItem {
  kind: LayerKind;
  label: string;
  category: 'formas' | 'figuras' | 'texto';
  defaultColor: string;
  defaultText?: string;
}

export const SHAPE_CATALOG: ShapeCatalogItem[] = [
  { kind: 'circle', label: 'Círculo', category: 'formas', defaultColor: '#F2B705' },
  { kind: 'rect', label: 'Rectángulo', category: 'formas', defaultColor: '#E07A5F' },
  { kind: 'triangle', label: 'Triángulo', category: 'formas', defaultColor: '#5BC0BE' },
  { kind: 'star', label: 'Estrella', category: 'formas', defaultColor: '#FFD166' },
  { kind: 'heart', label: 'Corazón', category: 'formas', defaultColor: '#E15249' },
  { kind: 'arrow', label: 'Flecha', category: 'formas', defaultColor: '#FAF6EE' },
  { kind: 'line', label: 'Línea', category: 'formas', defaultColor: '#F2B705' },
  { kind: 'cloud', label: 'Nube', category: 'formas', defaultColor: '#F4F1EA' },
  { kind: 'house', label: 'Casa', category: 'figuras', defaultColor: '#E8D0AB' },
  { kind: 'tree', label: 'Árbol', category: 'figuras', defaultColor: '#4B7549' },
  { kind: 'bird', label: 'Pájaro', category: 'figuras', defaultColor: '#FAF6EE' },
  { kind: 'sun', label: 'Sol', category: 'figuras', defaultColor: '#FFD166' },
  { kind: 'moon', label: 'Luna', category: 'figuras', defaultColor: '#FFF3D1' },
  { kind: 'person', label: 'Persona', category: 'figuras', defaultColor: '#E07A5F' },
  { kind: 'bicycle', label: 'Bicicleta', category: 'figuras', defaultColor: '#C83E2B' },
  { kind: 'lamp', label: 'Farola', category: 'figuras', defaultColor: '#F2B705' },
  {
    kind: 'text',
    label: 'Texto libre',
    category: 'texto',
    defaultColor: '#FAF6EE',
    defaultText: 'Nuevo texto',
  },
];

export const LAYER_ANIMATIONS: Array<{ id: LayerAnimationType; label: string }> = [
  { id: 'none', label: 'Estático' },
  { id: 'fade', label: 'Aparecer' },
  { id: 'slide-up', label: 'Subir' },
  { id: 'slide-left', label: 'Entrar' },
  { id: 'bounce', label: 'Rebote' },
  { id: 'float', label: 'Flotar' },
  { id: 'spin', label: 'Girar' },
  { id: 'pulse', label: 'Latir' },
  { id: 'drift', label: 'Cruzar' },
];

export const LAYER_EXIT_ANIMATIONS: Array<{ id: ExitAnimationType; label: string }> = [
  { id: 'none', label: 'Corte' },
  { id: 'fade', label: 'Desvanecer' },
  { id: 'slide-down', label: 'Bajar' },
  { id: 'shrink', label: 'Encoger' },
];

export const LAYER_FONT_OPTIONS: Array<{ id: LayerFontFamily; label: string }> = [
  { id: 'display', label: 'Moderna' },
  { id: 'serif', label: 'Editorial' },
  { id: 'mono', label: 'Mono' },
];

export const LAYER_COLOR_SWATCHES = [
  '#F2B705',
  '#FAF6EE',
  '#E07A5F',
  '#C83E2B',
  '#5BC0BE',
  '#4B7549',
  '#FFD166',
  '#1F2333',
];

export const BG_COLOR_SWATCHES = [
  '#09090B',
  '#121622',
  '#171715',
  '#23171A',
  '#0E2421',
  '#F4F1EA',
  '#FFFFFF',
  '#1F2937',
];

export function createLayerFromKind(
  item: ShapeCatalogItem,
  durationSec: number,
  indexOffset: number,
  range?: { startSec: number; endSec: number }
): CustomLayer {
  const offset = (indexOffset % 5) * 3 - 6;
  const startSec = range ? Math.max(0, Math.min(durationSec, range.startSec)) : 0;
  const endSec = range
    ? Math.max(startSec, Math.min(durationSec, range.endSec))
    : durationSec;
  return {
    id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: item.label,
    kind: item.kind,
    x: Math.min(82, Math.max(18, 50 + offset)),
    y: Math.min(78, Math.max(22, 46 + offset * 0.6)),
    scale: item.kind === 'text' ? 1.1 : 1,
    rotation: 0,
    opacity: 1,
    color: item.defaultColor,
    text: item.defaultText,
    visible: true,
    locked: false,
    flipX: false,
    flipY: false,
    shadow: item.kind === 'text',
    fontFamily: 'display',
    startSec: Math.round(startSec * 100) / 100,
    endSec: Math.round(endSec * 100) / 100,
    animation: item.kind === 'bird' ? 'drift' : item.kind === 'sun' ? 'spin' : 'float',
    exitAnimation: 'fade',
    animSpeed: 1,
  };
}
