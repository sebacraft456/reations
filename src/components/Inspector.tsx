import React, { useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Lock,
  Plus,
  RotateCcw,
  Scissors,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import { AudioMixerPanel } from './AudioMixerPanel';
import { ShapeVectorGlyph } from '../remotion/CustomLayersOverlay';
import type { PuebloAudioMix } from '../utils/ambientAudio';
import type { MeadowAudioMix } from '../utils/dreamAudio';
import type { SoloLocoAudioMix } from '../utils/soloLocoAudio';
import {
  BG_COLOR_SWATCHES,
  LAYER_ANIMATIONS,
  LAYER_COLOR_SWATCHES,
  LAYER_EXIT_ANIMATIONS,
  LAYER_FONT_OPTIONS,
  SHAPE_CATALOG,
  type CustomLayer,
  type ExitAnimationType,
  type LayerAnimationType,
  type LayerFontFamily,
  type ShapeCatalogItem,
} from '../types/layers';
import {
  ASPECT_RATIOS,
  CAMERA_PRESETS,
  PALETTES,
  type AspectRatioId,
  type CameraPresetId,
  type CompositionId,
  type DurationOption,
  type PaletteId,
  type SceneFontId,
  type StudioProps,
} from '../types/studio';

export type InspectorTab = 'escena' | 'formas' | 'capas' | 'audio';

interface InspectorProps {
  compositionId: CompositionId;
  props: StudioProps;
  is3d?: boolean;
  isFilm?: boolean;
  isBlank?: boolean;
  currentFrame: number;
  layers: CustomLayer[];
  selectedLayerId: string | null;
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  meadowMix: MeadowAudioMix;
  onChangeMeadowMix: (next: MeadowAudioMix) => void;
  onPreviewChime: () => void;
  onPreviewStep: () => void;
  soloLocoMix: SoloLocoAudioMix;
  onChangeSoloLocoMix: (next: SoloLocoAudioMix) => void;
  onPreviewAlarm: () => void;
  puebloMix: PuebloAudioMix;
  onChangePuebloMix: (next: PuebloAudioMix) => void;
  onPreviewBell: () => void;
  onChange: <K extends keyof StudioProps>(key: K, value: StudioProps[K]) => void;
  onReset: () => void;
  onAddLayer: (item: ShapeCatalogItem, atCurrentFrame?: boolean) => void;
  onSelectLayer: (id: string | null) => void;
  onUpdateLayer: (id: string, patch: Partial<CustomLayer>) => void;
  onDeleteLayer: (id: string) => void;
  onDuplicateLayer: (id: string) => void;
  onReorderLayer: (id: string, direction: 'up' | 'down') => void;
  onSplitLayer: (id: string) => void;
}

const FPS_OPTIONS: Array<24 | 30 | 60> = [24, 30, 60];
const SHORT_DURATIONS: DurationOption[] = [4, 6, 8, 10];
const FILM_DURATIONS: DurationOption[] = [45, 50, 60, 90, 150];
const FORMAT_OPTIONS: AspectRatioId[] = ['16:9', '2.39:1', '1:1', '9:16'];
const PALETTE_LIST = Object.values(PALETTES);

export const Inspector: React.FC<InspectorProps> = ({
  compositionId,
  props,
  is3d,
  isFilm,
  isBlank,
  currentFrame,
  layers,
  selectedLayerId,
  activeTab,
  onTabChange,
  audioEnabled,
  onToggleAudio,
  voiceEnabled,
  onToggleVoice,
  meadowMix,
  onChangeMeadowMix,
  onPreviewChime,
  onPreviewStep,
  soloLocoMix,
  onChangeSoloLocoMix,
  onPreviewAlarm,
  puebloMix,
  onChangePuebloMix,
  onPreviewBell,
  onChange,
  onReset,
  onAddLayer,
  onSelectLayer,
  onUpdateLayer,
  onDeleteLayer,
  onDuplicateLayer,
  onReorderLayer,
  onSplitLayer,
}) => {
  const [shapeFilter, setShapeFilter] = useState<'all' | 'formas' | 'figuras' | 'texto'>('all');
  const [insertAtPlayhead, setInsertAtPlayhead] = useState(false);
  const durationOptions = isFilm ? FILM_DURATIONS : SHORT_DURATIONS;
  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? null;
  const totalFrames = props.durationSec * props.fps;

  const filteredCatalog =
    shapeFilter === 'all'
      ? SHAPE_CATALOG
      : SHAPE_CATALOG.filter((item) => item.category === shapeFilter);

  return (
    <aside
      aria-label="Panel de edición y propiedades"
      className="flex w-full flex-col border-t border-[#232329] bg-[#0F0F13] lg:h-full lg:w-[330px] lg:shrink-0 lg:border-l lg:border-t-0"
    >
      {/* Top 4-tab switch: Escena | Formas | Capas | Audio */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#1E1E24] px-3 py-2.5">
        <div
          className="grid flex-1 grid-cols-4 gap-0.5 rounded-md bg-[#16161B] p-0.5"
          role="tablist"
          aria-label="Secciones del editor"
        >
          {(
            [
              { id: 'escena', label: 'Escena' },
              { id: 'formas', label: 'Formas' },
              {
                id: 'capas',
                label: layers.length > 0 ? `Capas (${layers.length})` : 'Capas',
              },
              { id: 'audio', label: 'Audio' },
            ] as Array<{ id: InspectorTab; label: string }>
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onTabChange(tab.id)}
                className={`whitespace-nowrap shrink-0 rounded py-1.5 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-[#27272F] text-[#F4F4F5]'
                    : 'text-[#8C8C96] hover:text-[#D4D4D8]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'escena' && (
          <button
            type="button"
            onClick={onReset}
            title="Restablecer escena"
            aria-label="Restablecer escena"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#8C8C96] transition-colors hover:bg-[#1C1C22] hover:text-[#F4F4F5]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="studio-scroll flex-1 overflow-y-auto">
        {/* TAB 1: ESCENA */}
        {activeTab === 'escena' && (
          <div className="flex flex-col divide-y divide-[#1E1E24]">
            {isBlank ? (
              <section className="space-y-3.5 px-5 py-4">
                <h3 className="text-xs font-medium text-[#A1A1AA]">Lienzo vacío</h3>
                <p className="text-[11px] leading-relaxed text-[#8C8C96]">
                  Elige un color de fondo y construye tu video agregando formas, figuras o texto desde la pestaña Formas.
                </p>
                <div className="space-y-1.5">
                  <span className="text-xs text-[#71717A]">Color de fondo</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {BG_COLOR_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => onChange('bgColor', swatch)}
                        aria-label={`Fondo ${swatch}`}
                        className={`h-6 w-6 rounded border transition-transform hover:scale-105 ${
                          (props.bgColor || PALETTES[props.paletteId].background).toLowerCase() ===
                          swatch.toLowerCase()
                            ? 'border-[#F2B705] ring-1 ring-[#F2B705]'
                            : 'border-white/15'
                        }`}
                        style={{ backgroundColor: swatch }}
                      />
                    ))}
                    <input
                      type="color"
                      value={props.bgColor || PALETTES[props.paletteId].background}
                      onChange={(e) => onChange('bgColor', e.target.value)}
                      aria-label="Color de fondo personalizado"
                      className="h-6 w-7 cursor-pointer rounded border border-white/15 bg-transparent"
                    />
                  </div>
                </div>
              </section>
            ) : (
              <section className="space-y-3.5 px-5 py-4">
                <h3 className="text-xs font-medium text-[#A1A1AA]">Contenido</h3>

                <label className="block space-y-1.5">
                  <span className="text-xs text-[#71717A]">
                    {isFilm ? 'Título de apertura y cierre' : 'Título principal'}
                  </span>
                  <input
                    type="text"
                    value={props.title}
                    maxLength={60}
                    onChange={(e) => onChange('title', e.target.value)}
                    className="w-full rounded-md border border-[#27272F] bg-[#16161B] px-3 py-2 text-sm text-[#F4F4F5] placeholder-[#52525B] transition-colors focus:border-[#F2B705] focus:outline-none"
                    placeholder="En este pueblo..."
                  />
                </label>

                {!isFilm && (
                  <label className="block space-y-1.5">
                    <span className="text-xs text-[#71717A]">Subtítulo</span>
                    <textarea
                      value={props.subtitle}
                      maxLength={140}
                      rows={2}
                      onChange={(e) => onChange('subtitle', e.target.value)}
                      className="w-full resize-none rounded-md border border-[#27272F] bg-[#16161B] px-3 py-2 text-sm leading-snug text-[#F4F4F5] placeholder-[#52525B] transition-colors focus:border-[#F2B705] focus:outline-none"
                      placeholder="Describe la escena..."
                    />
                  </label>
                )}

                <label className="block space-y-1.5">
                  <span className="text-xs text-[#71717A]">Firma superior</span>
                  <input
                    type="text"
                    value={props.kicker}
                    maxLength={42}
                    onChange={(e) => onChange('kicker', e.target.value)}
                    className="w-full rounded-md border border-[#27272F] bg-[#16161B] px-3 py-2 text-sm text-[#F4F4F5] placeholder-[#52525B] transition-colors focus:border-[#F2B705] focus:outline-none"
                    placeholder="Cortometraje · 50 segundos"
                  />
                </label>
              </section>
            )}

            <section className="space-y-3.5 px-5 py-4">
              <h3 className="text-xs font-medium text-[#A1A1AA]">Formato y tiempo</h3>

              <div className="space-y-1.5">
                <span className="text-xs text-[#71717A]">Relación de aspecto</span>
                <div className="grid grid-cols-4 gap-1 rounded-md bg-[#16161B] p-1">
                  {FORMAT_OPTIONS.map((fmt) => {
                    const active = props.aspectRatio === fmt;
                    return (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => onChange('aspectRatio', fmt)}
                        className={`whitespace-nowrap shrink-0 rounded py-1.5 text-center font-mono text-xs tabular-nums transition-colors ${
                          active
                            ? 'bg-[#27272F] font-medium text-[#F4F4F5]'
                            : 'text-[#71717A] hover:text-[#D4D4D8]'
                        }`}
                        title={ASPECT_RATIOS[fmt].label}
                      >
                        {fmt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <span className="text-xs text-[#71717A]">Duración</span>
                  <div
                    className={`grid gap-1 rounded-md bg-[#16161B] p-1 ${
                      isFilm ? 'grid-cols-3' : 'grid-cols-2'
                    }`}
                  >
                    {durationOptions.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => onChange('durationSec', sec)}
                        className={`whitespace-nowrap shrink-0 rounded py-1 font-mono text-[11px] tabular-nums transition-colors ${
                          props.durationSec === sec
                            ? 'bg-[#27272F] text-[#F4F4F5]'
                            : 'text-[#71717A] hover:text-[#D4D4D8]'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs text-[#71717A]">Cuadros / seg</span>
                  <div className="grid grid-cols-3 gap-1 rounded-md bg-[#16161B] p-1">
                    {FPS_OPTIONS.map((fpsVal) => (
                      <button
                        key={fpsVal}
                        type="button"
                        onClick={() => onChange('fps', fpsVal)}
                        className={`whitespace-nowrap shrink-0 rounded py-1 font-mono text-[11px] tabular-nums transition-colors ${
                          props.fps === fpsVal
                            ? 'bg-[#27272F] text-[#F4F4F5]'
                            : 'text-[#71717A] hover:text-[#D4D4D8]'
                        }`}
                      >
                        {fpsVal}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="space-y-3.5 px-5 py-4">
              <h3 className="text-xs font-medium text-[#A1A1AA]">
                {isFilm ? 'Etalonaje de color' : 'Estilo visual'}
              </h3>

              <div className="grid grid-cols-2 gap-2">
                {PALETTE_LIST.map((palette) => {
                  const selected = props.paletteId === palette.id;
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      onClick={() => onChange('paletteId', palette.id as PaletteId)}
                      className={`flex items-center gap-2.5 rounded-md border px-2.5 py-2 text-left text-xs transition-colors ${
                        selected
                          ? 'border-[#F2B705] bg-[#1A1A20] text-[#F4F4F5]'
                          : 'border-[#232329] bg-[#141418] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-[#F4F4F5]'
                      }`}
                    >
                      <span
                        className="flex h-4 w-4 shrink-0 overflow-hidden rounded-sm border border-white/15"
                        aria-hidden="true"
                      >
                        <span
                          className="h-full w-1/2"
                          style={{ backgroundColor: palette.background }}
                        />
                        <span
                          className="h-full w-1/2"
                          style={{ backgroundColor: palette.accent }}
                        />
                      </span>
                      <span className="truncate">{palette.name}</span>
                    </button>
                  );
                })}
              </div>

              {!isFilm && (
                <div className="space-y-1.5">
                  <span className="text-xs text-[#71717A]">Tipografía de escena</span>
                  <div className="grid grid-cols-2 gap-1 rounded-md bg-[#16161B] p-1">
                    {(
                      [
                        { id: 'display', label: 'Geométrica' },
                        { id: 'serif', label: 'Editorial' },
                      ] as Array<{ id: SceneFontId; label: string }>
                    ).map((fontOpt) => (
                      <button
                        key={fontOpt.id}
                        type="button"
                        onClick={() => onChange('sceneFont', fontOpt.id)}
                        className={`whitespace-nowrap shrink-0 rounded py-1.5 text-xs transition-colors ${
                          props.sceneFont === fontOpt.id
                            ? 'bg-[#27272F] font-medium text-[#F4F4F5]'
                            : 'text-[#71717A] hover:text-[#D4D4D8]'
                        }`}
                      >
                        {fontOpt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {is3d && (
              <section className="space-y-3.5 px-5 py-4">
                <h3 className="text-xs font-medium text-[#A1A1AA]">Cámara 3D</h3>

                <div className="space-y-1.5">
                  <span className="text-xs text-[#71717A]">Ángulo de encuadre</span>
                  <div className="grid grid-cols-3 gap-1 rounded-md bg-[#16161B] p-1">
                    {CAMERA_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onChange('cameraPreset', preset.id as CameraPresetId)}
                        className={`whitespace-nowrap shrink-0 rounded py-1.5 text-xs transition-colors ${
                          props.cameraPreset === preset.id
                            ? 'bg-[#27272F] font-medium text-[#F4F4F5]'
                            : 'text-[#71717A] hover:text-[#D4D4D8]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#71717A]">Velocidad de giro</span>
                    <span className="font-mono tabular-nums text-[#F4F4F5]">
                      {props.spinSpeed.toFixed(1)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.1}
                    value={props.spinSpeed}
                    onChange={(e) => onChange('spinSpeed', Number(e.target.value))}
                    className="studio-slider"
                  />
                </label>
              </section>
            )}

            {!isFilm && !isBlank && (
              <section className="space-y-3.5 px-5 py-4">
                <h3 className="text-xs font-medium text-[#A1A1AA]">Física de resorte</h3>

                <label className="block space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#71717A]">Amortiguación</span>
                    <span className="font-mono tabular-nums text-[#F4F4F5]">{props.damping}</span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={40}
                    step={1}
                    value={props.damping}
                    onChange={(e) => onChange('damping', Number(e.target.value))}
                    className="studio-slider"
                  />
                </label>

                <label className="block space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#71717A]">Rigidez</span>
                    <span className="font-mono tabular-nums text-[#F4F4F5]">{props.stiffness}</span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={240}
                    step={5}
                    value={props.stiffness}
                    onChange={(e) => onChange('stiffness', Number(e.target.value))}
                    className="studio-slider"
                  />
                </label>
              </section>
            )}

            <section className="space-y-2.5 px-5 py-4">
              <h3 className="text-xs font-medium text-[#A1A1AA]">Acabado y transiciones</h3>

              <label className="flex cursor-pointer items-center justify-between py-1">
                <span className="text-xs text-[#D4D4D8]">Fundido entrada y salida</span>
                <input
                  type="checkbox"
                  checked={Boolean(props.fadeEdges)}
                  onChange={(e) => onChange('fadeEdges', e.target.checked)}
                  className="h-4 w-4 accent-[#F2B705]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between py-1">
                <span className="text-xs text-[#D4D4D8]">Textura de grano fino</span>
                <input
                  type="checkbox"
                  checked={props.showGrain}
                  onChange={(e) => onChange('showGrain', e.target.checked)}
                  className="h-4 w-4 accent-[#F2B705]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between py-1">
                <span className="text-xs text-[#D4D4D8]">Cuadrícula de tercios</span>
                <input
                  type="checkbox"
                  checked={props.showGuides}
                  onChange={(e) => onChange('showGuides', e.target.checked)}
                  className="h-4 w-4 accent-[#F2B705]"
                />
              </label>
            </section>
          </div>
        )}

        {/* TAB 2: FORMAS Y FIGURAS */}
        {activeTab === 'formas' && (
          <div className="space-y-4 px-5 py-4">
            <div>
              <h3 className="text-xs font-medium text-[#F4F4F5]">Agregar elemento</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-[#8C8C96]">
                Añade formas, figuras o texto. Después muévelos y cambia su tamaño desde las esquinas sobre el video.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-md bg-[#16161B] p-1">
              <button
                type="button"
                onClick={() => setInsertAtPlayhead(false)}
                className={`rounded py-1.5 text-[11px] transition-colors ${
                  !insertAtPlayhead
                    ? 'bg-[#27272F] font-medium text-[#F4F4F5]'
                    : 'text-[#71717A] hover:text-[#D4D4D8]'
                }`}
              >
                Todo el video
              </button>
              <button
                type="button"
                onClick={() => setInsertAtPlayhead(true)}
                className={`rounded py-1.5 font-mono text-[11px] tabular-nums transition-colors ${
                  insertAtPlayhead
                    ? 'bg-[#27272F] font-medium text-[#F2B705]'
                    : 'text-[#71717A] hover:text-[#D4D4D8]'
                }`}
              >
                {`Desde cuadro ${currentFrame}`}
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1 rounded-md bg-[#16161B] p-1">
              {(
                [
                  { id: 'all', label: 'Todo' },
                  { id: 'formas', label: 'Formas' },
                  { id: 'figuras', label: 'Figuras' },
                  { id: 'texto', label: 'Texto' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setShapeFilter(cat.id)}
                  className={`whitespace-nowrap shrink-0 rounded py-1 text-[11px] transition-colors ${
                    shapeFilter === cat.id
                      ? 'bg-[#27272F] font-medium text-[#F4F4F5]'
                      : 'text-[#71717A] hover:text-[#D4D4D8]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {filteredCatalog.map((item) => (
                <button
                  key={item.kind}
                  type="button"
                  onClick={() => onAddLayer(item, insertAtPlayhead)}
                  className="group flex flex-col items-center justify-center gap-2 rounded-lg border border-[#232329] bg-[#141418] px-3 py-3.5 text-center transition-colors hover:border-[#F2B705]/70 hover:bg-[#1B1B22]"
                >
                  <div className="flex h-10 w-10 items-center justify-center">
                    {item.kind === 'text' ? (
                      <Type className="h-7 w-7 text-[#FAF6EE]" />
                    ) : (
                      <ShapeVectorGlyph kind={item.kind} color={item.defaultColor} size={36} />
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-medium text-[#D4D4D8] group-hover:text-white">
                    <Plus className="h-3 w-3 text-[#F2B705]" />
                    <span className="truncate">{item.label}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: CAPAS Y ANIMACIÓN INDIVIDUAL */}
        {activeTab === 'capas' && (
          <div className="flex flex-col divide-y divide-[#1E1E24]">
            <section className="px-5 py-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-medium text-[#A1A1AA]">Capas agregadas</h3>
                <button
                  type="button"
                  onClick={() => onTabChange('formas')}
                  className="flex items-center gap-1 text-[11px] font-medium text-[#F2B705] hover:text-[#FFD036]"
                >
                  <Plus className="h-3 w-3" />
                  Agregar
                </button>
              </div>

              {layers.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#27272F] bg-[#141418] px-4 py-6 text-center">
                  <p className="text-xs text-[#A1A1AA]">Aún no has agregado elementos.</p>
                  <button
                    type="button"
                    onClick={() => onTabChange('formas')}
                    className="mt-3 rounded-md bg-[#F2B705] px-3 py-1.5 text-xs font-semibold text-[#0A0A0D] hover:bg-[#FFD036]"
                  >
                    Abrir menú de formas
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {[...layers].reverse().map((layer, revIdx) => {
                    const actualIdx = layers.length - 1 - revIdx;
                    const active = layer.id === selectedLayerId;
                    return (
                      <div
                        key={layer.id}
                        onClick={() => onSelectLayer(layer.id)}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-md border px-2.5 py-2 transition-colors ${
                          active
                            ? 'border-[#F2B705] bg-[#1A1A22]'
                            : 'border-[#232329] bg-[#141418] hover:border-[#3F3F46]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                            {layer.kind === 'text' ? (
                              <Type className="h-4 w-4" style={{ color: layer.color }} />
                            ) : (
                              <ShapeVectorGlyph kind={layer.kind} color={layer.color} size={18} />
                            )}
                          </span>
                          <span
                            className={`truncate text-xs ${
                              layer.visible ? 'text-[#F4F4F5]' : 'text-[#71717A] line-through'
                            }`}
                          >
                            {layer.kind === 'text' ? layer.text || layer.name : layer.name}
                          </span>
                        </div>

                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateLayer(layer.id, { locked: !layer.locked });
                            }}
                            title={layer.locked ? 'Desbloquear' : 'Bloquear posición'}
                            aria-label={layer.locked ? 'Desbloquear capa' : 'Bloquear capa'}
                            className={`flex h-6 w-6 items-center justify-center rounded hover:bg-[#27272F] ${
                              layer.locked ? 'text-[#F2B705]' : 'text-[#8C8C96] hover:text-white'
                            }`}
                          >
                            {layer.locked ? (
                              <Lock className="h-3 w-3" />
                            ) : (
                              <Unlock className="h-3 w-3" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateLayer(layer.id, { visible: !layer.visible });
                            }}
                            title={layer.visible ? 'Ocultar' : 'Mostrar'}
                            aria-label={layer.visible ? 'Ocultar capa' : 'Mostrar capa'}
                            className="flex h-6 w-6 items-center justify-center rounded text-[#8C8C96] hover:bg-[#27272F] hover:text-white"
                          >
                            {layer.visible ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={actualIdx === layers.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              onReorderLayer(layer.id, 'up');
                            }}
                            title="Traer al frente"
                            aria-label="Traer al frente"
                            className="flex h-6 w-6 items-center justify-center rounded text-[#8C8C96] hover:bg-[#27272F] hover:text-white disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={actualIdx === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              onReorderLayer(layer.id, 'down');
                            }}
                            title="Enviar atrás"
                            aria-label="Enviar atrás"
                            className="flex h-6 w-6 items-center justify-center rounded text-[#8C8C96] hover:bg-[#27272F] hover:text-white disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Manual Inspector for Selected Layer */}
            {selectedLayer && (
              <div className="space-y-4 px-5 py-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-medium text-[#F4F4F5]">
                    Editar «{selectedLayer.name}»
                  </h3>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onDuplicateLayer(selectedLayer.id)}
                      title="Duplicar"
                      aria-label="Duplicar elemento"
                      className="flex h-7 w-7 items-center justify-center rounded text-[#A1A1AA] hover:bg-[#1E1E26] hover:text-white"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteLayer(selectedLayer.id)}
                      title="Eliminar"
                      aria-label="Eliminar elemento"
                      className="flex h-7 w-7 items-center justify-center rounded text-[#E07A5F] hover:bg-[#E07A5F]/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {selectedLayer.kind === 'text' && (
                  <div className="space-y-3">
                    <label className="block space-y-1.5">
                      <span className="text-xs text-[#71717A]">Texto</span>
                      <input
                        type="text"
                        value={selectedLayer.text || ''}
                        maxLength={120}
                        onChange={(e) =>
                          onUpdateLayer(selectedLayer.id, { text: e.target.value })
                        }
                        className="w-full rounded-md border border-[#27272F] bg-[#16161B] px-3 py-2 text-sm text-[#F4F4F5] focus:border-[#F2B705] focus:outline-none"
                      />
                    </label>
                    <div className="space-y-1.5">
                      <span className="text-xs text-[#71717A]">Tipografía</span>
                      <div className="grid grid-cols-3 gap-1 rounded-md bg-[#16161B] p-1">
                        {LAYER_FONT_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              onUpdateLayer(selectedLayer.id, {
                                fontFamily: opt.id as LayerFontFamily,
                              })
                            }
                            className={`rounded py-1 text-[11px] transition-colors ${
                              (selectedLayer.fontFamily || 'display') === opt.id
                                ? 'bg-[#27272F] font-medium text-[#F4F4F5]'
                                : 'text-[#71717A] hover:text-[#D4D4D8]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Individual Entrance/Loop Animation Selector */}
                <div className="space-y-2">
                  <span className="text-xs text-[#71717A]">Animación de entrada</span>
                  <div className="grid grid-cols-3 gap-1">
                    {LAYER_ANIMATIONS.map((anim) => {
                      const active = selectedLayer.animation === anim.id;
                      return (
                        <button
                          key={anim.id}
                          type="button"
                          onClick={() =>
                            onUpdateLayer(selectedLayer.id, {
                              animation: anim.id as LayerAnimationType,
                            })
                          }
                          className={`whitespace-nowrap shrink-0 rounded border px-1.5 py-1.5 text-[11px] transition-colors ${
                            active
                              ? 'border-[#F2B705] bg-[#1D1D24] font-medium text-[#F2B705]'
                              : 'border-[#232329] bg-[#141418] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-white'
                          }`}
                        >
                          {anim.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Exit Animation */}
                <div className="space-y-1.5">
                  <span className="text-xs text-[#71717A]">Animación de salida</span>
                  <div className="grid grid-cols-4 gap-1 rounded-md bg-[#16161B] p-1">
                    {LAYER_EXIT_ANIMATIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateLayer(selectedLayer.id, {
                            exitAnimation: opt.id as ExitAnimationType,
                          })
                        }
                        className={`rounded py-1 text-[10px] transition-colors ${
                          (selectedLayer.exitAnimation ?? 'fade') === opt.id
                            ? 'bg-[#27272F] font-medium text-[#F4F4F5]'
                            : 'text-[#71717A] hover:text-[#D4D4D8]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedLayer.animation !== 'none' && (
                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#71717A]">Velocidad de animación</span>
                      <span className="font-mono tabular-nums text-[#F4F4F5]">
                        {selectedLayer.animSpeed.toFixed(1)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={2.5}
                      step={0.1}
                      value={selectedLayer.animSpeed}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, {
                          animSpeed: Number(e.target.value),
                        })
                      }
                      className="studio-slider"
                    />
                  </label>
                )}

                {/* Color Swatches + Native Picker */}
                <div className="space-y-1.5">
                  <span className="text-xs text-[#71717A]">Color</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {LAYER_COLOR_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => onUpdateLayer(selectedLayer.id, { color: swatch })}
                        aria-label={`Color ${swatch}`}
                        className={`h-6 w-6 rounded border transition-transform hover:scale-105 ${
                          selectedLayer.color.toLowerCase() === swatch.toLowerCase()
                            ? 'border-[#F2B705] ring-1 ring-[#F2B705]'
                            : 'border-white/15'
                        }`}
                        style={{ backgroundColor: swatch }}
                      />
                    ))}
                    <input
                      type="color"
                      value={selectedLayer.color}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, { color: e.target.value })
                      }
                      aria-label="Color personalizado"
                      className="h-6 w-7 cursor-pointer rounded border border-white/15 bg-transparent"
                    />
                  </div>
                </div>

                {/* Quick Alignment + Flip & Shadow */}
                <div className="space-y-2">
                  <span className="text-xs text-[#71717A]">Alineación y estilo</span>
                  <div className="grid grid-cols-6 gap-1">
                    <button
                      type="button"
                      title="Alinear izquierda"
                      onClick={() => onUpdateLayer(selectedLayer.id, { x: 16 })}
                      className="flex h-7 items-center justify-center rounded border border-[#232329] bg-[#141418] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-white"
                    >
                      <AlignStartVertical className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Centrar horizontal"
                      onClick={() => onUpdateLayer(selectedLayer.id, { x: 50 })}
                      className="flex h-7 items-center justify-center rounded border border-[#232329] bg-[#141418] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-white"
                    >
                      <AlignCenterVertical className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Alinear derecha"
                      onClick={() => onUpdateLayer(selectedLayer.id, { x: 84 })}
                      className="flex h-7 items-center justify-center rounded border border-[#232329] bg-[#141418] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-white"
                    >
                      <AlignEndVertical className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Alinear arriba"
                      onClick={() => onUpdateLayer(selectedLayer.id, { y: 18 })}
                      className="flex h-7 items-center justify-center rounded border border-[#232329] bg-[#141418] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-white"
                    >
                      <AlignStartHorizontal className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Centrar vertical"
                      onClick={() => onUpdateLayer(selectedLayer.id, { y: 50 })}
                      className="flex h-7 items-center justify-center rounded border border-[#232329] bg-[#141418] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-white"
                    >
                      <AlignCenterHorizontal className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Alinear abajo"
                      onClick={() => onUpdateLayer(selectedLayer.id, { y: 82 })}
                      className="flex h-7 items-center justify-center rounded border border-[#232329] bg-[#141418] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-white"
                    >
                      <AlignEndHorizontal className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLayer(selectedLayer.id, { flipX: !selectedLayer.flipX })
                      }
                      className={`flex h-7 items-center justify-center gap-1 rounded border text-[11px] transition-colors ${
                        selectedLayer.flipX
                          ? 'border-[#F2B705] bg-[#1D1D24] text-[#F2B705]'
                          : 'border-[#232329] bg-[#141418] text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      <FlipHorizontal2 className="h-3 w-3" />
                      <span>Voltear H</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLayer(selectedLayer.id, { flipY: !selectedLayer.flipY })
                      }
                      className={`flex h-7 items-center justify-center gap-1 rounded border text-[11px] transition-colors ${
                        selectedLayer.flipY
                          ? 'border-[#F2B705] bg-[#1D1D24] text-[#F2B705]'
                          : 'border-[#232329] bg-[#141418] text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      <FlipVertical2 className="h-3 w-3" />
                      <span>Voltear V</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLayer(selectedLayer.id, { shadow: !selectedLayer.shadow })
                      }
                      className={`flex h-7 items-center justify-center rounded border text-[11px] transition-colors ${
                        selectedLayer.shadow
                          ? 'border-[#F2B705] bg-[#1D1D24] text-[#F2B705]'
                          : 'border-[#232329] bg-[#141418] text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      Sombra
                    </button>
                  </div>
                </div>

                {/* Manual Position X / Y */}
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#71717A]">Pos. X</span>
                      <span className="font-mono tabular-nums text-[#F4F4F5]">
                        {Math.round(selectedLayer.x)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={98}
                      step={0.5}
                      value={selectedLayer.x}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, { x: Number(e.target.value) })
                      }
                      className="studio-slider"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#71717A]">Pos. Y</span>
                      <span className="font-mono tabular-nums text-[#F4F4F5]">
                        {Math.round(selectedLayer.y)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={96}
                      step={0.5}
                      value={selectedLayer.y}
                      onChange={(e) =>
                        onUpdateLayer(selectedLayer.id, { y: Number(e.target.value) })
                      }
                      className="studio-slider"
                    />
                  </label>
                </div>

                {/* Size (Scale) / Rotation / Opacity */}
                <label className="block space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#71717A]">Tamaño (escala)</span>
                    <span className="font-mono tabular-nums text-[#F4F4F5]">
                      {selectedLayer.scale.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={4}
                    step={0.05}
                    value={selectedLayer.scale}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, { scale: Number(e.target.value) })
                    }
                    className="studio-slider"
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#71717A]">Rotación</span>
                    <span className="font-mono tabular-nums text-[#F4F4F5]">
                      {Math.round(selectedLayer.rotation)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    value={selectedLayer.rotation}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, {
                        rotation: Number(e.target.value),
                      })
                    }
                    className="studio-slider"
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#71717A]">Opacidad</span>
                    <span className="font-mono tabular-nums text-[#F4F4F5]">
                      {Math.round(selectedLayer.opacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={selectedLayer.opacity}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, { opacity: Number(e.target.value) })
                    }
                    className="studio-slider"
                  />
                </label>

                {/* Exact Frame Visibility Window */}
                {(() => {
                  const startFrame = Math.round(selectedLayer.startSec * props.fps);
                  const endFrame = Math.round(selectedLayer.endSec * props.fps);
                  const canSplitHere =
                    currentFrame > startFrame + 2 && currentFrame < endFrame - 2;
                  return (
                    <div className="space-y-3 border-t border-[#1E1E24] pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#D4D4D8]">
                          Aparición por fotogramas
                        </span>
                        <span className="font-mono text-[10px] tabular-nums text-[#8C8C96]">
                          {`${selectedLayer.startSec.toFixed(2)}s → ${selectedLayer.endSec.toFixed(2)}s`}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-[#71717A]">Cuadro inicio</span>
                            <button
                              type="button"
                              onClick={() => {
                                const nextStart = Math.min(currentFrame, endFrame - 1);
                                onUpdateLayer(selectedLayer.id, {
                                  startSec: Math.round((Math.max(0, nextStart) / props.fps) * 100) / 100,
                                });
                              }}
                              className="text-[10px] font-medium text-[#F2B705] hover:underline"
                            >
                              Usar actual
                            </button>
                          </div>
                          <input
                            type="number"
                            min={0}
                            max={Math.max(0, endFrame - 1)}
                            value={startFrame}
                            onChange={(e) => {
                              const raw = Number(e.target.value);
                              const clamped = Math.min(
                                Math.max(0, Number.isFinite(raw) ? raw : 0),
                                Math.max(0, endFrame - 1)
                              );
                              onUpdateLayer(selectedLayer.id, {
                                startSec: Math.round((clamped / props.fps) * 100) / 100,
                              });
                            }}
                            className="w-full rounded border border-[#27272F] bg-[#16161B] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#F4F4F5] focus:border-[#F2B705] focus:outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-[#71717A]">Cuadro fin</span>
                            <button
                              type="button"
                              onClick={() => {
                                const nextEnd = Math.max(currentFrame, startFrame + 1);
                                onUpdateLayer(selectedLayer.id, {
                                  endSec: Math.round((Math.min(totalFrames, nextEnd) / props.fps) * 100) / 100,
                                });
                              }}
                              className="text-[10px] font-medium text-[#F2B705] hover:underline"
                            >
                              Usar actual
                            </button>
                          </div>
                          <input
                            type="number"
                            min={Math.min(totalFrames, startFrame + 1)}
                            max={totalFrames}
                            value={endFrame}
                            onChange={(e) => {
                              const raw = Number(e.target.value);
                              const clamped = Math.max(
                                Math.min(totalFrames, startFrame + 1),
                                Math.min(totalFrames, Number.isFinite(raw) ? raw : totalFrames)
                              );
                              onUpdateLayer(selectedLayer.id, {
                                endSec: Math.round((clamped / props.fps) * 100) / 100,
                              });
                            }}
                            className="w-full rounded border border-[#27272F] bg-[#16161B] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#F4F4F5] focus:border-[#F2B705] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateLayer(selectedLayer.id, {
                              startSec: 0,
                              endSec: props.durationSec,
                            })
                          }
                          className="rounded border border-[#27272F] bg-[#141418] py-1.5 text-[11px] text-[#D4D4D8] hover:border-[#3F3F46] hover:text-white"
                        >
                          Todo el video
                        </button>
                        <button
                          type="button"
                          disabled={!canSplitHere}
                          onClick={() => onSplitLayer(selectedLayer.id)}
                          className="flex items-center justify-center gap-1 rounded border border-[#27272F] bg-[#141418] py-1.5 text-[11px] text-[#D4D4D8] hover:border-[#F2B705]/70 hover:text-[#F2B705] disabled:opacity-35"
                        >
                          <Scissors className="h-3 w-3" />
                          <span>Dividir aquí</span>
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {activeTab === 'audio' && (
          <AudioMixerPanel
            compositionId={compositionId}
            audioEnabled={audioEnabled}
            onToggleAudio={onToggleAudio}
            voiceEnabled={voiceEnabled}
            onToggleVoice={onToggleVoice}
            meadowMix={meadowMix}
            onChangeMeadowMix={onChangeMeadowMix}
            onPreviewChime={onPreviewChime}
            onPreviewStep={onPreviewStep}
            soloLocoMix={soloLocoMix}
            onChangeSoloLocoMix={onChangeSoloLocoMix}
            onPreviewAlarm={onPreviewAlarm}
            puebloMix={puebloMix}
            onChangePuebloMix={onChangePuebloMix}
            onPreviewBell={onPreviewBell}
          />
        )}
      </div>
    </aside>
  );
};
