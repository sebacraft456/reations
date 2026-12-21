import React, { useRef, useState } from 'react';
import type { CustomLayer } from '../types/layers';

interface CanvasEditorOverlayProps {
  layers: CustomLayer[];
  selectedLayerId: string | null;
  editMode: boolean;
  currentFrame: number;
  fps: number;
  onSelectLayer: (id: string | null) => void;
  onMoveLayer: (id: string, x: number, y: number) => void;
  onResizeLayer: (id: string, scale: number) => void;
  onInteractionStart?: () => void;
}

type DragState =
  | {
      mode: 'move';
      id: string;
      offsetX: number;
      offsetY: number;
    }
  | {
      mode: 'resize';
      id: string;
      centerX: number;
      centerY: number;
      startDist: number;
      startScale: number;
    };

export const CanvasEditorOverlay: React.FC<CanvasEditorOverlayProps> = ({
  layers,
  selectedLayerId,
  editMode,
  currentFrame,
  fps,
  onSelectLayer,
  onMoveLayer,
  onResizeLayer,
  onInteractionStart,
}) => {
  const overlayRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<DragState | null>(null);
  const [snapGuide, setSnapGuide] = useState<{ x: boolean; y: boolean }>({
    x: false,
    y: false,
  });
  const [liveScale, setLiveScale] = useState<number | null>(null);

  if (!editMode || layers.length === 0) return null;

  const safeFps = Math.max(1, fps);

  const toPercent = (clientX: number, clientY: number) => {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 50, y: 50 };
    return {
      x: Math.min(98, Math.max(2, ((clientX - rect.left) / rect.width) * 100)),
      y: Math.min(96, Math.max(4, ((clientY - rect.top) / rect.height) * 100)),
    };
  };

  const handlePointerDownMove = (e: React.PointerEvent, layer: CustomLayer) => {
    e.stopPropagation();
    onSelectLayer(layer.id);
    if (layer.locked) return;

    onInteractionStart?.();
    const pos = toPercent(e.clientX, e.clientY);
    draggingRef.current = {
      mode: 'move',
      id: layer.id,
      offsetX: layer.x - pos.x,
      offsetY: layer.y - pos.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerDownResize = (e: React.PointerEvent, layer: CustomLayer) => {
    e.stopPropagation();
    onSelectLayer(layer.id);
    if (layer.locked) return;

    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;

    onInteractionStart?.();
    const centerX = rect.left + (layer.x / 100) * rect.width;
    const centerY = rect.top + (layer.y / 100) * rect.height;
    const startDist = Math.max(
      14,
      Math.hypot(e.clientX - centerX, e.clientY - centerY)
    );

    draggingRef.current = {
      mode: 'resize',
      id: layer.id,
      centerX,
      centerY,
      startDist,
      startScale: layer.scale,
    };
    setLiveScale(layer.scale);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = draggingRef.current;
    if (!drag) return;
    e.stopPropagation();

    if (drag.mode === 'move') {
      const pos = toPercent(e.clientX, e.clientY);
      let nextX = Math.min(98, Math.max(2, pos.x + drag.offsetX));
      let nextY = Math.min(96, Math.max(4, pos.y + drag.offsetY));

      const snapX = Math.abs(nextX - 50) <= 1.6;
      const snapY = Math.abs(nextY - 50) <= 1.6;
      if (snapX) nextX = 50;
      if (snapY) nextY = 50;
      setSnapGuide({ x: snapX, y: snapY });

      onMoveLayer(
        drag.id,
        Math.round(nextX * 10) / 10,
        Math.round(nextY * 10) / 10
      );
      return;
    }

    const currentDist = Math.max(
      10,
      Math.hypot(e.clientX - drag.centerX, e.clientY - drag.centerY)
    );
    const nextScale = Math.round(
      Math.min(4, Math.max(0.2, drag.startScale * (currentDist / drag.startDist))) * 100
    ) / 100;
    setLiveScale(nextScale);
    onResizeLayer(drag.id, nextScale);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    e.stopPropagation();
    draggingRef.current = null;
    setSnapGuide({ x: false, y: false });
    setLiveScale(null);
  };

  const overlayRect = overlayRef.current?.getBoundingClientRect();
  const baseBoxUnit = overlayRect
    ? Math.min(overlayRect.width, overlayRect.height)
    : 450;

  return (
    <div
      ref={overlayRef}
      onClick={() => onSelectLayer(null)}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="absolute inset-0 z-20 cursor-default select-none"
      aria-label="Área interactiva para mover y redimensionar objetos"
    >
      {/* Smart center snap hairlines */}
      {snapGuide.x && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 top-0 left-1/2 w-px -translate-x-1/2 bg-[#F2B705]/75"
        />
      )}
      {snapGuide.y && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-[#F2B705]/75"
        />
      )}

      {layers.map((layer) => {
        if (!layer.visible) return null;
        const startFrame = Math.round(layer.startSec * safeFps);
        const endFrame = Math.round(layer.endSec * safeFps);
        const inRange = currentFrame >= startFrame && currentFrame <= endFrame;
        const selected = layer.id === selectedLayerId;

        if (!inRange && !selected) return null;

        const baseGlyph = baseBoxUnit * 0.16;
        const hitW =
          layer.kind === 'text'
            ? Math.max(88, (layer.text?.length || 5) * baseBoxUnit * 0.035)
            : Math.max(46, baseGlyph);
        const hitH =
          layer.kind === 'text'
            ? Math.max(34, baseBoxUnit * 0.085)
            : Math.max(46, baseGlyph);

        const boxW = Math.min(
          baseBoxUnit * 1.4,
          Math.max(32, hitW * Math.max(0.25, layer.scale))
        );
        const boxH = Math.min(
          baseBoxUnit * 1.4,
          Math.max(28, hitH * Math.max(0.25, layer.scale))
        );

        const cornerHandles = [
          { key: 'nw', className: '-left-1.5 -top-1.5 cursor-nwse-resize' },
          { key: 'ne', className: '-right-1.5 -top-1.5 cursor-nesw-resize' },
          { key: 'sw', className: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
          { key: 'se', className: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
        ];

        return (
          <div
            key={layer.id}
            role="button"
            tabIndex={0}
            aria-label={`Editar ${layer.name}`}
            onClick={(e) => {
              e.stopPropagation();
              onSelectLayer(layer.id);
            }}
            onPointerDown={(e) => handlePointerDownMove(e, layer)}
            style={{
              position: 'absolute',
              left: `${layer.x}%`,
              top: `${layer.y}%`,
              width: `${boxW}px`,
              height: `${boxH}px`,
              transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
              touchAction: 'none',
            }}
            className={`group flex items-center justify-center rounded-md ${
              layer.locked ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'
            } ${
              selected
                ? inRange
                  ? 'border border-[#F2B705] bg-[#F2B705]/10'
                  : 'border border-dashed border-[#F2B705]/70 bg-[#F2B705]/5'
                : 'border border-transparent hover:border-white/45 hover:bg-white/5'
            }`}
          >
            {selected && (
              <>
                <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#F2B705] px-1.5 py-0.5 text-[10px] font-semibold text-[#0A0A0D]">
                  {liveScale !== null
                    ? `${liveScale.toFixed(2)}×`
                    : !inRange
                    ? `${layer.name} (fuera de cuadro)`
                    : layer.locked
                    ? `${layer.name} (bloqueada)`
                    : layer.name}
                </span>

                {!layer.locked &&
                  cornerHandles.map((handle) => (
                    <span
                      key={handle.key}
                      onPointerDown={(e) => handlePointerDownResize(e, layer)}
                      title="Arrastra para cambiar tamaño"
                      className={`absolute h-3 w-3 rounded-full border border-[#0A0A0D] bg-[#F2B705] shadow ${handle.className}`}
                    />
                  ))}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};
