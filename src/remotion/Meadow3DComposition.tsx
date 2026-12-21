import React, { useCallback, useMemo } from 'react';
import * as THREE from 'three';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { CameraPresetId, RemotionSceneInputProps } from '../types/studio';
import { getFontFamily } from '../types/studio';
import { OverlayGrid } from './components/OverlayGrid';
import {
  createGiganticTree,
  createGrassSystem,
  createMeadowTerrain,
  createPollenMotes,
  createProtagonistArms,
  createScatteredFlowers,
  createSkyDome,
  createYoungWoman,
  SKY_HORIZON_COLOR,
  SUN_DIRECTION,
} from './three/meadowAssets';
import { createOutdoorEnvMap, groundHeightAt } from './three/meadowProcedural';
import { RemotionThreeCanvas, type ThreeSceneContext } from './three/RemotionThreeCanvas';

interface MeadowFrameState {
  progress: number;
  timeSec: number;
  cameraPreset: CameraPresetId;
  windSpeed: number;
  isPortrait: boolean;
}

export const Meadow3DComposition: React.FC<RemotionSceneInputProps> = ({
  title,
  kicker,
  palette,
  sceneFont,
  showGuides,
  showGrain,
  cameraPreset,
  spinSpeed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();

  const progress = frame / Math.max(1, durationInFrames - 1);
  const timeSec = (frame / Math.max(1, fps)) * (0.72 + spinSpeed * 0.28);
  const isPortrait = height > width;
  const baseUnit = Math.min(width, height);
  const fontFamily = getFontFamily(sceneFont);

  const titleOpacity =
    interpolate(progress, [0.03, 0.14], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    }) *
    interpolate(progress, [0.32, 0.44], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });

  const buildScene = useCallback((ctx: ThreeSceneContext) => {
    const {
      scene,
      camera,
      renderer,
      hemiLight,
      keyLight,
      rimLight,
      maxAnisotropy,
      isSoftwareGl,
    } = ctx;

    // Replace studio RoomEnvironment with real outdoor blue-sky & sunlit-meadow PMREM reflections
    const outdoorEnv = createOutdoorEnvMap(renderer);
    scene.environment = outdoorEnv.texture;

    scene.background = new THREE.Color(SKY_HORIZON_COLOR);
    scene.fog = new THREE.FogExp2(SKY_HORIZON_COLOR, 0.0082);

    // Outdoor golden-hour-meets-clear-daylight lighting balance
    hemiLight.color.set('#a8d2ff');
    hemiLight.groundColor.set('#2e5a1d');
    hemiLight.intensity = 0.92;

    // Crisp warm 3/4 backlight casting sculpted shadows & golden silhouette edges
    keyLight.color.set('#ffecc2');
    keyLight.intensity = 3.15;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(2048, 2048);
    }
    const d = 6.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 52;
    keyLight.shadow.bias = -0.0003;
    keyLight.shadow.normalBias = 0.02;

    // Restrained cool sky bounce on front-right so smile, dress folds & hat read clearly without flattening shadows
    rimLight.color.set('#dceaff');
    rimLight.intensity = 0.85;
    rimLight.position.set(10, 6, 16);

    const sky = createSkyDome();
    scene.add(sky.mesh);

    const terrain = createMeadowTerrain(maxAnisotropy);
    scene.add(terrain.mesh);

    const grass = createGrassSystem();
    scene.add(grass.fieldMesh);
    scene.add(grass.foregroundMesh);

    const flowers = createScatteredFlowers(maxAnisotropy);
    scene.add(flowers.group);

    const pollen = createPollenMotes();
    scene.add(pollen.points);

    const giantTree = createGiganticTree(maxAnisotropy);
    scene.add(giantTree.group);

    const woman = createYoungWoman(maxAnisotropy);
    scene.add(woman.root);

    const povArms = createProtagonistArms();
    scene.add(povArms.root);

    scene.add(keyLight.target);

    return {
      update: (s: MeadowFrameState) => {
        const p = s.progress;
        const t = s.timeSec;
        const wind = 0.85 + Math.sin(t * 0.72) * 0.25 + p * 0.75 * s.windSpeed;

        const walkT = interpolate(p, [0.18, 1.0], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.sin),
        });

        const camZStart = 3.2;
        const camZEnd = -18.5;
        const camZ = camZStart + (camZEnd - camZStart) * walkT;

        // Surreal longing: camera walks forward heavily while she stays frustratingly distant
        const womanZ = -21.0 - (camZStart - camZ) * 0.74;

        const stepPhase = walkT * Math.PI * 13.0;
        const stepDip = -Math.pow(Math.abs(Math.sin(stepPhase * 0.5)), 2.2) * 0.16 * walkT;
        const lateralSway = Math.sin(stepPhase * 0.5) * 0.14 * walkT;

        const shakeX =
          (Math.sin(t * 2.1) * 0.044 + Math.cos(t * 4.7) * 0.02) * (0.25 + walkT * 0.85);
        const shakeY =
          (Math.cos(t * 2.6) * 0.03 + Math.sin(t * 5.3) * 0.015) * (0.25 + walkT * 0.85);
        const roll =
          (Math.sin(t * 1.45) * 0.013 + Math.cos(stepPhase * 0.5) * 0.017) * walkT;

        const presetOffsetY =
          s.cameraPreset === 'top' ? 1.55 : s.cameraPreset === 'low' ? -0.35 : 0;
        const baseHeight =
          interpolate(walkT, [0, 1], [2.25, 1.02], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }) + presetOffsetY;

        const camX = lateralSway + shakeX;
        const groundUnderCam = groundHeightAt(camX, camZ);
        const camY = Math.max(
          groundUnderCam + 0.62,
          groundUnderCam + baseHeight + stepDip + shakeY
        );

        const targetFov = s.isPortrait ? 50 : 37 + walkT * 4.5;
        if (Math.abs(camera.fov - targetFov) > 0.02) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }

        camera.position.set(camX, camY, camZ);

        const womanGround = groundHeightAt(0, womanZ);
        const lookX = Math.sin(t * 1.1) * 0.1 * walkT;
        const lookY = womanGround + 1.48 + walkT * 0.12 + shakeY * 0.35;
        camera.lookAt(lookX, lookY, womanZ);
        camera.rotateZ(roll);

        sky.mesh.position.set(camX, camY - 2.0, camZ);
        sky.material.uniforms.uTime.value = t;

        grass.update(t, wind, camZ);
        flowers.update(t, wind);
        pollen.update(t, camZ);
        woman.update(t, wind * 0.82, womanZ);
        povArms.update(camera, t, walkT, stepPhase);

        // Keep tight shadow frustum tracking the woman cleanly
        keyLight.target.position.set(0, womanGround + 1.2, womanZ);
        keyLight.position.set(
          SUN_DIRECTION.x * 22,
          womanGround + 9.5,
          womanZ + SUN_DIRECTION.z * 22
        );
      },
      dispose: () => {
        outdoorEnv.dispose();
        sky.dispose();
        terrain.texture.dispose();
        terrain.bumpTexture.dispose();
        grass.dispose();
        flowers.dispose();
        pollen.dispose();
        giantTree.barkTexture.dispose();
        giantTree.foliageTexture.dispose();
        woman.dispose();
      },
    };
  }, []);

  const frameState: MeadowFrameState = useMemo(
    () => ({
      progress,
      timeSec,
      cameraPreset,
      windSpeed: spinSpeed,
      isPortrait,
    }),
    [progress, timeSec, cameraPreset, spinSpeed, isPortrait]
  );

  const flareOpacity = 0.09 + Math.sin(timeSec * 0.85) * 0.025 + progress * 0.04;

  return (
    <AbsoluteFill style={{ backgroundColor: SKY_HORIZON_COLOR, overflow: 'hidden' }}>
      <RemotionThreeCanvas
        width={width}
        height={height}
        backgroundColor={SKY_HORIZON_COLOR}
        state={frameState}
        buildScene={buildScene}
        cameraFar={460}
        cameraFov={isPortrait ? 50 : 37}
        toneMappingExposure={1.04}
        manageBackgroundFog={false}
      />

      {/* Restrained horizontal anamorphic sunlight streak */}
      <AbsoluteFill style={{ pointerEvents: 'none', opacity: flareOpacity }}>
        <div
          style={{
            position: 'absolute',
            left: '12%',
            right: '16%',
            top: '35%',
            height: 2,
            background:
              'linear-gradient(90deg, rgba(255,244,200,0) 0%, rgba(255,241,189,0.7) 44%, rgba(255,252,235,0.85) 47%, rgba(255,241,189,0.65) 50%, rgba(255,244,200,0) 100%)',
            boxShadow: '0 0 26px 5px rgba(255,232,162,0.38)',
          }}
        />
      </AbsoluteFill>

      {/* Subtle 35mm optical depth vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse 75% 70% at 50% 48%, rgba(0,0,0,0) 58%, rgba(12,24,28,0.24) 100%)',
        }}
      />

      {(title.trim().length > 0 || kicker.trim().length > 0) && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            opacity: titleOpacity,
            justifyContent: 'space-between',
            padding: `${height * 0.06}px ${width * 0.055}px`,
          }}
        >
          <div
            style={{
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: Math.max(10, baseUnit * 0.022),
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: 'rgba(255,252,240,0.78)',
              textShadow: '0 1px 12px rgba(10,25,48,0.45)',
            }}
          >
            {kicker}
          </div>
          <div
            style={{
              fontFamily,
              fontSize: Math.max(18, baseUnit * 0.062),
              fontWeight: 500,
              fontStyle: 'italic',
              letterSpacing: '-0.02em',
              color: 'rgba(255,251,238,0.9)',
              textShadow: '0 2px 18px rgba(10,25,38,0.48)',
            }}
          >
            {title}
          </div>
        </AbsoluteFill>
      )}

      <OverlayGrid
        showGuides={showGuides}
        showGrain={showGrain}
        palette={{ ...palette, isLight: true }}
      />
    </AbsoluteFill>
  );
};
