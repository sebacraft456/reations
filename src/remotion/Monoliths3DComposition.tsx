import React, { useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { CameraPresetId, RemotionSceneInputProps } from '../types/studio';
import { getFontFamily } from '../types/studio';
import { OverlayGrid } from './components/OverlayGrid';
import { createContactShadowTexture } from './three/proceduralTextures';
import { RemotionThreeCanvas, type ThreeSceneContext } from './three/RemotionThreeCanvas';

interface MonolithFrameState {
  progress: number;
  entryScale: number;
  fadeFactor: number;
  accentHex: string;
  isLight: boolean;
  cameraPreset: CameraPresetId;
  spinSpeed: number;
  isPortrait: boolean;
}

const GRID = 7;
const TOTAL_PILLARS = GRID * GRID;
const SPACING = 0.72;
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export const Monoliths3DComposition: React.FC<RemotionSceneInputProps> = ({
  title,
  subtitle,
  kicker,
  palette,
  sceneFont,
  damping,
  stiffness,
  showGuides,
  showGrain,
  cameraPreset,
  spinSpeed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();

  const isPortrait = height > width;
  const baseUnit = Math.min(width, height);
  const fontFamily = getFontFamily(sceneFont);

  const progress = frame / Math.max(1, durationInFrames);

  const entryScale = spring({
    frame,
    fps,
    config: { damping: Math.max(8, damping), stiffness: Math.max(45, stiffness), mass: 1.0 },
  });

  const outroStart = Math.max(1, durationInFrames - Math.round(fps * 0.55));
  const fadeFactor = interpolate(frame, [outroStart, durationInFrames - 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const textOpacity = interpolate(frame, [Math.round(fps * 0.18), Math.round(fps * 0.6)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const buildScene = useCallback((ctx: ThreeSceneContext) => {
    const { scene, camera } = ctx;
    const shadowTex = createContactShadowTexture();

    // 49 Beveled Architectural Monoliths via InstancedMesh
    const pillarGeo = new RoundedBoxGeometry(0.54, 1.0, 0.54, 3, 0.055);
    // Shift geometry pivot to bottom-center so pillars stay anchored flush on y = -1.2
    pillarGeo.translate(0, 0.5, 0);

    const pillarMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffffff'),
      metalness: 0.42,
      roughness: 0.36,
    });

    const pillars = new THREE.InstancedMesh(pillarGeo, pillarMat, TOTAL_PILLARS);
    pillars.castShadow = !ctx.isSoftwareGl;
    pillars.receiveShadow = true;
    pillars.frustumCulled = false;
    scene.add(pillars);

    // Base plinth platform
    const baseMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#19191d'),
      metalness: 0.18,
      roughness: 0.85,
    });
    const basePlate = new THREE.Mesh(
      new RoundedBoxGeometry(5.9, 0.24, 5.9, 2, 0.06),
      baseMat
    );
    basePlate.position.set(0, -1.32, 0);
    basePlate.receiveShadow = true;
    scene.add(basePlate);

    // Ground contact shadow
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 9.6),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -1.45, 0);
    scene.add(shadowPlane);

    // Floating Centerpiece Sculptural Crown (3-part composite group)
    const crownGroup = new THREE.Group();
    const crownAccentMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#e07a5f'),
      metalness: 0.9,
      roughness: 0.18,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
    });
    const crownRingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d8dce3'),
      metalness: 0.88,
      roughness: 0.28,
    });

    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), crownAccentMat);
    diamond.scale.set(0.85, 1.35, 0.85);
    diamond.castShadow = !ctx.isSoftwareGl;
    crownGroup.add(diamond);

    const haloA = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 16, 64), crownRingMat);
    haloA.rotation.x = Math.PI / 2.6;
    crownGroup.add(haloA);

    const haloB = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.016, 12, 64), crownAccentMat);
    haloB.rotation.y = Math.PI / 3;
    crownGroup.add(haloB);

    scene.add(crownGroup);

    const darkTone = new THREE.Color();
    const lightTone = new THREE.Color();
    const accentTone = new THREE.Color();

    return {
      update: (s: MonolithFrameState) => {
        const phase = s.progress * Math.PI * 2 * s.spinSpeed;

        darkTone.set(s.isLight ? '#bfb8ac' : '#24252a');
        lightTone.set(s.isLight ? '#ede7dc' : '#4a4c54');
        accentTone.set(s.accentHex);

        baseMat.color.set(s.isLight ? '#d8d1c5' : '#161619');
        crownAccentMat.color.copy(accentTone);
        crownRingMat.color.set(s.isLight ? '#303238' : '#dde1e7');
        (shadowPlane.material as THREE.MeshBasicMaterial).opacity = s.isLight ? 0.3 : 0.62;

        const half = (GRID - 1) / 2;
        let idx = 0;

        for (let r = 0; r < GRID; r++) {
          for (let c = 0; c < GRID; c++) {
            const x = (c - half) * SPACING;
            const z = (r - half) * SPACING;
            const dist = Math.hypot(c - half, r - half);

            // Radial harmonic wave height modulated by spring entry
            const wave = Math.sin(dist * 1.15 - phase * 1.5) * 0.5 + 0.5;
            const heightVal = (0.38 + wave * 1.85) * Math.max(0.08, s.entryScale);

            _dummy.position.set(x, -1.2, z);
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.set(1, heightVal, 1);
            _dummy.updateMatrix();
            pillars.setMatrixAt(idx, _dummy.matrix);

            // Accent tint concentrated gracefully on wave crests and center
            const crestMix = Math.pow(wave, 2.2);
            _color.copy(darkTone).lerp(lightTone, dist / 4.2);
            _color.lerp(accentTone, crestMix * 0.68);
            pillars.setColorAt(idx, _color);
            idx++;
          }
        }
        pillars.instanceMatrix.needsUpdate = true;
        if (pillars.instanceColor) pillars.instanceColor.needsUpdate = true;

        // Floating centerpiece crown animation
        const crownFloat = 2.05 + Math.sin(phase * 1.2) * 0.22;
        crownGroup.position.set(0, crownFloat - (1 - s.entryScale) * 1.1, 0);
        crownGroup.scale.setScalar(Math.max(0.01, s.entryScale * (0.94 + 0.06 * s.fadeFactor)));
        diamond.rotation.y = phase * 1.4;
        haloA.rotation.z = phase * 0.85;
        haloB.rotation.x = -phase * 0.7;

        // Camera sweep preset
        const baseDist = s.isPortrait ? 12.2 : 9.4;
        const yaw = s.progress * Math.PI * 0.65 + 0.55;
        if (s.cameraPreset === 'top') {
          camera.position.set(
            Math.sin(yaw) * baseDist * 0.45,
            baseDist * 0.92,
            Math.cos(yaw) * baseDist * 0.52
          );
        } else if (s.cameraPreset === 'low') {
          camera.position.set(
            Math.sin(yaw) * baseDist * 0.84,
            1.45 + Math.sin(s.progress * Math.PI) * 0.45,
            Math.cos(yaw) * baseDist * 0.84
          );
        } else {
          camera.position.set(
            Math.sin(yaw) * baseDist * 0.72,
            4.2 + Math.sin(s.progress * Math.PI * 2) * 0.45,
            Math.cos(yaw) * baseDist * 0.76
          );
        }
        camera.lookAt(0, 0.25, 0);
      },
      dispose: () => {
        shadowTex.dispose();
      },
    };
  }, []);

  const frameState: MonolithFrameState = useMemo(
    () => ({
      progress,
      entryScale,
      fadeFactor,
      accentHex: palette.accent,
      isLight: Boolean(palette.isLight),
      cameraPreset,
      spinSpeed,
      isPortrait,
    }),
    [progress, entryScale, fadeFactor, palette, cameraPreset, spinSpeed, isPortrait]
  );

  const padX = width * 0.065;
  const padY = height * 0.065;

  return (
    <AbsoluteFill style={{ backgroundColor: palette.background, overflow: 'hidden' }}>
      <RemotionThreeCanvas
        width={width}
        height={height}
        backgroundColor={palette.background}
        state={frameState}
        buildScene={buildScene}
      />

      <AbsoluteFill style={{ pointerEvents: 'none', opacity: textOpacity * fadeFactor }}>
        <div
          style={{
            position: 'absolute',
            top: padY,
            left: padX,
            right: padX,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: Math.max(12, baseUnit * 0.019),
            color: palette.muted,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <span style={{ color: palette.accent }}>{kicker}</span>
          <span>{`${String(Math.floor(frame / fps)).padStart(2, '0')}:${String(frame % fps).padStart(2, '0')}`}</span>
        </div>

        <div
          style={{
            position: 'absolute',
            bottom: padY,
            left: padX,
            right: padX,
            display: 'flex',
            flexDirection: isPortrait ? 'column' : 'row',
            justifyContent: 'space-between',
            alignItems: isPortrait ? 'flex-start' : 'flex-end',
            gap: baseUnit * 0.025,
          }}
        >
          <h2
            style={{
              margin: 0,
              fontFamily,
              fontSize: baseUnit * (isPortrait ? 0.088 : 0.078),
              fontWeight: 600,
              lineHeight: 1.0,
              letterSpacing: '-0.03em',
              color: palette.text,
              textShadow: palette.isLight ? 'none' : '0 4px 24px rgba(0,0,0,0.45)',
            }}
          >
            {title}
          </h2>
          <p
            style={{
              margin: 0,
              maxWidth: isPortrait ? '92%' : '36%',
              textAlign: isPortrait ? 'left' : 'right',
              fontFamily: '"DM Sans", system-ui, sans-serif',
              fontSize: Math.max(14, baseUnit * 0.023),
              lineHeight: 1.42,
              color: palette.muted,
            }}
          >
            {subtitle}
          </p>
        </div>
      </AbsoluteFill>

      <OverlayGrid showGuides={showGuides} showGrain={showGrain} palette={palette} />
    </AbsoluteFill>
  );
};
