import React from 'react';
import { Easing, interpolate } from 'remotion';

interface ActProps {
  t: number;
  duration: number;
  isCool?: boolean;
  isSepia?: boolean;
}

const lerp = (a: number, b: number, p: number) => a + (b - a) * Math.min(1, Math.max(0, p));

const hexMix = (c1: string, c2: string, t: number): string => {
  const p = Math.min(1, Math.max(0, t));
  const a = parseInt(c1.slice(1), 16);
  const b = parseInt(c2.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) * (1 - p) + ((b >> 16) & 255) * p);
  const g = Math.round(((a >> 8) & 255) * (1 - p) + ((b >> 8) & 255) * p);
  const bl = Math.round((a & 255) * (1 - p) + (b & 255) * p);
  return `rgb(${r},${g},${bl})`;
};

/**
 * ACTO 3 [0:15 - 0:28] — EL CONTRASTE / EL SECRETO
 * Parallax cobblestone street, sun slowly descending with lengthening shadows,
 * an elderly man gently rocking on a plaza bench, and an animated cyclist riding
 * across the town with rotating wheels, pumping legs, and fluttering scarf.
 */
export const ActAfternoonStreet: React.FC<ActProps> = ({ t, duration, isCool }) => {
  const p = Math.min(1, Math.max(0, t / Math.max(0.1, duration)));

  const skyTop = hexMix(isCool ? '#2d4c73' : '#e08e55', isCool ? '#152742' : '#7b4358', p);
  const skyBot = hexMix(isCool ? '#8baac9' : '#ffd899', isCool ? '#406085' : '#f2985d', p);

  // Parallax house facades scrolling gently as camera glides
  const bgScroll = lerp(0, -140, p);
  const sunY = lerp(190, 360, p);

  // Cyclist riding gracefully from left to right across frame
  const bikeX = lerp(-120, 1380, Easing.inOut(Easing.sin)(p));
  const wheelAngle = (t * 210) % 360;
  const pedalAngle = t * 4.2;
  const legLeftX = Math.cos(pedalAngle) * 18;
  const legLeftY = Math.sin(pedalAngle) * 18;
  const legRightX = Math.cos(pedalAngle + Math.PI) * 18;
  const legRightY = Math.sin(pedalAngle + Math.PI) * 18;
  const scarfWave = Math.sin(t * 7.5) * 10;

  // Elder subtle head nod on bench
  const elderNod = Math.sin(t * 1.4) * 4;

  const facades = [
    { x: 0, w: 220, h: 270, color: '#e8d0ab', roof: '#9c4329', door: '#633c23' },
    { x: 220, w: 190, h: 240, color: '#d7b28a', roof: '#853520', door: '#4e3526' },
    { x: 410, w: 240, h: 295, color: '#f0e2c8', roof: '#aa4b2e', door: '#3d4f3f' },
    { x: 650, w: 200, h: 255, color: '#c87e62', roof: '#7c321e', door: '#543522' },
    { x: 850, w: 230, h: 280, color: '#e3cca4', roof: '#9c4329', door: '#4d3a2c' },
    { x: 1080, w: 210, h: 260, color: '#d9c09d', roof: '#8b3a24', door: '#3a4a3f' },
    { x: 1290, w: 220, h: 275, color: '#ebd5b2', roof: '#9c4329', door: '#5e3922' },
  ];

  return (
    <svg
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <defs>
        <linearGradient id="aft-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBot} />
        </linearGradient>
      </defs>

      <rect width="1280" height="720" fill="url(#aft-sky)" />

      {/* Warm descending afternoon sun */}
      <circle cx={960} cy={sunY} r={140} fill="#ffe4a3" opacity={0.28} />
      <circle cx={960} cy={sunY} r={62} fill="#fff2c9" opacity={0.85} />

      {/* Far drifting clouds */}
      <g opacity={0.32}>
        <ellipse cx={240 + t * 14} cy={120} rx={130} ry={22} fill="#ffebc7" />
        <ellipse cx={740 + t * 9} cy={95} rx={110} ry={18} fill="#ffdfb0" />
      </g>

      {/* Parallax Village Facades */}
      <g transform={`translate(${bgScroll}, 0)`}>
        {facades.map((f, idx) => (
          <g key={idx}>
            <rect
              x={f.x}
              y={505 - f.h}
              width={f.w}
              height={f.h}
              fill={isCool ? hexMix(f.color, '#2c415c', 0.6) : f.color}
            />
            <rect x={f.x} y={482} width={f.w} height={24} fill="#8a3e28" opacity={0.35} />
            {/* Sloped terracotta eaves */}
            <polygon
              points={`${f.x - 8},${505 - f.h + 12} ${f.x + f.w + 8},${505 - f.h + 12} ${f.x + f.w},${505 - f.h - 24} ${f.x},${505 - f.h - 24}`}
              fill={f.roof}
            />
            {/* Arched Doorway */}
            <path
              d={`M ${f.x + f.w * 0.38} 505 L ${f.x + f.w * 0.38} 428 A 22 22 0 0 1 ${f.x + f.w * 0.38 + 44} 428 L ${f.x + f.w * 0.38 + 44} 505 Z`}
              fill={f.door}
            />
            {/* Balcony / Window */}
            <rect x={f.x + 30} y={505 - f.h + 48} width={44} height={58} rx={3} fill="#3d3028" />
            <rect x={f.x + 34} y={505 - f.h + 52} width={36} height={50} rx={2} fill="#f2b705" opacity={0.3 + p * 0.45} />
            {/* Hanging flower box gently swaying */}
            <g transform={`translate(${f.x + 52}, ${505 - f.h + 108}) rotate(${Math.sin(t * 2 + idx) * 3})`}>
              <rect x={-18} y={0} width={36} height={10} rx={2} fill="#6e4328" />
              <circle cx={-8} cy={-3} r={6} fill="#c83e2b" />
              <circle cx={4} cy={-5} r={7} fill="#e07a5f" />
              <circle cx={14} cy={-2} r={5} fill="#4d7a47" />
            </g>
          </g>
        ))}

        {/* Plaza Bench + Elderly Man looking at the afternoon */}
        <g transform="translate(520, 495)">
          <rect x={-64} y={-24} width={128} height={12} rx={3} fill="#5e381f" />
          <rect x={-58} y={-48} width={116} height={10} rx={2} fill="#6e4427" />
          <rect x={-56} y={-14} width={10} height={32} fill="#2b211a" />
          <rect x={46} y={-14} width={10} height={32} fill="#2b211a" />
          {/* Elder figure */}
          <ellipse cx={-6} cy={-44} rx={20} ry={28} fill="#3a4552" />
          <path d="M -22 -14 L 18 -14 L 22 18 L -8 18 Z" fill="#2a3138" />
          {/* Head & hat nodding gently */}
          <g transform={`translate(2, -82) rotate(${elderNod})`}>
            <circle cx={0} cy={0} r={16} fill="#d9a57e" />
            <ellipse cx={0} cy={-12} rx={22} ry={5} fill="#5c4632" />
            <path d="M -12 -12 A 12 12 0 0 1 12 -12 Z" fill="#5c4632" />
          </g>
          {/* Walking cane */}
          <line x1={18} y1={-40} x2={28} y2={16} stroke="#4e301d" strokeWidth={4} strokeLinecap="round" />
        </g>

        {/* Shade tree with rustling canopy */}
        <g transform="translate(360, 505)">
          <rect x={-14} y={-165} width={28} height={165} fill="#4d3221" />
          <g transform={`rotate(${Math.sin(t * 1.4) * 2.2}) translate(0, -185)`}>
            <circle cx={-35} cy={12} r={54} fill={isCool ? '#1e3c47' : '#325236'} />
            <circle cx={28} cy={6} r={60} fill={isCool ? '#264b57' : '#3e6340'} />
            <circle cx={0} cy={-28} r={52} fill={isCool ? '#315d6b' : '#4b7549'} />
          </g>
        </g>
      </g>

      {/* Cobblestone street foreground */}
      <rect x={0} y={505} width={1280} height={215} fill={isCool ? '#1f2936' : '#57463a'} />
      <g opacity={0.3}>
        {Array.from({ length: 24 }).map((_, i) => (
          <ellipse
            key={i}
            cx={((i * 110 + bgScroll * 1.4) % 1400) - 60}
            cy={540 + (i % 4) * 34}
            rx={44}
            ry={11}
            fill={isCool ? '#384659' : '#856e5c'}
          />
        ))}
      </g>

      {/* Animated Cyclist riding smoothly across cobblestone street */}
      <g transform={`translate(${bikeX}, 548)`}>
        {/* Ground contact shadow */}
        <ellipse cx={0} cy={46} rx={78} ry={12} fill="#17110d" opacity={0.42} />

        {/* Back wheel rotating */}
        <g transform={`translate(-48, 8) rotate(${wheelAngle})`}>
          <circle r={38} fill="none" stroke="#1e1b18" strokeWidth={6} />
          <line x1={-36} y1={0} x2={36} y2={0} stroke="#c8c2b8" strokeWidth={2} />
          <line x1={0} y1={-36} x2={0} y2={36} stroke="#c8c2b8" strokeWidth={2} />
          <line x1={-25} y1={-25} x2={25} y2={25} stroke="#c8c2b8" strokeWidth={1.6} />
          <line x1={-25} y1={25} x2={25} y2={-25} stroke="#c8c2b8" strokeWidth={1.6} />
        </g>

        {/* Front wheel rotating */}
        <g transform={`translate(52, 8) rotate(${wheelAngle})`}>
          <circle r={38} fill="none" stroke="#1e1b18" strokeWidth={6} />
          <line x1={-36} y1={0} x2={36} y2={0} stroke="#c8c2b8" strokeWidth={2} />
          <line x1={0} y1={-36} x2={0} y2={36} stroke="#c8c2b8" strokeWidth={2} />
          <line x1={-25} y1={-25} x2={25} y2={25} stroke="#c8c2b8" strokeWidth={1.6} />
          <line x1={-25} y1={25} x2={25} y2={-25} stroke="#c8c2b8" strokeWidth={1.6} />
        </g>

        {/* Bicycle frame */}
        <path
          d="M -48 8 L -8 8 L 36 -32 L -16 -32 Z M 52 8 L 34 -48 L 22 -52 M -16 -32 L -20 -46"
          fill="none"
          stroke="#c83e2b"
          strokeWidth={6}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Cyclist legs pumping */}
        <line x1={-16} y1={-48} x2={-8 + legLeftX * 0.6} y2={8 + legLeftY} stroke="#2a3038" strokeWidth={11} strokeLinecap="round" />
        <line x1={-16} y1={-48} x2={-8 + legRightX * 0.6} y2={8 + legRightY} stroke="#3d4652" strokeWidth={11} strokeLinecap="round" />

        {/* Cyclist torso & leaning arm */}
        <path d="M -26 -50 L 8 -96 L 24 -84 L -6 -44 Z" fill="#f0e4cd" />
        <line x1={12} y1={-88} x2={34} y2={-48} stroke="#e0b28c" strokeWidth={9} strokeLinecap="round" />

        {/* Fluttering scarf in the breeze */}
        <path
          d={`M 8 -98 Q ${-30} ${-102 + scarfWave}, ${-68} ${-88 - scarfWave * 0.6}`}
          fill="none"
          stroke="#f2b705"
          strokeWidth={9}
          strokeLinecap="round"
        />

        {/* Cyclist head */}
        <circle cx={16} cy={-114} r={17} fill="#d6a07b" />
        <path d="M -2 -118 A 18 18 0 0 1 34 -116 Z" fill="#3a2c22" />
      </g>

      {/* Poetic drifting warm story motes */}
      {Array.from({ length: 12 }).map((_, i) => {
        const mx = (i * 118 + t * 24) % 1280;
        const my = 180 + Math.sin(t * 1.4 + i) * 65 + (i % 3) * 80;
        return (
          <circle
            key={i}
            cx={mx}
            cy={my}
            r={2.5 + (i % 3)}
            fill="#ffe6a8"
            opacity={0.35 + Math.sin(t * 2 + i) * 0.2}
          />
        );
      })}
    </svg>
  );
};

/**
 * ACTO 4 [0:28 - 0:40] — EL GIRO EMOCIONAL (El Alma del pueblo)
 * Beat A: Spinning potter's wheel with morphing clay vessel & articulated hands in golden light.
 * Beat B: Smooth cross-wipe to joyful children running in the sunlit plaza under swinging church bells!
 */
export const ActSoulOfTown: React.FC<ActProps> = ({ t, duration, isCool }) => {
  const half = duration * 0.52;
  const isBeatB = t >= half;
  const beatAlphaB = interpolate(t, [half - 0.8, half + 0.6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.sin),
  });

  // Potter animations (Beat A)
  const wheelTurn = (t * 280) % 360;
  const clayGrow = Easing.out(Easing.cubic)(Math.min(1, t / Math.max(1, half)));
  const vesselH = lerp(68, 162, clayGrow);
  const handY = Math.sin(t * 2.2) * 14 - clayGrow * 34;

  // Plaza children & bells animations (Beat B)
  const localB = Math.max(0, t - (half - 0.8));
  const bellSwing = Math.sin(localB * 3.8) * 34;
  const waveRing = (localB * 0.72) % 1;
  const child1X = lerp(220, 760, Math.min(1, localB / 6.5));
  const child2X = lerp(140, 660, Math.min(1, localB / 6.5));
  const runStride = Math.sin(localB * 11) * 16;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {/* Beat A: Artisan Potter Workshop */}
      <svg
        viewBox="0 0 1280 720"
        preserveAspectRatio="xMidYMid slice"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          display: 'block',
          opacity: 1 - beatAlphaB,
        }}
      >
        <defs>
          <linearGradient id="work-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={isCool ? '#1e2c40' : '#4a3122'} />
            <stop offset="100%" stopColor={isCool ? '#0c1320' : '#1b110c'} />
          </linearGradient>
          <linearGradient id="win-beam" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stopColor="#ffe19e" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#ffbc6b" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width="1280" height="720" fill="url(#work-bg)" />

        {/* Bright sunlit window on left */}
        <rect x={90} y={90} width={220} height={310} fill="#ffe9bd" opacity={0.85} />
        <line x1={200} y1={90} x2={200} y2={400} stroke="#4a3122" strokeWidth={12} />
        <line x1={90} y1={245} x2={310} y2={245} stroke="#4a3122" strokeWidth={12} />

        {/* Golden window light shaft */}
        <polygon points="310,90 1050,520 620,660 90,400" fill="url(#win-beam)" />

        {/* Wooden workbench */}
        <rect x={0} y={495} width={1280} height={225} fill="#3d2415" />
        <rect x={0} y={495} width={1280} height={16} fill="#5e3a22" />

        {/* Spinning potter's wheel */}
        <g transform="translate(640, 520)">
          <rect x={-32} y={0} width={64} height={95} fill="#261810" />
          <ellipse cx={0} cy={-2} rx={178} ry={34} fill="#6e5c4c" />
          <ellipse cx={0} cy={-8} rx={155} ry={28} fill="#8a7663" />
          {/* Rotation stripe markers */}
          <g transform={`scale(1, 0.2) rotate(${wheelTurn})`}>
            <line x1={-120} y1={0} x2={120} y2={0} stroke="#4c3e33" strokeWidth={8} />
            <line x1={0} y1={-120} x2={0} y2={120} stroke="#4c3e33" strokeWidth={8} />
          </g>

          {/* Morphing terracotta clay vessel rising in height! */}
          <path
            d={`M -62 -10 Q -92 ${-vesselH * 0.48}, -46 ${-vesselH} L 46 ${-vesselH} Q 92 ${-vesselH * 0.48}, 62 -10 Z`}
            fill="#b85b37"
          />
          <ellipse cx={0} cy={-vesselH} rx={46} ry={12} fill="#80381e" />
          {/* Warm highlight on spinning clay */}
          <path
            d={`M -48 ${-vesselH * 0.25} Q -68 ${-vesselH * 0.52}, -36 ${-vesselH * 0.9}`}
            fill="none"
            stroke="#f0a875"
            strokeWidth={7}
            strokeLinecap="round"
            opacity={0.45}
          />

          {/* Articulated artisan arms gently shaping the clay */}
          <g transform={`translate(0, ${handY})`}>
            <path d="M -290 -180 Q -170 -100 -64 -76" fill="none" stroke="#c98e68" strokeWidth={34} strokeLinecap="round" />
            <ellipse cx={-62} cy={-74} rx={22} ry={32} fill="#b57652" />
            <path d="M 290 -180 Q 170 -100 64 -76" fill="none" stroke="#c98e68" strokeWidth={34} strokeLinecap="round" />
            <ellipse cx={62} cy={-74} rx={22} ry={32} fill="#b57652" />
          </g>
        </g>

        {/* Dancing golden dust motes */}
        {Array.from({ length: 24 }).map((_, i) => (
          <circle
            key={i}
            cx={240 + ((i * 83 + t * 22) % 780)}
            cy={160 + Math.sin(t * 1.6 + i) * 70 + (i % 5) * 45}
            r={2 + (i % 3) * 1.2}
            fill="#ffdf94"
            opacity={0.3 + Math.sin(t * 2.5 + i) * 0.25}
          />
        ))}
      </svg>

      {/* Beat B: Church Bells Ringing + Joyful Children Running */}
      <svg
        viewBox="0 0 1280 720"
        preserveAspectRatio="xMidYMid slice"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          display: 'block',
          opacity: isBeatB || beatAlphaB > 0.01 ? beatAlphaB : 0,
        }}
      >
        <defs>
          <linearGradient id="plaza-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isCool ? '#1e3557' : '#d46a4e'} />
            <stop offset="100%" stopColor={isCool ? '#5c7e9e' : '#ffcf87'} />
          </linearGradient>
        </defs>
        <rect width="1280" height="720" fill="url(#plaza-sky)" />

        {/* Expanding golden bell soundwave rings */}
        {[0, 0.35, 0.7].map((off) => {
          const rp = (waveRing + off) % 1;
          return (
            <circle
              key={off}
              cx={940}
              cy={245}
              r={40 + rp * 340}
              fill="none"
              stroke="#fff0c4"
              strokeWidth={3.5 * (1 - rp)}
              opacity={(1 - rp) * 0.68}
            />
          );
        })}

        {/* Sunlit plaza church bell tower */}
        <rect x={870} y={180} width={140} height={380} fill="#f4ebda" />
        <polygon points="845,185 940,105 1035,185" fill="#8f3620" />
        <line x1={940} y1={65} x2={940} y2={110} stroke="#2a1f1a" strokeWidth={5} />
        <line x1={924} y1={82} x2={956} y2={82} stroke="#2a1f1a" strokeWidth={5} />
        <path d="M 902 275 A 38 38 0 0 1 978 275 L 978 320 L 902 320 Z" fill="#2b211a" />
        {/* Large physically swinging bronze bell */}
        <g transform={`translate(940, 232) rotate(${bellSwing})`}>
          <path d="M -16 0 L 16 0 L 28 46 L -28 46 Z" fill="#d9a12b" />
          <circle cx={0} cy={48} r={7} fill="#8a5f14" />
        </g>

        {/* Plaza ground */}
        <rect x={0} y={530} width={1280} height={190} fill="#5e4b3c" />

        {/* Two joyful animated children running across plaza */}
        {[
          { x: child1X, color: '#e07a5f', scale: 1.0, phase: 0 },
          { x: child2X, color: '#f2b705', scale: 0.85, phase: 1.6 },
        ].map((ch, idx) => {
          const bounce = Math.abs(Math.sin(localB * 11 + ch.phase)) * -18;
          const stride = Math.sin(localB * 11 + ch.phase) * 18;
          return (
            <g
              key={idx}
              transform={`translate(${ch.x}, ${542 + bounce}) scale(${ch.scale})`}
            >
              <ellipse cx={0} cy={-bounce + 6} rx={24} ry={7} fill="#1f1611" opacity={0.35} />
              <line x1={0} y1={-32} x2={stride} y2={2} stroke="#2b2320" strokeWidth={9} strokeLinecap="round" />
              <line x1={0} y1={-32} x2={-stride} y2={2} stroke="#2b2320" strokeWidth={9} strokeLinecap="round" />
              <rect x={-14} y={-78} width={28} height={48} rx={10} fill={ch.color} />
              <line x1={0} y1={-66} x2={-stride * 1.1} y2={-42} stroke="#d6a07b" strokeWidth={8} strokeLinecap="round" />
              <line x1={0} y1={-66} x2={stride * 1.1} y2={-46} stroke="#d6a07b" strokeWidth={8} strokeLinecap="round" />
              <circle cx={4} cy={-98} r={16} fill="#d6a07b" />
            </g>
          );
        })}

        {/* Floating golden sparks matching laughter */}
        {Array.from({ length: 10 }).map((_, i) => (
          <circle
            key={i}
            cx={child2X + 120 + Math.sin(localB * 2 + i) * 90}
            cy={430 - ((localB * 35 + i * 25) % 140)}
            r={3 + (i % 3)}
            fill="#ffe7a3"
            opacity={0.55}
          />
        ))}
        {/* Suppress unused warning for runStride */}
        <g opacity={0}>{runStride}</g>
      </svg>
    </div>
  );
};

/**
 * ACTO 5 [0:40 - 0:50] — EL CIERRE
 * Sunset deepens into indigo starry night, crescent moon rises,
 * wrought-iron streetlamps click ON sequentially one by one down the perspective street,
 * house windows warm to amber light, and gentle fireflies glow before fading to black.
 */
export const ActTwilightClosing: React.FC<ActProps> = ({ t, duration }) => {
  const p = Math.min(1, Math.max(0, t / Math.max(0.1, duration)));
  const nightEase = Easing.inOut(Easing.cubic)(Math.min(1, p * 1.15));

  const skyTop = hexMix('#283259', '#050814', nightEase);
  const skyBot = hexMix('#694b63', '#131d36', nightEase);
  const camPull = lerp(1.16, 1.0, p);

  const lamps = [
    { x: 250, y: 470, scale: 1.05, turnOnAt: 0.7 },
    { x: 1030, y: 470, scale: 1.05, turnOnAt: 1.5 },
    { x: 390, y: 446, scale: 0.72, turnOnAt: 2.3 },
    { x: 890, y: 446, scale: 0.72, turnOnAt: 3.1 },
    { x: 495, y: 428, scale: 0.48, turnOnAt: 3.9 },
    { x: 785, y: 428, scale: 0.48, turnOnAt: 4.5 },
  ];

  const stars = Array.from({ length: 42 }, (_, i) => ({
    x: (i * 197 + 43) % 1280,
    y: (i * 89 + 21) % 340,
    r: 1.2 + (i % 3) * 0.9,
    phase: i * 0.8,
  }));

  return (
    <svg
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <defs>
        <linearGradient id="night-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBot} />
        </linearGradient>
        <radialGradient id="lamp-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe599" stopOpacity="0.92" />
          <stop offset="35%" stopColor="#f2a93b" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#f29b2e" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1280" height="720" fill="url(#night-sky)" />

      {/* Twinkling stars appearing */}
      {stars.map((st, idx) => (
        <circle
          key={idx}
          cx={st.x}
          cy={st.y}
          r={st.r}
          fill="#fff5dc"
          opacity={Math.min(1, p * 1.8) * (0.45 + 0.55 * Math.sin(t * 2.4 + st.phase))}
        />
      ))}

      {/* Rising crescent moon */}
      <g transform={`translate(930, ${lerp(240, 128, nightEase)})`}>
        <circle r={34} fill="#fff3d1" opacity={0.9} />
        <circle cx={14} cy={-8} r={29} fill={skyTop} />
      </g>

      {/* Slow zoom-out receding street group */}
      <g transform={`translate(640 380) scale(${camPull}) translate(-640 -380)`}>
        {/* Distant Church Tower silhouette */}
        <rect x={596} y={290} width={88} height={175} fill="#141a2b" />
        <polygon points="584,294 640,234 696,294" fill="#0d111d" />
        <rect x={630} y={326} width={20} height={32} rx={10} fill="#f2b705" opacity={nightEase * 0.85} />

        {/* Perspective cobblestone street */}
        <polygon points="0,720 1280,720 710,420 570,420" fill="#181b28" />

        {/* Left street facades */}
        <polygon points="0,720 0,130 570,360 570,425" fill="#1f2333" />
        {/* Right street facades */}
        <polygon points="1280,720 1280,130 710,360 710,425" fill="#1b1f2e" />

        {/* Warm cozy house windows turning on */}
        {[
          { x: 110, y: 310, w: 46, h: 68, on: 1.0 },
          { x: 260, y: 350, w: 34, h: 52, on: 2.2 },
          { x: 1090, y: 315, w: 46, h: 68, on: 1.7 },
          { x: 960, y: 355, w: 34, h: 50, on: 3.0 },
        ].map((w, idx) => {
          const lit = interpolate(t, [w.on, w.on + 0.6], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <rect
              key={idx}
              x={w.x}
              y={w.y}
              width={w.w}
              height={w.h}
              rx={3}
              fill={lit > 0.05 ? '#f5b841' : '#0f121d'}
              opacity={0.35 + lit * 0.65}
            />
          );
        })}

        {/* Streetlamps turning ON sequentially one by one */}
        {lamps.map((lamp, idx) => {
          const on = interpolate(t, [lamp.turnOnAt, lamp.turnOnAt + 0.5], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const flicker = on > 0.1 ? 0.92 + Math.sin(t * 9 + idx * 3) * 0.08 : 0;
          return (
            <g key={idx} transform={`translate(${lamp.x}, ${lamp.y}) scale(${lamp.scale})`}>
              {/* Light pool cast on cobblestone ground */}
              {on > 0.02 && (
                <ellipse
                  cx={0}
                  cy={142}
                  rx={120}
                  ry={24}
                  fill="url(#lamp-glow)"
                  opacity={on * flicker * 0.68}
                />
              )}
              {/* Post */}
              <rect x={-4} y={0} width={8} height={145} fill="#0c0f18" />
              <rect x={-12} y={-24} width={24} height={26} rx={4} fill="#141824" />
              {/* Glowing bulb & halo */}
              <circle cx={0} cy={-11} r={8} fill={on > 0.05 ? '#fff2be' : '#2d3346'} />
              {on > 0.02 && (
                <circle
                  cx={0}
                  cy={-11}
                  r={105}
                  fill="url(#lamp-glow)"
                  opacity={on * flicker * 0.85}
                />
              )}
            </g>
          );
        })}

        {/* Gentle glowing night fireflies */}
        {Array.from({ length: 14 }).map((_, i) => (
          <circle
            key={i}
            cx={160 + i * 74 + Math.sin(t * 1.3 + i) * 32}
            cy={460 + Math.cos(t * 1.7 + i * 2) * 58}
            r={2.8}
            fill="#ffe17d"
            opacity={nightEase * (0.3 + 0.65 * Math.sin(t * 3 + i))}
          />
        ))}
      </g>
    </svg>
  );
};
