import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { disposeObjectHierarchy } from './proceduralTextures';

export interface ThreeSceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  maxAnisotropy: number;
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
}

export interface ThreeSceneController<TState> {
  update: (state: TState) => void;
  dispose?: () => void;
}

interface RemotionThreeCanvasProps<TState> {
  width: number;
  height: number;
  backgroundColor: string;
  state: TState;
  buildScene: (ctx: ThreeSceneContext) => ThreeSceneController<TState>;
  cameraFar?: number;
  cameraFov?: number;
  toneMappingExposure?: number;
  manageBackgroundFog?: boolean;
}

let cachedSoftwareGl: boolean | null = null;

function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export function RemotionThreeCanvas<TState>({
  width,
  height,
  backgroundColor,
  state,
  buildScene,
  cameraFar = 100,
  cameraFov = 36,
  toneMappingExposure = 1.12,
  manageBackgroundFog = true,
}: RemotionThreeCanvasProps<TState>): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const ctxRef = useRef<ThreeSceneContext | null>(null);
  const controllerRef = useRef<ThreeSceneController<TState> | null>(null);
  const latestStateRef = useRef<TState>(state);
  latestStateRef.current = state;

  const buildSceneRef = useRef(buildScene);
  buildSceneRef.current = buildScene;

  const [renderError, setRenderError] = useState<string | null>(null);

  // Initialize Three.js WebGL renderer & studio PBR rig once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    let controller: ThreeSceneController<TState> | null = null;
    let canvas: HTMLCanvasElement | null = null;

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setRenderError('Se perdió el contexto WebGL de la vista previa. Recarga para continuar.');
    };
    const handleContextRestored = () => {
      setRenderError(null);
      if (controllerRef.current && renderer && scene && ctxRef.current) {
        try {
          controllerRef.current.update(latestStateRef.current);
          renderer.render(scene, ctxRef.current.camera);
        } catch (err) {
          console.error('WebGL restore error:', err);
          setRenderError('No se pudo restaurar la escena 3D.');
        }
      }
    };

    try {
      const isSoftwareGl = detectSoftwareWebGL();
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = toneMappingExposure;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      canvas = renderer.domElement;
      canvas.style.position = 'absolute';
      canvas.style.inset = '0';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(canvas);

      canvas.addEventListener('webglcontextlost', handleContextLost, false);
      canvas.addEventListener('webglcontextrestored', handleContextRestored, false);

      scene = new THREE.Scene();
      const bgColor = new THREE.Color(backgroundColor);
      scene.background = bgColor;
      if (manageBackgroundFog) {
        scene.fog = new THREE.FogExp2(bgColor.getHex(), 0.045);
      }

      const camera = new THREE.PerspectiveCamera(
        cameraFov,
        width / Math.max(1, height),
        0.1,
        cameraFar
      );
      camera.position.set(0, 2.2, 8.2);
      camera.lookAt(0, 0, 0);

      // Procedural studio environment map (RoomEnvironment)
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();

      // Warm/Cool 3-point studio lighting rig
      const hemiLight = new THREE.HemisphereLight(0xdce7f8, 0x26201a, 0.85);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.6);
      keyLight.position.set(5.5, 8.0, 6.0);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 26;
      const d = 6;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xaad2ff, 1.15);
      rimLight.position.set(-6.0, 4.0, -5.0);
      scene.add(rimLight);

      const ctx: ThreeSceneContext = {
        scene,
        camera,
        renderer,
        isSoftwareGl,
        maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
        keyLight,
        rimLight,
        hemiLight,
      };
      ctxRef.current = ctx;

      controller = buildSceneRef.current(ctx);
      controllerRef.current = controller;

      // Initial synchronous draw matching current Remotion frame
      controller.update(latestStateRef.current);
      renderer.render(scene, camera);
      setRenderError(null);
    } catch (err) {
      console.error('RemotionThreeCanvas init error:', err);
      setRenderError('No se pudo iniciar la vista previa 3D. Intenta recargar la página.');
    }

    return () => {
      if (canvas) {
        canvas.removeEventListener('webglcontextlost', handleContextLost, false);
        canvas.removeEventListener('webglcontextrestored', handleContextRestored, false);
      }
      controller?.dispose?.();
      if (scene) disposeObjectHierarchy(scene);
      envTarget?.dispose();
      renderer?.dispose();
      if (canvas && canvas.parentNode === container) {
        container.removeChild(canvas);
      }
      ctxRef.current = null;
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resize renderer & camera when Remotion aspect ratio changes
  useEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    try {
      ctx.renderer.setSize(Math.max(1, width), Math.max(1, height), false);
      ctx.camera.aspect = Math.max(1, width) / Math.max(1, height);
      ctx.camera.updateProjectionMatrix();
      if (controllerRef.current) {
        controllerRef.current.update(latestStateRef.current);
        ctx.renderer.render(ctx.scene, ctx.camera);
      }
    } catch (err) {
      console.error('RemotionThreeCanvas resize error:', err);
    }
  }, [width, height]);

  // Synchronously update background, fog, scene transforms, and render for each Remotion frame
  useEffect(() => {
    const ctx = ctxRef.current;
    const controller = controllerRef.current;
    if (!ctx || !controller) return;

    try {
      if (manageBackgroundFog) {
        const bgColor = new THREE.Color(backgroundColor);
        ctx.scene.background = bgColor;
        if (ctx.scene.fog instanceof THREE.FogExp2) {
          ctx.scene.fog.color.copy(bgColor);
        }
      }

      controller.update(state);
      ctx.renderer.render(ctx.scene, ctx.camera);
    } catch (err) {
      console.error('RemotionThreeCanvas frame error:', err);
      setRenderError('Error al renderizar un fotograma 3D.');
    }
  }, [backgroundColor, manageBackgroundFog, state]);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          overflow: 'hidden',
        }}
      />
      {renderError && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(10,12,18,0.92)',
            color: '#e4e4e7',
            fontSize: '14px',
            padding: '24px',
            textAlign: 'center',
          }}
        >
          {renderError}
        </div>
      )}
    </div>
  );
}
