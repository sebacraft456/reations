import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { RemotionSceneInputProps } from '../types/studio';
import { OverlayGrid } from './components/OverlayGrid';

export const BlankComposition: React.FC<RemotionSceneInputProps> = ({
  palette,
  bgColor,
  fadeEdges,
  showGrain,
  showGuides,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const fadeFrames = Math.max(1, Math.round(fps * 0.45));
  const opacity = fadeEdges
    ? interpolate(frame, [0, fadeFrames], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }) *
      interpolate(
        frame,
        [Math.max(fadeFrames, durationInFrames - fadeFrames), Math.max(fadeFrames + 1, durationInFrames - 1)],
        [1, 0],
        { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
      )
    : 1;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor || palette.background,
        opacity,
      }}
    >
      <OverlayGrid
        showGrain={showGrain}
        showGuides={showGuides}
        palette={palette}
      />
    </AbsoluteFill>
  );
};
