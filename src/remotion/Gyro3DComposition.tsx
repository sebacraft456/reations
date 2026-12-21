import React, { useCallback, useMemo } from 'react';
import * as THREE from 'three';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { CameraPresetId, RemotionSceneInputProps, ScenePalette } from '../types/studio';
import { getFontFamily } from '../types/studio';
import { OverlayGrid } from './components/OverlayGrid';
import {
  createBrushedRoughnessTexture,
  createContactShadowTexture,
} from './three/proceduralTextures';
import { RemotionThreeCanvas, type ThreeSceneContext } from './three/RemotionThreeCanvas';

interface GyroFrameState {
  progress: number;
  entryScale: number;
  fadeFactor: number;
  accentHex: string;
  surfaceHex: string;
  isLight: boolean;
  cameraPreset: CameraPresetId;
  spinSpeed: number;
  isPortrait: boolean;
}

const _dummy = new THREE.Object3D();
const SATELLITE_COUNT = 24;
const TICK_COUNT = 36;

export const Gyro3DComposition: React.FC<RemotionSceneInputProps> = ({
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
    config: { damping: Math.max(8, damping), stiffness: Math.max(45, stiffness), mass: 0.95 },
  });

  const outroStart = Math.max(1, durationInFrames - Math.round(fps * 0.55));
  const fadeFactor = interpolate(frame, [outroStart, durationInFrames - 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const textOpacity = interpolate(frame, [Math.round(fps * 0.2), Math.round(fps * 0.65)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const buildScene = useCallback((ctx: ThreeSceneContext) => {
    const { scene, camera, maxAnisotropy } = ctx;

    const brushedRoughness = createBrushedRoughnessTexture(maxAnisotropy);
    const shadowTex = createContactShadowTexture();

    // Shared PBR material palette with >= 0.25 roughness contrast between adjacent parts
    const steelMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#cfd5de'),
      metalness: 0.92,
      roughness: 0.22,
      roughnessMap: brushedRoughness,
      clearcoat: 0.35,
      clearcoatRoughness: 0.2,
    });

    const titaniumMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#3a3e46'),
      metalness: 0.62,
      roughness: 0.56,
    });

    const accentMetalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f2b705'),
      metalness: 0.94,
      roughness: 0.18,
      clearcoat: 0.6,
      clearcoatRoughness: 0.12,
    });

    const coreCrystalMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f2b705'),
      metalness: 0.15,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      emissive: new THREE.Color('#f2b705'),
      emissiveIntensity: 0.18,
    });

    const plinthMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1a1b1f'),
      metalness: 0.2,
      roughness: 0.82,
    });

    // Root sculpture group (10+ distinct composite PBR parts)
    const root = new THREE.Group();
    root.position.set(0, 0.15, 0);
    scene.add(root);

    // 1. Outer Meridian Ring
    const outerRingGroup = new THREE.Group();
    const outerTorus = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.085, 24, 96),
      steelMat
    );
    outerTorus.castShadow = true;
    outerTorus.receiveShadow = true;
    outerRingGroup.add(outerTorus);

    // Calibrated bezel ridge
    const outerBezel = new THREE.Mesh(
      new THREE.TorusGeometry(2.04, 0.025, 16, 96),
      accentMetalMat
    );
    outerRingGroup.add(outerBezel);

    // 36 instanced degree index ticks around outer ring
    const tickMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.025, 0.12, 0.05),
      accentMetalMat,
      TICK_COUNT
    );
    for (let i = 0; i < TICK_COUNT; i++) {
      const a = (i / TICK_COUNT) * Math.PI * 2;
      const isMajor = i % 3 === 0;
      _dummy.position.set(Math.cos(a) * 2.15, Math.sin(a) * 2.15, 0.095);
      _dummy.rotation.set(0, 0, a - Math.PI / 2);
      _dummy.scale.set(isMajor ? 1.5 : 1, isMajor ? 1.25 : 0.72, 1);
      _dummy.updateMatrix();
      tickMesh.setMatrixAt(i, _dummy.matrix);
    }
    tickMesh.instanceMatrix.needsUpdate = true;
    tickMesh.computeBoundingSphere();
    outerRingGroup.add(tickMesh);
    root.add(outerRingGroup);

    // 2. Middle Gimbal Ring (contrasting matte anodized titanium)
    const midRingGroup = new THREE.Group();
    const midTorus = new THREE.Mesh(
      new THREE.TorusGeometry(1.56, 0.095, 24, 80),
      titaniumMat
    );
    midTorus.castShadow = true;
    midTorus.receiveShadow = true;
    midRingGroup.add(midTorus);

    // Pivot axle pins connecting outer <-> middle
    const pinGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.56, 20);
    const pinLeft = new THREE.Mesh(pinGeo, accentMetalMat);
    pinLeft.rotation.z = Math.PI / 2;
    pinLeft.position.set(-1.85, 0, 0);
    const pinRight = pinLeft.clone();
    pinRight.position.set(1.85, 0, 0);
    midRingGroup.add(pinLeft, pinRight);
    outerRingGroup.add(midRingGroup);

    // 3. Inner Gimbal Ring (brushed accent metal)
    const innerRingGroup = new THREE.Group();
    const innerTorus = new THREE.Mesh(
      new THREE.TorusGeometry(1.04, 0.068, 22, 64),
      accentMetalMat
    );
    innerTorus.castShadow = true;
    innerRingGroup.add(innerTorus);

    // Inner equatorial collar
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.022, 16, 64),
      steelMat
    );
    collar.rotation.x = Math.PI / 2;
    innerRingGroup.add(collar);

    const innerPinGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.44, 16);
    const pinTop = new THREE.Mesh(innerPinGeo, steelMat);
    pinTop.position.set(0, 1.29, 0);
    const pinBottom = pinTop.clone();
    pinBottom.position.set(0, -1.29, 0);
    innerRingGroup.add(pinTop, pinBottom);
    midRingGroup.add(innerRingGroup);

    // 4. Sculpted Faceted Core Assembly
    const coreGroup = new THREE.Group();
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), coreCrystalMat);
    crystal.castShadow = true;
    coreGroup.add(crystal);

    // Subtle wire frame cage around core
    const cageEdges = new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.62, 0));
    const cageLine = new THREE.LineSegments(
      cageEdges,
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
    );
    coreGroup.add(cageLine);
    innerRingGroup.add(coreGroup);

    // 5. Orbiting Micro-Satellites (InstancedMesh)
    const satMesh = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(0.065, 1),
      steelMat,
      SATELLITE_COUNT
    );
    satMesh.frustumCulled = false;
    scene.add(satMesh);

    // 6. Grounded Plinth Base & Soft Contact Shadow
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.98, 0.14, 64),
      plinthMat
    );
    plinth.position.set(0, -2.55, 0);
    plinth.receiveShadow = true;
    scene.add(plinth);

    const plinthTrim = new THREE.Mesh(
      new THREE.TorusGeometry(1.76, 0.018, 12, 64),
      accentMetalMat
    );
    plinthTrim.rotation.x = Math.PI / 2;
    plinthTrim.position.set(0, -2.47, 0);
    scene.add(plinthTrim);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.58,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -2.475, 0);
    scene.add(shadowPlane);

    return {
      update: (s: GyroFrameState) => {
        const angleBase = s.progress * Math.PI * 2 * s.spinSpeed;

        // Material adaptation to active studio palette
        accentMetalMat.color.set(s.accentHex);
        coreCrystalMat.color.set(s.accentHex);
        coreCrystalMat.emissive.set(s.accentHex);
        coreCrystalMat.emissiveIntensity = s.isLight ? 0.08 : 0.24;
        plinthMat.color.set(s.isLight ? '#d8d2c6' : '#18181c');
        steelMat.color.set(s.isLight ? '#2e3138' : '#d2d7e0');
        titaniumMat.color.set(s.isLight ? '#888378' : '#3a3e46');
        (shadowPlane.material as THREE.MeshBasicMaterial).opacity = s.isLight ? 0.34 : 0.62;

        // Entry spring & subtle float
        const clampedScale = Math.max(0.01, s.entryScale * (0.94 + 0.06 * s.fadeFactor));
        root.scale.setScalar(clampedScale);
        root.position.y = 0.05 + Math.sin(angleBase) * 0.12 - (1 - s.entryScale) * 0.8;

        // Synchronized orthogonal gimbal rotations
        outerRingGroup.rotation.y = angleBase * 0.55;
        outerRingGroup.rotation.x = Math.sin(angleBase * 0.5) * 0.22;

        midRingGroup.rotation.x = angleBase * 1.05 + 0.45;
        midRingGroup.rotation.z = Math.cos(angleBase * 0.5) * 0.18;

        innerRingGroup.rotation.y = -angleBase * 1.5;
        innerRingGroup.rotation.z = angleBase * 0.7;

        coreGroup.rotation.y = angleBase * 2.2;
        coreGroup.rotation.x = angleBase * 1.4;

        // Update instanced orbiting satellites
        for (let i = 0; i < SATELLITE_COUNT; i++) {
          const frac = i / SATELLITE_COUNT;
          const r = 2.65 + (i % 3) * 0.36;
          const theta = frac * Math.PI * 2 + angleBase * (i % 2 === 0 ? 0.65 : -0.45);
          const phi = Math.sin(frac * Math.PI * 4 + angleBase) * 0.55;
          _dummy.position.set(
            Math.cos(theta) * Math.cos(phi) * r,
            Math.sin(phi) * r * 0.55 + 0.05,
            Math.sin(theta) * Math.cos(phi) * r
          );
          _dummy.rotation.set(angleBase + i, angleBase * 0.5, 0);
          _dummy.scale.setScalar((0.55 + (i % 4) * 0.22) * clampedScale);
          _dummy.updateMatrix();
          satMesh.setMatrixAt(i, _dummy.matrix);
        }
        satMesh.instanceMatrix.needsUpdate = true;

        // Cinematic camera angle preset
        const baseDist = s.isPortrait ? 9.8 : 7.6;
        const camOrbit = s.progress * Math.PI * 0.55 - 0.35;
        if (s.cameraPreset === 'top') {
          camera.position.set(
            Math.sin(camOrbit) * baseDist * 0.42,
            baseDist * 0.88,
            Math.cos(camOrbit) * baseDist * 0.52
          );
        } else if (s.cameraPreset === 'low') {
          camera.position.set(
            Math.sin(camOrbit) * baseDist * 0.78,
            -0.55 + Math.sin(s.progress * Math.PI) * 0.45,
            Math.cos(camOrbit) * baseDist * 0.82
          );
        } else {
          camera.position.set(
            Math.sin(camOrbit) * baseDist * 0.55,
            1.65 + Math.sin(s.progress * Math.PI * 2) * 0.38,
            Math.cos(camOrbit) * baseDist * 0.9
          );
        }
        camera.lookAt(0, -0.05, 0);
      },
      dispose: () => {
        brushedRoughness.dispose();
        shadowTex.dispose();
        cageEdges.dispose();
      },
    };
  }, []);

  const frameState: GyroFrameState = useMemo(
    () => ({
      progress,
      entryScale,
      fadeFactor,
      accentHex: palette.accent,
      surfaceHex: palette.surface,
      isLight: Boolean(palette.isLight),
      cameraPreset,
      spinSpeed,
      isPortrait,
    }),
    [progress, entryScale, fadeFactor, palette, cameraPreset, spinSpeed, isPortrait]
  );

  return (
    <AbsoluteFill style={{ backgroundColor: palette.background, overflow: 'hidden' }}>
      <RemotionThreeCanvas
        width={width}
        height={height}
        backgroundColor={palette.background}
        state={frameState}
        buildScene={buildScene}
      />

      {/* Minimal Edge-Framed Editorial Typography (Center stays 100% unobstructed) */}
      <SceneOverlayTypography
        kicker={kicker}
        title={title}
        subtitle={subtitle}
        palette={palette}
        fontFamily={fontFamily}
        baseUnit={baseUnit}
        width={width}
        height={height}
        isPortrait={isPortrait}
        opacity={textOpacity * fadeFactor}
        frame={frame}
        fps={fps}
      />

      <OverlayGrid showGuides={showGuides} showGrain={showGrain} palette={palette} />
    </AbsoluteFill>
  );
};

interface SceneOverlayProps {
  kicker: string;
  title: string;
  subtitle: string;
  palette: ScenePalette;
  fontFamily: string;
  baseUnit: number;
  width: number;
  height: number;
  isPortrait: boolean;
  opacity: number;
  frame: number;
  fps: number;
}

const SceneOverlayTypography: React.FC<SceneOverlayProps> = ({
  kicker,
  title,
  subtitle,
  palette,
  fontFamily,
  baseUnit,
  width,
  height,
  isPortrait,
  opacity,
  frame,
  fps,
}) => {
  const padX = width * 0.065;
  const padY = height * 0.065;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity }}>
      {/* Top kicker bar */}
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

      {/* Bottom edge lockup */}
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
  );
};
