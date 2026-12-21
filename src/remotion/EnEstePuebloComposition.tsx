import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { RemotionSceneInputProps } from '../types/studio';
import { OverlayGrid } from './components/OverlayGrid';
import { ActDawnVillage, ActMorningDetails } from './pueblo/ActsOneTwo';
import {
  ActAfternoonStreet,
  ActSoulOfTown,
  ActTwilightClosing,
} from './pueblo/ActsThreeFourFive';

interface ActSegment {
  id: string;
  label: string;
  startSec: number;
  endSec: number;
}

const VOICE_AUDIO_SRC =
  '/assets/aistudio/ElevenLabs_audio_elevenlabs-v4_En_este_pueblo__2026-12-20T23_35_55_a602e8a9.mp3';

const ACTS: ActSegment[] = [
  { id: 'gancho', label: 'El Gancho', startSec: 0, endSec: 5.0 },
  { id: 'detalle', label: 'El Detalle Cotidiano', startSec: 4.0, endSec: 14.8 },
  { id: 'contraste', label: 'El Contraste', startSec: 13.8, endSec: 30.8 },
  { id: 'alma', label: 'El Giro Emocional', startSec: 29.8, endSec: 39.8 },
  { id: 'cierre', label: 'El Cierre', startSec: 38.8, endSec: 50.0 },
];

interface VoiceCue {
  startSec: number;
  endSec: number;
  text: string;
}

const VOICE_CUES: VoiceCue[] = [
  {
    startSec: 0.0,
    endSec: 4.0,
    text: 'En este pueblo, el tiempo no se mide con relojes…',
  },
  {
    startSec: 4.1,
    endSec: 8.8,
    text: 'Se mide por el olor a pan recién hecho a las seis de la mañana,',
  },
  {
    startSec: 8.9,
    endSec: 14.1,
    text: 'por el canto de los gallos y por el saludo de quien te conoce desde que naciste.',
  },
  {
    startSec: 14.3,
    endSec: 20.0,
    text: 'Aquí todos saben tu nombre, pero nadie tiene prisa por llegar a ningún lado.',
  },
  {
    startSec: 20.2,
    endSec: 26.1,
    text: 'Mientras el mundo afuera corre, aquí nos sentamos en la puerta a ver pasar la tarde…',
  },
  {
    startSec: 26.2,
    endSec: 30.1,
    text: '…y a recordar historias que nunca salieron en los libros.',
  },
  {
    startSec: 30.3,
    endSec: 34.3,
    text: 'Dicen que es un lugar pequeño, pero si te quedas lo suficiente,',
  },
  {
    startSec: 34.4,
    endSec: 39.1,
    text: 'sus calles guardan más vida que muchas ciudades grandes.',
  },
  {
    startSec: 39.3,
    endSec: 43.1,
    text: 'Porque en este pueblo… no vienes solo de visita.',
  },
  {
    startSec: 43.2,
    endSec: 46.6,
    text: 'Vienes a acordarte de quién eres.',
  },
];

export const EnEstePuebloComposition: React.FC<RemotionSceneInputProps> = ({
  title,
  kicker,
  palette,
  showGuides,
  showGrain,
  voiceEnabled = true,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();

  const isPortrait = height > width;
  const baseUnit = Math.min(width, height);
  const scriptTime = (frame / Math.max(1, durationInFrames - 1)) * 50;

  const isCool = palette.id === 'cobalto';
  const isSepia = palette.id === 'marfil';

  // Global opening fade-in & closing fade-to-black
  const fadeIn = interpolate(scriptTime, [0, 0.8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(scriptTime, [48.0, 49.9], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const masterOpacity = fadeIn * fadeOut;

  // Title spring entrance (0:00 - 0:05.2)
  const titleSpring = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 90 },
  });
  const titleOpacity =
    interpolate(scriptTime, [0.3, 1.1], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }) *
    interpolate(scriptTime, [4.2, 5.2], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

  // Closing quiet signature (46.5 - 49.8)
  const endCardOpacity =
    interpolate(scriptTime, [46.5, 47.4], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }) *
    interpolate(scriptTime, [48.6, 49.9], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

  const activeSceneIndex =
    scriptTime < 4.4
      ? 0
      : scriptTime < 14.2
      ? 1
      : scriptTime < 30.2
      ? 2
      : scriptTime < 39.2
      ? 3
      : 4;

  // Active kinetic subtitle cue
  const activeCue = VOICE_CUES.find(
    (c) => scriptTime >= c.startSec && scriptTime <= c.endSec
  );
  const cueOpacity = activeCue
    ? Math.min(
        interpolate(scriptTime, [activeCue.startSec, activeCue.startSec + 0.35], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
        interpolate(scriptTime, [activeCue.endSec - 0.4, activeCue.endSec], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      )
    : 0;

  const words = activeCue ? activeCue.text.split(/\s+/) : [];
  const wordProgress = activeCue
    ? Math.min(
        1,
        Math.max(0, (scriptTime - activeCue.startSec) / Math.max(0.2, activeCue.endSec - activeCue.startSec - 0.35))
      )
    : 0;
  const activeWordIdx = Math.floor(wordProgress * words.length);

  // Smooth cross-dissolve opacity helper for each living act
  const getActOpacity = (act: ActSegment, isFirst: boolean, isLast: boolean): number => {
    const fadeInAct = isFirst
      ? 1
      : interpolate(scriptTime, [act.startSec, act.startSec + 1.0], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.sin),
        });
    const fadeOutAct = isLast
      ? 1
      : interpolate(scriptTime, [act.endSec - 1.0, act.endSec], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.sin),
        });
    return fadeInAct * fadeOutAct;
  };

  const sepiaOverlay = isSepia ? 'rgba(130, 92, 52, 0.22)' : 'transparent';

  return (
    <AbsoluteFill style={{ backgroundColor: '#050507', overflow: 'hidden' }}>
      {voiceEnabled && <Audio src={VOICE_AUDIO_SRC} volume={1} />}
      <AbsoluteFill style={{ opacity: masterOpacity }}>
        {/* Act 1: Dawn Village */}
        {scriptTime <= ACTS[0].endSec + 0.1 && (
          <AbsoluteFill style={{ opacity: getActOpacity(ACTS[0], true, false) }}>
            <ActDawnVillage
              t={Math.max(0, scriptTime - ACTS[0].startSec)}
              duration={ACTS[0].endSec - ACTS[0].startSec}
              isCool={isCool}
              isSepia={isSepia}
            />
          </AbsoluteFill>
        )}

        {/* Act 2: Morning Details (Rooster, Coffee, Dog, Door, Broom) */}
        {scriptTime >= ACTS[1].startSec - 0.1 && scriptTime <= ACTS[1].endSec + 0.1 && (
          <AbsoluteFill style={{ opacity: getActOpacity(ACTS[1], false, false) }}>
            <ActMorningDetails
              t={Math.max(0, scriptTime - ACTS[1].startSec)}
              duration={ACTS[1].endSec - ACTS[1].startSec}
              isCool={isCool}
              isSepia={isSepia}
            />
          </AbsoluteFill>
        )}

        {/* Act 3: Afternoon Street (Parallax, Cyclist, Elder on Bench) */}
        {scriptTime >= ACTS[2].startSec - 0.1 && scriptTime <= ACTS[2].endSec + 0.1 && (
          <AbsoluteFill style={{ opacity: getActOpacity(ACTS[2], false, false) }}>
            <ActAfternoonStreet
              t={Math.max(0, scriptTime - ACTS[2].startSec)}
              duration={ACTS[2].endSec - ACTS[2].startSec}
              isCool={isCool}
              isSepia={isSepia}
            />
          </AbsoluteFill>
        )}

        {/* Act 4: Soul of the Town (Potter's Wheel + Children & Ringing Bells) */}
        {scriptTime >= ACTS[3].startSec - 0.1 && scriptTime <= ACTS[3].endSec + 0.1 && (
          <AbsoluteFill style={{ opacity: getActOpacity(ACTS[3], false, false) }}>
            <ActSoulOfTown
              t={Math.max(0, scriptTime - ACTS[3].startSec)}
              duration={ACTS[3].endSec - ACTS[3].startSec}
              isCool={isCool}
              isSepia={isSepia}
            />
          </AbsoluteFill>
        )}

        {/* Act 5: Twilight Closing (Night Sky, Moon, Lamps Turning On, Fireflies) */}
        {scriptTime >= ACTS[4].startSec - 0.1 && (
          <AbsoluteFill style={{ opacity: getActOpacity(ACTS[4], false, true) }}>
            <ActTwilightClosing
              t={Math.max(0, scriptTime - ACTS[4].startSec)}
              duration={ACTS[4].endSec - ACTS[4].startSec}
              isCool={isCool}
              isSepia={isSepia}
            />
          </AbsoluteFill>
        )}

        {/* Optional Sepia / Vintage Wash */}
        {isSepia && (
          <AbsoluteFill
            style={{
              backgroundColor: sepiaOverlay,
              mixBlendMode: 'multiply',
              pointerEvents: 'none',
            }}
          />
        )}

        {/* Subtle Bottom Contrast Scrim for Subtitle Readability */}
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            background:
              'linear-gradient(180deg, rgba(6,6,10,0.34) 0%, transparent 22%, transparent 66%, rgba(6,6,10,0.72) 100%)',
          }}
        />

        {/* Quiet Top Chapter Label */}
        <div
          style={{
            position: 'absolute',
            top: height * 0.055,
            left: width * 0.06,
            right: width * 0.06,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: Math.max(11, baseUnit * 0.019),
            color: 'rgba(250, 246, 238, 0.8)',
            opacity: interpolate(scriptTime, [0.4, 1.2, 47.2, 48.2], [0, 0.85, 0.85, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          <span>{kicker || 'Cortometraje animado · 50s'}</span>
          <span>{`0${activeSceneIndex + 1} / 05 · ${ACTS[activeSceneIndex].label}`}</span>
        </div>

        {/* Animated Opening Title (0:00 - 0:05.2) */}
        {titleOpacity > 0.01 && (
          <AbsoluteFill
            style={{
              alignItems: 'center',
              justifyContent: 'flex-start',
              paddingTop: isPortrait ? height * 0.2 : height * 0.14,
              pointerEvents: 'none',
              opacity: titleOpacity,
              transform: `translate3d(0, ${interpolate(titleSpring, [0, 1], [24, 0])}px, 0)`,
            }}
          >
            <h1
              style={{
                margin: 0,
                fontFamily: '"Fraunces", Georgia, serif',
                fontSize: baseUnit * (isPortrait ? 0.11 : 0.1),
                fontWeight: 600,
                fontStyle: 'italic',
                letterSpacing: '-0.02em',
                color: '#FAF6EE',
                textAlign: 'center',
                textShadow: '0 8px 28px rgba(0, 0, 0, 0.45)',
              }}
            >
              {title || 'En este pueblo...'}
            </h1>
          </AbsoluteFill>
        )}

        {/* Word-by-Word Kinetic Subtitles (Shorts / Reels Rhythm) */}
        {activeCue && cueOpacity > 0.01 && (
          <div
            style={{
              position: 'absolute',
              left: width * 0.075,
              right: width * 0.075,
              bottom: height * (isPortrait ? 0.1 : 0.078),
              display: 'flex',
              justifyContent: 'center',
              textAlign: 'center',
              pointerEvents: 'none',
              opacity: cueOpacity,
            }}
          >
            <p
              style={{
                margin: 0,
                maxWidth: isPortrait ? '96%' : '82%',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                columnGap: baseUnit * 0.013,
                rowGap: baseUnit * 0.004,
                fontFamily: '"Bricolage Grotesque", system-ui, sans-serif',
                fontSize: Math.max(18, baseUnit * (isPortrait ? 0.048 : 0.04)),
                fontWeight: 700,
                lineHeight: 1.24,
                letterSpacing: '-0.015em',
                textShadow: '0 3px 16px rgba(0, 0, 0, 0.85)',
              }}
            >
              {words.map((word, idx) => {
                const isCurrent = idx === activeWordIdx;
                const isSpoken = idx < activeWordIdx;
                return (
                  <span
                    key={`${word}-${idx}`}
                    style={{
                      display: 'inline-block',
                      color: isCurrent
                        ? '#F2B705'
                        : isSpoken
                        ? '#FAF6EE'
                        : 'rgba(250, 246, 238, 0.58)',
                      transform: `scale(${isCurrent ? 1.07 : 1})`,
                      transition: 'color 90ms ease, transform 90ms ease',
                    }}
                  >
                    {word}
                  </span>
                );
              })}
            </p>
          </div>
        )}

        {/* Quiet Closing Title Card */}
        {endCardOpacity > 0.01 && (
          <AbsoluteFill
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              paddingBottom: height * 0.12,
              pointerEvents: 'none',
              opacity: endCardOpacity,
            }}
          >
            <span
              style={{
                fontFamily: '"Fraunces", Georgia, serif',
                fontSize: baseUnit * 0.056,
                fontStyle: 'italic',
                color: '#FAF6EE',
                textShadow: '0 4px 20px rgba(0, 0, 0, 0.72)',
              }}
            >
              {title || 'En este pueblo...'}
            </span>
          </AbsoluteFill>
        )}

        <OverlayGrid showGuides={showGuides} showGrain={showGrain} palette={palette} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
