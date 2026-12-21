import * as THREE from 'three';
import { createSeededRandom } from './meadowProcedural';

/**
 * Procedural SRGBColorSpace CanvasTexture library for Capítulo 1: "Solo un loco".
 * Adds gritty 35mm surface detail (concrete grime, plaster grain, wood, worn asphalt,
 * terracotta tile, cratered full moon, glass curtain wall, and expressive faces).
 */

export function createPlasterCeilingTexture(
  baseHex: string,
  grainHex: string,
  seed = 101
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const rng = createSeededRandom(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 420; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 8 + rng() * 34;
    ctx.fillStyle = grainHex;
    ctx.globalAlpha = 0.03 + rng() * 0.04;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = '#1f242b';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(90, 120);
  ctx.quadraticCurveTo(145, 160, 175, 225);
  ctx.stroke();

  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createWoodGrainTexture(dark = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const rng = createSeededRandom(dark ? 771 : 339);

  ctx.fillStyle = dark ? '#3e2416' : '#734828';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 3) {
    const shade = Math.sin(y * 0.08 + rng() * 0.8) * 14;
    ctx.strokeStyle =
      shade > 0
        ? `rgba(255,210,160,${dark ? 0.06 : 0.08})`
        : `rgba(18,8,4,${dark ? 0.18 : 0.14})`;
    ctx.lineWidth = 1 + rng() * 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      170,
      y + (rng() - 0.5) * 10,
      340,
      y + (rng() - 0.5) * 10,
      512,
      y
    );
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createKitchenTileTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const rng = createSeededRandom(412);

  ctx.fillStyle = '#c8aa82';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle cream plaster upper wall + lower warm terracotta tile wainscoting
  const tileTop = 270;
  for (let y = tileTop; y < 512; y += 48) {
    for (let x = 0; x < 512; x += 64) {
      const warm = 175 + Math.floor(rng() * 35);
      ctx.fillStyle = `rgb(${warm + 25}, ${warm - 8}, ${warm - 48})`;
      ctx.fillRect(x + 2, y + 2, 60, 44);
    }
  }
  // Soft morning light gradient
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, 'rgba(255,232,185,0.22)');
  grad.addColorStop(1, 'rgba(55,32,16,0.28)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBrutalistFacadeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  const rng = createSeededRandom(8221);

  ctx.fillStyle = '#5c646d';
  ctx.fillRect(0, 0, 512, 1024);

  // Rain & grime vertical concrete streaks
  for (let i = 0; i < 60; i++) {
    const x = rng() * 512;
    const g = ctx.createLinearGradient(x, 0, x, 380 + rng() * 640);
    g.addColorStop(0, 'rgba(24,29,36,0.28)');
    g.addColorStop(1, 'rgba(24,29,36,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 6 + rng() * 20, 1024);
  }

  // Deep recessed concrete window bands
  for (let y = 24; y < 990; y += 44) {
    ctx.fillStyle = 'rgba(26,31,38,0.45)';
    ctx.fillRect(0, y - 4, 512, 6);
    for (let x = 18; x < 490; x += 52) {
      const lit = rng() > 0.88;
      ctx.fillStyle = lit
        ? 'rgba(210,224,238,0.38)'
        : `rgb(${32 + Math.floor(rng() * 20)},${37 + Math.floor(rng() * 22)},${44 + Math.floor(rng() * 24)})`;
      ctx.fillRect(x, y, 36, 26);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(x, y, 36, 4);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createGlassTowerTexture(night = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  const rng = createSeededRandom(night ? 9123 : 4410);

  const grad = ctx.createLinearGradient(0, 0, 512, 1024);
  if (night) {
    grad.addColorStop(0, '#0a1220');
    grad.addColorStop(1, '#121d30');
  } else {
    grad.addColorStop(0, '#5a6e82');
    grad.addColorStop(0.5, '#3b4c5e');
    grad.addColorStop(1, '#263240');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  for (let y = 0; y < 1024; y += 32) {
    ctx.fillStyle = night ? 'rgba(8,12,20,0.9)' : 'rgba(28,36,46,0.55)';
    ctx.fillRect(0, y, 512, 3);
    for (let x = 0; x < 512; x += 36) {
      if (night) {
        if (rng() > 0.72) {
          ctx.fillStyle =
            rng() > 0.35
              ? `rgba(255,212,135,${0.38 + rng() * 0.45})`
              : `rgba(145,195,245,${0.3 + rng() * 0.38})`;
          ctx.fillRect(x + 4, y + 6, 26, 20);
        }
      } else {
        const refl = 0.04 + rng() * 0.14;
        ctx.fillStyle = `rgba(210,226,240,${refl})`;
        ctx.fillRect(x + 2, y + 3, 32, 26);
      }
      ctx.fillStyle = night ? 'rgba(8,12,20,0.9)' : 'rgba(28,36,46,0.45)';
      ctx.fillRect(x, y, 3, 32);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWetCrosswalkTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  const rng = createSeededRandom(5101);

  ctx.fillStyle = '#252a30';
  ctx.fillRect(0, 0, 1024, 1024);

  // Asphalt aggregate speckle
  for (let i = 0; i < 6500; i++) {
    const x = rng() * 1024;
    const y = rng() * 1024;
    const v = 30 + Math.floor(rng() * 34);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.35)`;
    ctx.fillRect(x, y, 3, 3);
  }

  // Worn zebra stripes across center
  for (let i = 0; i < 9; i++) {
    const sx = 68 + i * 102;
    ctx.fillStyle = '#c8cccf';
    ctx.fillRect(sx, 360, 56, 310);
    // Tire wear scuffs
    ctx.fillStyle = 'rgba(35,40,46,0.28)';
    ctx.fillRect(sx + 8, 360, 10, 310);
    ctx.fillRect(sx + 38, 360, 10, 310);
  }

  // Subtle damp rain sheen patches
  for (let i = 0; i < 14; i++) {
    const px = rng() * 1024;
    const py = rng() * 1024;
    const pr = 50 + rng() * 120;
    const pg = ctx.createRadialGradient(px, py, 0, px, py, pr);
    pg.addColorStop(0, 'rgba(130,148,165,0.12)');
    pg.addColorStop(1, 'rgba(130,148,165,0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCrateredMoonTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const rng = createSeededRandom(1969);

  const g = ctx.createRadialGradient(220, 210, 20, 256, 256, 260);
  g.addColorStop(0, '#fcfdff');
  g.addColorStop(0.7, '#dce7f5');
  g.addColorStop(1, '#a9bdd4');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Maria / lunar seas
  for (let i = 0; i < 24; i++) {
    const x = 60 + rng() * 392;
    const y = 60 + rng() * 392;
    const r = 18 + rng() * 62;
    const mg = ctx.createRadialGradient(x, y, 0, x, y, r);
    mg.addColorStop(0, 'rgba(115,134,158,0.28)');
    mg.addColorStop(1, 'rgba(115,134,158,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createExpressiveFaceTexture(options: {
  skin: string;
  cheeks: string;
  smile: 'warm' | 'stern';
  brows: 'soft' | 'angry';
  eyeColor: string;
}): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = options.skin;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle warm subsurface cheek glow
  [376, 648].forEach((cx) => {
    const cg = ctx.createRadialGradient(cx, 580, 14, cx, 580, 118);
    cg.addColorStop(0, options.cheeks);
    cg.addColorStop(1, 'rgba(220,120,100,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, 580, 118, 0, Math.PI * 2);
    ctx.fill();
  });

  // Soft nose shadow bridge
  const ng = ctx.createLinearGradient(488, 490, 536, 595);
  ng.addColorStop(0, 'rgba(90,46,28,0)');
  ng.addColorStop(0.5, 'rgba(90,46,28,0.18)');
  ng.addColorStop(1, 'rgba(90,46,28,0)');
  ctx.fillStyle = ng;
  ctx.fillRect(488, 490, 48, 106);

  // Expressive eyes
  [416, 608].forEach((ex) => {
    ctx.fillStyle = '#fbf7f2';
    ctx.beginPath();
    ctx.ellipse(ex, 482, 42, options.smile === 'warm' ? 28 : 22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = options.eyeColor;
    ctx.beginPath();
    ctx.arc(ex, 486, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#14100e';
    ctx.beginPath();
    ctx.arc(ex, 486, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(ex + 7, 478, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Soft upper eyelid crease
    ctx.strokeStyle = 'rgba(55,28,18,0.58)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(ex, 486, 40, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  });

  // Eyebrows
  ctx.strokeStyle = '#2d1c15';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  if (options.brows === 'soft') {
    ctx.beginPath();
    ctx.moveTo(372, 428);
    ctx.quadraticCurveTo(416, 400, 456, 422);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(568, 422);
    ctx.quadraticCurveTo(608, 400, 652, 428);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(372, 404);
    ctx.lineTo(460, 438);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(652, 404);
    ctx.lineTo(564, 438);
    ctx.stroke();
  }

  // Mouth
  ctx.lineCap = 'round';
  if (options.smile === 'warm') {
    ctx.fillStyle = '#9e473c';
    ctx.beginPath();
    ctx.moveTo(444, 646);
    ctx.quadraticCurveTo(512, 706, 580, 646);
    ctx.quadraticCurveTo(512, 668, 444, 646);
    ctx.fill();

    ctx.strokeStyle = '#80342b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(436, 642);
    ctx.quadraticCurveTo(512, 712, 588, 642);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#6e342e';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(452, 682);
    ctx.quadraticCurveTo(512, 642, 572, 682);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createClockTowerDialTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ced5dc';
  ctx.beginPath();
  ctx.arc(256, 256, 240, 0, Math.PI * 2);
  ctx.fill();

  const inner = ctx.createRadialGradient(256, 256, 60, 256, 256, 240);
  inner.addColorStop(0, 'rgba(255,250,235,0.6)');
  inner.addColorStop(1, 'rgba(70,80,92,0.35)');
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.arc(256, 256, 240, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#2a3038';
  ctx.lineWidth = 18;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = '#1b2026';
    ctx.lineWidth = i % 3 === 0 ? 14 : 7;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * 168, 256 + Math.sin(a) * 168);
    ctx.lineTo(256 + Math.cos(a) * 212, 256 + Math.sin(a) * 212);
    ctx.stroke();
  }
  ctx.strokeStyle = '#15191f';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(256, 256);
  ctx.lineTo(256, 108);
  ctx.stroke();
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(256, 256);
  ctx.lineTo(366, 304);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDigitalClockLedTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#090a0e';
  ctx.fillRect(0, 0, 512, 256);

  ctx.shadowColor = '#ff3b2e';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#ff5442';
  ctx.font = '700 132px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('06:30', 256, 132);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAcousticCeilingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#bcc5ce';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#7e8894';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 8);
  return tex;
}
