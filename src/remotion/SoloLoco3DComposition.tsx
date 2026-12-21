import React, { useCallback, useMemo } from 'react';
import * as THREE from 'three';
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { RemotionSceneInputProps } from '../types/studio';
import { OverlayGrid } from './components/OverlayGrid';
import {
  createGrassSystem,
  createProtagonistArms,
  createSkyDome,
  createYoungWoman,
} from './three/meadowAssets';
import { createSoloLocoOnerWorld } from './three/soloLocoOner';
import { ACT2_MONOLITH_X, createSoloLocoAct2World } from './three/soloLocoAct2';
import { RemotionThreeCanvas, type ThreeSceneContext } from './three/RemotionThreeCanvas';

interface ChapterFrameState {
  progress: number;
  timeSec: number;
  isPortrait: boolean;
}

/**
 * Capítulo 1: "Solo un loco" — Complete 2:30 (150s) unbroken first-person POV film:
 * Pradera -> 6:30 bedroom -> glowing mother kitchen (hand-attached mug & lowering coffee)
 * -> foyer coat grab & physical door push -> horizontal rush (collision-free lanes, solid ground)
 * -> bus shelter -> natural forward bus boarding -> panoramic seat past unobstructed Roman clock
 * -> Bloque 1: Bus exit, bleak concrete block & right turn onto wide crosswalk
 * -> Bloque 2: Head snap, real optical telephoto zoom & vivid color burst onto slow-motion Ella
 * -> Bloque 3: Frantic sprint, near-miss braking dark sedan & corner disappearance
 * -> Bloque 4: Exhausted stop, heavy exhale dip, calm walk into revolving doors & sterile lobby
 * -> Coda: Top-floor monolith office (scolding manager, cubicles, paper carts) -> full moon window!
 */
export const SoloLoco3DComposition: React.FC<RemotionSceneInputProps> = ({
  palette,
  showGuides,
  showGrain,
  spinSpeed,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();

  const progress = frame / Math.max(1, durationInFrames - 1);
  const timeSec = (frame / Math.max(1, fps)) * (0.85 + spinSpeed * 0.15);
  const isPortrait = height > width;

  // Hard match-cut dip emerging from tall grass into dark bedroom (0.036)
  const wakeCutDip = interpolate(progress, [0.028, 0.036, 0.044], [0, 0.98, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const wakeBlurPx = interpolate(progress, [0.036, 0.055, 0.075], [10.0, 4.0, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // Soft transition blink ONLY when riding monolith lift up to top-floor office (0.938)
  const liftDip = interpolate(progress, [0.933, 0.939, 0.946], [0, 0.96, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cutOverlayOpacity = Math.max(wakeCutDip, liftDip);

  // Brief bright headlight flash during Bloque 3 near-miss sedan swerve at Crosswalk 2!
  const headlightFlash = interpolate(progress, [0.786, 0.791, 0.799], [0, 0.4, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Real-time cinematic color grading:
  // Grounded reality — understated gentle warmth when noticing her (she is a normal real human, NO glow!)
  const sat = interpolate(
    progress,
    [0, 0.034, 0.045, 0.15, 0.195, 0.26, 0.665, 0.682, 0.702, 0.72, 0.735, 0.842, 0.938, 0.964, 1],
    [1.14, 0.85, 0.5, 0.42, 1.24, 0.3, 0.24, 0.26, 0.76, 0.72, 0.26, 0.22, 0.2, 0.26, 0.46],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const sepia = interpolate(
    progress,
    [0, 0.036, 0.15, 0.195, 0.26, 0.682, 0.702, 0.722, 0.735, 1],
    [0.06, 0, 0.02, 0.18, 0, 0, 0.025, 0.02, 0, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const contrast = interpolate(
    progress,
    [0, 0.04, 0.2, 0.35, 0.702, 0.79, 0.938, 1],
    [1.04, 1.06, 1.04, 1.15, 1.04, 1.16, 1.08, 1.16],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const brightness = interpolate(
    progress,
    [0, 0.335, 0.38, 0.58, 0.702, 0.725, 0.84, 0.938, 0.965, 1],
    [1.0, 1.0, 0.88, 0.96, 1.02, 1.0, 0.92, 1.02, 0.84, 0.78],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const colorGrade = `saturate(${sat.toFixed(3)}) sepia(${sepia.toFixed(3)}) contrast(${contrast.toFixed(3)}) brightness(${brightness.toFixed(3)})`;

  const buildScene = useCallback((ctx: ThreeSceneContext) => {
    const { scene, camera, hemiLight, keyLight, rimLight, maxAnisotropy } = ctx;

    // 1. Pradera 35mm opening
    const dreamGroup = new THREE.Group();
    const sky = createSkyDome();
    const grass = createGrassSystem();
    const dreamGround = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#1b3d14', roughness: 0.95 })
    );
    const womanDream = createYoungWoman(maxAnisotropy);
    dreamGroup.add(sky.mesh, dreamGround, grass.fieldMesh, grass.foregroundMesh, womanDream.root);

    // 2. Act 1 unbroken world: House -> Sidewalk -> Autopista -> Shelter -> Walkable Bus
    const world = createSoloLocoOnerWorld();
    // 3. Act 2 world: Block 1 -> Crosswalk -> Multi-block Canyon Avenue -> Dense Crowd -> Near-Miss Car -> Monolith Lobby -> Office -> Moon
    const act2 = createSoloLocoAct2World();
    const povArms = createProtagonistArms();

    scene.add(dreamGroup, world.root, act2.root, povArms.root);

    const bgColor = new THREE.Color('#b8d6ed');
    const fog = new THREE.FogExp2('#b8d6ed', 0.012);
    scene.background = bgColor;
    scene.fog = fog;

    const cColdBed = new THREE.Color('#273342');
    const cWarmKit = new THREE.Color('#6b4b2d');
    const cSlateCity = new THREE.Color('#6b7480');
    const cColorBurstSky = new THREE.Color('#7eb2de');
    const cShelter = new THREE.Color('#47505c');
    const cLobby = new THREE.Color('#9ea7b0');
    const cNightBlue = new THREE.Color('#0c1526');
    const cHemiCold = new THREE.Color('#89a8c9');
    const cHemiWarm = new THREE.Color('#ffe0ab');
    const cHemiCity = new THREE.Color('#98a4b2');
    const cKeyCold = new THREE.Color('#aac8e8');
    const cKeyWarm = new THREE.Color('#ffd888');
    const cKeyCity = new THREE.Color('#c2ccd6');
    const cGroundCold = new THREE.Color('#19202a');
    const cGroundWarm = new THREE.Color('#4a311c');
    const cGroundCity = new THREE.Color('#323942');

    const camPos = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();

    return {
      update: (s: ChapterFrameState) => {
        const p = s.progress;
        const t = s.timeSec;

        // Dynamic cinematic FOV: gentle optical telephoto zoom in Bloque 2 (42° -> 18°)
        const baseFov = s.isPortrait ? 52 : 42;
        const zoomIn =
          THREE.MathUtils.smoothstep(p, 0.678, 0.705) *
          (1 - THREE.MathUtils.smoothstep(p, 0.718, 0.728));
        const sprintWide =
          THREE.MathUtils.smoothstep(p, 0.724, 0.736) *
          (1 - THREE.MathUtils.smoothstep(p, 0.838, 0.85));
        const targetFov = baseFov - zoomIn * (s.isPortrait ? 22 : 24) + sprintWide * 3.5;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }

        // =====================================================================
        // PART 0: PRADERA 35MM DREAM OPENING (0.00 -> 0.036)
        // =====================================================================
        if (p < 0.036) {
          const lt = p / 0.036;
          dreamGroup.visible = true;
          world.root.visible = false;
          act2.root.visible = false;

          const camZ = 1.6 - lt * 2.2;
          grass.update(t, 1.35, camZ);
          womanDream.update(t, 0.45 + lt * 0.45, -13.5);
          womanDream.root.position.x = Math.sin(t * 0.6) * 0.4;
          womanDream.root.position.y = 0;

          bgColor.set('#b8d6ed').lerp(new THREE.Color('#1b2e1a'), THREE.MathUtils.smoothstep(lt, 0.5, 1.0));
          fog.color.copy(bgColor);
          fog.density = 0.01 + Math.pow(lt, 2.2) * 0.16;

          hemiLight.color.set('#a8d6ff');
          hemiLight.groundColor.set('#224b18');
          hemiLight.intensity = 1.05 * (1 - lt * 0.68);
          keyLight.color.set('#ffeab0');
          keyLight.intensity = 2.6 * (1 - lt * 0.8);
          keyLight.position.set(12, 18, 8);
          rimLight.intensity = 0.6;

          const sinkY = THREE.MathUtils.lerp(1.42, 0.14, THREE.MathUtils.smoothstep(lt, 0.18, 0.98));
          camera.position.set(Math.sin(t * 1.4) * 0.08, sinkY, camZ);
          camera.lookAt(womanDream.root.position.x * 0.6, THREE.MathUtils.lerp(1.25, 0.18, lt), -13.5);

          povArms.setWearingCoat(false);
          povArms.root.visible = true;
          povArms.update(camera, t, THREE.MathUtils.lerp(0.45, 0.95, lt), t * 2.1);
          return;
        }

        dreamGroup.visible = false;
        // CRITICAL: Keep Act 1 world (buildings, bus, people) VISIBLE all the way until elevator coda (p < 0.938)!
        // ZERO sudden popping or disappearing commuters at 1:34!
        world.root.visible = p < 0.938;
        // Show Act 2 city grid as soon as protagonist steps outdoors so the horizon stays continuous!
        act2.root.visible = p >= 0.245;

        // Lighting blends across entire 150s arc
        const kitchenBlend = THREE.MathUtils.smoothstep(p, 0.135, 0.18);
        const cityBlend = THREE.MathUtils.smoothstep(p, 0.248, 0.28);
        const shelterShadow =
          THREE.MathUtils.smoothstep(p, 0.335, 0.365) *
          (1 - THREE.MathUtils.smoothstep(p, 0.395, 0.43));
        const colorBurstT =
          THREE.MathUtils.smoothstep(p, 0.682, 0.702) *
          (1 - THREE.MathUtils.smoothstep(p, 0.718, 0.732));
        const lobbyBlend = THREE.MathUtils.smoothstep(p, 0.924, 0.942);
        const moonFadeT = THREE.MathUtils.smoothstep(p, 0.964, 0.988);

        bgColor
          .copy(cColdBed)
          .lerp(cWarmKit, kitchenBlend)
          .lerp(cSlateCity, cityBlend)
          .lerp(cShelter, shelterShadow * 0.52)
          .lerp(cColorBurstSky, colorBurstT * 0.85)
          .lerp(cLobby, lobbyBlend * (1 - moonFadeT))
          .lerp(cNightBlue, moonFadeT);
        fog.color.copy(bgColor);
        fog.density =
          THREE.MathUtils.lerp(
            THREE.MathUtils.lerp(0.052, 0.03, kitchenBlend),
            0.012,
            cityBlend
          ) *
          (1 - colorBurstT * 0.35) *
          (1 - lobbyBlend * 0.45) +
          moonFadeT * 0.004;

        hemiLight.color
          .copy(cHemiCold)
          .lerp(cHemiWarm, kitchenBlend)
          .lerp(cHemiCity, cityBlend)
          .lerp(new THREE.Color('#c8e4ff'), colorBurstT)
          .lerp(new THREE.Color('#6b88b8'), moonFadeT);
        hemiLight.groundColor.copy(cGroundCold).lerp(cGroundWarm, kitchenBlend).lerp(cGroundCity, cityBlend);
        hemiLight.intensity =
          THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.76, 1.05, kitchenBlend), 0.98, cityBlend) *
          (1 - shelterShadow * 0.28) *
          (1 + colorBurstT * 0.28) *
          (1 - moonFadeT * 0.68);

        keyLight.color
          .copy(cKeyCold)
          .lerp(cKeyWarm, kitchenBlend)
          .lerp(cKeyCity, cityBlend)
          .lerp(new THREE.Color('#f5e8cf'), colorBurstT * 0.5);
        keyLight.intensity =
          THREE.MathUtils.lerp(THREE.MathUtils.lerp(1.4, 2.85, kitchenBlend), 1.65, cityBlend) *
          (1 + colorBurstT * 0.1) *
          (1 - moonFadeT * 0.72);
        keyLight.position.set(
          THREE.MathUtils.lerp(THREE.MathUtils.lerp(-4, 5.5, kitchenBlend), -8, cityBlend),
          THREE.MathUtils.lerp(THREE.MathUtils.lerp(2.4, 3.8, kitchenBlend), 28, cityBlend),
          THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.8, -14.2, kitchenBlend), -24, cityBlend)
        );
        rimLight.intensity = THREE.MathUtils.lerp(0.32, 0.62, kitchenBlend) * (1 - cityBlend * 0.45);

        // Act 1 interactive props:
        // - Hot coffee mug transfers physically into hand at p = 0.186 -> 0.207; ONE small careful sip (stays nearly full!)
        const holdingMug = p >= 0.186 && p <= 0.207;
        const coffeeLevel = 1.0 - THREE.MathUtils.smoothstep(p, 0.193, 0.203) * 0.14;
        const cupGrabT =
          THREE.MathUtils.smoothstep(p, 0.184, 0.194) *
          (1 - THREE.MathUtils.smoothstep(p, 0.206, 0.214));

        // - Coat stays solidly on hook until hand touches it (0.232), pulls straight down beside hook (never flying!)
        const coatGrabT = THREE.MathUtils.smoothstep(p, 0.228, 0.244);

        // - Door push hand reaches FIRST (0.242 -> 0.249), door swings open AFTER contact (0.249 -> 0.260)!
        const doorOpenT = THREE.MathUtils.smoothstep(p, 0.249, 0.26);

        const arriveT = THREE.MathUtils.smoothstep(p, 0.335, 0.394);
        const departT = THREE.MathUtils.smoothstep(p, 0.5, 0.585);
        const busX =
          p < 0.5
            ? THREE.MathUtils.lerp(36, -18.5, arriveT)
            : THREE.MathUtils.lerp(-18.5, -46.5, departT);

        const busDoorOpen = Math.max(
          THREE.MathUtils.smoothstep(p, 0.394, 0.408) *
            (1 - THREE.MathUtils.smoothstep(p, 0.478, 0.492)),
          THREE.MathUtils.smoothstep(p, 0.582, 0.596)
        );
        const waveOutT = THREE.MathUtils.clamp((p - 0.398) / 0.022, 0, 1);
        const surgeInT = THREE.MathUtils.clamp((p - 0.412) / 0.026, 0, 1);
        const isMoving = p >= 0.495 && p < 0.585;

        world.update(
          t,
          !holdingMug,
          coffeeLevel,
          coatGrabT,
          doorOpenT,
          busX,
          busDoorOpen,
          waveOutT,
          surgeInT,
          isMoving ? 1.0 : 0.3,
          isMoving ? 1.15 : 0.25
        );

        // Ordinary real human woman following sidewalks & Crosswalk 2 ahead through the dense crowd!
        const cityWomanVisible = p >= 0.672 && p <= 0.84;
        let cityWomanX = -92;
        let cityWomanZ = -44.2;
        let cityWomanYaw = -Math.PI / 2;
        if (p < 0.722) {
          const wt = THREE.MathUtils.smoothstep(p, 0.672, 0.722);
          cityWomanX = THREE.MathUtils.lerp(-92, -97.5, wt);
          cityWomanZ = -44.2;
          cityWomanYaw = -Math.PI / 2;
        } else if (p < 0.768) {
          const wt = THREE.MathUtils.smoothstep(p, 0.722, 0.768);
          cityWomanX = THREE.MathUtils.lerp(-97.5, -104, wt);
          cityWomanZ = -44.2;
          cityWomanYaw = -Math.PI / 2;
        } else if (p < 0.798) {
          const wt = THREE.MathUtils.smoothstep(p, 0.768, 0.798);
          cityWomanX = -104;
          cityWomanZ = THREE.MathUtils.lerp(-44.2, -24.7, wt);
          cityWomanYaw = 0; // walking South across Crosswalk 2
        } else {
          const wt = THREE.MathUtils.smoothstep(p, 0.798, 0.84);
          cityWomanX = THREE.MathUtils.lerp(-104, -142, wt);
          cityWomanZ = THREE.MathUtils.lerp(-24.7, -24.7, wt);
          cityWomanYaw = -Math.PI / 2;
        }
        const cityWomanPos = {
          x: cityWomanX,
          z: cityWomanZ,
          yaw: cityWomanYaw,
          walkAmp: p < 0.722 ? 0.62 : 0.92,
        };
        const nearMissT = THREE.MathUtils.clamp((p - 0.772) / 0.036, 0, 1);
        const revolvingSpinT = THREE.MathUtils.clamp((p - 0.92) / 0.02, 0, 1);
        const managerScoldT = THREE.MathUtils.clamp((p - 0.942) / 0.022, 0, 1);
        const officeCycleT = Math.max(0, (p - 0.938) / 0.062);
        act2.update(
          t,
          cityWomanVisible,
          cityWomanPos,
          nearMissT,
          revolvingSpinT,
          managerScoldT,
          officeCycleT,
          moonFadeT
        );

        const breathY = Math.sin(t * 1.1) * 0.008;
        let walkRoll = 0;

        // =====================================================================
        // ACT 1 CAMERA CHOREOGRAPHY (0.036 -> 0.595)
        // =====================================================================
        if (p < 0.115) {
          // SLOW groggy 6:30 AM waking (~11.8s)
          const lt = (p - 0.036) / 0.079;
          const sitUp = THREE.MathUtils.smoothstep(lt, 0.08, 0.28);
          const toWin = THREE.MathUtils.smoothstep(lt, 0.72, 0.96);
          camPos.set(
            THREE.MathUtils.lerp(0, -1.45, toWin),
            THREE.MathUtils.lerp(0.72, 1.18, sitUp) + THREE.MathUtils.lerp(0, 0.32, toWin) + breathY,
            THREE.MathUtils.lerp(0.75, 0.3, sitUp) + THREE.MathUtils.lerp(0, -0.92, toWin)
          );
          const lookHands = THREE.MathUtils.smoothstep(lt, 0.12, 0.28);
          const leaveHands = THREE.MathUtils.smoothstep(lt, 0.48, 0.6);
          const lookRight = THREE.MathUtils.smoothstep(lt, 0.5, 0.64) * (1 - THREE.MathUtils.smoothstep(lt, 0.68, 0.84));
          const lookLeft = THREE.MathUtils.smoothstep(lt, 0.72, 0.95);
          lookTarget.set(
            lookRight * 1.95 - lookLeft * 5.8,
            THREE.MathUtils.lerp(THREE.MathUtils.lerp(2.42, 0.88, lookHands), 1.24, leaveHands) - lookLeft * 0.42,
            THREE.MathUtils.lerp(-1.55, -0.75, lookLeft)
          );
        } else if (p < 0.155) {
          const lt = (p - 0.115) / 0.04;
          const alignDoor = THREE.MathUtils.smoothstep(lt, 0, 0.24);
          const stepPhase = lt * Math.PI * 8;
          const stumbleFade = THREE.MathUtils.smoothstep(lt, 0.14, 0.32) * (1 - THREE.MathUtils.smoothstep(lt, 0.85, 1));
          camPos.set(
            THREE.MathUtils.lerp(-1.45, 0, alignDoor) + Math.sin(stepPhase * 0.5) * 0.085 * stumbleFade,
            THREE.MathUtils.lerp(1.5, 1.54, alignDoor) + Math.abs(Math.sin(stepPhase * 0.5)) * 0.032 * stumbleFade + breathY,
            THREE.MathUtils.lerp(-0.62, -11.4, THREE.MathUtils.smoothstep(lt, 0.04, 1))
          );
          lookTarget.set(
            THREE.MathUtils.lerp(-5.8, Math.sin(stepPhase * 0.25) * 0.12 * stumbleFade, alignDoor),
            THREE.MathUtils.lerp(0.82, 1.12, alignDoor),
            THREE.MathUtils.lerp(-0.75, camPos.z - 5.2, alignDoor)
          );
          walkRoll = Math.sin(stepPhase * 0.5) * 0.016 * stumbleFade;
        } else if (p < 0.215) {
          const lt = (p - 0.155) / 0.06;
          const approach = THREE.MathUtils.smoothstep(lt, 0, 0.38);
          camPos.set(0, 1.54 + breathY - cupGrabT * 0.025, THREE.MathUtils.lerp(-11.4, -13.12, approach));
          const glanceMother = THREE.MathUtils.smoothstep(lt, 0.05, 0.18) * (1 - THREE.MathUtils.smoothstep(lt, 0.28, 0.42));
          lookTarget.set(
            -0.06 - glanceMother * 1.9,
            THREE.MathUtils.lerp(1.12, 0.96, approach) + glanceMother * 0.32 + cupGrabT * 0.18,
            THREE.MathUtils.lerp(-16.6, -13.95, THREE.MathUtils.smoothstep(lt, 0, 0.25))
          );
        } else if (p < 0.262) {
          // Walk into foyer -> step close beside coat rack (0.56, -20.52) -> reach & pull coat -> step to front door -> push open FIRST!
          const lt = (p - 0.215) / 0.047;
          const stepRight = THREE.MathUtils.smoothstep(lt, 0, 0.26);
          const walkFoyer = THREE.MathUtils.smoothstep(lt, 0.08, 0.94);
          const turnOut = THREE.MathUtils.smoothstep(lt, 0, 0.26);
          const stepPhase = lt * Math.PI * 6;
          const walkAmp = 1 - THREE.MathUtils.smoothstep(lt, 0.85, 1);
          const leanCoat = THREE.MathUtils.smoothstep(lt, 0.24, 0.42) * (1 - THREE.MathUtils.smoothstep(lt, 0.56, 0.72));
          camPos.set(
            THREE.MathUtils.lerp(0, 0.9, stepRight) - leanCoat * 0.34,
            1.55 + Math.abs(Math.sin(stepPhase * 0.5)) * 0.02 * walkAmp + breathY,
            THREE.MathUtils.lerp(-13.12, -21.58, walkFoyer)
          );
          const lookCoat = THREE.MathUtils.smoothstep(lt, 0.22, 0.4) * (1 - THREE.MathUtils.smoothstep(lt, 0.56, 0.7));
          lookTarget.set(
            THREE.MathUtils.lerp(-0.06, 0.9 - lookCoat * 0.95, turnOut),
            THREE.MathUtils.lerp(0.96, 1.44 - lookCoat * 0.1, turnOut),
            THREE.MathUtils.lerp(-13.95, -26.5, turnOut)
          );
          walkRoll = Math.sin(stepPhase * 0.5) * 0.01 * walkAmp;
        } else if (p < 0.305) {
          const lt = (p - 0.262) / 0.043;
          const stepOut = THREE.MathUtils.smoothstep(lt, 0, 0.24);
          const turnLeft = THREE.MathUtils.smoothstep(lt, 0.18, 0.44);
          const hurryWalk = THREE.MathUtils.smoothstep(lt, 0.22, 1.0);
          const stepPhase = lt * Math.PI * 14;
          const weaveZ = Math.sin(lt * Math.PI * 3.5) * 0.28 * turnLeft;
          camPos.set(
            THREE.MathUtils.lerp(0.9, -13.5, hurryWalk),
            1.56 + Math.abs(Math.sin(stepPhase * 0.5)) * 0.042 + breathY,
            THREE.MathUtils.lerp(-21.58, -24.7, stepOut) + weaveZ
          );
          lookTarget.set(
            THREE.MathUtils.lerp(0.9, camPos.x - 16, turnLeft),
            1.52,
            THREE.MathUtils.lerp(-26.5, -25.4 + weaveZ * 0.4, turnLeft)
          );
          walkRoll = Math.sin(stepPhase * 0.5) * 0.016 * turnLeft;
        } else if (p < 0.335) {
          const lt = (p - 0.305) / 0.03;
          const tiltUp = THREE.MathUtils.smoothstep(lt, 0.08, 0.44) * (1 - THREE.MathUtils.smoothstep(lt, 0.72, 0.96));
          camPos.set(THREE.MathUtils.lerp(-13.5, -16.8, lt), 1.56 + breathY, -24.7);
          lookTarget.set(
            THREE.MathUtils.lerp(camPos.x - 16, -38, tiltUp),
            THREE.MathUtils.lerp(1.52, 18.0, tiltUp),
            THREE.MathUtils.lerp(-25.4, -66, tiltUp)
          );
        } else if (p < 0.395) {
          const lt = (p - 0.335) / 0.06;
          const enterShelter = THREE.MathUtils.smoothstep(lt, 0, 0.24);
          const glanceBus = THREE.MathUtils.smoothstep(lt, 0.2, 0.65);
          const shift = Math.sin(t * 1.1) * 0.05 * enterShelter;
          camPos.set(
            THREE.MathUtils.lerp(-16.8, -18.5, enterShelter) + shift,
            1.55 + breathY,
            THREE.MathUtils.lerp(-24.7, -26.05, enterShelter)
          );
          lookTarget.set(
            THREE.MathUtils.lerp(camPos.x - 16, Math.max(-14, busX - 5), glanceBus),
            THREE.MathUtils.lerp(1.52, 1.42, glanceBus),
            THREE.MathUtils.lerp(-25.4, -28.8, glanceBus)
          );
        } else if (p < 0.44) {
          // NATURAL FORWARD BOARDING: turn cleanly toward open doorway (-22.6, -28.8), walk forward up steps into aisle!
          const lt = (p - 0.395) / 0.045;
          const turnToDoor = THREE.MathUtils.smoothstep(lt, 0.0, 0.28);
          const walkToDoor = THREE.MathUtils.smoothstep(lt, 0.16, 0.56);
          const stepUp = THREE.MathUtils.smoothstep(lt, 0.52, 1.0);
          const lookInsideAisle = THREE.MathUtils.smoothstep(lt, 0.62, 1.0);
          const jostleX = Math.sin(t * 11) * 0.05 * stepUp;
          const jostleY = Math.abs(Math.sin(t * 9)) * 0.038 * stepUp;

          camPos.set(
            THREE.MathUtils.lerp(-18.5, -22.6, walkToDoor) + jostleX,
            THREE.MathUtils.lerp(1.55, 2.08, stepUp) + jostleY + breathY,
            THREE.MathUtils.lerp(-26.05, -28.8, stepUp)
          );
          lookTarget.set(
            THREE.MathUtils.lerp(THREE.MathUtils.lerp(-14.0, -22.6, turnToDoor), -17.8, lookInsideAisle),
            THREE.MathUtils.lerp(1.48, 1.96, stepUp),
            THREE.MathUtils.lerp(-28.8, -29.2, 1 - lookInsideAisle)
          );
          walkRoll = Math.sin(t * 7.2) * 0.018 * stepUp;
        } else if (p < 0.495) {
          const lt = (p - 0.44) / 0.055;
          const aisleT = THREE.MathUtils.smoothstep(lt, 0.0, 0.56);
          const sitT = THREE.MathUtils.smoothstep(lt, 0.56, 0.96);
          const localX = THREE.MathUtils.lerp(-4.1, 0.2, aisleT);
          const localZ = THREE.MathUtils.lerp(0.0, -1.02, sitT);
          const localY = THREE.MathUtils.lerp(2.08, 1.78, sitT);
          camPos.set(busX + localX, localY + breathY + Math.abs(Math.sin(lt * Math.PI * 6)) * 0.022 * (1 - sitT), -28.8 + localZ);
          const lookRightOut = THREE.MathUtils.smoothstep(lt, 0.72, 1.0);
          lookTarget.set(
            busX + localX + THREE.MathUtils.lerp(4.5, 0.0, lookRightOut),
            THREE.MathUtils.lerp(1.94, 2.02, sitT),
            THREE.MathUtils.lerp(-28.8, -54.0, lookRightOut)
          );
          walkRoll = Math.sin(lt * Math.PI * 6) * 0.014 * (1 - sitT);
        } else if (p < 0.585) {
          // Moving bus ride looking squarely through panoramic bay at upgraded Roman-numeral clock tower!
          const lt = (p - 0.495) / 0.09;
          const jolt = lt < 0.08 ? Math.sin(lt * 95) * 0.042 * (1 - lt / 0.08) : 0;
          camPos.set(busX + 0.2, 1.78 + breathY + Math.sin(t * 42) * 0.007, -29.82 + Math.cos(t * 36) * 0.005);
          const spotClock = THREE.MathUtils.smoothstep(lt, 0.14, 0.58);
          lookTarget.set(
            THREE.MathUtils.lerp(busX + 0.2, -38, spotClock),
            THREE.MathUtils.lerp(2.02, 15.2, spotClock) + jolt * 3.0,
            THREE.MathUtils.lerp(-54, -66, spotClock)
          );
          walkRoll = jolt * 0.35 + Math.sin(t * 2.1) * 0.005;
        }
        // =====================================================================
        // BLOQUE 1: UNMISTAKABLY FLUID BUS EXIT DOWN STEPS + BLOCK 1 (0.585 -> 0.676)
        // =====================================================================
        else if (p < 0.676) {
          const lt = (p - 0.585) / 0.091;
          if (lt < 0.44) {
            // Stand up from blue window seat -> walk clearly down aisle -> turn +Z into OPEN folding doors
            // -> look down across the 3 ribbed metal steps & step cleanly onto the sidewalk!
            const et = lt / 0.44;
            const standT = THREE.MathUtils.smoothstep(et, 0.0, 0.2);
            const turnAisleT = THREE.MathUtils.smoothstep(et, 0.0, 0.2);
            const aisleOutT = THREE.MathUtils.smoothstep(et, 0.16, 0.56);
            const turnDoorT = THREE.MathUtils.smoothstep(et, 0.5, 0.68);
            const stepDownT = THREE.MathUtils.smoothstep(et, 0.64, 0.94);
            const turnWestT = THREE.MathUtils.smoothstep(et, 0.86, 1.0);

            const localX = THREE.MathUtils.lerp(0.2, -4.1, aisleOutT);
            const localZ = THREE.MathUtils.lerp(-1.02, 0.0, standT) + stepDownT * 4.1;
            const localY = THREE.MathUtils.lerp(
              THREE.MathUtils.lerp(1.78, 2.08, standT),
              1.56,
              stepDownT
            );
            const jostle = Math.abs(Math.sin(t * 7.8)) * 0.022 * (aisleOutT * (1 - turnWestT * 0.5));
            camPos.set(busX + localX, localY + jostle + breathY, -28.8 + localZ);

            // Look down gently at the 3 metal stairs while descending so the viewer literally feels stepping off!
            const downStepsDip = Math.sin(THREE.MathUtils.clamp((et - 0.58) / 0.34, 0, 1) * Math.PI);
            const lookAx = THREE.MathUtils.lerp(busX + localX - 5.2, busX + localX, turnDoorT);
            const lookAz = THREE.MathUtils.lerp(-28.8, -22.2, turnDoorT);
            const lookBx = THREE.MathUtils.lerp(lookAx, -70, turnWestT);
            const lookBz = THREE.MathUtils.lerp(lookAz, -24.7, turnWestT);
            const lookBy = THREE.MathUtils.lerp(1.94, 1.52, stepDownT) - downStepsDip * 0.58;

            lookTarget.set(
              THREE.MathUtils.lerp(-38, lookBx, turnAisleT),
              THREE.MathUtils.lerp(15.2, lookBy, turnAisleT),
              THREE.MathUtils.lerp(-66, lookBz, turnAisleT)
            );
            walkRoll = Math.sin(t * 6.2) * 0.015 * aisleOutT;
          } else {
            // Walk one full bleak concrete block west (-50.6 -> -70) -> turn smoothly RIGHT (-Z) -> step onto Crosswalk 1
            const wt = (lt - 0.44) / 0.56;
            const walkBlock = THREE.MathUtils.smoothstep(wt, 0.0, 0.58);
            const turnRight = THREE.MathUtils.smoothstep(wt, 0.54, 0.76);
            const stepCross = THREE.MathUtils.smoothstep(wt, 0.72, 1.0);
            const stepPhase = wt * Math.PI * 12;
            camPos.set(
              THREE.MathUtils.lerp(-50.6, -70, walkBlock),
              1.56 + Math.abs(Math.sin(stepPhase * 0.5)) * 0.028 + breathY,
              THREE.MathUtils.lerp(-24.7, -34.8, stepCross)
            );
            lookTarget.set(
              THREE.MathUtils.lerp(-84, -70, turnRight),
              1.52,
              THREE.MathUtils.lerp(-24.7, -64.0, turnRight)
            );
            walkRoll = Math.sin(stepPhase * 0.5) * 0.012;
          }
        }
        // =====================================================================
        // BLOQUE 2: SUBTLE HUMAN SIGHTING & OPTICAL ZOOM (0.676 -> 0.722)
        // =====================================================================
        else if (p < 0.722) {
          const lt = (p - 0.676) / 0.046;
          const snapLeft = THREE.MathUtils.smoothstep(lt, 0.0, 0.24);
          camPos.set(-70, 1.56 + breathY * 0.4, -34.8);
          lookTarget.set(
            THREE.MathUtils.lerp(-70, cityWomanX, snapLeft),
            THREE.MathUtils.lerp(1.52, 1.44, snapLeft),
            THREE.MathUtils.lerp(-64.0, -44.2, snapLeft)
          );
        }
        // =====================================================================
        // BLOQUE 3: REAL MULTI-BLOCK SIDEWALK & CROSSWALK CHASE (0.722 -> 0.842)
        //   Crosswalk 1 north -> North Block 1 -> Crosswalk 2 south (near-miss sedan!) -> South Block 2
        // =====================================================================
        else if (p < 0.842) {
          const lt = (p - 0.722) / 0.12;
          const shakeY = Math.abs(Math.sin(t * 15.5)) * 0.064;
          const weave = Math.sin(t * 3.8) * 0.28;
          if (lt < 0.16) {
            // Finish Crosswalk 1 north (-70, z: -34.8 -> -44.2)
            const u = lt / 0.16;
            camPos.set(-70, 1.56 + shakeY + breathY, THREE.MathUtils.lerp(-34.8, -44.2, u));
            lookTarget.set(THREE.MathUtils.lerp(cityWomanX, -98, u), 1.48, -44.2);
          } else if (lt < 0.46) {
            // Hurry west along crowded North Block 1 (-70 -> -104, z = -44.2) past umbrellas blocking her!
            const u = (lt - 0.16) / 0.3;
            const px = THREE.MathUtils.lerp(-70, -104, u);
            const turnSouth = THREE.MathUtils.smoothstep(u, 0.82, 1.0);
            camPos.set(px, 1.56 + shakeY + breathY, -44.2 + weave * 0.55);
            lookTarget.set(
              THREE.MathUtils.lerp(px - 18, -104, turnSouth),
              1.46 + Math.sin(t * 14) * 0.06,
              THREE.MathUtils.lerp(-44.2, -24.7, turnSouth)
            );
          } else if (lt < 0.66) {
            // Cross Crosswalk 2 south (-104, z: -44.2 -> -24.7) — braking sedan near-miss!
            const u = (lt - 0.46) / 0.2;
            const dodgeBump = Math.sin(THREE.MathUtils.clamp((p - 0.785) / 0.022, 0, 1) * Math.PI);
            const pz = THREE.MathUtils.lerp(-44.2, -24.7, u);
            const turnWest = THREE.MathUtils.smoothstep(u, 0.8, 1.0);
            camPos.set(-104 - dodgeBump * 0.85, 1.56 + shakeY + breathY, pz);
            lookTarget.set(
              THREE.MathUtils.lerp(-104 - dodgeBump * 6, -138, turnWest),
              1.48,
              THREE.MathUtils.lerp(-20, -24.7, turnWest)
            );
            walkRoll = Math.sin(t * 8.2) * 0.028 + dodgeBump * 0.14;
          } else {
            // Hurry west down South Block 2 (-104 -> -136, z = -24.7), scanning anxiously through dense umbrella crowd!
            const u = (lt - 0.66) / 0.34;
            const px = THREE.MathUtils.lerp(-104, -136, THREE.MathUtils.smoothstep(u, 0, 0.94));
            const scanLost = THREE.MathUtils.smoothstep(u, 0.78, 1.0) * Math.sin((u - 0.78) * Math.PI * 6) * 14;
            camPos.set(px, 1.56 + shakeY + breathY, -24.7 + weave * 0.65);
            lookTarget.set(px - 18, 1.46 + Math.sin(t * 14) * 0.06, -24.7 + scanLost);
          }
          if (lt < 0.46 || lt >= 0.66) {
            walkRoll = Math.sin(t * 8.0) * 0.026;
          }
        }
        // =====================================================================
        // BLOQUE 4: STOP, SIGH, TRUE 180° RETRACED WALK BACK & MONOLITH (0.842 -> 0.938)
        //   South Block 2 (-136 -> -104) -> Crosswalk 2 north -> North Block 1 (-104 -> -70) -> Plaza & Lobby!
        // =====================================================================
        else if (p < 0.938) {
          const lt = (p - 0.842) / 0.096;
          const stepBob = Math.abs(Math.sin(t * 3.8)) * 0.015;
          if (lt < 0.22) {
            // Abrupt exhausted stop at Intersection C (-136, -24.7), heavy sigh dip, turn 180° east!
            const sighDip = Math.sin(THREE.MathUtils.clamp(lt / 0.14, 0, 1) * Math.PI);
            const turn180 = THREE.MathUtils.smoothstep(lt, 0.12, 0.22);
            camPos.set(-136, 1.54 - sighDip * 0.18 + breathY, -24.7);
            lookTarget.set(THREE.MathUtils.lerp(-154, -118, turn180), 1.48 - sighDip * 0.45, -24.7);
          } else if (lt < 0.44) {
            // Retrace South Block 2 east (-136 -> -104, z = -24.7) defeated against rushing crowd
            const u = (lt - 0.22) / 0.22;
            const px = THREE.MathUtils.lerp(-136, -104, u);
            const turnN = THREE.MathUtils.smoothstep(u, 0.82, 1.0);
            camPos.set(px, 1.52 + stepBob + breathY, -24.7);
            lookTarget.set(
              THREE.MathUtils.lerp(px + 16, -104, turnN),
              1.38,
              THREE.MathUtils.lerp(-24.7, -44.2, turnN)
            );
          } else if (lt < 0.58) {
            // Retrace Crosswalk 2 north (-104, z: -24.7 -> -44.2) back to north sidewalk
            const u = (lt - 0.44) / 0.14;
            const pz = THREE.MathUtils.lerp(-24.7, -44.2, u);
            const turnE = THREE.MathUtils.smoothstep(u, 0.8, 1.0);
            camPos.set(-104, 1.52 + stepBob + breathY, pz);
            lookTarget.set(
              THREE.MathUtils.lerp(-104, -84, turnE),
              1.38,
              THREE.MathUtils.lerp(-52, -44.2, turnE)
            );
          } else if (lt < 0.78) {
            // Retrace North Block 1 east (-104 -> -70, z = -44.2) back to the EXACT corner where he first saw her!
            const u = (lt - 0.58) / 0.2;
            const px = THREE.MathUtils.lerp(-104, ACT2_MONOLITH_X, u);
            const turnMon = THREE.MathUtils.smoothstep(u, 0.8, 1.0);
            camPos.set(px, 1.52 + stepBob + breathY, -44.2);
            lookTarget.set(
              THREE.MathUtils.lerp(px + 16, ACT2_MONOLITH_X, turnMon),
              THREE.MathUtils.lerp(1.38, 1.54, turnMon),
              THREE.MathUtils.lerp(-44.2, -82.0, turnMon)
            );
          } else {
            // Walk north across plaza into monolith revolving glass doors -> sterile lobby!
            const u = (lt - 0.78) / 0.22;
            camPos.set(
              ACT2_MONOLITH_X,
              1.54 + stepBob * 0.7 + breathY,
              THREE.MathUtils.lerp(-44.2, -71.5, u)
            );
            lookTarget.set(ACT2_MONOLITH_X, 1.52, -82.0);
          }
        }
        // =====================================================================
        // CODA: TOP-FLOOR MONOLITH OFFICE -> NIGHT DIMS -> FULL MOON (0.938 -> 1.00)
        // =====================================================================
        else {
          const offY = 82;
          const lt = (p - 0.938) / 0.062;
          if (lt < 0.36) {
            camPos.set(ACT2_MONOLITH_X, offY + 1.56 + breathY, -43.2);
            lookTarget.set(ACT2_MONOLITH_X + 0.85, offY + 1.56, -45.5);
          } else {
            const driftT = (lt - 0.36) / 0.64;
            const glide = THREE.MathUtils.smoothstep(driftT, 0.0, 0.62);
            const lookMoon = THREE.MathUtils.smoothstep(driftT, 0.28, 0.72);
            camPos.set(ACT2_MONOLITH_X, offY + 1.56 + breathY, THREE.MathUtils.lerp(-43.2, -70.6, glide));
            lookTarget.set(
              ACT2_MONOLITH_X,
              offY + THREE.MathUtils.lerp(1.44, 13.5, lookMoon),
              THREE.MathUtils.lerp(-64.2, -148, lookMoon)
            );
          }
        }

        camera.position.copy(camPos);
        camera.lookAt(lookTarget);
        camera.rotation.z += walkRoll;

        // Swap sleeve material once protagonist physically puts on the dark wool coat!
        povArms.setWearingCoat(p >= 0.242);

        // Grounded first-person arm poses
        const inspectLift = THREE.MathUtils.smoothstep(p, 0.058, 0.072) * (1 - THREE.MathUtils.smoothstep(p, 0.088, 0.098));
        const coffeeWindow = p >= 0.18 && p <= 0.214;
        const foyerWindow = p >= 0.228 && p <= 0.262;
        const chaseWindow = p >= 0.722 && p <= 0.84;
        const revDoorPush = p >= 0.918 && p <= 0.935;

        if (inspectLift > 0.015) {
          povArms.root.visible = true;
          povArms.updateInspect(camera, t, inspectLift, THREE.MathUtils.clamp((p - 0.064) / 0.028, 0, 1));
        } else if (coffeeWindow) {
          const rT = THREE.MathUtils.smoothstep(p, 0.18, 0.19) * (1 - THREE.MathUtils.smoothstep(p, 0.205, 0.214));
          const sT = THREE.MathUtils.smoothstep(p, 0.19, 0.199) * (1 - THREE.MathUtils.smoothstep(p, 0.202, 0.21));
          povArms.updateCoffeeReach(camera, t, rT, sT, holdingMug, coffeeLevel);
        } else if (foyerWindow) {
          const reachCoat = THREE.MathUtils.smoothstep(p, 0.228, 0.236) * (1 - THREE.MathUtils.smoothstep(p, 0.236, 0.239));
          const putOn = THREE.MathUtils.smoothstep(p, 0.237, 0.241) * (1 - THREE.MathUtils.smoothstep(p, 0.241, 0.244));
          const pushDoor = THREE.MathUtils.smoothstep(p, 0.242, 0.249) * (1 - THREE.MathUtils.smoothstep(p, 0.256, 0.262));
          povArms.updateCoatAndDoor(camera, t, reachCoat, putOn, pushDoor);
        } else if (chaseWindow) {
          const cInt =
            THREE.MathUtils.smoothstep(p, 0.722, 0.736) *
            (1 - THREE.MathUtils.smoothstep(p, 0.828, 0.84));
          const pushOut = THREE.MathUtils.smoothstep(p, 0.735, 0.752) * (1 - THREE.MathUtils.smoothstep(p, 0.82, 0.836));
          povArms.updateChaseArms(camera, t, cInt, pushOut);
        } else if (revDoorPush) {
          const pd = THREE.MathUtils.smoothstep(p, 0.918, 0.925) * (1 - THREE.MathUtils.smoothstep(p, 0.93, 0.935));
          povArms.updateCoatAndDoor(camera, t, 0, 0, pd);
        } else {
          povArms.root.visible = false;
        }
      },
      dispose: () => {
        sky.dispose();
        grass.dispose();
        womanDream.dispose();
        world.dispose();
        act2.dispose();
      },
    };
  }, []);

  const frameState: ChapterFrameState = useMemo(
    () => ({ progress, timeSec, isPortrait }),
    [progress, timeSec, isPortrait]
  );

  return (
    <AbsoluteFill style={{ backgroundColor: '#0c121b', overflow: 'hidden' }}>
      <AbsoluteFill
        style={{
          filter: `${colorGrade}${wakeBlurPx > 0.2 ? ` blur(${wakeBlurPx.toFixed(1)}px)` : ''}`,
        }}
      >
        <RemotionThreeCanvas
          width={width}
          height={height}
          backgroundColor="#0c121b"
          state={frameState}
          buildScene={buildScene}
          cameraFar={380}
          cameraFov={isPortrait ? 52 : 42}
          toneMappingExposure={1.06}
          manageBackgroundFog={false}
        />
      </AbsoluteFill>

      {/* Subtle 35mm optical vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse 80% 74% at 50% 48%, rgba(0,0,0,0) 58%, rgba(6,8,12,0.34) 100%)',
        }}
      />

      {/* Brief bright car headlight flash when sedan swerves inches away in Bloque 3 */}
      {headlightFlash > 0.005 && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            backgroundColor: '#fff6da',
            opacity: headlightFlash,
          }}
        />
      )}

      {/* Smooth match-cut / elevator fade overlay */}
      {cutOverlayOpacity > 0.005 && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            backgroundColor: '#05070a',
            opacity: Math.min(1, cutOverlayOpacity),
          }}
        />
      )}

      <OverlayGrid
        showGuides={showGuides}
        showGrain={showGrain}
        palette={{ ...palette, isLight: false }}
      />
    </AbsoluteFill>
  );
};
