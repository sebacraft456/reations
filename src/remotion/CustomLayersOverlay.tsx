import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { CustomLayer, LayerKind } from '../types/layers';

export const ShapeVectorGlyph: React.FC<{
  kind: LayerKind;
  color: string;
  size?: number;
}> = ({ kind, color, size = 100 }) => {
  switch (kind) {
    case 'circle':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="42" fill={color} />
        </svg>
      );
    case 'rect':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <rect x="12" y="22" width="76" height="56" rx="10" fill={color} />
        </svg>
      );
    case 'triangle':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <polygon points="50,12 90,84 10,84" fill={color} />
        </svg>
      );
    case 'star':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <polygon
            points="50,8 61,35 90,37 68,56 75,85 50,70 25,85 32,56 10,37 39,35"
            fill={color}
          />
        </svg>
      );
    case 'heart':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <path
            d="M50 86 C20 66, 8 44, 18 28 C27 14, 44 16, 50 30 C56 16, 73 14, 82 28 C92 44, 80 66, 50 86 Z"
            fill={color}
          />
        </svg>
      );
    case 'arrow':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <line x1="12" y1="50" x2="76" y2="50" stroke={color} strokeWidth="10" strokeLinecap="round" />
          <polyline
            points="54,26 80,50 54,74"
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'line':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <line x1="8" y1="50" x2="92" y2="50" stroke={color} strokeWidth="8" strokeLinecap="round" />
        </svg>
      );
    case 'cloud':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <path
            d="M24 72 H76 A18 18 0 0 0 78 36 A22 22 0 0 0 38 30 A16 16 0 0 0 24 72 Z"
            fill={color}
          />
        </svg>
      );
    case 'house':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <rect x="20" y="46" width="60" height="42" rx="3" fill={color} />
          <polygon points="10,48 50,14 90,48" fill="#9B3D28" />
          <rect x="42" y="62" width="16" height="26" rx="2" fill="#4D2E1B" />
          <rect x="27" y="54" width="10" height="10" rx="1" fill="#F2B705" />
        </svg>
      );
    case 'tree':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <rect x="44" y="58" width="12" height="32" rx="2" fill="#5A3924" />
          <circle cx="50" cy="40" r="24" fill={color} />
          <circle cx="34" cy="48" r="16" fill={color} opacity="0.92" />
          <circle cx="66" cy="48" r="16" fill={color} opacity="0.92" />
        </svg>
      );
    case 'bird':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <path
            d="M14 54 Q32 24 50 50 Q68 24 86 54"
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'sun':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="22" fill={color} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line
              key={a}
              x1="50"
              y1="10"
              x2="50"
              y2="20"
              stroke={color}
              strokeWidth="6"
              strokeLinecap="round"
              transform={`rotate(${a} 50 50)`}
            />
          ))}
        </svg>
      );
    case 'moon':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <path
            d="M64 14 A36 36 0 1 0 86 68 A28 28 0 1 1 64 14 Z"
            fill={color}
          />
        </svg>
      );
    case 'person':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <circle cx="50" cy="22" r="13" fill="#D6A07B" />
          <path d="M32 42 Q50 34 68 42 L74 70 L26 70 Z" fill={color} />
          <rect x="34" y="70" width="11" height="22" rx="4" fill="#2B2420" />
          <rect x="55" y="70" width="11" height="22" rx="4" fill="#2B2420" />
        </svg>
      );
    case 'bicycle':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <circle cx="26" cy="68" r="18" fill="none" stroke="#1E1B18" strokeWidth="6" />
          <circle cx="74" cy="68" r="18" fill="none" stroke="#1E1B18" strokeWidth="6" />
          <path
            d="M26 68 L48 68 L66 42 L40 42 Z M74 68 L64 34 L56 32"
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'lamp':
      return (
        <svg width={size} height={size} viewBox="0 0 100 100">
          <circle cx="50" cy="26" r="20" fill={color} opacity="0.28" />
          <rect x="46" y="34" width="8" height="58" fill="#1F2333" />
          <rect x="38" y="18" width="24" height="18" rx="4" fill="#1F2333" />
          <circle cx="50" cy="27" r="7" fill={color} />
        </svg>
      );
    case 'text':
    default:
      return null;
  }
};

interface CustomLayersOverlayProps {
  layers?: CustomLayer[];
}

const FONT_FAMILY_CSS: Record<string, string> = {
  display: '"Bricolage Grotesque", system-ui, sans-serif',
  serif: '"Fraunces", Georgia, serif',
  mono: '"JetBrains Mono", monospace',
};

export const CustomLayersOverlay: React.FC<CustomLayersOverlayProps> = ({ layers }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  if (!layers || layers.length === 0) return null;

  const baseUnit = Math.min(width, height);
  const safeFps = Math.max(1, fps);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      {layers.map((layer) => {
        if (!layer.visible) return null;

        const startFrame = Math.round(layer.startSec * safeFps);
        const endFrame = Math.round(layer.endSec * safeFps);
        if (frame < startFrame || frame > endFrame) return null;

        const localFrame = Math.max(0, frame - startFrame);
        const localSec = localFrame / safeFps;
        const remainingFrames = Math.max(0, endFrame - frame);
        const remainingSec = remainingFrames / safeFps;
        const spd = Math.max(0.25, layer.animSpeed || 1);

        let tx = 0;
        let ty = 0;
        let rotOffset = 0;
        let scaleOffset = 1;
        let alphaOffset = 1;

        switch (layer.animation) {
          case 'fade': {
            alphaOffset = interpolate(localSec, [0, 0.65 / spd], [0, 1], {
              extrapolateRight: 'clamp',
            });
            break;
          }
          case 'slide-up': {
            const p = spring({
              frame: localFrame,
              fps: safeFps,
              config: { damping: 14, stiffness: 90 * spd },
            });
            ty = interpolate(p, [0, 1], [baseUnit * 0.14, 0]);
            alphaOffset = interpolate(p, [0, 0.5], [0, 1], { extrapolateRight: 'clamp' });
            break;
          }
          case 'slide-left': {
            const p = spring({
              frame: localFrame,
              fps: safeFps,
              config: { damping: 15, stiffness: 90 * spd },
            });
            tx = interpolate(p, [0, 1], [-baseUnit * 0.18, 0]);
            alphaOffset = interpolate(p, [0, 0.5], [0, 1], { extrapolateRight: 'clamp' });
            break;
          }
          case 'bounce': {
            const p = spring({
              frame: localFrame,
              fps: safeFps,
              config: { damping: 7, stiffness: 120 * spd },
            });
            scaleOffset = Math.max(0.1, p);
            ty = -Math.abs(Math.sin(localSec * 4 * spd)) * baseUnit * 0.032;
            break;
          }
          case 'float': {
            ty = Math.sin(localSec * 2.2 * spd) * baseUnit * 0.025;
            rotOffset = Math.sin(localSec * 1.3 * spd) * 4;
            break;
          }
          case 'spin': {
            rotOffset = localSec * 65 * spd;
            break;
          }
          case 'pulse': {
            scaleOffset = 1 + Math.sin(localSec * 3.8 * spd) * 0.12;
            break;
          }
          case 'drift': {
            const span = Math.max(0.5, layer.endSec - layer.startSec);
            const prog = ((localSec * spd) / span) % 1;
            tx = interpolate(prog, [0, 1], [-width * 0.18, width * 0.45]);
            ty = Math.sin(localSec * 3.2 * spd) * baseUnit * 0.02;
            break;
          }
          case 'none':
          default:
            break;
        }

        // Configurable exit animation at the end of the layer's frame window
        const exitMode = layer.exitAnimation ?? 'fade';
        const exitWindowSec = 0.35;
        if (exitMode !== 'none' && remainingSec < exitWindowSec && endFrame - startFrame > 4) {
          const exitT = Math.max(0, Math.min(1, remainingSec / exitWindowSec));
          if (exitMode === 'fade') {
            alphaOffset *= exitT;
          } else if (exitMode === 'slide-down') {
            ty += (1 - exitT) * baseUnit * 0.1;
            alphaOffset *= exitT;
          } else if (exitMode === 'shrink') {
            scaleOffset *= Math.max(0.05, exitT);
            alphaOffset *= exitT;
          }
        }

        const glyphSize = baseUnit * 0.15;
        const flipX = layer.flipX ? -1 : 1;
        const flipY = layer.flipY ? -1 : 1;
        const fontCss = FONT_FAMILY_CSS[layer.fontFamily || 'display'] || FONT_FAMILY_CSS.display;

        return (
          <div
            key={layer.id}
            style={{
              position: 'absolute',
              left: `${layer.x}%`,
              top: `${layer.y}%`,
              opacity: Math.min(1, Math.max(0, layer.opacity * alphaOffset)),
              transform: `translate(-50%, -50%) translate3d(${tx}px, ${ty}px, 0) rotate(${layer.rotation + rotOffset}deg) scale(${layer.scale * scaleOffset * flipX}, ${layer.scale * scaleOffset * flipY})`,
              transformOrigin: 'center center',
              filter:
                layer.shadow && layer.kind !== 'text'
                  ? 'drop-shadow(0 8px 18px rgba(0, 0, 0, 0.55))'
                  : undefined,
              willChange: 'transform, opacity',
            }}
          >
            {layer.kind === 'text' ? (
              <span
                style={{
                  display: 'block',
                  whiteSpace: 'nowrap',
                  fontFamily: fontCss,
                  fontSize: Math.max(18, baseUnit * 0.056),
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  color: layer.color,
                  textShadow: layer.shadow ? '0 4px 18px rgba(0, 0, 0, 0.65)' : undefined,
                }}
              >
                {layer.text || 'Texto'}
              </span>
            ) : (
              <ShapeVectorGlyph kind={layer.kind} color={layer.color} size={glyphSize} />
            )}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
