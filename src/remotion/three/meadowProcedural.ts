import * as THREE from 'three';

/** Deterministic seeded PRNG (Mulberry32) so every Remotion frame is repeatable. */
export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Shared deterministic ground elevation across the endless meadow.
 * Gentle organic swells, softly flattened along the hero corridor and rising
 * into a distant knoll beneath the lone gigantic oak tree.
 */
export function groundHeightAt(x: number, z: number): number {
  const rollA = Math.sin(x * 0.032 + 0.5) * Math.cos(z * 0.028 - 0.3) * 1.15;
  const rollB = Math.sin(x * 0.075 - z * 0.045) * 0.32;
  const micro = Math.cos(x * 0.19 + z * 0.17) * 0.055;

  const dx = x - 36;
  const dz = z + 92;
  const treeKnoll = Math.exp(-(dx * dx + dz * dz) / 1450) * 3.1;

  const corridor = Math.exp(-(x * x) / 180) * 0.72;
  const raw = rollA + rollB + micro;
  return raw * (1 - corridor * 0.58) + treeKnoll;
}

/**
 * High-detail procedural 512x512 lush grass & earth albedo texture (sRGB)
 * with realistic olive-emerald depth, subtle clover specks, and directional turf strokes.
 */
export function createTerrainAlbedoTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rng = createSeededRandom(40219);

  if (ctx) {
    ctx.fillStyle = '#2b5f20';
    ctx.fillRect(0, 0, size, size);

    // Rich organic soil/moss/sun-warmed patches
    for (let i = 0; i < 320; i++) {
      const cx = rng() * size;
      const cy = rng() * size;
      const r = 16 + rng() * 68;
      const hue = 84 + rng() * 34;
      const sat = 36 + rng() * 24;
      const light = 17 + rng() * 20;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, `hsla(${hue}, ${sat}%, ${light}%, 0.28)`);
      grad.addColorStop(1, `hsla(${hue}, ${sat}%, ${light}%, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle earthy micro-flecks simulating soil peeking between grass roots
    for (let i = 0; i < 900; i++) {
      const x = rng() * size;
      const y = rng() * size;
      ctx.fillStyle =
        rng() > 0.45 ? 'rgba(34, 46, 20, 0.35)' : 'rgba(66, 56, 32, 0.18)';
      ctx.fillRect(x, y, 2 + rng() * 3, 2 + rng() * 3);
    }

    // Fine layered grass blades
    for (let i = 0; i < 5600; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const len = 5 + rng() * 16;
      const ang = -Math.PI * 0.5 + (rng() - 0.5) * 0.9;
      const hue = 78 + rng() * 38;
      const sat = 42 + rng() * 24;
      const light = 19 + rng() * 32;
      ctx.strokeStyle = `hsla(${hue}, ${sat}%, ${light}%, ${0.26 + rng() * 0.32})`;
      ctx.lineWidth = 0.8 + rng() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(32, 32);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural grayscale bump/roughness map for the grass terrain so oblique sunlight
 * picks up fine micro-relief instead of looking like a flat painted sheet.
 */
export function createTerrainBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rng = createSeededRandom(61209);

  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 3600; i++) {
      const v = 55 + Math.floor(rng() * 145);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rng() * size, rng() * size, 1.5 + rng() * 2.5, 4 + rng() * 8);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural furrowed oak bark texture (sRGB) for the giant distant tree.
 */
export function createBarkTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rng = createSeededRandom(9917);

  if (ctx) {
    ctx.fillStyle = '#473628';
    ctx.fillRect(0, 0, size, size);

    for (let x = 0; x < size; x += 3) {
      const shade = 16 + Math.floor(rng() * 28);
      ctx.fillStyle = `rgb(${shade + 40}, ${shade + 26}, ${shade + 14})`;
      ctx.fillRect(x, 0, 2 + rng() * 3, size);
    }

    for (let i = 0; i < 900; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const h = 12 + rng() * 52;
      ctx.fillStyle =
        rng() > 0.4 ? 'rgba(24, 17, 12, 0.48)' : 'rgba(112, 92, 68, 0.28)';
      ctx.fillRect(x, y, 1.2 + rng() * 2.4, h);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Alpha-cutout painted oak foliage cluster card texture (sRGB) so the gigantic
 * distant tree reads with crisp organic leafy silhouettes instead of blocky blobs.
 */
export function createFoliageClusterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rng = createSeededRandom(88421);

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const cx = size * 0.5;
    const cy = size * 0.5;

    // Dense overlapping natural oak leaf shapes clustered in an organic tuft
    for (let i = 0; i < 165; i++) {
      const angle = rng() * Math.PI * 2;
      const dist = Math.pow(rng(), 0.72) * (size * 0.36);
      const lx = cx + Math.cos(angle) * dist;
      const ly = cy + Math.sin(angle) * dist * 0.92;
      const rx = 10 + rng() * 16;
      const ry = 6 + rng() * 10;
      const rot = rng() * Math.PI;

      // Subtle inner darkness to sunlit upper-outer warmth
      const normDist = dist / (size * 0.36);
      const sunBias = (cy - ly) / (size * 0.45);
      const hue = 84 + rng() * 24 - sunBias * 10;
      const sat = 36 + rng() * 22;
      const light = Math.max(14, Math.min(58, 22 + normDist * 16 + sunBias * 14 + rng() * 12));

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.fillStyle = `hsl(${hue}, ${sat}%, ${light}%)`;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Bright flowing yellow linen/chiffon dress texture with realistic fine weave
 * and soft sunlit vertical drapery creases.
 */
export function createDressFabricTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rng = createSeededRandom(31104);

  if (ctx) {
    const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
    baseGrad.addColorStop(0, '#fff76b');
    baseGrad.addColorStop(0.45, '#ffea29');
    baseGrad.addColorStop(0.85, '#ffd40d');
    baseGrad.addColorStop(1, '#ffbe00');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);

    // Crisp luminous stylized drapery pleats (clean bright sunlight vs soft warm amber)
    for (let x = 0; x < size; x++) {
      const p1 = Math.sin((x / size) * Math.PI * 22) * 0.5 + 0.5;
      const p2 = Math.cos((x / size) * Math.PI * 44 + 0.7) * 0.5 + 0.5;
      const pleat = p1 * 0.72 + p2 * 0.28;
      ctx.fillStyle =
        pleat > 0.5
          ? `rgba(255, 255, 232, ${(pleat - 0.5) * 0.44})`
          : `rgba(220, 148, 0, ${(0.5 - pleat) * 0.22})`;
      ctx.fillRect(x, 0, 1, size);
    }

    // Subtle delicate golden embroidery stripe band near bottom hem
    ctx.fillStyle = 'rgba(255, 255, 240, 0.48)';
    ctx.fillRect(0, size * 0.9, size, 6);
    ctx.fillStyle = 'rgba(255, 210, 40, 0.55)';
    ctx.fillRect(0, size * 0.925, size, 4);

    // Fine stylized linen weave
    for (let y = 0; y < size; y += 3) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.03 + rng() * 0.03})`;
      ctx.fillRect(0, y, size, 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-detail 1024x512 painted sunlit portrait face texture with natural warm
 * skin shading, delicate lashes, soft brows, joyful crinkled smiling eyes, and
 * warm natural laugh. U=0.5 faces +Z when head mesh is rotated -PI/2 around Y.
 */
export function createSmilingFaceTexture(): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Realistic warm sunlit skin tone with subtle forehead-to-chin shading
    const skinGrad = ctx.createLinearGradient(0, 0, 0, height);
    skinGrad.addColorStop(0, '#ecc0a1');
    skinGrad.addColorStop(0.45, '#f2c6a6');
    skinGrad.addColorStop(0.76, '#e7b493');
    skinGrad.addColorStop(1, '#d39b78');
    ctx.fillStyle = skinGrad;
    ctx.fillRect(0, 0, width, height);

    const cx = width * 0.5;
    const cy = height * 0.51;

    // Soft forehead/cheek sunlit highlights
    const foreheadGlow = ctx.createRadialGradient(cx - 8, cy - 58, 6, cx - 8, cy - 58, 92);
    foreheadGlow.addColorStop(0, 'rgba(255, 236, 212, 0.35)');
    foreheadGlow.addColorStop(1, 'rgba(255, 236, 212, 0)');
    ctx.fillStyle = foreheadGlow;
    ctx.beginPath();
    ctx.arc(cx - 8, cy - 58, 92, 0, Math.PI * 2);
    ctx.fill();

    // Soft subsurface shadow under nose & eyes
    const eyeSocketL = ctx.createRadialGradient(cx - 42, cy - 10, 4, cx - 42, cy - 10, 38);
    eyeSocketL.addColorStop(0, 'rgba(182, 124, 96, 0.28)');
    eyeSocketL.addColorStop(1, 'rgba(182, 124, 96, 0)');
    ctx.fillStyle = eyeSocketL;
    ctx.beginPath();
    ctx.arc(cx - 42, cy - 10, 38, 0, Math.PI * 2);
    ctx.fill();

    const eyeSocketR = ctx.createRadialGradient(cx + 42, cy - 10, 4, cx + 42, cy - 10, 38);
    eyeSocketR.addColorStop(0, 'rgba(182, 124, 96, 0.28)');
    eyeSocketR.addColorStop(1, 'rgba(182, 124, 96, 0)');
    ctx.fillStyle = eyeSocketR;
    ctx.beginPath();
    ctx.arc(cx + 42, cy - 10, 38, 0, Math.PI * 2);
    ctx.fill();

    // Natural warm blush cheeks
    const leftCheek = ctx.createRadialGradient(cx - 56, cy + 20, 4, cx - 56, cy + 20, 46);
    leftCheek.addColorStop(0, 'rgba(218, 112, 98, 0.38)');
    leftCheek.addColorStop(1, 'rgba(218, 112, 98, 0)');
    ctx.fillStyle = leftCheek;
    ctx.beginPath();
    ctx.arc(cx - 56, cy + 20, 46, 0, Math.PI * 2);
    ctx.fill();

    const rightCheek = ctx.createRadialGradient(cx + 56, cy + 20, 4, cx + 56, cy + 20, 46);
    rightCheek.addColorStop(0, 'rgba(218, 112, 98, 0.38)');
    rightCheek.addColorStop(1, 'rgba(218, 112, 98, 0)');
    ctx.fillStyle = rightCheek;
    ctx.beginPath();
    ctx.arc(cx + 56, cy + 20, 46, 0, Math.PI * 2);
    ctx.fill();

    // Soft arched chestnut eyebrows
    ctx.strokeStyle = '#482b1a';
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 66, cy - 34);
    ctx.quadraticCurveTo(cx - 44, cy - 47, cx - 19, cy - 35);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + 19, cy - 35);
    ctx.quadraticCurveTo(cx + 44, cy - 47, cx + 66, cy - 34);
    ctx.stroke();

    // Joyful gently closed / smiling eyes with delicate upper lash curve
    ctx.strokeStyle = '#24150d';
    ctx.lineWidth = 7.4;
    ctx.beginPath();
    ctx.arc(cx - 42, cy - 2, 20, Math.PI * 1.13, Math.PI * 1.87);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx + 42, cy - 2, 20, Math.PI * 1.13, Math.PI * 1.87);
    ctx.stroke();

    // Subtle lash tips
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx - 58, cy - 11);
    ctx.lineTo(cx - 65, cy - 16);
    ctx.moveTo(cx + 58, cy - 11);
    ctx.lineTo(cx + 65, cy - 16);
    ctx.stroke();

    // Subtle delicate nose bridge highlight & nostril shadow
    ctx.strokeStyle = 'rgba(255, 238, 222, 0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy - 16);
    ctx.lineTo(cx, cy + 16);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(156, 100, 74, 0.5)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy + 18);
    ctx.quadraticCurveTo(cx, cy + 25, cx + 9, cy + 18);
    ctx.stroke();

    // Warm sunlit open gentle laugh
    ctx.fillStyle = '#ba5f59';
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy + 41);
    ctx.quadraticCurveTo(cx, cy + 78, cx + 34, cy + 41);
    ctx.quadraticCurveTo(cx, cy + 49, cx - 34, cy + 41);
    ctx.fill();

    // Natural warm ivory smile highlight
    ctx.fillStyle = '#f8efe4';
    ctx.beginPath();
    ctx.moveTo(cx - 25, cy + 45);
    ctx.quadraticCurveTo(cx, cy + 56, cx + 25, cy + 45);
    ctx.quadraticCurveTo(cx, cy + 49, cx - 25, cy + 45);
    ctx.fill();

    // Soft upper/lower lip contours
    ctx.strokeStyle = '#9f4b46';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy + 41);
    ctx.quadraticCurveTo(cx, cy + 49, cx + 34, cy + 41);
    ctx.stroke();

    // Subtle chin highlight catching bounce light from the yellow dress
    const chinGlow = ctx.createRadialGradient(cx, cy + 84, 3, cx, cy + 84, 36);
    chinGlow.addColorStop(0, 'rgba(255, 224, 150, 0.25)');
    chinGlow.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = chinGlow;
    ctx.beginPath();
    ctx.arc(cx, cy + 84, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Ultra-soft, restrained radial backlight aura (smooth inverse-square falloff,
 * never creates a harsh glowing circle or overexposure).
 */
export function createHaloSpriteTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.02,
      size / 2,
      size / 2,
      size * 0.49
    );
    grad.addColorStop(0, 'rgba(255, 245, 210, 0.52)');
    grad.addColorStop(0.28, 'rgba(255, 232, 168, 0.22)');
    grad.addColorStop(0.6, 'rgba(255, 222, 148, 0.06)');
    grad.addColorStop(1, 'rgba(255, 222, 148, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft circular dust/pollen mote sprite for atmospheric golden light particles. */
export function createPollenTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 250, 220, 0.92)');
    grad.addColorStop(0.4, 'rgba(255, 238, 175, 0.45)');
    grad.addColorStop(1, 'rgba(255, 238, 175, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Painted multi-petal wildflower blossom texture with alpha cutout for sparse
 * instanced flowers scattered naturally across the distant green meadow.
 */
export function createWildflowerBlossomTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const cx = size * 0.5;
    const cy = size * 0.5;

    // 7 delicate cupped petals
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Warm golden pollen center
    const center = ctx.createRadialGradient(cx, cy, 2, cx, cy, 15);
    center.addColorStop(0, '#ffd447');
    center.addColorStop(1, '#d99614');
    ctx.fillStyle = center;
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Outdoor clear-sky & sunlit-meadow PMREM equirectangular environment texture
 * so PBR metals (gold waist ribbon), skin sheen, and fabrics reflect real sky blue
 * above and warm green grass below instead of an indoor studio box!
 */
export function createOutdoorEnvMap(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const envScene = new THREE.Scene();
  const sphereGeo = new THREE.SphereGeometry(20, 32, 20);
  const sphereMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(-0.32, 0.36, -0.88).normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec3 skyZenith = vec3(0.14, 0.38, 0.85);
        vec3 skyHorizon = vec3(0.76, 0.87, 0.96);
        vec3 ground = vec3(0.18, 0.34, 0.11);
        vec3 col = d.y >= 0.0
          ? mix(skyHorizon, skyZenith, smoothstep(0.0, 0.65, d.y))
          : mix(skyHorizon * 0.72, ground, smoothstep(0.0, -0.25, d.y));
        float sun = pow(max(dot(d, normalize(uSunDir)), 0.0), 48.0);
        col += vec3(3.2, 2.8, 1.9) * sun;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(sphereGeo, sphereMat));

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(envScene, 0.02);
  sphereGeo.dispose();
  sphereMat.dispose();
  pmrem.dispose();
  return target;
}

/**
 * Curved tapered grass blade BufferGeometry with uv.y (0 root -> 1 tip).
 */
export function createGrassBladeGeometry(
  segments = 3,
  width = 0.13,
  height = 0.92
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const y = t * height;
    const zCurve = t * t * height * 0.18;
    const halfW = width * 0.5 * (1 - t * t * 0.9);

    if (i === segments) {
      positions.push(0, y, zCurve);
      uvs.push(0.5, 1);
      normals.push(0, 0.25, 0.96);
    } else {
      positions.push(-halfW, y, zCurve);
      uvs.push(0, t);
      normals.push(-0.24, 0.2, 0.95);

      positions.push(halfW, y, zCurve);
      uvs.push(1, t);
      normals.push(0.24, 0.2, 0.95);
    }
  }

  for (let i = 0; i < segments; i++) {
    const row = i * 2;
    if (i === segments - 1) {
      const tip = segments * 2;
      indices.push(row, row + 1, tip);
    } else {
      indices.push(row, row + 1, row + 2);
      indices.push(row + 1, row + 3, row + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

/**
 * Tapered segmented ribbon geometry for fluttering gold waist sash tails
 * and organic chestnut hair strands.
 */
export function createRibbonGeometry(
  segments: number,
  width: number,
  length: number,
  tipTaper = 0.25
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const halfW = width * 0.5 * (1 - t * t * tipTaper);
    const y = -t * length;
    positions.push(-halfW, y, 0);
    uvs.push(0, t);
    positions.push(halfW, y, 0);
    uvs.push(1, t);
  }

  for (let i = 0; i < segments; i++) {
    const row = i * 2;
    indices.push(row, row + 1, row + 2);
    indices.push(row + 1, row + 3, row + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
