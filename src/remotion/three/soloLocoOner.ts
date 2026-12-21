import * as THREE from 'three';
import { createSeededRandom } from './meadowProcedural';
import {
  createBrutalistFacadeTexture,
  createDigitalClockLedTexture,
  createExpressiveFaceTexture,
  createKitchenTileTexture,
  createPlasterCeilingTexture,
  createWoodGrainTexture,
} from './soloLocoTextures';

function createSoftGlowSpriteTexture(innerRgba: string, midRgba: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
  g.addColorStop(0, innerRgba);
  g.addColorStop(0.42, midRgba);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural multi-lane asphalt highway texture running horizontally along X. */
function createHighwayTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#262b33';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle wet asphalt streaks & aggregate grit
  const rng = createSeededRandom(8844);
  for (let i = 0; i < 4800; i++) {
    const x = rng() * 1024;
    const y = rng() * 512;
    const v = 28 + Math.floor(rng() * 34);
    ctx.fillStyle = `rgba(${v},${v + 3},${v + 8},0.34)`;
    ctx.fillRect(x, y, 2 + rng() * 5, 1 + rng() * 2);
  }
  // Darker tire wear tracks along 4 lanes
  [80, 185, 325, 430].forEach((ly) => {
    const grad = ctx.createLinearGradient(0, ly - 32, 0, ly + 32);
    grad.addColorStop(0, 'rgba(14,17,22,0)');
    grad.addColorStop(0.5, 'rgba(12,15,20,0.42)');
    grad.addColorStop(1, 'rgba(14,17,22,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, ly - 32, 1024, 64);
  });

  // White dashed outer lane dividers
  ctx.fillStyle = 'rgba(218,224,230,0.68)';
  for (let x = 0; x < 1024; x += 96) {
    ctx.fillRect(x + 12, 128, 52, 6);
    ctx.fillRect(x + 12, 378, 52, 6);
  }
  // Muted double yellow center median
  ctx.fillStyle = 'rgba(196,162,72,0.72)';
  ctx.fillRect(0, 246, 1024, 6);
  ctx.fillRect(0, 260, 1024, 6);
  // Crisp white edge lines near curbs
  ctx.fillStyle = 'rgba(210,216,222,0.52)';
  ctx.fillRect(0, 12, 1024, 5);
  ctx.fillRect(0, 495, 1024, 5);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(6, 1);
  return tex;
}

/** Crisp illuminated Roman-numeral clock dial without hardcoded hands so heavy cast-iron 3D hands tick. */
function createBareClockDialTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const bg = ctx.createRadialGradient(256, 256, 18, 256, 256, 248);
  bg.addColorStop(0, '#f4efe2');
  bg.addColorStop(0.68, '#e3e6ea');
  bg.addColorStop(1, '#b6bec8');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(256, 256, 248, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#151921';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(256, 256, 238, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#2b323d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 256, 200, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const isHour = i % 5 === 0;
    const r0 = isHour ? 198 : 212;
    const r1 = 228;
    ctx.strokeStyle = '#171c24';
    ctx.lineWidth = isHour ? 9 : 3.5;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0);
    ctx.lineTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Bold monumental Roman numerals around the dial
  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#13171f';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  romans.forEach((label, idx) => {
    const ang = (idx / 12) * Math.PI * 2 - Math.PI / 2;
    const rx = 256 + Math.cos(ang) * 164;
    const ry = 256 + Math.sin(ang) * 164;
    ctx.font = idx % 3 === 0 ? 'bold 42px Georgia, serif' : 'bold 31px Georgia, serif';
    ctx.fillText(label, rx, ry);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Subtle smudged moisture, grime edge & interior sheen for weathered bus windows. */
function createSmudgedBusGlassTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 256);
  const edge = ctx.createRadialGradient(256, 128, 90, 256, 128, 280);
  edge.addColorStop(0, 'rgba(180,196,214,0.03)');
  edge.addColorStop(0.75, 'rgba(120,136,154,0.14)');
  edge.addColorStop(1, 'rgba(42,50,60,0.42)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 512, 256);
  const rng = createSeededRandom(3091);
  for (let i = 0; i < 65; i++) {
    const x = rng() * 512;
    const y = rng() * 256;
    ctx.fillStyle = `rgba(210,224,238,${0.03 + rng() * 0.05})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 8 + rng() * 22, 1.5 + rng() * 3.5, rng() * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSteamParticles(
  count: number,
  colorHex: string,
  size = 0.22
): {
  points: THREE.Points;
  update: (time: number, ox: number, oy: number, oz: number, spread: number, height: number) => void;
  dispose: () => void;
} {
  const rng = createSeededRandom(55109);
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    seeds[i * 3] = (rng() - 0.5) * 2;
    seeds[i * 3 + 1] = rng();
    seeds[i * 3 + 2] = (rng() - 0.5) * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const tex = createSoftGlowSpriteTexture('rgba(255,250,242,0.52)', 'rgba(255,244,230,0.18)');
  const mat = new THREE.PointsMaterial({
    map: tex,
    color: colorHex,
    size,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  return {
    points,
    update: (time, ox, oy, oz, spread, height) => {
      const attr = geo.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < count; i++) {
        const sx = seeds[i * 3];
        const phase = seeds[i * 3 + 1];
        const sz = seeds[i * 3 + 2];
        const life = (time * 0.36 + phase) % 1;
        arr[i * 3] = ox + sx * spread * (0.3 + life) + Math.sin(time * 1.9 + phase * 6.28) * 0.06 * life;
        arr[i * 3 + 1] = oy + life * height;
        arr[i * 3 + 2] = oz + sz * spread * (0.3 + life);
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
 * Upgraded warm loving mother with sculpted profile, layered knitted cardigan/shawl,
 * apron with pocket & shoulder straps, coiled hair bun with hairband, gold earrings,
 * wooden cooking spoon, AND soft ethereal golden glow halo ("una especie de brillo").
 */
function buildGlowingMother(disposables: Array<{ dispose: () => void }>) {
  const group = new THREE.Group();
  const faceTex = createExpressiveFaceTexture({
    skin: '#dea784',
    cheeks: 'rgba(224,118,96,0.38)',
    smile: 'warm',
    brows: 'soft',
    eyeColor: '#3d2415',
  });
  const haloTex = createSoftGlowSpriteTexture('rgba(255,232,160,0.68)', 'rgba(255,198,108,0.22)');
  disposables.push(faceTex, haloTex);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: '#dea784',
    roughness: 0.5,
    sheen: 0.5,
    sheenColor: new THREE.Color('#ffe8c4'),
    emissive: new THREE.Color('#5a3214'),
    emissiveIntensity: 0.14,
  });
  const faceMat = new THREE.MeshPhysicalMaterial({
    map: faceTex,
    roughness: 0.46,
    sheen: 0.4,
    sheenColor: new THREE.Color('#ffe8c4'),
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: '#2b1a12',
    roughness: 0.48,
    sheen: 0.42,
    sheenColor: new THREE.Color('#7a5338'),
  });
  const blouseMat = new THREE.MeshPhysicalMaterial({
    color: '#b04b3b',
    roughness: 0.78,
    sheen: 0.72,
    sheenColor: new THREE.Color('#ffd3a8'),
    emissive: new THREE.Color('#5e2618'),
    emissiveIntensity: 0.18,
  });
  const shawlMat = new THREE.MeshPhysicalMaterial({
    color: '#783328',
    roughness: 0.88,
    sheen: 0.65,
    sheenColor: new THREE.Color('#f7c694'),
  });
  const apronMat = new THREE.MeshPhysicalMaterial({
    color: '#f7eed9',
    roughness: 0.84,
    emissive: new THREE.Color('#6b502c'),
    emissiveIntensity: 0.16,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#f5cc5c',
    metalness: 0.92,
    roughness: 0.2,
    emissive: new THREE.Color('#805d14'),
    emissiveIntensity: 0.22,
  });

  // Lower skirt silhouette & shoes
  const skirtProfile = [
    new THREE.Vector2(0.28, 0.08),
    new THREE.Vector2(0.25, 0.36),
    new THREE.Vector2(0.22, 0.64),
    new THREE.Vector2(0.19, 0.86),
  ];
  const skirt = new THREE.Mesh(
    new THREE.LatheGeometry(skirtProfile, 26),
    new THREE.MeshPhysicalMaterial({ color: '#42362e', roughness: 0.88, sheen: 0.35 })
  );
  const shoeGeo = new THREE.SphereGeometry(0.068, 12, 10);
  shoeGeo.scale(0.85, 0.55, 1.45);
  const shoeL = new THREE.Mesh(shoeGeo, hairMat);
  shoeL.position.set(-0.08, 0.04, 0.04);
  const shoeR = shoeL.clone();
  shoeR.position.x = 0.08;

  // Sculpted torso
  const torsoProfile = [
    new THREE.Vector2(0.21, 0.84),
    new THREE.Vector2(0.185, 1.04),
    new THREE.Vector2(0.22, 1.26),
    new THREE.Vector2(0.185, 1.41),
    new THREE.Vector2(0.08, 1.47),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 28), blouseMat);
  torso.scale.set(1.06, 1.0, 0.82);

  // Draped warm shawl + front apron + shoulder straps + pocket
  const shawl = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.052, 12, 32, Math.PI * 1.32), shawlMat);
  shawl.rotation.set(Math.PI / 2 - 0.14, 0, Math.PI * 0.84);
  shawl.position.set(0, 1.35, -0.02);
  const apron = new THREE.Mesh(
    new THREE.CylinderGeometry(0.195, 0.275, 0.72, 22, 1, true, -0.82, 1.64),
    apronMat
  );
  apron.position.y = 0.78;
  const apronPocket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.02), apronMat);
  apronPocket.position.set(0, 0.84, 0.235);
  const apronBib = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.02), apronMat);
  apronBib.position.set(0, 1.24, 0.16);
  const tieBow = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16), apronMat);
  tieBow.position.set(0, 1.02, -0.175);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.066, 0.14, 16), skinMat);
  neck.position.y = 1.49;

  // Expressive head + coiled bun + hairband + delicate nose & gold hoop earrings
  const head = new THREE.Group();
  head.position.set(0, 1.65, 0.01);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.138, 32, 24), faceMat);
  skull.scale.set(0.92, 1.08, 0.96);
  skull.rotation.y = -Math.PI / 2;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), skinMat);
  nose.scale.set(0.85, 1.1, 1.4);
  nose.position.set(0, -0.015, 0.128);
  const earL = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 8, 14), goldMat);
  earL.position.set(-0.124, -0.036, 0.01);
  earL.rotation.y = Math.PI / 2;
  const earR = earL.clone();
  earR.position.x = 0.124;

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.146, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.68),
    hairMat
  );
  hairCap.position.set(0, 0.02, -0.026);
  hairCap.rotation.x = -0.34;
  const hairBand = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.014, 8, 24, Math.PI), goldMat);
  hairBand.rotation.set(-0.4, 0, Math.PI * 0.0);
  hairBand.position.set(0, 0.05, 0.02);
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.088, 20, 16), hairMat);
  bun.scale.set(1.06, 0.92, 0.95);
  bun.position.set(0, 0.03, -0.156);
  head.add(skull, nose, earL, earR, hairCap, hairBand, bun);

  const buildArm = (side: -1 | 1, withSpoon = false) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.22, 1.35, 0.04);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.24, 6, 12), blouseMat);
    sleeve.rotation.x = Math.PI * 0.34;
    sleeve.position.set(-side * 0.02, -0.09, 0.11);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.21, 6, 12), skinMat);
    fore.rotation.x = Math.PI * 0.44;
    fore.position.set(-side * 0.055, -0.18, 0.27);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), skinMat);
    hand.scale.set(0.92, 0.72, 1.24);
    hand.position.set(-side * 0.08, -0.22, 0.39);
    pivot.add(sleeve, fore, hand);
    if (withSpoon) {
      const spoonMat = new THREE.MeshStandardMaterial({ color: '#9c6838', roughness: 0.7 });
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.34, 8), spoonMat);
      handle.rotation.x = Math.PI * 0.32;
      handle.position.set(-side * 0.085, -0.24, 0.52);
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), spoonMat);
      bowl.scale.set(1.0, 0.45, 1.35);
      bowl.position.set(-side * 0.085, -0.31, 0.65);
      pivot.add(handle, bowl);
    }
    group.add(pivot);
    return pivot;
  };

  // Soft warm ethereal sanctuary aura ("una especie de brillo") around Mother
  const auraSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  auraSprite.position.set(0, 1.22, -0.05);
  auraSprite.scale.set(2.4, 2.8, 1);

  const motherLight = new THREE.PointLight('#ffd688', 2.4, 6.2, 1.6);
  motherLight.position.set(0, 1.48, 0.35);

  group.add(
    skirt,
    shoeL,
    shoeR,
    torso,
    shawl,
    apron,
    apronPocket,
    apronBib,
    tieBow,
    neck,
    head,
    auraSprite,
    motherLight
  );

  return { group, head, rightArm: buildArm(1, true), leftArm: buildArm(-1, false), auraSprite };
}

/**
 * Upgraded stylized-realistic articulated people ("que parezcan personas"):
 * - Tailored coat torso + shoulders + collar/scarf + neck (zero floating heads)
 * - Sculpted head + distinct dark/brown/gray hair caps (no bald plastic spheres)
 * - Swinging coat-sleeved arms + skin hands
 * - Distinct trousers/legs + dark shoes striding naturally
 * - Varied heights, ages, coats, overlapping flows, subtle cold-air breath puffs
 */
function buildArticulatedCrowd(
  count: number,
  seed: number,
  axis: 'x' | 'z',
  fixedCenter: number,
  laneHalfWidth: number,
  spanMin: number,
  spanMax: number,
  yBase: number,
  withBreath = true
) {
  const rng = createSeededRandom(seed);

  // Tailored overcoat profile (slightly flared hem, fitted chest)
  const coatProfile = [
    new THREE.Vector2(0.24, 0.42),
    new THREE.Vector2(0.21, 0.72),
    new THREE.Vector2(0.19, 0.96),
    new THREE.Vector2(0.225, 1.2),
    new THREE.Vector2(0.16, 1.32),
    new THREE.Vector2(0.068, 1.35),
  ];
  const coatGeo = new THREE.LatheGeometry(coatProfile, 12);
  coatGeo.scale(1.06, 1.0, 0.68);
  const shoulderGeo = new THREE.CapsuleGeometry(0.115, 0.25, 4, 8);
  shoulderGeo.rotateZ(Math.PI / 2);
  shoulderGeo.scale(1.0, 0.65, 0.72);
  shoulderGeo.translate(0, 1.26, 0);

  const neckGeo = new THREE.CylinderGeometry(0.048, 0.06, 0.11, 8);
  neckGeo.translate(0, 1.37, 0);
  const scarfGeo = new THREE.TorusGeometry(0.105, 0.032, 6, 14);
  scarfGeo.rotateX(Math.PI / 2);
  scarfGeo.translate(0, 1.34, 0.01);

  const headGeo = new THREE.SphereGeometry(0.1, 12, 10);
  headGeo.scale(0.92, 1.08, 0.96);
  headGeo.translate(0, 0.08, 0);
  const hairGeo = new THREE.SphereGeometry(0.107, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
  hairGeo.rotateX(-0.28);
  hairGeo.translate(0, 0.095, -0.018);

  const armGeo = new THREE.CapsuleGeometry(0.042, 0.44, 4, 8);
  armGeo.translate(0, -0.22, 0);
  const handGeo = new THREE.SphereGeometry(0.032, 8, 6);
  handGeo.translate(0, -0.49, 0);
  const legGeo = new THREE.CylinderGeometry(0.072, 0.056, 0.68, 8);
  legGeo.translate(0, -0.34, 0);
  const shoeGeo = new THREE.BoxGeometry(0.095, 0.055, 0.18);
  shoeGeo.translate(0, -0.68, 0.04);

  const mCoat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88 });
  const mScarf = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.94 });
  const mSkin = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72 });
  const mHair = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.76 });
  const mShoe = new THREE.MeshStandardMaterial({ color: '#14171c', roughness: 0.65 });

  const coats = new THREE.InstancedMesh(coatGeo, mCoat, count);
  const shoulders = new THREE.InstancedMesh(shoulderGeo, mCoat, count);
  const necks = new THREE.InstancedMesh(neckGeo, mSkin, count);
  const scarves = new THREE.InstancedMesh(scarfGeo, mScarf, count);
  const heads = new THREE.InstancedMesh(headGeo, mSkin, count);
  const hairs = new THREE.InstancedMesh(hairGeo, mHair, count);
  const armsL = new THREE.InstancedMesh(armGeo, mCoat, count);
  const armsR = new THREE.InstancedMesh(armGeo, mCoat, count);
  const handsL = new THREE.InstancedMesh(handGeo, mSkin, count);
  const handsR = new THREE.InstancedMesh(handGeo, mSkin, count);
  const legsL = new THREE.InstancedMesh(legGeo, mScarf, count);
  const legsR = new THREE.InstancedMesh(legGeo, mScarf, count);
  const shoesL = new THREE.InstancedMesh(shoeGeo, mShoe, count);
  const shoesR = new THREE.InstancedMesh(shoeGeo, mShoe, count);

  const meshes = [
    coats,
    shoulders,
    necks,
    scarves,
    heads,
    hairs,
    armsL,
    armsR,
    handsL,
    handsR,
    legsL,
    legsR,
    shoesL,
    shoesR,
  ];
  for (const m of meshes) m.frustumCulled = false;

  const group = new THREE.Group();
  meshes.forEach((m) => group.add(m));

  // Subtle cold-air breath puffs
  const breathCount = withBreath ? Math.min(44, Math.floor(count * 0.42)) : 0;
  const breathPos = new Float32Array(breathCount * 3);
  const breathGeo = new THREE.BufferGeometry();
  breathGeo.setAttribute('position', new THREE.BufferAttribute(breathPos, 3));
  const breathTex = createSoftGlowSpriteTexture('rgba(220,232,244,0.4)', 'rgba(185,200,218,0.12)');
  const breathMat = new THREE.PointsMaterial({
    map: breathTex,
    size: 0.25,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const breathPoints = new THREE.Points(breathGeo, breathMat);
  breathPoints.frustumCulled = false;
  if (breathCount > 0) group.add(breathPoints);

  const coatPalette = ['#181d25', '#232934', '#2e3540', '#1d242d', '#343942', '#26292e', '#322d2b', '#222b35', '#28313b'];
  const scarfPalette = ['#14181e', '#353c45', '#3e332d', '#242e38', '#41464d', '#22262c'];
  const skinPalette = ['#d8a98a', '#c3906f', '#a67456', '#e0ba9e', '#b68567', '#8f6246'];
  const hairPalette = ['#171311', '#2b1e16', '#3a2b20', '#4f4842', '#1c1917', '#686460'];

  const data: Array<{
    laneOffset: number;
    tNorm: number;
    dir: number;
    speed: number;
    phase: number;
    heightS: number;
    widthS: number;
    bow: number;
    weaveAmp: number;
    weaveFreq: number;
  }> = [];

  // Collision-free directional lane partitioning:
  // Divide sidewalk into 4 distinct lanes separated cleanly so NO pedestrian ever walks
  // head-on through another or overtakes straight through someone in the same lane!
  const laneCount = Math.max(2, Math.min(4, Math.floor((laneHalfWidth * 2) / 0.72) || 2));
  const laneSpeeds = [1.22, 1.48, 1.18, 1.42];
  const laneCounts = new Array<number>(laneCount).fill(0);
  for (let i = 0; i < count; i++) laneCounts[i % laneCount]++;
  const laneSeen = new Array<number>(laneCount).fill(0);

  const tmpColor = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const laneIdx = i % laneCount;
    const dir = laneIdx < Math.ceil(laneCount / 2) ? -1 : 1;
    const frac = laneCount === 1 ? 0 : laneIdx / (laneCount - 1) - 0.5;
    const slotInLane = laneSeen[laneIdx]++;
    const perLane = Math.max(1, laneCounts[laneIdx]);
    // Uniform slot spacing along the lane + small safe offset so shoulders stay clear
    const tNorm = (slotInLane / perLane + (rng() - 0.5) * (0.14 / perLane) + 1) % 1;

    data.push({
      laneOffset: frac * laneHalfWidth * 1.82,
      tNorm,
      dir,
      speed: laneSpeeds[laneIdx % laneSpeeds.length],
      phase: rng() * Math.PI * 2,
      heightS: 0.88 + rng() * 0.22,
      widthS: 0.88 + rng() * 0.16,
      bow: 0.16 + rng() * 0.18,
      weaveAmp: 0.045,
      weaveFreq: 0.45 + rng() * 0.3,
    });

    tmpColor.set(coatPalette[i % coatPalette.length]);
    coats.setColorAt(i, tmpColor);
    shoulders.setColorAt(i, tmpColor);
    armsL.setColorAt(i, tmpColor);
    armsR.setColorAt(i, tmpColor);

    tmpColor.set(scarfPalette[(i * 3) % scarfPalette.length]);
    scarves.setColorAt(i, tmpColor);
    legsL.setColorAt(i, tmpColor);
    legsR.setColorAt(i, tmpColor);

    tmpColor.set(skinPalette[(i * 5) % skinPalette.length]);
    heads.setColorAt(i, tmpColor);
    necks.setColorAt(i, tmpColor);
    handsL.setColorAt(i, tmpColor);
    handsR.setColorAt(i, tmpColor);

    tmpColor.set(hairPalette[(i * 7) % hairPalette.length]);
    hairs.setColorAt(i, tmpColor);
  }
  for (const m of meshes) {
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }

  const dummy = new THREE.Object3D();
  const child = new THREE.Object3D();
  const span = spanMax - spanMin;

  return {
    group,
    update: (time: number, paceMul = 1.0) => {
      const bArr = breathCount > 0 ? ((breathGeo.attributes.position as THREE.BufferAttribute).array as Float32Array) : null;
      for (let i = 0; i < count; i++) {
        const d = data[i];
        const t = time * paceMul;
        const raw = (((d.tNorm + (t * d.speed * d.dir) / span) % 1) + 1) % 1;
        const along = spanMin + raw * span;
        const across = fixedCenter + d.laneOffset + Math.sin(t * d.weaveFreq + d.phase) * d.weaveAmp;

        const px = axis === 'x' ? along : across;
        const pz = axis === 'x' ? across : along;
        // Facing direction aligned to travel axis
        const yaw =
          axis === 'x'
            ? d.dir > 0
              ? Math.PI / 2
              : -Math.PI / 2
            : d.dir > 0
            ? 0
            : Math.PI;

        const stride = t * (4.9 * d.speed) + d.phase;
        const bob = Math.abs(Math.sin(stride)) * 0.036;
        const swing = Math.sin(stride) * 0.34;
        const armSwing = -swing * 0.72;

        dummy.position.set(px, yBase + bob, pz);
        dummy.rotation.set(0.06, yaw, Math.sin(stride) * 0.02);
        dummy.scale.set(d.widthS, d.heightS, d.widthS);
        dummy.updateMatrix();
        coats.setMatrixAt(i, dummy.matrix);
        shoulders.setMatrixAt(i, dummy.matrix);
        necks.setMatrixAt(i, dummy.matrix);
        scarves.setMatrixAt(i, dummy.matrix);

        // Bowed head & sculpted hair cap seated flush on top of neck (y=1.40)
        child.position.set(0, 1.4, 0.02);
        child.rotation.set(d.bow, Math.sin(t * 0.6 + d.phase) * 0.07, 0);
        child.scale.setScalar(1);
        child.updateMatrix();
        child.matrix.premultiply(dummy.matrix);
        heads.setMatrixAt(i, child.matrix);
        hairs.setMatrixAt(i, child.matrix);

        // Left & right swinging arms + skin hands
        child.position.set(-0.23, 1.24, 0);
        child.rotation.set(armSwing, 0, 0.06);
        child.updateMatrix();
        child.matrix.premultiply(dummy.matrix);
        armsL.setMatrixAt(i, child.matrix);
        handsL.setMatrixAt(i, child.matrix);

        child.position.set(0.23, 1.24, 0);
        child.rotation.set(-armSwing, 0, -0.06);
        child.updateMatrix();
        child.matrix.premultiply(dummy.matrix);
        armsR.setMatrixAt(i, child.matrix);
        handsR.setMatrixAt(i, child.matrix);

        // Left & right striding legs + dark shoes
        child.position.set(-0.105, 0.72, 0);
        child.rotation.set(swing, 0, 0);
        child.updateMatrix();
        child.matrix.premultiply(dummy.matrix);
        legsL.setMatrixAt(i, child.matrix);
        shoesL.setMatrixAt(i, child.matrix);

        child.position.set(0.105, 0.72, 0);
        child.rotation.set(-swing, 0, 0);
        child.updateMatrix();
        child.matrix.premultiply(dummy.matrix);
        legsR.setMatrixAt(i, child.matrix);
        shoesR.setMatrixAt(i, child.matrix);

        if (bArr && i < breathCount) {
          const life = (t * 0.55 + d.phase) % 1;
          const fx = axis === 'x' ? d.dir : 0;
          const fz = axis === 'x' ? 0 : d.dir;
          bArr[i * 3] = px + fx * (0.2 + life * 0.34);
          bArr[i * 3 + 1] = yBase + 1.44 * d.heightS + life * 0.16;
          bArr[i * 3 + 2] = pz + fz * (0.2 + life * 0.34);
        }
      }
      for (const m of meshes) m.instanceMatrix.needsUpdate = true;
      if (bArr) (breathGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    },
    dispose: () => {
      [coatGeo, shoulderGeo, neckGeo, scarfGeo, headGeo, hairGeo, armGeo, handGeo, legGeo, shoeGeo, breathGeo].forEach((g) => g.dispose());
      [mCoat, mScarf, mSkin, mHair, mShoe, breathMat].forEach((m) => m.dispose());
      breathTex.dispose();
    },
  };
}

export interface SoloLocoOnerWorld {
  root: THREE.Group;
  busGroup: THREE.Group;
  update: (
    time: number,
    tableMugVisible: boolean,
    coffeeLevel: number,
    coatGrabT: number,
    doorOpenT: number,
    busX: number,
    busDoorOpen: number,
    waveOutT: number,
    surgeInT: number,
    busVib: number,
    swayAmp: number
  ) => void;
  dispose: () => void;
}

/**
 * Single continuous architectural world for Capítulo 1: "Solo un loco":
 * Bedroom (6:30 AM) -> Hallway -> Glowing Kitchen (mother + coffee + bread)
 * -> Entry Foyer Hallway (coat + hinged front door)
 * -> Horizontal Sidewalk (commuters moving along X, NOT into house!)
 * -> Multi-Lane Autopista with moving cars + towering skyscrapers + gigantic ticking clock
 * -> Brutalist Concrete Bus Stop Shelter -> Weathered City Bus with folding doors & boarding tide!
 */
export function createSoloLocoOnerWorld(): SoloLocoOnerWorld {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const plasterTex = createPlasterCeilingTexture('#616b78', '#3c4552', 202);
  const darkWoodTex = createWoodGrainTexture(true);
  const warmWoodTex = createWoodGrainTexture(false);
  const tileTex = createKitchenTileTexture();
  const concreteTex = createBrutalistFacadeTexture();
  const clockLedTex = createDigitalClockLedTexture();
  const bareDialTex = createBareClockDialTexture();
  const busGlassTex = createSmudgedBusGlassTexture();
  const highwayTex = createHighwayTexture();
  const softGlowTex = createSoftGlowSpriteTexture('rgba(255,212,130,0.48)', 'rgba(255,178,84,0.12)');
  const redGlowTex = createSoftGlowSpriteTexture('rgba(255,66,52,0.45)', 'rgba(255,66,52,0.1)');
  const headlightTex = createSoftGlowSpriteTexture('rgba(255,244,205,0.78)', 'rgba(255,220,145,0.22)');
  disposables.push(
    plasterTex,
    darkWoodTex,
    warmWoodTex,
    tileTex,
    concreteTex,
    clockLedTex,
    bareDialTex,
    busGlassTex,
    highwayTex,
    softGlowTex,
    redGlowTex,
    headlightTex
  );

  // =========================================================================
  // 1. BEDROOM (x: -2.8..2.8, z: 1.8..-3.2)
  // =========================================================================
  const bedWallMat = new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.92 });
  const darkFloorMat = new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.68 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1b1e24', roughness: 0.72 });

  const bedFloor = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 5.2).rotateX(-Math.PI / 2), darkFloorMat);
  bedFloor.position.set(0, 0, -0.7);
  const bedCeil = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 5.2).rotateX(Math.PI / 2), bedWallMat);
  bedCeil.position.set(0, 2.75, -0.7);
  const bedBackWall = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.85).rotateY(Math.PI), bedWallMat);
  bedBackWall.position.set(0, 1.4, 1.85);
  const bedRightWall = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.85).rotateY(-Math.PI / 2), bedWallMat);
  bedRightWall.position.set(2.85, 1.4, -0.7);

  const bfL = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.85, 0.16), bedWallMat);
  bfL.position.set(-1.82, 1.4, -3.2);
  const bfR = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.85, 0.16), bedWallMat);
  bfR.position.set(1.82, 1.4, -3.2);
  const bfT = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.64, 0.16), bedWallMat);
  bfT.position.set(0, 2.52, -3.2);

  // Bedroom window looking out at cold gray street
  const blFront = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.85, 1.65), bedWallMat);
  blFront.position.set(-2.82, 1.4, -2.42);
  const blBack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.85, 1.95), bedWallMat);
  blBack.position.set(-2.82, 1.4, 0.92);
  const blBot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.88, 1.75), bedWallMat);
  blBot.position.set(-2.82, 0.44, -0.75);
  const blTop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 1.75), bedWallMat);
  blTop.position.set(-2.82, 2.52, -0.75);
  const winSill = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 1.8), trimMat);
  winSill.position.set(-2.82, 0.88, -0.75);
  const winMullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.38, 0.05), trimMat);
  winMullionV.position.set(-2.84, 1.54, -0.75);
  const winMullionH = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 1.68), trimMat);
  winMullionH.position.set(-2.84, 1.56, -0.75);
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.66, 1.32).rotateY(Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: '#9fb0c4', transparent: true, opacity: 0.14, roughness: 0.25 })
  );
  winGlass.position.set(-2.85, 1.54, -0.75);

  // Exterior street seen through bedroom window (REAL sidewalk + curb + asphalt road, parallel to window!)
  const winExtRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 48).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#272e36', roughness: 0.46, metalness: 0.16 })
  );
  winExtRoad.position.set(-20.2, -2.6, -1);
  const winExtSidewalk = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 48).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#474f59', roughness: 0.88 })
  );
  winExtSidewalk.position.set(-11.2, -2.42, -1);
  const winExtCurb = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.2, 48),
    new THREE.MeshStandardMaterial({ color: '#616a75', roughness: 0.9 })
  );
  winExtCurb.position.set(-13.95, -2.51, -1);
  const winBuildMat = new THREE.MeshStandardMaterial({ map: concreteTex, color: '#656f7a', roughness: 0.9 });
  [
    [-25, 7.5, -9, 7, 22, 10],
    [-26, 6.0, 2, 7, 19, 9],
    [-25, 8.5, 12, 8, 24, 9],
  ].forEach(([bx, by, bz, bw, bh, bd]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), winBuildMat);
    b.position.set(bx, by - 2.6, bz);
    root.add(b);
  });
  // Morning commuters planted EXACTLY flush on the concrete sidewalk (yBase = -2.43, clear of houseFlankL!)
  const winEarlyCrowd = buildArticulatedCrowd(36, 7102, 'z', -11.4, 1.55, -12.5, 12.5, -2.43, true);
  const winCars: Array<{ g: THREE.Group; dir: 1 | -1; speed: number; offset: number }> = [];
  const winCarBodyMat = new THREE.MeshStandardMaterial({ color: '#27303b', roughness: 0.42, metalness: 0.4 });
  const winCarGlassMat = new THREE.MeshStandardMaterial({ color: '#141a22', roughness: 0.15 });
  for (let i = 0; i < 4; i++) {
    const cg = new THREE.Group();
    const cb = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 4.2), winCarBodyMat);
    cb.position.y = 0.56;
    const cc = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.58, 2.2), winCarGlassMat);
    cc.position.y = 1.18;
    cg.add(cb, cc);
    const dir: 1 | -1 = i % 2 === 0 ? -1 : 1;
    cg.position.set(dir > 0 ? -16.4 : -19.2, -2.6, -14 + i * 8);
    root.add(cg);
    winCars.push({ g: cg, dir, speed: 6.2 + (i % 2) * 2.1, offset: i * 9.5 });
  }
  root.add(winExtRoad, winExtSidewalk, winExtCurb, winEarlyCrowd.group);

  // Bed, headboard, two pillows, rumpled duvet edge & curtains flanking window
  const bedBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.42, 2.2),
    new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.8 })
  );
  bedBase.position.set(0, 0.21, 0.15);
  const headboard = new THREE.Mesh(
    new THREE.BoxGeometry(1.86, 0.92, 0.12),
    new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.72 })
  );
  headboard.position.set(0, 0.62, 1.24);
  const pillowMat = new THREE.MeshPhysicalMaterial({ color: '#9ea8b5', roughness: 0.92, sheen: 0.4 });
  const pillowL = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.42), pillowMat);
  pillowL.position.set(-0.38, 0.5, 0.92);
  pillowL.rotation.x = -0.14;
  const pillowR = pillowL.clone();
  pillowR.position.x = 0.38;
  const curtainMat = new THREE.MeshPhysicalMaterial({ color: '#2b3440', roughness: 0.92, sheen: 0.3 });
  const curtainRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.25, 8).rotateX(Math.PI / 2), trimMat);
  curtainRod.position.set(-2.7, 2.28, -0.75);
  const curtainF = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.95, 0.32), curtainMat);
  curtainF.position.set(-2.68, 1.32, -1.72);
  const curtainB = curtainF.clone();
  curtainB.position.z = 0.22;
  // Muted framed wall print opposite the window
  const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.56), trimMat);
  frameOuter.position.set(2.81, 1.68, -0.8);
  const frameArt = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.62).rotateY(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#3b4654', roughness: 0.88 })
  );
  frameArt.position.set(2.785, 1.68, -0.8);
  const sheetGeo = new THREE.PlaneGeometry(1.76, 2.15, 28, 28);
  sheetGeo.rotateX(-Math.PI / 2);
  const sp = sheetGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i);
    const z = sp.getZ(i);
    sp.setY(i, Math.max(0, Math.sin(x * 4.5 + z * 2.1) * 0.075 + Math.cos(z * 5.2 - x * 2.2) * 0.055));
  }
  sheetGeo.computeVertexNormals();
  disposables.push(sheetGeo);
  const sheets = new THREE.Mesh(
    sheetGeo,
    new THREE.MeshPhysicalMaterial({ color: '#2c3647', roughness: 0.94, sheen: 0.45, sheenColor: new THREE.Color('#6e86a6') })
  );
  sheets.position.set(0, 0.43, 0.12);

  // Nightstand + drawer handle + glowing 06:30 LED clock
  const nightstand = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.48), new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.76 }));
  nightstand.position.set(1.22, 0.28, -0.35);
  const nsPull = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.03), new THREE.MeshStandardMaterial({ color: '#9ea5ae', metalness: 0.8, roughness: 0.35 }));
  nsPull.position.set(1.22, 0.42, -0.1);
  const clockBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.13), new THREE.MeshStandardMaterial({ color: '#171920', roughness: 0.55 }));
  clockBox.position.set(1.22, 0.62, -0.35);
  clockBox.rotation.y = -0.42;
  const clockFace = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.095), new THREE.MeshBasicMaterial({ map: clockLedTex }));
  clockFace.position.set(1.19, 0.62, -0.28);
  clockFace.rotation.y = -0.42;
  const clockGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: redGlowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  clockGlow.position.set(1.18, 0.62, -0.24);
  clockGlow.scale.set(0.55, 0.3, 1);

  root.add(
    bedFloor, bedCeil, bedBackWall, bedRightWall, bfL, bfR, bfT,
    blFront, blBack, blBot, blTop, winSill, winMullionV, winMullionH, winGlass,
    bedBase, headboard, pillowL, pillowR, curtainRod, curtainF, curtainB, frameOuter, frameArt,
    sheets, nightstand, nsPull, clockBox, clockFace, clockGlow
  );

  // =========================================================================
  // 2. BEDROOM -> KITCHEN HALLWAY (x: -1.05..1.05, z: -3.2..-10.8)
  // =========================================================================
  const hallWallMat = new THREE.MeshStandardMaterial({ map: plasterTex, color: '#4d525c', roughness: 0.92 });
  const hallFloor = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 7.8).rotateX(-Math.PI / 2), darkFloorMat);
  hallFloor.position.set(0, 0, -7.0);
  const hallCeil = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 7.8).rotateX(Math.PI / 2), hallWallMat);
  hallCeil.position.set(0, 2.65, -7.0);
  const hLeft = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 2.7).rotateY(Math.PI / 2), hallWallMat);
  hLeft.position.set(-1.05, 1.35, -7.0);
  const hRight = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 2.7).rotateY(-Math.PI / 2), hallWallMat);
  hRight.position.set(1.05, 1.35, -7.0);
  const bbL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 7.8), trimMat);
  bbL.position.set(-1.02, 0.07, -7.0);
  const bbR = bbL.clone();
  bbR.position.x = 1.02;
  const floorSpill = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 4.2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: softGlowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  floorSpill.position.set(0, 0.015, -9.2);
  root.add(hallFloor, hallCeil, hLeft, hRight, bbL, bbR, floorSpill);

  // =========================================================================
  // 3. WARM GOLDEN KITCHEN (x: -3.4..3.4, z: -10.8..-18.2)
  // =========================================================================
  const kWallMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.85 });
  const kWarmPlaster = new THREE.MeshStandardMaterial({ color: '#c9a983', roughness: 0.88 });
  const kFloor = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 7.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5b4230', roughness: 0.72 }));
  kFloor.position.set(0, 0, -14.5);
  const kCeil = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 7.6).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b59472', roughness: 0.9 }));
  kCeil.position.set(0, 2.85, -14.5);

  const keL = new THREE.Mesh(new THREE.BoxGeometry(2.68, 2.9, 0.16), kWarmPlaster);
  keL.position.set(-2.08, 1.42, -10.8);
  const keR = new THREE.Mesh(new THREE.BoxGeometry(2.68, 2.9, 0.16), kWarmPlaster);
  keR.position.set(2.08, 1.42, -10.8);
  const keT = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.66, 0.16), kWarmPlaster);
  keT.position.set(0, 2.54, -10.8);

  const kLeftWall = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.9).rotateY(Math.PI / 2), kWallMat);
  kLeftWall.position.set(-3.4, 1.42, -14.5);
  const kRightWall = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.9).rotateY(-Math.PI / 2), kWarmPlaster);
  kRightWall.position.set(3.4, 1.42, -14.5);
  const kWindowGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.45).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff2c7' }));
  kWindowGlow.position.set(3.36, 1.72, -14.2);

  const kSunBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 2.1, 6.2, 18, 1, true),
    new THREE.MeshBasicMaterial({ color: '#ffe3a0', transparent: true, opacity: 0.11, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  );
  kSunBeam.position.set(1.2, 1.85, -14.0);
  kSunBeam.rotation.z = 0.66;

  // Back wall of kitchen leading into the NEW ENTRY FOYER HALLWAY (z = -18.2, opening x in [0.35, 1.45])
  const kfL = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.9, 0.18), kWarmPlaster);
  kfL.position.set(-1.55, 1.42, -18.2);
  const kfR = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.9, 0.18), kWarmPlaster);
  kfR.position.set(2.45, 1.42, -18.2);
  const kfT = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.68, 0.18), kWarmPlaster);
  kfT.position.set(0.9, 2.54, -18.2);

  // Centered wooden table with warm crusty bread & interactive steaming coffee mug
  const tableMat = new THREE.MeshStandardMaterial({ map: warmWoodTex, roughness: 0.58 });
  const kTable = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.075, 0.92), tableMat);
  kTable.position.set(0, 0.78, -13.9);
  const legGeo = new THREE.BoxGeometry(0.068, 0.76, 0.068);
  [[-0.6, -14.28], [0.6, -14.28], [-0.6, -13.52], [0.6, -13.52]].forEach(([lx, lz]) => {
    const l = new THREE.Mesh(legGeo, tableMat);
    l.position.set(lx, 0.38, lz);
    root.add(l);
  });
  const runner = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.082, 0.94), new THREE.MeshPhysicalMaterial({ color: '#eee2cb', roughness: 0.9, sheen: 0.4 }));
  runner.position.set(0, 0.782, -13.9);
  const mugMat = new THREE.MeshPhysicalMaterial({ color: '#f4eee2', roughness: 0.28, clearcoat: 0.5 });
  const breadPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.105, 0.025, 22), mugMat);
  breadPlate.position.set(0.2, 0.832, -13.9);
  const bread = new THREE.Mesh(new THREE.SphereGeometry(0.092, 20, 14), new THREE.MeshStandardMaterial({ color: '#c47830', roughness: 0.8 }));
  bread.scale.set(1.28, 0.62, 0.92);
  bread.position.set(0.2, 0.878, -13.9);

  const cupRestPos = new THREE.Vector3(-0.12, 0.885, -13.78);
  const coffeeCupGroup = new THREE.Group();
  coffeeCupGroup.position.copy(cupRestPos);
  // TRUE HOLLOW OPEN porcelain mug (openEnded:true so dark glossy coffee is 100% visible inside rim!)
  const mugInnerMat = new THREE.MeshStandardMaterial({ color: '#d8cfc0', roughness: 0.52, side: THREE.BackSide });
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.052, 0.132, 24, 1, true), mugMat);
  const mugInner = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.046, 0.128, 24, 1, true), mugInnerMat);
  const mugBottom = new THREE.Mesh(new THREE.CircleGeometry(0.052, 24).rotateX(Math.PI / 2), mugMat);
  mugBottom.position.y = -0.066;
  const mugRim = new THREE.Mesh(new THREE.TorusGeometry(0.0605, 0.0055, 8, 24).rotateX(Math.PI / 2), mugMat);
  mugRim.position.y = 0.066;
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0088, 8, 18, Math.PI * 1.15), mugMat);
  mugHandle.rotation.z = -Math.PI * 0.56;
  mugHandle.position.set(0.062, 0, 0);
  const coffeeLiquid = new THREE.Mesh(
    new THREE.CircleGeometry(0.0565, 22).rotateX(-Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: '#241007', roughness: 0.06, clearcoat: 0.98 })
  );
  coffeeLiquid.position.set(0, 0.054, 0);
  const tableCrema = new THREE.Mesh(
    new THREE.RingGeometry(0.036, 0.053, 22).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#8f5a32', transparent: true, opacity: 0.6, depthWrite: false })
  );
  tableCrema.position.y = 0.0555;
  coffeeCupGroup.add(mug, mugInner, mugBottom, mugRim, mugHandle, coffeeLiquid, tableCrema);
  const cupSteam = createSteamParticles(28, '#fff4df', 0.22);

  // Side counter, gas stove, skillet & UPGRADED GLOWING MOTHER
  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.86, 2.2), new THREE.MeshStandardMaterial({ color: '#d8ccb8', roughness: 0.72 }));
  counter.position.set(-2.98, 0.43, -14.2);
  const stoveTop = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.82), new THREE.MeshStandardMaterial({ color: '#2c3138', metalness: 0.65, roughness: 0.35 }));
  stoveTop.position.set(-2.96, 0.88, -14.0);
  const skillet = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.065, 20), new THREE.MeshStandardMaterial({ color: '#1b1e22', metalness: 0.55, roughness: 0.4 }));
  skillet.position.set(-2.92, 0.94, -13.98);
  const stoveSteam = createSteamParticles(26, '#fff4df', 0.22);

  const mother = buildGlowingMother(disposables);
  mother.group.position.set(-2.08, 0, -14.0);
  // Orient mother cleanly toward the stove (-X) with a slight warm turn inward so her spoon & arm stay clear of walls!
  mother.group.rotation.y = -Math.PI * 0.42;

  // Upper wooden wall cabinets, warm hanging pendant lamp, & dining chairs for lived-in Latin kitchen
  const wallCab = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.78, 2.2), tableMat);
  wallCab.position.set(-3.18, 2.12, -14.2);
  const pendantCord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.65, 6), trimMat);
  pendantCord.position.set(0, 2.52, -13.9);
  const pendantShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.26, 0.18, 20, 1, true),
    new THREE.MeshStandardMaterial({ color: '#c98842', roughness: 0.55, side: THREE.DoubleSide })
  );
  pendantShade.position.set(0, 2.18, -13.9);
  const pendantBulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff2c2' }));
  pendantBulb.position.set(0, 2.12, -13.9);
  const chairBackL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.05), tableMat);
  chairBackL.position.set(-0.98, 0.76, -13.9);
  chairBackL.rotation.y = Math.PI / 2;
  const chairSeatL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), tableMat);
  chairSeatL.position.set(-0.82, 0.48, -13.9);
  const chairBackR = chairBackL.clone();
  chairBackR.position.x = 0.98;
  const chairSeatR = chairSeatL.clone();
  chairSeatR.position.x = 0.82;

  root.add(
    kFloor, kCeil, keL, keR, keT, kLeftWall, kRightWall, kWindowGlow, kSunBeam,
    kfL, kfR, kfT, kTable, runner, breadPlate, bread, coffeeCupGroup, cupSteam.points,
    counter, stoveTop, skillet, stoveSteam.points, mother.group,
    wallCab, pendantCord, pendantShade, pendantBulb, chairBackL, chairSeatL, chairBackR, chairSeatR
  );

  // =========================================================================
  // 4. DEDICATED ENTRY FOYER HALLWAY BEFORE FRONT DOOR (x: 0.1..1.7, z: -18.2..-22.2)
  // =========================================================================
  const foyerWallMat = new THREE.MeshStandardMaterial({ map: plasterTex, color: '#6b655c', roughness: 0.9 });
  const foyerFloor = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 4.2).rotateX(-Math.PI / 2), darkFloorMat);
  foyerFloor.position.set(0.9, 0, -20.2);
  const foyerCeil = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 4.2).rotateX(Math.PI / 2), foyerWallMat);
  foyerCeil.position.set(0.9, 2.75, -20.2);
  const foyerLeft = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.8).rotateY(Math.PI / 2), foyerWallMat);
  foyerLeft.position.set(0.05, 1.4, -20.2);
  const foyerRight = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.8).rotateY(-Math.PI / 2), foyerWallMat);
  foyerRight.position.set(1.75, 1.4, -20.2);
  // Small wooden bench & dim ceiling sconce inside entry hallway
  const foyerBench = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.95), new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.72 }));
  foyerBench.position.set(1.56, 0.21, -19.7);
  const sconceLight = new THREE.PointLight('#ffdca8', 1.1, 5.2, 1.6);
  sconceLight.position.set(0.9, 2.45, -20.0);

  // Wooden wall coat rack with 3 brass pegs + fuller dark wool coat (sleeves, lapels, buttons)
  const knobMat = new THREE.MeshPhysicalMaterial({ color: '#d4ab48', metalness: 0.9, roughness: 0.22 });
  const rackBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.78), new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.68 }));
  rackBar.position.set(0.08, 1.56, -20.7);
  [-0.24, 0, 0.24].forEach((oz) => {
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.1, 10).rotateZ(Math.PI / 2), knobMat);
    peg.position.set(0.12, 1.54, -20.7 + oz);
    root.add(peg);
  });
  const doormat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.025, 0.56), new THREE.MeshStandardMaterial({ color: '#473c32', roughness: 0.98 }));
  doormat.position.set(0.9, 0.012, -21.7);
  const wallMirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.85, 0.52), trimMat);
  wallMirrorFrame.position.set(1.72, 1.55, -20.2);
  const wallMirror = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.75).rotateY(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#7d8a98', metalness: 0.88, roughness: 0.16 }));
  wallMirror.position.set(1.695, 1.55, -20.2);

  const hangingCoatGroup = new THREE.Group();
  hangingCoatGroup.position.set(0.28, 1.52, -20.7);
  const coatHookMat = new THREE.MeshPhysicalMaterial({ color: '#191e26', roughness: 0.9, sheen: 0.35 });
  const coatBody = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.25, 0.9, 14), coatHookMat);
  coatBody.scale.set(0.46, 1.0, 1.05);
  coatBody.position.set(0, -0.46, 0);
  const coatCollar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.032, 8, 16), coatHookMat);
  coatCollar.rotation.x = Math.PI / 2;
  coatCollar.position.set(0, -0.02, 0);
  const sleeveL = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.62, 10), coatHookMat);
  sleeveL.position.set(0.02, -0.42, -0.22);
  sleeveL.rotation.x = 0.08;
  const sleeveR = sleeveL.clone();
  sleeveR.position.z = 0.22;
  sleeveR.rotation.x = -0.08;
  hangingCoatGroup.add(coatBody, coatCollar, sleeveL, sleeveR);

  // Hinged front door frame at z = -22.2 separating house interior from city sidewalk!
  const doorFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.8, 0.22), trimMat);
  doorFrameL.position.set(0.2, 1.4, -22.2);
  const doorFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.8, 0.22), trimMat);
  doorFrameR.position.set(1.6, 1.4, -22.2);
  const doorFrameT = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.62, 0.22), trimMat);
  doorFrameT.position.set(0.9, 2.52, -22.2);

  const frontDoorPivot = new THREE.Group();
  frontDoorPivot.position.set(0.35, 0, -22.2);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.22, 0.08), new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.6 }));
  doorPanel.position.set(0.56, 1.11, 0);
  const doorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.1), knobMat);
  doorPlate.position.set(0.98, 1.02, 0);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 10), knobMat);
  doorKnob.position.set(0.98, 1.02, 0.08);
  const doorKnobExt = doorKnob.clone();
  doorKnobExt.position.z = -0.08;
  frontDoorPivot.add(doorPanel, doorPlate, doorKnob, doorKnobExt);

  root.add(
    foyerFloor, foyerCeil, foyerLeft, foyerRight, foyerBench, sconceLight,
    rackBar, doormat, wallMirrorFrame, wallMirror,
    hangingCoatGroup, doorFrameL, doorFrameR, doorFrameT, frontDoorPivot
  );

  // =========================================================================
  // 5. REAL CITY BLOCK: HORIZONTAL SIDEWALK, 4-LANE AUTOPISTA, TRAFFIC,
  //    BRUTALIST SKYSCRAPERS & GIGANTIC TICKING CITY CLOCK
  // =========================================================================
  // House exterior facade along z = -22.2 (thin wall around door + flanks OUTSIDE kitchen x<-3.6, x>3.6!)
  const facadeMat = new THREE.MeshStandardMaterial({ map: concreteTex, color: '#6b7580', roughness: 0.9 });
  const houseFrontL = new THREE.Mesh(new THREE.BoxGeometry(4.0, 14, 0.25), facadeMat);
  houseFrontL.position.set(-1.65, 7, -22.25);
  const houseFrontR = new THREE.Mesh(new THREE.BoxGeometry(2.3, 14, 0.25), facadeMat);
  houseFrontR.position.set(2.6, 7, -22.25);
  // Upper story mass strictly ABOVE kitchen/foyer ceilings (y >= 3.0m) so ZERO geometry enters interior!
  const houseUpper = new THREE.Mesh(new THREE.BoxGeometry(7.6, 11, 20), facadeMat);
  houseUpper.position.set(0, 8.5, -12.2);
  // Flank apartment walls strictly OUTSIDE interior footprint (x <= -3.7 and x >= +3.7)
  const houseFlankL = new THREE.Mesh(new THREE.BoxGeometry(6.8, 14, 8), facadeMat);
  houseFlankL.position.set(-7.1, 7, -18.2);
  const houseFlankR = new THREE.Mesh(new THREE.BoxGeometry(6.8, 14, 8), facadeMat);
  houseFlankR.position.set(7.1, 7, -18.2);
  root.add(houseFrontL, houseFrontR, houseUpper, houseFlankL, houseFlankR);

  const rngCity = createSeededRandom(40219);
  // Neighboring concrete buildings lining the near side (z = -18.2), stopping cleanly east of Side St A (x >= -58)
  for (let i = -4; i <= 4; i++) {
    if (i >= -1 && i <= 1) continue;
    const h = 16 + rngCity() * 24;
    const b = new THREE.Mesh(new THREE.BoxGeometry(10.5, h, 8), facadeMat);
    b.position.set(i * 11.4, h / 2, -18.2);
    root.add(b);
  }
  // Towering brutalist skyscrapers lining far side of autopista (z = -50.5), stopping cleanly east of monolith plaza (x >= -58)!
  for (let i = -4; i <= 5; i++) {
    // Wide unobstructed sightline framing entire monumental clock tower at (-38, -66)!
    if (i === -4 || i === -3) continue;
    const h = 24 + rngCity() * 32;
    const b = new THREE.Mesh(new THREE.BoxGeometry(10 + rngCity() * 2.5, h, 9), facadeMat);
    b.position.set(i * 11.8, h / 2, -50.5);
    root.add(b);
  }

  // Huge continuous concrete ground slab underneath ALL buildings, alleyways, corners & side streets
  // so looking between any two buildings NEVER exposes an empty void ("callejón sin suelo")!
  const continuousCityGround = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 260).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#333942', roughness: 0.94 })
  );
  continuousCityGround.position.set(-40, -0.105, -65);
  continuousCityGround.frustumCulled = false;
  root.add(continuousCityGround);

  // Horizontal wide concrete sidewalk ending cleanly at Side St A corner (x: -60 .. +60)
  const sidewalk = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 5.4).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#454c56', roughness: 0.86 })
  );
  sidewalk.position.set(0, 0.0, -24.7);
  const curb = new THREE.Mesh(new THREE.BoxGeometry(120, 0.16, 0.28), new THREE.MeshStandardMaterial({ color: '#616973', roughness: 0.9 }));
  curb.position.set(0, -0.02, -27.25);

  // Widened 4-lane paved city HIGHWAY (AUTOPISTA) along X (z: -27.2..-42.2)
  // Lane 0 (z = -28.8): DEDICATED BUS & CURB LANE (ZERO cars ever drive here!)
  // Lane 1 (z = -32.4): Fast westbound passing lane (-X, 1.2m clear of bus!)
  // Median guardrail (z = -34.6, ending at x = -56 so it NEVER blocks Crosswalk 1 at x = -70!)
  // Lane 2 (z = -36.8): Eastbound inner lane (+X)
  // Lane 3 (z = -40.4): Eastbound outer lane (+X)
  const autopista = new THREE.Mesh(
    new THREE.PlaneGeometry(132, 15.0).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: highwayTex, roughness: 0.48, metalness: 0.12 })
  );
  autopista.position.set(6, -0.08, -34.7);
  const medianBarrier = new THREE.Mesh(
    new THREE.BoxGeometry(122, 0.52, 0.28),
    new THREE.MeshStandardMaterial({ color: '#58616c', roughness: 0.9 })
  );
  medianBarrier.position.set(5, 0.18, -34.6);
  root.add(medianBarrier);
  const farSidewalk = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 4.5).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#424952', roughness: 0.88 })
  );
  farSidewalk.position.set(0, 0.0, -44.2);

  // White crosswalk zebra stripes near the block entrance
  const stripeWhite = new THREE.MeshBasicMaterial({ color: '#cfd6de', transparent: true, opacity: 0.58 });
  for (let cz = -28.2; cz >= -41.4; cz -= 1.4) {
    const cs = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.55).rotateX(-Math.PI / 2), stripeWhite);
    cs.position.set(-4.2, -0.06, cz);
    root.add(cs);
  }

  // Streetlights lining the autopista (shared geometries & sprite material)
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1f252e', metalness: 0.72, roughness: 0.42 });
  const lampCore = new THREE.MeshBasicMaterial({ color: '#ffe0a8' });
  const lampGlowMat = new THREE.SpriteMaterial({ map: softGlowTex, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending });
  const lampPoleGeo = new THREE.CylinderGeometry(0.08, 0.11, 6.2, 8);
  const lampArmGeo = new THREE.BoxGeometry(0.1, 0.1, 1.4);
  const lampBulbGeo = new THREE.SphereGeometry(0.18, 10, 8);
  for (let lx = -54; lx <= 54; lx += 14) {
    const p = new THREE.Mesh(lampPoleGeo, poleMat);
    p.position.set(lx, 3.1, -27.1);
    const arm = new THREE.Mesh(lampArmGeo, poleMat);
    arm.position.set(lx, 6.1, -27.8);
    const bulb = new THREE.Mesh(lampBulbGeo, lampCore);
    bulb.position.set(lx, 6.0, -28.45);
    const glow = new THREE.Sprite(lampGlowMat);
    glow.position.copy(bulb.position);
    glow.scale.set(3.2, 3.2, 1);
    root.add(p, arm, bulb, glow);
  }

  // Detailed commuter cars strictly in NON-BUS lanes so cars NEVER collide with the bus!
  const carMeshes: Array<{ g: THREE.Group; laneZ: number; dir: 1 | -1; speed: number; offset: number }> = [];
  const carPalette = ['#2d3540', '#1d2229', '#4a525c', '#3c434d', '#242b33', '#5a6069'];
  const cBodyMats = carPalette.map(
    (hex) => new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.36, metalness: 0.5, clearcoat: 0.4 })
  );
  const cGlassMat = new THREE.MeshPhysicalMaterial({ color: '#18202a', roughness: 0.14, metalness: 0.8 });
  const cBodyGeo = new THREE.BoxGeometry(4.35, 0.72, 1.84);
  const cCabinGeo = new THREE.BoxGeometry(2.35, 0.64, 1.62);
  const cRoofGeo = new THREE.BoxGeometry(1.75, 0.08, 1.56);
  const cBumperGeo = new THREE.BoxGeometry(0.18, 0.24, 1.88);
  const cHlGeo = new THREE.BoxGeometry(0.12, 0.16, 0.34);
  const cTlGeo = new THREE.BoxGeometry(0.1, 0.14, 0.38);
  const cWheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14).rotateX(Math.PI / 2);
  const cRimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 10).rotateX(Math.PI / 2);
  const cTireMat = new THREE.MeshStandardMaterial({ color: '#13161b', roughness: 0.9 });
  const cRimMat = new THREE.MeshStandardMaterial({ color: '#8f98a2', metalness: 0.8, roughness: 0.32 });
  const cBumperMat = new THREE.MeshStandardMaterial({ color: '#1b2026', roughness: 0.5 });
  const hlMat = new THREE.MeshBasicMaterial({ color: '#fff2cc' });
  const tlMat = new THREE.MeshBasicMaterial({ color: '#d9382e' });

  for (let c = 0; c < 10; c++) {
    const dir: 1 | -1 = c % 3 === 0 ? -1 : 1;
    // Westbound cars stay in passing lane -32.4 (never -28.8 bus lane!). Eastbound in -36.8 / -40.4.
    const laneZ = dir < 0 ? -32.4 : c % 2 === 0 ? -36.8 : -40.4;
    const cg = new THREE.Group();
    const bodyMat = cBodyMats[c % cBodyMats.length];
    const body = new THREE.Mesh(cBodyGeo, bodyMat);
    body.position.y = 0.64;
    const cabin = new THREE.Mesh(cCabinGeo, cGlassMat);
    cabin.position.set(dir * -0.18, 1.28, 0);
    const roofCap = new THREE.Mesh(cRoofGeo, bodyMat);
    roofCap.position.set(dir * -0.18, 1.62, 0);
    const bumperF = new THREE.Mesh(cBumperGeo, cBumperMat);
    bumperF.position.set(dir * 2.18, 0.42, 0);
    const bumperR = bumperF.clone();
    bumperR.position.x = -dir * 2.18;
    [[-1.32, 0.9], [1.32, 0.9], [-1.32, -0.9], [1.32, -0.9]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(cWheelGeo, cTireMat);
      w.position.set(wx, 0.36, wz);
      const r = new THREE.Mesh(cRimGeo, cRimMat);
      r.position.set(wx, 0.36, wz);
      cg.add(w, r);
    });
    [-0.64, 0.64].forEach((hz) => {
      const hl = new THREE.Mesh(cHlGeo, hlMat);
      hl.position.set(dir * 2.19, 0.68, hz);
      const tl = new THREE.Mesh(cTlGeo, tlMat);
      tl.position.set(-dir * 2.19, 0.7, hz);
      cg.add(hl, tl);
    });
    cg.add(body, cabin, roofCap, bumperF, bumperR);
    cg.position.set(0, -0.08, laneZ);
    root.add(cg);
    carMeshes.push({ g: cg, laneZ, dir, speed: 10.5 + (c % 3) * 3.4, offset: c * 15.5 });
  }

  // Monumental brutalist skyscraper clock tower with stepped podium, pilasters, stone cornices,
  // lit vertical window strips, recessed dial chamber, ornate bronze bezel & brass ticks!
  const towerMat = new THREE.MeshStandardMaterial({ map: concreteTex, color: '#4e5864', roughness: 0.9 });
  const towerTrimMat = new THREE.MeshStandardMaterial({ color: '#323943', roughness: 0.82 });
  const towerDarkMat = new THREE.MeshStandardMaterial({ color: '#1d2229', roughness: 0.72, metalness: 0.35 });
  const towerBrassMat = new THREE.MeshPhysicalMaterial({ color: '#c4a04e', metalness: 0.86, roughness: 0.26 });
  const towerWinMat = new THREE.MeshBasicMaterial({ color: '#ffe5ad', transparent: true, opacity: 0.42 });

  const clockTower = new THREE.Group();
  clockTower.position.set(-38, 0, -66);

  // Heavy stepped brutalist podium & recessed main shaft
  const tPodium = new THREE.Mesh(new THREE.BoxGeometry(24, 9.5, 17), towerTrimMat);
  tPodium.position.y = 4.75;
  const tPodiumLedge = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.9, 18.2), towerDarkMat);
  tPodiumLedge.position.y = 9.7;
  const tBase = new THREE.Mesh(new THREE.BoxGeometry(19.6, 26, 14.5), towerMat);
  tBase.position.y = 22.8;
  // Horizontal cornice bands framing the mid-shaft & clock belfry
  [10.4, 27.6, 35.8].forEach((ly) => {
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(21.0, 0.85, 15.9), towerTrimMat);
    ledge.position.y = ly;
    clockTower.add(ledge);
  });
  // Architectural vertical brutalist corner pilasters & mid buttresses flanking clock face
  [-9.2, -6.9, 6.9, 9.2].forEach((fx) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.15, 36.2, 1.9), towerTrimMat);
    fin.position.set(fx, 18.1, 7.2);
    clockTower.add(fin);
    // Subtle lit narrow architectural window slots rising up outer bays
    if (Math.abs(fx) > 8.0) {
      for (let wy = 12; wy <= 32; wy += 3.2) {
        const wSlot = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 2.0), towerWinMat);
        wSlot.position.set(fx > 0 ? fx - 1.15 : fx + 1.15, wy, 7.36);
        clockTower.add(wSlot);
      }
    }
  });
  // Setback upper belfry with dark louvered acoustic vents + stepped gothic crown + spire & beacon
  const tBelfry = new THREE.Mesh(new THREE.BoxGeometry(15.2, 8.6, 12.2), towerTrimMat);
  tBelfry.position.y = 40.2;
  [-3.8, 0, 3.8].forEach((vx) => {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(2.1, 4.6, 0.4), towerDarkMat);
    vent.position.set(vx, 40.2, 6.15);
    clockTower.add(vent);
  });
  const tCrown = new THREE.Mesh(new THREE.BoxGeometry(16.4, 1.1, 13.4), towerDarkMat);
  tCrown.position.y = 44.8;
  const tSpire = new THREE.Mesh(new THREE.ConeGeometry(6.4, 11.5, 4), towerDarkMat);
  tSpire.rotation.y = Math.PI / 4;
  tSpire.position.y = 50.8;
  const tMast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 7.5, 8), towerDarkMat);
  tMast.position.y = 58.0;
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff4238' }));
  beacon.position.set(0, 62.0, 0);

  // Deep recessed dark stone clock chamber + sculpted riveted bronze bezel + softly backlit opal dial
  const dialY = 18.8;
  const dialChamber = new THREE.Mesh(
    new THREE.CylinderGeometry(7.7, 7.7, 1.1, 48).rotateX(Math.PI / 2),
    towerDarkMat
  );
  dialChamber.position.set(0, dialY, 6.85);
  const dialBezel = new THREE.Mesh(
    new THREE.TorusGeometry(7.05, 0.58, 16, 56),
    towerDarkMat
  );
  dialBezel.position.set(0, dialY, 7.36);
  const dialBrassRing = new THREE.Mesh(
    new THREE.TorusGeometry(6.45, 0.14, 10, 56),
    towerBrassMat
  );
  dialBrassRing.position.set(0, dialY, 7.46);
  // 12 sculpted raised brass hour rivets around bezel
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), towerBrassMat);
    stud.position.set(Math.sin(a) * 7.05, dialY + Math.cos(a) * 7.05, 7.82);
    clockTower.add(stud);
  }
  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(6.75, 56),
    new THREE.MeshBasicMaterial({ map: bareDialTex, color: '#f3eee0' })
  );
  dialFace.position.set(0, dialY, 7.42);
  const clockGlowHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSoftGlowSpriteTexture('rgba(235,232,220,0.44)', 'rgba(170,185,205,0.12)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  clockGlowHalo.position.set(0, dialY, 7.75);
  clockGlowHalo.scale.set(22, 22, 1);

  // Heavy beveled cast-iron clock hands with sculpted diamond finials & counterweights (8:48 AM -> ticking coldly)
  const handDark = new THREE.MeshBasicMaterial({ color: '#0d1015' });
  const hourHandPivot = new THREE.Group();
  hourHandPivot.position.set(0, dialY, 7.56);
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.58, 4.6, 0.22), handDark);
  hourHand.position.y = 1.45;
  const hourTip = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 4), handDark);
  hourTip.position.y = 4.1;
  hourHandPivot.add(hourHand, hourTip);
  hourHandPivot.rotation.z = -(8.8 / 12) * Math.PI * 2;
  const minHandPivot = new THREE.Group();
  minHandPivot.position.set(0, dialY, 7.7);
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.38, 6.2, 0.22), handDark);
  minHand.position.y = 2.25;
  const minTip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 4), handDark);
  minTip.position.y = 5.6;
  minHandPivot.add(minHand, minTip);
  const secHandPivot = new THREE.Group();
  secHandPivot.position.set(0, dialY, 7.82);
  const secHand = new THREE.Mesh(new THREE.BoxGeometry(0.15, 6.4, 0.14), new THREE.MeshBasicMaterial({ color: '#992820' }));
  secHand.position.y = 2.4;
  secHandPivot.add(secHand);
  const dialHub = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.64, 0.44, 24).rotateX(Math.PI / 2), towerBrassMat);
  dialHub.position.set(0, dialY, 7.88);

  clockTower.add(
    tPodium, tPodiumLedge, tBase, tBelfry, tCrown, tSpire, tMast, beacon,
    dialChamber, dialBezel, dialBrassRing, dialFace, clockGlowHalo,
    hourHandPivot, minHandPivot, secHandPivot, dialHub
  );
  clockTower.traverse((obj) => {
    obj.frustumCulled = false;
  });
  root.add(sidewalk, curb, autopista, farSidewalk, clockTower);

  // Horizontal sidewalk commuters walking along X (ending cleanly at x = -60 where Act 2 crowd seamlessly continues!)
  const rushCrowd = buildArticulatedCrowd(86, 99123, 'x', -24.5, 1.9, -60, 36, 0, true);
  root.add(rushCrowd.group);

  // =========================================================================
  // 6. CONCRETE BUS STOP SHELTER (deep cold shadow at x = -18.5, z = -26.35)
  // =========================================================================
  const shelterMat = new THREE.MeshStandardMaterial({ color: '#39404a', roughness: 0.92 });
  const shelter = new THREE.Group();
  shelter.position.set(-18.5, 0, -26.3);
  const sRoof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 2.2), shelterMat);
  sRoof.position.set(0, 2.75, 0);
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.6, 0.22), shelterMat);
  sBack.position.set(0, 1.35, -0.92);
  const sGlassSide = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 2.4, 1.85),
    new THREE.MeshPhysicalMaterial({ color: '#6b8096', transparent: true, opacity: 0.26, roughness: 0.14 })
  );
  sGlassSide.position.set(-2.65, 1.35, 0);
  const sBench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.48), new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.8 }));
  sBench.position.set(0, 0.52, -0.52);
  const sSignPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.3, 8), poleMat);
  sSignPole.position.set(3.2, 1.65, 0.5);
  const sSignDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 16).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#335a7e', roughness: 0.5 }));
  sSignDisc.position.set(3.2, 3.0, 0.5);
  shelter.add(sRoof, sBack, sGlassSide, sBench, sSignPole, sSignDisc);
  root.add(shelter);

  // =========================================================================
  // 7. TRUE HOLLOW WALKABLE WEATHERED CITY BUS INTERIOR
  //    Facing -X: curb boarding doors on +Z at local x = -4.1;
  //    Right-side windows (-Z) look straight across autopista at the clock!
  // =========================================================================
  const busGroup = new THREE.Group();
  busGroup.position.set(36, -0.08, -28.8);

  const bExtMat = new THREE.MeshPhysicalMaterial({ color: '#3e4a57', roughness: 0.58, metalness: 0.22, clearcoat: 0.25 });
  const bRubberFloor = new THREE.MeshStandardMaterial({ color: '#202429', roughness: 0.94 });
  const bCeilingMat = new THREE.MeshStandardMaterial({ color: '#7a828c', roughness: 0.85 });
  const bStripeMat = new THREE.MeshStandardMaterial({ color: '#8f99a3', roughness: 0.52 });
  const bFrameMat = new THREE.MeshStandardMaterial({ color: '#1b2026', roughness: 0.5 });
  const bSteelMat = new THREE.MeshPhysicalMaterial({ color: '#b4bec8', metalness: 0.9, roughness: 0.28 });
  const bStrapMat = new THREE.MeshStandardMaterial({ color: '#2a2c30', roughness: 0.85 });
  const bSeatBlueMat = new THREE.MeshPhysicalMaterial({ color: '#1d3859', roughness: 0.62, metalness: 0.08 });
  const bGlassMat = new THREE.MeshPhysicalMaterial({
    map: busGlassTex,
    color: '#c2d0de',
    transparent: true,
    opacity: 0.24,
    roughness: 0.2,
    metalness: 0.08,
    depthWrite: false,
  });

  // Dusty rubber interior floor & roof shell (hollow walkable cabin!)
  const bFloor = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.14, 3.0), bRubberFloor);
  bFloor.position.set(0, 0.64, 0);
  const bRoof = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.18, 3.0), bCeilingMat);
  bRoof.position.set(0, 3.06, 0);
  const bRearWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 3.0), bExtMat);
  bRearWall.position.set(6.22, 1.85, 0);
  const bFrontWallLower = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.05, 3.0), bExtMat);
  bFrontWallLower.position.set(-6.2, 1.18, 0);
  const bWindshield = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 1.45).rotateY(-Math.PI / 2), bGlassMat);
  bWindshield.position.set(-6.28, 2.28, 0);
  // Subtle driver dashboard & steering wheel silhouette inside front
  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 1.1), bFrameMat);
  dash.position.set(-5.85, 1.38, -0.78);
  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 18), bStrapMat);
  steering.position.set(-5.55, 1.56, -0.78);
  steering.rotation.y = Math.PI / 2;
  steering.rotation.x = 0.52;
  const routeSign = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 1.15), new THREE.MeshBasicMaterial({ color: '#e6a33e' }));
  routeSign.position.set(-6.18, 2.86, 0);
  busGroup.add(dash, steering, routeSign);

  // Lower side skirts (lowered sill y=1.38 on -Z so seated protagonist sees HUGE panoramic view!)
  const bSkirtRight = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.72, 0.14), bExtMat);
  bSkirtRight.position.set(0, 1.0, -1.45);
  const bStripeRight = new THREE.Mesh(new THREE.BoxGeometry(12.62, 0.14, 0.16), bStripeMat);
  bStripeRight.position.set(0, 0.92, -1.46);
  const bSkirtLeftRear = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.88, 0.14), bExtMat);
  bSkirtLeftRear.position.set(1.48, 1.06, 1.45);
  const bSkirtLeftFront = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.88, 0.14), bExtMat);
  bSkirtLeftFront.position.set(-5.6, 1.06, 1.45);

  // Re-spaced window pillars: protagonist seat at local x = 0.2 sits DEAD CENTER in wide 2.3m bay [-1.0, +1.3]!
  [-5.6, -3.3, -1.0, 1.3, 3.6, 5.6].forEach((wx) => {
    const pilR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.62, 0.12), bFrameMat);
    pilR.position.set(wx, 2.18, -1.44);
    busGroup.add(pilR);
    if (wx > -3.1 || wx < -5.1) {
      const pilL = pilR.clone();
      pilL.position.z = 1.44;
      busGroup.add(pilL);
    }
  });
  const glassRight = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 1.56), bGlassMat);
  glassRight.position.set(0, 2.16, -1.42);
  const glassLeft = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 1.52), bGlassMat);
  glassLeft.position.set(1.45, 2.24, 1.42);

  // 3 ribbed metal entry steps inside front-curb doorway (x = -4.1, z = 1.42 -> 0.72)
  for (let st = 0; st < 3; st++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.16, 0.3), bSteelMat);
    step.position.set(-4.1, 0.24 + st * 0.17, 1.32 - st * 0.28);
    busGroup.add(step);
  }

  // Wheels underneath chassis
  const wheelGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.36, 18);
  wheelGeo.rotateX(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#14171c', roughness: 0.88 });
  [[-3.6, 1.46], [3.6, 1.46], [-3.6, -1.46], [3.6, -1.46]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, 0.54, wz);
    busGroup.add(w);
  });

  // Scratched stainless steel vertical handrails + 2 overhead rails + swaying strap handles
  const swayStraps: THREE.Group[] = [];
  [-0.56, 0.56].forEach((rz) => {
    const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 10.6, 8).rotateZ(Math.PI / 2), bSteelMat);
    topRail.position.set(0.2, 2.66, rz);
    busGroup.add(topRail);
    for (let px = -3.2; px <= 4.4; px += 2.5) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.34, 8), bSteelMat);
      pole.position.set(px, 1.84, rz);
      busGroup.add(pole);
    }
    for (let sx = -2.8; sx <= 4.0; sx += 1.12) {
      const strap = new THREE.Group();
      strap.position.set(sx, 2.65, rz);
      const cord = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.24, 0.014), bStrapMat);
      cord.position.y = -0.12;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 14), bStrapMat);
      ring.position.y = -0.28;
      strap.add(cord, ring);
      busGroup.add(strap);
      swayStraps.push(strap);
    }
  });

  // Worn dark blue plastic seats along both sides (leaving EMPTY window seat on -Z right side at local x = 0.2!)
  const seatBaseGeo = new THREE.BoxGeometry(0.56, 0.08, 0.64);
  const seatBackGeo = new THREE.BoxGeometry(0.09, 0.56, 0.62);
  for (let sx = -2.2; sx <= 4.4; sx += 1.2) {
    // Right (-Z skyline window side)
    const sbR = new THREE.Mesh(seatBaseGeo, bSeatBlueMat);
    sbR.position.set(sx, 1.06, -1.04);
    const bkR = new THREE.Mesh(seatBackGeo, bSeatBlueMat);
    bkR.position.set(sx + 0.24, 1.34, -1.04);
    busGroup.add(sbR, bkR);
    // Left (+Z curb side)
    const sbL = new THREE.Mesh(seatBaseGeo, bSeatBlueMat);
    sbL.position.set(sx, 1.06, 1.04);
    const bkL = new THREE.Mesh(seatBackGeo, bSeatBlueMat);
    bkL.position.set(sx + 0.24, 1.34, 1.04);
    busGroup.add(sbL, bkL);
  }

  // Dim flickering fluorescent overhead ceiling strips + interior bus glow light
  const stripMat = new THREE.MeshBasicMaterial({ color: '#d8e8f5' });
  [-3.2, 0.2, 3.6].forEach((fx) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 0.2), stripMat);
    strip.position.set(fx, 2.95, 0);
    busGroup.add(strip);
  });
  const busCabinLight = new THREE.PointLight('#cfe2f5', 1.8, 9.5, 1.5);
  busCabinLight.position.set(-0.2, 2.6, 0);

  // Tired standing & seated commuters inside bus (shared materials & geometries!)
  const passengerMatPalette = ['#1a2029', '#252c36', '#2e333c', '#1e2630'];
  const pCoatMats = passengerMatPalette.map((hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.88 }));
  const pTrouserMat = new THREE.MeshStandardMaterial({ color: '#171b22', roughness: 0.92 });
  const skinCol = new THREE.MeshStandardMaterial({ color: '#cfa082', roughness: 0.72 });
  const hairCol = new THREE.MeshStandardMaterial({ color: '#1b1614', roughness: 0.78 });
  const pSeatedTorsoGeo = new THREE.CylinderGeometry(0.16, 0.2, 0.62, 10);
  const pStandTorsoGeo = new THREE.CylinderGeometry(0.16, 0.2, 0.86, 10);
  const pCollarGeo = new THREE.TorusGeometry(0.105, 0.028, 6, 12).rotateX(Math.PI / 2);
  const pNeckGeo = new THREE.CylinderGeometry(0.048, 0.058, 0.1, 8);
  const pHeadGeo = new THREE.SphereGeometry(0.1, 12, 10);
  const pHairGeo = new THREE.SphereGeometry(0.106, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const pLegGeo = new THREE.CylinderGeometry(0.075, 0.065, 0.56, 8);
  const pArmGeo = new THREE.CapsuleGeometry(0.04, 0.42, 4, 8);
  const pThighGeo = new THREE.BoxGeometry(0.32, 0.14, 0.36);
  const pShinGeo = new THREE.BoxGeometry(0.3, 0.36, 0.14);

  const addBusPassenger = (lx: number, ly: number, lz: number, seated: boolean, idx: number, yaw: number) => {
    const pg = new THREE.Group();
    const cm = pCoatMats[idx % pCoatMats.length];
    const torso = new THREE.Mesh(seated ? pSeatedTorsoGeo : pStandTorsoGeo, cm);
    torso.position.y = seated ? 0.34 : 0.88;
    const collar = new THREE.Mesh(pCollarGeo, pTrouserMat);
    collar.position.y = seated ? 0.64 : 1.3;
    const neck = new THREE.Mesh(pNeckGeo, skinCol);
    neck.position.y = seated ? 0.68 : 1.35;
    const head = new THREE.Mesh(pHeadGeo, skinCol);
    head.scale.set(0.92, 1.08, 0.96);
    head.position.set(0, seated ? 0.8 : 1.47, 0.02);
    head.rotation.x = 0.2;
    const hair = new THREE.Mesh(pHairGeo, hairCol);
    hair.position.set(0, seated ? 0.82 : 1.49, 0.0);
    hair.rotation.x = -0.25;
    pg.add(torso, collar, neck, head, hair);
    if (!seated) {
      const legL = new THREE.Mesh(pLegGeo, pTrouserMat);
      legL.position.set(-0.09, 0.28, 0);
      const legR = legL.clone();
      legR.position.x = 0.09;
      const upArm = new THREE.Mesh(pArmGeo, cm);
      upArm.position.set(0.22, 1.48, 0.04);
      upArm.rotation.z = -0.22;
      pg.add(legL, legR, upArm);
    } else {
      const thigh = new THREE.Mesh(pThighGeo, pTrouserMat);
      thigh.position.set(0, 0.06, 0.16);
      const shin = new THREE.Mesh(pShinGeo, pTrouserMat);
      shin.position.set(0, -0.14, 0.3);
      pg.add(thigh, shin);
    }
    pg.position.set(lx, ly, lz);
    pg.rotation.y = yaw;
    busGroup.add(pg);
  };
  // Standing silently shoulder-to-shoulder down narrow aisle
  addBusPassenger(-1.8, 0.72, 0.26, false, 0, -Math.PI / 2);
  addBusPassenger(1.6, 0.72, 0.32, false, 1, -Math.PI / 2);
  addBusPassenger(3.1, 0.72, -0.24, false, 2, -Math.PI / 2);
  addBusPassenger(-0.5, 0.72, 0.42, false, 3, Math.PI / 2);
  // Seated tired commuters (leaving empty window seat at x=0.2, z=-1.04!)
  addBusPassenger(-1.0, 1.06, -1.04, true, 0, -Math.PI / 2);
  addBusPassenger(1.4, 1.06, -1.04, true, 2, -Math.PI / 2);
  addBusPassenger(-1.0, 1.06, 1.04, true, 1, -Math.PI / 2);
  addBusPassenger(0.2, 1.06, 1.04, true, 3, -Math.PI / 2);
  addBusPassenger(2.6, 1.06, 1.04, true, 0, -Math.PI / 2);

  // Twin glowing headlights facing -X (approaching shelter from the right down misty avenue!)
  const hlSpriteL = new THREE.Sprite(new THREE.SpriteMaterial({ map: headlightTex, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
  hlSpriteL.position.set(-6.45, 1.05, 0.95);
  hlSpriteL.scale.set(2.4, 2.4, 1);
  const hlSpriteR = hlSpriteL.clone();
  hlSpriteR.position.z = -0.95;

  // Folding accordion door leaves on sidewalk curb side (+Z at local x = -4.1)
  const doorLeafL = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.18, 0.08), new THREE.MeshStandardMaterial({ color: '#262f38', roughness: 0.45 }));
  const doorLeafR = doorLeafL.clone();

  busGroup.add(
    bFloor, bRoof, bRearWall, bFrontWallLower, bWindshield,
    bSkirtRight, bStripeRight, bSkirtLeftRear, bSkirtLeftFront,
    glassRight, glassLeft, busCabinLight, hlSpriteL, hlSpriteR, doorLeafL, doorLeafR
  );
  root.add(busGroup);

  // Tight single-file doorway-aligned passengers strictly entering/exiting THROUGH the open bus door
  // at world x = -22.6 (local x = -4.1, z = -27.35 -> climbing steps y: 0 <-> 0.56)!
  // Zero commuters ever pass through the solid metal side walls of the bus!
  const dwLegGeo = new THREE.CylinderGeometry(0.068, 0.056, 0.68, 8);
  const dwTorsoGeo = new THREE.CylinderGeometry(0.16, 0.21, 0.82, 10);
  const dwHeadGeo = new THREE.SphereGeometry(0.1, 10, 8);
  const dwHairGeo = new THREE.SphereGeometry(0.106, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6);
  const buildDoorWalker = (idx: number) => {
    const wg = new THREE.Group();
    const cm = pCoatMats[idx % pCoatMats.length];
    const legL = new THREE.Mesh(dwLegGeo, pTrouserMat);
    legL.position.set(-0.08, 0.34, 0);
    const legR = legL.clone();
    legR.position.x = 0.08;
    const torso = new THREE.Mesh(dwTorsoGeo, cm);
    torso.position.y = 0.96;
    const head = new THREE.Mesh(dwHeadGeo, skinCol);
    head.position.set(0, 1.48, 0.01);
    const hair = new THREE.Mesh(dwHairGeo, hairCol);
    hair.position.set(0, 1.5, 0);
    hair.rotation.x = -0.25;
    wg.add(legL, legR, torso, head, hair);
    return { g: wg, legL, legR };
  };
  const doorExiters = Array.from({ length: 5 }, (_, i) => {
    const w = buildDoorWalker(i);
    w.g.visible = false;
    root.add(w.g);
    return w;
  });
  const doorBoarders = Array.from({ length: 6 }, (_, i) => {
    const w = buildDoorWalker(i + 2);
    w.g.visible = false;
    root.add(w.g);
    return w;
  });

  return {
    root,
    busGroup,
    update: (time, tableMugVisible, coffeeLevel, coatGrabT, doorOpenT, busX, busDoorOpen, waveOutT, surgeInT, busVib, swayAmp) => {
      // Glowing loving mother gently stirring skillet at stove
      mother.head.rotation.y = Math.sin(time * 0.55) * 0.08;
      mother.head.rotation.x = 0.14 + Math.sin(time * 1.0) * 0.03;
      mother.rightArm.rotation.x = -0.22 + Math.sin(time * 1.55) * 0.075;
      mother.leftArm.rotation.x = -0.18;
      mother.auraSprite.material.opacity = 0.52 + Math.sin(time * 1.4) * 0.1;

      // Table mug hides cleanly when held inside protagonist's real hand-attached mug!
      // And when set back down, dark coffee liquid is visibly lower!
      coffeeCupGroup.visible = tableMugVisible;
      coffeeCupGroup.position.copy(cupRestPos);
      coffeeCupGroup.rotation.set(0, 0, 0);
      // Keep coffee nearly full after one small careful hot sip (0.86 -> 1.0)!
      const lvl = THREE.MathUtils.clamp(coffeeLevel, 0.78, 1.0);
      const liqY = THREE.MathUtils.lerp(0.026, 0.054, (lvl - 0.78) / 0.22);
      coffeeLiquid.position.y = liqY;
      tableCrema.position.y = liqY + 0.0015;
      if (tableMugVisible) {
        cupSteam.update(time, cupRestPos.x, cupRestPos.y + 0.06, cupRestPos.z, 0.07, 0.58);
      } else {
        cupSteam.update(time, -99, -99, -99, 0.01, 0.01);
      }
      stoveSteam.update(time, -2.92, 0.99, -13.98, 0.11, 0.72);

      // Update moving cars seen outside bedroom window
      for (const wc of winCars) {
        const zRaw = (((wc.offset + time * wc.speed * wc.dir) % 36) + 36) % 36;
        wc.g.position.z = zRaw - 18;
      }

      // Hanging coat stays firmly on the peg until left hand actually grips it,
      // then pulls straight DOWN close to the wall hook (NEVER flying toward the camera!)
      const pullT = THREE.MathUtils.smoothstep(coatGrabT, 0.28, 0.85);
      hangingCoatGroup.position.set(
        THREE.MathUtils.lerp(0.28, 0.36, pullT),
        THREE.MathUtils.lerp(1.52, 1.18, pullT),
        THREE.MathUtils.lerp(-20.7, -20.56, pullT)
      );
      hangingCoatGroup.rotation.set(pullT * 0.18, pullT * 0.32, 0);
      hangingCoatGroup.visible = coatGrabT < 0.88;

      // Front exit door swings cleanly inward
      frontDoorPivot.rotation.y = THREE.MathUtils.smoothstep(doorOpenT, 0, 1) * 1.72;

      // Horizontal autopista cars moving continuously along X
      for (const car of carMeshes) {
        const span = 140;
        const xRaw = (((car.offset + time * car.speed * car.dir) % span) + span) % span;
        car.g.position.x = xRaw - 70;
      }

      // Gigantic illuminated clock ticking relentlessly (8:48 AM -> tick-tock)
      minHandPivot.rotation.z = -((48 + Math.floor(time * 0.5) / 10) / 60) * Math.PI * 2;
      secHandPivot.rotation.z = -(Math.floor(time) / 60) * Math.PI * 2;

      // Horizontal sidewalk commuters walking in collision-free directional lanes
      rushCrowd.update(time, 1.12);
      winEarlyCrowd.update(time, 0.45);

      // Bus position + subtle engine vibration + swaying overhead straps!
      busGroup.position.x = busX;
      busGroup.position.y = -0.08 + Math.sin(time * 42) * 0.006 * busVib;
      for (let i = 0; i < swayStraps.length; i++) {
        swayStraps[i].rotation.z = Math.sin(time * 2.4 + i * 0.7) * 0.16 * swayAmp;
        swayStraps[i].rotation.x = Math.cos(time * 1.9 + i * 0.5) * 0.07 * swayAmp;
      }

      const fold = THREE.MathUtils.smoothstep(busDoorOpen, 0, 1);
      doorLeafL.position.set(-4.48 - fold * 0.48, 1.66, 1.49 + fold * 0.22);
      doorLeafL.rotation.y = -fold * 1.25;
      doorLeafR.position.set(-3.72 + fold * 0.48, 1.66, 1.49 + fold * 0.22);
      doorLeafR.rotation.y = fold * 1.25;

      // Door-aligned exiting queue: step OUT of doorway (-27.8 -> -26.0) stepping DOWN 3 steps,
      // then turn left onto sidewalk (-X) completely clear of the bus!
      doorExiters.forEach((w, idx) => {
        const u = waveOutT * 1.85 - idx * 0.22;
        if (u <= 0 || u >= 1.25) {
          w.g.visible = false;
          return;
        }
        w.g.visible = true;
        const stepOut = THREE.MathUtils.clamp(u / 0.55, 0, 1);
        const walkAway = THREE.MathUtils.clamp((u - 0.52) / 0.7, 0, 1);
        const sideSign = idx % 2 === 0 ? -1 : 1;
        w.g.position.set(
          busX - 4.1 + sideSign * (0.14 * (idx % 2) + walkAway * 3.4),
          THREE.MathUtils.lerp(0.56, 0.0, stepOut),
          THREE.MathUtils.lerp(-27.85, -25.8, stepOut) + walkAway * 0.35
        );
        w.g.rotation.y = walkAway > 0.05 ? (sideSign > 0 ? Math.PI / 2 : -Math.PI / 2) : 0;
        const stride = Math.sin(time * 7.5 + idx * 1.3) * 0.32;
        w.legL.rotation.x = stride;
        w.legR.rotation.x = -stride;
      });

      // Door-aligned boarding queue: walk straight in line toward doorway x = -22.6,
      // step UP the 3 metal steps (-26.1 -> -27.9, y: 0 -> 0.56), vanish inside cabin!
      doorBoarders.forEach((w, idx) => {
        const u = surgeInT * 1.95 - idx * 0.24;
        if (u <= 0 || u >= 1.1) {
          w.g.visible = false;
          return;
        }
        w.g.visible = true;
        const q = THREE.MathUtils.clamp(u, 0, 1);
        const stepUp = THREE.MathUtils.smoothstep(q, 0.42, 0.96);
        w.g.position.set(
          busX - 4.1 + (idx % 2 === 0 ? -0.18 : 0.18) * (1 - stepUp),
          THREE.MathUtils.lerp(0.0, 0.56, stepUp),
          THREE.MathUtils.lerp(-24.9, -27.95, q)
        );
        w.g.rotation.y = Math.PI;
        const stride = Math.sin(time * 8.2 + idx * 1.7) * 0.34;
        w.legL.rotation.x = stride;
        w.legR.rotation.x = -stride;
      });
    },
    dispose: () => {
      cupSteam.dispose();
      stoveSteam.dispose();
      winEarlyCrowd.dispose();
      rushCrowd.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}
