import React from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import type { ScenePalette } from '../../types/studio';

interface OverlayGridProps {
  showGuides: boolean;
  showGrain: boolean;
  palette: ScenePalette;
}

export const OverlayGrid: React.FC<OverlayGridProps> = ({
  showGuides,
  showGrain,
  palette,
}) => {
  const { width, height } = useVideoConfig();

  return (
    <>
      {showGrain && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            opacity: palette.isLight ? 0.045 : 0.06,
            mixBlendMode: palette.isLight ? 'multiply' : 'screen',
          }}
        >
          <svg width={width} height={height} xmlns="http://www.w3.org/2000/svg">
            <filter id="cuadro-film-grain">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.72"
                numOctaves="2"
                stitchTiles="stitch"
              />
              <feColorMatrix type="saturate" values="0" />
            </filter>
            <rect width="100%" height="100%" filter="url(#cuadro-film-grain)" />
          </svg>
        </AbsoluteFill>
      )}

      {showGuides && (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
            {/* Rule of thirds */}
            <line
              x1={width / 3}
              y1={0}
              x2={width / 3}
              y2={height}
              stroke={palette.accent}
              strokeWidth={1}
              strokeOpacity={0.28}
              strokeDasharray="6 6"
            />
            <line
              x1={(width / 3) * 2}
              y1={0}
              x2={(width / 3) * 2}
              y2={height}
              stroke={palette.accent}
              strokeWidth={1}
              strokeOpacity={0.28}
              strokeDasharray="6 6"
            />
            <line
              x1={0}
              y1={height / 3}
              x2={width}
              y2={height / 3}
              stroke={palette.accent}
              strokeWidth={1}
              strokeOpacity={0.28}
              strokeDasharray="6 6"
            />
            <line
              x1={0}
              y1={(height / 3) * 2}
              x2={width}
              y2={(height / 3) * 2}
              stroke={palette.accent}
              strokeWidth={1}
              strokeOpacity={0.28}
              strokeDasharray="6 6"
            />
            {/* Safe margin frame */}
            <rect
              x={width * 0.06}
              y={height * 0.06}
              width={width * 0.88}
              height={height * 0.88}
              fill="none"
              stroke={palette.text}
              strokeWidth={1}
              strokeOpacity={0.18}
            />
            {/* Center crosshair */}
            <line
              x1={width / 2 - 12}
              y1={height / 2}
              x2={width / 2 + 12}
              y2={height / 2}
              stroke={palette.accent}
              strokeWidth={1.2}
              strokeOpacity={0.45}
            />
            <line
              x1={width / 2}
              y1={height / 2 - 12}
              x2={width / 2}
              y2={height / 2 + 12}
              stroke={palette.accent}
              strokeWidth={1.2}
              strokeOpacity={0.45}
            />
          </svg>
        </AbsoluteFill>
      )}
    </>
  );
};
