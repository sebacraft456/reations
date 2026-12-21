import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CompositionId, RemotionSceneInputProps } from '../types/studio';
import { BlankComposition } from './BlankComposition';
import { CustomLayersOverlay } from './CustomLayersOverlay';
import { DataStoryComposition } from './DataStoryComposition';
import { EditorialComposition } from './EditorialComposition';
import { EnEstePuebloComposition } from './EnEstePuebloComposition';
import { Gyro3DComposition } from './Gyro3DComposition';
import { Meadow3DComposition } from './Meadow3DComposition';
import { Monoliths3DComposition } from './Monoliths3DComposition';
import { SoloLoco3DComposition } from './SoloLoco3DComposition';

export interface StageCompositionProps extends RemotionSceneInputProps {
  compositionId: CompositionId;
}

export const StageComposition: React.FC<StageCompositionProps> = ({
  compositionId,
  customLayers,
  fadeEdges,
  ...sceneProps
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const shouldGlobalFade = Boolean(fadeEdges) && compositionId !== 'blank';
  const fadeFrames = Math.max(1, Math.round(fps * 0.45));
  const wrapperOpacity = shouldGlobalFade
    ? interpolate(frame, [0, fadeFrames], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }) *
      interpolate(
        frame,
        [
          Math.max(fadeFrames, durationInFrames - fadeFrames),
          Math.max(fadeFrames + 1, durationInFrames - 1),
        ],
        [1, 0],
        { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
      )
    : 1;

  return (
    <AbsoluteFill style={{ opacity: wrapperOpacity }}>
      {compositionId === 'blank' && (
        <BlankComposition {...sceneProps} fadeEdges={fadeEdges} />
      )}
      {compositionId === 'sololoco3d' && <SoloLoco3DComposition {...sceneProps} />}
      {compositionId === 'meadow3d' && <Meadow3DComposition {...sceneProps} />}
      {compositionId === 'pueblo' && <EnEstePuebloComposition {...sceneProps} />}
      {compositionId === 'gyro3d' && <Gyro3DComposition {...sceneProps} />}
      {compositionId === 'monoliths3d' && <Monoliths3DComposition {...sceneProps} />}
      {compositionId === 'editorial' && <EditorialComposition {...sceneProps} />}
      {compositionId === 'data' && <DataStoryComposition {...sceneProps} />}

      {/* User-added movable, frame-timed shapes, figures & text rendered deterministically */}
      <CustomLayersOverlay layers={customLayers} />
    </AbsoluteFill>
  );
};
