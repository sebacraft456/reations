import React, { useCallback, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Pause,
  Play,
  Redo2,
  Repeat,
  RotateCcw,
  Scissors,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CustomLayer } from '../types/layers';
import { formatTimecode, type SequenceTrack } from '../types/studio';

interface TimelineProps {
  currentFrame: number;
  durationInFrames: number;
  fps: number;
  isPlaying: boolean;
  loop: boolean;
  playbackRate: number;
  tracks: SequenceTrack[];
  layers: CustomLayer[];
  selectedLayerId: string | null;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSelectLayer: (id: string) => void;
  onUpdateLayerTiming: (id: string, startSec: number, endSec: number) => void;
  onSplitLayerAtPlayhead: (id: string) => void;
  onInteractionStart?: () => void;
  showAudioToggle?: boolean;
  audioEnabled?: boolean;
  onToggleAudio?: () => void;
  voiceEnabled?: boolean;
  onToggleVoice?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onTogglePlay: () => void;
  onRestart: () => void;
  onStep: (delta: number) => void;
  onSeek: (frame: number) => void;
  onToggleLoop: () => void;
  onChangeRate: (rate: number) => void;
}

const SPEED_OPTIONS = [0.5, 1, 1.5, 2];

interface ClipDragState {
  mode: 'move' | 'trim-start' | 'trim-end';
  id: string;
  startClientX: number;
  origStartSec: number;
  origEndSec: number;
  trackWidth: number;
}

export const Timeline: React.FC<TimelineProps> = ({
  currentFrame,
  durationInFrames,
  fps,
  isPlaying,
  loop,
  playbackRate,
  tracks,
  layers,
  selectedLayerId,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSelectLayer,
  onUpdateLayerTiming,
  onSplitLayerAtPlayhead,
  onInteractionStart,
  showAudioToggle,
  audioEnabled,
  onToggleAudio,
  voiceEnabled,
  onToggleVoice,
  isFullscreen,
  onToggleFullscreen,
  onTogglePlay,
  onRestart,
  onStep,
  onSeek,
  onToggleLoop,
  onChangeRate,
}) => {
  const scrubberRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const clipDragRef = useRef<ClipDragState | null>(null);

  const safeFps = Math.max(1, fps);
  const safeDuration = Math.max(1, durationInFrames - 1);
  const totalSecExact = durationInFrames / safeFps;
  const progressPercent = Math.min(100, Math.max(0, (currentFrame / safeDuration) * 100));

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? null;
  const canSplitSelected = Boolean(
    selectedLayer &&
      currentFrame > Math.round(selectedLayer.startSec * safeFps) + 2 &&
      currentFrame < Math.round(selectedLayer.endSec * safeFps) - 2
  );

  const seekFromClientX = useCallback(
    (clientX: number) => {
      const el = scrubberRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
      onSeek(Math.round(ratio * safeDuration));
    },
    [onSeek, safeDuration]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    seekFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (clipDragRef.current) {
      e.stopPropagation();
      const drag = clipDragRef.current;
      const deltaPx = e.clientX - drag.startClientX;
      const deltaSec = (deltaPx / Math.max(1, drag.trackWidth)) * totalSecExact;
      const minSpanSec = Math.max(0.1, 3 / safeFps);

      if (drag.mode === 'move') {
        const span = drag.origEndSec - drag.origStartSec;
        const nextStart = Math.min(
          Math.max(0, drag.origStartSec + deltaSec),
          Math.max(0, totalSecExact - span)
        );
        const snappedStart = Math.round(nextStart * safeFps) / safeFps;
        onUpdateLayerTiming(
          drag.id,
          Math.round(snappedStart * 100) / 100,
          Math.round(Math.min(totalSecExact, snappedStart + span) * 100) / 100
        );
      } else if (drag.mode === 'trim-start') {
        const rawStart = Math.min(
          drag.origEndSec - minSpanSec,
          Math.max(0, drag.origStartSec + deltaSec)
        );
        const snapped = Math.round(rawStart * safeFps) / safeFps;
        onUpdateLayerTiming(drag.id, Math.round(snapped * 100) / 100, drag.origEndSec);
      } else {
        const rawEnd = Math.max(
          drag.origStartSec + minSpanSec,
          Math.min(totalSecExact, drag.origEndSec + deltaSec)
        );
        const snapped = Math.round(rawEnd * safeFps) / safeFps;
        onUpdateLayerTiming(drag.id, drag.origStartSec, Math.round(snapped * 100) / 100);
      }
      return;
    }

    if (!draggingRef.current) return;
    seekFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
    clipDragRef.current = null;
  };

  const startClipDrag = (
    e: React.PointerEvent,
    layer: CustomLayer,
    mode: ClipDragState['mode']
  ) => {
    e.stopPropagation();
    onSelectLayer(layer.id);
    if (layer.locked) return;
    const rect = scrubberRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    onInteractionStart?.();
    clipDragRef.current = {
      mode,
      id: layer.id,
      startClientX: e.clientX,
      origStartSec: layer.startSec,
      origEndSec: layer.endSec,
      trackWidth: rect.width,
    };
    scrubberRef.current?.setPointerCapture(e.pointerId);
  };

  const totalSeconds = Math.max(1, Math.round(durationInFrames / safeFps));
  const stepSec = totalSeconds > 20 ? 10 : 1;
  const rulerMarks: number[] = [];
  for (let s = 0; s < totalSeconds; s += stepSec) {
    rulerMarks.push(s);
  }
  rulerMarks.push(totalSeconds);

  return (
    <section
      aria-label="Línea de tiempo y controles de reproducción"
      className="border-t border-[#232329] bg-[#0F0F13] select-none"
    >
      {/* Transport Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E1E24] px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onRestart}
            title="Volver al inicio (R)"
            aria-label="Volver al inicio"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#A1A1AA] transition-colors hover:bg-[#1C1C22] hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onStep(-1)}
            title="Fotograma anterior (←)"
            aria-label="Fotograma anterior"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#A1A1AA] transition-colors hover:bg-[#1C1C22] hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            title={isPlaying ? 'Pausar (Espacio)' : 'Reproducir (Espacio)'}
            aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
            className="flex h-9 w-9 items-center justify-center rounded-md bg-[#F2B705] text-[#0A0A0D] transition-transform duration-150 hover:bg-[#FFD036] active:scale-95"
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 translate-x-0.5 fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onStep(1)}
            title="Siguiente fotograma (→)"
            aria-label="Siguiente fotograma"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#A1A1AA] transition-colors hover:bg-[#1C1C22] hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="ml-2 flex items-baseline gap-2 font-mono text-xs tabular-nums">
            <span className="text-[#F4F4F5]">{formatTimecode(currentFrame, safeFps)}</span>
            <span className="text-[#52525B]" aria-hidden="true">
              /
            </span>
            <span className="text-[#71717A]">{formatTimecode(durationInFrames, safeFps)}</span>
            <span className="hidden text-[#52525B] md:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden text-[#71717A] md:inline">
              F{currentFrame} / {durationInFrames}
            </span>
          </div>

          {/* Editing tools: Undo, Redo, Split */}
          <div className="ml-2 flex items-center gap-0.5 border-l border-[#232329] pl-2">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Deshacer (Ctrl+Z)"
              aria-label="Deshacer"
              className="flex h-7 w-7 items-center justify-center rounded text-[#A1A1AA] transition-colors hover:bg-[#1C1C22] hover:text-white disabled:opacity-30"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Rehacer (Ctrl+Shift+Z)"
              aria-label="Rehacer"
              className="flex h-7 w-7 items-center justify-center rounded text-[#A1A1AA] transition-colors hover:bg-[#1C1C22] hover:text-white disabled:opacity-30"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
            {selectedLayer && (
              <button
                type="button"
                disabled={!canSplitSelected}
                onClick={() => onSplitLayerAtPlayhead(selectedLayer.id)}
                title="Dividir capa en el fotograma actual"
                aria-label="Dividir capa en el fotograma actual"
                className="ml-0.5 flex h-7 items-center gap-1 rounded px-2 text-[11px] font-medium text-[#D4D4D8] transition-colors hover:bg-[#1C1C22] hover:text-[#F2B705] disabled:opacity-30"
              >
                <Scissors className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Dividir</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {showAudioToggle && onToggleVoice && (
            <button
              type="button"
              onClick={onToggleVoice}
              aria-pressed={Boolean(voiceEnabled)}
              title="Voz en off"
              className={`flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-2.5 text-xs font-medium transition-colors ${
                voiceEnabled
                  ? 'bg-[#27272F] text-[#F2B705]'
                  : 'text-[#A1A1AA] hover:bg-[#1C1C22] hover:text-[#F4F4F5]'
              }`}
            >
              {voiceEnabled ? (
                <Mic className="h-3.5 w-3.5" />
              ) : (
                <MicOff className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {voiceEnabled ? 'Voz activa' : 'Sin voz'}
              </span>
            </button>
          )}

          {showAudioToggle && onToggleAudio && (
            <button
              type="button"
              onClick={onToggleAudio}
              aria-pressed={Boolean(audioEnabled)}
              title="Audio ambiente"
              className={`flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-2.5 text-xs font-medium transition-colors ${
                audioEnabled
                  ? 'bg-[#27272F] text-[#F2B705]'
                  : 'text-[#A1A1AA] hover:bg-[#1C1C22] hover:text-[#F4F4F5]'
              }`}
            >
              {audioEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {audioEnabled ? 'Ambiente' : 'Sin ambiente'}
              </span>
            </button>
          )}

          <div
            className="flex items-center gap-0.5 rounded-md bg-[#18181D] p-0.5"
            role="group"
            aria-label="Velocidad de reproducción"
          >
            {SPEED_OPTIONS.map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => onChangeRate(rate)}
                className={`whitespace-nowrap shrink-0 rounded px-2 py-1 font-mono text-[11px] tabular-nums transition-colors ${
                  playbackRate === rate
                    ? 'bg-[#27272F] text-[#F4F4F5]'
                    : 'text-[#71717A] hover:text-[#D4D4D8]'
                }`}
              >
                {rate}×
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleLoop}
            aria-pressed={loop}
            title="Repetir en bucle"
            className={`flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-2.5 text-xs font-medium transition-colors ${
              loop
                ? 'bg-[#27272F] text-[#F2B705]'
                : 'text-[#71717A] hover:bg-[#1C1C22] hover:text-[#D4D4D8]'
            }`}
          >
            <Repeat className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Bucle</span>
          </button>

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={
                isFullscreen
                  ? 'Salir de pantalla completa (Esc / F)'
                  : 'Ver en pantalla completa (F)'
              }
              aria-label={
                isFullscreen ? 'Salir de pantalla completa' : 'Ver en pantalla completa'
              }
              className="flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#18181D] px-2.5 text-xs font-medium text-[#D4D4D8] transition-colors hover:bg-[#27272F] hover:text-white"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {isFullscreen ? 'Salir' : 'Pantalla completa'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Multi-Track Sequence Timeline + Editable Layer Clips */}
      <div className="studio-scroll max-h-[178px] overflow-y-auto px-4 py-3 sm:px-6">
        <div className="grid grid-cols-[120px_1fr] gap-3 sm:grid-cols-[158px_1fr]">
          {/* Track Labels */}
          <div className="flex flex-col pt-5">
            {tracks.map((track) => (
              <div
                key={track.id}
                className="flex h-5 items-center truncate pr-2 text-[11px] text-[#A1A1AA]"
              >
                {track.label}
              </div>
            ))}

            {[...layers].reverse().map((layer) => {
              const active = layer.id === selectedLayerId;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => onSelectLayer(layer.id)}
                  className={`flex h-6 items-center gap-1.5 truncate pr-2 text-left text-[11px] transition-colors ${
                    active ? 'font-medium text-[#F2B705]' : 'text-[#D4D4D8] hover:text-white'
                  } ${!layer.visible ? 'opacity-45 line-through' : ''}`}
                >
                  {layer.locked && <Lock className="h-2.5 w-2.5 shrink-0 text-[#8C8C96]" />}
                  <span className="truncate">
                    {layer.kind === 'text' ? layer.text || layer.name : layer.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Interactive Scrubber Area */}
          <div
            ref={scrubberRef}
            role="slider"
            tabIndex={0}
            aria-label="Posición de la línea de tiempo"
            aria-valuemin={0}
            aria-valuemax={safeDuration}
            aria-valuenow={currentFrame}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                onStep(1);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                onStep(-1);
              }
            }}
            className="relative cursor-ew-resize touch-none"
          >
            {/* Time Ruler */}
            <div className="relative h-5 border-b border-[#1E1E24]">
              {rulerMarks.map((sec) => {
                const leftPct = (sec / totalSeconds) * 100;
                return (
                  <div
                    key={sec}
                    className="pointer-events-none absolute top-0 flex h-full flex-col justify-between"
                    style={{
                      left: `${leftPct}%`,
                      transform:
                        sec === totalSeconds
                          ? 'translateX(-100%)'
                          : sec === 0
                          ? 'translateX(0%)'
                          : 'translateX(-50%)',
                    }}
                  >
                    <span className="font-mono text-[10px] tabular-nums text-[#71717A]">
                      {sec}s
                    </span>
                    <span className="h-1.5 w-px bg-[#2E2E36]" />
                  </div>
                );
              })}
            </div>

            {/* Scene Sequence Bars */}
            <div className="flex flex-col">
              {tracks.map((track) => (
                <div
                  key={track.id}
                  className="relative flex h-5 items-center border-b border-[#18181D]"
                >
                  <div
                    className="h-3 rounded-[3px] transition-opacity duration-150"
                    style={{
                      position: 'absolute',
                      left: `${track.startRatio * 100}%`,
                      width: `${Math.max(2, (track.endRatio - track.startRatio) * 100)}%`,
                      backgroundColor: track.color,
                      opacity: track.id === 'bg' ? 0.35 : 0.78,
                    }}
                  />
                </div>
              ))}

              {/* Interactive Custom Layer Clip Bars */}
              {[...layers].reverse().map((layer) => {
                const startRatio = Math.min(1, Math.max(0, layer.startSec / totalSecExact));
                const endRatio = Math.min(1, Math.max(startRatio, layer.endSec / totalSecExact));
                const widthPct = Math.max(2.2, (endRatio - startRatio) * 100);
                const selected = layer.id === selectedLayerId;
                const sf = Math.round(layer.startSec * safeFps);
                const ef = Math.round(layer.endSec * safeFps);

                return (
                  <div
                    key={layer.id}
                    className="relative flex h-6 items-center border-b border-[#18181D]"
                  >
                    <div
                      onPointerDown={(e) => startClipDrag(e, layer, 'move')}
                      title={`${layer.name}: cuadros ${sf} → ${ef} (arrastra para mover o recorta bordes)`}
                      style={{
                        position: 'absolute',
                        left: `${startRatio * 100}%`,
                        width: `${Math.min(100 - startRatio * 100, widthPct)}%`,
                        backgroundColor: selected ? '#F2B705' : layer.color,
                        opacity: layer.visible ? (selected ? 0.95 : 0.72) : 0.28,
                      }}
                      className={`group flex h-4 items-center justify-between overflow-hidden rounded-[3px] border ${
                        selected ? 'border-white/70' : 'border-black/40'
                      } ${layer.locked ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'}`}
                    >
                      <span
                        onPointerDown={(e) => startClipDrag(e, layer, 'trim-start')}
                        title="Recortar inicio"
                        className="h-full w-2 shrink-0 cursor-ew-resize bg-black/35 hover:bg-white/60"
                      />
                      <span className="pointer-events-none truncate px-1 font-mono text-[9px] font-semibold text-[#0A0A0D]">
                        {`${sf}–${ef}`}
                      </span>
                      <span
                        onPointerDown={(e) => startClipDrag(e, layer, 'trim-end')}
                        title="Recortar fin"
                        className="h-full w-2 shrink-0 cursor-ew-resize bg-black/35 hover:bg-white/60"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Playhead */}
            <div
              className="pointer-events-none absolute bottom-0 top-0 z-10 w-[1.5px] bg-[#F2B705]"
              style={{ left: `${progressPercent}%` }}
            >
              <div className="absolute -left-[5px] top-0 h-2.5 w-[11px] rounded-b-[3px] bg-[#F2B705]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
