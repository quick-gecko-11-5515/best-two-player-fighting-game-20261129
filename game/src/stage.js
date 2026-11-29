/**
 * "Echo Cliffs" sunset stage renderer: twilight sky, moon, distant mountain ridges,
 * silhouette spectators on canyon ledges, twin flaming braziers, and carved stone floor.
 * Tuned for high figure-ground contrast so fighters always pop clearly.
 */

import { STAGE, PALETTE } from './config.js';
import { createSeededRng } from './random.js';

const stageRng = createSeededRng(407);

const STARS = Array.from({ length: 42 }, () => ({
  x: stageRng.range(30, STAGE.WIDTH - 30),
  y: stageRng.range(24, 240),
  r: stageRng.range(0.8, 2.0),
  phase: stageRng.range(0, Math.PI * 2),
}));

const SPECTATORS = [
  { x: 205, y: 506, h: 32, phase: 0.2 },
  { x: 234, y: 509, h: 28, phase: 1.4 },
  { x: 266, y: 505, h: 34, phase: 2.3 },
  { x: 294, y: 511, h: 27, phase: 3.1 },
  { x: 326, y: 507, h: 31, phase: 4.5 },
  { x: 948, y: 508, h: 30, phase: 0.8 },
  { x: 978, y: 504, h: 35, phase: 1.9 },
  { x: 1010, y: 510, h: 28, phase: 2.8 },
  { x: 1042, y: 506, h: 33, phase: 3.9 },
  { x: 1074, y: 509, h: 29, phase: 5.1 },
];

const EMBERS = Array.from({ length: 24 }, (_, idx) => ({
  brazier: idx % 2,
  offset: stageRng.range(0, 1),
  drift: stageRng.range(-22, 22),
  speed: stageRng.range(0.28, 0.56),
  size: stageRng.range(2, 4.2),
}));

function drawBrazier(ctx, x, baseY, time) {
  // Carved basalt pedestal
  ctx.fillStyle = '#1b1829';
  ctx.strokeStyle = '#0e0c18';
  ctx.lineWidth = 2.4;

  ctx.beginPath();
  ctx.moveTo(x - 28, baseY);
  ctx.lineTo(x - 20, baseY - 102);
  ctx.lineTo(x + 20, baseY - 102);
  ctx.lineTo(x + 28, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bowl
  ctx.beginPath();
  ctx.moveTo(x - 38, baseY - 118);
  ctx.lineTo(x + 38, baseY - 118);
  ctx.lineTo(x + 24, baseY - 96);
  ctx.lineTo(x - 24, baseY - 96);
  ctx.closePath();
  ctx.fillStyle = '#2b253d';
  ctx.fill();
  ctx.stroke();

  // Rim highlight
  ctx.strokeStyle = '#ff9842';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 34, baseY - 116);
  ctx.lineTo(x + 34, baseY - 116);
  ctx.stroke();

  // Ambient fire glow halo
  const flick = Math.sin(time * 13 + x) * 5;
  const glow = ctx.createRadialGradient(x, baseY - 134, 6, x, baseY - 134, 118 + flick);
  glow.addColorStop(0, 'rgba(255, 198, 92, 0.52)');
  glow.addColorStop(0.45, 'rgba(255, 108, 36, 0.22)');
  glow.addColorStop(1, 'rgba(255, 80, 20, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, baseY - 134, 118 + flick, 0, Math.PI * 2);
  ctx.fill();

  // Layered dancing flame tongues
  const sway = Math.sin(time * 9.5 + x * 0.1) * 7;
  ctx.beginPath();
  ctx.moveTo(x - 24, baseY - 118);
  ctx.quadraticCurveTo(x - 26, baseY - 156, x + sway * 0.6, baseY - 186 - flick);
  ctx.quadraticCurveTo(x + 26, baseY - 154, x + 24, baseY - 118);
  ctx.closePath();
  const fg = ctx.createLinearGradient(x, baseY - 186, x, baseY - 116);
  fg.addColorStop(0, '#ff4d1a');
  fg.addColorStop(0.55, '#ff9a2e');
  fg.addColorStop(1, '#fff3b0');
  ctx.fillStyle = fg;
  ctx.fill();

  // Inner bright flame core
  ctx.beginPath();
  ctx.moveTo(x - 12, baseY - 118);
  ctx.quadraticCurveTo(x - 10, baseY - 144, x + sway * 0.35, baseY - 160 - flick * 0.6);
  ctx.quadraticCurveTo(x + 12, baseY - 144, x + 12, baseY - 118);
  ctx.closePath();
  ctx.fillStyle = '#fff8d4';
  ctx.fill();
}

export function drawStageBackground(ctx, time) {
  const W = STAGE.WIDTH;
  const H = STAGE.HEIGHT;

  // Sunset twilight sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE.GROUND_Y);
  sky.addColorStop(0, PALETTE.SKY_TOP);
  sky.addColorStop(0.42, PALETTE.SKY_MID);
  sky.addColorStop(0.76, PALETTE.SKY_HORIZON);
  sky.addColorStop(1, PALETTE.SKY_GLOW);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Subtle stars in upper twilight band
  for (const st of STARS) {
    const twinkle = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * 2.4 + st.phase));
    ctx.fillStyle = `rgba(255, 245, 224, ${twinkle.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Luminous dusk moon + atmospheric halo
  const moonX = W * 0.5;
  const moonY = 232;
  const halo = ctx.createRadialGradient(moonX, moonY, 36, moonX, moonY, 210);
  halo.addColorStop(0, 'rgba(255, 232, 184, 0.34)');
  halo.addColorStop(0.5, 'rgba(255, 166, 118, 0.14)');
  halo.addColorStop(1, 'rgba(255, 130, 90, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 210, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.MOON_CORE;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 54, 0, Math.PI * 2);
  ctx.fill();

  // Soft sunset cloud ribbons
  ctx.fillStyle = 'rgba(240, 146, 112, 0.15)';
  ctx.beginPath();
  ctx.ellipse(300, 315, 230, 22, -0.03, 0, Math.PI * 2);
  ctx.ellipse(980, 290, 250, 24, 0.03, 0, Math.PI * 2);
  ctx.ellipse(640, 365, 310, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Far mountain range silhouette
  ctx.fillStyle = '#251e3d';
  ctx.beginPath();
  ctx.moveTo(0, STAGE.GROUND_Y);
  ctx.lineTo(0, 412);
  ctx.lineTo(135, 338);
  ctx.lineTo(275, 396);
  ctx.lineTo(425, 312);
  ctx.lineTo(548, 388);
  ctx.lineTo(640, 355);
  ctx.lineTo(758, 392);
  ctx.lineTo(892, 304);
  ctx.lineTo(1045, 386);
  ctx.lineTo(1168, 334);
  ctx.lineTo(W, 394);
  ctx.lineTo(W, STAGE.GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Midground Echo Cliffs pillars and arched ravine wall
  ctx.fillStyle = '#1c1730';
  ctx.beginPath();
  ctx.moveTo(0, STAGE.GROUND_Y);
  ctx.lineTo(0, 460);
  ctx.lineTo(118, 430);
  ctx.lineTo(164, 498);
  ctx.lineTo(352, 504);
  ctx.lineTo(418, 536);
  ctx.lineTo(862, 536);
  ctx.lineTo(926, 502);
  ctx.lineTo(1118, 496);
  ctx.lineTo(1165, 426);
  ctx.lineTo(W, 456);
  ctx.lineTo(W, STAGE.GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Distant stone monoliths framing the valley
  ctx.fillStyle = '#211c36';
  ctx.beginPath();
  ctx.moveTo(465, 536);
  ctx.lineTo(476, 442);
  ctx.lineTo(506, 432);
  ctx.lineTo(518, 536);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(762, 536);
  ctx.lineTo(774, 434);
  ctx.lineTo(804, 444);
  ctx.lineTo(816, 536);
  ctx.closePath();
  ctx.fill();

  // Warm sunset rim along cliff tops
  ctx.strokeStyle = 'rgba(240, 134, 92, 0.32)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 460);
  ctx.lineTo(118, 430);
  ctx.lineTo(164, 498);
  ctx.lineTo(352, 504);
  ctx.moveTo(926, 502);
  ctx.lineTo(1118, 496);
  ctx.lineTo(1165, 426);
  ctx.lineTo(W, 456);
  ctx.stroke();

  // Silhouette spectators watching from the flanking ledges
  ctx.fillStyle = '#120e1f';
  for (const sp of SPECTATORS) {
    const cheer = Math.sin(time * 4.2 + sp.phase) * 3.5;
    // Torso
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y - sp.h * 0.42, 8, sp.h * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.beginPath();
    ctx.arc(sp.x, sp.y - sp.h - 4, 6.2, 0, Math.PI * 2);
    ctx.fill();
    // Raised cheering arm
    ctx.strokeStyle = '#120e1f';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sp.x + 4, sp.y - sp.h * 0.65);
    ctx.lineTo(sp.x + 11, sp.y - sp.h - 6 + cheer);
    ctx.stroke();
  }

  // Twin flaming braziers flanking the stone arena
  drawBrazier(ctx, 118, STAGE.GROUND_Y + 6, time);
  drawBrazier(ctx, W - 118, STAGE.GROUND_Y + 6, time);

  // Rising torch embers
  for (const em of EMBERS) {
    const bx = em.brazier === 0 ? 118 : W - 118;
    const progress = (em.offset + time * em.speed) % 1;
    const ex = bx + em.drift * progress + Math.sin(time * 5 + em.offset * 10) * 8;
    const ey = STAGE.GROUND_Y - 140 - progress * 170;
    const alpha = (1 - progress) * 0.85;
    ctx.fillStyle = `rgba(255, 184, 78, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(ex, ey, em.size * (1 - progress * 0.45), 0, Math.PI * 2);
    ctx.fill();
  }

  // Carved stone battle platform
  const floorGrad = ctx.createLinearGradient(0, STAGE.GROUND_Y - 18, 0, H);
  floorGrad.addColorStop(0, PALETTE.STONE_TOP);
  floorGrad.addColorStop(0.24, PALETTE.STONE_FLOOR);
  floorGrad.addColorStop(1, '#12101d');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, STAGE.GROUND_Y - 16, W, H - STAGE.GROUND_Y + 16);

  // Perspective floor tile seams
  ctx.strokeStyle = 'rgba(14, 12, 24, 0.65)';
  ctx.lineWidth = 2;
  const centerX = W * 0.5;
  for (let i = -7; i <= 7; i++) {
    const topX = centerX + i * 95;
    const botX = centerX + i * 150;
    ctx.beginPath();
    ctx.moveTo(topX, STAGE.GROUND_Y - 16);
    ctx.lineTo(botX, H);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, STAGE.GROUND_Y + 26);
  ctx.lineTo(W, STAGE.GROUND_Y + 26);
  ctx.moveTo(0, STAGE.GROUND_Y + 72);
  ctx.lineTo(W, STAGE.GROUND_Y + 72);
  ctx.stroke();

  // Subtle glowing center arena rune ring
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 150, 66, 0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(centerX, STAGE.GROUND_Y + 12, 168, 16, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Crisp sunset-lit cliff lip line so fighter feet always read clearly
  const lipGrad = ctx.createLinearGradient(0, 0, W, 0);
  lipGrad.addColorStop(0, '#5a3f57');
  lipGrad.addColorStop(0.25, '#c4795c');
  lipGrad.addColorStop(0.5, '#f0a770');
  lipGrad.addColorStop(0.75, '#c4795c');
  lipGrad.addColorStop(1, '#5a3f57');
  ctx.fillStyle = lipGrad;
  ctx.fillRect(0, STAGE.GROUND_Y - 18, W, 4);
}
