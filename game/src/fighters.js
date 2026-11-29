/**
 * Original fighter definitions (RUKA & SERA) and procedural articulated
 * 2D canvas drawing with distinct silhouettes, palettes, and move poses.
 */

export const FIGHTER_ROSTER = {
  ruka: {
    id: 'ruka',
    name: 'RUKA',
    title: 'STONE COLOSSUS',
    archetype: 'Heavy Reach / High Damage',
    maxHp: 112,
    walkSpeed: 295,
    backWalkSpeed: 235,
    dashSpeed: 760,
    jumpVelocity: -760,
    width: 96,
    height: 236,
    hurtWidth: 88,
    hurtHeight: 222,
    moveMods: {
      jab: { startupScale: 1.15, rangeScale: 1.12, damageScale: 1.15, recoveryScale: 1.05 },
      sweep: { startupScale: 1.08, rangeScale: 1.16, damageScale: 1.18, recoveryScale: 1.08 },
      heavy: { startupScale: 1.08, rangeScale: 1.22, damageScale: 1.22, recoveryScale: 1.12, extraHitstop: 1 },
      bolt: { startupScale: 1.12, damageScale: 1.12, projectileScale: 0.9 },
    },
    palette: {
      stoneDark: '#3c3b4a',
      stoneMid: '#5c5b6e',
      stoneLight: '#85859b',
      armorRim: '#b7b9cc',
      coreDeep: '#d93d14',
      coreMid: '#ff7b1c',
      coreBright: '#ffe169',
      accent: '#ff8a2b',
      ink: '#120f1c',
      eye: '#fff1a8',
      trail: 'rgba(255, 128, 36, 0.78)',
      boltCore: '#fff1b8',
      boltOuter: '#ff661a',
    },
    altPalette: {
      stoneDark: '#2c334d',
      stoneMid: '#485478',
      stoneLight: '#7382ad',
      armorRim: '#b2c0e6',
      coreDeep: '#8c24c9',
      coreMid: '#d44dff',
      coreBright: '#ffd1ff',
      accent: '#d85cff',
      ink: '#0d0c18',
      eye: '#ffe0ff',
      trail: 'rgba(216, 92, 255, 0.78)',
      boltCore: '#ffe0ff',
      boltOuter: '#b833ff',
    },
  },
  sera: {
    id: 'sera',
    name: 'SERA',
    title: 'WIND DUELIST',
    archetype: 'Fast Rushdown / Agile',
    maxHp: 96,
    walkSpeed: 430,
    backWalkSpeed: 365,
    dashSpeed: 980,
    jumpVelocity: -920,
    width: 64,
    height: 210,
    hurtWidth: 64,
    hurtHeight: 198,
    moveMods: {
      jab: { startupScale: 0.78, rangeScale: 0.92, damageScale: 0.95, recoveryScale: 0.78 },
      sweep: { startupScale: 0.85, rangeScale: 0.96, damageScale: 0.95, recoveryScale: 0.85 },
      heavy: { startupScale: 0.86, rangeScale: 0.94, damageScale: 0.94, recoveryScale: 0.88 },
      bolt: { startupScale: 0.88, damageScale: 1.0, projectileScale: 1.15 },
    },
    palette: {
      tunicWhite: '#f1f8fa',
      tunicShade: '#c6dce4',
      suitDark: '#1b2b3b',
      tealDark: '#0b6e78',
      tealMid: '#18b8c2',
      tealBright: '#72fff2',
      scarfMain: '#22d3d8',
      scarfHighlight: '#d9fffe',
      goldTrim: '#ffd36b',
      accent: '#39f0e4',
      ink: '#0d1421',
      eye: '#7afff5',
      trail: 'rgba(54, 240, 228, 0.8)',
      boltCore: '#e8ffff',
      boltOuter: '#17d7e0',
    },
    altPalette: {
      tunicWhite: '#faf3ec',
      tunicShade: '#dec7bc',
      suitDark: '#2b1b26',
      tealDark: '#8c223c',
      tealMid: '#e03e52',
      tealBright: '#ff9ea3',
      scarfMain: '#f24b59',
      scarfHighlight: '#ffe0d4',
      goldTrim: '#ffdf78',
      accent: '#ff6470',
      ink: '#170c14',
      eye: '#ffd4a3',
      trail: 'rgba(255, 96, 112, 0.8)',
      boltCore: '#fff2e6',
      boltOuter: '#f24455',
    },
  },
};

export const FIGHTER_ORDER = ['ruka', 'sera'];

export function getFighterPalette(fighter) {
  const spec = FIGHTER_ROSTER[fighter.fighterId];
  return fighter.useAltPalette ? spec.altPalette : spec.palette;
}

function drawLimb(ctx, x1, y1, x2, y2, w1, w2, fill, stroke, lineWidth = 3.2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  ctx.beginPath();
  ctx.moveTo(x1 + nx * w1 * 0.5, y1 + ny * w1 * 0.5);
  ctx.lineTo(x2 + nx * w2 * 0.5, y2 + ny * w2 * 0.5);
  ctx.lineTo(x2 - nx * w2 * 0.5, y2 - ny * w2 * 0.5);
  ctx.lineTo(x1 - nx * w1 * 0.5, y1 - ny * w1 * 0.5);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = stroke;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function drawStoneFist(ctx, x, y, radius, pal, glowing = false) {
  ctx.save();
  ctx.translate(x, y);
  if (glowing) {
    const g = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 1.9);
    g.addColorStop(0, pal.coreBright);
    g.addColorStop(0.5, pal.coreMid);
    g.addColorStop(1, 'rgba(255, 110, 20, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-radius * 0.85, -radius * 0.72);
  ctx.lineTo(radius * 0.55, -radius * 0.92);
  ctx.lineTo(radius * 1.05, -radius * 0.25);
  ctx.lineTo(radius * 0.85, radius * 0.78);
  ctx.lineTo(-radius * 0.45, radius * 0.9);
  ctx.lineTo(-radius * 0.98, radius * 0.2);
  ctx.closePath();
  ctx.fillStyle = pal.stoneMid;
  ctx.fill();
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = pal.ink;
  ctx.stroke();

  // Molten knuckle crack
  ctx.strokeStyle = glowing ? pal.coreBright : pal.coreMid;
  ctx.lineWidth = glowing ? 3.5 : 2.4;
  ctx.beginPath();
  ctx.moveTo(-radius * 0.45, -radius * 0.2);
  ctx.lineTo(radius * 0.15, 0.08 * radius);
  ctx.lineTo(radius * 0.62, -radius * 0.22);
  ctx.moveTo(radius * 0.15, 0.08 * radius);
  ctx.lineTo(radius * 0.3, radius * 0.55);
  ctx.stroke();
  ctx.restore();
}

function computeRukaPose(fighter, time) {
  const s = fighter.state;
  const phase = fighter.stateFrame;
  const spec = fighter.activeMove;
  const breath = Math.sin(time * 4.2 + fighter.slot * 1.3) * 4;

  // Baseline standing stance (x forward, y negative up from feet)
  let hipX = 0;
  let hipY = -104 + breath * 0.5;
  let torsoLean = 0.09;
  let headOff = { x: 6, y: -102 };
  let lFoot = { x: -34, y: 0 };
  let rFoot = { x: 38, y: 0 };
  let lKnee = { x: -24, y: -52 };
  let rKnee = { x: 30, y: -54 };
  let bElbow = { x: -38, y: -148 };
  let bHand = { x: 18, y: -144 };
  let fElbow = { x: 34, y: -152 };
  let fHand = { x: 64, y: -136 };
  let fistGlow = false;
  let arcType = null;
  let arcProgress = 0;
  let guardShield = false;
  let bodyTilt = 0;

  if (s === 'walk') {
    const stride = Math.sin(time * 9.5);
    hipY = -104 + Math.abs(stride) * -6;
    torsoLean = 0.16;
    lFoot = { x: -28 + stride * 32, y: Math.min(0, -stride * 10) };
    rFoot = { x: 28 - stride * 32, y: Math.min(0, stride * 10) };
    lKnee = { x: lFoot.x * 0.55 - 8, y: -54 };
    rKnee = { x: rFoot.x * 0.55 + 10, y: -54 };
    fHand = { x: 60 - stride * 16, y: -138 };
    bHand = { x: 10 + stride * 16, y: -146 };
  } else if (s === 'jump') {
    hipY = -114;
    torsoLean = 0.18;
    lFoot = { x: -28, y: -26 };
    rFoot = { x: 34, y: -38 };
    lKnee = { x: -12, y: -66 };
    rKnee = { x: 46, y: -72 };
    fHand = { x: 58, y: -165 };
    bHand = { x: -32, y: -160 };
  } else if (s === 'dash') {
    const forward = fighter.dashDir * fighter.facing > 0;
    torsoLean = forward ? 0.34 : -0.22;
    hipY = -96;
    lFoot = { x: -52, y: -8 };
    rFoot = { x: 42, y: -4 };
    fHand = { x: forward ? 78 : 42, y: -132 };
    bHand = { x: forward ? -48 : 16, y: -140 };
    fistGlow = true;
  } else if (s === 'block') {
    hipY = -94;
    torsoLean = -0.14;
    lFoot = { x: -46, y: 0 };
    rFoot = { x: 36, y: 0 };
    lKnee = { x: -32, y: -46 };
    rKnee = { x: 34, y: -48 };
    bElbow = { x: 16, y: -128 };
    bHand = { x: 52, y: -176 };
    fElbow = { x: 34, y: -122 };
    fHand = { x: 58, y: -162 };
    guardShield = true;
  } else if (s === 'attack' && spec) {
    const start = spec.startup;
    const actEnd = start + spec.active;
    const total = actEnd + spec.recovery;
    if (spec.id === 'jab') {
      if (phase < start) {
        torsoLean = -0.08;
        fElbow = { x: 8, y: -146 };
        fHand = { x: 26, y: -144 };
      } else if (phase < actEnd + 3) {
        torsoLean = 0.24;
        hipX = 18;
        fElbow = { x: 64, y: -156 };
        fHand = { x: 132, y: -156 };
        bHand = { x: -24, y: -144 };
        fistGlow = true;
        arcType = 'jab';
        arcProgress = (phase - start) / Math.max(1, spec.active + 2);
      } else {
        torsoLean = 0.14;
        fElbow = { x: 46, y: -152 };
        fHand = { x: 86, y: -148 };
      }
    } else if (spec.id === 'sweep') {
      hipY = -66;
      torsoLean = -0.32;
      if (phase < start) {
        lFoot = { x: -46, y: 0 };
        rFoot = { x: 14, y: -18 };
        rKnee = { x: 20, y: -56 };
        bHand = { x: -58, y: -26 };
        fHand = { x: 24, y: -96 };
      } else if (phase < actEnd + 5) {
        hipX = 24;
        lFoot = { x: -56, y: 0 };
        lKnee = { x: -42, y: -38 };
        rKnee = { x: 86, y: -34 };
        rFoot = { x: 178, y: -14 };
        bElbow = { x: -56, y: -74 };
        bHand = { x: -72, y: -14 };
        fElbow = { x: 18, y: -102 };
        fHand = { x: -16, y: -126 };
        fistGlow = true;
        arcType = 'sweep';
        arcProgress = Math.min(1, (phase - start) / Math.max(1, spec.active + 3));
      } else {
        hipY = -82;
        rKnee = { x: 56, y: -42 };
        rFoot = { x: 96, y: -4 };
        bHand = { x: -42, y: -64 };
      }
    } else if (spec.id === 'heavy') {
      if (phase < start) {
        const t = phase / Math.max(1, start);
        hipY = -108 - t * 10;
        torsoLean = -0.26 * t;
        fElbow = { x: -12, y: -215 - t * 24 };
        fHand = { x: -24, y: -268 - t * 28 };
        bElbow = { x: -34, y: -206 - t * 18 };
        bHand = { x: -38, y: -256 - t * 22 };
        fistGlow = true;
        arcType = 'heavyWindup';
        arcProgress = t;
      } else if (phase < actEnd + 6) {
        const t = Math.min(1, (phase - start) / Math.max(1, spec.active + 4));
        hipX = 32;
        hipY = -88;
        torsoLean = 0.42;
        lFoot = { x: -58, y: 0 };
        rFoot = { x: 64, y: 0 };
        rKnee = { x: 58, y: -50 };
        fElbow = { x: 96, y: -162 + t * 52 };
        fHand = { x: 188, y: -144 + t * 76 };
        bElbow = { x: 70, y: -168 + t * 44 };
        bHand = { x: 158, y: -152 + t * 68 };
        fistGlow = true;
        arcType = 'heavy';
        arcProgress = t;
      } else {
        const t = (phase - actEnd - 6) / Math.max(1, total - actEnd - 6);
        hipX = 24 * (1 - t);
        hipY = -92 - t * 10;
        torsoLean = 0.34 * (1 - t);
        fElbow = { x: 76, y: -116 };
        fHand = { x: 128, y: -88 };
        bHand = { x: 92, y: -102 };
      }
    } else if (spec.id === 'bolt') {
      if (phase < start) {
        torsoLean = -0.24;
        fElbow = { x: -22, y: -148 };
        fHand = { x: -12, y: -146 };
        bElbow = { x: -36, y: -152 };
        bHand = { x: -18, y: -136 };
        fistGlow = true;
      } else {
        torsoLean = 0.26;
        hipX = -10;
        fElbow = { x: 54, y: -148 };
        fHand = { x: 118, y: -148 };
        bElbow = { x: 42, y: -136 };
        bHand = { x: 102, y: -138 };
        fistGlow = true;
        arcType = 'boltCast';
        arcProgress = Math.min(1, (phase - start) / 10);
      }
    }
  } else if (s === 'hit') {
    torsoLean = -0.32;
    hipX = -12;
    hipY = -102;
    fElbow = { x: 24, y: -172 };
    fHand = { x: 48, y: -206 };
    bElbow = { x: -50, y: -158 };
    bHand = { x: -72, y: -186 };
  } else if (s === 'knockdown') {
    const air = fighter.y < 588 || phase < 14;
    if (air) {
      bodyTilt = -1.12;
      hipY = -88;
      lFoot = { x: 64, y: -32 };
      rFoot = { x: 86, y: -62 };
      fHand = { x: -38, y: -152 };
      bHand = { x: -64, y: -128 };
    } else {
      bodyTilt = -1.52;
      hipY = -36;
      lFoot = { x: 68, y: -10 };
      rFoot = { x: 92, y: -16 };
      fHand = { x: -52, y: -22 };
      bHand = { x: -76, y: -30 };
    }
  } else if (s === 'ko') {
    bodyTilt = -1.56;
    hipY = -34;
    lFoot = { x: 76, y: -8 };
    rFoot = { x: 98, y: -14 };
    fHand = { x: -64, y: -20 };
    bHand = { x: -82, y: -28 };
  } else if (s === 'victory') {
    const pulse = Math.sin(time * 5) * 4;
    hipY = -108;
    torsoLean = -0.06;
    lFoot = { x: -42, y: 0 };
    rFoot = { x: 44, y: 0 };
    fElbow = { x: 56, y: -204 + pulse };
    fHand = { x: 68, y: -268 + pulse };
    bElbow = { x: -58, y: -202 - pulse };
    bHand = { x: -68, y: -264 - pulse };
    fistGlow = true;
  }

  return {
    hipX, hipY, torsoLean, headOff, lFoot, rFoot, lKnee, rKnee,
    bElbow, bHand, fElbow, fHand, fistGlow, arcType, arcProgress, guardShield, bodyTilt,
  };
}

function drawRuka(ctx, fighter, time, pal) {
  const p = computeRukaPose(fighter, time);

  ctx.save();
  if (p.bodyTilt !== 0) {
    ctx.translate(0, -48);
    ctx.rotate(p.bodyTilt);
    ctx.translate(0, 48);
  }

  const hipX = p.hipX;
  const hipY = p.hipY;
  const shX = hipX + Math.sin(p.torsoLean) * 86;
  const shY = hipY - Math.cos(p.torsoLean) * 86;
  const headX = shX + Math.sin(p.torsoLean) * 28 + 6;
  const headY = shY - Math.cos(p.torsoLean) * 28;

  // Back arm
  drawLimb(ctx, shX - 24, shY + 8, p.bElbow.x, p.bElbow.y, 34, 30, pal.stoneDark, pal.ink);
  drawLimb(ctx, p.bElbow.x, p.bElbow.y, p.bHand.x, p.bHand.y, 32, 36, pal.stoneMid, pal.ink);
  drawStoneFist(ctx, p.bHand.x, p.bHand.y, 22, pal, p.fistGlow);

  // Back leg + grounded stone boot
  drawLimb(ctx, hipX - 18, hipY + 8, p.lKnee.x, p.lKnee.y, 38, 32, pal.stoneDark, pal.ink);
  drawLimb(ctx, p.lKnee.x, p.lKnee.y, p.lFoot.x, p.lFoot.y - 2, 32, 38, pal.stoneMid, pal.ink);

  // Heavy pelvis/belt plate
  ctx.beginPath();
  ctx.moveTo(hipX - 42, hipY - 12);
  ctx.lineTo(hipX + 42, hipY - 12);
  ctx.lineTo(hipX + 34, hipY + 20);
  ctx.lineTo(hipX - 34, hipY + 20);
  ctx.closePath();
  ctx.fillStyle = pal.stoneDark;
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = pal.ink;
  ctx.stroke();

  // Front leg + grounded stone boot
  drawLimb(ctx, hipX + 18, hipY + 8, p.rKnee.x, p.rKnee.y, 40, 34, pal.stoneMid, pal.ink);
  drawLimb(ctx, p.rKnee.x, p.rKnee.y, p.rFoot.x, p.rFoot.y - 2, 34, 42, pal.stoneLight, pal.ink);

  // Massive faceted basalt torso
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(p.torsoLean);
  ctx.beginPath();
  ctx.moveTo(-40, 0);
  ctx.lineTo(-62, -74);
  ctx.lineTo(-32, -100);
  ctx.lineTo(36, -100);
  ctx.lineTo(62, -72);
  ctx.lineTo(42, 0);
  ctx.closePath();
  const torsoGrad = ctx.createLinearGradient(-50, -100, 50, 0);
  torsoGrad.addColorStop(0, pal.stoneLight);
  torsoGrad.addColorStop(0.55, pal.stoneMid);
  torsoGrad.addColorStop(1, pal.stoneDark);
  ctx.fillStyle = torsoGrad;
  ctx.fill();
  ctx.lineWidth = 3.8;
  ctx.strokeStyle = pal.ink;
  ctx.stroke();

  // Molten magma core & glowing cracks on chest
  const corePulse = fighter.state === 'ko' ? 0.25 : 0.8 + Math.sin(time * 7) * 0.2;
  ctx.save();
  ctx.globalAlpha = corePulse;
  ctx.fillStyle = pal.coreMid;
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.lineTo(18, -56);
  ctx.lineTo(2, -32);
  ctx.lineTo(-16, -56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.coreBright;
  ctx.beginPath();
  ctx.moveTo(0, -70);
  ctx.lineTo(9, -56);
  ctx.lineTo(1, -42);
  ctx.lineTo(-8, -56);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = pal.coreMid;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-14, -56);
  ctx.lineTo(-42, -68);
  ctx.moveTo(16, -56);
  ctx.lineTo(46, -64);
  ctx.moveTo(2, -34);
  ctx.lineTo(18, -14);
  ctx.moveTo(-4, -36);
  ctx.lineTo(-24, -18);
  ctx.stroke();
  ctx.restore();

  // Rim highlight on top edge of shoulders
  ctx.strokeStyle = pal.armorRim;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-54, -74);
  ctx.lineTo(-30, -96);
  ctx.lineTo(34, -96);
  ctx.stroke();
  ctx.restore();

  // Massive jagged stone pauldrons
  for (const side of [-1, 1]) {
    const px = shX + side * 46;
    const py = shY - 4;
    ctx.beginPath();
    ctx.moveTo(px - 26, py + 12);
    ctx.lineTo(px - 18, py - 24);
    ctx.lineTo(px + side * 14, py - 30);
    ctx.lineTo(px + 28, py + 4);
    ctx.lineTo(px + 6, py + 24);
    ctx.closePath();
    ctx.fillStyle = side > 0 ? pal.stoneLight : pal.stoneMid;
    ctx.fill();
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = pal.ink;
    ctx.stroke();

    ctx.strokeStyle = pal.coreMid;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(px - 10, py - 8);
    ctx.lineTo(px + 12, py + 4);
    ctx.stroke();
  }

  // Horned basalt head + magma visor
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(p.torsoLean * 0.5);
  ctx.beginPath();
  ctx.moveTo(-24, 14);
  ctx.lineTo(-28, -18);
  ctx.lineTo(-8, -32);
  ctx.lineTo(18, -28);
  ctx.lineTo(28, -6);
  ctx.lineTo(20, 18);
  ctx.closePath();
  ctx.fillStyle = pal.stoneMid;
  ctx.fill();
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = pal.ink;
  ctx.stroke();

  // Crown ridge horn
  ctx.beginPath();
  ctx.moveTo(-14, -28);
  ctx.lineTo(-26, -48);
  ctx.lineTo(2, -30);
  ctx.closePath();
  ctx.fillStyle = pal.stoneLight;
  ctx.fill();
  ctx.stroke();

  // Glowing visor eye
  ctx.fillStyle = fighter.state === 'ko' ? '#4a2b25' : pal.eye;
  ctx.beginPath();
  ctx.moveTo(2, -10);
  ctx.lineTo(24, -12);
  ctx.lineTo(20, -2);
  ctx.lineTo(4, -3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Front arm & colossal fist
  drawLimb(ctx, shX + 34, shY + 8, p.fElbow.x, p.fElbow.y, 38, 34, pal.stoneMid, pal.ink);
  drawLimb(ctx, p.fElbow.x, p.fElbow.y, p.fHand.x, p.fHand.y, 36, 42, pal.stoneLight, pal.ink);
  drawStoneFist(ctx, p.fHand.x, p.fHand.y, 26, pal, p.fistGlow);

  // Move VFX arcs tied to fighter space
  if (p.arcType === 'heavy') {
    ctx.save();
    const grad = ctx.createLinearGradient(-10, -250, 210, -50);
    grad.addColorStop(0, 'rgba(255, 225, 105, 0.0)');
    grad.addColorStop(0.45, pal.coreMid);
    grad.addColorStop(0.85, pal.coreBright);
    grad.addColorStop(1, '#ffffff');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 32;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(38, -118, 168, -Math.PI * 0.78, -Math.PI * 0.04 + p.arcProgress * 0.32);
    ctx.stroke();

    ctx.strokeStyle = '#fff9d6';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(44, -118, 174, -Math.PI * 0.65, -Math.PI * 0.02 + p.arcProgress * 0.3);
    ctx.stroke();
    ctx.restore();
  } else if (p.arcType === 'heavyWindup') {
    const g = ctx.createRadialGradient(p.fHand.x, p.fHand.y, 8, p.fHand.x, p.fHand.y, 58);
    g.addColorStop(0, '#fff4b8');
    g.addColorStop(0.5, pal.coreMid);
    g.addColorStop(1, 'rgba(255, 110, 20, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.fHand.x, p.fHand.y, 58, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.arcType === 'sweep') {
    ctx.save();
    const sg = ctx.createLinearGradient(20, -20, 210, -24);
    sg.addColorStop(0, 'rgba(255, 120, 30, 0)');
    sg.addColorStop(0.5, pal.coreMid);
    sg.addColorStop(1, pal.coreBright);
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(28, -56);
    ctx.quadraticCurveTo(135, -62, 214, -22);
    ctx.quadraticCurveTo(140, 2, 34, -8);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#fff5cc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, -36);
    ctx.quadraticCurveTo(148, -42, 216, -20);
    ctx.stroke();
    ctx.restore();
  } else if (p.arcType === 'jab') {
    ctx.save();
    ctx.strokeStyle = pal.coreBright;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(78, -156);
    ctx.lineTo(164, -156);
    ctx.stroke();
    ctx.strokeStyle = pal.coreMid;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(64, -172);
    ctx.lineTo(148, -170);
    ctx.moveTo(68, -140);
    ctx.lineTo(146, -142);
    ctx.stroke();
    ctx.restore();
  } else if (p.arcType === 'boltCast') {
    const r = 24 + p.arcProgress * 32;
    ctx.strokeStyle = pal.coreBright;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(122, -144, r * 0.35, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Distinct readable guard barrier when blocking
  if (p.guardShield) {
    drawGuardBarrier(ctx, 84, -138, 90, fighter.blockFlash > 0, pal.coreBright, pal.accent);
  }

  // Victory magma triumph aura behind raised fists
  if (fighter.state === 'victory') {
    ctx.save();
    const vg = ctx.createRadialGradient(0, -160, 22, 0, -160, 155);
    vg.addColorStop(0, 'rgba(255, 224, 112, 0.28)');
    vg.addColorStop(0.55, 'rgba(255, 112, 30, 0.14)');
    vg.addColorStop(1, 'rgba(255, 112, 30, 0)');
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.arc(0, -160, 155, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function computeSeraPose(fighter, time) {
  const s = fighter.state;
  const phase = fighter.stateFrame;
  const spec = fighter.activeMove;
  const bounce = Math.sin(time * 6.8 + fighter.slot) * 5;

  let hipX = 0;
  let hipY = -98 + bounce * 0.55;
  let torsoLean = 0.14;
  let lFoot = { x: -30, y: 0 };
  let rFoot = { x: 34, y: 0 };
  let lKnee = { x: -16, y: -48 };
  let rKnee = { x: 26, y: -50 };
  let bElbow = { x: -30, y: -136 };
  let bHand = { x: -8, y: -120 };
  let fElbow = { x: 24, y: -140 };
  let fHand = { x: 58, y: -146 };
  let bladeGlow = false;
  let arcType = null;
  let arcProgress = 0;
  let guardShield = false;
  let bodyTilt = 0;
  let scarfSweep = -1;

  if (s === 'walk') {
    const stride = Math.sin(time * 13);
    hipY = -98 + Math.abs(stride) * -5;
    torsoLean = 0.24;
    lFoot = { x: -24 + stride * 34, y: Math.min(0, -stride * 12) };
    rFoot = { x: 24 - stride * 34, y: Math.min(0, stride * 12) };
    lKnee = { x: lFoot.x * 0.55 - 4, y: -50 };
    rKnee = { x: rFoot.x * 0.55 + 6, y: -50 };
    fHand = { x: 54 - stride * 18, y: -142 };
    bHand = { x: -26 + stride * 18, y: -126 };
    scarfSweep = -1.35;
  } else if (s === 'jump') {
    hipY = -106;
    torsoLean = 0.28;
    lFoot = { x: -36, y: -22 };
    rFoot = { x: 24, y: -44 };
    lKnee = { x: -12, y: -60 };
    rKnee = { x: 36, y: -74 };
    fHand = { x: 56, y: -158 };
    bHand = { x: -42, y: -150 };
    scarfSweep = -1.6;
  } else if (s === 'dash') {
    const forward = fighter.dashDir * fighter.facing > 0;
    torsoLean = forward ? 0.44 : -0.26;
    hipY = -88;
    lFoot = { x: -56, y: -10 };
    rFoot = { x: 36, y: -6 };
    fHand = { x: forward ? 72 : 34, y: -130 };
    bHand = { x: forward ? -58 : -10, y: -128 };
    bladeGlow = true;
    scarfSweep = forward ? -2.0 : 1.4;
  } else if (s === 'block') {
    hipY = -90;
    torsoLean = -0.16;
    lFoot = { x: -38, y: 0 };
    rFoot = { x: 30, y: 0 };
    bElbow = { x: 14, y: -124 };
    bHand = { x: 46, y: -162 };
    fElbow = { x: 28, y: -120 };
    fHand = { x: 52, y: -152 };
    guardShield = true;
  } else if (s === 'attack' && spec) {
    const start = spec.startup;
    const actEnd = start + spec.active;
    if (spec.id === 'jab') {
      if (phase < start) {
        torsoLean = 0.04;
        fHand = { x: 26, y: -146 };
      } else if (phase < actEnd + 3) {
        torsoLean = 0.34;
        hipX = 20;
        fElbow = { x: 60, y: -146 };
        fHand = { x: 126, y: -150 };
        bElbow = { x: -24, y: -136 };
        bHand = { x: -52, y: -122 };
        bladeGlow = true;
        arcType = 'jab';
        arcProgress = (phase - start) / Math.max(1, spec.active + 2);
      } else {
        torsoLean = 0.18;
        fHand = { x: 78, y: -146 };
      }
    } else if (spec.id === 'sweep') {
      hipY = -58;
      torsoLean = -0.34;
      if (phase < start) {
        lFoot = { x: -40, y: 0 };
        rFoot = { x: 8, y: -18 };
        bHand = { x: -48, y: -18 };
      } else if (phase < actEnd + 4) {
        hipX = 22;
        lFoot = { x: -48, y: 0 };
        lKnee = { x: -34, y: -32 };
        rKnee = { x: 78, y: -28 };
        rFoot = { x: 158, y: -12 };
        bElbow = { x: -46, y: -62 };
        bHand = { x: -62, y: -10 };
        fHand = { x: -22, y: -116 };
        bladeGlow = true;
        arcType = 'sweep';
        arcProgress = Math.min(1, (phase - start) / Math.max(1, spec.active + 2));
      } else {
        hipY = -74;
        rFoot = { x: 84, y: -4 };
      }
    } else if (spec.id === 'heavy') {
      if (phase < start) {
        const t = phase / Math.max(1, start);
        hipY = -108 - t * 14;
        torsoLean = -0.22 * t;
        fElbow = { x: 8, y: -198 - t * 22 };
        fHand = { x: -16, y: -246 - t * 26 };
        bHand = { x: -38, y: -154 };
        bladeGlow = true;
        arcType = 'heavyWindup';
        arcProgress = t;
      } else if (phase < actEnd + 5) {
        const t = Math.min(1, (phase - start) / Math.max(1, spec.active + 3));
        hipX = 28;
        hipY = -88;
        torsoLean = 0.44;
        fElbow = { x: 82, y: -146 + t * 44 };
        fHand = { x: 158, y: -130 + t * 66 };
        bHand = { x: -48, y: -146 };
        bladeGlow = true;
        arcType = 'heavy';
        arcProgress = t;
      } else {
        hipX = 14;
        torsoLean = 0.24;
        fHand = { x: 96, y: -96 };
      }
    } else if (spec.id === 'bolt') {
      if (phase < start) {
        torsoLean = -0.24;
        fHand = { x: -12, y: -138 };
        bHand = { x: -24, y: -132 };
        bladeGlow = true;
      } else {
        torsoLean = 0.3;
        hipX = -14;
        lFoot = { x: -48, y: 0 };
        rFoot = { x: 42, y: 0 };
        fElbow = { x: 56, y: -144 };
        fHand = { x: 118, y: -144 };
        bElbow = { x: 46, y: -132 };
        bHand = { x: 102, y: -136 };
        bladeGlow = true;
        arcType = 'boltCast';
        arcProgress = Math.min(1, (phase - start) / 10);
        scarfSweep = -1.9;
      }
    }
  } else if (s === 'hit') {
    torsoLean = -0.34;
    hipX = -14;
    fHand = { x: 34, y: -186 };
    bHand = { x: -58, y: -164 };
  } else if (s === 'knockdown') {
    const air = fighter.y < 588 || phase < 14;
    if (air) {
      bodyTilt = -1.08;
      hipY = -86;
      lFoot = { x: 64, y: -42 };
      rFoot = { x: 88, y: -74 };
      lKnee = { x: 32, y: -64 };
      rKnee = { x: 52, y: -76 };
      fHand = { x: -34, y: -144 };
      bHand = { x: -64, y: -120 };
      scarfSweep = -2.1;
    } else {
      bodyTilt = -1.52;
      hipY = -28;
      lFoot = { x: 64, y: -8 };
      rFoot = { x: 86, y: -14 };
      fHand = { x: -54, y: -16 };
      bHand = { x: -74, y: -24 };
      scarfSweep = -0.5;
    }
  } else if (s === 'ko') {
    bodyTilt = -1.56;
    hipY = -26;
    lFoot = { x: 68, y: -6 };
    rFoot = { x: 90, y: -10 };
    fHand = { x: -58, y: -14 };
    bHand = { x: -78, y: -20 };
    scarfSweep = -0.4;
  } else if (s === 'victory') {
    const wave = Math.sin(time * 5.2) * 4;
    hipY = -102;
    torsoLean = -0.05;
    lFoot = { x: -24, y: 0 };
    rFoot = { x: 28, y: 0 };
    fElbow = { x: 40, y: -186 + wave };
    fHand = { x: 62, y: -242 + wave };
    bElbow = { x: -36, y: -136 };
    bHand = { x: -24, y: -112 };
    bladeGlow = true;
    scarfSweep = -1.7;
  }

  return {
    hipX, hipY, torsoLean, lFoot, rFoot, lKnee, rKnee,
    bElbow, bHand, fElbow, fHand, bladeGlow, arcType, arcProgress, guardShield, bodyTilt, scarfSweep,
  };
}

function drawSeraScarf(ctx, anchorX, anchorY, sweep, time, pal) {
  ctx.save();
  const wag1 = Math.sin(time * 10) * 14;
  const wag2 = Math.cos(time * 8.5 + 0.9) * 18;
  const dir = sweep;

  // Main flowing ribbon
  ctx.beginPath();
  ctx.moveTo(anchorX, anchorY - 5);
  ctx.bezierCurveTo(
    anchorX + dir * 48, anchorY - 14 + wag1,
    anchorX + dir * 96, anchorY + 12 + wag2,
    anchorX + dir * 144, anchorY - 6 + wag1 * 0.8
  );
  ctx.lineTo(anchorX + dir * 130, anchorY + 16 + wag1 * 0.7);
  ctx.bezierCurveTo(
    anchorX + dir * 88, anchorY + 28 + wag2,
    anchorX + dir * 42, anchorY + 6 + wag1,
    anchorX, anchorY + 10
  );
  ctx.closePath();
  ctx.fillStyle = pal.scarfMain;
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = pal.ink;
  ctx.stroke();

  // Bright highlight ribbon stripe
  ctx.strokeStyle = pal.scarfHighlight;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(anchorX + dir * 8, anchorY + 1);
  ctx.bezierCurveTo(
    anchorX + dir * 48, anchorY - 4 + wag1,
    anchorX + dir * 92, anchorY + 18 + wag2,
    anchorX + dir * 134, anchorY + 4 + wag1 * 0.75
  );
  ctx.stroke();

  // Second trailing tail
  ctx.beginPath();
  ctx.moveTo(anchorX - 2, anchorY + 4);
  ctx.quadraticCurveTo(
    anchorX + dir * 56, anchorY + 36 - wag1 * 0.6,
    anchorX + dir * 102, anchorY + 28 + wag2 * 0.7
  );
  ctx.lineTo(anchorX + dir * 92, anchorY + 42 + wag2 * 0.6);
  ctx.quadraticCurveTo(
    anchorX + dir * 46, anchorY + 46 - wag1 * 0.5,
    anchorX - 4, anchorY + 14
  );
  ctx.closePath();
  ctx.fillStyle = pal.tealDark;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = pal.ink;
  ctx.stroke();
  ctx.restore();
}

function drawSeraKnockdownOrKo(ctx, fighter, time, pal) {
  const isAirborne = fighter.state === 'knockdown' && (fighter.y < 584 || fighter.stateFrame < 14);
  ctx.save();

  if (isAirborne) {
    // Dynamic mid-air tumble launched backward from a sweep kick (legs kicked up forward, head back)
    const cx = 0;
    const cy = -58;
    // Flowing wind scarf trailing gracefully backward-upward (away from opponent)
    drawSeraScarf(ctx, -38, cy - 22, -1.05, time + 0.6, pal);

    // Back leg kicked upward
    drawLimb(ctx, 10, cy + 4, 48, cy - 22, 20, 16, pal.suitDark, pal.ink, 2.8);
    drawLimb(ctx, 48, cy - 22, 86, cy - 46, 16, 14, pal.tunicShade, pal.ink, 2.8);

    // Front leg kicked higher
    drawLimb(ctx, 18, cy - 4, 58, cy - 38, 21, 16, pal.suitDark, pal.ink, 2.8);
    drawLimb(ctx, 58, cy - 38, 92, cy - 72, 16, 14, pal.tunicWhite, pal.ink, 2.8);

    // Tilted torso
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.92);
    ctx.beginPath();
    ctx.moveTo(-18, 22);
    ctx.lineTo(-26, -48);
    ctx.lineTo(0, -56);
    ctx.lineTo(25, -46);
    ctx.lineTo(18, 22);
    ctx.closePath();
    ctx.fillStyle = pal.tunicWhite;
    ctx.fill();
    ctx.lineWidth = 3.1;
    ctx.strokeStyle = pal.ink;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-22, -34);
    ctx.lineTo(20, 4);
    ctx.lineTo(16, 20);
    ctx.lineTo(-20, -14);
    ctx.closePath();
    ctx.fillStyle = pal.tealMid;
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.goldTrim;
    ctx.fillRect(-18, 12, 36, 8);
    ctx.strokeRect(-18, 12, 36, 8);
    ctx.restore();

    // Flailing arms
    drawLimb(ctx, -28, cy - 26, -12, cy - 68, 16, 14, pal.tunicWhite, pal.ink, 2.8);
    drawLimb(ctx, -12, cy - 68, 14, cy - 92, 14, 12, pal.tealMid, pal.ink, 2.8);
    drawLimb(ctx, -34, cy - 18, -68, cy - 42, 15, 13, pal.suitDark, pal.ink, 2.8);

    // Head snapping backward
    ctx.save();
    ctx.translate(-52, cy - 38);
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fillStyle = pal.tunicWhite;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = pal.ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-17, -6);
    ctx.lineTo(17, -9);
    ctx.lineTo(16, 1);
    ctx.lineTo(-17, 2);
    ctx.closePath();
    ctx.fillStyle = pal.tealMid;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    // Grounded flat defeated KO pose stretched cleanly along the stone cliff floor
    // Scarf draped flat behind head on the floor
    ctx.beginPath();
    ctx.moveTo(-58, -14);
    ctx.quadraticCurveTo(-102, -20, -138, -6);
    ctx.lineTo(-132, 4);
    ctx.quadraticCurveTo(-96, -4, -56, -4);
    ctx.closePath();
    ctx.fillStyle = pal.scarfMain;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = pal.ink;
    ctx.stroke();

    // Legs stretched flat along ground (+x toward opponent)
    drawLimb(ctx, 8, -14, 54, -18, 20, 16, pal.suitDark, pal.ink, 2.8);
    drawLimb(ctx, 54, -18, 98, -10, 16, 14, pal.tunicShade, pal.ink, 2.8);
    drawLimb(ctx, 14, -18, 60, -10, 21, 16, pal.suitDark, pal.ink, 2.8);
    drawLimb(ctx, 60, -10, 108, -6, 16, 14, pal.tunicWhite, pal.ink, 2.8);

    // Torso lying horizontally on back
    ctx.beginPath();
    ctx.moveTo(-56, -24);
    ctx.lineTo(16, -28);
    ctx.lineTo(18, -4);
    ctx.lineTo(-56, -4);
    ctx.closePath();
    ctx.fillStyle = pal.tunicWhite;
    ctx.fill();
    ctx.lineWidth = 3.1;
    ctx.strokeStyle = pal.ink;
    ctx.stroke();

    // Teal sash & gold trim belt across downed torso
    ctx.beginPath();
    ctx.moveTo(-42, -24);
    ctx.lineTo(-4, -5);
    ctx.lineTo(8, -5);
    ctx.lineTo(-26, -24);
    ctx.closePath();
    ctx.fillStyle = pal.tealMid;
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.goldTrim;
    ctx.fillRect(6, -27, 9, 22);
    ctx.strokeRect(6, -27, 9, 22);

    // Limp arm resting along ground
    drawLimb(ctx, -38, -18, -8, -8, 15, 13, pal.tunicWhite, pal.ink, 2.6);
    drawLimb(ctx, -8, -8, 28, -5, 13, 12, pal.tealMid, pal.ink, 2.6);

    // Head resting back on stone floor
    ctx.save();
    ctx.translate(-74, -17);
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fillStyle = pal.tunicWhite;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = pal.ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-16, -9);
    ctx.lineTo(16, -9);
    ctx.lineTo(16, -1);
    ctx.lineTo(-16, -1);
    ctx.closePath();
    ctx.fillStyle = pal.tealMid;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawSera(ctx, fighter, time, pal) {
  if (fighter.state === 'knockdown' || fighter.state === 'ko') {
    drawSeraKnockdownOrKo(ctx, fighter, time, pal);
    return;
  }

  const p = computeSeraPose(fighter, time);

  ctx.save();
  if (p.bodyTilt !== 0) {
    ctx.translate(0, -44);
    ctx.rotate(p.bodyTilt);
    ctx.translate(0, 44);
  }

  const hipX = p.hipX;
  const hipY = p.hipY;
  const shX = hipX + Math.sin(p.torsoLean) * 74;
  const shY = hipY - Math.cos(p.torsoLean) * 74;
  const headX = shX + Math.sin(p.torsoLean) * 26 + 4;
  const headY = shY - Math.cos(p.torsoLean) * 26;

  // Flowing twin wind scarf (behind torso)
  drawSeraScarf(ctx, shX - 6, shY + 4, p.scarfSweep, time, pal);

  // Back arm
  drawLimb(ctx, shX - 10, shY + 8, p.bElbow.x, p.bElbow.y, 17, 14, pal.suitDark, pal.ink, 2.8);
  drawLimb(ctx, p.bElbow.x, p.bElbow.y, p.bHand.x, p.bHand.y, 15, 13, pal.tealDark, pal.ink, 2.8);

  // Back leg
  drawLimb(ctx, hipX - 10, hipY + 4, p.lKnee.x, p.lKnee.y, 22, 17, pal.suitDark, pal.ink, 2.8);
  drawLimb(ctx, p.lKnee.x, p.lKnee.y, p.lFoot.x, p.lFoot.y - 2, 17, 15, pal.tunicShade, pal.ink, 2.8);

  // Front leg
  drawLimb(ctx, hipX + 10, hipY + 4, p.rKnee.x, p.rKnee.y, 22, 17, pal.suitDark, pal.ink, 2.8);
  drawLimb(ctx, p.rKnee.x, p.rKnee.y, p.rFoot.x, p.rFoot.y - 2, 17, 16, pal.tunicWhite, pal.ink, 2.8);

  // Sleek duelist torso & coat-tails
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(p.torsoLean);

  // Flowing white coat-tail
  ctx.beginPath();
  ctx.moveTo(-18, -4);
  ctx.lineTo(-34, 42);
  ctx.lineTo(-6, 32);
  ctx.lineTo(14, 38);
  ctx.lineTo(22, -4);
  ctx.closePath();
  ctx.fillStyle = pal.tunicShade;
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = pal.ink;
  ctx.stroke();

  // Tapered athletic tunic
  ctx.beginPath();
  ctx.moveTo(-19, 2);
  ctx.lineTo(-27, -72);
  ctx.lineTo(0, -80);
  ctx.lineTo(27, -70);
  ctx.lineTo(20, 2);
  ctx.closePath();
  const tg = ctx.createLinearGradient(-26, -78, 26, 4);
  tg.addColorStop(0, pal.tunicWhite);
  tg.addColorStop(0.65, pal.tunicWhite);
  tg.addColorStop(1, pal.tunicShade);
  ctx.fillStyle = tg;
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = pal.ink;
  ctx.stroke();

  // Teal diagonal sash + gold waist clasp
  ctx.beginPath();
  ctx.moveTo(-24, -56);
  ctx.lineTo(22, -16);
  ctx.lineTo(18, 2);
  ctx.lineTo(-22, -32);
  ctx.closePath();
  ctx.fillStyle = pal.tealMid;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = pal.ink;
  ctx.stroke();

  ctx.fillStyle = pal.goldTrim;
  ctx.fillRect(-19, -8, 38, 9);
  ctx.strokeRect(-19, -8, 38, 9);
  ctx.restore();

  // Scarf collar wrap
  ctx.beginPath();
  ctx.ellipse(shX + 2, shY + 2, 24, 11, p.torsoLean, 0, Math.PI * 2);
  ctx.fillStyle = pal.scarfMain;
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = pal.ink;
  ctx.stroke();

  // Sleek aerodynamic head + wind-crest visor
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(p.torsoLean * 0.4);
  // Swept hair silhouette
  ctx.beginPath();
  ctx.moveTo(-18, -14);
  ctx.lineTo(-42, -24);
  ctx.lineTo(-24, -4);
  ctx.lineTo(-34, 6);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.fillStyle = pal.suitDark;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = pal.ink;
  ctx.stroke();

  // Head
  ctx.beginPath();
  ctx.arc(0, -4, 19, 0, Math.PI * 2);
  ctx.fillStyle = pal.tunicWhite;
  ctx.fill();
  ctx.lineWidth = 3.0;
  ctx.strokeStyle = pal.ink;
  ctx.stroke();

  // Teal headband + luminous eye
  ctx.beginPath();
  ctx.moveTo(-18, -12);
  ctx.lineTo(18, -14);
  ctx.lineTo(18, -5);
  ctx.lineTo(-18, -4);
  ctx.closePath();
  ctx.fillStyle = pal.tealMid;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = fighter.state === 'ko' ? '#365259' : pal.eye;
  ctx.beginPath();
  ctx.moveTo(4, -3);
  ctx.lineTo(18, -4);
  ctx.lineTo(15, 3);
  ctx.lineTo(5, 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Front arm + luminous crescent wind-blade gauntlet
  drawLimb(ctx, shX + 12, shY + 8, p.fElbow.x, p.fElbow.y, 18, 15, pal.tunicWhite, pal.ink, 2.8);
  drawLimb(ctx, p.fElbow.x, p.fElbow.y, p.fHand.x, p.fHand.y, 16, 14, pal.tealMid, pal.ink, 2.8);

  // Wind gauntlet glow
  ctx.save();
  ctx.translate(p.fHand.x, p.fHand.y);
  if (p.bladeGlow) {
    const bg = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.5, pal.tealBright);
    bg.addColorStop(1, 'rgba(56, 240, 228, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-6, -10);
  ctx.lineTo(22, -4);
  ctx.lineTo(10, 12);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fillStyle = pal.tealBright;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = pal.ink;
  ctx.stroke();
  ctx.restore();

  // Move VFX arcs for SERA
  if (p.arcType === 'jab') {
    ctx.save();
    const jg = ctx.createLinearGradient(56, -150, 170, -150);
    jg.addColorStop(0, 'rgba(114, 255, 242, 0)');
    jg.addColorStop(0.55, pal.tealBright);
    jg.addColorStop(1, '#ffffff');
    ctx.fillStyle = jg;
    ctx.beginPath();
    ctx.moveTo(58, -166);
    ctx.lineTo(172, -150);
    ctx.lineTo(58, -134);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(74, -150);
    ctx.lineTo(176, -150);
    ctx.stroke();
    ctx.restore();
  } else if (p.arcType === 'sweep') {
    ctx.save();
    const sg = ctx.createLinearGradient(20, -18, 195, -18);
    sg.addColorStop(0, 'rgba(34, 211, 216, 0)');
    sg.addColorStop(0.5, pal.tealMid);
    sg.addColorStop(1, pal.tealBright);
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(22, -44);
    ctx.quadraticCurveTo(118, -50, 194, -18);
    ctx.quadraticCurveTo(120, 4, 26, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (p.arcType === 'heavy') {
    ctx.save();
    ctx.strokeStyle = pal.tealBright;
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(36, -116, 134, -Math.PI * 0.72, -Math.PI * 0.02 + p.arcProgress * 0.25);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(40, -116, 138, -Math.PI * 0.62, -Math.PI * 0.02 + p.arcProgress * 0.25);
    ctx.stroke();
    ctx.restore();
  } else if (p.arcType === 'heavyWindup') {
    const g = ctx.createRadialGradient(p.fHand.x, p.fHand.y, 4, p.fHand.x, p.fHand.y, 42);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, pal.tealBright);
    g.addColorStop(1, 'rgba(56, 240, 228, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.fHand.x, p.fHand.y, 42, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.arcType === 'boltCast') {
    const r = 20 + p.arcProgress * 34;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(122, -142, r * 0.34, r, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = pal.tealBright;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(144, -142, r * 0.24, r * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (p.guardShield) {
    drawGuardBarrier(ctx, 64, -132, 74, fighter.blockFlash > 0, '#e8ffff', pal.tealBright);
  }

  ctx.restore();
}

function drawGuardBarrier(ctx, x, y, radius, impacted, coreColor, edgeColor) {
  ctx.save();
  ctx.translate(x, y);
  const alpha = impacted ? 0.96 : 0.52;
  const grad = ctx.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius);
  grad.addColorStop(0, impacted ? 'rgba(255, 255, 255, 0.72)' : 'rgba(130, 235, 255, 0.28)');
  grad.addColorStop(0.65, impacted ? 'rgba(92, 235, 255, 0.48)' : 'rgba(92, 220, 255, 0.16)');
  grad.addColorStop(1, 'rgba(92, 220, 255, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, -Math.PI * 0.56, Math.PI * 0.56);
  ctx.fill();

  // Translucent faceted energy shield polygon
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = impacted ? coreColor : edgeColor;
  ctx.lineWidth = impacted ? 7.5 : 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-10, 0, radius * 0.88, -Math.PI * 0.46, Math.PI * 0.46);
  ctx.stroke();

  // Inner hex ribs for crisp sci-fi/arcane guard readability
  ctx.strokeStyle = impacted ? 'rgba(255, 245, 200, 0.7)' : 'rgba(120, 245, 255, 0.4)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(-16, 0, radius * 0.66, -Math.PI * 0.38, Math.PI * 0.38);
  ctx.stroke();

  if (impacted) {
    ctx.strokeStyle = '#ffd559';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(-2, 0, radius * 1.04, -Math.PI * 0.38, Math.PI * 0.38);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFighterSprite(ctx, fighter, time, alphaOverride = 1) {
  const pal = getFighterPalette(fighter);
  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.scale(fighter.facing, 1);

  if (alphaOverride < 1) {
    ctx.globalAlpha = alphaOverride;
  } else if (fighter.invulnFrames > 0 && Math.floor(fighter.invulnFrames / 3) % 2 === 0) {
    ctx.globalAlpha = 0.72;
  }

  // Clean hardware-accelerated brightness pulse on hit (no rectangular artifacts!)
  if (fighter.hitFlash > 0 && alphaOverride === 1) {
    const boost = 1 + Math.min(0.42, fighter.hitFlash * 0.08);
    ctx.filter = `brightness(${boost.toFixed(2)})`;
  }

  if (fighter.fighterId === 'ruka') {
    drawRuka(ctx, fighter, time, pal);
  } else {
    drawSera(ctx, fighter, time, pal);
  }

  ctx.restore();
}
