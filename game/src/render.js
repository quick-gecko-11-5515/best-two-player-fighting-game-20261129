/**
 * Main 2D canvas renderer for ECHO ARENA: stage, grounding shadows, dash afterimages,
 * fighters, Echo Bolt projectiles, hit/block sparks, dust plumes, high-contrast HUD,
 * round/KO banners, and subtle bottom control reference strip.
 */

import { STAGE, METER, PALETTE } from './config.js';
import { drawStageBackground } from './stage.js';
import { drawFighterSprite, getFighterPalette } from './fighters.js';

function drawGroundShadow(ctx, fighter) {
  const heightAboveGround = Math.max(0, STAGE.GROUND_Y - fighter.y);
  const scale = Math.max(0.45, 1 - heightAboveGround / 420);
  const rx = (fighter.fighterId === 'ruka' ? 68 : 48) * scale;
  const ry = 13 * scale;

  ctx.save();
  ctx.fillStyle = `rgba(8, 6, 16, ${(0.52 * scale).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(fighter.x, STAGE.GROUND_Y + 4, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEchoBoltProjectile(ctx, proj, time) {
  ctx.save();
  const dir = proj.facing;
  const tailLen = Math.min(340, Math.max(135, Math.abs(proj.x - proj.originX) * 0.68));
  const tailX = proj.x - dir * tailLen;

  // Streaming luminous wake trail showing long-range travel clearly
  const beamGrad = ctx.createLinearGradient(tailX, proj.y, proj.x, proj.y);
  beamGrad.addColorStop(0, 'rgba(34, 211, 216, 0)');
  beamGrad.addColorStop(0.55, proj.outerColor);
  beamGrad.addColorStop(1, proj.coreColor);

  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(proj.x + dir * 24, proj.y);
  ctx.lineTo(proj.x - dir * 18, proj.y - proj.radius * 0.92);
  ctx.lineTo(tailX, proj.y - 4);
  ctx.lineTo(tailX, proj.y + 4);
  ctx.lineTo(proj.x - dir * 18, proj.y + proj.radius * 0.92);
  ctx.closePath();
  ctx.fill();

  // Trailing shockwave rings along flight path
  for (let i = 1; i <= 3; i++) {
    const rx = proj.x - dir * (i * 58);
    if ((dir > 0 && rx < proj.originX) || (dir < 0 && rx > proj.originX)) continue;
    const alpha = Math.max(0.15, 0.72 - i * 0.18);
    ctx.strokeStyle = proj.coreColor;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 3.5 - i * 0.6;
    ctx.beginPath();
    ctx.ellipse(rx, proj.y, 8 + i * 2, proj.radius * (1.05 - i * 0.15), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Outer energy bloom
  const pulse = 1 + Math.sin(time * 28) * 0.08;
  const aura = ctx.createRadialGradient(proj.x, proj.y, 6, proj.x, proj.y, proj.radius * 2.5 * pulse);
  aura.addColorStop(0, proj.coreColor);
  aura.addColorStop(0.45, proj.outerColor);
  aura.addColorStop(1, 'rgba(23, 215, 224, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(proj.x, proj.y, proj.radius * 2.5 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Sharp lance core
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(proj.x + dir * 4, proj.y, proj.radius * 1.25, proj.radius * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawImpactSparks(ctx, sparks) {
  for (const sp of sparks) {
    const t = sp.frame / sp.maxFrames;
    const alpha = Math.max(0, 1 - t * t);
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.globalAlpha = alpha;

    // Expanding shockwave ring
    const ringR = (26 + t * 92) * sp.scale;
    ctx.strokeStyle = sp.type === 'block' ? '#78f7ff' : '#ffe169';
    ctx.lineWidth = Math.max(2, (8 - t * 6) * sp.scale);
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Inner bright glow
    const glowR = (54 - t * 20) * sp.scale;
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, Math.max(6, glowR));
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, sp.type === 'block' ? '#6ff4ff' : '#ffd559');
    grad.addColorStop(0.75, sp.color);
    grad.addColorStop(1, 'rgba(255, 130, 30, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(6, glowR), 0, Math.PI * 2);
    ctx.fill();

    // Starburst 4-point flare on impact
    const flare = (62 * (1 - t * 0.5)) * sp.scale;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4;
      const r = i % 2 === 0 ? flare : flare * 0.22;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Directional spark shards
    for (const ray of sp.rays) {
      const x1 = Math.cos(ray.angle) * ray.dist;
      const y1 = Math.sin(ray.angle) * ray.dist;
      const x2 = Math.cos(ray.angle) * (ray.dist + ray.len * (1 - t * 0.4));
      const y2 = Math.sin(ray.angle) * (ray.dist + ray.len * (1 - t * 0.4));

      ctx.strokeStyle = sp.type === 'block' ? '#c8ffff' : '#fff2a6';
      ctx.lineWidth = ray.width * (1 - t * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawDustClouds(ctx, dust) {
  for (const d of dust) {
    const t = d.frame / d.maxFrames;
    const alpha = Math.max(0, (1 - t) * 0.52);
    ctx.save();
    ctx.fillStyle = `rgba(218, 198, 184, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawCallouts(ctx, callouts) {
  for (const c of callouts) {
    const t = c.frame / c.maxFrames;
    const alpha = t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '900 28px "Trebuchet MS", "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0e0c18';
    ctx.strokeText(c.text, c.x, c.y);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
    ctx.restore();
  }
}

function drawAngledBar(ctx, x, y, w, h, slant, fillStyle, strokeStyle, lineWidth = 0) {
  ctx.beginPath();
  ctx.moveTo(x + slant, y);
  ctx.lineTo(x + w + slant, y);
  ctx.lineTo(x + w - slant, y + h);
  ctx.lineTo(x - slant, y + h);
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle && lineWidth > 0) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawHud(ctx, match) {
  const W = STAGE.WIDTH;
  const [f1, f2] = match.fighters;
  const barW = 468;
  const barH = 34;
  const barY = 44;
  const p1X = 56;
  const p2X = W - 56 - barW;

  // Left & Right health bars
  const specs = [
    { fighter: f1, x: p1X, alignLeft: true, slant: -8, topCol: PALETTE.HP_P1_TOP, botCol: PALETTE.HP_P1_BOT, tag: 'P1' },
    { fighter: f2, x: p2X, alignLeft: false, slant: 8, topCol: PALETTE.HP_P2_TOP, botCol: PALETTE.HP_P2_BOT, tag: 'P2' },
  ];

  for (const s of specs) {
    const pal = getFighterPalette(s.fighter);
    const hpPct = Math.max(0, Math.min(1, s.fighter.hp / s.fighter.maxHp));
    const trailPct = Math.max(hpPct, Math.min(1, s.fighter.trailHp / s.fighter.maxHp));

    // Outer frame backdrop
    drawAngledBar(ctx, s.x - 5, barY - 5, barW + 10, barH + 10, s.slant, PALETTE.HUD_BG, '#8b83a8', 2.6);

    // Empty interior track
    drawAngledBar(ctx, s.x, barY, barW, barH, s.slant, '#1a1729', null, 0);

    // Yellow trailing damage segment
    const trailW = barW * trailPct;
    if (trailW > 1) {
      const tx = s.alignLeft ? s.x : s.x + (barW - trailW);
      drawAngledBar(ctx, tx, barY, trailW, barH, s.slant, PALETTE.HP_TRAIL, null, 0);
    }

    // Active health fill
    const fillW = barW * hpPct;
    if (fillW > 1) {
      const fx = s.alignLeft ? s.x : s.x + (barW - fillW);
      const hpGrad = ctx.createLinearGradient(0, barY, 0, barY + barH);
      hpGrad.addColorStop(0, hpPct < 0.25 ? '#ff5959' : s.topCol);
      hpGrad.addColorStop(1, hpPct < 0.25 ? '#a81422' : s.botCol);
      drawAngledBar(ctx, fx, barY, fillW, barH, s.slant, hpGrad, null, 0);

      // Gloss highlight strip
      drawAngledBar(ctx, fx + 2, barY + 2, Math.max(0, fillW - 4), 9, s.slant * 0.25, 'rgba(255,255,255,0.28)', null, 0);
    }

    // Fighter name + P1/P2 badge
    ctx.save();
    ctx.font = '900 26px "Trebuchet MS", "Arial Black", sans-serif';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0c0a14';
    if (s.alignLeft) {
      ctx.textAlign = 'left';
      ctx.strokeText(`${s.fighter.name}`, s.x + 2, barY - 10);
      ctx.fillStyle = PALETTE.TEXT_LIGHT;
      ctx.fillText(`${s.fighter.name}`, s.x + 2, barY - 10);

      ctx.font = '800 14px "Trebuchet MS", sans-serif';
      ctx.fillStyle = pal.accent;
      ctx.fillText(s.tag, s.x + 92, barY - 12);
    } else {
      ctx.textAlign = 'right';
      ctx.strokeText(`${s.fighter.name}`, s.x + barW - 2, barY - 10);
      ctx.fillStyle = PALETTE.TEXT_LIGHT;
      ctx.fillText(`${s.fighter.name}`, s.x + barW - 2, barY - 10);

      ctx.font = '800 14px "Trebuchet MS", sans-serif';
      ctx.fillStyle = pal.accent;
      ctx.fillText(s.tag, s.x + barW - 92, barY - 12);
    }
    ctx.restore();

    // Echo Meter bar beneath health bar (50% marker for Echo Bolt)
    const meterW = 310;
    const meterH = 14;
    const meterY = barY + barH + 10;
    const meterX = s.alignLeft ? s.x + 6 : s.x + barW - meterW - 6;
    const meterPct = Math.max(0, Math.min(1, s.fighter.meter / METER.MAX));
    const boltReady = s.fighter.meter >= METER.BOLT_COST;

    drawAngledBar(ctx, meterX - 3, meterY - 3, meterW + 6, meterH + 6, s.slant * 0.45, PALETTE.HUD_BG, boltReady ? '#ffd559' : '#575275', 2);
    const mw = meterW * meterPct;
    if (mw > 1) {
      const mx = s.alignLeft ? meterX : meterX + (meterW - mw);
      const mg = ctx.createLinearGradient(mx, meterY, mx + mw, meterY);
      mg.addColorStop(0, boltReady ? '#ffbf36' : '#25b5d6');
      mg.addColorStop(1, boltReady ? '#fff099' : '#73f7ff');
      drawAngledBar(ctx, mx, meterY, mw, meterH, s.slant * 0.45, mg, null, 0);
    }
    // 50% threshold divider notch
    ctx.strokeStyle = '#0e0c18';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(meterX + meterW * 0.5, meterY - 2);
    ctx.lineTo(meterX + meterW * 0.5, meterY + meterH + 2);
    ctx.stroke();

    // Meter label / BOLT READY indicator
    ctx.save();
    ctx.font = '800 13px "Trebuchet MS", sans-serif';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0b0914';
    const labelText = boltReady ? 'ECHO BOLT READY' : 'ECHO METER';
    const lx = s.alignLeft ? meterX + meterW + 14 : meterX - 14;
    ctx.textAlign = s.alignLeft ? 'left' : 'right';
    ctx.strokeText(labelText, lx, meterY + 12);
    ctx.fillStyle = boltReady ? '#ffd966' : '#aeb5cf';
    ctx.fillText(labelText, lx, meterY + 12);
    ctx.restore();

    // Round win pips (2 gems per fighter, near center timer)
    const wins = match.wins[s.fighter.slot];
    for (let r = 0; r < 2; r++) {
      const pipX = s.alignLeft ? W * 0.5 - 78 - r * 26 : W * 0.5 + 78 + r * 26;
      const pipY = barY + 58;
      const won = r < wins;

      ctx.save();
      ctx.translate(pipX, pipY);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = won ? '#ffd54a' : '#1b182c';
      ctx.strokeStyle = won ? '#fff6c2' : '#7c7599';
      ctx.lineWidth = 2.4;
      ctx.fillRect(-8, -8, 16, 16);
      ctx.strokeRect(-8, -8, 16, 16);
      ctx.restore();
    }
  }

  // Center Countdown Timer Medallion
  const cx = W * 0.5;
  const cy = 62;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 46, cy - 34);
  ctx.lineTo(cx + 46, cy - 34);
  ctx.lineTo(cx + 56, cy);
  ctx.lineTo(cx + 40, cy + 34);
  ctx.lineTo(cx - 40, cy + 34);
  ctx.lineTo(cx - 56, cy);
  ctx.closePath();
  ctx.fillStyle = '#121022';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#d9b566';
  ctx.stroke();

  const sec = Math.ceil(match.timerFrames / 60);
  const timerText = String(Math.max(0, sec)).padStart(2, '0');
  ctx.font = '900 42px "Trebuchet MS", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = sec <= 10 ? '#ff5959' : '#fff6dc';
  ctx.fillText(timerText, cx, cy + 2);

  // Round number tag above timer
  ctx.font = '900 13px "Trebuchet MS", sans-serif';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#0c0a14';
  ctx.strokeText(`ROUND ${match.round}`, cx, 17);
  ctx.fillStyle = '#ffd978';
  ctx.fillText(`ROUND ${match.round}`, cx, 17);
  ctx.restore();

  // Subtle bottom control bar (never blocks fighters)
  ctx.save();
  ctx.fillStyle = 'rgba(10, 10, 20, 0.72)';
  ctx.fillRect(0, STAGE.HEIGHT - 30, W, 30);
  ctx.strokeStyle = 'rgba(130, 124, 168, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, STAGE.HEIGHT - 30);
  ctx.lineTo(W, STAGE.HEIGHT - 30);
  ctx.stroke();

  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb066';
  ctx.fillText('P1: A/D Move (x2 Dash) · W Jump · S Block · F Jab · G Sweep · H Heavy · J Echo Bolt', 24, STAGE.HEIGHT - 15);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#6cf0e8';
  ctx.fillText('P2: ←/→ Move (x2 Dash) · ↑ Jump · ↓ Block · , Jab · . Sweep · / Heavy · RShift Echo Bolt', W - 24, STAGE.HEIGHT - 15);
  ctx.restore();
}

function drawPhaseBanner(ctx, match) {
  let title = '';
  let subtitle = '';
  let accentTop = '#fff5b8';
  let accentBot = '#ff9824';

  if (match.phase === 'intro') {
    if (match.phaseFrame < 56) {
      title = `ROUND ${match.round}`;
      subtitle = 'ECHO CLIFFS';
    } else {
      title = 'FIGHT!';
      accentTop = '#ffffff';
      accentBot = '#ff4d2e';
    }
  } else if (match.phase === 'roundEnd' || match.phase === 'matchEnd') {
    title = match.endReason || 'K.O.!';
    accentTop = '#fff7c4';
    accentBot = '#ff5424';
    if (match.roundWinner === 0 || match.roundWinner === 1) {
      const winner = match.fighters[match.roundWinner];
      subtitle = `${winner.name} WINS ROUND ${match.round}`;
    } else {
      subtitle = 'DOUBLE DRAW';
    }
  }

  if (!title) return;

  const cx = STAGE.WIDTH * 0.5;
  const cy = 228;

  ctx.save();
  // Subtle dramatic banner ribbon behind headline (kept above fighters)
  const ribbonGrad = ctx.createLinearGradient(cx - 380, cy, cx + 380, cy);
  ribbonGrad.addColorStop(0, 'rgba(14, 12, 26, 0)');
  ribbonGrad.addColorStop(0.22, 'rgba(14, 12, 26, 0.82)');
  ribbonGrad.addColorStop(0.78, 'rgba(14, 12, 26, 0.82)');
  ribbonGrad.addColorStop(1, 'rgba(14, 12, 26, 0)');
  ctx.fillStyle = ribbonGrad;
  ctx.fillRect(cx - 380, cy - 62, 760, subtitle ? 136 : 104);

  // Gold horizontal accent rules
  ctx.strokeStyle = 'rgba(255, 208, 92, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - 290, cy - 58);
  ctx.lineTo(cx + 290, cy - 58);
  ctx.moveTo(cx - 290, cy + (subtitle ? 70 : 40));
  ctx.lineTo(cx + 290, cy + (subtitle ? 70 : 40));
  ctx.stroke();

  // Headline text
  ctx.font = '900 94px "Trebuchet MS", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0e0a18';
  ctx.strokeText(title, cx, cy);

  const textGrad = ctx.createLinearGradient(0, cy - 48, 0, cy + 44);
  textGrad.addColorStop(0, accentTop);
  textGrad.addColorStop(0.55, '#ffd04d');
  textGrad.addColorStop(1, accentBot);
  ctx.fillStyle = textGrad;
  ctx.fillText(title, cx, cy);

  if (subtitle) {
    ctx.font = '900 28px "Trebuchet MS", "Arial Black", sans-serif';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#0e0a18';
    ctx.strokeText(subtitle, cx, cy + 50);
    ctx.fillStyle = '#fff5dc';
    ctx.fillText(subtitle, cx, cy + 50);
  }
  ctx.restore();
}

export function renderMatchFrame(ctx, match) {
  ctx.save();

  // Screen shake transform on heavy hits / KO
  if (match.shakeFrames > 0 && match.shakePower > 0) {
    const sx = (match.rng.next() * 2 - 1) * match.shakePower * 0.7;
    const sy = (match.rng.next() * 2 - 1) * match.shakePower * 0.5;
    ctx.translate(sx, sy);
  }

  // 1. Echo Cliffs stage
  drawStageBackground(ctx, match.time);

  // 2. Ground shadows
  for (const fighter of match.fighters) {
    drawGroundShadow(ctx, fighter);
  }

  // 3. Dust clouds behind/around feet
  drawDustClouds(ctx, match.dust);

  // 4. Dash afterimages
  for (const fighter of match.fighters) {
    for (const ghost of fighter.afterimages) {
      const alpha = (ghost.life / ghost.maxLife) * 0.42;
      drawFighterSprite(ctx, ghost, match.time, alpha);
    }
  }

  // 5. Fighters (draw active attacker on top for clear impact readability)
  const [f0, f1] = match.fighters;
  const drawOrder = f0.state === 'attack' && f1.state !== 'attack' ? [f1, f0] : [f0, f1];
  for (const fighter of drawOrder) {
    drawFighterSprite(ctx, fighter, match.time, 1);
  }

  // 6. Echo Bolt projectiles
  for (const proj of match.projectiles) {
    drawEchoBoltProjectile(ctx, proj, match.time);
  }

  // 7. Hit & block sparks
  drawImpactSparks(ctx, match.sparks);

  // 8. Combat callouts (BLOCK!, KNOCKDOWN!, 2 HIT!)
  drawCallouts(ctx, match.callouts);

  ctx.restore();

  // 9. Screen-space HUD (never shaken)
  drawHud(ctx, match);

  // 10. Round / KO Banners
  drawPhaseBanner(ctx, match);
}
