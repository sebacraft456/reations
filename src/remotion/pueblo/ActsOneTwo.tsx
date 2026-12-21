import React from 'react';
import { Easing, interpolate } from 'remotion';

interface ActProps {
  /** Local elapsed seconds within the act */
  t: number;
  /** Total duration of the act in seconds */
  duration: number;
  /** Global palette mood */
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
 * ACTO 1 [0:00 - 0:05] — EL GANCHO
 * Live animated sunrise over the mountain village: climbing sun, shifting sky,
 * rolling mist ribbons, flapping birds, swaying cypress trees, chimney smoke.
 */
export const ActDawnVillage: React.FC<ActProps> = ({ t, duration, isCool }) => {
  const p = Math.min(1, Math.max(0, t / Math.max(0.1, duration)));
  const ease = Easing.out(Easing.cubic)(p);

  const skyTop = hexMix(isCool ? '#0d1b36' : '#1b1e3b', isCool ? '#26466d' : '#c97b52', ease);
  const skyMid = hexMix(isCool ? '#1e3557' : '#5e3c58', isCool ? '#5b82a6' : '#f2aa6b', ease);
  const skyBot = hexMix(isCool ? '#385978' : '#b8685a', isCool ? '#b4cde0' : '#ffe4a8', ease);

  const sunY = lerp(525, 295, ease);
  const sunGlowR = lerp(120, 210, ease);

  const mist1X = lerp(-40, 60, p);
  const mist2X = lerp(55, -45, p);
  const treeSway = Math.sin(t * 1.9) * 3.2;

  const birds = [
    { startX: 160, y: 185, speed: 95, scale: 1.0, phase: 0 },
    { startX: 215, y: 162, speed: 105, scale: 0.8, phase: 1.4 },
    { startX: 120, y: 210, speed: 88, scale: 0.72, phase: 2.6 },
    { startX: 680, y: 145, speed: 75, scale: 0.65, phase: 0.8 },
    { startX: 730, y: 168, speed: 80, scale: 0.55, phase: 3.1 },
  ];

  // Slow drone-like push-in
  const camScale = lerp(1.0, 1.12, p);
  const camY = lerp(10, -18, p);

  return (
    <svg
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <defs>
        <linearGradient id="dawn-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="56%" stopColor={skyMid} />
          <stop offset="100%" stopColor={skyBot} />
        </linearGradient>
        <radialGradient id="dawn-sun-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff4cf" stopOpacity="0.92" />
          <stop offset="35%" stopColor="#ffd175" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ffab5e" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1280" height="720" fill="url(#dawn-sky)" />

      {/* Sun halo & rising disc */}
      <g transform={`translate(640, ${sunY})`}>
        <circle r={sunGlowR} fill="url(#dawn-sun-halo)" />
        <circle r={54} fill="#fff3c4" opacity={0.95} />
      </g>

      {/* Soft drifting clouds */}
      <g opacity={0.38}>
        <ellipse cx={280 + t * 18} cy={145} rx={125} ry={22} fill="#ffe9c8" />
        <ellipse cx={960 - t * 14} cy={190} rx={155} ry={26} fill="#ffe1b8" />
        <ellipse cx={540 + t * 12} cy={108} rx={95} ry={16} fill="#fff0d9" />
      </g>

      {/* Animated flapping birds */}
      {birds.map((b, i) => {
        const bx = b.startX + t * b.speed;
        const by = b.y + Math.sin(t * 2.2 + b.phase) * 9;
        const flap = Math.sin(t * 11 + b.phase) * 9;
        return (
          <path
            key={i}
            d={`M ${bx - 16 * b.scale} ${by + flap * b.scale} Q ${bx - 6 * b.scale} ${by - 6 * b.scale}, ${bx} ${by} Q ${bx + 6 * b.scale} ${by - 6 * b.scale}, ${bx + 16 * b.scale} ${by + flap * b.scale}`}
            fill="none"
            stroke="#2a1f2d"
            strokeWidth={2.5 * b.scale}
            strokeLinecap="round"
            opacity={0.78}
          />
        );
      })}

      {/* Camera push group */}
      <g transform={`translate(640 360) scale(${camScale}) translate(-640 ${-360 + camY})`}>
        {/* Far mountains */}
        <path
          d="M -80 480 Q 190 310 430 410 T 940 360 Q 1140 310 1360 440 L 1360 760 L -80 760 Z"
          fill={isCool ? '#2d445d' : '#4f5d55'}
        />

        {/* Valley mist ribbon 1 */}
        <ellipse
          cx={640 + mist1X}
          cy={470}
          rx={620}
          ry={55}
          fill="#fff0d4"
          opacity={0.22}
        />

        {/* Mid hills */}
        <path
          d="M -80 540 Q 250 390 560 470 T 1100 430 Q 1240 420 1360 500 L 1360 760 L -80 760 Z"
          fill={isCool ? '#1e3247' : '#314438'}
        />

        {/* Valley mist ribbon 2 */}
        <ellipse
          cx={590 + mist2X}
          cy={535}
          rx={560}
          ry={40}
          fill="#ffebd1"
          opacity={0.18}
        />

        {/* Village houses perched on hillside */}
        <g id="pueblo-skyline">
          {/* Chimney smoke puff animation */}
          {[0, 1, 2, 3, 4].map((i) => {
            const cyc = (t * 0.42 + i * 0.2) % 1;
            return (
              <circle
                key={i}
                cx={455 + Math.sin(t * 1.4 + i) * 14 + cyc * 42}
                cy={446 - cyc * 95}
                r={7 + cyc * 19}
                fill="#fff3df"
                opacity={(1 - cyc) * 0.42}
              />
            );
          })}

          {/* Houses left cluster */}
          <rect x={310} y={485} width={86} height={68} fill="#e8dcc8" />
          <polygon points="300,488 353,454 406,488" fill="#a8492e" />
          <rect x={338} y={512} width={18} height={24} rx={2} fill="#f2b705" opacity={0.78} />

          <rect x={392} y={468} width={92} height={86} fill="#dfd0b8" />
          <polygon points="382,471 438,434 494,471" fill="#943f29" />
          <rect x={448} y={442} width={14} height={28} fill="#70584a" />
          <rect x={412} y={495} width={16} height={20} rx={2} fill="#f2b705" opacity={0.85} />
          <rect x={450} y={495} width={16} height={20} rx={2} fill="#6b442a" />

          {/* Central Whitewashed Church with Bell Tower */}
          <rect x={578} y={432} width={124} height={122} fill="#f4eee2" />
          <polygon points="564,435 640,392 716,435" fill="#9b3d28" />
          {/* Tower */}
          <rect x={614} y={348} width={52} height={92} fill="#f7f2e8" />
          <polygon points="604,352 640,318 676,352" fill="#8b3420" />
          {/* Cross */}
          <line x1={640} y1={296} x2={640} y2={322} stroke="#2e231c" strokeWidth={3.5} />
          <line x1={630} y1={306} x2={650} y2={306} stroke="#2e231c" strokeWidth={3.5} />
          {/* Belfry arch + swinging bell */}
          <path d="M 628 386 A 12 12 0 0 1 652 386 L 652 406 L 628 406 Z" fill="#2b211a" />
          <g transform={`translate(640, 384) rotate(${Math.sin(t * 2.8) * 18})`}>
            <path d="M -6 0 L 6 0 L 8 11 L -8 11 Z" fill="#d9a12b" />
          </g>
          {/* Church arched portal */}
          <path d="M 622 554 L 622 518 A 18 18 0 0 1 658 518 L 658 554 Z" fill="#5e3a24" />
          <circle cx={640} cy={468} r={12} fill="#f2b705" opacity={0.85} />

          {/* Houses right cluster */}
          <rect x={718} y={472} width={96} height={84} fill="#e6d6bc" />
          <polygon points="708,476 766,440 824,476" fill="#a8492e" />
          <rect x={736} y={498} width={18} height={22} rx={2} fill="#f2b705" opacity={0.75} />
          <rect x={776} y={498} width={18} height={22} rx={2} fill="#5e3d28" />

          <rect x={810} y={488} width={88} height={70} fill="#d7c4a8" />
          <polygon points="800,491 854,458 908,491" fill="#8d3924" />
          <rect x={842} y={514} width={18} height={22} rx={2} fill="#f2b705" opacity={0.7} />

          {/* Swaying cypress trees */}
          {[285, 535, 708, 922, 956].map((tx, idx) => (
            <g
              key={tx}
              transform={`translate(${tx}, 556) rotate(${treeSway * (idx % 2 === 0 ? 1 : -0.8)})`}
            >
              <rect x={-3} y={-22} width={6} height={24} fill="#3d281b" />
              <ellipse cx={0} cy={-56} rx={12} ry={40} fill={isCool ? '#1a323b' : '#253c29'} />
            </g>
          ))}
        </g>

        {/* Foreground ridge */}
        <path
          d="M -80 578 Q 340 536 640 562 T 1360 554 L 1360 760 L -80 760 Z"
          fill={isCool ? '#12202e' : '#1b261e'}
        />
      </g>
    </svg>
  );
};

/**
 * ACTO 2 [0:05 - 0:15] — EL DETALLE COTIDIANO
 * Animated veranda/street vignette: crowing rooster with sound rings,
 * steaming hot coffee & warm bread on wooden table, sleeping breathing dog,
 * opening wooden door, and a village woman sweeping back and forth with a broom.
 */
export const ActMorningDetails: React.FC<ActProps> = ({ t, duration, isCool }) => {
  const p = Math.min(1, Math.max(0, t / Math.max(0.1, duration)));

  // Split act gently: first half = Coffee + Bread + Rooster crow; second half = Door opens + Sleeping dog + Woman sweeping
  const doorOpenProgress = Easing.inOut(Easing.cubic)(Math.min(1, Math.max(0, (t - 1.2) / 2.2)));
  const broomSwing = Math.sin(t * 4.4) * 24;
  const bodyRock = Math.sin(t * 4.4) * 4;
  const dogBreath = 1 + Math.sin(t * 2.1) * 0.045;
  const dogTail = Math.sin(t * 6.5) * (Math.sin(t * 0.7) > 0.55 ? 16 : 2);
  const roosterHeadBob = Math.sin(t * 5.2) > 0.2 ? -10 : 0;
  const crowRing = (t * 0.85) % 1;

  // Gentle horizontal pan across the morning porch
  const panX = lerp(22, -26, p);

  return (
    <svg
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <defs>
        <linearGradient id="morn-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isCool ? '#384c63' : '#e2be8f'} />
          <stop offset="100%" stopColor={isCool ? '#223042' : '#c69362'} />
        </linearGradient>
        <linearGradient id="morn-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={isCool ? '#547da3' : '#ffd28e'} />
          <stop offset="100%" stopColor={isCool ? '#2b4766' : '#f4a261'} />
        </linearGradient>
        <linearGradient id="sun-shaft" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff4cf" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#ffd384" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Morning sunlit background wall */}
      <rect width="1280" height="720" fill="url(#morn-wall)" />

      {/* Warm cobblestone ground */}
      <rect x={0} y={505} width={1280} height={215} fill={isCool ? '#26303d' : '#6e5c4d'} />
      <g opacity={0.35}>
        {Array.from({ length: 16 }).map((_, r) => (
          <ellipse
            key={r}
            cx={(r * 97) % 1280}
            cy={535 + ((r * 37) % 120)}
            rx={38}
            ry={10}
            fill={isCool ? '#415063' : '#9c8672'}
          />
        ))}
      </g>

      <g transform={`translate(${panX}, 0)`}>
        {/* Left: Open wooden doorway swinging open */}
        <g transform="translate(150, 170)">
          {/* Warm dark doorway interior lighting up */}
          <rect x={0} y={0} width={168} height={336} fill="#362216" />
          <rect
            x={0}
            y={0}
            width={168}
            height={336}
            fill="url(#morn-sky)"
            opacity={0.25 + doorOpenProgress * 0.55}
          />
          {/* Light beam spilling out as door opens */}
          <polygon
            points={`0,336 168,336 ${280 + doorOpenProgress * 120},540 -40,540`}
            fill="url(#sun-shaft)"
            opacity={doorOpenProgress * 0.9}
          />
          {/* Hinged wooden door swinging in perspective */}
          <polygon
            points={`0,0 ${168 - doorOpenProgress * 112},${doorOpenProgress * 18} ${168 - doorOpenProgress * 112},${336 - doorOpenProgress * 18} 0,336`}
            fill="#693e26"
            stroke="#3d2213"
            strokeWidth={4}
          />
          <circle
            cx={142 - doorOpenProgress * 95}
            cy={178}
            r={6}
            fill="#f2b705"
          />
          {/* Stone frame */}
          <rect x={-18} y={-20} width={204} height={22} fill="#8c7a69" />
        </g>

        {/* Center-Left: Village woman sweeping with animated broom */}
        <g transform={`translate(${410 + Math.sin(t * 1.1) * 14}, 510)`}>
          {/* Shadow */}
          <ellipse cx={0} cy={4} rx={44} ry={10} fill="#211711" opacity={0.35} />
          {/* Skirt & apron */}
          <g transform={`rotate(${bodyRock * 0.4})`}>
            <path d="M -26 -110 L 28 -110 L 42 -6 L -40 -6 Z" fill="#8f3b2e" />
            <path d="M -12 -110 L 18 -110 L 22 -24 L -16 -24 Z" fill="#f3e8d6" />
            {/* Torso */}
            <rect x={-22} y={-168} width={44} height={60} rx={12} fill="#f4eee4" />
            {/* Head & bun */}
            <circle cx={2} cy={-194} r={24} fill="#d6a07b" />
            <circle cx={-16} cy={-200} r={11} fill="#4c392d" />
            <path d="M -18 -204 A 24 24 0 0 1 24 -198 Z" fill="#4c392d" />
          </g>
          {/* Articulated arms + swinging broom */}
          <g transform={`translate(10, -148) rotate(${broomSwing})`}>
            <line x1={0} y1={0} x2={34} y2={28} stroke="#d6a07b" strokeWidth={11} strokeLinecap="round" />
            <line x1={18} y1={-6} x2={44} y2={132} stroke="#7c5032" strokeWidth={7} strokeLinecap="round" />
            {/* Broom bristles */}
            <polygon points="30,126 58,126 68,162 20,162" fill="#d9a145" />
          </g>
          {/* Dancing dust puffs */}
          {[0, 1, 2].map((d) => {
            const dp = (t * 1.4 + d * 0.33) % 1;
            return (
              <circle
                key={d}
                cx={46 + dp * 55}
                cy={-6 - dp * 28}
                r={5 + dp * 11}
                fill="#f5e6cf"
                opacity={(1 - dp) * 0.5}
              />
            );
          })}
        </g>

        {/* Sleeping breathing dog on sidewalk */}
        <g transform="translate(650, 520)">
          <ellipse cx={0} cy={10} rx={68} ry={13} fill="#211711" opacity={0.38} />
          {/* Tail wag */}
          <g transform={`translate(-54, -8) rotate(${dogTail})`}>
            <path d="M 0 0 Q -22 -14 -28 -26" fill="none" stroke="#9e6d42" strokeWidth={10} strokeLinecap="round" />
          </g>
          {/* Breathing torso */}
          <ellipse cx={0} cy={-12} rx={52} ry={26 * dogBreath} fill="#b57d4a" />
          {/* Head tucked peacefully */}
          <ellipse cx={42} cy={-10} rx={24} ry={19} fill="#a36c3e" />
          <ellipse cx={30} cy={-18} rx={9} ry={15} fill="#6b4426" transform="rotate(18 30 -18)" />
          <circle cx={62} cy={-8} r={5} fill="#261912" />
          {/* Floating Zzz */}
          {[0, 1, 2].map((z) => {
            const zp = (t * 0.45 + z * 0.33) % 1;
            return (
              <text
                key={z}
                x={58 + zp * 32 + Math.sin(t * 2 + z) * 6}
                y={-34 - zp * 64}
                fill="#fff5e0"
                fontFamily="Fraunces, serif"
                fontSize={16 + zp * 12}
                opacity={Math.sin(zp * Math.PI) * 0.85}
              >
                z
              </text>
            );
          })}
        </g>

        {/* Right: Wooden table with steaming coffee cup & fresh warm bread */}
        <g transform="translate(860, 412)">
          {/* Rustic wooden table */}
          <rect x={0} y={0} width={310} height={22} rx={4} fill="#5c3821" />
          <rect x={24} y={22} width={18} height={115} fill="#422614" />
          <rect x={268} y={22} width={18} height={115} fill="#422614" />

          {/* Fresh golden bread loaf */}
          <path d="M 155 0 A 56 42 0 0 1 268 0 Z" fill="#d99343" />
          <path d="M 176 -18 Q 186 -32 198 -20" fill="none" stroke="#8a5022" strokeWidth={4} strokeLinecap="round" />
          <path d="M 206 -22 Q 216 -36 228 -22" fill="none" stroke="#8a5022" strokeWidth={4} strokeLinecap="round" />
          <path d="M 234 -16 Q 244 -28 252 -14" fill="none" stroke="#8a5022" strokeWidth={4} strokeLinecap="round" />

          {/* Ceramic mug */}
          <rect x={54} y={-56} width={64} height={56} rx={8} fill="#ece2cf" stroke="#b8a58b" strokeWidth={3} />
          <path d="M 118 -46 A 14 14 0 0 1 118 -14" fill="none" stroke="#ece2cf" strokeWidth={8} />
          <ellipse cx={86} cy={-54} rx={28} ry={6} fill="#3d2415" />

          {/* Animated curling steam ribbons rising continuously */}
          {[0, 1, 2].map((s) => {
            const sp = (t * 0.65 + s * 0.33) % 1;
            const sy = -62 - sp * 115;
            const sx = 68 + s * 18 + Math.sin(t * 2.5 + s * 1.9) * 14;
            return (
              <path
                key={s}
                d={`M ${sx} ${sy + 26} Q ${sx - 12} ${sy + 8}, ${sx + 8} ${sy - 14}`}
                fill="none"
                stroke="#fff6e6"
                strokeWidth={5 - sp * 2}
                strokeLinecap="round"
                opacity={Math.sin(sp * Math.PI) * 0.72}
              />
            );
          })}
        </g>

        {/* Top-Right Wooden Fence + Crowing Rooster */}
        <g transform="translate(960, 290)">
          <rect x={-70} y={24} width={220} height={14} fill="#6e472b" />
          <rect x={-40} y={0} width={16} height={90} fill="#593720" />
          <rect x={110} y={0} width={16} height={90} fill="#593720" />
          {/* Rooster silhouette bobbing */}
          <g transform={`translate(34, 24)`}>
            <line x1={-6} y1={-16} x2={-6} y2={0} stroke="#e09a2b" strokeWidth={3.5} />
            <line x1={6} y1={-16} x2={6} y2={0} stroke="#e09a2b" strokeWidth={3.5} />
            <ellipse cx={0} cy={-30} rx={22} ry={16} fill="#b84a2f" />
            {/* Tail feathers */}
            <path d="M -20 -34 Q -46 -62 -32 -78 Q -18 -56 -12 -38" fill="#1e3c36" />
            {/* Head + comb */}
            <g transform={`translate(18, ${-44 + roosterHeadBob * 0.25}) rotate(${roosterHeadBob})`}>
              <circle cx={0} cy={-8} r={12} fill="#e8d8c0" />
              <path d="M -6 -19 Q 0 -28 6 -19" fill="#c83226" />
              <polygon points="10,-10 24,-5 10,-2" fill="#f2b705" />
            </g>
            {/* Expanding crow soundwaves */}
            {[0, 0.5].map((off) => {
              const rp = (crowRing + off) % 1;
              return (
                <circle
                  key={off}
                  cx={46}
                  cy={-56}
                  r={10 + rp * 54}
                  fill="none"
                  stroke="#ffe296"
                  strokeWidth={2.5}
                  opacity={(1 - rp) * 0.7}
                />
              );
            })}
          </g>
        </g>
      </g>

      {/* Diagonal warm sunbeam overlay */}
      <polygon
        points="760,0 1120,0 860,720 420,720"
        fill="url(#sun-shaft)"
        opacity={0.48}
        style={{ pointerEvents: 'none' }}
      />
    </svg>
  );
};
