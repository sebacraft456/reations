import * as THREE from 'three';
import { createGrassSystem, createSkyDome } from './meadowAssets';
import { createSeededRandom } from './meadowProcedural';
import {
  createAcousticCeilingTexture,
  createBrutalistFacadeTexture,
  createClockTowerDialTexture,
  createCrateredMoonTexture,
  createDigitalClockLedTexture,
  createExpressiveFaceTexture,
  createGlassTowerTexture,
  createKitchenTileTexture,
  createPlasterCeilingTexture,
  createWetCrosswalkTexture,
  createWoodGrainTexture,
} from './soloLocoTextures';

function createSoftGlowSpriteTexture(innerRgba: string, midRgba: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
  g.addColorStop(0, innerRgba);
  g.addColorStop(0.45, midRgba);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSteamParticles(
  count: number,
  colorHex: string,
  size = 0.26
): {
  points: THREE.Points;
  update: (time: number, originY: number, spread: number, height: number) => void;
  dispose: () => void;
} {
  const rng = createSeededRandom(44209);
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    seeds[i * 3] = (rng() - 0.5) * 2;
    seeds[i * 3 + 1] = rng();
    seeds[i * 3 + 2] = (rng() - 0.5) * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const tex = createSoftGlowSpriteTexture(
    'rgba(255,250,242,0.58)',
    'rgba(255,244,230,0.22)'
  );
  const mat = new THREE.PointsMaterial({
    map: tex,
    color: colorHex,
    size,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  return {
    points,
    update: (time, originY, spread, height) => {
      const attr = geo.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < count; i++) {
        const sx = seeds[i * 3];
        const phase = seeds[i * 3 + 1];
        const sz = seeds[i * 3 + 2];
        const life = (time * 0.36 + phase) % 1;
        arr[i * 3] =
          sx * spread * (0.35 + life) + Math.sin(time * 2.0 + phase * 6.28) * 0.08 * life;
        arr[i * 3 + 1] = originY + life * height;
        arr[i * 3 + 2] = sz * spread * (0.35 + life);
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

function buildMotherFigure(disposables: Array<{ dispose: () => void }>): {
  group: THREE.Group;
  head: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
} {
  const group = new THREE.Group();
  const faceTex = createExpressiveFaceTexture({
    skin: '#d9a481',
    cheeks: 'rgba(218,112,92,0.34)',
    smile: 'warm',
    brows: 'soft',
    eyeColor: '#3d2415',
  });
  disposables.push(faceTex);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: '#d9a481',
    roughness: 0.56,
    sheen: 0.4,
    sheenColor: new THREE.Color('#ffdcb8'),
  });
  const faceMat = new THREE.MeshPhysicalMaterial({
    map: faceTex,
    roughness: 0.5,
    sheen: 0.32,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#281912', roughness: 0.58 });
  const blouseMat = new THREE.MeshPhysicalMaterial({
    color: '#9c4335',
    roughness: 0.84,
    sheen: 0.55,
    sheenColor: new THREE.Color('#e08a72'),
  });
  const shawlMat = new THREE.MeshPhysicalMaterial({
    color: '#6e3229',
    roughness: 0.9,
    sheen: 0.5,
  });
  const apronMat = new THREE.MeshStandardMaterial({ color: '#efe5cf', roughness: 0.9 });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#f0c458',
    metalness: 0.92,
    roughness: 0.22,
  });

  // Sculpted torso profile (softer shoulders, no raw cylinder)
  const torsoProfile = [
    new THREE.Vector2(0.24, 0.72),
    new THREE.Vector2(0.21, 0.98),
    new THREE.Vector2(0.23, 1.24),
    new THREE.Vector2(0.18, 1.38),
    new THREE.Vector2(0.08, 1.44),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 24), blouseMat);
  torso.scale.set(1.06, 1.0, 0.8);
  group.add(torso);

  // Soft draped woven shawl across shoulders
  const shawl = new THREE.Mesh(
    new THREE.TorusGeometry(0.2, 0.048, 10, 28, Math.PI * 1.25),
    shawlMat
  );
  shawl.rotation.set(Math.PI / 2 - 0.12, 0, Math.PI * 0.88);
  shawl.position.set(0, 1.32, -0.02);
  group.add(shawl);

  const apron = new THREE.Mesh(
    new THREE.CylinderGeometry(0.195, 0.255, 0.54, 18, 1, true, -0.75, 1.5),
    apronMat
  );
  apron.position.y = 0.98;
  group.add(apron);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.15, 14), skinMat);
  neck.position.y = 1.47;
  group.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 1.63, 0.01);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.138, 32, 24), faceMat);
  skull.scale.set(0.92, 1.08, 0.96);
  skull.rotation.y = -Math.PI / 2;
  head.add(skull);

  // Delicate 3D nose bridge + tiny gold stud earrings
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), skinMat);
  nose.scale.set(0.85, 1.1, 1.4);
  nose.position.set(0, -0.015, 0.128);
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), goldMat);
  earL.position.set(-0.122, -0.036, 0.01);
  const earR = earL.clone();
  earR.position.x = 0.122;
  head.add(nose, earL, earR);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.146, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.66),
    hairMat
  );
  hairCap.position.set(0, 0.02, -0.024);
  hairCap.rotation.x = -0.35;
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.082, 18, 14), hairMat);
  bun.position.set(0, 0.04, -0.152);
  head.add(hairCap, bun);
  group.add(head);

  const buildArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.22, 1.34, 0.04);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.24, 5, 10), blouseMat);
    sleeve.rotation.x = Math.PI * 0.34;
    sleeve.position.set(-side * 0.02, -0.09, 0.11);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.2, 5, 10), skinMat);
    fore.rotation.x = Math.PI * 0.44;
    fore.position.set(-side * 0.06, -0.18, 0.27);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), skinMat);
    hand.scale.set(0.95, 0.72, 1.2);
    hand.position.set(-side * 0.085, -0.22, 0.38);
    pivot.add(sleeve, fore, hand);
    group.add(pivot);
    return pivot;
  };

  return { group, head, rightArm: buildArm(1), leftArm: buildArm(-1) };
}

/**
 * Refined commuter silhouettes (tapered overcoats + shoulders + bags)
 * instead of simple floating pills.
 */
function buildCommuterCrowd(count: number): {
  coats: THREE.InstancedMesh;
  shoulders: THREE.InstancedMesh;
  heads: THREE.InstancedMesh;
  update: (
    time: number,
    speed: number,
    laneSpan: number,
    zSpan: number,
    partCenter?: number
  ) => void;
  dispose: () => void;
} {
  const rng = createSeededRandom(90125);
  const coatGeo = new THREE.CylinderGeometry(0.16, 0.24, 1.24, 10);
  coatGeo.translate(0, 0.62, 0);
  const shoulderGeo = new THREE.CapsuleGeometry(0.14, 0.24, 4, 8);
  shoulderGeo.rotateZ(Math.PI / 2);
  shoulderGeo.scale(1.0, 0.65, 0.72);
  shoulderGeo.translate(0, 1.2, 0);
  const headGeo = new THREE.SphereGeometry(0.105, 10, 8);
  headGeo.translate(0, 1.44, 0);

  const coatMat = new THREE.MeshStandardMaterial({
    color: '#20252d',
    roughness: 0.9,
    metalness: 0.04,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: '#82756e',
    roughness: 0.8,
  });

  const coats = new THREE.InstancedMesh(coatGeo, coatMat, count);
  const shoulders = new THREE.InstancedMesh(shoulderGeo, coatMat, count);
  const heads = new THREE.InstancedMesh(headGeo, skinMat, count);
  coats.frustumCulled = false;
  shoulders.frustumCulled = false;
  heads.frustumCulled = false;

  const data: Array<{ x: number; z: number; dir: number; phase: number; s: number }> = [];
  const tmpColor = new THREE.Color();
  const coatPalette = ['#181d24', '#21262e', '#2a3038', '#161a20', '#31363d', '#242933'];

  for (let i = 0; i < count; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    data.push({
      x: (rng() - 0.5) * 2,
      z: rng(),
      dir,
      phase: rng() * Math.PI * 2,
      s: 0.88 + rng() * 0.22,
    });
    tmpColor.set(coatPalette[i % coatPalette.length]);
    coats.setColorAt(i, tmpColor);
    shoulders.setColorAt(i, tmpColor);
  }
  if (coats.instanceColor) coats.instanceColor.needsUpdate = true;
  if (shoulders.instanceColor) shoulders.instanceColor.needsUpdate = true;

  const dummy = new THREE.Object3D();

  return {
    coats,
    shoulders,
    heads,
    update: (time, speed, laneSpan, zSpan, partCenter = 0) => {
      for (let i = 0; i < count; i++) {
        const d = data[i];
        let x = d.x * laneSpan;
        if (partCenter > 0 && Math.abs(x) < partCenter) {
          x += x >= 0 ? partCenter - Math.abs(x) : -(partCenter - Math.abs(x));
        }
        const zRaw = (((d.z + time * speed * d.dir * 0.08) % 1) + 1) % 1;
        const z = -zSpan * 0.5 + zRaw * zSpan;
        const bob = Math.abs(Math.sin(time * (5.2 * Math.max(0.2, speed)) + d.phase)) * 0.042;
        const lean = Math.sin(time * 4 + d.phase) * 0.025;

        dummy.position.set(x, bob, z);
        dummy.rotation.set(0.08, d.dir > 0 ? 0 : Math.PI, lean);
        dummy.scale.setScalar(d.s);
        dummy.updateMatrix();
        coats.setMatrixAt(i, dummy.matrix);
        shoulders.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, bob - 0.02, z + d.dir * 0.06);
        dummy.rotation.set(0.24, d.dir > 0 ? 0 : Math.PI, 0);
        dummy.updateMatrix();
        heads.setMatrixAt(i, dummy.matrix);
      }
      coats.instanceMatrix.needsUpdate = true;
      shoulders.instanceMatrix.needsUpdate = true;
      heads.instanceMatrix.needsUpdate = true;
    },
    dispose: () => {
      coatGeo.dispose();
      shoulderGeo.dispose();
      headGeo.dispose();
      coatMat.dispose();
      skinMat.dispose();
    },
  };
}

export interface SoloLocoSets {
  dreamSink: THREE.Group;
  bedroom: THREE.Group;
  windowStreet: THREE.Group;
  hallway: THREE.Group;
  kitchen: THREE.Group;
  city: THREE.Group;
  crosswalk: THREE.Group;
  office: THREE.Group;
  moonOffice: THREE.Group;
  dinner: THREE.Group;
  nightStreet: THREE.Group;
  updateDreamSink: (time: number, camZ: number) => void;
  updateWindowStreet: (time: number) => void;
  updateKitchen: (time: number) => void;
  updateCity: (time: number) => void;
  updateCrosswalk: (time: number, slowT: number, chaseMode: boolean) => void;
  updateOffice: (time: number, bossPhase: boolean) => void;
  updateMoonOffice: (time: number, moonProgress: number) => void;
  updateDinner: (time: number) => void;
  updateNightStreet: (time: number) => void;
  dispose: () => void;
}

export function createSoloLocoSets(): SoloLocoSets {
  const disposables: Array<{ dispose: () => void }> = [];

  // =========================================================================
  // 1A. Seamless continuation of Pradera 35mm: lush wind-whipped grass & sky
  // =========================================================================
  const dreamSink = new THREE.Group();
  const sky = createSkyDome();
  const meadowGrass = createGrassSystem();
  const dreamGround = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#1a3b14', roughness: 0.96 })
  );
  dreamSink.add(sky.mesh, dreamGround, meadowGrass.fieldMesh, meadowGrass.foregroundMesh);

  // =========================================================================
  // 1B. Modest 6:30 AM Bedroom with plaster ceiling, blinds & rumpled sheets
  // =========================================================================
  const bedroom = new THREE.Group();
  const plasterTex = createPlasterCeilingTexture('#606a78', '#3c4552', 202);
  const darkWoodTex = createWoodGrainTexture(true);
  const clockTex = createDigitalClockLedTexture();
  disposables.push(plasterTex, darkWoodTex, clockTex);

  const wallMat = new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.92 });
  const floorMat = new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.72 });
  const bedroomFloor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), floorMat);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(Math.PI / 2), wallMat);
  ceiling.position.y = 2.75;
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), wallMat);
  backWall.position.set(0, 1.35, -3.4);
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 4).rotateY(Math.PI / 2), wallMat);
  leftWall.position.set(-3.1, 1.35, 0);
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 4).rotateY(-Math.PI / 2), wallMat);
  rightWall.position.set(3.1, 1.35, 0);
  // Subtle framed picture & wooden door silhouette on right wall for contemplative panning
  const frameMat = new THREE.MeshStandardMaterial({ color: '#1b2029', roughness: 0.6 });
  const picFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.44), frameMat);
  picFrame.position.set(3.06, 1.58, -1.65);
  const picInner = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.46).rotateY(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#3b4657', roughness: 0.85 })
  );
  picInner.position.set(3.038, 1.58, -1.65);
  bedroom.add(bedroomFloor, rightWall, picFrame, picInner);

  // Window frame casting soft dawn venetian blind light strips
  const windowGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.25).rotateY(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#8ab4dc' })
  );
  windowGlow.position.set(-3.06, 1.62, -0.65);
  bedroom.add(windowGlow);
  const blindMat = new THREE.MeshStandardMaterial({ color: '#27303c', roughness: 0.8 });
  for (let i = 0; i < 8; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 1.5), blindMat);
    slat.position.set(-3.03, 1.12 + i * 0.145, -0.65);
    bedroom.add(slat);
  }

  // Smooth cloth-displaced tangled bedsheets rising softly in foreground
  const sheetGeo = new THREE.PlaneGeometry(2.6, 2.2, 32, 28);
  sheetGeo.rotateX(-Math.PI / 2);
  const sp = sheetGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i);
    const z = sp.getZ(i);
    const fold =
      Math.sin(x * 4.2 + z * 1.9) * 0.08 +
      Math.cos(z * 5.0 - x * 2.4) * 0.06 +
      (z < -0.5 ? 0.16 : 0);
    sp.setY(i, Math.max(0, fold));
  }
  sheetGeo.computeVertexNormals();
  const sheets = new THREE.Mesh(
    sheetGeo,
    new THREE.MeshPhysicalMaterial({
      color: '#2d3747',
      roughness: 0.94,
      sheen: 0.45,
      sheenColor: new THREE.Color('#6f85a6'),
    })
  );
  sheets.position.set(0, 0.24, -0.9);
  disposables.push(sheetGeo);

  // Nightstand & glowing 06:30 LED bedside clock
  const nightstand = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.56, 0.48),
    new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.78 })
  );
  nightstand.position.set(0.95, 0.36, -1.65);
  const clockBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.13, 0.14),
    new THREE.MeshStandardMaterial({ color: '#181a21', roughness: 0.55 })
  );
  clockBox.position.set(0.95, 0.71, -1.65);
  clockBox.rotation.y = -0.35;
  const clockFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.105),
    new THREE.MeshBasicMaterial({ map: clockTex })
  );
  clockFace.position.set(0.925, 0.71, -1.576);
  clockFace.rotation.y = -0.35;
  const clockGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSoftGlowSpriteTexture('rgba(255,68,52,0.45)', 'rgba(255,68,52,0.12)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  clockGlow.position.set(0.92, 0.71, -1.55);
  clockGlow.scale.set(0.6, 0.35, 1);

  bedroom.add(ceiling, backWall, leftWall, sheets, nightstand, clockBox, clockFace, clockGlow);

  // =========================================================================
  // 2A. Plano 2: Bedroom Window Looking Down at Cold Gray Street (6:30 AM)
  // =========================================================================
  const windowStreet = new THREE.Group();
  const winConcreteTex = createBrutalistFacadeTexture();
  disposables.push(winConcreteTex);

  // Interior window frame wall surround (left, right, top, sill)
  const surroundMat = new THREE.MeshStandardMaterial({
    map: plasterTex,
    color: '#46505f',
    roughness: 0.92,
  });
  const wLeft = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.2, 0.28), surroundMat);
  wLeft.position.set(-2.25, 1.4, -1.15);
  const wRight = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.2, 0.28), surroundMat);
  wRight.position.set(2.25, 1.4, -1.15);
  const wTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 0.28), surroundMat);
  wTop.position.set(0, 2.82, -1.15);
  const wBottom = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 0.28), surroundMat);
  wBottom.position.set(0, 0.28, -1.15);
  const sillMat = new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.65 });
  const wSill = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.09, 0.42), sillMat);
  wSill.position.set(0, 0.78, -1.12);
  // Dark mullions + subtle hazy glass pane
  const mullionBarMat = new THREE.MeshStandardMaterial({ color: '#1b2029', roughness: 0.55 });
  const mVert = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.46, 0.07), mullionBarMat);
  mVert.position.set(0, 1.5, -1.16);
  const mHoriz = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.045, 0.07), mullionBarMat);
  mHoriz.position.set(0, 1.54, -1.16);
  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.96, 1.44),
    new THREE.MeshPhysicalMaterial({
      color: '#a8b8c9',
      transparent: true,
      opacity: 0.14,
      roughness: 0.28,
      metalness: 0.1,
    })
  );
  glassPane.position.set(0, 1.5, -1.14);
  // Soft sheer curtain drifting quietly on right side of frame
  const curtainGeo = new THREE.PlaneGeometry(0.55, 1.9, 10, 18);
  const cp = curtainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cp.count; i++) {
    cp.setZ(i, Math.sin(cp.getX(i) * 14) * 0.045);
  }
  curtainGeo.computeVertexNormals();
  disposables.push(curtainGeo);
  const curtain = new THREE.Mesh(
    curtainGeo,
    new THREE.MeshPhysicalMaterial({
      color: '#9aa8b8',
      transparent: true,
      opacity: 0.44,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
  );
  curtain.position.set(0.82, 1.5, -0.98);
  windowStreet.add(wLeft, wRight, wTop, wBottom, wSill, mVert, mHoriz, glassPane, curtain);

  // Outside: desaturated cold gray city street seen slightly from above (2nd floor view)
  const extStreet = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 90).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#2b313a', roughness: 0.48, metalness: 0.15 })
  );
  extStreet.position.set(0, -3.8, -24);
  const extBuildingMat = new THREE.MeshStandardMaterial({
    map: winConcreteTex,
    color: '#6b747e',
    roughness: 0.9,
  });
  const extBuilds: Array<[number, number, number, number, number, number]> = [
    [-10, 7, -26, 9, 22, 7],
    [0, 6, -34, 12, 20, 7],
    [11, 8, -25, 10, 24, 7],
    [-18, 9, -32, 8, 26, 8],
    [18, 7, -33, 8, 22, 8],
  ];
  for (const [bx, by, bz, bw, bh, bd] of extBuilds) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), extBuildingMat);
    b.position.set(bx, by - 3.8, bz);
    windowStreet.add(b);
  }
  // Dim fading dawn streetlights along the gray street below
  const dimPoleMat = new THREE.MeshStandardMaterial({ color: '#232933', roughness: 0.5 });
  const dimLampMat = new THREE.MeshBasicMaterial({ color: '#ffd99e', transparent: true, opacity: 0.65 });
  const dimGlowTex = createSoftGlowSpriteTexture('rgba(255,214,150,0.28)', 'rgba(200,175,130,0.06)');
  disposables.push(dimGlowTex);
  for (let i = 0; i < 4; i++) {
    const lx = -9 + i * 6;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.6, 8), dimPoleMat);
    pole.position.set(lx, -1.5, -16 - (i % 2) * 3);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), dimLampMat);
    bulb.position.set(lx, 0.82, -16 - (i % 2) * 3);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: dimGlowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    halo.position.copy(bulb.position);
    halo.scale.set(2.2, 2.2, 1);
    windowStreet.add(pole, bulb, halo);
  }
  // Sparse silent early commuters crossing slowly far below
  const earlyCrowd = buildCommuterCrowd(18);
  earlyCrowd.coats.position.set(0, -3.8, -19);
  earlyCrowd.shoulders.position.set(0, -3.8, -19);
  earlyCrowd.heads.position.set(0, -3.8, -19);
  windowStreet.add(extStreet, earlyCrowd.coats, earlyCrowd.shoulders, earlyCrowd.heads);

  // =========================================================================
  // 2B. Plano 3: Narrow Dim Hallway Leading to Warm Kitchen Doorway
  // =========================================================================
  const hallway = new THREE.Group();
  const hallFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 12).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.58 })
  );
  hallFloor.position.set(0, 0, -4.5);
  const hallCeil = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 12).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: plasterTex, color: '#3b424d', roughness: 0.94 })
  );
  hallCeil.position.set(0, 2.65, -4.5);
  const hallWallMat = new THREE.MeshStandardMaterial({
    map: plasterTex,
    color: '#4a5059',
    roughness: 0.92,
  });
  const hLeft = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.8).rotateY(Math.PI / 2), hallWallMat);
  hLeft.position.set(-1.02, 1.35, -4.5);
  const hRight = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.8).rotateY(-Math.PI / 2), hallWallMat);
  hRight.position.set(1.02, 1.35, -4.5);
  // Subtle framed photo silhouettes & baseboards
  const baseboardMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.72 });
  const bbL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 12), baseboardMat);
  bbL.position.set(-1.0, 0.07, -4.5);
  const bbR = bbL.clone();
  bbR.position.x = 1.0;
  for (let i = 0; i < 3; i++) {
    const fSide = i % 2 === 0 ? -1 : 1;
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.34), baseboardMat);
    f.position.set(fSide * 1.0, 1.54, -2.5 - i * 2.1);
    hallway.add(f);
  }
  // End wall with warm glowing kitchen doorway & golden light spilling onto hallway floor
  const endWallMat = new THREE.MeshStandardMaterial({ color: '#2b2824', roughness: 0.92 });
  const ewL = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.8, 0.12), endWallMat);
  ewL.position.set(-0.74, 1.35, -9.8);
  const ewR = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.8, 0.12), endWallMat);
  ewR.position.set(0.74, 1.35, -9.8);
  const ewT = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.65, 0.12), endWallMat);
  ewT.position.set(0, 2.42, -9.8);
  const doorWarmGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 2.15),
    new THREE.MeshBasicMaterial({ color: '#ffd994' })
  );
  doorWarmGlow.position.set(0, 1.06, -9.96);
  const spillTex = createSoftGlowSpriteTexture('rgba(255,204,112,0.52)', 'rgba(255,170,74,0.12)');
  disposables.push(spillTex);
  const floorSpill = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 4.4).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: spillTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  floorSpill.position.set(0, 0.012, -7.8);
  const doorHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: spillTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  doorHalo.position.set(0, 1.35, -9.75);
  doorHalo.scale.set(3.4, 3.6, 1);
  hallway.add(hallFloor, hallCeil, hLeft, hRight, bbL, bbR, ewL, ewR, ewT, doorWarmGlow, floorSpill, doorHalo);

  // =========================================================================
  // 2C. Plano 4: Warm Latin American Kitchen — Table Centered, Mother at Side Stove
  // =========================================================================
  const kitchen = new THREE.Group();
  const tileTex = createKitchenTileTexture();
  const warmWoodTex = createWoodGrainTexture(false);
  disposables.push(tileTex, warmWoodTex);

  const kitchenFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 8).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#5c4230', roughness: 0.78 })
  );
  const kitchenWall = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 5.2),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.85 })
  );
  kitchenWall.position.set(0, 1.85, -2.95);
  const kitchenLeftWall = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 5.2).rotateY(Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: tileTex, color: '#d8c2a6', roughness: 0.88 })
  );
  kitchenLeftWall.position.set(-4.2, 1.85, 0);
  const kitchenRightWall = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 5.2).rotateY(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#c4a682', roughness: 0.9 })
  );
  kitchenRightWall.position.set(4.2, 1.85, 0);

  // Bright morning window on right wall casting warm sunlight across the table
  const kWindow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.35).rotateY(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#fff0c4' })
  );
  kWindow.position.set(4.15, 1.75, -1.05);

  // EXACT CENTER OF FRAME: Simple wooden table with steaming coffee & fresh bread
  const tableMat = new THREE.MeshStandardMaterial({ map: warmWoodTex, roughness: 0.6 });
  const kitchenTable = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.075, 1.05), tableMat);
  kitchenTable.position.set(0, 0.78, -0.85);
  const legGeo = new THREE.BoxGeometry(0.07, 0.76, 0.07);
  [
    [-0.72, -1.26],
    [0.72, -1.26],
    [-0.72, -0.44],
    [0.72, -0.44],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, tableMat);
    leg.position.set(lx, 0.38, lz);
    kitchen.add(leg);
  });
  const tableRunner = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.082, 1.07),
    new THREE.MeshPhysicalMaterial({ color: '#ece0c7', roughness: 0.9, sheen: 0.4 })
  );
  tableRunner.position.set(0, 0.782, -0.85);

  // Ceramic mug with curved handle & dark glossy coffee (centered-left on table)
  const mugMat = new THREE.MeshPhysicalMaterial({
    color: '#f2ece0',
    roughness: 0.28,
    clearcoat: 0.5,
  });
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.14, 20), mugMat);
  mug.position.set(-0.14, 0.89, -0.78);
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 8, 18, Math.PI * 1.15), mugMat);
  mugHandle.rotation.z = -Math.PI * 0.56;
  mugHandle.position.set(-0.075, 0.89, -0.78);
  const coffee = new THREE.Mesh(
    new THREE.CylinderGeometry(0.058, 0.058, 0.02, 18),
    new THREE.MeshPhysicalMaterial({ color: '#24120a', roughness: 0.12, clearcoat: 0.9 })
  );
  coffee.position.set(-0.14, 0.952, -0.78);

  // Warm freshly baked crusty bread roll on ceramic plate (centered-right on table)
  const breadPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.025, 22), mugMat);
  breadPlate.position.set(0.16, 0.835, -0.82);
  const bread = new THREE.Mesh(
    new THREE.SphereGeometry(0.098, 20, 14),
    new THREE.MeshStandardMaterial({ color: '#c47830', roughness: 0.8 })
  );
  bread.scale.set(1.3, 0.64, 0.94);
  bread.position.set(0.16, 0.882, -0.82);

  // OFF TO THE LEFT SIDE: Modest counter, gas stove, skillet & loving mother cooking (de espaldas / tres cuartos)
  const counterMat = new THREE.MeshStandardMaterial({ color: '#d8ccb8', roughness: 0.72 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.86, 0.72), counterMat);
  counter.position.set(-1.68, 0.43, -2.52);
  const stoveTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.06, 0.68),
    new THREE.MeshStandardMaterial({ color: '#2e3338', metalness: 0.65, roughness: 0.35 })
  );
  stoveTop.position.set(-1.52, 0.88, -2.5);
  const skillet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.13, 0.065, 20),
    new THREE.MeshStandardMaterial({ color: '#1b1e22', metalness: 0.55, roughness: 0.4 })
  );
  skillet.position.set(-1.46, 0.94, -2.48);
  const stoveSteam = createSteamParticles(28, '#fff4df', 0.22);
  stoveSteam.points.position.set(-1.46, 0, -2.48);

  const motherMorning = buildMotherFigure(disposables);
  motherMorning.group.position.set(-1.45, 0, -1.92);
  motherMorning.group.rotation.y = Math.PI * 0.78; // de espaldas / tres cuartos toward the stove

  const sunBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 1.65, 5.4, 18, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#ffe3a3',
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );
  sunBeam.position.set(0.95, 1.95, -0.82);
  sunBeam.rotation.z = 0.56;

  const kitchenSteam = createSteamParticles(38, '#fff4df', 0.24);
  kitchenSteam.points.position.set(-0.14, 0, -0.78);

  kitchen.add(
    kitchenFloor,
    kitchenWall,
    kitchenLeftWall,
    kitchenRightWall,
    kWindow,
    kitchenTable,
    tableRunner,
    counter,
    stoveTop,
    skillet,
    stoveSteam.points,
    motherMorning.group,
    mug,
    mugHandle,
    coffee,
    breadPlate,
    bread,
    sunBeam,
    kitchenSteam.points
  );

  // =========================================================================
  // 3. Brutalist Concrete City & Ornate Clock Tower
  // =========================================================================
  const city = new THREE.Group();
  const concreteTex = createBrutalistFacadeTexture();
  const clockTowerTex = createClockTowerDialTexture();
  disposables.push(concreteTex, clockTowerTex);

  const cityFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#333a42', roughness: 0.88 })
  );
  city.add(cityFloor);

  const buildingMat = new THREE.MeshStandardMaterial({
    map: concreteTex,
    color: '#737d87',
    roughness: 0.88,
  });
  const rngCity = createSeededRandom(3031);
  for (let i = 0; i < 24; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const w = 6.5 + rngCity() * 6;
    const h = 18 + rngCity() * 28;
    const d = 6.5 + rngCity() * 6;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildingMat);
    b.position.set(side * (10.5 + rngCity() * 14), h / 2, -6 - Math.floor(i / 2) * 8);
    city.add(b);
  }

  // Stepped brutalist clock tower looming in dusty haze
  const towerMat = new THREE.MeshStandardMaterial({ color: '#535d68', roughness: 0.9 });
  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(9.2, 34, 9.2), towerMat);
  towerBase.position.set(0, 17, -56);
  const towerCrown = new THREE.Mesh(new THREE.BoxGeometry(7.2, 10, 7.2), towerMat);
  towerCrown.position.set(0, 38, -56);
  const towerSpire = new THREE.Mesh(new THREE.ConeGeometry(4.2, 11, 4), towerMat);
  towerSpire.rotation.y = Math.PI / 4;
  towerSpire.position.set(0, 48.5, -56);
  const towerDial = new THREE.Mesh(
    new THREE.CircleGeometry(3.25, 36),
    new THREE.MeshBasicMaterial({ map: clockTowerTex })
  );
  towerDial.position.set(0, 30.5, -51.3);
  city.add(towerBase, towerCrown, towerSpire, towerDial);

  const cityCrowd = buildCommuterCrowd(92);
  city.add(cityCrowd.coats, cityCrowd.shoulders, cityCrowd.heads);

  // =========================================================================
  // 4 & 5. Vintage Bus, Wet Crosswalk, Glass Monolith & Failed Chase
  // =========================================================================
  const crosswalk = new THREE.Group();
  const cwTex = createWetCrosswalkTexture();
  const glassTex = createGlassTowerTexture(false);
  disposables.push(cwTex, glassTex);

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 62).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: cwTex, roughness: 0.52, metalness: 0.14 })
  );
  crosswalk.add(road);

  // Detailed retro muted city bus with wheels, headlights, windows & mirrors
  const busGroup = new THREE.Group();
  const busBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.95, 2.55, 9.6),
    new THREE.MeshPhysicalMaterial({ color: '#3f4b57', roughness: 0.52, metalness: 0.25, clearcoat: 0.35 })
  );
  busBody.position.y = 1.82;
  const busRoof = new THREE.Mesh(
    new THREE.BoxGeometry(2.82, 0.24, 9.4),
    new THREE.MeshStandardMaterial({ color: '#5c6670', roughness: 0.65 })
  );
  busRoof.position.y = 3.16;
  const busStripe = new THREE.Mesh(
    new THREE.BoxGeometry(2.98, 0.32, 9.64),
    new THREE.MeshStandardMaterial({ color: '#8f99a3', roughness: 0.5 })
  );
  busStripe.position.y = 1.42;
  const busWin = new THREE.Mesh(
    new THREE.BoxGeometry(2.97, 0.92, 8.2),
    new THREE.MeshPhysicalMaterial({ color: '#1b2633', roughness: 0.14, metalness: 0.8, clearcoat: 0.9 })
  );
  busWin.position.y = 2.38;
  const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.34, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#15181c', roughness: 0.88 });
  [
    [-1.4, -3.1],
    [1.4, -3.1],
    [-1.4, 2.9],
    [1.4, 2.9],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, 0.52, wz);
    busGroup.add(w);
  });
  const headlightMat = new THREE.MeshBasicMaterial({ color: '#fff2cc' });
  [-0.95, 0.95].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), headlightMat);
    hl.position.set(hx, 1.05, 4.82);
    busGroup.add(hl);
  });
  busGroup.add(busBody, busRoof, busStripe, busWin);
  busGroup.position.set(-5.9, 0, -4.5);
  crosswalk.add(busGroup);

  // Towering reflective glass office monolith
  const officeTower = new THREE.Mesh(
    new THREE.BoxGeometry(24, 54, 12),
    new THREE.MeshPhysicalMaterial({
      map: glassTex,
      roughness: 0.14,
      metalness: 0.85,
      clearcoat: 0.9,
    })
  );
  officeTower.position.set(0, 27, -28);
  crosswalk.add(officeTower);

  // The ONLY warm ray of golden sunlight breaking through the gray dust onto Her
  const cwRayMat = new THREE.MeshBasicMaterial({
    color: '#ffe38f',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const cwSunRay = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 2.55, 17, 22, 1, true), cwRayMat);
  cwSunRay.position.set(0.3, 7.8, -8.5);
  cwSunRay.rotation.z = -0.18;
  crosswalk.add(cwSunRay);

  const cwCrowd = buildCommuterCrowd(76);
  crosswalk.add(cwCrowd.coats, cwCrowd.shoulders, cwCrowd.heads);

  // =========================================================================
  // 6. Cold Fluorescent Office, Angry Boss, Cubicles & Mechanical Elevators
  // =========================================================================
  const office = new THREE.Group();
  const ceilTex = createAcousticCeilingTexture();
  disposables.push(ceilTex);

  const offFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 48).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#7c858f', roughness: 0.62, metalness: 0.12 })
  );
  const offCeil = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 48).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.92 })
  );
  offCeil.position.y = 3.8;
  office.add(offFloor, offCeil);

  const tubeMat = new THREE.MeshBasicMaterial({ color: '#e6f4ff' });
  for (let z = -2; z >= -26; z -= 5.2) {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.06, 0.2), tubeMat);
    tube.position.set(0, 3.74, z);
    office.add(tube);
  }

  // Angry boss pointing at wristwatch
  const bossGroup = new THREE.Group();
  const bossFaceTex = createExpressiveFaceTexture({
    skin: '#d9b196',
    cheeks: 'rgba(205,92,82,0.22)',
    smile: 'stern',
    brows: 'angry',
    eyeColor: '#2d3138',
  });
  disposables.push(bossFaceTex);
  const suitMat = new THREE.MeshStandardMaterial({ color: '#1d222b', roughness: 0.72 });
  const bossBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.88, 18), suitMat);
  bossBody.position.y = 1.06;
  const shirtCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.11, 0.12, 12),
    new THREE.MeshStandardMaterial({ color: '#eef2f5', roughness: 0.6 })
  );
  shirtCollar.position.set(0, 1.49, 0.02);
  const bossHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 24, 20),
    new THREE.MeshStandardMaterial({ map: bossFaceTex, roughness: 0.52 })
  );
  bossHead.position.set(0, 1.67, 0);
  bossHead.rotation.y = -Math.PI / 2;
  const bossArm = new THREE.Group();
  bossArm.position.set(0.26, 1.38, 0.05);
  const bArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.42, 4, 10), suitMat);
  bArmMesh.rotation.x = Math.PI * 0.46;
  bArmMesh.position.set(-0.08, -0.04, 0.24);
  const bWatch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.016, 14),
    new THREE.MeshPhysicalMaterial({ color: '#dce2e8', metalness: 0.94, roughness: 0.18 })
  );
  bWatch.position.set(-0.14, -0.02, 0.44);
  bossArm.add(bArmMesh, bWatch);
  bossGroup.add(bossBody, shirtCollar, bossHead, bossArm);
  bossGroup.position.set(0, 0, -2.5);
  office.add(bossGroup);

  const cubeMat = new THREE.MeshStandardMaterial({ color: '#616973', roughness: 0.85 });
  const paperMat = new THREE.MeshStandardMaterial({ color: '#f0f2f4', roughness: 0.92 });
  const monitorMat = new THREE.MeshBasicMaterial({ color: '#c4e0f7' });
  for (let row = 0; row < 6; row++) {
    for (const side of [-1, 1]) {
      const z = -6.5 - row * 3.4;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.48, 0.08), cubeMat);
      wall.position.set(side * 2.5, 0.74, z);
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.07, 1.1), cubeMat);
      desk.position.set(side * 2.5, 0.78, z + 0.65);
      const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.03), monitorMat);
      monitor.position.set(side * 2.8, 1.05, z + 0.45);
      const stack = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.48 + (row % 3) * 0.28, 0.26),
        paperMat
      );
      stack.position.set(side * 1.9, 1.02 + (row % 3) * 0.14, z + 0.65);
      office.add(wall, desk, monitor, stack);
    }
  }

  const elevatorCars: THREE.Mesh[] = [];
  const shaftMat = new THREE.MeshPhysicalMaterial({
    color: '#3f4954',
    metalness: 0.86,
    roughness: 0.24,
  });
  for (let e = 0; e < 3; e++) {
    const ex = (e - 1) * 3.2;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.3, 10, 0.45), shaftMat);
    shaft.position.set(ex, 4.5, -24.8);
    const car = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 2.35, 0.52),
      new THREE.MeshBasicMaterial({ color: '#b4d6f2' })
    );
    car.position.set(ex, 1.6 + e * 2.2, -24.45);
    office.add(shaft, car);
    elevatorCars.push(car);
  }

  // =========================================================================
  // 7. Night Office Window, Cratered Full Moon & Radiant Woman Silhouette
  // =========================================================================
  const moonOffice = new THREE.Group();
  const nightSkyTex = createGlassTowerTexture(true);
  const moonTex = createCrateredMoonTexture();
  disposables.push(nightSkyTex, moonTex);

  const nightFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 12).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#0c1320', roughness: 0.32, metalness: 0.35 })
  );
  const mullionMat = new THREE.MeshStandardMaterial({ color: '#0f1622', roughness: 0.4, metalness: 0.72 });
  for (let mx = -4.5; mx <= 4.5; mx += 2.25) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 5.5, 0.14), mullionMat);
    bar.position.set(mx, 2.4, -3.5);
    moonOffice.add(bar);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(11, 0.11, 0.16), mullionMat);
  rail.position.set(0, 0.85, -3.5);
  moonOffice.add(rail, nightFloor);

  const skyTowerMat = new THREE.MeshBasicMaterial({ map: nightSkyTex });
  for (let i = 0; i < 11; i++) {
    const h = 8 + (i % 4) * 5.2;
    const st = new THREE.Mesh(new THREE.BoxGeometry(3.9, h, 2.2), skyTowerMat);
    st.position.set((i - 5) * 4.4, h / 2 - 7.5, -24 - (i % 2) * 5);
    moonOffice.add(st);
  }

  const moonMat = new THREE.MeshBasicMaterial({ map: moonTex, fog: false });
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(2.9, 36, 28), moonMat);
  moonMesh.position.set(0, 3.6, -34);
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSoftGlowSpriteTexture('rgba(220,235,255,0.45)', 'rgba(145,180,235,0.14)'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    })
  );
  moonHalo.position.set(0, 3.6, -35);
  moonHalo.scale.set(16, 16, 1);
  moonOffice.add(moonMesh, moonHalo);

  // Soft radiant silhouette aura projected across the moonlight
  const ghostAura = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSoftGlowSpriteTexture('rgba(255,244,185,0.85)', 'rgba(255,212,115,0.28)'),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    })
  );
  ghostAura.position.set(0, 3.2, -26);
  ghostAura.scale.set(11, 13, 1);
  moonOffice.add(ghostAura);

  // =========================================================================
  // 8. Warm Night Dinner with Mother & Coiled Red Pasta with Golden Sauce
  // =========================================================================
  const dinner = new THREE.Group();
  const dinWall = new THREE.Mesh(
    new THREE.PlaneGeometry(9.5, 5.2),
    new THREE.MeshStandardMaterial({ map: plasterTex, color: '#8f6448', roughness: 0.9 })
  );
  dinWall.position.set(0, 1.8, -2.5);
  const dinTable = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.08, 1.5),
    new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.56 })
  );
  dinTable.position.set(0, 0.82, -0.65);

  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.46, 0.28, 22, 1, true),
    new THREE.MeshStandardMaterial({ color: '#2b2019', side: THREE.DoubleSide })
  );
  lampShade.position.set(0, 2.25, -0.65);
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 14, 10),
    new THREE.MeshBasicMaterial({ color: '#ffd98c' })
  );
  lampBulb.position.set(0, 2.12, -0.65);

  const motherNight = buildMotherFigure(disposables);
  motherNight.group.position.set(0, 0, -1.3);

  // Ceramic plate with coiled spaghetti strands in rich red tomato & golden sauce
  const pastaPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.16, 0.032, 26),
    new THREE.MeshPhysicalMaterial({ color: '#f2eadc', roughness: 0.28, clearcoat: 0.45 })
  );
  pastaPlate.position.set(0, 0.876, -0.45);
  const redSauceMat = new THREE.MeshPhysicalMaterial({
    color: '#a8261a',
    roughness: 0.24,
    clearcoat: 0.82,
  });
  const redSauceBase = new THREE.Mesh(new THREE.SphereGeometry(0.15, 22, 14), redSauceMat);
  redSauceBase.scale.set(1.12, 0.3, 1.0);
  redSauceBase.position.set(0, 0.9, -0.45);
  const pastaMat = new THREE.MeshStandardMaterial({ color: '#ebae38', roughness: 0.42 });
  for (let s = 0; s < 5; s++) {
    const strand = new THREE.Mesh(
      new THREE.TorusGeometry(0.045 + s * 0.018, 0.01, 8, 22),
      pastaMat
    );
    strand.rotation.set(Math.PI / 2 + (s - 2) * 0.08, s * 0.4, 0);
    strand.position.set(0, 0.92 + s * 0.004, -0.45);
    dinner.add(strand);
  }
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.032, 0.12, 16),
    new THREE.MeshPhysicalMaterial({
      color: '#dcebf7',
      transparent: true,
      opacity: 0.48,
      roughness: 0.08,
    })
  );
  glass.position.set(0.32, 0.92, -0.5);
  const dinnerSteam = createSteamParticles(34, '#ffebd2', 0.24);
  dinnerSteam.points.position.set(0, 0, -0.45);

  dinner.add(
    dinWall,
    dinTable,
    lampShade,
    lampBulb,
    motherNight.group,
    pastaPlate,
    redSauceBase,
    glass,
    dinnerSteam.points
  );

  // =========================================================================
  // 9. Quiet Night Street, Empty Glass Bus Shelter & Misty Starry Sky
  // =========================================================================
  const nightStreet = new THREE.Group();
  const wetRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 120).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#111722', roughness: 0.18, metalness: 0.55 })
  );
  nightStreet.add(wetRoad);

  const storefrontMat = new THREE.MeshStandardMaterial({
    map: nightSkyTex,
    color: '#192434',
    roughness: 0.35,
    metalness: 0.55,
  });
  for (let i = 0; i < 10; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const shop = new THREE.Mesh(new THREE.BoxGeometry(8, 12 + (i % 3) * 4, 8), storefrontMat);
    shop.position.set(side * 10.8, 6, -4 - Math.floor(i / 2) * 10);
    nightStreet.add(shop);
  }

  // Empty glass bus stop shelter on right sidewalk
  const shelterGroup = new THREE.Group();
  const shelterFrame = new THREE.MeshStandardMaterial({ color: '#212833', metalness: 0.72, roughness: 0.35 });
  const shelterGlass = new THREE.MeshPhysicalMaterial({
    color: '#7da1c7',
    transparent: true,
    opacity: 0.28,
    roughness: 0.1,
  });
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.3, 3.8), shelterGlass);
  sBack.position.set(4.8, 1.15, -10.5);
  const sRoof = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 4.0), shelterFrame);
  sRoof.position.set(4.1, 2.32, -10.5);
  const sBench = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 2.6), shelterFrame);
  sBench.position.set(4.45, 0.52, -10.5);
  shelterGroup.add(sBack, sRoof, sBench);
  nightStreet.add(shelterGroup);

  const poleMat = new THREE.MeshStandardMaterial({ color: '#1b212a', metalness: 0.75, roughness: 0.38 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffcb74' });
  const poolTex = createSoftGlowSpriteTexture('rgba(255,198,104,0.42)', 'rgba(255,172,78,0.12)');
  const poolMat = new THREE.MeshBasicMaterial({
    map: poolTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  for (let z = -3; z >= -42; z -= 9) {
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 5.2, 10), poleMat);
      pole.position.set(side * 5.2, 2.6, z);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), bulbMat);
      lamp.position.set(side * 4.5, 5.05, z);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6).rotateX(-Math.PI / 2), poolMat);
      pool.position.set(side * 4.5, 0.03, z);
      nightStreet.add(pole, lamp, pool);
    }
  }

  const starPos = new Float32Array(220 * 3);
  const rngS = createSeededRandom(9900);
  for (let i = 0; i < 220; i++) {
    starPos[i * 3] = (rngS() - 0.5) * 90;
    starPos[i * 3 + 1] = 16 + rngS() * 34;
    starPos[i * 3 + 2] = -35 - rngS() * 45;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: '#dce8ff', size: 0.24, transparent: true, opacity: 0.78 })
  );
  nightStreet.add(stars);
  disposables.push(starGeo, poolTex);

  return {
    dreamSink,
    bedroom,
    windowStreet,
    hallway,
    kitchen,
    city,
    crosswalk,
    office,
    moonOffice,
    dinner,
    nightStreet,
    updateDreamSink: (time, camZ) => {
      meadowGrass.update(time, 1.35, camZ);
    },
    updateWindowStreet: (time) => {
      curtain.rotation.z = Math.sin(time * 0.6) * 0.02;
      earlyCrowd.update(time, 0.42, 7.2, 16);
    },
    updateKitchen: (time) => {
      motherMorning.head.rotation.y = Math.sin(time * 0.55) * 0.08;
      motherMorning.head.rotation.x = 0.14 + Math.sin(time * 1.0) * 0.03;
      motherMorning.rightArm.rotation.x = -0.25 + Math.sin(time * 1.45) * 0.08;
      motherMorning.leftArm.rotation.x = -0.2;
      kitchenSteam.update(time, 0.96, 0.08, 0.68);
      stoveSteam.update(time, 0.98, 0.11, 0.78);
    },
    updateCity: (time) => {
      cityCrowd.update(time, 1.35, 7.5, 42);
    },
    updateCrosswalk: (time, slowT, chaseMode) => {
      const speed = chaseMode ? 1.18 : THREE.MathUtils.lerp(1.2, 0.2, slowT);
      cwCrowd.update(time, speed, 5.2, 26, chaseMode ? 0 : 1.5);
      cwRayMat.opacity = chaseMode ? 0.14 : 0.05 + slowT * 0.28;
    },
    updateOffice: (time, bossPhase) => {
      bossGroup.visible = bossPhase;
      bossArm.rotation.x = Math.sin(time * 5.2) * 0.14;
      bossHead.rotation.y = Math.sin(time * 3.8) * 0.12;
      elevatorCars.forEach((car, i) => {
        car.position.y = 4.2 + Math.sin(time * 0.9 + i * 2.1) * 2.8;
      });
    },
    updateMoonOffice: (time, moonProgress) => {
      const appear = THREE.MathUtils.smoothstep(moonProgress, 0.18, 0.65);
      const glow = THREE.MathUtils.smoothstep(moonProgress, 0.55, 1.0);
      ghostAura.material.opacity = appear * 0.92;
      const sc = THREE.MathUtils.lerp(8.5, 19.0, glow);
      ghostAura.scale.set(sc, sc * 1.15, 1);
      ghostAura.position.y = 3.2 + Math.sin(time * 1.0) * 0.15;
    },
    updateDinner: (time) => {
      motherNight.head.rotation.z = Math.sin(time * 0.9) * 0.07;
      motherNight.head.rotation.x = 0.12 + Math.sin(time * 1.3) * 0.04;
      dinnerSteam.update(time, 0.95, 0.12, 0.68);
    },
    updateNightStreet: () => {},
    dispose: () => {
      sky.dispose();
      meadowGrass.dispose();
      kitchenSteam.dispose();
      stoveSteam.dispose();
      earlyCrowd.dispose();
      dinnerSteam.dispose();
      cityCrowd.dispose();
      cwCrowd.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}
