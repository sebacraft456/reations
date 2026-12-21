import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { RemotionSceneInputProps } from '../types/studio';
import { getFontFamily } from '../types/studio';
import { OverlayGrid } from './components/OverlayGrid';

const QUARTERLY_DATA = [
  { label: 'T1', value: 38 },
  { label: 'T2', value: 56 },
  { label: 'T3', value: 72 },
  { label: 'T4', value: 94 },
];

export const DataStoryComposition: React.FC<RemotionSceneInputProps> = ({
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
  const baseUnit = Math.min(width, height);
  const fontFamily = getFontFamily(sceneFont);
  const paddingX = width * 0.085;

  const headerSpring = spring({
    frame,
    fps,
    config: { damping: Math.max(10, damping), stiffness: Math.max(55, stiffness) },
  });

  const counterProgress = interpolate(frame, [Math.round(fps * 0.2), durationInFrames * 0.65], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const totalGrowth = Math.round(counterProgress * 148);

  const outroStart = Math.max(1, durationInFrames - Math.round(fps * 0.55));
  const fadeOut = interpolate(frame, [outroStart, durationInFrames - 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Chart geometry
  const chartW = isPortrait ? width - paddingX * 2 : (width - paddingX * 2) * 0.54;
  const chartH = isPortrait ? height * 0.34 : height * 0.44;
  const barGap = chartW * 0.075;
  const barWidth = (chartW - barGap * (QUARTERLY_DATA.length - 1)) / QUARTERLY_DATA.length;

  // Trend curve coordinates
  const points = QUARTERLY_DATA.map((item, idx) => {
    const x = idx * (barWidth + barGap) + barWidth / 2;
    const y = chartH - (item.value / 100) * (chartH * 0.86) - chartH * 0.08;
    return { x, y };
  });

  const linePath = points
    .map((pt, idx) => {
      if (idx === 0) return `M ${pt.x} ${pt.y}`;
      const prev = points[idx - 1];
      const cx = (prev.x + pt.x) / 2;
      return `C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
    })
    .join(' ');

  const lineLength = chartW * 1.4;
  const curveDraw = interpolate(
    frame,
    [Math.round(fps * 0.35), durationInFrames * 0.78],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette.background,
        color: palette.text,
        overflow: 'hidden',
      }}
    >
      {/* Technical background hairlines */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: 'absolute', inset: 0, opacity: 0.45 }}
      >
        {[0.25, 0.5, 0.75].map((ratio) => (
          <line
            key={ratio}
            x1={paddingX}
            y1={height * ratio}
            x2={width - paddingX}
            y2={height * ratio}
            stroke={palette.line}
            strokeWidth={1}
          />
        ))}
      </svg>

      <AbsoluteFill
        style={{
          padding: `${height * 0.1}px ${paddingX}px`,
          display: 'flex',
          flexDirection: isPortrait ? 'column' : 'row',
          justifyContent: 'space-between',
          alignItems: isPortrait ? 'stretch' : 'center',
          gap: baseUnit * 0.06,
          opacity: fadeOut,
        }}
      >
        {/* Left / Top Editorial Narrative */}
        <div
          style={{
            flex: isPortrait ? 'none' : 1,
            display: 'flex',
            flexDirection: 'column',
            transform: `translate3d(0, ${interpolate(headerSpring, [0, 1], [28, 0])}px, 0)`,
            opacity: interpolate(headerSpring, [0, 0.6], [0, 1], { extrapolateRight: 'clamp' }),
          }}
        >
          <span
            style={{
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: Math.max(13, baseUnit * 0.022),
              color: palette.accent,
              marginBottom: baseUnit * 0.024,
            }}
          >
            {kicker}
          </span>

          <h2
            style={{
              margin: 0,
              fontFamily,
              fontSize: baseUnit * (isPortrait ? 0.092 : 0.088),
              fontWeight: 600,
              lineHeight: 1.05,
              letterSpacing: '-0.03em',
              color: palette.text,
            }}
          >
            {title}
          </h2>

          <p
            style={{
              margin: 0,
              marginTop: baseUnit * 0.024,
              fontFamily: '"DM Sans", system-ui, sans-serif',
              fontSize: Math.max(15, baseUnit * 0.026),
              lineHeight: 1.5,
              color: palette.muted,
              maxWidth: isPortrait ? '96%' : '90%',
            }}
          >
            {subtitle}
          </p>

          <div
            style={{
              marginTop: baseUnit * 0.055,
              paddingTop: baseUnit * 0.032,
              borderTop: `1px solid ${palette.line}`,
              display: 'flex',
              alignItems: 'baseline',
              gap: baseUnit * 0.02,
            }}
          >
            <span
              style={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: baseUnit * 0.115,
                fontWeight: 500,
                lineHeight: 1,
                fontVariantNumeric: 'tabular-nums',
                color: palette.accent,
              }}
            >
              +{totalGrowth}%
            </span>
            <span
              style={{
                fontFamily: '"DM Sans", system-ui, sans-serif',
                fontSize: Math.max(14, baseUnit * 0.024),
                color: palette.muted,
              }}
            >
              variación acumulada
            </span>
          </div>
        </div>

        {/* Right / Bottom Animated Bar + Spline Chart */}
        <div
          style={{
            width: chartW,
            height: chartH + baseUnit * 0.06,
            position: 'relative',
            flexShrink: 0,
          }}
        >
          {/* Baseline */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: baseUnit * 0.055,
              height: 1.5,
              backgroundColor: palette.line,
            }}
          />

          {/* Bars */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: baseUnit * 0.055,
              height: chartH,
              display: 'flex',
              alignItems: 'flex-end',
              gap: barGap,
            }}
          >
            {QUARTERLY_DATA.map((item, idx) => {
              const barSpring = spring({
                frame: Math.max(0, frame - Math.round(fps * (0.12 + idx * 0.1))),
                fps,
                config: { damping: Math.max(10, damping), stiffness: Math.max(55, stiffness) },
              });
              const targetH = (item.value / 100) * (chartH * 0.86);
              const displayValue = Math.round(item.value * Math.min(1, barSpring));
              const isPeak = idx === QUARTERLY_DATA.length - 1;

              return (
                <div
                  key={item.label}
                  style={{
                    width: barWidth,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    position: 'relative',
                  }}
                >
                  <span
                    style={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: Math.max(13, baseUnit * 0.022),
                      fontVariantNumeric: 'tabular-nums',
                      color: isPeak ? palette.accent : palette.text,
                      marginBottom: baseUnit * 0.014,
                      opacity: interpolate(barSpring, [0, 0.4], [0, 1], { extrapolateRight: 'clamp' }),
                    }}
                  >
                    {displayValue}
                  </span>
                  <div
                    style={{
                      width: '100%',
                      height: Math.max(2, targetH * barSpring),
                      backgroundColor: isPeak ? palette.accent : palette.surface,
                      border: isPeak ? 'none' : `1px solid ${palette.line}`,
                      borderBottom: 'none',
                      borderRadius: `${Math.max(4, baseUnit * 0.008)}px ${Math.max(4, baseUnit * 0.008)}px 0 0`,
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      bottom: -baseUnit * 0.044,
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: Math.max(13, baseUnit * 0.021),
                      color: palette.muted,
                    }}
                  >
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Smooth SVG Trend Spline Overlay */}
          <svg
            width={chartW}
            height={chartH}
            viewBox={`0 0 ${chartW} ${chartH}`}
            style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' }}
          >
            <path
              d={linePath}
              fill="none"
              stroke={palette.text}
              strokeWidth={Math.max(2, baseUnit * 0.0038)}
              strokeLinecap="round"
              strokeDasharray={lineLength}
              strokeDashoffset={lineLength * (1 - curveDraw)}
              opacity={0.92}
            />
            {points.map((pt, idx) => {
              const dotOpacity = interpolate(
                curveDraw,
                [idx / (points.length - 0.5), Math.min(1, idx / (points.length - 0.5) + 0.14)],
                [0, 1],
                { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
              );
              return (
                <circle
                  key={idx}
                  cx={pt.x}
                  cy={pt.y}
                  r={Math.max(4.5, baseUnit * 0.008)}
                  fill={palette.accent}
                  stroke={palette.background}
                  strokeWidth={2}
                  opacity={dotOpacity}
                />
              );
            })}
          </svg>
        </div>
      </AbsoluteFill>

      <OverlayGrid showGuides={showGuides} showGrain={showGrain} palette={palette} />
    </AbsoluteFill>
  );
};
