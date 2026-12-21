import * as THREE from 'three';
import {
  createBarkTexture,
  createDressFabricTexture,
  createFoliageClusterTexture,
  createGrassBladeGeometry,
  createHaloSpriteTexture,
  createPollenTexture,
  createRibbonGeometry,
  createSeededRandom,
  createSmilingFaceTexture,
  createTerrainAlbedoTexture,
  createTerrainBumpTexture,
  createWildflowerBlossomTexture,
  groundHeightAt,
} from './meadowProcedural';
import { createContactShadowTexture } from './proceduralTextures';

export const SKY_HORIZON_COLOR = '#cfe6f9';
export const SUN_DIRECTION = new THREE.Vector3(-0.28, 0.34, -0.9).normalize();

/**
 * Injects a delicate Fresnel sunlit rim glow into any MeshStandard/PhysicalMaterial
 * so the woman's silhouette glows faintly with warm sunlight without blowing out highlights.
 */
function attachGoldenRimLight(
  material: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial,
  rimColorHex: string,
  intensity: number,
  power = 3.1
): void {
  const rimCol = new THREE.Color(rimColorHex);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: rimCol };
    shader.uniforms.uRimIntensity = { value: intensity };
    shader.uniforms.uRimPower = { value: power };

    shader.fragmentShader =
      `uniform vec3 uRimColor;\nuniform float uRimIntensity;\nuniform float uRimPower;\n` +
      shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      vec3 rimViewDir = normalize(vViewPosition);
      float rimFresnel = 1.0 - max(dot(normalize(normal), rimViewDir), 0.0);
      float rimMask = pow(clamp(rimFresnel, 0.0, 1.0), uRimPower);
      gl_FragColor.rgb += uRimColor * rimMask * uRimIntensity;
      #include <dithering_fragment>
      `
    );
  };
  material.customProgramCacheKey = () => `golden-rim-${rimColorHex}-${intensity}-${power}`;
}

export interface MeadowSkyAsset {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  dispose: () => void;
}

export function createSkyDome(): MeadowSkyAsset {
  const geo = new THREE.SphereGeometry(360, 48, 32);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSunDir: { value: SUN_DIRECTION.clone() },
      uZenithColor: { value: new THREE.Color('#1959bc') },
      uMidSkyColor: { value: new THREE.Color('#5caae8') },
      uHorizonColor: { value: new THREE.Color(SKY_HORIZON_COLOR) },
      uSunColor: { value: new THREE.Color('#fff4cf') },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uMidSkyColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);

        // Bright, clear blue daytime sky grading cleanly to atmospheric horizon haze
        vec3 col = mix(uHorizonColor, uMidSkyColor, smoothstep(0.0, 0.25, h));
        col = mix(col, uZenithColor, smoothstep(0.22, 0.85, h));

        // Warm Rayleigh/Mie atmospheric glow near sun azimuth
        float sunCos = max(dot(dir, normalize(uSunDir)), 0.0);
        float horizonGlow = pow(sunCos, 2.8) * (1.0 - smoothstep(0.0, 0.48, h));
        col += vec3(0.26, 0.21, 0.13) * horizonGlow * 0.62;

        // Restrained optical Mie aureole & soft solar disc
        float mie = pow(sunCos, 26.0) * 0.32;
        float disc = smoothstep(0.9972, 0.9993, sunCos) * 0.82;
        col += uSunColor * (mie + disc);

        // Very faint, realistic high-altitude cirrus silk wisps (keeps sky predominantly clear blue)
        if (dir.y > 0.04) {
          vec2 skyUv = dir.xz / (dir.y + 0.28) * 1.45 + vec2(uTime * 0.008, -uTime * 0.004);
          float c = noise2(skyUv * 2.1) * 0.6 + noise2(skyUv * 4.7 + 1.3) * 0.4;
          float cirrusMask = smoothstep(0.62, 0.92, c) * smoothstep(0.06, 0.32, h) * (1.0 - smoothstep(0.55, 0.95, h));
          col = mix(col, mix(vec3(0.93, 0.96, 1.0), uSunColor, pow(sunCos, 3.0) * 0.45), cirrusMask * 0.24);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;

  return {
    mesh,
    material,
    dispose: () => {
      geo.dispose();
      material.dispose();
    },
  };
}

export function createMeadowTerrain(maxAnisotropy: number): {
  mesh: THREE.Mesh;
  texture: THREE.CanvasTexture;
  bumpTexture: THREE.CanvasTexture;
} {
  const geo = new THREE.PlaneGeometry(420, 420, 148, 148);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cDeep = new THREE.Color('#27541c');
  const cSun = new THREE.Color('#5a9228');
  const cFar = new THREE.Color('#396c38');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = groundHeightAt(x, z);
    pos.setY(i, y);

    // Subtle organic sun-and-cloud mottling across distant hills
    const sunPatch = Math.sin(x * 0.042 + z * 0.032) * 0.5 + 0.5;
    const hillLift = THREE.MathUtils.clamp((y + 0.8) / 3.0, 0, 1);
    const distFade = THREE.MathUtils.clamp(Math.hypot(x, z + 20) / 150, 0, 1);
    tmp
      .copy(cDeep)
      .lerp(cSun, sunPatch * 0.55 + hillLift * 0.22)
      .lerp(cFar, distFade * 0.52);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const texture = createTerrainAlbedoTexture(maxAnisotropy);
  const bumpTexture = createTerrainBumpTexture(maxAnisotropy);
  const mat = new THREE.MeshStandardMaterial({
    map: texture,
    bumpMap: bumpTexture,
    bumpScale: 0.08,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.28,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return { mesh, texture, bumpTexture };
}

export interface GrassSystemAsset {
  fieldMesh: THREE.InstancedMesh;
  foregroundMesh: THREE.InstancedMesh;
  update: (time: number, windStrength: number, camZ: number) => void;
  dispose: () => void;
}

const GRASS_VERTEX_SHADER = `
  attribute float aPhase;
  attribute float aHeightScale;
  attribute vec3 aTint;

  uniform float uTime;
  uniform float uWindStrength;
  uniform float uGustMultiplier;
  uniform vec3 uSunDir;

  varying float vTip;
  varying vec3 vTint;
  varying float vFogDepth;
  varying float vBacklit;
  varying float vGustCrest;
  varying float vCloudLight;

  void main() {
    vec3 pos = position;
    pos.y *= aHeightScale;

    vec4 worldOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float bendFactor = uv.y * uv.y;

    // Traveling multi-octave wind gusts sweeping across the meadow
    float waveA = sin(worldOrigin.x * 0.17 + worldOrigin.z * 0.12 - uTime * 2.05 + aPhase);
    float waveB = cos(worldOrigin.x * 0.36 - worldOrigin.z * 0.24 - uTime * 3.5 + aPhase * 1.6);
    float gust = smoothstep(-0.28, 0.92, waveA * 0.65 + waveB * 0.35);

    // Slow drifting cloud shadow modulation for photorealistic depth across the vast field
    float cloud = sin(worldOrigin.x * 0.048 - uTime * 0.12 + worldOrigin.z * 0.036)
                * cos(worldOrigin.z * 0.055 + worldOrigin.x * 0.02 - uTime * 0.08);
    vCloudLight = mix(0.68, 1.06, smoothstep(-0.45, 0.55, cloud));

    float swayX = (0.16 + gust * 0.72 * uGustMultiplier) * uWindStrength * bendFactor;
    float swayZ = (sin(uTime * 2.4 + aPhase + worldOrigin.z * 0.2) * 0.16 + gust * 0.28 * uGustMultiplier) * uWindStrength * bendFactor;

    pos.x += swayX;
    pos.z += swayZ;
    pos.y -= (abs(swayX) * 0.35 + abs(swayZ) * 0.2) * bendFactor;

    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    vec3 worldPos = (modelMatrix * instanceMatrix * vec4(pos, 1.0)).xyz;
    vec3 viewDir = normalize(cameraPosition - worldPos);
    vBacklit = pow(max(dot(viewDir, -normalize(uSunDir)), 0.0), 3.0);
    vGustCrest = gust;
    vTip = uv.y;
    vTint = aTint;
    vFogDepth = -mvPosition.z;
  }
`;

const GRASS_FRAGMENT_SHADER = `
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform vec3 uBaseColor;
  uniform vec3 uMidColor;
  uniform vec3 uTipColor;
  uniform vec3 uSunGlowColor;

  varying float vTip;
  varying vec3 vTint;
  varying float vFogDepth;
  varying float vBacklit;
  varying float vGustCrest;
  varying float vCloudLight;

  void main() {
    // Realistic 3-stop grass color with grounded root AO and sun-warmed tips
    vec3 grad = mix(uBaseColor, uMidColor, smoothstep(0.02, 0.55, vTip));
    grad = mix(grad, uTipColor, smoothstep(0.5, 0.98, vTip));

    vec3 col = grad * vTint * vCloudLight;

    // Traveling silky wind-wave crest sheen reflecting bright sunlit sky
    col += vec3(0.18, 0.24, 0.09) * vGustCrest * smoothstep(0.28, 1.0, vTip) * 0.42;

    // Backlit chlorophyll subsurface translucency toward the golden sun
    col += uSunGlowColor * vBacklit * smoothstep(0.18, 1.0, vTip) * 0.56 * vCloudLight;

    // Subtle sky horizon fog matching the Rayleigh sky dome
    float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
    col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.92));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createGrassSystem(): GrassSystemAsset {
  const rng = createSeededRandom(7351);
  const dummy = new THREE.Object3D();

  // --- Tier 1: Vast lush meadow (26,000 instanced blades, 1 draw call) ---
  const FIELD_COUNT = 26000;
  const fieldGeo = createGrassBladeGeometry(3, 0.135, 0.88);
  const fieldPhases = new Float32Array(FIELD_COUNT);
  const fieldHeights = new Float32Array(FIELD_COUNT);
  const fieldTints = new Float32Array(FIELD_COUNT * 3);

  const fieldMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uWindStrength: { value: 1.0 },
      uGustMultiplier: { value: 1.0 },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uFogColor: { value: new THREE.Color(SKY_HORIZON_COLOR) },
      uFogDensity: { value: 0.0085 },
      uBaseColor: { value: new THREE.Color('#0f2a0c') },
      uMidColor: { value: new THREE.Color('#2c6118') },
      uTipColor: { value: new THREE.Color('#7ca333') },
      uSunGlowColor: { value: new THREE.Color('#d6cb54') },
    },
    vertexShader: GRASS_VERTEX_SHADER,
    fragmentShader: GRASS_FRAGMENT_SHADER,
  });

  const fieldMesh = new THREE.InstancedMesh(fieldGeo, fieldMat, FIELD_COUNT);
  fieldMesh.frustumCulled = false;

  for (let i = 0; i < FIELD_COUNT; i++) {
    const zRand = Math.pow(rng(), 1.38);
    const z = 5.5 - zRand * 86;
    const spreadX = 12 + Math.max(0, -z) * 0.96;
    const x = (rng() - 0.5) * 2 * spreadX;
    const y = groundHeightAt(x, z) - 0.05;

    dummy.position.set(x, y, z);
    dummy.rotation.set(
      (rng() - 0.5) * 0.18,
      rng() * Math.PI * 2,
      (rng() - 0.5) * 0.18
    );
    const wScale = 0.78 + rng() * 0.85;
    dummy.scale.set(wScale, 1, wScale);
    dummy.updateMatrix();
    fieldMesh.setMatrixAt(i, dummy.matrix);

    fieldPhases[i] = rng() * Math.PI * 2;
    // Gently part & lower grass along the central sightline so the woman's dress & ribbon shine clearly
    const sightlineFactor = Math.exp(-(x * x) / 3.8);
    const rawH = 0.5 + rng() * 0.84 + Math.min(0.4, Math.max(0, -z) * 0.005);
    fieldHeights[i] = rawH * (1 - sightlineFactor * 0.58);

    // Subtle organic variance between dry golden blades and lush deep greens
    const dryStraw = rng() > 0.88 ? 0.2 : 0.0;
    fieldTints[i * 3] = 0.86 + rng() * 0.2 + dryStraw;
    fieldTints[i * 3 + 1] = 0.9 + rng() * 0.18 + dryStraw * 0.42;
    fieldTints[i * 3 + 2] = 0.7 + rng() * 0.24;
  }

  fieldGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(fieldPhases, 1));
  fieldGeo.setAttribute('aHeightScale', new THREE.InstancedBufferAttribute(fieldHeights, 1));
  fieldGeo.setAttribute('aTint', new THREE.InstancedBufferAttribute(fieldTints, 3));
  fieldMesh.instanceMatrix.needsUpdate = true;

  // --- Tier 2: Violent near-lens tall foreground grass framing left/right edges ---
  const FG_COUNT = 680;
  const fgGeo = createGrassBladeGeometry(4, 0.105, 1.38);
  const fgPhases = new Float32Array(FG_COUNT);
  const fgHeights = new Float32Array(FG_COUNT);
  const fgTints = new Float32Array(FG_COUNT * 3);

  const fgMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uWindStrength: { value: 1.0 },
      uGustMultiplier: { value: 2.0 },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uFogColor: { value: new THREE.Color(SKY_HORIZON_COLOR) },
      uFogDensity: { value: 0.0082 },
      uBaseColor: { value: new THREE.Color('#0c240a') },
      uMidColor: { value: new THREE.Color('#275916') },
      uTipColor: { value: new THREE.Color('#8ab03a') },
      uSunGlowColor: { value: new THREE.Color('#f7df6a') },
    },
    vertexShader: GRASS_VERTEX_SHADER,
    fragmentShader: GRASS_FRAGMENT_SHADER,
  });

  const foregroundMesh = new THREE.InstancedMesh(fgGeo, fgMat, FG_COUNT);
  foregroundMesh.frustumCulled = false;

  for (let i = 0; i < FG_COUNT; i++) {
    const z = 3.4 - rng() * 26.8;
    // Frame the left and right edges strongly while keeping the middle lane low so she never disappears
    const side = rng() < 0.5 ? -1 : 1;
    const x = side * (1.08 + Math.pow(rng(), 0.72) * 3.85);
    const y = groundHeightAt(x, z) - 0.06;

    dummy.position.set(x, y, z);
    dummy.rotation.set(
      (rng() - 0.5) * 0.22,
      rng() * Math.PI * 2,
      (rng() - 0.5) * 0.25
    );
    const s = 0.8 + rng() * 0.8;
    dummy.scale.set(s, 1, s);
    dummy.updateMatrix();
    foregroundMesh.setMatrixAt(i, dummy.matrix);

    fgPhases[i] = rng() * Math.PI * 2;
    const edgeBoost = Math.min(1, (Math.abs(x) - 1.0) / 1.4);
    fgHeights[i] = 0.52 + edgeBoost * 0.42 + rng() * 0.58;

    fgTints[i * 3] = 0.84 + rng() * 0.22;
    fgTints[i * 3 + 1] = 0.9 + rng() * 0.18;
    fgTints[i * 3 + 2] = 0.66 + rng() * 0.24;
  }

  fgGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(fgPhases, 1));
  fgGeo.setAttribute('aHeightScale', new THREE.InstancedBufferAttribute(fgHeights, 1));
  fgGeo.setAttribute('aTint', new THREE.InstancedBufferAttribute(fgTints, 3));
  foregroundMesh.instanceMatrix.needsUpdate = true;

  return {
    fieldMesh,
    foregroundMesh,
    update: (time: number, windStrength: number, camZ: number) => {
      fieldMat.uniforms.uTime.value = time;
      fieldMat.uniforms.uWindStrength.value = windStrength;
      fgMat.uniforms.uTime.value = time * 1.48;
      fgMat.uniforms.uWindStrength.value = windStrength * 1.24;
      const depthBoost = THREE.MathUtils.clamp((2.5 - camZ) / 18, 0, 1);
      fgMat.uniforms.uGustMultiplier.value = 1.65 + depthBoost * 1.2;
    },
    dispose: () => {
      fieldGeo.dispose();
      fieldMat.dispose();
      fgGeo.dispose();
      fgMat.dispose();
    },
  };
}

export interface FlowersAsset {
  group: THREE.Group;
  update: (time: number, windStrength: number) => void;
  dispose: () => void;
}

/**
 * 3 detailed hero wildflowers along the POV path + ~72 sparse delicate wildflowers
 * scattered organically across the vast sunlit meadow swaying in the breeze.
 */
export function createScatteredFlowers(maxAnisotropy: number): FlowersAsset {
  const group = new THREE.Group();
  const rng = createSeededRandom(55109);

  const stemMat = new THREE.MeshStandardMaterial({
    color: '#2e6b24',
    roughness: 0.78,
    metalness: 0.0,
  });
  const pollenMat = new THREE.MeshStandardMaterial({
    color: '#edb824',
    roughness: 0.68,
    metalness: 0.0,
  });

  // --- 3 Hero Close-Up Wildflowers ---
  const heroConfigs = [
    { x: -2.15, z: -6.2, petalColor: '#f7f4ec', scale: 1.08, petals: 9, phase: 0.4 },
    { x: 2.85, z: -10.8, petalColor: '#a8bef7', scale: 0.98, petals: 8, phase: 1.9 },
    { x: -1.12, z: -15.2, petalColor: '#ffea9c', scale: 0.94, petals: 8, phase: 3.2 },
  ];

  const heroPivots: Array<{ pivot: THREE.Group; phase: number }> = [];

  for (const cfg of heroConfigs) {
    const pivot = new THREE.Group();
    const gy = groundHeightAt(cfg.x, cfg.z);
    pivot.position.set(cfg.x, gy - 0.02, cfg.z);
    pivot.scale.setScalar(cfg.scale);

    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.03, 0.26, 0.02),
      new THREE.Vector3(-0.01, 0.54, 0.05),
      new THREE.Vector3(0.02, 0.76, 0.03),
    ]);
    const stemMesh = new THREE.Mesh(
      new THREE.TubeGeometry(stemCurve, 10, 0.014, 6, false),
      stemMat
    );
    pivot.add(stemMesh);

    const leafGeo = new THREE.SphereGeometry(0.068, 8, 6);
    leafGeo.scale(0.5, 0.14, 1.5);
    const leafA = new THREE.Mesh(leafGeo, stemMat);
    leafA.position.set(0.04, 0.28, 0.06);
    leafA.rotation.set(0.45, 0.65, -0.3);
    const leafB = new THREE.Mesh(leafGeo, stemMat);
    leafB.position.set(-0.04, 0.38, 0.02);
    leafB.rotation.set(0.35, -1.1, 0.25);
    pivot.add(leafA, leafB);

    const head = new THREE.Group();
    head.position.set(0.02, 0.77, 0.03);
    head.rotation.x = 0.28;

    const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.065, 8), stemMat);
    calyx.rotation.x = Math.PI;
    calyx.position.y = -0.025;
    head.add(calyx);

    const petalMat = new THREE.MeshPhysicalMaterial({
      color: cfg.petalColor,
      roughness: 0.56,
      metalness: 0.0,
      sheen: 0.55,
      side: THREE.DoubleSide,
    });
    const petalGeo = new THREE.SphereGeometry(0.07, 10, 6);
    petalGeo.scale(0.45, 0.13, 1.22);

    // Outer lush cupped petal ring
    for (let p = 0; p < cfg.petals; p++) {
      const ang = (p / cfg.petals) * Math.PI * 2;
      const petal = new THREE.Mesh(petalGeo, petalMat);
      petal.position.set(Math.cos(ang) * 0.076, 0.008, Math.sin(ang) * 0.076);
      petal.rotation.y = -ang + Math.PI / 2;
      petal.rotation.x = -0.22;
      head.add(petal);
    }

    // Inner stylized staggered petal crown for rich silhouette
    const innerPetalGeo = new THREE.SphereGeometry(0.048, 8, 6);
    innerPetalGeo.scale(0.42, 0.12, 1.1);
    for (let p = 0; p < cfg.petals; p++) {
      const ang = ((p + 0.5) / cfg.petals) * Math.PI * 2;
      const ip = new THREE.Mesh(innerPetalGeo, petalMat);
      ip.position.set(Math.cos(ang) * 0.052, 0.018, Math.sin(ang) * 0.052);
      ip.rotation.y = -ang + Math.PI / 2;
      ip.rotation.x = -0.45;
      head.add(ip);
    }

    const center = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 8), pollenMat);
    center.scale.y = 0.56;
    center.position.y = 0.018;
    head.add(center);

    // Tiny stylized glowing golden stamen dots crowning the blossom center
    const stamenMat = new THREE.MeshBasicMaterial({ color: '#fff3a1' });
    const stamenGeo = new THREE.SphereGeometry(0.0085, 6, 5);
    for (let s = 0; s < 6; s++) {
      const sa = (s / 6) * Math.PI * 2;
      const dot = new THREE.Mesh(stamenGeo, stamenMat);
      dot.position.set(Math.cos(sa) * 0.025, 0.036, Math.sin(sa) * 0.025);
      head.add(dot);
    }

    pivot.add(head);
    group.add(pivot);
    heroPivots.push({ pivot, phase: cfg.phase });
  }

  // --- 72 Sparse Meadow Wildflowers scattered delicately across the field ---
  const FIELD_FLOWER_COUNT = 72;
  const blossomTex = createWildflowerBlossomTexture(maxAnisotropy);
  const stemGeo = new THREE.CylinderGeometry(0.01, 0.015, 0.72, 5);
  stemGeo.translate(0, 0.36, 0);

  const blossomGeo = new THREE.PlaneGeometry(0.24, 0.24);
  blossomGeo.rotateX(-Math.PI * 0.32);

  const blossomMat = new THREE.MeshStandardMaterial({
    map: blossomTex,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.68,
    metalness: 0.0,
    envMapIntensity: 0.35,
  });

  const fieldStems = new THREE.InstancedMesh(stemGeo, stemMat, FIELD_FLOWER_COUNT);
  const fieldBlossoms = new THREE.InstancedMesh(blossomGeo, blossomMat, FIELD_FLOWER_COUNT);

  const paletteHex = ['#f9f7ef', '#fff0a8', '#bfd0ff', '#f5d6e4', '#ffffff'];
  const flowerData: Array<{
    x: number;
    y: number;
    z: number;
    h: number;
    yaw: number;
    phase: number;
    scale: number;
  }> = [];

  const tmpColor = new THREE.Color();
  for (let i = 0; i < FIELD_FLOWER_COUNT; i++) {
    const zRand = Math.pow(rng(), 1.15);
    const z = 1.5 - zRand * 48;
    const spreadX = 4.2 + Math.max(0, -z) * 0.68;
    const x = (rng() - 0.5) * 2 * spreadX;
    const y = groundHeightAt(x, z) - 0.02;
    const h = 0.65 + rng() * 0.42;
    const yaw = rng() * Math.PI * 2;
    const phase = rng() * Math.PI * 2;
    const scale = 0.78 + rng() * 0.62;

    flowerData.push({ x, y, z, h, yaw, phase, scale });
    tmpColor.set(paletteHex[i % paletteHex.length]);
    fieldBlossoms.setColorAt(i, tmpColor);
  }
  if (fieldBlossoms.instanceColor) fieldBlossoms.instanceColor.needsUpdate = true;

  group.add(fieldStems, fieldBlossoms);

  const dummy = new THREE.Object3D();

  return {
    group,
    update: (time: number, windStrength: number) => {
      for (const item of heroPivots) {
        item.pivot.rotation.z =
          Math.sin(time * 2.1 + item.phase) * 0.13 * windStrength + 0.05 * windStrength;
        item.pivot.rotation.x =
          Math.cos(time * 1.6 + item.phase * 1.3) * 0.06 * windStrength;
      }

      for (let i = 0; i < FIELD_FLOWER_COUNT; i++) {
        const f = flowerData[i];
        const leanZ =
          Math.sin(time * 2.0 + f.phase) * 0.12 * windStrength + 0.07 * windStrength;
        const leanX = Math.cos(time * 1.5 + f.phase * 1.3) * 0.05 * windStrength;

        dummy.position.set(f.x, f.y, f.z);
        dummy.rotation.set(leanX, f.yaw, leanZ);
        dummy.scale.set(1, f.h, 1);
        dummy.updateMatrix();
        fieldStems.setMatrixAt(i, dummy.matrix);

        // Position blossom flush at the leaning stem tip
        const tipX = f.x - Math.sin(leanZ) * 0.72 * f.h;
        const tipY = f.y + Math.cos(leanZ) * 0.72 * f.h;
        const tipZ = f.z + Math.sin(leanX) * 0.72 * f.h;
        dummy.position.set(tipX, tipY, tipZ);
        dummy.rotation.set(leanX - 0.18, f.yaw * 0.25, leanZ);
        dummy.scale.setScalar(f.scale);
        dummy.updateMatrix();
        fieldBlossoms.setMatrixAt(i, dummy.matrix);
      }
      fieldStems.instanceMatrix.needsUpdate = true;
      fieldBlossoms.instanceMatrix.needsUpdate = true;
    },
    dispose: () => {
      blossomTex.dispose();
      stemGeo.dispose();
      blossomGeo.dispose();
    },
  };
}

/**
 * Drifting backlit golden pollen & dandelion dust motes floating through the 35mm air.
 */
export function createPollenMotes(): {
  points: THREE.Points;
  update: (time: number, camZ: number) => void;
  dispose: () => void;
} {
  const COUNT = 150;
  const rng = createSeededRandom(31921);
  const positions = new Float32Array(COUNT * 3);
  const seeds = new Float32Array(COUNT * 4);

  for (let i = 0; i < COUNT; i++) {
    const x = (rng() - 0.5) * 20;
    const y = 0.7 + rng() * 4.2;
    const z = rng() * 28;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = -z;

    seeds[i * 4] = x;
    seeds[i * 4 + 1] = y;
    seeds[i * 4 + 2] = z;
    seeds[i * 4 + 3] = rng() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const tex = createPollenTexture();
  const mat = new THREE.PointsMaterial({
    map: tex,
    color: '#fff2be',
    size: 0.11,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  return {
    points,
    update: (time: number, camZ: number) => {
      const attr = geo.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < COUNT; i++) {
        const ix = i * 3;
        const si = i * 4;
        const baseX = seeds[si];
        const baseY = seeds[si + 1];
        const baseZ = seeds[si + 2];
        const phase = seeds[si + 3];
        const driftX = ((((baseX + time * 0.55 + phase * 2.0 + 10) % 20) + 20) % 20) - 10;
        const wrappedZ = ((((baseZ - camZ + time * 0.25) % 28) + 28) % 28);
        arr[ix] = driftX;
        arr[ix + 1] = baseY + Math.sin(time * 0.9 + phase) * 0.25;
        arr[ix + 2] = camZ - 1.2 - wrappedZ;
      }
      attr.needsUpdate = true;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

/**
 * Single gigantic ancient oak standing alone in the far corner of the horizon.
 * Uses 420 alpha-tested painted oak foliage cluster cards instead of blocky blobs.
 */
export function createGiganticTree(maxAnisotropy: number): {
  group: THREE.Group;
  barkTexture: THREE.CanvasTexture;
  foliageTexture: THREE.CanvasTexture;
} {
  const group = new THREE.Group();
  const tx = 36;
  const tz = -92;
  const ty = groundHeightAt(tx, tz) - 0.8;
  group.position.set(tx, ty, tz);

  const barkTexture = createBarkTexture(maxAnisotropy);
  const foliageTexture = createFoliageClusterTexture(maxAnisotropy);
  const barkMat = new THREE.MeshStandardMaterial({
    map: barkTexture,
    color: '#5a4534',
    roughness: 0.93,
    metalness: 0.0,
    envMapIntensity: 0.25,
  });

  // Massive gnarled main trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 3.25, 16.5, 16, 5),
    barkMat
  );
  trunk.position.y = 8.0;
  trunk.rotation.z = 0.03;
  group.add(trunk);

  // Buttressed root flares anchoring into the knoll
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2 + 0.2;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 1.9, 4.0, Math.sin(ang) * 1.9),
      new THREE.Vector3(Math.cos(ang) * 4.0, 1.5, Math.sin(ang) * 4.0),
      new THREE.Vector3(Math.cos(ang) * 6.2, -0.5, Math.sin(ang) * 6.2),
    ]);
    group.add(
      new THREE.Mesh(new THREE.TubeGeometry(rootCurve, 8, 0.82, 7, false), barkMat)
    );
  }

  // Sweeping crooked primary limbs & sub-branches
  const rng = createSeededRandom(12041);
  const limbTips: THREE.Vector3[] = [];
  const primarySpecs = [
    { ang: 0.15, reach: 13.0, height: 21.5, r: 0.96 },
    { ang: 1.18, reach: 11.8, height: 21.0, r: 0.88 },
    { ang: 2.3, reach: 14.5, height: 22.4, r: 1.04 },
    { ang: 3.4, reach: 12.6, height: 20.4, r: 0.92 },
    { ang: 4.45, reach: 12.0, height: 21.8, r: 0.88 },
    { ang: 5.5, reach: 11.2, height: 23.0, r: 0.84 },
  ];

  for (const spec of primarySpecs) {
    const endX = Math.cos(spec.ang) * spec.reach;
    const endZ = Math.sin(spec.ang) * spec.reach;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(spec.ang) * 0.9, 13.0, Math.sin(spec.ang) * 0.9),
      new THREE.Vector3(
        Math.cos(spec.ang) * spec.reach * 0.45,
        16.2 + rng() * 1.6,
        Math.sin(spec.ang) * spec.reach * 0.45
      ),
      new THREE.Vector3(endX, spec.height, endZ),
    ]);
    group.add(
      new THREE.Mesh(new THREE.TubeGeometry(curve, 12, spec.r, 8, false), barkMat)
    );
    limbTips.push(new THREE.Vector3(endX, spec.height + 1.0, endZ));

    const subAng = spec.ang + (rng() - 0.5) * 0.72;
    const subTip = new THREE.Vector3(
      endX * 0.66 + Math.cos(subAng) * 7.0,
      spec.height + 3.4 + rng() * 2.4,
      endZ * 0.66 + Math.sin(subAng) * 7.0
    );
    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(endX * 0.55, 16.5, endZ * 0.55),
      subTip,
    ]);
    group.add(
      new THREE.Mesh(new THREE.TubeGeometry(subCurve, 8, spec.r * 0.5, 6, false), barkMat)
    );
    limbTips.push(subTip);
  }

  // Rich organic canopy built from 420 instanced alpha-cutout oak leaf cluster cards
  const CARD_COUNT = 420;
  const cardGeo = new THREE.PlaneGeometry(5.8, 5.4);
  const cardMat = new THREE.MeshStandardMaterial({
    map: foliageTexture,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.3,
  });

  const canopy = new THREE.InstancedMesh(cardGeo, cardMat, CARD_COUNT);
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const cShadow = new THREE.Color('#214b26');
  const cMid = new THREE.Color('#3b7b35');
  const cSun = new THREE.Color('#95c444');

  for (let i = 0; i < CARD_COUNT; i++) {
    const anchor = limbTips[i % limbTips.length];
    const jitterR = 1.6 + rng() * 6.4;
    const theta = rng() * Math.PI * 2;
    const phi = (rng() - 0.35) * Math.PI * 0.72;

    let lx = anchor.x + Math.cos(theta) * Math.cos(phi) * jitterR;
    let ly = anchor.y + Math.sin(phi) * jitterR * 0.68;
    let lz = anchor.z + Math.sin(theta) * Math.cos(phi) * jitterR;

    if (i < 90) {
      const a = rng() * Math.PI * 2;
      const r = Math.pow(rng(), 0.7) * 11.5;
      lx = Math.cos(a) * r;
      ly = 23.0 + rng() * 8.2;
      lz = Math.sin(a) * r;
    }

    dummy.position.set(lx, ly, lz);
    dummy.rotation.set(
      (rng() - 0.5) * 0.9,
      rng() * Math.PI * 2,
      (rng() - 0.5) * 0.9
    );
    const sc = 0.75 + rng() * 0.95;
    dummy.scale.set(sc * (0.9 + rng() * 0.3), sc * (0.85 + rng() * 0.3), sc);
    dummy.updateMatrix();
    canopy.setMatrixAt(i, dummy.matrix);

    // Sunlit upper-left-back edge fading to cool shadowed interior undersides
    const heightF = THREE.MathUtils.clamp((ly - 17) / 14, 0, 1);
    const sunSide = THREE.MathUtils.clamp((-lx / 18 + 0.55) * 0.5 + heightF * 0.65, 0, 1);
    tmpColor
      .copy(cShadow)
      .lerp(cMid, heightF * 0.8)
      .lerp(cSun, Math.pow(sunSide, 1.85) * 0.72);
    canopy.setColorAt(i, tmpColor);
  }
  canopy.instanceMatrix.needsUpdate = true;
  if (canopy.instanceColor) canopy.instanceColor.needsUpdate = true;
  group.add(canopy);

  // Stylized hanging sunlit vine wisps draped beneath lower sweeping oak limbs
  const vineMat = new THREE.MeshStandardMaterial({
    color: '#4e8836',
    roughness: 0.86,
    metalness: 0.0,
  });
  for (let v = 0; v < 14; v++) {
    const tip = limbTips[v % limbTips.length];
    const len = 3.2 + rng() * 3.8;
    const vineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(tip.x * 0.88, tip.y - 0.4, tip.z * 0.88),
      new THREE.Vector3(tip.x * 0.9 + (rng() - 0.5) * 1.1, tip.y - len * 0.55, tip.z * 0.9),
      new THREE.Vector3(tip.x * 0.94 + 0.6, tip.y - len, tip.z * 0.94),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(vineCurve, 6, 0.14, 5, false), vineMat));
  }

  return { group, barkTexture, foliageTexture };
}

export interface YoungWomanAsset {
  root: THREE.Group;
  update: (time: number, breezeStrength: number, zPos: number) => void;
  dispose: () => void;
}

/**
 * Refined sculpted young woman with subtle golden Fresnel rim luminescence:
 * - Two-layer flowing bright yellow dress (pleated linen inner + sheer chiffon overskirt)
 * - Gleaming gold waist ribbon + bow + twin fluttering tails reflecting real blue sky & sun
 * - Deep midnight-blue wide-brimmed wool hat with rolled edge & gold hatband/clasp
 * - Higher-detail smiling face, sculpted nose bridge, layered chestnut hair with 10 tapered locks
 * - Graceful articulated arms & hands steadying her hat against the wind
 */
export function createYoungWoman(maxAnisotropy: number): YoungWomanAsset {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  // Slightly elevate heroic scale so her silhouette stands unmistakably above the lush green meadow
  bodyGroup.scale.setScalar(1.22);
  root.add(bodyGroup);

  const dressTex = createDressFabricTexture(maxAnisotropy);
  const faceTex = createSmilingFaceTexture();
  const haloTex = createHaloSpriteTexture();
  const shadowTex = createContactShadowTexture();

  // Soft contact shadow grounded under her skirt
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 1.9),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.035;
  root.add(contactShadow);

  // Clean, luminous warm aura framing her shoulders & bright dress so she pops unmistakably
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.position.set(0, 1.38, -0.34);
  haloSprite.scale.set(2.85, 3.05, 1);
  bodyGroup.add(haloSprite);

  // Shared PBR materials enhanced with radiant luminous canary-yellow dress glow
  const yellowDressMat = new THREE.MeshPhysicalMaterial({
    map: dressTex,
    color: '#fff248',
    emissive: '#ffcf00',
    emissiveIntensity: 0.24,
    roughness: 0.48,
    metalness: 0.0,
    sheen: 0.92,
    sheenRoughness: 0.32,
    sheenColor: new THREE.Color('#fffce0'),
    side: THREE.DoubleSide,
  });
  attachGoldenRimLight(yellowDressMat, '#fff9bd', 0.74, 2.2);

  const chiffonOverskirtMat = new THREE.MeshPhysicalMaterial({
    color: '#fff778',
    emissive: '#ffd91a',
    emissiveIntensity: 0.16,
    roughness: 0.42,
    metalness: 0.0,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
    sheen: 0.95,
    sheenColor: new THREE.Color('#ffffe8'),
    side: THREE.DoubleSide,
  });
  attachGoldenRimLight(chiffonOverskirtMat, '#fffbe0', 0.78, 2.1);

  const laceTrimMat = new THREE.MeshStandardMaterial({
    color: '#fffcf0',
    emissive: '#ffefb3',
    emissiveIntensity: 0.18,
    roughness: 0.72,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const goldRibbonMat = new THREE.MeshPhysicalMaterial({
    color: '#facb40',
    metalness: 0.96,
    roughness: 0.14,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide,
  });

  const midnightHatMat = new THREE.MeshPhysicalMaterial({
    color: '#0e1d45',
    roughness: 0.84,
    metalness: 0.05,
    sheen: 0.62,
    sheenColor: new THREE.Color('#3b5da8'),
    side: THREE.DoubleSide,
  });
  attachGoldenRimLight(midnightHatMat, '#d8d2ff', 0.22, 3.6);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: '#efbfa0',
    roughness: 0.52,
    metalness: 0.0,
    sheen: 0.38,
    sheenColor: new THREE.Color('#ffdcb8'),
  });
  attachGoldenRimLight(skinMat, '#ffe6b8', 0.38, 3.0);

  const faceMat = new THREE.MeshPhysicalMaterial({
    map: faceTex,
    roughness: 0.5,
    metalness: 0.0,
    sheen: 0.3,
    sheenColor: new THREE.Color('#ffe4c8'),
  });
  attachGoldenRimLight(faceMat, '#ffe6b8', 0.32, 3.2);

  const hairMat = new THREE.MeshStandardMaterial({
    color: '#412516',
    roughness: 0.58,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  attachGoldenRimLight(hairMat, '#ffd98f', 0.52, 2.8);

  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#322018',
    roughness: 0.45,
    metalness: 0.08,
  });

  // Helper to build organic pleated skirt lathe geometry
  const createSkirtGeo = (radiusBoost: number, pleatFreq: number, pleatAmp: number) => {
    const profile: THREE.Vector2[] = [];
    const rows = 18;
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      const y = 0.09 + t * 0.99;
      const flare = Math.pow(1 - t, 1.22) * (0.64 + radiusBoost);
      profile.push(new THREE.Vector2(0.138 + flare, y));
    }
    const geo = new THREE.LatheGeometry(profile, 48);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const t = THREE.MathUtils.clamp((1.08 - y) / 0.99, 0, 1);
      const ang = Math.atan2(z, x);
      const pleat =
        Math.sin(ang * pleatFreq) * pleatAmp * t +
        Math.cos(ang * (pleatFreq * 0.5)) * (pleatAmp * 0.65) * t * t;
      const r = Math.hypot(x, z);
      if (r > 0.001) {
        const nextR = r + pleat;
        pos.setX(i, (x / r) * nextR);
        pos.setZ(i, (z / r) * nextR);
      }
    }
    geo.computeVertexNormals();
    return {
      geo,
      base: new Float32Array(pos.array as Float32Array),
    };
  };

  // 1. Two-layer flowing yellow dress (inner pleated linen + outer sheer chiffon veil)
  const innerSkirt = createSkirtGeo(0, 14, 0.036);
  const skirtMesh = new THREE.Mesh(innerSkirt.geo, yellowDressMat);
  skirtMesh.castShadow = true;
  skirtMesh.receiveShadow = true;
  bodyGroup.add(skirtMesh);

  const outerSkirt = createSkirtGeo(0.08, 10, 0.048);
  const outerSkirtMesh = new THREE.Mesh(outerSkirt.geo, chiffonOverskirtMat);
  outerSkirtMesh.rotation.y = 0.25;
  bodyGroup.add(outerSkirtMesh);

  // Delicate ivory scalloped lace trim circling the waist ruffle & hem
  const waistRuffle = new THREE.Mesh(
    new THREE.TorusGeometry(0.185, 0.022, 10, 32),
    yellowDressMat
  );
  waistRuffle.rotation.x = Math.PI / 2;
  waistRuffle.scale.set(1.06, 0.84, 1.0);
  waistRuffle.position.y = 1.01;
  bodyGroup.add(waistRuffle);

  const hemTrimGeo = new THREE.TorusGeometry(0.778, 0.017, 8, 64);
  hemTrimGeo.rotateX(Math.PI / 2);
  hemTrimGeo.translate(0, 0.11, 0);
  const hemTrimBase = new Float32Array(
    (hemTrimGeo.attributes.position as THREE.BufferAttribute).array as Float32Array
  );
  const hemTrimMesh = new THREE.Mesh(hemTrimGeo, laceTrimMat);
  bodyGroup.add(hemTrimMesh);

  // Subtle legs & stylized Mary-Jane vintage flats grounded flush
  const legGeo = new THREE.CylinderGeometry(0.052, 0.036, 0.56, 12);
  const legL = new THREE.Mesh(legGeo, skinMat);
  legL.position.set(-0.075, 0.31, 0.02);
  const legR = new THREE.Mesh(legGeo, skinMat);
  legR.position.set(0.075, 0.31, -0.02);

  const shoeGeo = new THREE.SphereGeometry(0.056, 12, 8);
  shoeGeo.scale(0.82, 0.48, 1.88);
  const shoeL = new THREE.Mesh(shoeGeo, shoeMat);
  shoeL.position.set(-0.075, 0.032, 0.055);
  const shoeR = new THREE.Mesh(shoeGeo, shoeMat);
  shoeR.position.set(0.075, 0.032, 0.015);
  const shoeStrapGeo = new THREE.TorusGeometry(0.044, 0.008, 6, 16, Math.PI);
  const shoeStrapL = new THREE.Mesh(shoeStrapGeo, shoeMat);
  shoeStrapL.position.set(-0.075, 0.048, 0.05);
  const shoeStrapR = shoeStrapL.clone();
  shoeStrapR.position.set(0.075, 0.048, 0.01);
  bodyGroup.add(legL, legR, shoeL, shoeR, shoeStrapL, shoeStrapR);

  // Upper body pivot for natural breathing & gentle laughing motion
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 1.07, 0);
  bodyGroup.add(torsoPivot);

  // 2. Fitted sculpted yellow bodice
  const bodiceProfile = [
    new THREE.Vector2(0.138, 0.0),
    new THREE.Vector2(0.145, 0.08),
    new THREE.Vector2(0.184, 0.21),
    new THREE.Vector2(0.172, 0.32),
    new THREE.Vector2(0.118, 0.375),
  ];
  const bodiceGeo = new THREE.LatheGeometry(bodiceProfile, 36);
  bodiceGeo.scale(1.06, 1.0, 0.78);
  const bodiceMesh = new THREE.Mesh(bodiceGeo, yellowDressMat);
  bodiceMesh.castShadow = true;
  bodiceMesh.receiveShadow = true;
  torsoPivot.add(bodiceMesh);

  // Subtle sunlit collarbone/upper chest contour
  const chestMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), skinMat);
  chestMesh.scale.set(1.22, 0.55, 0.78);
  chestMesh.position.set(0, 0.355, 0.015);
  torsoPivot.add(chestMesh);

  // Delicate ivory scalloped lace neckline trim & tiny gleaming gold locket pendant
  const neckLace = new THREE.Mesh(
    new THREE.TorusGeometry(0.116, 0.011, 8, 28, Math.PI * 1.4),
    laceTrimMat
  );
  neckLace.rotation.set(Math.PI / 2 - 0.16, 0, Math.PI * 0.8);
  neckLace.position.set(0, 0.365, 0.012);
  torsoPivot.add(neckLace);

  const pendantChain = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.004, 6, 20),
    goldRibbonMat
  );
  pendantChain.rotation.x = Math.PI / 2 + 0.35;
  pendantChain.position.set(0, 0.39, 0.028);
  const pendantDrop = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.015, 0),
    goldRibbonMat
  );
  pendantDrop.position.set(0, 0.354, 0.092);
  torsoPivot.add(pendantChain, pendantDrop);

  // Stylized puffed cap sleeves replacing flat straps
  const puffGeo = new THREE.SphereGeometry(0.068, 14, 12);
  puffGeo.scale(0.85, 0.92, 1.05);
  const strapL = new THREE.Mesh(puffGeo, yellowDressMat);
  strapL.position.set(-0.185, 0.325, 0);
  const strapR = puffGeo.clone();
  const strapRMesh = new THREE.Mesh(strapR, yellowDressMat);
  strapRMesh.position.set(0.185, 0.325, 0);
  torsoPivot.add(strapL, strapRMesh);

  // 3. Gleaming gold waist ribbon + pearl charm bow + fluttering twin tails
  const sashGeo = new THREE.TorusGeometry(0.15, 0.029, 16, 40);
  sashGeo.scale(1.05, 1.0, 0.82);
  const sash = new THREE.Mesh(sashGeo, goldRibbonMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.set(0, 0.015, 0);
  torsoPivot.add(sash);

  const bowGroup = new THREE.Group();
  bowGroup.position.set(-0.14, 0.012, 0.075);
  bowGroup.rotation.y = -0.62;
  const bowLoopGeo = new THREE.TorusGeometry(0.052, 0.015, 10, 22);
  bowLoopGeo.scale(1.28, 0.76, 0.55);
  const bowL = new THREE.Mesh(bowLoopGeo, goldRibbonMat);
  bowL.position.x = -0.05;
  bowL.rotation.z = 0.28;
  const bowR = new THREE.Mesh(bowLoopGeo, goldRibbonMat);
  bowR.position.x = 0.05;
  bowR.rotation.z = -0.28;
  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), goldRibbonMat);
  const bowPearl = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 10, 8),
    laceTrimMat
  );
  bowPearl.position.set(0, 0, 0.02);
  bowGroup.add(bowL, bowR, bowKnot, bowPearl);
  torsoPivot.add(bowGroup);

  const tailGeoA = createRibbonGeometry(14, 0.068, 0.82, 0.18);
  const tailBaseA = new Float32Array((tailGeoA.attributes.position as THREE.BufferAttribute).array as Float32Array);
  const tailMeshA = new THREE.Mesh(tailGeoA, goldRibbonMat);
  tailMeshA.position.set(-0.14, 0.0, 0.08);
  torsoPivot.add(tailMeshA);

  const tailGeoB = createRibbonGeometry(14, 0.06, 0.68, 0.22);
  const tailBaseB = new Float32Array((tailGeoB.attributes.position as THREE.BufferAttribute).array as Float32Array);
  const tailMeshB = new THREE.Mesh(tailGeoB, goldRibbonMat);
  tailMeshB.position.set(-0.122, -0.01, 0.092);
  torsoPivot.add(tailMeshB);

  // 4. Slender neck, sculpted oval head, delicate nose & higher-detail smiling face
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.056, 0.145, 16), skinMat);
  neck.position.set(0, 0.425, 0);
  torsoPivot.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.545, 0.01);
  torsoPivot.add(headPivot);

  const headGeo = new THREE.SphereGeometry(0.118, 40, 32);
  headGeo.scale(0.9, 1.09, 0.96);
  const headMesh = new THREE.Mesh(headGeo, faceMat);
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headPivot.add(headMesh);

  // Subtle 3D sculpted nose tip
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), skinMat);
  nose.scale.set(0.85, 1.15, 1.35);
  nose.position.set(0, -0.012, 0.112);
  headPivot.add(nose);

  // Fuller sculpted chestnut hair cap + stylized side-swept bangs & gold earrings
  const hairCapGeo = new THREE.SphereGeometry(0.126, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.66);
  hairCapGeo.scale(0.95, 1.08, 1.04);
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.set(0, 0.015, -0.028);
  hairCap.rotation.x = -0.35;
  headPivot.add(hairCap);

  // Stylized curved bangs framing her cheeks
  for (let b = -1; b <= 1; b += 2) {
    const bangCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(b * 0.025, 0.095, 0.095),
      new THREE.Vector3(b * 0.088, 0.03, 0.082),
      new THREE.Vector3(b * 0.112, -0.068, 0.048),
    ]);
    headPivot.add(new THREE.Mesh(new THREE.TubeGeometry(bangCurve, 10, 0.019, 6, false), hairMat));
  }

  // Tiny gleaming gold drop earrings catching sunlight
  const earringGeo = new THREE.SphereGeometry(0.012, 8, 8);
  const earL = new THREE.Mesh(earringGeo, goldRibbonMat);
  earL.position.set(-0.106, -0.042, 0.008);
  const earR = earL.clone();
  earR.position.x = 0.106;
  headPivot.add(earL, earR);

  // 10 varied tapered fluttering hair locks streaming in the breeze
  const hairStrands: Array<{
    geo: THREE.BufferGeometry;
    base: Float32Array;
    phase: number;
    side: number;
  }> = [];
  for (let s = 0; s < 10; s++) {
    const side = s < 5 ? -1 : 1;
    const idx = s % 5;
    const hGeo = createRibbonGeometry(
      12,
      0.062 - idx * 0.006,
      0.42 + idx * 0.085,
      0.72
    );
    const hBase = new Float32Array((hGeo.attributes.position as THREE.BufferAttribute).array as Float32Array);
    const hMesh = new THREE.Mesh(hGeo, hairMat);
    hMesh.position.set(
      side * (0.065 + idx * 0.016),
      0.032 - idx * 0.014,
      -0.03 - idx * 0.018
    );
    hMesh.rotation.y = side * (0.28 + idx * 0.12);
    headPivot.add(hMesh);
    hairStrands.push({ geo: hGeo, base: hBase, phase: s * 0.72, side });
  }

  // 5. Deep midnight-blue wide-brimmed felt hat + gold brim piping + flower sprigs
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.098, -0.02);
  hatGroup.rotation.set(-0.24, 0.0, 0.08);

  const brimProfile = [
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.24, -0.006),
    new THREE.Vector2(0.41, -0.036),
    new THREE.Vector2(0.56, -0.012),
    new THREE.Vector2(0.57, -0.002),
  ];
  const brimGeo = new THREE.LatheGeometry(brimProfile, 56);
  const brimPos = brimGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < brimPos.count; i++) {
    const bx = brimPos.getX(i);
    const by = brimPos.getY(i);
    const bz = brimPos.getZ(i);
    const r = Math.hypot(bx, bz);
    const ang = Math.atan2(bz, bx);
    const wave = Math.sin(ang * 2 + 0.55) * 0.044 * Math.max(0, (r - 0.14) / 0.42);
    brimPos.setY(i, by + wave);
  }
  brimGeo.computeVertexNormals();
  const brimMesh = new THREE.Mesh(brimGeo, midnightHatMat);
  brimMesh.castShadow = true;
  brimMesh.receiveShadow = true;
  hatGroup.add(brimMesh);

  // Gleaming thin gold piping following the wavy outer hat brim silhouette
  const pipingPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 56; i++) {
    const ang = (i / 56) * Math.PI * 2;
    const wave = Math.sin(ang * 2 + 0.55) * 0.044;
    pipingPts.push(new THREE.Vector3(Math.cos(ang) * 0.565, -0.006 + wave, Math.sin(ang) * 0.565));
  }
  const pipingCurve = new THREE.CatmullRomCurve3(pipingPts, true);
  hatGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(pipingCurve, 64, 0.0085, 6, true), goldRibbonMat)
  );

  const crownProfile = [
    new THREE.Vector2(0.125, -0.005),
    new THREE.Vector2(0.121, 0.075),
    new THREE.Vector2(0.096, 0.132),
    new THREE.Vector2(0.0, 0.148),
  ];
  const crownMesh = new THREE.Mesh(new THREE.LatheGeometry(crownProfile, 36), midnightHatMat);
  crownMesh.castShadow = true;
  hatGroup.add(crownMesh);

  const hatBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.126, 0.013, 12, 40),
    goldRibbonMat
  );
  hatBand.rotation.x = Math.PI / 2;
  hatBand.position.y = 0.025;
  hatGroup.add(hatBand);

  const hatClasp = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.026, 0.014), goldRibbonMat);
  hatClasp.position.set(0.105, 0.025, 0.075);
  hatClasp.rotation.y = 0.85;
  hatGroup.add(hatClasp);

  // Two delicate white/gold stylized flower sprigs pinned to the hatband
  for (let hf = 0; hf < 2; hf++) {
    const fg = new THREE.Group();
    fg.position.set(0.12 + hf * 0.032, 0.042 - hf * 0.01, 0.055 + hf * 0.028);
    fg.rotation.set(0.4, 0.9, -0.35);
    const petalS = new THREE.SphereGeometry(0.018, 6, 6);
    petalS.scale(0.55, 0.25, 1.15);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const pm = new THREE.Mesh(petalS, laceTrimMat);
      pm.position.set(Math.cos(a) * 0.019, 0, Math.sin(a) * 0.019);
      pm.rotation.y = -a + Math.PI / 2;
      fg.add(pm);
    }
    fg.add(new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), goldRibbonMat));
    hatGroup.add(fg);
  }

  headPivot.add(hatGroup);

  // 6. Graceful articulated arms & hands
  const buildHand = () => {
    const hg = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 8), skinMat);
    palm.scale.set(0.92, 1.18, 0.62);
    hg.add(palm);
    for (let f = 0; f < 3; f++) {
      const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.005, 0.032, 6), skinMat);
      finger.position.set((f - 1) * 0.013, -0.032, 0.004);
      finger.rotation.x = -0.25;
      hg.add(finger);
    }
    return hg;
  };

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.19, 0.32, 0.01);
  rightArmPivot.rotation.set(-0.6, -0.18, 2.38);
  const shoulderR = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), skinMat);
  const upperArmR = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.28, 12), skinMat);
  upperArmR.position.y = -0.14;
  rightArmPivot.add(shoulderR, upperArmR);

  const foreArmR = new THREE.Group();
  foreArmR.position.set(0, -0.27, 0);
  foreArmR.rotation.set(-0.45, 0, -0.95);
  const elbowR = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), skinMat);
  const lowerR = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.021, 0.265, 12), skinMat);
  lowerR.position.y = -0.132;
  const handR = buildHand();
  handR.position.y = -0.275;
  foreArmR.add(elbowR, lowerR, handR);
  rightArmPivot.add(foreArmR);
  torsoPivot.add(rightArmPivot);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.19, 0.32, 0.01);
  leftArmPivot.rotation.set(0.18, 0.22, -0.58);
  const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), skinMat);
  const upperArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.28, 12), skinMat);
  upperArmL.position.y = -0.14;
  leftArmPivot.add(shoulderL, upperArmL);

  const foreArmL = new THREE.Group();
  foreArmL.position.set(0, -0.27, 0);
  foreArmL.rotation.set(-0.42, 0, -0.26);
  const elbowL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), skinMat);
  const lowerL = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.021, 0.265, 12), skinMat);
  lowerL.position.y = -0.132;
  const handL = buildHand();
  handL.position.y = -0.275;
  foreArmL.add(elbowL, lowerL, handL);
  leftArmPivot.add(foreArmL);
  torsoPivot.add(leftArmPivot);

  const displaceRibbon = (
    geo: THREE.BufferGeometry,
    base: Float32Array,
    time: number,
    breeze: number,
    dirX: number,
    dirZ: number,
    phase: number,
    amp: number
  ) => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < pos.count; i++) {
      const ix = i * 3;
      const bx = base[ix];
      const by = base[ix + 1];
      const bz = base[ix + 2];
      const t = Math.min(1, Math.abs(by) / 0.72);
      const flutter =
        Math.sin(time * 5.1 - t * 5.5 + phase) * amp * t * breeze +
        Math.cos(time * 8.2 - t * 8.0 + phase * 1.4) * (amp * 0.36) * t * breeze;
      arr[ix] = bx + dirX * t * t * 0.56 * breeze + flutter;
      arr[ix + 1] = by * (1 - t * 0.15 * breeze);
      arr[ix + 2] = bz + dirZ * t * t * 0.26 * breeze + flutter * 0.52;
    }
    pos.needsUpdate = true;
  };

  const billowSkirt = (
    geo: THREE.BufferGeometry,
    base: Float32Array,
    time: number,
    breeze: number,
    phaseOffset: number,
    ampScale: number
  ) => {
    const sAttr = geo.attributes.position as THREE.BufferAttribute;
    const sArr = sAttr.array as Float32Array;
    for (let i = 0; i < sAttr.count; i++) {
      const ix = i * 3;
      const bx = base[ix];
      const by = base[ix + 1];
      const bz = base[ix + 2];
      const t = THREE.MathUtils.clamp((1.08 - by) / 0.99, 0, 1);
      const ang = Math.atan2(bz, bx);
      const billow =
        (0.18 +
          Math.sin(time * 2.5 + ang * 2.0 + t * 3.2 + phaseOffset) * 0.12 +
          Math.cos(time * 4.0 - ang * 3.0 + phaseOffset) * 0.045) *
        t *
        t *
        breeze *
        ampScale;
      sArr[ix] = bx + billow;
      sArr[ix + 1] = by + Math.sin(time * 2.8 + ang * 3.0 + phaseOffset) * 0.026 * t * breeze;
      sArr[ix + 2] =
        bz + Math.sin(time * 2.1 + ang * 2.5 + phaseOffset) * 0.09 * t * t * breeze * ampScale;
    }
    sAttr.needsUpdate = true;
  };

  return {
    root,
    update: (time: number, breezeStrength: number, zPos: number) => {
      const gy = groundHeightAt(0, zPos);
      // Graceful drifting step & weight shift across the sunlit meadow path
      const driftX = Math.sin(time * 0.56) * 0.44 + Math.sin(time * 1.12) * 0.08;
      root.position.set(driftX, gy, zPos);

      const breath = Math.sin(time * 2.1);
      const stepLilt = Math.abs(Math.sin(time * 1.12)) * 0.048;
      const laughBounce = Math.abs(Math.sin(time * 3.3)) * 0.028;
      const bodyTurn = Math.sin(time * 0.52) * 0.48 + Math.sin(time * 1.04) * 0.08;
      const bodyTurnVel = Math.cos(time * 0.52) * 0.25;

      bodyGroup.position.y = stepLilt + laughBounce * 0.45;
      bodyGroup.rotation.y = bodyTurn;

      // Fluid expressive torso sway & counter-twist
      torsoPivot.rotation.z = Math.sin(time * 1.12) * 0.095;
      torsoPivot.rotation.x = 0.032 + breath * 0.038 + Math.sin(time * 0.78) * 0.03;
      torsoPivot.rotation.y = -bodyTurn * 0.28 + Math.sin(time * 0.92) * 0.14;

      // Joyful head turn looking back warmly toward the protagonist while laughing
      headPivot.rotation.z = -0.04 + Math.sin(time * 1.56 + 0.5) * 0.105;
      headPivot.rotation.y = -bodyTurn * 0.55 + Math.sin(time * 0.88) * 0.16;
      headPivot.rotation.x = -0.075 + laughBounce * 1.9 + Math.sin(time * 1.7) * 0.035;

      // Right arm gently steadies her wide-brimmed hat against stronger gusts
      rightArmPivot.rotation.x = -0.6 + Math.sin(time * 1.8) * 0.09 + laughBounce * 1.2;
      rightArmPivot.rotation.z = 2.38 + Math.sin(time * 1.35) * 0.11 + breezeStrength * 0.05;
      foreArmR.rotation.z = -0.95 + Math.sin(time * 2.1) * 0.12;

      // Left arm floats, waves, and dances gracefully in the golden breeze
      leftArmPivot.rotation.z = -0.78 - Math.sin(time * 1.45) * 0.36 - breezeStrength * 0.08;
      leftArmPivot.rotation.x = 0.06 + Math.cos(time * 1.12) * 0.26;
      leftArmPivot.rotation.y = 0.22 + Math.sin(time * 0.88) * 0.28;
      foreArmL.rotation.x = -0.52 + Math.sin(time * 1.75 + 0.6) * 0.28;
      foreArmL.rotation.z = -0.22 + Math.cos(time * 1.45) * 0.22;
      handL.rotation.z = Math.sin(time * 2.6) * 0.28;

      // Subtle playful leg sway hidden under billowing dress
      legL.rotation.x = Math.sin(time * 1.12) * 0.09;
      legR.rotation.x = -Math.sin(time * 1.12) * 0.09;

      // Hat reacts naturally to wind gusts and body turns
      hatGroup.rotation.z = 0.08 + Math.sin(time * 2.4) * 0.042 * breezeStrength - torsoPivot.rotation.z * 0.35;
      hatGroup.rotation.x = -0.24 + Math.cos(time * 1.9) * 0.032 * breezeStrength;

      // Dramatic sweeping billows & trailing chiffon veil lag behind her turns
      billowSkirt(innerSkirt.geo, innerSkirt.base, time * 1.18, breezeStrength * 1.28, 0.0, 1.18);
      billowSkirt(hemTrimGeo, hemTrimBase, time * 1.18, breezeStrength * 1.28, 0.0, 1.18);
      billowSkirt(outerSkirt.geo, outerSkirt.base, time * 1.25, breezeStrength * 1.42, 0.9, 1.46);
      outerSkirtMesh.rotation.y = 0.25 + Math.sin(time * 0.95) * 0.24 - bodyTurnVel * 0.55;

      displaceRibbon(tailGeoA, tailBaseA, time * 1.2, breezeStrength * 1.22, 1.02, -0.42, 0.2, 0.145);
      displaceRibbon(tailGeoB, tailBaseB, time * 1.2, breezeStrength * 1.22, 0.88, -0.52, 1.4, 0.13);

      for (const strand of hairStrands) {
        displaceRibbon(
          strand.geo,
          strand.base,
          time * 1.22,
          breezeStrength * 1.28,
          0.86 + strand.side * 0.18 - bodyTurnVel * 0.45,
          -0.48,
          strand.phase,
          0.105
        );
      }

      haloMat.opacity = 0.27 + Math.sin(time * 1.45) * 0.05;
    },
    dispose: () => {
      dressTex.dispose();
      faceTex.dispose();
      haloTex.dispose();
      shadowTex.dispose();
      innerSkirt.geo.dispose();
      hemTrimGeo.dispose();
      outerSkirt.geo.dispose();
      tailGeoA.dispose();
      tailGeoB.dispose();
      for (const s of hairStrands) {
        s.geo.dispose();
      }
    },
  };
}

export interface ProtagonistArmsAsset {
  root: THREE.Group;
  update: (
    camera: THREE.PerspectiveCamera,
    time: number,
    walkT: number,
    stepPhase: number
  ) => void;
  updateInspect: (
    camera: THREE.PerspectiveCamera,
    time: number,
    liftT: number,
    turnPhase: number
  ) => void;
  updateCoffeeReach: (
    camera: THREE.PerspectiveCamera,
    time: number,
    reachT: number,
    sipT: number,
    holdingMug?: boolean,
    coffeeLevel?: number
  ) => void;
  updateCoatAndDoor: (
    camera: THREE.PerspectiveCamera,
    time: number,
    reachCoatT: number,
    putOnT: number,
    pushDoorT: number
  ) => void;
  updateChaseArms: (
    camera: THREE.PerspectiveCamera,
    time: number,
    intensity: number,
    pushOut?: number
  ) => void;
  setWearingCoat: (wearing: boolean) => void;
}

/**
 * Stylized, anatomically graceful first-person POV arms & reaching hands:
 * - Sculpted beveled trapezoidal ExtrudeGeometry palms (narrow wrist, slanted knuckle line)
 * - Elliptical tapered LatheGeometry forearms tucked inside rolled-up linen cuffs with brass button
 * - Vintage leather & brass wristwatch with dial hands on the left wrist
 * - Seamless CapsuleGeometry 3-joint fingers & outward-splayed 2-joint thumb (no bulging balls)
 * - Graceful 3/4 inward reaching pose (thumbs slightly up, palms cradling toward the horizon)
 */
export function createProtagonistArms(): ProtagonistArmsAsset {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: '#e5b394',
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.42,
    sheenColor: new THREE.Color('#ffe2c2'),
  });
  attachGoldenRimLight(skinMat, '#ffebb8', 0.44, 2.6);

  const nailMat = new THREE.MeshPhysicalMaterial({
    color: '#f5d2c4',
    roughness: 0.28,
    metalness: 0.0,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
  });

  const sleeveMat = new THREE.MeshPhysicalMaterial({
    color: '#2a3548',
    roughness: 0.88,
    metalness: 0.0,
    sheen: 0.46,
    sheenColor: new THREE.Color('#6b84ab'),
  });
  attachGoldenRimLight(sleeveMat, '#d8e6ff', 0.22, 3.0);

  const cuffTrimMat = new THREE.MeshStandardMaterial({
    color: '#485975',
    roughness: 0.78,
    metalness: 0.0,
  });

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: '#e8b954',
    metalness: 0.92,
    roughness: 0.2,
    clearcoat: 0.7,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: '#4a2e20',
    roughness: 0.62,
    metalness: 0.05,
  });

  const watchDialMat = new THREE.MeshStandardMaterial({
    color: '#f7f2e6',
    roughness: 0.35,
    metalness: 0.0,
  });

  interface FingerRig {
    basePivot: THREE.Group;
    midPivot: THREE.Group;
    tipPivot: THREE.Group;
    curlBias: number;
    spreadY: number;
    waveOffset: number;
  }

  interface ArmRig {
    pivot: THREE.Group;
    handPivot: THREE.Group;
    thumbBase: THREE.Group;
    thumbTip: THREE.Group;
    fingers: FingerRig[];
  }

  // Smooth tapered forearm profile (wider near cuff -> slender elliptical wrist)
  const forearmProfile = [
    new THREE.Vector2(0.052, -0.15),
    new THREE.Vector2(0.046, -0.065),
    new THREE.Vector2(0.039, 0.02),
    new THREE.Vector2(0.032, 0.11),
    new THREE.Vector2(0.029, 0.15),
  ];
  const forearmLathe = new THREE.LatheGeometry(forearmProfile, 24);
  forearmLathe.rotateX(-Math.PI / 2);
  forearmLathe.scale(1.0, 0.76, 1.0);

  const createPalmGeometry = (side: -1 | 1): THREE.ExtrudeGeometry => {
    const pts: Array<[number, number]> = [
      [-0.025 * side, 0.002],
      [-0.037 * side, 0.024],
      [-0.039 * side, 0.054],
      [-0.031 * side, 0.087],
      [-0.010 * side, 0.092],
      [0.011 * side, 0.088],
      [0.030 * side, 0.079],
      [0.035 * side, 0.045],
      [0.026 * side, 0.002],
    ];
    // Keep counter-clockwise winding for both hands so normals always face outward
    const ordered = side === 1 ? pts : [...pts].reverse();
    const shape = new THREE.Shape();
    shape.moveTo(ordered[0][0], ordered[0][1]);
    for (let i = 1; i < ordered.length; i++) {
      shape.lineTo(ordered[i][0], ordered[i][1]);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.0055,
      bevelSegments: 4,
      curveSegments: 12,
    });
    // Center thickness at z = 0, then map shape +Y -> -Z (forward) and +Z -> +Y (dorsal)
    geo.translate(0, 0, -0.006);
    geo.rotateX(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  };

  const makeCapsuleSeg = (radius: number, length: number): THREE.CapsuleGeometry => {
    const g = new THREE.CapsuleGeometry(radius, length, 5, 12);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, -length * 0.5);
    return g;
  };

  const buildPovArm = (side: -1 | 1): ArmRig => {
    const pivot = new THREE.Group();

    // Rolled linen shirt sleeve with layered cuff fold, trim piping & button tab
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.068, 0.34, 20),
      sleeveMat
    );
    sleeve.rotation.x = Math.PI / 2;
    sleeve.scale.set(1.0, 1.0, 0.86);
    sleeve.position.set(0, 0, 0.22);
    pivot.add(sleeve);

    const cuffOuter = new THREE.Mesh(
      new THREE.TorusGeometry(0.057, 0.014, 12, 24),
      sleeveMat
    );
    cuffOuter.scale.set(1.0, 0.86, 1.0);
    cuffOuter.position.set(0, 0, 0.062);
    const cuffEdge = new THREE.Mesh(
      new THREE.TorusGeometry(0.055, 0.0045, 8, 24),
      cuffTrimMat
    );
    cuffEdge.scale.set(1.0, 0.86, 1.0);
    cuffEdge.position.set(0, 0, 0.049);
    pivot.add(cuffOuter, cuffEdge);

    // Rolled-sleeve button tab + brass button on outer forearm
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.022, 0.064), cuffTrimMat);
    tab.position.set(side * 0.059, 0.01, 0.076);
    const button = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0075, 0.0075, 0.0055, 12),
      brassMat
    );
    button.rotation.z = Math.PI / 2;
    button.position.set(side * 0.066, 0.01, 0.064);
    pivot.add(tab, button);

    // Smooth elliptical bare forearm reaching forward (-Z)
    const forearm = new THREE.Mesh(forearmLathe, skinMat);
    forearm.position.set(0, 0, -0.075);
    pivot.add(forearm);

    // Vintage leather & brass wristwatch hugging the elliptical left wrist
    if (side === -1) {
      const watchGroup = new THREE.Group();
      watchGroup.position.set(0, 0, -0.175);
      const strap = new THREE.Mesh(
        new THREE.TorusGeometry(0.032, 0.0058, 8, 24),
        leatherMat
      );
      strap.scale.set(1.02, 0.78, 1.45);
      const bezel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0175, 0.0175, 0.0065, 20),
        brassMat
      );
      bezel.position.set(0, 0.026, 0);
      const dial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.0075, 18),
        watchDialMat
      );
      dial.position.set(0, 0.0265, 0);
      const handHour = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.001, 0.0075), sleeveMat);
      handHour.position.set(-0.002, 0.031, -0.0018);
      handHour.rotation.y = 0.65;
      const handMin = new THREE.Mesh(new THREE.BoxGeometry(0.0015, 0.001, 0.0108), sleeveMat);
      handMin.position.set(0.0022, 0.0312, 0.002);
      handMin.rotation.y = -0.8;
      watchGroup.add(strap, bezel, dial, handHour, handMin);
      pivot.add(watchGroup);
    }

    // Articulated wrist joint & sculpted beveled palm
    const handPivot = new THREE.Group();
    handPivot.position.set(0, 0, -0.22);
    pivot.add(handPivot);

    // Soft wrist bridge so palm connects cleanly with zero seam
    const wristBridge = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 10), skinMat);
    wristBridge.scale.set(1.05, 0.66, 0.85);
    wristBridge.position.set(0, 0, -0.002);
    handPivot.add(wristBridge);

    // Beveled anatomical palm
    const palmMesh = new THREE.Mesh(createPalmGeometry(side), skinMat);
    handPivot.add(palmMesh);

    // Gently blended thenar (thumb base) & hypothenar (pinky heel) palm pads
    const thenarPad = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), skinMat);
    thenarPad.scale.set(0.88, 0.56, 1.38);
    thenarPad.position.set(-side * 0.023, -0.008, -0.033);
    handPivot.add(thenarPad);

    const heelPad = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), skinMat);
    heelPad.scale.set(0.88, 0.52, 1.48);
    heelPad.position.set(side * 0.018, -0.006, -0.032);
    handPivot.add(heelPad);

    // Anatomically oriented 2-joint opposing thumb splayed OUTWARD from the radial edge
    const thumbBase = new THREE.Group();
    thumbBase.position.set(-side * 0.035, -0.006, -0.025);
    const thumbS1 = new THREE.Mesh(makeCapsuleSeg(0.0108, 0.035), skinMat);

    const thumbTip = new THREE.Group();
    thumbTip.position.set(0, 0, -0.035);
    const thumbS2 = new THREE.Mesh(makeCapsuleSeg(0.0088, 0.028), skinMat);
    const thumbNail = new THREE.Mesh(new THREE.SphereGeometry(0.0058, 8, 6), nailMat);
    thumbNail.scale.set(0.84, 0.26, 1.3);
    thumbNail.position.set(0, 0.0084, -0.026);
    thumbTip.add(thumbS2, thumbNail);

    thumbBase.add(thumbS1, thumbTip);
    handPivot.add(thumbBase);

    // 4 seamless CapsuleGeometry 3-joint fingers following the natural knuckle arch
    const fingerSpecs = [
      { x: -0.028, y: 0.002, z: -0.087, l1: 0.038, l2: 0.025, l3: 0.020, r: 0.0084, splay: 0.11, bias: 0.04, wave: 0.0 },
      { x: -0.0095, y: 0.005, z: -0.092, l1: 0.043, l2: 0.028, l3: 0.022, r: 0.0088, splay: 0.02, bias: 0.12, wave: 0.24 },
      { x: 0.010, y: 0.003, z: -0.088, l1: 0.039, l2: 0.025, l3: 0.020, r: 0.0083, splay: -0.05, bias: 0.24, wave: 0.48 },
      { x: 0.029, y: -0.002, z: -0.079, l1: 0.029, l2: 0.020, l3: 0.017, r: 0.0072, splay: -0.14, bias: 0.34, wave: 0.72 },
    ];
    const fingers: FingerRig[] = [];

    for (const spec of fingerSpecs) {
      const basePivot = new THREE.Group();
      basePivot.position.set(spec.x * side, spec.y, spec.z);

      const seg1 = new THREE.Mesh(makeCapsuleSeg(spec.r, spec.l1), skinMat);
      basePivot.add(seg1);

      const midPivot = new THREE.Group();
      midPivot.position.set(0, 0, -spec.l1);
      const seg2 = new THREE.Mesh(makeCapsuleSeg(spec.r * 0.9, spec.l2), skinMat);
      midPivot.add(seg2);

      const tipPivot = new THREE.Group();
      tipPivot.position.set(0, 0, -spec.l2);
      const seg3 = new THREE.Mesh(makeCapsuleSeg(spec.r * 0.79, spec.l3), skinMat);

      const nail = new THREE.Mesh(new THREE.SphereGeometry(spec.r * 0.6, 8, 6), nailMat);
      nail.scale.set(0.84, 0.25, 1.32);
      nail.position.set(0, spec.r * 0.76, -spec.l3 * 0.88);
      tipPivot.add(seg3, nail);

      midPivot.add(tipPivot);
      basePivot.add(midPivot);
      handPivot.add(basePivot);

      fingers.push({
        basePivot,
        midPivot,
        tipPivot,
        curlBias: spec.bias,
        spreadY: spec.splay * side,
        waveOffset: spec.wave,
      });
    }

    root.add(pivot);
    return { pivot, handPivot, thumbBase, thumbTip, fingers };
  };

  const rightArm = buildPovArm(1);
  const leftArm = buildPovArm(-1);

  // TRUE HOLLOW OPEN porcelain coffee mug (matches table mug in soloLocoOner.ts)
  // Using openEnded:true so NO opaque white top cap hides the dark hot steaming coffee inside!
  const heldMugGroup = new THREE.Group();
  const heldMugMat = new THREE.MeshPhysicalMaterial({ color: '#f4eee2', roughness: 0.26, clearcoat: 0.55 });
  const heldMugInnerMat = new THREE.MeshStandardMaterial({ color: '#d8cfc0', roughness: 0.52, side: THREE.BackSide });
  const heldMugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.052, 0.128, 24, 1, true), heldMugMat);
  const heldMugInner = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.046, 0.124, 24, 1, true), heldMugInnerMat);
  const heldMugBottom = new THREE.Mesh(new THREE.CircleGeometry(0.052, 24).rotateX(Math.PI / 2), heldMugMat);
  heldMugBottom.position.y = -0.064;
  const heldMugInnerRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.0605, 0.0055, 8, 24).rotateX(Math.PI / 2),
    heldMugMat
  );
  heldMugInnerRim.position.y = 0.064;
  const heldMugHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.034, 0.0088, 8, 18, Math.PI * 1.15),
    heldMugMat
  );
  heldMugHandle.rotation.z = -Math.PI * 0.56;
  heldMugHandle.position.set(0.062, 0, 0);
  const heldCoffeeMat = new THREE.MeshPhysicalMaterial({ color: '#241007', roughness: 0.06, clearcoat: 0.98 });
  const heldCoffeeLiquid = new THREE.Mesh(new THREE.CircleGeometry(0.0565, 22).rotateX(-Math.PI / 2), heldCoffeeMat);
  heldCoffeeLiquid.position.set(0, 0.052, 0);
  // Subtle warm golden-brown crema ring & rising steam wisps directly above hot coffee surface
  const cremaRing = new THREE.Mesh(
    new THREE.RingGeometry(0.036, 0.053, 22).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#8f5a32', transparent: true, opacity: 0.62, depthWrite: false })
  );
  cremaRing.position.y = 0.0535;
  const hotSteam = new THREE.Mesh(
    new THREE.SphereGeometry(0.044, 10, 8),
    new THREE.MeshBasicMaterial({ color: '#fff8ee', transparent: true, opacity: 0.28, depthWrite: false })
  );
  hotSteam.position.set(0, 0.12, 0);
  hotSteam.scale.set(1.1, 1.9, 1.1);
  heldMugGroup.add(
    heldMugBody,
    heldMugInner,
    heldMugBottom,
    heldMugInnerRim,
    heldMugHandle,
    heldCoffeeLiquid,
    cremaRing,
    hotSteam
  );
  heldMugGroup.position.set(-0.046, 0.038, -0.065);
  heldMugGroup.visible = false;
  rightArm.handPivot.add(heldMugGroup);

  return {
    root,
    update: (
      camera: THREE.PerspectiveCamera,
      time: number,
      walkT: number,
      stepPhase: number
    ) => {
      root.position.copy(camera.position);
      root.quaternion.copy(camera.quaternion);

      const rightRise = THREE.MathUtils.smoothstep(walkT, 0.02, 0.34);
      const leftRise = THREE.MathUtils.smoothstep(walkT, 0.16, 0.54);
      const desperation = THREE.MathUtils.smoothstep(walkT, 0.35, 1.0);

      const trembleR =
        (Math.sin(time * 9.2) * 0.0045 + Math.cos(time * 13.7) * 0.002) * rightRise;
      const trembleL =
        (Math.cos(time * 8.6) * 0.0045 + Math.sin(time * 12.9) * 0.002) * leftRise;
      const breathBob = Math.sin(stepPhase * 0.5) * 0.02 * walkT;

      const graspR =
        (Math.sin(time * 1.9 - 0.4) * 0.5 + 0.5) * (0.35 + desperation * 0.5);
      const graspL =
        (Math.sin(time * 1.7 + 0.8) * 0.5 + 0.5) * (0.28 + desperation * 0.48);

      // Right arm: graceful 3/4 reaching silhouette (thumb tilted UP, palm angled inward)
      const rReach = 0.16 * rightRise + Math.sin(time * 1.9) * 0.042 * desperation;
      rightArm.pivot.position.set(
        0.29 - rightRise * 0.075 + trembleR,
        -0.38 + rightRise * 0.215 + breathBob + trembleR * 0.5,
        -0.25 - rReach
      );
      rightArm.pivot.rotation.set(
        0.16 + Math.sin(time * 1.9) * 0.055,
        0.16 + rightRise * 0.085,
        -0.08
      );
      rightArm.handPivot.rotation.set(
        0.04 + graspR * 0.14,
        -0.05,
        -0.68 + rightRise * 0.1 + Math.sin(time * 2.2) * 0.06
      );
      // Outward thumb (+Y rotates -Z toward -X on right hand)
      rightArm.thumbBase.rotation.set(
        -0.14 - graspR * 0.22,
        0.54 - graspR * 0.14,
        0.48
      );
      rightArm.thumbTip.rotation.set(-0.18 - graspR * 0.34, 0, 0);

      for (const f of rightArm.fingers) {
        const staggered =
          (Math.sin(time * 1.9 - 0.4 - f.waveOffset) * 0.5 + 0.5) *
          (0.35 + desperation * 0.5);
        const curl = 0.14 + staggered * 0.58 + f.curlBias;
        f.basePivot.rotation.set(-curl * 0.52, f.spreadY * (1 - staggered * 0.55), 0);
        f.midPivot.rotation.set(-curl * 0.65, 0, 0);
        f.tipPivot.rotation.set(-curl * 0.45, 0, 0);
      }

      // Left arm: slightly lower echo reaching toward the glowing woman
      const lReach = 0.14 * leftRise + Math.sin(time * 1.7 + 1.1) * 0.036 * desperation;
      leftArm.pivot.position.set(
        -0.30 + leftRise * 0.08 + trembleL,
        -0.41 + leftRise * 0.19 - breathBob * 0.75 + trembleL * 0.5,
        -0.23 - lReach
      );
      leftArm.pivot.rotation.set(
        0.14 + Math.cos(time * 1.7) * 0.05,
        -0.15 - leftRise * 0.085,
        0.09
      );
      leftArm.handPivot.rotation.set(
        0.02 + graspL * 0.14,
        0.05,
        0.68 - leftRise * 0.1 + Math.cos(time * 2.0) * 0.06
      );
      // Outward thumb (-Y rotates -Z toward +X on left hand)
      leftArm.thumbBase.rotation.set(
        -0.14 - graspL * 0.22,
        -0.54 + graspL * 0.14,
        -0.48
      );
      leftArm.thumbTip.rotation.set(-0.18 - graspL * 0.34, 0, 0);

      for (const f of leftArm.fingers) {
        const staggered =
          (Math.sin(time * 1.7 + 0.8 - f.waveOffset) * 0.5 + 0.5) *
          (0.28 + desperation * 0.48);
        const curl = 0.14 + staggered * 0.55 + f.curlBias;
        f.basePivot.rotation.set(-curl * 0.52, f.spreadY * (1 - staggered * 0.55), 0);
        f.midPivot.rotation.set(-curl * 0.65, 0, 0);
        f.tipPivot.rotation.set(-curl * 0.45, 0, 0);
      }

      root.visible = walkT > 0.015;
    },
    updateInspect: (
      camera: THREE.PerspectiveCamera,
      time: number,
      liftT: number,
      turnPhase: number
    ) => {
      root.position.copy(camera.position);
      root.quaternion.copy(camera.quaternion);

      const rise = THREE.MathUtils.smoothstep(liftT, 0, 1);
      const breath = Math.sin(time * 0.95) * 0.006;
      // Smooth slow groggy forearm pronation/supination (palms up -> gentle turn -> relax back)
      // Forearm carries most of the twist so the wrist stays anatomically natural!
      const flipCurve = Math.sin(turnPhase * Math.PI); // 0 -> 1 -> 0 once slowly
      const supinate = THREE.MathUtils.lerp(-0.42, 0.72, flipCurve);
      const gentleFlex = Math.sin(turnPhase * Math.PI * 1.4) * 0.14;

      rightArm.pivot.position.set(
        0.24 - rise * 0.075,
        -0.44 + rise * 0.215 + breath,
        -0.29 - rise * 0.09
      );
      rightArm.pivot.rotation.set(
        0.28 - rise * 0.16,
        0.16 + flipCurve * 0.08,
        supinate * 0.65 - 0.18
      );
      rightArm.handPivot.rotation.set(
        0.08 + gentleFlex * 0.18,
        -0.06,
        supinate * 0.28 - 0.28
      );
      rightArm.thumbBase.rotation.set(-0.14 - gentleFlex * 0.1, 0.5, 0.44);
      rightArm.thumbTip.rotation.set(-0.14 - gentleFlex * 0.16, 0, 0);
      for (const f of rightArm.fingers) {
        const curl = 0.2 + gentleFlex * 0.28 + f.curlBias * 0.55;
        f.basePivot.rotation.set(-curl * 0.42, f.spreadY * 0.85, 0);
        f.midPivot.rotation.set(-curl * 0.52, 0, 0);
        f.tipPivot.rotation.set(-curl * 0.36, 0, 0);
      }

      leftArm.pivot.position.set(
        -0.24 + rise * 0.072,
        -0.46 + rise * 0.195 - breath * 0.5,
        -0.28 - rise * 0.08
      );
      leftArm.pivot.rotation.set(
        0.26 - rise * 0.14,
        -0.14 - flipCurve * 0.06,
        -supinate * 0.58 + 0.18
      );
      leftArm.handPivot.rotation.set(
        0.07 + gentleFlex * 0.15,
        0.05,
        -supinate * 0.24 + 0.26
      );
      leftArm.thumbBase.rotation.set(-0.14 - gentleFlex * 0.08, -0.48, -0.42);
      leftArm.thumbTip.rotation.set(-0.14 - gentleFlex * 0.14, 0, 0);
      for (const f of leftArm.fingers) {
        const curl = 0.18 + gentleFlex * 0.24 + f.curlBias * 0.55;
        f.basePivot.rotation.set(-curl * 0.4, f.spreadY * 0.85, 0);
        f.midPivot.rotation.set(-curl * 0.5, 0, 0);
        f.tipPivot.rotation.set(-curl * 0.34, 0, 0);
      }

      root.visible = rise > 0.015;
    },
    updateCoffeeReach: (
      camera: THREE.PerspectiveCamera,
      time: number,
      reachT: number,
      sipT: number,
      holdingMug = false,
      coffeeLevel = 1.0
    ) => {
      root.position.copy(camera.position);
      root.quaternion.copy(camera.quaternion);
      const lift = THREE.MathUtils.smoothstep(reachT, 0, 1);
      const sip = THREE.MathUtils.smoothstep(sipT, 0, 1);
      const breath = Math.sin(time * 1.1) * 0.005;

      // Calm right hand reaches straight down-forward onto the ceramic mug handle,
      // cradles the warm mug steadily up to lips, tilts smoothly to drink, and returns cleanly.
      rightArm.pivot.position.set(
        THREE.MathUtils.lerp(0.24, 0.045, lift * 0.72 + sip * 0.28),
        THREE.MathUtils.lerp(-0.46, -0.18 + sip * 0.105, lift) + breath,
        THREE.MathUtils.lerp(-0.22, -0.45 + sip * 0.18, lift)
      );
      rightArm.pivot.rotation.set(
        THREE.MathUtils.lerp(0.22, -0.08 + sip * 0.22, lift),
        THREE.MathUtils.lerp(0.08, 0.22, lift),
        -0.36 - sip * 0.18
      );
      rightArm.handPivot.rotation.set(0.06 + sip * 0.24, -0.12, -0.62 - sip * 0.22);
      rightArm.thumbBase.rotation.set(-0.28, 0.5, 0.44);
      rightArm.thumbTip.rotation.set(-0.42, 0, 0);
      for (const f of rightArm.fingers) {
        const grip = holdingMug ? 0.92 : 0.34 + lift * 0.46;
        const curl = grip + f.curlBias * 0.24;
        f.basePivot.rotation.set(-curl * 0.58, f.spreadY * 0.22, 0);
        f.midPivot.rotation.set(-curl * 0.74, 0, 0);
        f.tipPivot.rotation.set(-curl * 0.54, 0, 0);
      }

      // Keep hollow open mug visibly FULL of hot dark steaming coffee, tilted slightly toward lens!
      // Lower only slightly (1.0 -> 0.86) for ONE careful small sip of hot coffee!
      heldMugGroup.visible = holdingMug;
      if (holdingMug) {
        const lvl = THREE.MathUtils.clamp(coffeeLevel, 0.78, 1.0);
        const liquidY = THREE.MathUtils.lerp(0.024, 0.052, (lvl - 0.78) / 0.22);
        heldCoffeeLiquid.position.y = liquidY;
        cremaRing.position.y = liquidY + 0.0015;
        hotSteam.position.y = 0.115 + ((time * 0.35) % 0.055);
        hotSteam.scale.setScalar(0.88 + Math.sin(time * 3.2) * 0.18);
        // Angle the open rim gently toward camera so dark hot coffee & crema are clearly visible!
        heldMugGroup.rotation.set(0.26 + sip * 0.22, 0.14, 0.56 + sip * 0.16);
      }

      // Left arm stays quietly down resting near hip/table edge
      leftArm.pivot.position.set(-0.34, -0.54, -0.2);
      leftArm.pivot.rotation.set(0.32, -0.12, 0.15);
      root.visible = lift > 0.015;
    },
    updateCoatAndDoor: (
      camera: THREE.PerspectiveCamera,
      time: number,
      reachCoatT: number,
      putOnT: number,
      pushDoorT: number
    ) => {
      heldMugGroup.visible = false;
      root.position.copy(camera.position);
      root.quaternion.copy(camera.quaternion);
      const breath = Math.sin(time * 1.15) * 0.005;

      if (putOnT > 0.01) {
        // Putting jacket on: both forearms pull smoothly back-and-down across sides of frame as sleeves slide up
        const slide = Math.sin(putOnT * Math.PI);
        rightArm.pivot.position.set(
          0.22 + slide * 0.05,
          -0.38 + slide * 0.15 + breath,
          -0.25 - slide * 0.12
        );
        rightArm.pivot.rotation.set(0.08 - slide * 0.12, 0.18, -0.35);
        rightArm.handPivot.rotation.set(0.12, 0, -0.25);

        leftArm.pivot.position.set(
          -0.22 - slide * 0.05,
          -0.38 + slide * 0.15 + breath,
          -0.25 - slide * 0.12
        );
        leftArm.pivot.rotation.set(0.08 - slide * 0.12, -0.18, 0.35);
        leftArm.handPivot.rotation.set(0.12, 0, 0.25);

        [rightArm, leftArm].forEach((arm) => {
          for (const f of arm.fingers) {
            const c = 0.52 + slide * 0.25;
            f.basePivot.rotation.set(-c * 0.55, f.spreadY * 0.25, 0);
            f.midPivot.rotation.set(-c * 0.65, 0, 0);
            f.tipPivot.rotation.set(-c * 0.45, 0, 0);
          }
        });
        root.visible = true;
        return;
      }

      if (reachCoatT > 0.01) {
        // Left hand reaches straight onto the hanging coat shoulder on the peg and pulls it smoothly down/back!
        const rc = THREE.MathUtils.smoothstep(reachCoatT, 0, 1);
        leftArm.pivot.position.set(
          THREE.MathUtils.lerp(-0.28, -0.14, rc),
          THREE.MathUtils.lerp(-0.44, -0.09, rc) + breath,
          THREE.MathUtils.lerp(-0.2, -0.52, rc)
        );
        leftArm.pivot.rotation.set(-0.12 * rc, 0.28 * rc, 0.22);
        leftArm.handPivot.rotation.set(0.12, 0.08, 0.42);
        for (const f of leftArm.fingers) {
          const c = 0.28 + rc * 0.68;
          f.basePivot.rotation.set(-c * 0.56, f.spreadY * 0.3, 0);
          f.midPivot.rotation.set(-c * 0.68, 0, 0);
          f.tipPivot.rotation.set(-c * 0.48, 0, 0);
        }
        rightArm.pivot.position.set(0.36, -0.56, -0.18);
        root.visible = rc > 0.015;
        return;
      }

      if (pushDoorT > 0.01) {
        // Right hand extends FIRST straight onto the door handle / wooden panel, pushing cleanly forward!
        const pd = THREE.MathUtils.smoothstep(pushDoorT, 0, 1);
        rightArm.pivot.position.set(
          THREE.MathUtils.lerp(0.26, 0.14, pd),
          THREE.MathUtils.lerp(-0.42, -0.14, pd) + breath,
          THREE.MathUtils.lerp(-0.18, -0.56, pd)
        );
        rightArm.pivot.rotation.set(-0.08 * pd, 0.1, -0.1);
        rightArm.handPivot.rotation.set(0.68 * pd, 0, -0.16);
        for (const f of rightArm.fingers) {
          f.basePivot.rotation.set(-0.08, f.spreadY * 0.72, 0);
          f.midPivot.rotation.set(-0.1, 0, 0);
          f.tipPivot.rotation.set(-0.06, 0, 0);
        }
        leftArm.pivot.position.set(-0.36, -0.56, -0.18);
        root.visible = pd > 0.015;
        return;
      }

      root.visible = false;
    },
    updateChaseArms: (
      camera: THREE.PerspectiveCamera,
      time: number,
      intensity: number,
      pushOut = 0
    ) => {
      heldMugGroup.visible = false;
      root.position.copy(camera.position);
      root.quaternion.copy(camera.quaternion);
      const a = THREE.MathUtils.clamp(intensity, 0, 1);
      const pump = Math.sin(time * 13.5);
      // Natural REAL runner form: bent elbows (~90°) tucked cleanly low beside the ribs,
      // pumping rhythmically forward/back (ZERO outstretched zombie reaching arms!).
      const shoulderSwing = pump * 0.13 * a;
      const elbowRise = Math.abs(pump) * 0.052 * a + pushOut * 0.008;

      rightArm.pivot.position.set(
        0.34 - a * 0.025,
        -0.52 + a * 0.085 + elbowRise,
        -0.06 + shoulderSwing
      );
      rightArm.pivot.rotation.set(0.46 + pump * 0.28 * a, 0.1, -0.18);
      rightArm.handPivot.rotation.set(0.24, -0.06, -0.32);

      leftArm.pivot.position.set(
        -0.34 + a * 0.025,
        -0.52 + a * 0.085 + elbowRise,
        -0.06 - shoulderSwing
      );
      leftArm.pivot.rotation.set(0.46 - pump * 0.28 * a, -0.1, 0.18);
      leftArm.handPivot.rotation.set(0.24, 0.06, 0.32);

      // Relaxed cupped runner fists (never clawing or reaching out!)
      [rightArm, leftArm].forEach((arm) => {
        for (const f of arm.fingers) {
          const c = 0.84;
          f.basePivot.rotation.set(-c * 0.56, f.spreadY * 0.2, 0);
          f.midPivot.rotation.set(-c * 0.68, 0, 0);
          f.tipPivot.rotation.set(-c * 0.48, 0, 0);
        }
      });
      root.visible = a > 0.015;
    },
    setWearingCoat: (wearing: boolean) => {
      if (wearing) {
        sleeveMat.color.set('#1c222b');
        cuffTrimMat.color.set('#161b22');
      } else {
        sleeveMat.color.set('#2a3548');
        cuffTrimMat.color.set('#485975');
      }
    },
  };
}
