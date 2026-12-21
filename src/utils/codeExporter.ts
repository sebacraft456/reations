import type { CustomLayer } from '../types/layers';
import {
  ASPECT_RATIOS,
  COMPOSITIONS,
  PALETTES,
  type CompositionId,
  type StudioProps,
} from '../types/studio';

export function generateRemotionCode(
  compositionId: CompositionId,
  props: StudioProps,
  layers: CustomLayer[] = []
): string {
  const composition = COMPOSITIONS[compositionId];
  const palette = PALETTES[props.paletteId];
  const format = ASPECT_RATIOS[props.aspectRatio];
  const durationInFrames = props.durationSec * props.fps;

  const escapedTitle = JSON.stringify(props.title);
  const escapedSubtitle = JSON.stringify(props.subtitle);
  const escapedKicker = JSON.stringify(props.kicker);

  const fontCss =
    props.sceneFont === 'serif'
      ? '"Fraunces", Georgia, serif'
      : '"Bricolage Grotesque", system-ui, sans-serif';

  if (compositionId === 'blank') {
    const bgColor = props.bgColor || palette.background;
    const layersJson = JSON.stringify(
      layers.map((l) => ({
        name: l.name,
        kind: l.kind,
        text: l.text,
        x: l.x,
        y: l.y,
        scale: l.scale,
        rotation: l.rotation,
        opacity: l.opacity,
        color: l.color,
        startFrame: Math.round(l.startSec * props.fps),
        endFrame: Math.round(l.endSec * props.fps),
        animation: l.animation,
        exitAnimation: l.exitAnimation ?? 'fade',
        flipX: Boolean(l.flipX),
        flipY: Boolean(l.flipY),
      })),
      null,
      2
    );

    return `import React from 'react';
import { AbsoluteFill, Composition, useCurrentFrame } from 'remotion';

// Lienzo en blanco exportado desde Cuadro
const LAYERS = ${layersJson};

export const BlankCanvasScene: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ backgroundColor: '${bgColor}', overflow: 'hidden' }}>
      {LAYERS.map((layer, index) => {
        if (frame < layer.startFrame || frame > layer.endFrame) return null;
        return (
          <div
            key={index}
            style={{
              position: 'absolute',
              left: \`\${layer.x}%\`,
              top: \`\${layer.y}%\`,
              opacity: layer.opacity,
              color: layer.color,
              transform: \`translate(-50%, -50%) rotate(\${layer.rotation}deg) scale(\${layer.scale * (layer.flipX ? -1 : 1)}, \${layer.scale * (layer.flipY ? -1 : 1)})\`,
              fontFamily: '${fontCss}',
              fontWeight: 700,
              fontSize: 56,
              whiteSpace: 'nowrap',
            }}
          >
            {layer.kind === 'text' ? layer.text || 'Texto' : layer.name}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="blank-scene"
    component={BlankCanvasScene}
    durationInFrames={${durationInFrames}}
    fps={${props.fps}}
    width={${format.width}}
    height={${format.height}}
  />
);
`;
  }

  if (compositionId === 'pueblo') {
    return `import React from 'react';
import {
  AbsoluteFill,
  Composition,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

// Cortometraje generado desde Cuadro — "En este pueblo..."
const ESCENAS = [
  { id: 'gancho', startSec: 0, endSec: 6.2, src: 'public/pueblo_amanecer.jpg' },
  { id: 'detalle', startSec: 5.0, endSec: 16.2, src: 'public/pueblo_cafe.jpg' },
  { id: 'contraste', startSec: 15.0, endSec: 29.2, src: 'public/pueblo_calle.jpg' },
  { id: 'alma', startSec: 28.0, endSec: 41.2, src: 'public/pueblo_manos.jpg' },
  { id: 'cierre', startSec: 40.0, endSec: 50.0, src: 'public/pueblo_noche.jpg' },
];

const SUBTITULOS = [
  { start: 0.7, end: 4.9, text: 'En este pueblo, el tiempo no se mide con relojes…' },
  { start: 5.7, end: 15.0, text: '…se mide por el olor a pan recién hecho a las seis de la mañana, por el canto de los gallos y por el saludo de quien te conoce desde que naciste.' },
  { start: 15.8, end: 28.4, text: 'Aquí todos saben tu nombre, pero nadie tiene prisa por llegar a ningún lado.' },
  { start: 29.2, end: 39.8, text: 'Dicen que es un lugar pequeño, pero si te quedas lo suficiente, sus calles guardan más vida que muchas ciudades grandes.' },
  { start: 41.0, end: 48.2, text: 'Porque en este pueblo… no vienes solo de visita. Vienes a acordarte de quién eres.' },
];

export const EnEstePuebloScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = (frame / Math.max(1, durationInFrames - 1)) * 50;

  const cue = SUBTITULOS.find((s) => t >= s.start && t <= s.end);
  const masterOpacity =
    interpolate(t, [0, 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) *
    interpolate(t, [47.8, 49.9], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ backgroundColor: '#050507', opacity: masterOpacity }}>
      {ESCENAS.map((esc, idx) => {
        const opIn = idx === 0 ? 1 : interpolate(t, [esc.startSec, esc.startSec + 1.2], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin) });
        const opOut = idx === ESCENAS.length - 1 ? 1 : interpolate(t, [esc.endSec - 1.2, esc.endSec], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin) });
        const p = Math.min(1, Math.max(0, (t - esc.startSec) / (esc.endSec - esc.startSec)));
        const scale = interpolate(p, [0, 1], [1.03, 1.12]);
        return (
          <AbsoluteFill key={esc.id} style={{ opacity: opIn * opOut }}>
            <img src={esc.src} alt={esc.id} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: \`scale(\${scale})\` }} />
          </AbsoluteFill>
        );
      })}
      {cue && (
        <div style={{ position: 'absolute', bottom: '12%', left: '10%', right: '10%', textAlign: 'center' }}>
          <p style={{ color: '#FAF6EE', fontFamily: 'Fraunces, Georgia, serif', fontSize: 36, textShadow: '0 4px 18px rgba(0,0,0,0.85)' }}>
            {cue.text}
          </p>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="pueblo-scene"
    component={EnEstePuebloScene}
    durationInFrames={${durationInFrames}}
    fps={${props.fps}}
    width={${format.width}}
    height={${format.height}}
  />
);
`;
  }

  if (composition.is3d) {
    const componentName =
      compositionId === 'sololoco3d'
        ? 'SoloLoco3DScene'
        : compositionId === 'meadow3d'
        ? 'Meadow3DScene'
        : compositionId === 'gyro3d'
        ? 'Gyro3DScene'
        : 'Monoliths3DScene';
    return `import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AbsoluteFill,
  Composition,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

// Escena 3D generada desde Cuadro (${composition.name})
const CONFIG = {
  title: ${escapedTitle},
  subtitle: ${escapedSubtitle},
  kicker: ${escapedKicker},
  palette: {
    background: '${palette.background}',
    text: '${palette.text}',
    muted: '${palette.muted}',
    accent: '${palette.accent}',
  },
  fontFamily: '${fontCss}',
  cameraPreset: '${props.cameraPreset}',
  spinSpeed: ${props.spinSpeed},
  spring: {
    damping: ${props.damping},
    stiffness: ${props.stiffness},
  },
};

export const ${componentName}: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    group: THREE.Group;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(CONFIG.palette.background);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    scene.add(new THREE.HemisphereLight(0xdce7f8, 0x26201a, 0.85));
    const key = new THREE.DirectionalLight(0xfff1d6, 2.5);
    key.position.set(5.5, 8, 6);
    scene.add(key);

    const group = new THREE.Group();
    const metal = new THREE.MeshPhysicalMaterial({
      color: CONFIG.palette.accent,
      metalness: 0.92,
      roughness: 0.2,
      clearcoat: 0.5,
    });
    const steel = new THREE.MeshStandardMaterial({
      color: '#cfd5de',
      metalness: 0.88,
      roughness: 0.26,
    });
    group.add(new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.09, 24, 96), steel));
    group.add(new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.075, 22, 72), metal));
    group.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), metal));
    scene.add(group);

    stateRef.current = { renderer, scene, camera, group };

    return () => {
      envTex.dispose();
      renderer.dispose();
      container.innerHTML = '';
      stateRef.current = null;
    };
  }, [width, height]);

  useEffect(() => {
    const s = stateRef.current;
    if (!s) return;
    const progress = frame / Math.max(1, durationInFrames);
    const entry = spring({ frame, fps, config: CONFIG.spring });
    const angle = progress * Math.PI * 2 * CONFIG.spinSpeed;

    s.group.scale.setScalar(Math.max(0.01, entry));
    s.group.rotation.set(angle * 0.45, angle * 0.85, angle * 0.25);

    const dist = 7.8;
    const yaw = progress * Math.PI * 0.5 - 0.3;
    s.camera.position.set(
      Math.sin(yaw) * dist * 0.6,
      CONFIG.cameraPreset === 'top' ? 6.2 : CONFIG.cameraPreset === 'low' ? -0.4 : 1.7,
      Math.cos(yaw) * dist * 0.9
    );
    s.camera.lookAt(0, 0, 0);
    s.renderer.render(s.scene, s.camera);
  }, [frame, fps, durationInFrames]);

  return (
    <AbsoluteFill style={{ backgroundColor: CONFIG.palette.background }}>
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
      <div
        style={{
          position: 'absolute',
          bottom: height * 0.07,
          left: width * 0.07,
          right: width * 0.07,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          color: CONFIG.palette.text,
        }}
      >
        <h2 style={{ margin: 0, fontFamily: CONFIG.fontFamily, fontSize: Math.min(width, height) * 0.078 }}>
          {CONFIG.title}
        </h2>
        <span style={{ color: CONFIG.palette.muted, fontSize: 18 }}>{CONFIG.kicker}</span>
      </div>
    </AbsoluteFill>
  );
};

// Registro para Remotion Root (src/Root.tsx)
export const RemotionRoot: React.FC = () => (
  <Composition
    id="${compositionId}-scene"
    component={${componentName}}
    durationInFrames={${durationInFrames}}
    fps={${props.fps}}
    width={${format.width}}
    height={${format.height}}
  />
);
`;
  }

  const componentName =
    compositionId === 'editorial' ? 'EditorialScene' : 'DataStoryScene';

  return `import React from 'react';
import {
  AbsoluteFill,
  Composition,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

// Configuración generada desde Cuadro (${composition.name})
const CONFIG = {
  title: ${escapedTitle},
  subtitle: ${escapedSubtitle},
  kicker: ${escapedKicker},
  palette: {
    background: '${palette.background}',
    surface: '${palette.surface}',
    text: '${palette.text}',
    muted: '${palette.muted}',
    accent: '${palette.accent}',
  },
  fontFamily: '${fontCss}',
  spring: {
    damping: ${props.damping},
    stiffness: ${props.stiffness},
  },
};

export const ${componentName}: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();

  const progress = spring({
    frame,
    fps,
    config: CONFIG.spring,
  });

  const fadeOut = interpolate(
    frame,
    [durationInFrames - Math.round(fps * 0.6), durationInFrames - 1],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const driftScale = interpolate(frame, [0, durationInFrames], [1.02, 1], {
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const translateY = interpolate(progress, [0, 1], [36, 0]);
  const lineWidth = Math.min(width, height) * 0.14 * progress;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: CONFIG.palette.background,
        color: CONFIG.palette.text,
        justifyContent: 'center',
        padding: '0 9%',
        transform: \`scale(\${driftScale})\`,
        opacity: fadeOut,
      }}
    >
      <div
        style={{
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: Math.max(14, Math.min(width, height) * 0.024),
          color: CONFIG.palette.accent,
          marginBottom: 24,
          opacity: interpolate(progress, [0, 0.5], [0, 1], {
            extrapolateRight: 'clamp',
          }),
        }}
      >
        {CONFIG.kicker}
      </div>

      <h1
        style={{
          margin: 0,
          fontFamily: CONFIG.fontFamily,
          fontSize: Math.min(width, height) * 0.115,
          fontWeight: 600,
          lineHeight: 1.04,
          letterSpacing: '-0.03em',
          transform: \`translate3d(0, \${translateY}px, 0)\`,
        }}
      >
        {CONFIG.title}
      </h1>

      <div
        style={{
          marginTop: 28,
          height: 5,
          width: lineWidth,
          borderRadius: 9999,
          backgroundColor: CONFIG.palette.accent,
        }}
      />

      <p
        style={{
          margin: '24px 0 0',
          maxWidth: '68%',
          fontFamily: '"DM Sans", system-ui, sans-serif',
          fontSize: Math.max(18, Math.min(width, height) * 0.031),
          lineHeight: 1.5,
          color: CONFIG.palette.muted,
          opacity: interpolate(frame, [fps * 0.35, fps * 0.9], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
        }}
      >
        {CONFIG.subtitle}
      </p>
    </AbsoluteFill>
  );
};

// Registro para Remotion Root (src/Root.tsx)
export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="${compositionId}-scene"
      component={${componentName}}
      durationInFrames={${durationInFrames}}
      fps={${props.fps}}
      width={${format.width}}
      height={${format.height}}
    />
  );
};
`;
}

export function generateRenderCommand(compositionId: CompositionId): string {
  return `npx remotion render src/index.ts ${compositionId}-scene out/${compositionId}.mp4`;
}
