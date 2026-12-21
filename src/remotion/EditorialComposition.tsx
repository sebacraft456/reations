import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { RemotionSceneInputProps } from '../types/studio';
import { getFontFamily } from '../types/studio';
import { OverlayGrid } from './components/OverlayGrid';

export const EditorialComposition: React.FC<RemotionSceneInputProps> = ({
  title,
  subtitle,
  kicker,
  palette,
  sceneFont,
  damping,
  stiffness,
  showGuides,
  showGrain,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();

  const isPortrait = height > width;
  const isSquare = width === height;
  const baseUnit = Math.min(width, height);

  const fontFamily = getFontFamily(sceneFont);
  const words = (title.trim() || 'Diseño en movimiento').split(/\s+/);

  // Subtle global scale drift for cinematic presence
  const cameraScale = interpolate(frame, [0, durationInFrames], [1.02, 1.0], {
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // Top & bottom opening fade-out curtain
  const outroStart = Math.max(durationInFrames - Math.round(fps * 0.7), 1);
  const globalFadeOut = interpolate(frame, [outroStart, durationInFrames - 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Sweeping accent rule progress
  const ruleProgress = spring({
    frame: Math.max(0, frame - Math.round(fps * 0.15)),
    fps,
    config: { damping: Math.max(8, damping), stiffness: Math.max(40, stiffness) },
  });

  // Architectural background circle drift
  const circleShift = interpolate(frame, [0, durationInFrames], [-40, 40]);

  const titleSize = isPortrait
    ? baseUnit * 0.115
    : isSquare
    ? baseUnit * 0.105
    : baseUnit * 0.125;

  const kickerSize = Math.max(15, baseUnit * 0.024);
  const subtitleSize = Math.max(18, baseUnit * (isPortrait ? 0.036 : 0.031));
  const paddingX = isPortrait ? width * 0.1 : width * 0.09;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.background,
        color: palette.text,
        overflow: 'hidden',
      }}
    >
      {/* Ambient architectural backdrop */}
      <AbsoluteFill
        style={{
          transform: `scale(${cameraScale})`,
          opacity: globalFadeOut,
        }}
      >
        <div
          style={{
            position: 'absolute',
            right: isPortrait ? '-22%' : '-8%',
            top: isPortrait ? '10%' : '-18%',
            width: baseUnit * 0.92,
            height: baseUnit * 0.92,
            borderRadius: '9999px',
            background: `radial-gradient(circle at 38% 38%, ${palette.accent}26, ${palette.accent}05 55%, transparent 72%)`,
            transform: `translate3d(${circleShift}px, ${circleShift * 0.4}px, 0)`,
          }}
        />

        {/* Hairline framing borders */}
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{ position: 'absolute', inset: 0 }}
        >
          <line
            x1={paddingX}
            y1={height * 0.16}
            x2={paddingX + (width - paddingX * 2) * ruleProgress}
            y2={height * 0.16}
            stroke={palette.line}
            strokeWidth={1.5}
          />
          <line
            x1={paddingX}
            y1={height * 0.84}
            x2={paddingX + (width - paddingX * 2) * ruleProgress}
            y2={height * 0.84}
            stroke={palette.line}
            strokeWidth={1.5}
          />
          <circle
            cx={width - paddingX - baseUnit * 0.06}
            cy={height * 0.5}
            r={baseUnit * 0.24}
            fill="none"
            stroke={palette.line}
            strokeWidth={1}
            strokeDasharray={`${Math.PI * 2 * baseUnit * 0.24}`}
            strokeDashoffset={
              Math.PI * 2 * baseUnit * 0.24 * (1 - interpolate(frame, [0, durationInFrames * 0.65], [0, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }))
            }
            opacity={0.75}
          />
        </svg>

        {/* Sequence 1: Kicker & Top Metadata */}
        <Sequence from={0}>
          <KickerRow
            kicker={kicker}
            palette={palette}
            paddingX={paddingX}
            height={height}
            kickerSize={kickerSize}
            damping={damping}
            stiffness={stiffness}
          />
        </Sequence>

        {/* Sequence 2: Staggered Editorial Headline */}
        <Sequence from={Math.round(fps * 0.18)}>
          <div
            style={{
              position: 'absolute',
              left: paddingX,
              right: paddingX,
              top: isPortrait ? height * 0.27 : height * 0.26,
              bottom: height * 0.24,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                columnGap: titleSize * 0.28,
                rowGap: titleSize * 0.06,
                maxWidth: isPortrait ? '100%' : '84%',
              }}
            >
              {words.map((word, index) => (
                <MaskedWord
                  key={`${word}-${index}`}
                  word={word}
                  delayFrames={index * Math.max(3, Math.round(fps * 0.1))}
                  fontSize={titleSize}
                  fontFamily={fontFamily}
                  color={index === words.length - 1 ? palette.accent : palette.text}
                  damping={damping}
                  stiffness={stiffness}
                />
              ))}
            </div>

            {/* Horizontal Accent Bar */}
            <div
              style={{
                marginTop: baseUnit * 0.045,
                height: Math.max(4, baseUnit * 0.006),
                width: baseUnit * 0.14 * ruleProgress,
                backgroundColor: palette.accent,
                borderRadius: 9999,
              }}
            />

            {/* Sequence 3: Subtitle */}
            <Sequence from={Math.round(fps * 0.55)} layout="none">
              <SubtitleBlock
                subtitle={subtitle}
                color={palette.muted}
                fontSize={subtitleSize}
                maxWidth={isPortrait ? '96%' : '62%'}
                marginTop={baseUnit * 0.036}
                damping={damping}
                stiffness={stiffness}
              />
            </Sequence>
          </div>
        </Sequence>

        {/* Footer coordinate mark */}
        <div
          style={{
            position: 'absolute',
            left: paddingX,
            right: paddingX,
            bottom: height * 0.095,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: Math.max(13, baseUnit * 0.019),
            color: palette.muted,
            fontVariantNumeric: 'tabular-nums',
            opacity: interpolate(frame, [fps * 0.3, fps * 0.9], [0, 0.85], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          <span>{`${String(Math.floor(frame / fps)).padStart(2, '0')}:${String(frame % fps).padStart(2, '0')}`}</span>
          <span>{`${width} × ${height}`}</span>
        </div>
      </AbsoluteFill>

      <OverlayGrid showGuides={showGuides} showGrain={showGrain} palette={palette} />
    </AbsoluteFill>
  );
};

const KickerRow: React.FC<{
  kicker: string;
  palette: RemotionSceneInputProps['palette'];
  paddingX: number;
  height: number;
  kickerSize: number;
  damping: number;
  stiffness: number;
}> = ({ kicker, palette, paddingX, height, kickerSize, damping, stiffness }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = spring({
    frame,
    fps,
    config: { damping: Math.max(10, damping), stiffness: Math.max(60, stiffness) },
  });

  const translateY = interpolate(progress, [0, 1], [18, 0]);
  const opacity = interpolate(progress, [0, 0.6], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <div
      style={{
        position: 'absolute',
        left: paddingX,
        right: paddingX,
        top: height * 0.095,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        transform: `translate3d(0, ${translateY}px, 0)`,
        opacity,
      }}
    >
      <span
        style={{
          fontFamily: '"DM Sans", system-ui, sans-serif',
          fontSize: kickerSize,
          fontWeight: 500,
          letterSpacing: '0.02em',
          color: palette.text,
        }}
      >
        {kicker || 'Estudio Cuadro'}
      </span>
      <span
        style={{
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: kickerSize * 0.86,
          color: palette.accent,
        }}
      >
        01 / 04
      </span>
    </div>
  );
};

const MaskedWord: React.FC<{
  word: string;
  delayFrames: number;
  fontSize: number;
  fontFamily: string;
  color: string;
  damping: number;
  stiffness: number;
}> = ({ word, delayFrames, fontSize, fontFamily, color, damping, stiffness }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: {
      damping: Math.max(8, damping),
      stiffness: Math.max(40, stiffness),
      mass: 0.9,
    },
  });

  const translateY = interpolate(progress, [0, 1], [fontSize * 1.15, 0]);
  const opacity = interpolate(progress, [0, 0.45], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <span style={{ overflow: 'hidden', display: 'inline-block', paddingBottom: fontSize * 0.08 }}>
      <span
        style={{
          display: 'inline-block',
          fontFamily,
          fontSize,
          fontWeight: 600,
          lineHeight: 1.04,
          letterSpacing: '-0.03em',
          color,
          transform: `translate3d(0, ${translateY}px, 0)`,
          opacity,
        }}
      >
        {word}
      </span>
    </span>
  );
};

const SubtitleBlock: React.FC<{
  subtitle: string;
  color: string;
  fontSize: number;
  maxWidth: string;
  marginTop: number;
  damping: number;
  stiffness: number;
}> = ({ subtitle, color, fontSize, maxWidth, marginTop, damping, stiffness }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = spring({
    frame,
    fps,
    config: { damping: Math.max(10, damping), stiffness: Math.max(50, stiffness) },
  });

  const translateY = interpolate(progress, [0, 1], [24, 0]);
  const opacity = interpolate(progress, [0, 0.8], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <p
      style={{
        margin: 0,
        marginTop,
        maxWidth,
        fontFamily: '"DM Sans", system-ui, sans-serif',
        fontSize,
        lineHeight: 1.48,
        fontWeight: 400,
        color,
        transform: `translate3d(0, ${translateY}px, 0)`,
        opacity,
      }}
    >
      {subtitle}
    </p>
  );
};
