import * as THREE from 'three';
import { createSeededRandom } from './meadowProcedural';
import { createBrutalistFacadeTexture, createExpressiveFaceTexture } from './soloLocoTextures';

function createSoftHaloTexture(innerRgba: string, midRgba: string): THREE.CanvasTexture {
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

/** Procedural soft luminous full moon texture with subtle mare craters. */
function createFullMoonTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(228, 224, 12, 256, 256, 248);
  grad.addColorStop(0, '#f7f9ff');
  grad.addColorStop(0.7, '#dce5f2');
  grad.addColorStop(1, '#aebed4');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(256, 256, 246, 0, Math.PI * 2);
  ctx.fill();

  const rng = createSeededRandom(1984);
  for (let i = 0; i < 42; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * 190;
    const x = 256 + Math.cos(a) * r;
    const y = 256 + Math.sin(a) * r;
    const rad = 10 + rng() * 38;
    ctx.fillStyle = `rgba(116,132,158,${0.08 + rng() * 0.14})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Dark glass skyscraper curtain wall texture with cold reflections. */
function createGlassCurtainTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1b2430';
  ctx.fillRect(0, 0, 512, 512);
  const rng = createSeededRandom(6633);
  for (let y = 0; y < 512; y += 32) {
    for (let x = 0; x < 512; x += 24) {
      const lit = rng();
      if (lit > 0.78) {
        ctx.fillStyle = `rgba(148,176,204,${0.25 + rng() * 0.25})`;
      } else {
        ctx.fillStyle = `rgba(42,58,76,${0.4 + rng() * 0.35})`;
      }
      ctx.fillRect(x + 2, y + 2, 20, 28);
    }
  }
  ctx.strokeStyle = '#0e131a';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 512; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 6);
  return tex;
}

/**
 * Completely normal, real human young woman in everyday clothing:
 * camel-taupe wool trench coat, dark jeans, soft knit scarf, leather shoulder bag,
 * natural chestnut hair, subtle calm gait — ZERO supernatural glow, ZERO halo, ZERO aura!
 */
export function buildOrdinaryCityWoman(disposables: Array<{ dispose: () => void }>) {
  const g = new THREE.Group();
  const faceTex = createExpressiveFaceTexture({
    skin: '#dfad8c',
    cheeks: 'rgba(205,112,96,0.28)',
    smile: 'warm',
    brows: 'soft',
    eyeColor: '#3b2416',
  });
  disposables.push(faceTex);

  const coatMat = new THREE.MeshPhysicalMaterial({ color: '#8f6b4b', roughness: 0.86, sheen: 0.3 });
  const jeansMat = new THREE.MeshStandardMaterial({ color: '#222b38', roughness: 0.92 });
  const scarfMat = new THREE.MeshPhysicalMaterial({ color: '#6b3332', roughness: 0.94, sheen: 0.25 });
  const bagMat = new THREE.MeshStandardMaterial({ color: '#3b261b', roughness: 0.52 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#201916', roughness: 0.58 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#dfad8c', roughness: 0.56 });
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.54 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#3d2417', roughness: 0.62 });

  // Natural striding legs in dark jeans + leather ankle boots
  const makeLeg = (x: number) => {
    const piv = new THREE.Group();
    piv.position.set(x, 0.78, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.72, 12), jeansMat);
    leg.position.y = -0.36;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.2), bootMat);
    boot.position.set(0, -0.73, 0.04);
    piv.add(leg, boot);
    g.add(piv);
    return piv;
  };
  const legL = makeLeg(-0.088);
  const legR = makeLeg(0.088);

  // Tailored everyday knee-length trench coat + belt + scarf
  const coatProfile = [
    new THREE.Vector2(0.24, 0.44),
    new THREE.Vector2(0.195, 0.76),
    new THREE.Vector2(0.165, 0.98),
    new THREE.Vector2(0.19, 1.24),
    new THREE.Vector2(0.145, 1.35),
    new THREE.Vector2(0.06, 1.38),
  ];
  const coat = new THREE.Mesh(new THREE.LatheGeometry(coatProfile, 22), coatMat);
  coat.scale.set(1.04, 1.0, 0.72);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.018, 8, 22), coatMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.04, 0.74, 1.0);
  belt.position.y = 0.99;
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.042, 8, 18), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, 1.37, 0.01);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.26, 0.03), scarfMat);
  scarfTail.position.set(0.06, 1.23, 0.14);
  scarfTail.rotation.z = -0.08;

  // Leather shoulder bag hanging naturally on right hip
  const bagStrap = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.56, 0.02), bagMat);
  bagStrap.position.set(0.16, 1.12, 0.04);
  const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.26), bagMat);
  bagBody.position.set(0.22, 0.84, -0.02);

  // Articulated arms in coat sleeves
  const makeArm = (side: -1 | 1) => {
    const piv = new THREE.Group();
    piv.position.set(side * 0.205, 1.28, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.44, 5, 10), coatMat);
    sleeve.position.y = -0.22;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), skinMat);
    hand.position.y = -0.47;
    piv.add(sleeve, hand);
    g.add(piv);
    return piv;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Natural head, calm realistic face & loose chestnut hair
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.055, 0.11, 12), skinMat);
  neck.position.y = 1.41;
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0.01);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.112, 24, 18), faceMat);
  skull.scale.set(0.9, 1.07, 0.96);
  skull.rotation.y = -Math.PI / 2;
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.65),
    hairMat
  );
  hairCap.position.set(0, 0.015, -0.022);
  hairCap.rotation.x = -0.32;
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.28, 0.09), hairMat);
  hairBack.position.set(0, -0.09, -0.085);
  head.add(skull, hairCap, hairBack);

  g.add(coat, belt, scarf, scarfTail, bagStrap, bagBody, neck, head);
  return {
    group: g,
    updateWalk: (time: number, walkAmp = 1.0) => {
      const s = Math.sin(time * 4.4) * 0.34 * walkAmp;
      legL.rotation.x = s;
      legR.rotation.x = -s;
      armL.rotation.x = -s * 0.65;
      armR.rotation.x = s * 0.65;
      g.position.y = Math.abs(Math.sin(time * 4.4)) * 0.025 * walkAmp;
      head.rotation.y = Math.sin(time * 0.7) * 0.05;
    },
  };
}

/** Articulated scolding office manager in charcoal suit & red tie, pointing sternly at his wristwatch. */
function buildAngryManager(disposables: Array<{ dispose: () => void }>) {
  const g = new THREE.Group();
  const faceTex = createExpressiveFaceTexture({
    skin: '#d6a484',
    cheeks: 'rgba(180,82,70,0.22)',
    smile: 'stern',
    brows: 'angry',
    eyeColor: '#252930',
  });
  disposables.push(faceTex);

  const suitMat = new THREE.MeshPhysicalMaterial({ color: '#1b2028', roughness: 0.78, sheen: 0.25 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: '#e6eaef', roughness: 0.8 });
  const tieMat = new THREE.MeshStandardMaterial({ color: '#8a2323', roughness: 0.6 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d6a484', roughness: 0.6 });
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.55 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#2b2826', roughness: 0.76 });
  const watchMat = new THREE.MeshPhysicalMaterial({ color: '#c8cfd6', metalness: 0.9, roughness: 0.2 });

  const legGeo = new THREE.CylinderGeometry(0.088, 0.072, 0.82, 10);
  const legL = new THREE.Mesh(legGeo, suitMat);
  legL.position.set(-0.11, 0.41, 0);
  const legR = legL.clone();
  legR.position.x = 0.11;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.6, 0.24), suitMat);
  torso.position.y = 1.12;
  const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.25), shirtMat);
  shirtV.position.set(0, 1.28, 0.005);
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.26), tieMat);
  tie.position.set(0, 1.18, 0.01);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, 0.12, 10), skinMat);
  neck.position.y = 1.48;

  const head = new THREE.Group();
  head.position.set(0, 1.64, 0.01);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.125, 22, 16), faceMat);
  skull.scale.set(0.92, 1.08, 0.96);
  skull.rotation.y = -Math.PI / 2;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.set(0, 0.025, -0.02);
  hair.rotation.x = -0.25;
  const glassFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.036, 0.02),
    new THREE.MeshStandardMaterial({ color: '#14171c', roughness: 0.3 })
  );
  glassFrame.position.set(0, 0.015, 0.12);
  head.add(skull, hair, glassFrame);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.26, 1.36, 0.04);
  const lUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.26, 6, 10), suitMat);
  lUpper.position.set(0, -0.14, 0.12);
  lUpper.rotation.x = Math.PI * 0.32;
  const lFore = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.24, 6, 10), suitMat);
  lFore.position.set(0.08, -0.14, 0.34);
  lFore.rotation.z = Math.PI * 0.42;
  const lWatch = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 6, 14), watchMat);
  lWatch.position.set(0.15, -0.14, 0.36);
  lWatch.rotation.y = Math.PI / 2;
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), skinMat);
  lHand.position.set(0.22, -0.14, 0.36);
  leftArmPivot.add(lUpper, lFore, lWatch, lHand);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.26, 1.36, 0.04);
  const rUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.26, 6, 10), suitMat);
  rUpper.position.set(0, -0.12, 0.14);
  rUpper.rotation.x = Math.PI * 0.38;
  const rFore = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.24, 6, 10), suitMat);
  rFore.position.set(-0.08, -0.1, 0.36);
  rFore.rotation.z = -Math.PI * 0.38;
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skinMat);
  rHand.position.set(-0.18, -0.09, 0.38);
  rightArmPivot.add(rUpper, rFore, rHand);

  g.add(legL, legR, torso, shirtV, tie, neck, head, leftArmPivot, rightArmPivot);
  return { group: g, head, leftArmPivot, rightArmPivot };
}

/** Mechanical gray office worker pushing a stainless steel cart piled high with white paper stacks. */
function buildPaperCartWorker(idx: number) {
  const g = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? '#2c333e' : '#3a414c', roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#cfa082', roughness: 0.72 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#9aa4b0', metalness: 0.85, roughness: 0.3 });
  const paperMat = new THREE.MeshStandardMaterial({ color: '#eef2f6', roughness: 0.9 });

  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.72, 8), coatMat);
  legL.position.set(-0.09, 0.36, 0);
  const legR = legL.clone();
  legR.position.x = 0.09;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.56, 0.22), coatMat);
  torso.position.y = 1.02;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), skinMat);
  head.position.set(0, 1.44, 0.02);
  head.rotation.x = 0.16;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), new THREE.MeshStandardMaterial({ color: '#1e1b18' }));
  hair.position.set(0, 1.46, 0);
  hair.rotation.x = -0.25;
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.42, 8).rotateX(Math.PI / 2), coatMat);
  armL.position.set(-0.18, 1.05, 0.25);
  const armR = armL.clone();
  armR.position.x = 0.18;

  const cartBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.92), steelMat);
  cartBase.position.set(0, 0.22, 0.85);
  const cartHandle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.78, 0.04), steelMat);
  cartHandle.position.set(0, 0.62, 0.42);
  const stack1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.56, 0.34), paperMat);
  stack1.position.set(-0.16, 0.53, 0.72);
  const stack2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 0.34), paperMat);
  stack2.position.set(0.16, 0.64, 0.84);
  const stack3 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.28), paperMat);
  stack3.position.set(-0.08, 0.46, 1.12);

  g.add(legL, legR, torso, head, hair, armL, armR, cartBase, cartHandle, stack1, stack2, stack3);
  return g;
}

/** Detailed dark sedan that slams brakes and swerves inches past the camera during Bloque 3. */
function buildNearMissSedan(headlightTex: THREE.CanvasTexture) {
  const cg = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: '#171c24', roughness: 0.28, metalness: 0.68, clearcoat: 0.65 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#1a2430', roughness: 0.12, metalness: 0.82 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#101216', roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#9ea8b4', metalness: 0.85, roughness: 0.28 });
  const hlMat = new THREE.MeshBasicMaterial({ color: '#fff8db' });
  const tlMat = new THREE.MeshBasicMaterial({ color: '#e63529' });

  const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.74, 1.92), bodyMat);
  body.position.y = 0.66;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.66, 1.7), glassMat);
  cabin.position.set(-0.22, 1.32, 0);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.62), bodyMat);
  roof.position.set(-0.22, 1.66, 0);
  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.26, 14).rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.28, 10).rotateX(Math.PI / 2);
  [[-1.38, 0.94], [1.38, 0.94], [-1.38, -0.94], [1.38, -0.94]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.38, wz);
    const r = new THREE.Mesh(rimGeo, rimMat);
    r.position.set(wx, 0.38, wz);
    cg.add(w, r);
  });

  [-0.68, 0.68].forEach((hz) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.38), hlMat);
    hl.position.set(2.3, 0.7, hz);
    const flare = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: headlightTex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    flare.position.set(2.45, 0.7, hz);
    flare.scale.set(2.8, 2.2, 1);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.42), tlMat);
    tl.position.set(-2.3, 0.72, hz);
    cg.add(hl, flare, tl);
  });

  cg.add(body, cabin, roof);
  return cg;
}

/**
 * Shared articulated InstancedMesh commuter crowd with backpacks & open dark umbrellas.
 * Renders hundreds of varied everyday commuters in ~9 draw calls instead of ~2,000,
 * preventing WebGL stalls/context loss while keeping dense sightline obstruction.
 */
function buildInstancedVariedCrowd(
  count: number,
  seed: number,
  axis: 'x' | 'z',
  lanes: number[],
  dirs: number[],
  spanMin: number,
  spanMax: number,
  bagChance: number,
  umbrellaChance: number,
  disposables: Array<{ dispose: () => void }>
) {
  const rng = createSeededRandom(seed);
  const group = new THREE.Group();

  const coatPalette = ['#181d25', '#232934', '#2e3540', '#1d242d', '#343942', '#26292e', '#322d2b', '#222b35', '#3d424a'];
  const skinPalette = ['#dfb08f', '#c79473', '#a67456', '#e4bea2', '#b88565', '#8f6246'];
  const hairPalette = ['#181412', '#2b1e16', '#3d2d22', '#524b45', '#1d1917', '#6c6660'];
  const bagPalette = ['#21252c', '#332924', '#262e36', '#1a1e24'];

  const legGeo = new THREE.CylinderGeometry(0.068, 0.056, 0.7, 7);
  legGeo.translate(0, -0.35, 0);
  const torsoGeo = new THREE.CylinderGeometry(0.165, 0.215, 0.86, 8);
  torsoGeo.translate(0, 0.98, 0);
  const shoulderGeo = new THREE.BoxGeometry(0.42, 0.14, 0.22);
  shoulderGeo.translate(0, 1.32, 0);
  const neckGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.1, 6);
  neckGeo.translate(0, 1.42, 0);
  const headGeo = new THREE.SphereGeometry(0.1, 8, 7);
  headGeo.translate(0, 1.54, 0.01);
  const hairGeo = new THREE.SphereGeometry(0.106, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6);
  hairGeo.rotateX(-0.22);
  hairGeo.translate(0, 1.56, -0.01);
  const bagGeo = new THREE.BoxGeometry(0.3, 0.4, 0.18);
  bagGeo.translate(0, 1.06, -0.19);
  const shaftGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.85, 5);
  shaftGeo.translate(0.17, 1.62, 0.07);
  const canopyGeo = new THREE.ConeGeometry(0.59, 0.19, 10, 1, true);
  canopyGeo.translate(0.17, 1.98, 0.07);

  const trouserMat = new THREE.MeshStandardMaterial({ color: '#151920', roughness: 0.92 });
  const coatMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78 });
  const bagMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.86 });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#2b3038', metalness: 0.7, roughness: 0.45 });
  const umbrellaMat = new THREE.MeshStandardMaterial({ color: '#191e26', roughness: 0.72, side: THREE.DoubleSide });

  disposables.push(
    legGeo, torsoGeo, shoulderGeo, neckGeo, headGeo, hairGeo, bagGeo, shaftGeo, canopyGeo,
    trouserMat, coatMat, skinMat, hairMat, bagMat, poleMat, umbrellaMat
  );

  const legLMesh = new THREE.InstancedMesh(legGeo, trouserMat, count);
  const legRMesh = new THREE.InstancedMesh(legGeo, trouserMat, count);
  const torsoMesh = new THREE.InstancedMesh(torsoGeo, coatMat, count);
  const shoulderMesh = new THREE.InstancedMesh(shoulderGeo, coatMat, count);
  const neckMesh = new THREE.InstancedMesh(neckGeo, skinMat, count);
  const headMesh = new THREE.InstancedMesh(headGeo, skinMat, count);
  const hairMesh = new THREE.InstancedMesh(hairGeo, hairMat, count);

  const bagIndices: number[] = [];
  const umbIndices: number[] = [];
  const walkers: Array<{
    lanePos: number;
    dir: number;
    speed: number;
    tNorm: number;
    phase: number;
    scaleW: number;
    scaleH: number;
    bagSlot: number;
    umbSlot: number;
  }> = [];

  const laneCounts = new Array<number>(lanes.length).fill(0);
  for (let i = 0; i < count; i++) laneCounts[i % lanes.length]++;
  const seen = new Array<number>(lanes.length).fill(0);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const lIdx = i % lanes.length;
    const slot = seen[lIdx]++;
    const perLane = Math.max(1, laneCounts[lIdx]);
    const hasBag = bagChance > 0 && rng() < bagChance;
    const hasUmb = umbrellaChance > 0 && rng() < umbrellaChance;
    const bagSlot = hasBag ? bagIndices.length : -1;
    const umbSlot = hasUmb ? umbIndices.length : -1;
    if (hasBag) bagIndices.push(i);
    if (hasUmb) umbIndices.push(i);

    walkers.push({
      lanePos: lanes[lIdx],
      dir: dirs[lIdx],
      speed: axis === 'x' ? (lIdx % 2 === 0 ? 1.24 : 1.48) : 1.28 + (i % 3) * 0.14,
      tNorm: axis === 'x'
        ? (slot / perLane + (rng() - 0.5) * (0.08 / perLane) + 1) % 1
        : (i / count + rng() * 0.04) % 1,
      phase: rng() * Math.PI * 2,
      scaleW: axis === 'x' ? 0.92 + rng() * 0.18 : 0.95 + rng() * 0.14,
      scaleH: axis === 'x' ? 0.9 + rng() * 0.28 : 0.92 + rng() * 0.24,
      bagSlot,
      umbSlot,
    });

    tmpColor.set(coatPalette[i % coatPalette.length]);
    torsoMesh.setColorAt(i, tmpColor);
    shoulderMesh.setColorAt(i, tmpColor);

    tmpColor.set(skinPalette[(i * 3) % skinPalette.length]);
    neckMesh.setColorAt(i, tmpColor);
    headMesh.setColorAt(i, tmpColor);

    tmpColor.set(hairPalette[(i * 5) % hairPalette.length]);
    hairMesh.setColorAt(i, tmpColor);
  }

  const allMeshes: THREE.InstancedMesh[] = [
    legLMesh, legRMesh, torsoMesh, shoulderMesh, neckMesh, headMesh, hairMesh,
  ];
  let bagMesh: THREE.InstancedMesh | null = null;
  if (bagIndices.length > 0) {
    bagMesh = new THREE.InstancedMesh(bagGeo, bagMat, bagIndices.length);
    for (let bi = 0; bi < bagIndices.length; bi++) {
      tmpColor.set(bagPalette[bagIndices[bi] % bagPalette.length]);
      bagMesh.setColorAt(bi, tmpColor);
    }
    allMeshes.push(bagMesh);
  }
  let shaftMesh: THREE.InstancedMesh | null = null;
  let canopyMesh: THREE.InstancedMesh | null = null;
  if (umbIndices.length > 0) {
    shaftMesh = new THREE.InstancedMesh(shaftGeo, poleMat, umbIndices.length);
    canopyMesh = new THREE.InstancedMesh(canopyGeo, umbrellaMat, umbIndices.length);
    allMeshes.push(shaftMesh, canopyMesh);
  }

  for (const m of allMeshes) {
    m.frustumCulled = false;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    group.add(m);
  }

  const dummy = new THREE.Object3D();
  const legObj = new THREE.Object3D();
  const span = spanMax - spanMin;

  return {
    group,
    update: (time: number, paceMul = 1.0) => {
      for (let i = 0; i < count; i++) {
        const w = walkers[i];
        const raw = (((w.tNorm + (time * paceMul * w.speed * w.dir) / span) % 1) + 1) % 1;
        const along = spanMin + raw * span;
        const px = axis === 'x' ? along : w.lanePos;
        const pz = axis === 'x' ? w.lanePos : along;
        const yaw = axis === 'x' ? (w.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (w.dir > 0 ? 0 : Math.PI);

        dummy.position.set(px, 0, pz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(w.scaleW, w.scaleH, w.scaleW);
        dummy.updateMatrix();

        torsoMesh.setMatrixAt(i, dummy.matrix);
        shoulderMesh.setMatrixAt(i, dummy.matrix);
        neckMesh.setMatrixAt(i, dummy.matrix);
        headMesh.setMatrixAt(i, dummy.matrix);
        hairMesh.setMatrixAt(i, dummy.matrix);

        if (bagMesh && w.bagSlot >= 0) bagMesh.setMatrixAt(w.bagSlot, dummy.matrix);
        if (shaftMesh && canopyMesh && w.umbSlot >= 0) {
          shaftMesh.setMatrixAt(w.umbSlot, dummy.matrix);
          canopyMesh.setMatrixAt(w.umbSlot, dummy.matrix);
        }

        const swing = Math.sin(time * paceMul * 5.2 + w.phase) * 0.32;
        legObj.position.set(-0.085, 0.7, 0);
        legObj.rotation.set(swing, 0, 0);
        legObj.scale.setScalar(1);
        legObj.updateMatrix();
        legObj.matrix.premultiply(dummy.matrix);
        legLMesh.setMatrixAt(i, legObj.matrix);

        legObj.position.set(0.085, 0.7, 0);
        legObj.rotation.set(-swing, 0, 0);
        legObj.updateMatrix();
        legObj.matrix.premultiply(dummy.matrix);
        legRMesh.setMatrixAt(i, legObj.matrix);
      }
      for (const m of allMeshes) m.instanceMatrix.needsUpdate = true;
    },
  };
}

function buildDenseVariedCrowd(
  count: number,
  seed: number,
  laneZs: number[],
  dirs: number[],
  spanMinX: number,
  spanMaxX: number,
  disposables: Array<{ dispose: () => void }>
) {
  return buildInstancedVariedCrowd(count, seed, 'x', laneZs, dirs, spanMinX, spanMaxX, 0.34, 0.38, disposables);
}

/** Dense North-South crossing commuters walking across intersection crosswalks with umbrellas blocking sightlines! */
function buildVerticalCrossingCrowd(
  count: number,
  seed: number,
  laneXs: number[],
  dirs: number[],
  spanMinZ: number,
  spanMaxZ: number,
  disposables: Array<{ dispose: () => void }>
) {
  return buildInstancedVariedCrowd(count, seed, 'z', laneXs, dirs, spanMinZ, spanMaxZ, 0, 0.42, disposables);
}

export interface SoloLocoAct2World {
  root: THREE.Group;
  update: (
    time: number,
    cityWomanVisible: boolean,
    cityWomanPos: { x: number; z: number; yaw: number; walkAmp: number },
    nearMissT: number,
    revolvingSpinT: number,
    managerScoldT: number,
    officeCycleT: number,
    moonFadeT: number
  ) => void;
  dispose: () => void;
}

/** Monolith glass skyscraper sits right down the avenue from the Bloque 1 corner turn at x = -70! */
export const ACT2_MONOLITH_X = -70;

export function createSoloLocoAct2World(): SoloLocoAct2World {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const concreteTex = createBrutalistFacadeTexture();
  const glassTex = createGlassCurtainTexture();
  const moonTex = createFullMoonTexture();
  const moonHaloTex = createSoftHaloTexture('rgba(218,232,255,0.58)', 'rgba(130,160,210,0.16)');
  const headlightTex = createSoftHaloTexture('rgba(255,250,224,0.88)', 'rgba(255,228,162,0.28)');
  disposables.push(concreteTex, glassTex, moonTex, moonHaloTex, headlightTex);

  const concMat = new THREE.MeshStandardMaterial({ map: concreteTex, color: '#4d5661', roughness: 0.9 });
  const darkShopMat = new THREE.MeshStandardMaterial({ color: '#1b2028', roughness: 0.55, metalness: 0.35 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: '#39414a', roughness: 0.72, metalness: 0.4 });
  const facadeMat = new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.22, metalness: 0.72 });
  const steelMat = new THREE.MeshPhysicalMaterial({ color: '#b4bec8', metalness: 0.9, roughness: 0.22 });
  const doorGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#9db4c8',
    transparent: true,
    opacity: 0.26,
    roughness: 0.14,
    metalness: 0.15,
    depthWrite: false,
  });

  // =========================================================================
  // 0. REAL MULTI-BLOCK CITY GRID (seamlessly meeting Act 1 at x = -60!)
  //    3 real intersections ONLY: x = -70, x = -104, x = -136
  // =========================================================================
  const vastGround = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 220).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#30363f', roughness: 0.94 })
  );
  vastGround.position.set(-140, -0.098, -50);
  vastGround.frustumCulled = false;
  root.add(vastGround);

  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#272c34', roughness: 0.56, metalness: 0.1 });
  const swMat = new THREE.MeshStandardMaterial({ color: '#454c56', roughness: 0.86 });
  const yellowDashMat = new THREE.MeshBasicMaterial({ color: '#b59a4a', transparent: true, opacity: 0.6 });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1c222a', metalness: 0.72, roughness: 0.42 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffe0a8' });
  const redSigMat = new THREE.MeshBasicMaterial({ color: '#ff3b30' });
  const grnSigMat = new THREE.MeshBasicMaterial({ color: '#36c96c' });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#2b2622', roughness: 0.95 });

  // South sidewalk meeting Act 1 seamlessly at x = -60 (x: -60..-190, z = -24.7)
  const swBlock1 = new THREE.Mesh(new THREE.PlaneGeometry(130, 5.4).rotateX(-Math.PI / 2), swMat);
  swBlock1.position.set(-125, -0.002, -24.7);
  // Long West Avenue meeting Act 1 autopista seamlessly at x = -60
  const avenueRoad = new THREE.Mesh(new THREE.PlaneGeometry(136, 15.2).rotateX(-Math.PI / 2), asphaltMat);
  avenueRoad.position.set(-128, -0.075, -34.8);
  // North sidewalk meeting Act 1 farSidewalk seamlessly at x = -60 (x: -60..-190, z = -44.2)
  const swFar = new THREE.Mesh(new THREE.PlaneGeometry(130, 5.2).rotateX(-Math.PI / 2), swMat);
  swFar.position.set(-125, -0.002, -44.2);
  // Concrete plaza walkway leading north (-Z) from corner (-70) straight to monolith revolving doors!
  const plazaWalk = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 22).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#4a525c', roughness: 0.84 })
  );
  plazaWalk.position.set(ACT2_MONOLITH_X, 0.01, -55);
  root.add(swBlock1, avenueRoad, swFar, plazaWalk);

  // Dashed yellow lane divider running down West Avenue (broken cleanly at intersections!)
  for (let dx = -62; dx >= -184; dx -= 6.5) {
    if (Math.abs(dx + 70) < 4.5 || Math.abs(dx + 104) < 4.5 || Math.abs(dx + 136) < 4.5) continue;
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.18).rotateX(-Math.PI / 2), yellowDashMat);
    dash.position.set(dx, -0.068, -34.8);
    root.add(dash);
  }

  // =========================================================================
  // 1. REAL PERPENDICULAR CROSS-STREETS, TRAFFIC LIGHTS & ONLY 3 CROSSWALKS!
  // =========================================================================
  const stripeMat = new THREE.MeshBasicMaterial({ color: '#d8e0e8', transparent: true, opacity: 0.68 });
  const intersections = [-70, -104, -136];
  intersections.forEach((ix, iIdx) => {
    // Perpendicular asphalt cross-street extending South (+Z) and North (-Z except monolith plaza at -70)
    const southRoad = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 42).rotateX(-Math.PI / 2), asphaltMat);
    southRoad.position.set(ix, -0.074, -4);
    root.add(southRoad);
    if (ix !== -70) {
      const northRoad = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 46).rotateX(-Math.PI / 2), asphaltMat);
      northRoad.position.set(ix, -0.074, -67);
      root.add(northRoad);
    }
    // Single clean zebra crosswalk ONLY at each real intersection
    for (let cx = ix - 2.6; cx <= ix + 2.6; cx += 1.3) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 14.2).rotateX(-Math.PI / 2), stripeMat);
      s.position.set(cx, -0.064, -34.8);
      root.add(s);
    }
    // Traffic light cantilever pole on corner
    const tPole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 5.8, 8), poleMat);
    tPole.position.set(ix + 4.4, 2.9, -26.8);
    const tArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 3.6), poleMat);
    tArm.position.set(ix + 4.4, 5.6, -28.6);
    const sigBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.92, 0.28), poleMat);
    sigBox.position.set(ix + 4.4, 5.2, -30.2);
    const lightDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 10).rotateY(Math.PI / 2),
      iIdx === 1 ? redSigMat : grnSigMat
    );
    lightDot.position.set(ix + 4.57, iIdx === 1 ? 5.46 : 4.94, -30.2);
    root.add(tPole, tArm, sigBox, lightDot);
  });

  // REAL city blocks flanking EVERY avenue segment AND deep cross-street skyline towers!
  const rngCity = createSeededRandom(90812);
  const blockRanges: Array<[number, number]> = [
    [-64, -60], // tiny corner east of -70
    [-97, -77], // Block 1 between x=-70 & x=-104
    [-129, -111], // Block 2 between x=-104 & x=-136
    [-178, -143], // Far West Block beyond x=-136
  ];
  blockRanges.forEach(([xMin, xMax]) => {
    const segW = Math.max(4.6, xMax - xMin);
    const segCx = (xMin + xMax) / 2;
    const steps = segW > 14 ? 2 : 1;
    const bw = segW / steps - 0.8;
    for (let s = 0; s < steps; s++) {
      const bx = xMin + (s + 0.5) * (segW / steps);
      // South buildings (z = -17.5) with awnings & dark ground-floor storefronts
      const hS = 18 + rngCity() * 24;
      const bS = new THREE.Mesh(new THREE.BoxGeometry(bw, hS, 9.6), concMat);
      bS.position.set(bx, hS / 2, -17.2);
      const awnS = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.3, 0.24, 1.3), shutterMat);
      awnS.position.set(bx, 3.25, -22.3);
      const winS = new THREE.Mesh(new THREE.BoxGeometry(bw - 1.2, 2.3, 0.16), darkShopMat);
      winS.position.set(bx, 1.4, -22.05);
      root.add(bS, awnS, winS);

      // North buildings (skip monolith plaza gap x in [-78, -62])
      if (bx < -78) {
        const hN = 24 + rngCity() * 32;
        const bN = new THREE.Mesh(new THREE.BoxGeometry(bw, hN, 10.6), concMat);
        bN.position.set(bx, hN / 2, -52.2);
        const awnN = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.3, 0.24, 1.3), shutterMat);
        awnN.position.set(bx, 3.25, -46.8);
        root.add(bN, awnN);
      }
      // Deep skyline background towers behind North/South blocks for true metropolis depth!
      const hBg = 34 + rngCity() * 44;
      const bgS = new THREE.Mesh(new THREE.BoxGeometry(bw + 1.4, hBg, 14), concMat);
      bgS.position.set(segCx + (s - 0.5) * 4, hBg / 2, 10 + rngCity() * 6);
      root.add(bgS);
      if (bx < -82) {
        const hBgN = 40 + rngCity() * 46;
        const bgN = new THREE.Mesh(new THREE.BoxGeometry(bw + 2.0, hBgN, 14), concMat);
        bgN.position.set(bx, hBgN / 2, -82 - rngCity() * 8);
        root.add(bgN);
      }
    }
  });
  const horizonTower = new THREE.Mesh(new THREE.BoxGeometry(20, 58, 28), concMat);
  horizonTower.position.set(-194, 29, -34.8);
  root.add(horizonTower);

  // Urban street furniture: streetlights, newsstand kiosk, concrete planters with bare winter trees
  for (let lx = -62; lx >= -170; lx -= 18) {
    if (intersections.some((ix) => Math.abs(lx - ix) < 4.5)) continue;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.2, 8), poleMat);
    p.position.set(lx, 3.1, -27.2);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.4), poleMat);
    arm.position.set(lx, 6.1, -27.9);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), bulbMat);
    bulb.position.set(lx, 6.0, -28.55);
    root.add(p, arm, bulb);

    // Bare winter city tree inside concrete sidewalk planter
    const planter = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 1.1), concMat);
    planter.position.set(lx + 3.2, 0.21, -26.4);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.4, 7), barkMat);
    trunk.position.set(lx + 3.2, 2.0, -26.4);
    const brL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.8, 6), barkMat);
    brL.position.set(lx + 2.85, 3.8, -26.4);
    brL.rotation.z = 0.52;
    const brR = brL.clone();
    brR.position.x = lx + 3.55;
    brR.rotation.z = -0.48;
    root.add(planter, trunk, brL, brR);
  }
  // Small muted newsstand kiosk on South Block 1 corner
  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 1.4), shutterMat);
  kiosk.position.set(-60.5, 1.1, -22.9);
  const kioskRoof = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.18, 1.9), poleMat);
  kioskRoof.position.set(-60.5, 2.25, -23.0);
  root.add(kiosk, kioskRoof);

  // EXTREMELY DENSE, SIGHTLINE-OBSTRUCTING pedestrian crowds (backpacks + dark umbrellas!)
  const block1Crowd = buildDenseVariedCrowd(38, 3312, [-23.2, -24.5, -25.9], [1, -1, 1], -74, -50, disposables);
  const northBlock1Crowd = buildDenseVariedCrowd(72, 7744, [-42.6, -43.6, -44.6, -45.7], [-1, 1, -1, 1], -114, -64, disposables);
  const southBlock2Crowd = buildDenseVariedCrowd(72, 8821, [-23.0, -24.1, -25.2, -26.3], [1, -1, 1, -1], -148, -98, disposables);
  // Dense North-South crosswalk waves directly crossing camera view at Intersections B (-104) & C (-136)!
  const crossBCrowd = buildVerticalCrossingCrowd(26, 6112, [-106.2, -104.6, -103.0, -101.6], [1, -1, 1, -1], -47, -21, disposables);
  const crossCCrowd = buildVerticalCrossingCrowd(36, 9981, [-138.8, -137.2, -135.6, -134.0, -132.6], [-1, 1, -1, 1, -1], -50, -16, disposables);
  root.add(block1Crowd.group, northBlock1Crowd.group, southBlock2Crowd.group, crossBCrowd.group, crossCCrowd.group);

  // Completely REAL, ordinary young woman crossing peacefully (NO glow, NO halo, NO aura!)
  const ordinaryWoman = buildOrdinaryCityWoman(disposables);
  ordinaryWoman.group.visible = false;
  root.add(ordinaryWoman.group);

  // =========================================================================
  // 2. BLOQUE 3: SPEEDING NEAR-MISS DARK SEDAN (slams brakes near Crosswalk 2!)
  // =========================================================================
  const nearMissCar = buildNearMissSedan(headlightTex);
  nearMissCar.position.set(-130, -0.06, -34.5);
  nearMissCar.visible = false;
  root.add(nearMissCar);

  // =========================================================================
  // 3. MONOLITH GLASS SKYSCRAPER AT x = -70, REVOLVING DOORS & STERILE LOBBY
  // =========================================================================
  const towerBody = new THREE.Mesh(new THREE.BoxGeometry(28, 128, 18), facadeMat);
  towerBody.position.set(ACT2_MONOLITH_X, 64, -82);
  towerBody.frustumCulled = false;
  const pilLeft = new THREE.Mesh(new THREE.BoxGeometry(3.2, 130, 3.6), concMat);
  pilLeft.position.set(ACT2_MONOLITH_X - 13.5, 65, -65.5);
  const pilRight = pilLeft.clone();
  pilRight.position.x = ACT2_MONOLITH_X + 13.5;
  const lobbyCanopy = new THREE.Mesh(new THREE.BoxGeometry(18, 0.85, 5.2), concMat);
  lobbyCanopy.position.set(ACT2_MONOLITH_X, 5.2, -63.4);
  root.add(towerBody, pilLeft, pilRight, lobbyCanopy);

  // Massive revolving glass doors at (-70, 0, -64.8)
  const revFrame = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.35, 3.4, 24, 1, true, -Math.PI * 0.4, Math.PI * 0.8),
    doorGlassMat
  );
  revFrame.position.set(ACT2_MONOLITH_X, 1.7, -64.8);
  const revCap = new THREE.Mesh(new THREE.CylinderGeometry(2.42, 2.42, 0.25, 24), steelMat);
  revCap.position.set(ACT2_MONOLITH_X, 3.42, -64.8);
  const revolvingPivot = new THREE.Group();
  revolvingPivot.position.set(ACT2_MONOLITH_X, 0, -64.8);
  const revPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.3, 12), steelMat);
  revPost.position.y = 1.65;
  revolvingPivot.add(revPost);
  for (let w = 0; w < 4; w++) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.15, 0.05), doorGlassMat);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.08), steelMat);
    const wg = new THREE.Group();
    wing.position.set(1.1, 1.6, 0);
    bar.position.set(1.1, 1.15, 0);
    wg.add(wing, bar);
    wg.rotation.y = (w * Math.PI) / 2;
    revolvingPivot.add(wg);
  }
  root.add(revFrame, revCap, revolvingPivot);

  // Ground-floor STERILE FLUORESCENT-LIT LOBBY
  const lobbyFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 17).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#9ca4ad', roughness: 0.22, metalness: 0.35 })
  );
  lobbyFloor.position.set(ACT2_MONOLITH_X, 0.02, -73.5);
  const lobbyCeil = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 17).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#d0d6dc', roughness: 0.9 })
  );
  lobbyCeil.position.set(ACT2_MONOLITH_X, 4.4, -73.5);
  const lobbyWallMat = new THREE.MeshStandardMaterial({ color: '#b4bcc4', roughness: 0.72 });
  const lobbyBack = new THREE.Mesh(new THREE.BoxGeometry(24, 4.5, 0.3), lobbyWallMat);
  lobbyBack.position.set(ACT2_MONOLITH_X, 2.25, -81.8);
  const lobbyLeft = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.5, 17), lobbyWallMat);
  lobbyLeft.position.set(ACT2_MONOLITH_X - 11.8, 2.25, -73.5);
  const lobbyRight = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.5, 17), lobbyWallMat);
  lobbyRight.position.set(ACT2_MONOLITH_X + 11.8, 2.25, -73.5);
  const lobbyDesk = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.05, 1.1),
    new THREE.MeshStandardMaterial({ color: '#39414a', roughness: 0.45 })
  );
  lobbyDesk.position.set(ACT2_MONOLITH_X - 3.6, 0.525, -73.5);
  const lobbyFluorMat = new THREE.MeshBasicMaterial({ color: '#f2f7fc' });
  for (let lz = -68; lz >= -79; lz -= 4.5) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.06, 0.45), lobbyFluorMat);
    strip.position.set(ACT2_MONOLITH_X, 4.35, lz);
    root.add(strip);
  }
  const lobbyLight = new THREE.PointLight('#eef5fc', 3.0, 20, 1.3);
  lobbyLight.position.set(ACT2_MONOLITH_X, 3.6, -71);
  const lobbyElev = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.9, 0.16), steelMat);
  lobbyElev.position.set(ACT2_MONOLITH_X, 1.45, -81.55);
  root.add(lobbyFloor, lobbyCeil, lobbyBack, lobbyLeft, lobbyRight, lobbyDesk, lobbyLight, lobbyElev);

  // =========================================================================
  // 4. TOP-FLOOR MONOLITH OFFICE (y = 82) & SOFT FULL MOON FINALE
  // =========================================================================
  const officeGroup = new THREE.Group();
  const offY = 82;
  const offFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 32).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#78808a', roughness: 0.42, metalness: 0.15 })
  );
  offFloor.position.set(ACT2_MONOLITH_X, offY, -56);
  const offCeil = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 32).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#b4bcc4', roughness: 0.9 })
  );
  offCeil.position.set(ACT2_MONOLITH_X, offY + 3.8, -56);
  const offWallMat = new THREE.MeshStandardMaterial({ color: '#9aa3ad', roughness: 0.88 });
  const offBack = new THREE.Mesh(new THREE.BoxGeometry(36, 3.8, 0.3), offWallMat);
  offBack.position.set(ACT2_MONOLITH_X, offY + 1.9, -40);
  const offLeft = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.8, 32), offWallMat);
  offLeft.position.set(ACT2_MONOLITH_X - 18, offY + 1.9, -56);
  const offRight = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.8, 32), offWallMat);
  offRight.position.set(ACT2_MONOLITH_X + 18, offY + 1.9, -56);

  const paneMat = new THREE.MeshPhysicalMaterial({
    color: '#889db3',
    transparent: true,
    opacity: 0.16,
    roughness: 0.12,
    metalness: 0.25,
    depthWrite: false,
  });
  const bigWindow = new THREE.Mesh(new THREE.PlaneGeometry(35.6, 3.7), paneMat);
  bigWindow.position.set(ACT2_MONOLITH_X, offY + 1.85, -71.8);
  const mullionMat = new THREE.MeshStandardMaterial({ color: '#1b2028', metalness: 0.8, roughness: 0.35 });
  for (let mx = ACT2_MONOLITH_X - 16; mx <= ACT2_MONOLITH_X + 16; mx += 3.2) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.8, 0.16), mullionMat);
    m.position.set(mx, offY + 1.9, -71.82);
    officeGroup.add(m);
  }

  const fluorMat = new THREE.MeshBasicMaterial({ color: '#eef4fa' });
  const officeLights: THREE.PointLight[] = [];
  for (let lx = ACT2_MONOLITH_X - 10; lx <= ACT2_MONOLITH_X + 10; lx += 10) {
    for (let lz = -46; lz >= -66; lz -= 10) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.55), fluorMat);
      strip.position.set(lx, offY + 3.74, lz);
      officeGroup.add(strip);
    }
    const pt = new THREE.PointLight('#eef4fa', 2.4, 24, 1.4);
    pt.position.set(lx, offY + 3.2, -58);
    officeGroup.add(pt);
    officeLights.push(pt);
  }

  const cubWallMat = new THREE.MeshStandardMaterial({ color: '#616973', roughness: 0.85 });
  const deskMat = new THREE.MeshStandardMaterial({ color: '#c4c9ce', roughness: 0.65 });
  const paperMat = new THREE.MeshStandardMaterial({ color: '#f0f3f7', roughness: 0.9 });
  const monMat = new THREE.MeshBasicMaterial({ color: '#a8bfd6' });
  const deskOffsets = [
    [-7, -54], [-3, -54], [3, -54], [7, -54],
    [-7, -59], [-3, -59], [3, -59], [7, -59],
    [-7, -64], [0, -64], [7, -64],
  ];
  deskOffsets.forEach(([ox, dz], i) => {
    const dx = ACT2_MONOLITH_X + ox;
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 1.15), deskMat);
    desk.position.set(dx, offY + 0.74, dz);
    const part = new THREE.Mesh(new THREE.BoxGeometry(2.24, 1.25, 0.07), cubWallMat);
    part.position.set(dx, offY + 0.62, dz - 0.58);
    const mon = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.04), monMat);
    mon.position.set(dx - 0.45, offY + 1.06, dz - 0.25);
    const stackH = 0.24 + (i % 4) * 0.16;
    const pStackA = new THREE.Mesh(new THREE.BoxGeometry(0.32, stackH, 0.36), paperMat);
    pStackA.position.set(dx + 0.38, offY + 0.78 + stackH / 2, dz - 0.15);
    officeGroup.add(desk, part, mon, pStackA);
  });

  const elevDoorPairs: Array<{ l: THREE.Mesh; r: THREE.Mesh; baseZ: number }> = [];
  [-54.5, -59.5].forEach((ez) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.1, 3.4), mullionMat);
    frame.position.set(ACT2_MONOLITH_X + 17.6, offY + 1.55, ez);
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.85, 1.48), steelMat);
    doorL.position.set(ACT2_MONOLITH_X + 17.48, offY + 1.42, ez - 0.74);
    const doorR = doorL.clone();
    doorR.position.z = ez + 0.74;
    officeGroup.add(frame, doorL, doorR);
    elevDoorPairs.push({ l: doorL, r: doorR, baseZ: ez });
  });

  const workers = [
    { mesh: buildPaperCartWorker(0), elevZ: -54.5, phase: 0.0 },
    { mesh: buildPaperCartWorker(1), elevZ: -59.5, phase: 0.5 },
  ];
  workers.forEach((w) => {
    w.mesh.position.set(ACT2_MONOLITH_X + 12, offY, w.elevZ);
    w.mesh.rotation.y = -Math.PI / 2;
    officeGroup.add(w.mesh);
  });

  const manager = buildAngryManager(disposables);
  manager.group.position.set(ACT2_MONOLITH_X + 0.85, offY, -45.5);
  manager.group.rotation.y = Math.PI * 0.12;
  officeGroup.add(manager.group);

  const nightRoofMat = new THREE.MeshStandardMaterial({ color: '#1b222c', roughness: 0.92 });
  const litWinMat = new THREE.MeshBasicMaterial({ color: '#e6d39c' });
  const rngNight = createSeededRandom(5532);
  for (let nb = 0; nb < 18; nb++) {
    const bw = 9 + rngNight() * 11;
    const bh = 38 + rngNight() * 44;
    const bx = ACT2_MONOLITH_X - 64 + nb * 7.8;
    const bz = -98 - rngNight() * 40;
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw * 0.8), nightRoofMat);
    b.position.set(bx, bh / 2, bz);
    officeGroup.add(b);
    if (nb % 2 === 0) {
      const tiny = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), litWinMat);
      tiny.position.set(bx, bh - 4, bz + bw * 0.41);
      officeGroup.add(tiny);
    }
  }

  const moonGroup = new THREE.Group();
  moonGroup.position.set(ACT2_MONOLITH_X, offY + 13.5, -148);
  const moonMesh = new THREE.Mesh(
    new THREE.CircleGeometry(10.5, 48),
    new THREE.MeshBasicMaterial({ map: moonTex, fog: false })
  );
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: moonHaloTex,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    })
  );
  moonHalo.scale.set(52, 52, 1);
  moonHalo.position.z = -0.5;
  moonGroup.add(moonMesh, moonHalo);
  officeGroup.add(offFloor, offCeil, offBack, offLeft, offRight, bigWindow, moonGroup);
  root.add(officeGroup);

  return {
    root,
    update: (time, cityWomanVisible, cityWomanPos, nearMissT, revolvingSpinT, managerScoldT, officeCycleT, moonFadeT) => {
      block1Crowd.update(time, 1.0);
      northBlock1Crowd.update(time, 1.15);
      southBlock2Crowd.update(time, 1.18);
      crossBCrowd.update(time, 1.12);
      crossCCrowd.update(time, 1.2);

      // Completely ordinary real woman walking naturally across intersection (ZERO glow!)
      ordinaryWoman.group.visible = cityWomanVisible;
      if (cityWomanVisible) {
        ordinaryWoman.group.position.set(cityWomanPos.x, 0, cityWomanPos.z);
        ordinaryWoman.group.rotation.y = cityWomanPos.yaw;
        ordinaryWoman.updateWalk(time, cityWomanPos.walkAmp);
      }

      // Bloque 3 near-miss dark sedan slamming brakes & swerving inches past Crosswalk 2 (x = -104)!
      nearMissCar.visible = nearMissT > 0.01 && nearMissT < 0.99;
      if (nearMissCar.visible) {
        const carX = THREE.MathUtils.lerp(-142, -78, nearMissT);
        const brakeDip = Math.sin(THREE.MathUtils.clamp((nearMissT - 0.36) / 0.38, 0, 1) * Math.PI);
        const swerveZ = THREE.MathUtils.smoothstep(nearMissT, 0.38, 0.68) * 1.4;
        nearMissCar.position.set(carX, -0.06, -34.9 + swerveZ);
        nearMissCar.rotation.z = -brakeDip * 0.06;
        nearMissCar.rotation.y = -brakeDip * 0.12;
      }

      revolvingPivot.rotation.y = revolvingSpinT * Math.PI * 1.9;

      if (managerScoldT < 0.78) {
        const scoldPhase = Math.sin(time * 8.5);
        manager.group.rotation.y = Math.PI * 0.1;
        manager.head.rotation.y = scoldPhase * 0.14;
        manager.head.rotation.x = 0.08 + Math.abs(scoldPhase) * 0.06;
        manager.rightArmPivot.rotation.x = -0.18 + scoldPhase * 0.22;
        manager.leftArmPivot.rotation.x = -0.12;
      } else {
        const turnAway = THREE.MathUtils.smoothstep(managerScoldT, 0.78, 1.0);
        manager.group.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.1, -Math.PI * 0.85, turnAway);
        manager.group.position.x = ACT2_MONOLITH_X + 0.85 + turnAway * 3.8;
        manager.group.position.z = -45.5 - turnAway * 2.5;
      }

      elevDoorPairs.forEach((pair, idx) => {
        const cyc = (officeCycleT * 3.2 + idx * 0.5) % 1;
        const openAmt =
          THREE.MathUtils.smoothstep(cyc, 0.08, 0.28) *
          (1 - THREE.MathUtils.smoothstep(cyc, 0.68, 0.88));
        pair.l.position.z = pair.baseZ - 0.74 - openAmt * 1.1;
        pair.r.position.z = pair.baseZ + 0.74 + openAmt * 1.1;
      });
      workers.forEach((w) => {
        const cyc = (officeCycleT * 3.2 + w.phase) % 1;
        const pushOut = Math.sin(cyc * Math.PI);
        w.mesh.position.x = ACT2_MONOLITH_X + 16.5 - pushOut * 9.5;
      });

      const dimMul = 1 - moonFadeT * 0.86;
      const lum = Math.round(238 * dimMul + 24 * moonFadeT);
      fluorMat.color.setRGB(lum / 255, (lum + 6 * moonFadeT) / 255, (lum + 16 * moonFadeT) / 255);
      officeLights.forEach((pt) => {
        pt.intensity = THREE.MathUtils.lerp(2.4, 0.32, moonFadeT);
        pt.color.set('#eef4fa').lerp(new THREE.Color('#6b88b8'), moonFadeT);
      });
      (moonHalo.material as THREE.SpriteMaterial).opacity = 0.52 + moonFadeT * 0.36;
      moonGroup.visible = moonFadeT > 0.02 || officeCycleT > 0.02;
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
