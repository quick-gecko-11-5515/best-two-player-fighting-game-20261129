// Procedural renderers for all 3 arenas in ECHO ARENA v2:
// 1. Echo Cliffs (twilight cliffside with crescent moon, braziers & crowd silhouettes)
// 2. Ember Foundry (molten forge with lava grates, rotating gears, pipes & rising embers)
// 3. Frostspire Garden (moonlit snowy sanctuary with ice lanterns, snow pines & falling snowflakes)

import { FLOOR_Y, GAME_HEIGHT, GAME_WIDTH } from './config.js';

export const STAGE_ORDER = ['echoCliffs', 'emberFoundry', 'frostspireGarden'];

export const STAGES = {
  echoCliffs: {
    id: 'echoCliffs',
    name: 'Echo Cliffs',
    subtitle: 'Twilight Ridge Sanctuary',
    accent: '#ff9447',
    floorGlow: '#ff7d38',
    ambientKind: 'torchEmbers',
  },
  emberFoundry: {
    id: 'emberFoundry',
    name: 'Ember Foundry',
    subtitle: 'Molten Iron Crucible',
    accent: '#ff5226',
    floorGlow: '#ff6629',
    ambientKind: 'forgeSparks',
  },
  frostspireGarden: {
    id: 'frostspireGarden',
    name: 'Frostspire Garden',
    subtitle: 'Moonlit Glacial Terrace',
    accent: '#6be3ff',
    floorGlow: '#78e6ff',
    ambientKind: 'snowfall',
  },
};

export function getStageDef(stageId) {
  return STAGES[stageId] || STAGES.echoCliffs;
}

function drawGear(ctx, cx, cy, outerR, teeth, angle, fill, stroke) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.beginPath();
  const innerR = outerR * 0.78;
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (teeth * 2)) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = stroke;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, outerR * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = '#1b0d0b';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawEchoCliffs(ctx, time, w, h, floorY) {
  // Twilight sky gradient (deep indigo -> warm plum -> amber horizon)
  const sky = ctx.createLinearGradient(0, 0, 0, floorY);
  sky.addColorStop(0, '#120e28');
  sky.addColorStop(0.45, '#2b1847');
  sky.addColorStop(0.78, '#662b4b');
  sky.addColorStop(1, '#b54d38');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, floorY);

  // Crisp stars in upper sky
  ctx.fillStyle = 'rgba(255, 240, 210, 0.72)';
  for (let i = 0; i < 36; i++) {
    const sx = ((i * 197 + 43) % w);
    const sy = ((i * 89 + 21) % Math.floor(floorY * 0.48));
    const twinkle = 0.55 + 0.45 * Math.sin(time * 2.4 + i);
    ctx.globalAlpha = twinkle * 0.75;
    ctx.fillRect(sx, sy, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
  }
  ctx.globalAlpha = 1;

  // Glowing crescent moon (true vector crescent so sky/banners never show cutout artifacts)
  const moonX = w * 0.78;
  const moonY = floorY * 0.29;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 16, moonX, moonY, 138);
  moonGlow.addColorStop(0, 'rgba(255, 224, 170, 0.36)');
  moonGlow.addColorStop(1, 'rgba(255, 224, 170, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 138, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(moonX, moonY);
  ctx.fillStyle = '#fff2cf';
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0.38 * Math.PI, 1.62 * Math.PI, false);
  ctx.quadraticCurveTo(-18, 0, Math.cos(0.38 * Math.PI) * 44, Math.sin(0.38 * Math.PI) * 44);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Layered distant cliffs
  ctx.fillStyle = '#251536';
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(0, floorY - 210);
  ctx.lineTo(150, floorY - 270);
  ctx.lineTo(310, floorY - 190);
  ctx.lineTo(480, floorY - 245);
  ctx.lineTo(660, floorY - 170);
  ctx.lineTo(860, floorY - 260);
  ctx.lineTo(1080, floorY - 205);
  ctx.lineTo(w, floorY - 255);
  ctx.lineTo(w, floorY);
  ctx.closePath();
  ctx.fill();

  // Midground monolith arches & ridge
  ctx.fillStyle = '#181026';
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(0, floorY - 140);
  ctx.lineTo(190, floorY - 115);
  ctx.lineTo(390, floorY - 155);
  ctx.lineTo(640, floorY - 102);
  ctx.lineTo(900, floorY - 148);
  ctx.lineTo(1120, floorY - 118);
  ctx.lineTo(w, floorY - 150);
  ctx.lineTo(w, floorY);
  ctx.closePath();
  ctx.fill();

  // Distant cheering crowd silhouettes along the low cliff wall
  ctx.fillStyle = '#100a1a';
  ctx.fillRect(0, floorY - 46, w, 46);
  for (let i = 0; i < 42; i++) {
    const cx = 32 + i * 30;
    if (Math.abs(cx - 210) < 42 || Math.abs(cx - (w - 210)) < 42) continue;
    const bob = Math.sin(time * 4.5 + i * 1.1) * 3.5;
    const hPerson = 24 + (i % 4) * 5;
    ctx.beginPath();
    ctx.arc(cx, floorY - 48 - hPerson + bob, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 8, floorY - 44 - hPerson + bob, 16, hPerson + 6);
  }

  // Twin burning bronze braziers
  const torchPositions = [210, w - 210];
  for (const tx of torchPositions) {
    // Pillar
    ctx.fillStyle = '#2d233a';
    ctx.fillRect(tx - 16, floorY - 148, 32, 148);
    ctx.fillStyle = '#473654';
    ctx.fillRect(tx - 24, floorY - 156, 48, 16);
    ctx.fillStyle = '#1e1629';
    ctx.fillRect(tx - 22, floorY - 22, 44, 22);

    // Flame glow
    const flicker = Math.sin(time * 13 + tx) * 6;
    const glow = ctx.createRadialGradient(tx, floorY - 172, 6, tx, floorY - 172, 92 + flicker);
    glow.addColorStop(0, 'rgba(255, 190, 70, 0.7)');
    glow.addColorStop(0.5, 'rgba(255, 102, 36, 0.28)');
    glow.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(tx, floorY - 172, 92 + flicker, 0, Math.PI * 2);
    ctx.fill();

    // Flame tongues
    ctx.fillStyle = '#ff6b1f';
    ctx.beginPath();
    ctx.moveTo(tx - 18, floorY - 156);
    ctx.quadraticCurveTo(tx - 8 + flicker * 0.4, floorY - 208, tx + flicker * 0.3, floorY - 222);
    ctx.quadraticCurveTo(tx + 16, floorY - 196, tx + 18, floorY - 156);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffe078';
    ctx.beginPath();
    ctx.moveTo(tx - 9, floorY - 156);
    ctx.quadraticCurveTo(tx + flicker * 0.2, floorY - 194, tx + 9, floorY - 156);
    ctx.closePath();
    ctx.fill();
  }

  // Carved stone arena floor
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
  floorGrad.addColorStop(0, '#382d46');
  floorGrad.addColorStop(0.18, '#261e33');
  floorGrad.addColorStop(1, '#140f1d');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, w, h - floorY);

  // Floor rim highlight & stone slabs
  ctx.fillStyle = '#ff994d';
  ctx.fillRect(0, floorY, w, 4);
  ctx.strokeStyle = 'rgba(255, 196, 138, 0.16)';
  ctx.lineWidth = 2;
  for (let x = 80; x < w; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, floorY + 4);
    ctx.lineTo(x + (x - w * 0.5) * 0.25, h);
    ctx.stroke();
  }

  // Rising torch embers
  for (let i = 0; i < 24; i++) {
    const baseTx = torchPositions[i % 2];
    const cycle = (time * 0.7 + i * 0.17) % 1;
    const ex = baseTx + Math.sin(time * 3 + i * 2.1) * 34 + (i % 5 - 2) * 8;
    const ey = floorY - 170 - cycle * 210;
    ctx.fillStyle = i % 2 === 0 ? '#ffcc54' : '#ff6f2c';
    ctx.globalAlpha = (1 - cycle) * 0.85;
    ctx.fillRect(ex, ey, 3.5, 3.5);
  }
  ctx.globalAlpha = 1;
}

function drawEmberFoundry(ctx, time, w, h, floorY) {
  // Deep industrial molten forge backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, floorY);
  bg.addColorStop(0, '#140808');
  bg.addColorStop(0.45, '#2b0e0a');
  bg.addColorStop(0.85, '#591a0d');
  bg.addColorStop(1, '#8c2c0e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, floorY);

  // Glowing molten furnace arches in the back wall
  const arches = [220, 640, 1060];
  for (const ax of arches) {
    const pulse = 0.85 + 0.15 * Math.sin(time * 4 + ax * 0.01);
    const lavaGlow = ctx.createRadialGradient(ax, floorY - 140, 20, ax, floorY - 140, 190);
    lavaGlow.addColorStop(0, `rgba(255, 165, 50, ${0.42 * pulse})`);
    lavaGlow.addColorStop(0.55, `rgba(220, 58, 18, ${0.22 * pulse})`);
    lavaGlow.addColorStop(1, 'rgba(120, 20, 8, 0)');
    ctx.fillStyle = lavaGlow;
    ctx.beginPath();
    ctx.arc(ax, floorY - 140, 190, 0, Math.PI * 2);
    ctx.fill();

    // Furnace opening with molten grate
    ctx.fillStyle = '#ff6a1a';
    ctx.beginPath();
    ctx.arc(ax, floorY - 180, 74, Math.PI, 0);
    ctx.lineTo(ax + 74, floorY - 30);
    ctx.lineTo(ax - 74, floorY - 30);
    ctx.closePath();
    ctx.fill();

    // Inner bright molten stream
    const moltenGrad = ctx.createLinearGradient(0, floorY - 250, 0, floorY - 30);
    moltenGrad.addColorStop(0, '#ffd452');
    moltenGrad.addColorStop(0.5, '#ff7b1c');
    moltenGrad.addColorStop(1, '#b8250a');
    ctx.fillStyle = moltenGrad;
    ctx.fillRect(ax - 44, floorY - 235, 88, 205);

    // Iron furnace bars
    ctx.fillStyle = '#1f1212';
    for (let bx = -52; bx <= 52; bx += 26) {
      ctx.fillRect(ax + bx - 5, floorY - 255, 10, 230);
    }
    ctx.fillRect(ax - 80, floorY - 160, 160, 12);
    ctx.fillRect(ax - 80, floorY - 95, 160, 12);
  }

  // Rotating iron & brass gears in midground
  drawGear(ctx, 130, 230, 84, 10, time * 0.45, '#2b1b19', '#613c2a');
  drawGear(ctx, 245, 315, 52, 8, -time * 0.72, '#36221c', '#7a4d32');
  drawGear(ctx, 1140, 220, 90, 12, -time * 0.38, '#2b1b19', '#613c2a');
  drawGear(ctx, 1020, 318, 54, 8, time * 0.65, '#36221c', '#7a4d32');

  // Heavy industrial steel beams, hanging chains & pipes
  ctx.fillStyle = '#1d1416';
  ctx.fillRect(0, 76, w, 26);
  ctx.fillRect(0, 108, w, 12);

  // Hanging forged chains
  ctx.strokeStyle = '#4a3129';
  ctx.lineWidth = 4;
  for (const cx of [315, 535, 745, 965]) {
    const chainLen = cx === 535 || cx === 745 ? 165 : 225;
    for (let cy = 112; cy < 112 + chainLen; cy += 18) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 5, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  for (const px of [68, 430, 850, 1212]) {
    ctx.fillStyle = '#261a1c';
    ctx.fillRect(px - 22, 0, 44, floorY);
    ctx.fillStyle = '#3d2a28';
    ctx.fillRect(px - 22, 0, 7, floorY);
    // Rivets
    ctx.fillStyle = '#694a3c';
    for (let ry = 130; ry < floorY - 20; ry += 52) {
      ctx.beginPath();
      ctx.arc(px - 10, ry, 3.5, 0, Math.PI * 2);
      ctx.arc(px + 10, ry, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle dark atmospheric veil behind fighters so silhouettes stay razor-clear
  const combatBand = ctx.createLinearGradient(0, floorY - 240, 0, floorY);
  combatBand.addColorStop(0, 'rgba(18, 9, 10, 0.15)');
  combatBand.addColorStop(1, 'rgba(18, 9, 10, 0.62)');
  ctx.fillStyle = combatBand;
  ctx.fillRect(0, floorY - 240, w, 240);

  // Forged steel plate floor
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
  floorGrad.addColorStop(0, '#36292c');
  floorGrad.addColorStop(0.22, '#221a1d');
  floorGrad.addColorStop(1, '#120d10');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, w, h - floorY);

  // Hot metal floor trim & bolted deck lines
  ctx.fillStyle = '#ff6a26';
  ctx.fillRect(0, floorY, w, 4);
  ctx.fillStyle = '#ffbe4d';
  for (let x = 40; x < w; x += 90) {
    ctx.fillRect(x, floorY + 8, 36, 4);
  }
  ctx.strokeStyle = 'rgba(255, 130, 66, 0.18)';
  ctx.lineWidth = 2;
  for (let x = 100; x < w; x += 140) {
    ctx.beginPath();
    ctx.moveTo(x, floorY + 4);
    ctx.lineTo(x + (x - w * 0.5) * 0.28, h);
    ctx.stroke();
  }

  // Drifting forge sparks
  for (let i = 0; i < 42; i++) {
    const cycle = (time * (0.45 + (i % 4) * 0.12) + i * 0.11) % 1;
    const sx = ((i * 173) % w) + Math.sin(time * 2.8 + i) * 32;
    const sy = floorY - cycle * (floorY - 60);
    ctx.fillStyle = i % 3 === 0 ? '#fff0a0' : '#ff7b24';
    ctx.globalAlpha = (1 - cycle) * 0.9;
    ctx.fillRect(sx, sy, i % 3 === 0 ? 4 : 3, 3);
  }
  ctx.globalAlpha = 1;
}

function drawFrostspireGarden(ctx, time, w, h, floorY) {
  // Cold glacial moonlit sky
  const sky = ctx.createLinearGradient(0, 0, 0, floorY);
  sky.addColorStop(0, '#071329');
  sky.addColorStop(0.5, '#0f274c');
  sky.addColorStop(0.85, '#1d4675');
  sky.addColorStop(1, '#316a96');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, floorY);

  // Subtle aurora ribbons
  ctx.save();
  for (let band = 0; band < 2; band++) {
    ctx.beginPath();
    const baseY = 125 + band * 55;
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= w; x += 80) {
      const y = baseY + Math.sin(x * 0.005 + time * 0.7 + band * 2) * 28;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, baseY + 80);
    ctx.lineTo(0, baseY + 80);
    ctx.closePath();
    const aur = ctx.createLinearGradient(0, baseY - 20, 0, baseY + 80);
    aur.addColorStop(0, 'rgba(90, 240, 255, 0)');
    aur.addColorStop(0.5, band === 0 ? 'rgba(104, 240, 232, 0.14)' : 'rgba(145, 195, 255, 0.11)');
    aur.addColorStop(1, 'rgba(90, 240, 255, 0)');
    ctx.fillStyle = aur;
    ctx.fill();
  }
  ctx.restore();

  // Giant silver-ice full moon with luminous halo (positioned cleanly below arcade HUD strip)
  const moonX = w * 0.5;
  const moonY = floorY * 0.43;
  const halo = ctx.createRadialGradient(moonX, moonY, 40, moonX, moonY, 215);
  halo.addColorStop(0, 'rgba(215, 245, 255, 0.55)');
  halo.addColorStop(0.45, 'rgba(120, 210, 255, 0.18)');
  halo.addColorStop(1, 'rgba(90, 180, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 210, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e8f8ff';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(155, 200, 230, 0.35)';
  ctx.beginPath();
  ctx.arc(moonX - 20, moonY - 14, 18, 0, Math.PI * 2);
  ctx.arc(moonX + 24, moonY + 12, 24, 0, Math.PI * 2);
  ctx.fill();

  // Distant frostspire mountains & crystal peaks
  ctx.fillStyle = '#132d52';
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(90, floorY - 260);
  ctx.lineTo(190, floorY - 140);
  ctx.lineTo(340, floorY - 300);
  ctx.lineTo(480, floorY - 150);
  ctx.lineTo(800, floorY - 150);
  ctx.lineTo(940, floorY - 310);
  ctx.lineTo(1090, floorY - 145);
  ctx.lineTo(1190, floorY - 265);
  ctx.lineTo(w, floorY - 170);
  ctx.lineTo(w, floorY);
  ctx.closePath();
  ctx.fill();

  // Snow-draped evergreen pine silhouettes left & right
  const trees = [
    { x: 96, s: 1.15 },
    { x: 245, s: 0.92 },
    { x: 1035, s: 0.95 },
    { x: 1184, s: 1.18 },
  ];
  for (const t of trees) {
    ctx.fillStyle = '#102440';
    ctx.fillRect(t.x - 10 * t.s, floorY - 56 * t.s, 20 * t.s, 56 * t.s);
    for (let tier = 0; tier < 3; tier++) {
      const yBase = floorY - (48 + tier * 52) * t.s;
      const halfW = (62 - tier * 13) * t.s;
      const triH = 66 * t.s;
      ctx.fillStyle = '#163354';
      ctx.beginPath();
      ctx.moveTo(t.x, yBase - triH);
      ctx.lineTo(t.x - halfW, yBase);
      ctx.lineTo(t.x + halfW, yBase);
      ctx.closePath();
      ctx.fill();

      // Snow cap on boughs
      ctx.fillStyle = '#cdeeff';
      ctx.beginPath();
      ctx.moveTo(t.x, yBase - triH);
      ctx.lineTo(t.x - halfW * 0.62, yBase - triH * 0.42);
      ctx.lineTo(t.x + halfW * 0.62, yBase - triH * 0.42);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Low garden balustrade & glowing ice lanterns
  ctx.fillStyle = '#132744';
  ctx.fillRect(0, floorY - 38, w, 38);
  ctx.fillStyle = '#4074a3';
  ctx.fillRect(0, floorY - 40, w, 4);

  const lanterns = [175, 420, 860, 1105];
  for (const lx of lanterns) {
    ctx.fillStyle = '#1c3b61';
    ctx.fillRect(lx - 6, floorY - 126, 12, 126);
    ctx.fillStyle = '#6ceeff';
    const glow = ctx.createRadialGradient(lx, floorY - 134, 4, lx, floorY - 134, 62);
    glow.addColorStop(0, 'rgba(130, 245, 255, 0.72)');
    glow.addColorStop(1, 'rgba(100, 210, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, floorY - 134, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c8fcff';
    ctx.beginPath();
    ctx.moveTo(lx, floorY - 154);
    ctx.lineTo(lx + 14, floorY - 134);
    ctx.lineTo(lx, floorY - 114);
    ctx.lineTo(lx - 14, floorY - 134);
    ctx.closePath();
    ctx.fill();
  }

  // Dark contrast haze behind fighter plane so light-colored fighters (SERA / LIRA) pop crisply
  const haze = ctx.createLinearGradient(0, floorY - 220, 0, floorY);
  haze.addColorStop(0, 'rgba(8, 20, 42, 0.12)');
  haze.addColorStop(1, 'rgba(8, 20, 42, 0.56)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, floorY - 220, w, 220);

  // Frosted stone & ice floor
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
  floorGrad.addColorStop(0, '#2c5378');
  floorGrad.addColorStop(0.2, '#1c3757');
  floorGrad.addColorStop(1, '#0e1d33');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, w, h - floorY);

  // Crystalline icy rim & perspective flagstones
  ctx.fillStyle = '#8ef0ff';
  ctx.fillRect(0, floorY, w, 4);
  ctx.strokeStyle = 'rgba(180, 240, 255, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 90; x < w; x += 125) {
    ctx.beginPath();
    ctx.moveTo(x, floorY + 4);
    ctx.lineTo(x + (x - w * 0.5) * 0.26, h);
    ctx.stroke();
  }

  // Gentle falling snow particles
  ctx.fillStyle = '#eaf9ff';
  for (let i = 0; i < 52; i++) {
    const cycle = (time * (0.14 + (i % 4) * 0.04) + i * 0.07) % 1;
    const sx = ((i * 151) % w) + Math.sin(time * 1.4 + i) * 28;
    const sy = cycle * floorY;
    const rad = i % 5 === 0 ? 3.2 : 2.0;
    ctx.globalAlpha = 0.45 + (i % 3) * 0.18;
    ctx.beginPath();
    ctx.arc(sx, sy, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawStage(ctx, stageId, timeSeconds) {
  if (stageId === 'emberFoundry') {
    drawEmberFoundry(ctx, timeSeconds, GAME_WIDTH, GAME_HEIGHT, FLOOR_Y);
  } else if (stageId === 'frostspireGarden') {
    drawFrostspireGarden(ctx, timeSeconds, GAME_WIDTH, GAME_HEIGHT, FLOOR_Y);
  } else {
    drawEchoCliffs(ctx, timeSeconds, GAME_WIDTH, GAME_HEIGHT, FLOOR_Y);
  }
}

export function renderStageThumbnail(canvas, stageId) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.save();
  const scaleX = canvas.width / GAME_WIDTH;
  const scaleY = canvas.height / GAME_HEIGHT;
  ctx.scale(scaleX, scaleY);
  drawStage(ctx, stageId, 2.4);
  ctx.restore();
}
