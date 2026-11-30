// Procedural 2D canvas renderer for ECHO ARENA v2:
// - 4 distinct articulated fighter rigs (RUKA, SERA, BRAM, LIRA) with pose interpolation
// - Combat VFX (hit sparks, block hex shields, armor glints, motion arcs, afterimages, projectiles, traps)
// - High-contrast fighting HUD (health + drain bar, meter, timer, round pips, Arcade ladder strip, KO banners)

import { FLOOR_Y, GAME_HEIGHT, GAME_WIDTH, HUD_COLORS, METER_MAX } from './config.js';
import { getFighterDef } from './fighters.js';
import { getMoveDef } from './moves.js';
import { drawStage } from './stage.js';

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawCapsuleLimb(ctx, x1, y1, x2, y2, thickness, fill, outline) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = thickness + 5;
  ctx.strokeStyle = outline;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.lineWidth = thickness;
  ctx.strokeStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function computePose(fighter) {
  const t = fighter.animPhase;
  const move = fighter.moveId ? getMoveDef(fighter.id, fighter.moveId) : null;
  let phase = 'neutral';
  let progress = 0;

  if (fighter.state === 'attack' && move) {
    if (fighter.moveFrame < move.startup) {
      phase = 'windup';
      progress = fighter.moveFrame / Math.max(1, move.startup);
    } else if (fighter.moveFrame < move.startup + move.active) {
      phase = 'active';
      progress = (fighter.moveFrame - move.startup) / Math.max(1, move.active);
    } else {
      phase = 'recovery';
      progress = (fighter.moveFrame - move.startup - move.active) / Math.max(1, move.recovery);
    }
  }

  return { t, move, phase, progress };
}

function drawRukaBody(ctx, fighter, pal, pose) {
  const { t, move, phase, progress } = pose;
  const breathe = Math.sin(t) * 3.5;
  const walkSwing = fighter.state === 'walk' ? Math.sin(t * 2) * 18 : 0;

  // Motion arcs for heavy/sweep
  if (fighter.state === 'attack' && phase === 'active' && move) {
    ctx.save();
    ctx.strokeStyle = pal.glow;
    ctx.lineWidth = move.id === 'heavy' ? 16 : 10;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    if (move.id === 'heavy') {
      ctx.arc(16, -90, 96, -Math.PI * 0.72, Math.PI * 0.14);
    } else if (move.id === 'sweep') {
      ctx.arc(24, -26, 86, -0.35, 0.55);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Legs (heavy stone pillars)
  const backFootX = -20 - walkSwing * 0.8;
  const frontFootX = 22 + walkSwing * 0.8;
  const sweepKick = fighter.state === 'attack' && move && move.id === 'sweep' && phase === 'active';
  drawCapsuleLimb(ctx, -16, -54, backFootX, -8, 22, pal.secondary, pal.outline);
  drawCapsuleLimb(
    ctx,
    14,
    -54,
    sweepKick ? 96 : frontFootX,
    sweepKick ? -22 : -8,
    24,
    pal.primary,
    pal.outline
  );

  // Back arm
  let backHandX = -32;
  let backHandY = -74 + breathe;
  if (fighter.state === 'block') {
    backHandX = 24;
    backHandY = -98;
  } else if (fighter.state === 'victory') {
    backHandX = -46;
    backHandY = -152;
  }
  drawCapsuleLimb(ctx, -28, -110 + breathe, backHandX, backHandY, 22, pal.secondary, pal.outline);

  // Massive stone trapezoid torso
  ctx.save();
  const lean =
    fighter.state === 'attack' && phase === 'active'
      ? 0.16
      : fighter.state === 'hit'
        ? -0.22
        : fighter.state === 'block'
          ? -0.08
          : 0.04;
  ctx.translate(0, -60 + breathe);
  ctx.rotate(lean);

  ctx.fillStyle = pal.primary;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-40, -64);
  ctx.lineTo(42, -64);
  ctx.lineTo(28, 6);
  ctx.lineTo(-28, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing magma cracks across chest
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-18, -50);
  ctx.lineTo(2, -32);
  ctx.lineTo(18, -44);
  ctx.moveTo(2, -32);
  ctx.lineTo(-4, -8);
  ctx.stroke();

  // Core magma crystal
  ctx.fillStyle = pal.glow;
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(11, -30);
  ctx.lineTo(0, -16);
  ctx.lineTo(-11, -30);
  ctx.closePath();
  ctx.fill();

  // Jagged stone shoulder pauldrons (crisp dark outline)
  ctx.fillStyle = pal.secondary;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-48, -66);
  ctx.lineTo(-22, -80);
  ctx.lineTo(-14, -46);
  ctx.lineTo(-44, -44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(48, -66);
  ctx.lineTo(22, -80);
  ctx.lineTo(14, -46);
  ctx.lineTo(44, -44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Shoulder magma trim
  ctx.fillStyle = pal.accent;
  ctx.fillRect(-40, -64, 14, 5);
  ctx.fillRect(26, -64, 14, 5);

  // Sculpted stone head + glowing magma visor eyes
  ctx.fillStyle = pal.skin;
  drawRoundedRect(ctx, -18, -96, 36, 32, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = pal.glow;
  ctx.fillRect(0, -85, 14, 7);
  ctx.restore();

  // Front arm & massive magma gauntlet
  let handX = 36;
  let handY = -80 + breathe;
  if (fighter.state === 'block') {
    handX = 32;
    handY = -104;
  } else if (fighter.state === 'victory') {
    handX = 48;
    handY = -156;
  } else if (fighter.state === 'attack' && move) {
    if (move.id === 'jab') {
      handX = phase === 'active' ? 98 : phase === 'windup' ? 8 : 54;
      handY = -98;
    } else if (move.id === 'heavy') {
      handX = phase === 'windup' ? -18 : phase === 'active' ? 114 : 62;
      handY = phase === 'windup' ? -168 : phase === 'active' ? -68 : -86;
    } else if (move.id === 'special') {
      handX = phase === 'active' ? 84 : 24;
      handY = -96;
    } else if (move.id === 'air') {
      handX = 82;
      handY = -62;
    }
  }

  drawCapsuleLimb(ctx, 26, -110 + breathe, handX, handY, 24, pal.primary, pal.outline);

  // Oversized molten fist
  ctx.fillStyle = pal.accent;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(handX, handY, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = pal.glow;
  ctx.beginPath();
  ctx.arc(handX + 4, handY - 3, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawSeraBody(ctx, fighter, pal, pose) {
  const { t, move, phase } = pose;
  const breathe = Math.sin(t * 1.3) * 3;
  const stride = fighter.state === 'walk' ? Math.sin(t * 2.5) * 24 : 0;

  // Flowing multi-segment white/teal scarf (unmistakable silhouette!)
  ctx.save();
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -108 + breathe);
  for (let i = 1; i <= 5; i++) {
    const wave = Math.sin(t * 2.8 - i * 0.9) * (6 + i * 2.4);
    const sx = -10 - i * 16 - (fighter.state === 'dash' ? 14 : 0);
    const sy = -104 + i * 5 + wave;
    ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  ctx.strokeStyle = pal.cloth;
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.strokeStyle = pal.glow;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Motion wind crescent on active attacks
  if (fighter.state === 'attack' && phase === 'active' && move) {
    ctx.save();
    ctx.strokeStyle = pal.glow;
    ctx.lineWidth = move.id === 'heavy' ? 12 : 7;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    if (move.id === 'heavy') {
      ctx.arc(24, -84, 78, -Math.PI * 0.55, Math.PI * 0.35);
    } else if (move.id === 'sweep') {
      ctx.arc(24, -22, 76, -0.25, 0.5);
    } else if (move.id === 'jab') {
      ctx.moveTo(26, -92);
      ctx.lineTo(94, -92);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Sleek agile legs
  const sweepActive = fighter.state === 'attack' && move && move.id === 'sweep' && phase === 'active';
  const airActive = fighter.state === 'attack' && move && move.id === 'air' && phase === 'active';
  drawCapsuleLimb(ctx, -8, -56, -18 - stride, -6, 13, pal.secondary, pal.outline);
  drawCapsuleLimb(
    ctx,
    10,
    -56,
    sweepActive ? 94 : airActive ? 78 : 18 + stride,
    sweepActive ? -18 : airActive ? -48 : -6,
    14,
    pal.primary,
    pal.outline
  );

  // Back arm
  drawCapsuleLimb(ctx, -12, -100 + breathe, fighter.state === 'block' ? 20 : -26, fighter.state === 'block' ? -92 : -78, 11, pal.secondary, pal.outline);

  // Sleek duelist torso
  ctx.save();
  const lean =
    fighter.state === 'dash'
      ? 0.28
      : fighter.state === 'walk'
        ? 0.12
        : fighter.state === 'hit'
          ? -0.24
          : 0.06;
  ctx.translate(0, -58 + breathe);
  ctx.rotate(lean);

  ctx.fillStyle = pal.primary;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-20, -52);
  ctx.lineTo(22, -52);
  ctx.lineTo(14, 4);
  ctx.lineTo(-14, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp white sash & lapel
  ctx.fillStyle = pal.cloth;
  ctx.beginPath();
  ctx.moveTo(-18, -48);
  ctx.lineTo(18, -48);
  ctx.lineTo(6, -16);
  ctx.lineTo(-12, -16);
  ctx.closePath();
  ctx.fill();

  // Head + swept gale ponytail/crest
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(2, -68, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Teal visor headband + flowing hair crest
  ctx.fillStyle = pal.primary;
  ctx.beginPath();
  ctx.arc(0, -72, 16, Math.PI * 0.9, Math.PI * 2.05);
  ctx.lineTo(-22, -84);
  ctx.lineTo(-14, -64);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = pal.glow;
  ctx.fillRect(5, -71, 10, 4);
  ctx.restore();

  // Front arm & wind blade gauntlet
  let hx = 28;
  let hy = -84 + breathe;
  if (fighter.state === 'block') {
    hx = 26;
    hy = -98;
  } else if (fighter.state === 'victory') {
    hx = 34;
    hy = -142;
  } else if (fighter.state === 'attack' && move) {
    if (move.id === 'jab') {
      hx = phase === 'active' ? 78 : 20;
      hy = -92;
    } else if (move.id === 'heavy') {
      hx = phase === 'windup' ? -12 : phase === 'active' ? 92 : 42;
      hy = phase === 'windup' ? -136 : -82;
    } else if (move.id === 'special') {
      hx = phase === 'active' ? 68 : 16;
      hy = -90;
    }
  }
  drawCapsuleLimb(ctx, 14, -98 + breathe, hx, hy, 12, pal.cloth, pal.outline);

  // Cyan wind-energy blade flare
  ctx.fillStyle = pal.glow;
  ctx.beginPath();
  ctx.arc(hx, hy, 8, 0, Math.PI * 2);
  ctx.fill();
}

function drawBramBody(ctx, fighter, pal, pose) {
  const { t, move, phase } = pose;
  const breathe = Math.sin(t * 0.85) * 3;
  const stomp = fighter.state === 'walk' ? Math.sin(t * 1.7) * 14 : 0;

  // Shoulder Charge brass speed cone & aura
  const isCharging = fighter.state === 'attack' && move && move.id === 'charge' && phase === 'active';
  const isGrabbing = fighter.state === 'attack' && move && move.id === 'grasp';
  const isHeavyArmor = fighter.state === 'attack' && move && (move.id === 'heavy' || move.id === 'charge') && phase === 'windup';

  if (isCharging) {
    ctx.save();
    const cone = ctx.createLinearGradient(0, -90, 125, -90);
    cone.addColorStop(0, 'rgba(232, 185, 60, 0.15)');
    cone.addColorStop(0.6, 'rgba(255, 224, 102, 0.72)');
    cone.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(10, -148);
    ctx.lineTo(126, -92);
    ctx.lineTo(10, -34);
    ctx.closePath();
    ctx.fill();

    // Horizontal rush lines behind Bram
    ctx.strokeStyle = pal.glow;
    ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      const ly = -140 + i * 26;
      ctx.beginPath();
      ctx.moveTo(-115 - (i % 2) * 28, ly);
      ctx.lineTo(-26, ly);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Super armor golden aura ring during heavy / charge windup
  if (isHeavyArmor || fighter.armorFlash > 0) {
    ctx.save();
    ctx.strokeStyle = '#ffe875';
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, -82, 60, 82, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Heavy armored legs (widest stance on roster)
  const sweepActive = fighter.state === 'attack' && move && move.id === 'sweep' && phase === 'active';
  drawCapsuleLimb(ctx, -22, -52, -30 - stomp, -8, 28, pal.secondary, pal.outline);
  drawCapsuleLimb(
    ctx,
    22,
    -52,
    sweepActive ? 86 : 30 + stomp,
    sweepActive ? -20 : -8,
    28,
    pal.primary,
    pal.outline
  );

  // Back giant gauntlet arm
  let backHx = -44;
  let backHy = -72 + breathe;
  if (fighter.state === 'victory') {
    backHx = -56;
    backHy = -164;
  } else if (isGrabbing && phase === 'active') {
    backHx = 78;
    backHy = -112;
  } else if (fighter.state === 'block') {
    backHx = 26;
    backHy = -102;
  }
  drawCapsuleLimb(ctx, -38, -112 + breathe, backHx, backHy, 28, pal.secondary, pal.outline);
  ctx.fillStyle = pal.accent;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 3.5;
  drawRoundedRect(ctx, backHx - 18, backHy - 18, 36, 36, 10);
  ctx.fill();
  ctx.stroke();

  // Hulking iron-and-brass torso
  ctx.save();
  const lean = isCharging ? 0.3 : fighter.state === 'hit' ? -0.18 : 0.04;
  ctx.translate(0, -60 + breathe);
  ctx.rotate(lean);

  const bodyGrad = ctx.createLinearGradient(-44, -70, 44, 10);
  bodyGrad.addColorStop(0, '#555b6d');
  bodyGrad.addColorStop(0.5, pal.primary);
  bodyGrad.addColorStop(1, pal.secondary);
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-50, -70);
  ctx.lineTo(52, -70);
  ctx.lineTo(38, 10);
  ctx.lineTo(-38, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Brass chest harness & belt buckle
  const brassGrad = ctx.createLinearGradient(-40, -66, 40, 10);
  brassGrad.addColorStop(0, '#fff0a0');
  brassGrad.addColorStop(0.45, pal.accent);
  brassGrad.addColorStop(1, '#9e721c');
  ctx.fillStyle = brassGrad;
  ctx.fillRect(-38, -10, 76, 16);
  ctx.strokeRect(-38, -10, 76, 16);
  ctx.beginPath();
  ctx.moveTo(-42, -66);
  ctx.lineTo(-18, -66);
  ctx.lineTo(30, -8);
  ctx.lineTo(10, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Giant dome brass pauldrons (raised neatly when celebrating)
  const pShiftY = fighter.state === 'victory' ? -10 : 0;
  ctx.fillStyle = brassGrad;
  ctx.beginPath();
  ctx.arc(-44, -56 + pShiftY, 23, Math.PI * 0.78, Math.PI * 2.18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(46, -56 + pShiftY, 25, Math.PI * 0.82, Math.PI * 2.22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Riveted iron helmet + brass brow horns
  ctx.fillStyle = pal.secondary;
  drawRoundedRect(ctx, -22, -102, 44, 34, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = pal.glow;
  ctx.fillRect(0, -89, 16, 6);

  ctx.fillStyle = brassGrad;
  ctx.beginPath();
  ctx.moveTo(-20, -96);
  ctx.lineTo(-34, -112);
  ctx.lineTo(-12, -102);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(20, -96);
  ctx.lineTo(34, -112);
  ctx.lineTo(12, -102);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Front colossal piston gauntlet
  let hx = 44;
  let hy = -78 + breathe;
  if (fighter.state === 'block') {
    hx = 36;
    hy = -104;
  } else if (fighter.state === 'victory') {
    hx = 58;
    hy = -168;
  } else if (fighter.state === 'attack' && move) {
    if (move.id === 'jab') {
      hx = phase === 'active' ? 84 : 18;
      hy = -94;
    } else if (move.id === 'heavy') {
      hx = phase === 'windup' ? -26 : phase === 'active' ? 98 : 48;
      hy = phase === 'windup' ? -172 : phase === 'active' ? -68 : -88;
    } else if (move.id === 'charge') {
      hx = 68;
      hy = -84;
    } else if (move.id === 'grasp') {
      hx = phase === 'active' ? 92 : 24;
      hy = -86;
    } else if (move.id === 'air') {
      hx = 74;
      hy = -56;
    }
  }
  drawCapsuleLimb(ctx, 36, -110 + breathe, hx, hy, 30, pal.primary, pal.outline);

  // Oversized brass iron fist
  ctx.fillStyle = pal.accent;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, hx - 22, hy - 22, 44, 44, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = pal.glow;
  ctx.fillRect(hx - 8, hy - 12, 16, 8);
}

function drawLiraBody(ctx, fighter, pal, pose) {
  const { t, move, phase } = pose;
  const hover = Math.sin(t * 1.4) * 5;
  const stride = fighter.state === 'walk' ? Math.sin(t * 2.0) * 14 : 0;

  // Floating luminous star-crest halo behind Lira's head/shoulders
  ctx.save();
  ctx.translate(-4, -124 + hover);
  ctx.rotate(t * 0.6);
  ctx.strokeStyle = pal.glow;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
    ctx.lineTo(Math.cos(a) * 34, Math.sin(a) * 34);
    ctx.stroke();
  }
  ctx.restore();

  // Flowing astral violet cloak behind body
  ctx.save();
  const cloakSway = Math.sin(t * 2.1) * 10;
  ctx.fillStyle = pal.secondary;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-16, -118 + hover);
  ctx.quadraticCurveTo(-48 + cloakSway * 0.4, -70, -44 + cloakSway, -10);
  ctx.lineTo(6, -16);
  ctx.lineTo(14, -112 + hover);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Silver hem border
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-44 + cloakSway, -10);
  ctx.lineTo(6, -16);
  ctx.stroke();
  ctx.restore();

  // Tall slender legs
  drawCapsuleLimb(ctx, -7, -56, -14 - stride, -6, 11, pal.secondary, pal.outline);
  drawCapsuleLimb(ctx, 8, -56, 14 + stride, -6, 11, pal.primary, pal.outline);

  // Tall slender torso + silver collar
  ctx.save();
  const lean = fighter.state === 'hit' ? -0.22 : fighter.state === 'attack' ? 0.08 : 0.02;
  ctx.translate(0, -64 + hover);
  ctx.rotate(lean);

  ctx.fillStyle = pal.primary;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-17, -56);
  ctx.lineTo(18, -56);
  ctx.lineTo(13, 14);
  ctx.lineTo(-14, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Silver star-mantle & pointed astral collar
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.moveTo(-26, -64);
  ctx.lineTo(-6, -46);
  ctx.lineTo(6, -46);
  ctx.lineTo(24, -64);
  ctx.lineTo(14, -40);
  ctx.lineTo(-14, -40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head + silver crescent circlet
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(1, -72, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = pal.primary;
  ctx.beginPath();
  ctx.arc(-1, -75, 15, Math.PI * 0.85, Math.PI * 2.1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.moveTo(4, -92);
  ctx.lineTo(10, -82);
  ctx.lineTo(-2, -82);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Starlight Staff & front arm (distinctive long reach!)
  let staffTipX = 56;
  let staffTipY = -126 + hover;
  let handX = 24;
  let handY = -92 + hover;
  if (fighter.state === 'victory') {
    handX = 26;
    handY = -132;
    staffTipX = 36;
    staffTipY = -190;
  } else if (fighter.state === 'block') {
    handX = 28;
    handY = -96;
    staffTipX = 32;
    staffTipY = -148;
  } else if (fighter.state === 'attack' && move) {
    if (move.id === 'jab') {
      handX = phase === 'active' ? 54 : 18;
      handY = -96;
      staffTipX = phase === 'active' ? 128 : 56;
      staffTipY = -96;
    } else if (move.id === 'sweep') {
      handX = 38;
      handY = -66;
      staffTipX = phase === 'active' ? 132 : 70;
      staffTipY = -28;
    } else if (move.id === 'heavy') {
      handX = phase === 'active' ? 62 : 12;
      handY = -96;
      staffTipX = phase === 'active' ? 156 : 36;
      staffTipY = -96;
    } else if (move.id === 'lance' || move.id === 'trap' || move.id === 'starfall') {
      handX = 42;
      handY = move.id === 'starfall' ? -136 : -98;
      staffTipX = move.id === 'starfall' ? 54 : 106;
      staffTipY = move.id === 'starfall' ? -184 : -98;
    } else if (move.id === 'air') {
      handX = 36;
      handY = -72;
      staffTipX = 114;
      staffTipY = -56;
    }
  }

  drawCapsuleLimb(ctx, 12, -102 + hover, handX, handY, 10, pal.primary, pal.outline);

  // Staff shaft
  const tailX = handX - (staffTipX - handX) * 0.45;
  const tailY = handY - (staffTipY - handY) * 0.45;
  drawCapsuleLimb(ctx, tailX, tailY, staffTipX, staffTipY, 6, pal.accent, pal.outline);

  // Glowing 4-point star gem at staff tip
  ctx.save();
  ctx.translate(staffTipX, staffTipY);
  const starGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
  starGlow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  starGlow.addColorStop(0.5, 'rgba(212, 166, 255, 0.65)');
  starGlow.addColorStop(1, 'rgba(140, 80, 255, 0)');
  ctx.fillStyle = starGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 12 : 4.5;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFighterModel(ctx, fighter, pal, pose) {
  if (fighter.id === 'sera') drawSeraBody(ctx, fighter, pal, pose);
  else if (fighter.id === 'bram') drawBramBody(ctx, fighter, pal, pose);
  else if (fighter.id === 'lira') drawLiraBody(ctx, fighter, pal, pose);
  else drawRukaBody(ctx, fighter, pal, pose);
}

const FIGHTER_RENDER_SCALE = 1.28;

function drawFighter(ctx, fighter) {
  // Soft grounded shadow
  const airRatio = Math.max(0.35, 1 - (FLOOR_Y - fighter.y) / 360);
  ctx.save();
  ctx.fillStyle = 'rgba(6, 5, 12, 0.62)';
  ctx.beginPath();
  ctx.ellipse(
    fighter.x,
    FLOOR_Y + 6,
    fighter.def.width * 0.78 * airRatio,
    15 * airRatio,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  // Afterimages (dash & Shoulder Charge)
  for (const ghost of fighter.afterimages) {
    ctx.save();
    ctx.globalAlpha = ghost.alpha * 0.48;
    ctx.translate(ghost.x, ghost.y);
    ctx.scale(ghost.facing * FIGHTER_RENDER_SCALE, FIGHTER_RENDER_SCALE);
    const ghostPal = {
      ...fighter.palette,
      primary: fighter.palette.glow,
      secondary: fighter.palette.accent,
      skin: fighter.palette.glow,
      cloth: fighter.palette.glow,
    };
    drawFighterModel(ctx, fighter, ghostPal, { t: fighter.animPhase, move: null, phase: 'neutral', progress: 0 });
    ctx.restore();
  }

  // Main fighter transform (knockdown / KO lays flat on arena floor)
  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.scale(fighter.facing * FIGHTER_RENDER_SCALE, FIGHTER_RENDER_SCALE);

  if (fighter.state === 'ko' || fighter.state === 'knockdown') {
    const grounded = fighter.y >= FLOOR_Y - 2;
    ctx.translate(0, grounded ? -20 : -58);
    ctx.rotate(grounded ? -Math.PI * 0.48 : -Math.PI * 0.3);
    ctx.translate(0, 60);
  }

  const pose = computePose(fighter);
  const pal =
    fighter.hitFlash > 4
      ? {
          ...fighter.palette,
          primary: '#ffffff',
          secondary: '#ffd4c4',
          accent: '#ffffff',
          skin: '#ffffff',
          cloth: '#ffffff',
        }
      : fighter.palette;

  drawFighterModel(ctx, fighter, pal, pose);

  // Readable hexagonal energy block shield when guarding
  if (fighter.state === 'block') {
    ctx.save();
    const pulse = fighter.blockFlash > 0 ? 1.15 : 1.0;
    const shieldGrad = ctx.createRadialGradient(48, -86, 8, 48, -86, 68 * pulse);
    shieldGrad.addColorStop(0, 'rgba(220, 254, 255, 0.9)');
    shieldGrad.addColorStop(0.52, 'rgba(84, 224, 255, 0.5)');
    shieldGrad.addColorStop(1, 'rgba(40, 140, 255, 0)');
    ctx.fillStyle = shieldGrad;
    ctx.beginPath();
    ctx.ellipse(48, -86, 38 * pulse, 70 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#d4fdff';
    ctx.lineWidth = fighter.blockFlash > 0 ? 5 : 3.5;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const px = 48 + Math.cos(a) * 28 * pulse;
      const py = -86 + Math.sin(a) * 60 * pulse;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // Victory golden spotlight aura
  if (fighter.state === 'victory') {
    ctx.save();
    const beam = ctx.createLinearGradient(0, -340, 0, 0);
    beam.addColorStop(0, 'rgba(255, 232, 140, 0)');
    beam.addColorStop(0.5, 'rgba(255, 224, 120, 0.16)');
    beam.addColorStop(1, 'rgba(255, 200, 70, 0.34)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-45, -340);
    ctx.lineTo(45, -340);
    ctx.lineTo(88, 6);
    ctx.lineTo(-88, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawProjectilesAndTraps(ctx, match) {
  // Orbit Traps (Lira)
  for (const tr of match.traps) {
    ctx.save();
    ctx.translate(tr.x, tr.y);
    const armed = tr.age >= tr.armFrames;
    const pulse = 1 + Math.sin(tr.age * 0.22) * 0.12;
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, tr.radius * 1.45 * pulse);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    glow.addColorStop(0.45, armed ? 'rgba(195, 130, 255, 0.65)' : 'rgba(150, 120, 220, 0.3)');
    glow.addColorStop(1, 'rgba(120, 60, 240, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, tr.radius * 1.45 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(tr.age * 0.08);
    ctx.strokeStyle = armed ? '#f0d8ff' : '#9c7cd9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, tr.radius * 0.85, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? 15 : 6;
      const a = (i * Math.PI) / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Projectiles
  for (const p of match.projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const angle = Math.atan2(p.vy, p.vx);
    ctx.rotate(angle);

    if (p.style === 'starLance' || p.style === 'starfallShard') {
      // Piercing starlight spear + long luminous tail
      const tailLen = p.style === 'starLance' ? 128 : 96;
      const grad = ctx.createLinearGradient(-tailLen, 0, 32, 0);
      grad.addColorStop(0, 'rgba(176, 118, 255, 0)');
      grad.addColorStop(0.55, p.color);
      grad.addColorStop(1, '#ffffff');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-tailLen, 0);
      ctx.lineTo(8, -16);
      ctx.lineTo(38, 0);
      ctx.lineTo(8, 16);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-tailLen * 0.55, 0);
      ctx.lineTo(10, -7);
      ctx.lineTo(34, 0);
      ctx.lineTo(10, 7);
      ctx.closePath();
      ctx.fill();
    } else {
      // Echo Bolt (Gale teal or Magma orange) with comet tail + crackling outer halo
      const tailLen = 96;
      const trail = ctx.createLinearGradient(-tailLen, 0, p.radius, 0);
      trail.addColorStop(0, 'rgba(255, 255, 255, 0)');
      trail.addColorStop(0.6, p.color);
      trail.addColorStop(1, p.core);
      ctx.fillStyle = trail;
      ctx.beginPath();
      ctx.moveTo(-tailLen, 0);
      ctx.quadraticCurveTo(-18, -p.radius * 1.15, p.radius * 1.1, 0);
      ctx.quadraticCurveTo(-18, p.radius * 1.15, -tailLen, 0);
      ctx.closePath();
      ctx.fill();

      const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, p.radius * 2.1);
      halo.addColorStop(0, p.core);
      halo.addColorStop(0.45, p.color);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.core;
      ctx.beginPath();
      ctx.arc(4, 0, p.radius * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawSparksAndParticles(ctx, match) {
  // Dust and sparks particles
  for (const pt of match.particles) {
    const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = pt.kind === 'dust' ? alpha * 0.55 : alpha;
    ctx.fillStyle = pt.color;
    if (pt.kind === 'dust') {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (0.6 + 0.7 * (pt.life / pt.maxLife)), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.translate(pt.x, pt.y);
      ctx.rotate(Math.atan2(pt.vy, pt.vx));
      ctx.fillRect(-pt.size * 1.5, -pt.size * 0.45, pt.size * 3.0, pt.size * 0.9);
    }
    ctx.restore();
  }

  // Explosive asymmetric impact bursts, blooms & directional shockwaves
  for (const sp of match.sparks) {
    const ratio = sp.frame / sp.maxFrames;
    const alpha = Math.max(0, 1 - ratio * 0.92);
    const big = sp.type === 'heavy' || sp.type === 'grab';
    const baseRadius = (big ? 92 : 58) * (0.55 + ratio * 0.9);

    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.globalAlpha = alpha;

    // Luminous radial bloom behind spark
    const bloom = ctx.createRadialGradient(0, 0, 4, 0, 0, baseRadius * 1.45);
    bloom.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    bloom.addColorStop(0.35, sp.type === 'block' ? 'rgba(110, 245, 255, 0.72)' : sp.color + 'cc');
    bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Jagged asymmetric comic/arcade impact spikes (not uniform wagon-wheel spokes!)
    const spikes = sp.type === 'block' ? 7 : big ? 11 : 8;
    ctx.rotate(sp.angle);
    ctx.fillStyle = sp.color;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const vary = i % 4 === 0 ? 1.38 : i % 2 === 0 ? 0.88 : 0.24;
      const r = baseRadius * vary;
      const a = (i * Math.PI) / spikes;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();

    // Inner razor white flash star
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? baseRadius * 0.72 : baseRadius * 0.16;
      const a = (i * Math.PI) / 4 + 0.2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();

    // Crisp outer shockwave arc (semi-elliptical impact ripple)
    ctx.strokeStyle = sp.type === 'block' ? '#c8fcff' : '#fff6d6';
    ctx.lineWidth = (big ? 5 : 3.5) * (1 - ratio * 0.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, baseRadius * 0.55, baseRadius * 1.05, 0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Floating combat callouts (GUARD, ARMOR!, IRON GRASP!, TRAP BURST!)
  for (const c of match.callouts) {
    const alpha = Math.min(1, (1 - c.life / c.maxLife) * 1.6);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '900 24px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0e0a16';
    ctx.strokeText(c.text, c.x, c.y);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
    ctx.restore();
  }
}

function drawHud(ctx, match, arcadeLadder) {
  const [p1, p2] = match.fighters;
  const barW = 468;
  const barH = 30;
  const barY = 30;
  const p1X = 56;
  const p2X = GAME_WIDTH - 56 - barW;

  ctx.save();

  // Top dark backing strip for readability against bright skies
  const topGrad = ctx.createLinearGradient(0, 0, 0, 128);
  topGrad.addColorStop(0, 'rgba(8, 7, 16, 0.84)');
  topGrad.addColorStop(0.75, 'rgba(8, 7, 16, 0.42)');
  topGrad.addColorStop(1, 'rgba(8, 7, 16, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, GAME_WIDTH, 128);

  // P1 Health Bar (depletes toward center)
  drawRoundedRect(ctx, p1X - 3, barY - 3, barW + 6, barH + 6, 7);
  ctx.fillStyle = '#0c0a14';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.stroke();

  const p1Ratio = Math.max(0, p1.hp / p1.maxHp);
  const p1DrainRatio = Math.max(0, p1.displayHp / p1.maxHp);
  const p1DrainW = Math.round(barW * p1DrainRatio);
  const p1FillW = Math.round(barW * p1Ratio);

  if (p1DrainW > 0) {
    ctx.fillStyle = HUD_COLORS.drainBar;
    ctx.fillRect(p1X + (barW - p1DrainW), barY, p1DrainW, barH);
  }
  if (p1FillW > 0) {
    const g1 = ctx.createLinearGradient(0, barY, 0, barY + barH);
    g1.addColorStop(0, p1.palette.glow);
    g1.addColorStop(0.35, p1.palette.banner);
    g1.addColorStop(1, '#9c2510');
    ctx.fillStyle = g1;
    ctx.fillRect(p1X + (barW - p1FillW), barY, p1FillW, barH);
  }

  // P2 Health Bar (depletes toward center)
  drawRoundedRect(ctx, p2X - 3, barY - 3, barW + 6, barH + 6, 7);
  ctx.fillStyle = '#0c0a14';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.stroke();

  const p2Ratio = Math.max(0, p2.hp / p2.maxHp);
  const p2DrainRatio = Math.max(0, p2.displayHp / p2.maxHp);
  const p2DrainW = Math.round(barW * p2DrainRatio);
  const p2FillW = Math.round(barW * p2Ratio);

  if (p2DrainW > 0) {
    ctx.fillStyle = HUD_COLORS.drainBar;
    ctx.fillRect(p2X, barY, p2DrainW, barH);
  }
  if (p2FillW > 0) {
    const g2 = ctx.createLinearGradient(0, barY, 0, barY + barH);
    g2.addColorStop(0, p2.palette.glow);
    g2.addColorStop(0.35, p2.palette.banner);
    g2.addColorStop(1, '#1b3d6b');
    ctx.fillStyle = g2;
    ctx.fillRect(p2X, barY, p2FillW, barH);
  }

  // Meter bars under health bars
  const meterY = barY + barH + 8;
  const meterH = 12;
  const meterW = 330;

  // P1 Meter
  ctx.fillStyle = '#12101f';
  ctx.fillRect(p1X, meterY, meterW, meterH);
  const p1m = Math.round((p1.meter / METER_MAX) * meterW);
  ctx.fillStyle = p1.meter >= 100 ? HUD_COLORS.meterMax : p1.meter >= 50 ? HUD_COLORS.meterReady : HUD_COLORS.meterCharge;
  ctx.fillRect(p1X, meterY, p1m, meterH);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(p1X, meterY, meterW, meterH);
  // 25/50/75 meter ticks
  for (let tick = 1; tick <= 3; tick++) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(p1X + (meterW * tick) / 4, meterY, 2, meterH);
  }

  // P2 Meter
  const p2MeterX = p2X + barW - meterW;
  ctx.fillStyle = '#12101f';
  ctx.fillRect(p2MeterX, meterY, meterW, meterH);
  const p2m = Math.round((p2.meter / METER_MAX) * meterW);
  ctx.fillStyle = p2.meter >= 100 ? HUD_COLORS.meterMax : p2.meter >= 50 ? HUD_COLORS.meterReady : HUD_COLORS.meterCharge;
  ctx.fillRect(p2MeterX + (meterW - p2m), meterY, p2m, meterH);
  ctx.strokeRect(p2MeterX, meterY, meterW, meterH);
  for (let tick = 1; tick <= 3; tick++) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(p2MeterX + (meterW * tick) / 4, meterY, 2, meterH);
  }

  // Fighter names & role labels
  ctx.font = '900 24px Impact, "Arial Black", sans-serif';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#090710';
  ctx.textAlign = 'left';
  ctx.strokeText(`${p1.name}`, p1X, barY - 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${p1.name}`, p1X, barY - 6);

  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = p1.palette.glow;
  ctx.fillText(p1.def.role.toUpperCase(), p1X + 92, barY - 8);

  const p2Tag = match.mode === 'arcade' ? `${p2.name} (CPU)` : match.mode === 'training' ? `${p2.name} (DUMMY)` : p2.name;
  ctx.font = '900 24px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'right';
  ctx.strokeText(p2Tag, p2X + barW, barY - 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(p2Tag, p2X + barW, barY - 6);

  const p2NameWidth = ctx.measureText(p2Tag).width;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = p2.palette.glow;
  ctx.fillText(p2.def.role.toUpperCase(), p2X + barW - p2NameWidth - 14, barY - 8);

  // Round win pips
  for (let i = 0; i < match.roundsToWin; i++) {
    const px1 = p1X + barW - 14 - i * 24;
    ctx.beginPath();
    ctx.arc(px1, meterY + 7, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < match.p1Rounds ? HUD_COLORS.pipActive : HUD_COLORS.pipEmpty;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    const px2 = p2X + 14 + i * 24;
    ctx.beginPath();
    ctx.arc(px2, meterY + 7, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < match.p2Rounds ? HUD_COLORS.pipActive : HUD_COLORS.pipEmpty;
    ctx.fill();
    ctx.stroke();
  }

  // Center Timer Badge
  const cx = GAME_WIDTH / 2;
  drawRoundedRect(ctx, cx - 50, 14, 100, 66, 12);
  ctx.fillStyle = '#120e1e';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffd459';
  ctx.stroke();

  const sec = match.mode === 'training' ? 'INF' : String(Math.ceil(match.timerFrames / 60)).padStart(2, '0');
  ctx.font = '900 38px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = sec !== 'INF' && Number(sec) <= 10 ? '#ff5c4d' : HUD_COLORS.timerText;
  ctx.fillText(sec, cx, 60);

  // Round label beneath timer
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd459';
  const roundLabel =
    match.mode === 'training'
      ? 'TRAINING LAB'
      : `ROUND ${match.roundNumber}`;
  ctx.fillText(roundLabel, cx, 96);

  // Arcade Ladder compact badge & 3-rung progression bar when in Arcade mode
  if (match.mode === 'arcade' && arcadeLadder) {
    const boxW = 390;
    const boxH = 40;
    const bx = cx - boxW / 2;
    const by = 104;
    drawRoundedRect(ctx, bx, by, boxW, boxH, 10);
    ctx.fillStyle = 'rgba(12, 16, 32, 0.88)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#6be3ff';
    ctx.stroke();

    const rungNum = arcadeLadder.currentRung + 1;
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8ef0ff';
    ctx.fillText(`ARCADE — STAGE ${rungNum}/3`, bx + 14, by + 25);

    // 3 ladder medallions
    for (let i = 0; i < arcadeLadder.rungs.length; i++) {
      const r = arcadeLadder.rungs[i];
      const def = getFighterDef(r.opponentId);
      const rx = bx + 178 + i * 68;
      const ry = by + 8;
      drawRoundedRect(ctx, rx, ry, 60, 24, 6);
      ctx.fillStyle = r.cleared
        ? '#1f6e50'
        : i === arcadeLadder.currentRung
          ? '#ffd459'
          : '#212842';
      ctx.fill();
      ctx.font = '800 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = i === arcadeLadder.currentRung ? '#120e1e' : '#f2f7ff';
      ctx.fillText(r.cleared ? `✓ ${def.name}` : def.name, rx + 30, ry + 16);
    }
  }

  // Active Combo Counters
  if (p1.comboCount >= 2 && p1.comboDisplayTimer > 0) {
    ctx.textAlign = 'left';
    ctx.font = '900 32px Impact, "Arial Black", sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0e0a16';
    ctx.strokeText(`${p1.comboCount} HIT COMBO!`, 62, 148);
    ctx.fillStyle = '#ffe059';
    ctx.fillText(`${p1.comboCount} HIT COMBO!`, 62, 148);
  }
  if (p2.comboCount >= 2 && p2.comboDisplayTimer > 0) {
    ctx.textAlign = 'right';
    ctx.font = '900 32px Impact, "Arial Black", sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0e0a16';
    ctx.strokeText(`${p2.comboCount} HIT COMBO!`, GAME_WIDTH - 62, 148);
    ctx.fillStyle = '#78f5ff';
    ctx.fillText(`${p2.comboCount} HIT COMBO!`, GAME_WIDTH - 62, 148);
  }

  ctx.restore();
}

function drawPhaseBanner(ctx, match) {
  let title = '';
  let subtitle = '';
  let accent = '#ffd459';

  if (match.phase === 'intro') {
    if (match.phaseTimer > 30) {
      title = `ROUND ${match.roundNumber}`;
      subtitle = 'READY';
      accent = '#ffd459';
    } else {
      title = 'FIGHT!';
      subtitle = '';
      accent = '#ff6a33';
    }
  } else if (match.phase === 'ko' || match.phase === 'roundEnd') {
    title = match.endReason === 'TIME UP' ? 'TIME UP!' : 'K.O.!';
    if (match.winnerSlot === 0 || match.winnerSlot === 1) {
      const winFighter = match.fighters[match.winnerSlot];
      subtitle = `${winFighter.name} WINS ROUND ${match.roundNumber}`;
      accent = winFighter.palette.banner;
    } else {
      subtitle = 'DOUBLE DRAW';
    }
  }

  if (!title) return;

  ctx.save();
  const cx = GAME_WIDTH / 2;
  const cy = 248;

  // Dramatic dark angled ribbon behind banner
  ctx.fillStyle = 'rgba(10, 7, 18, 0.78)';
  ctx.beginPath();
  ctx.moveTo(0, cy - 72);
  ctx.lineTo(GAME_WIDTH, cy - 88);
  ctx.lineTo(GAME_WIDTH, cy + 74);
  ctx.lineTo(0, cy + 58);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, cy - 72);
  ctx.lineTo(GAME_WIDTH, cy - 88);
  ctx.moveTo(0, cy + 58);
  ctx.lineTo(GAME_WIDTH, cy + 74);
  ctx.stroke();

  // Giant high-contrast impact title
  ctx.textAlign = 'center';
  ctx.font = '900 108px Impact, "Arial Black", sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#120a1c';
  ctx.strokeText(title, cx, cy + 20);

  const textGrad = ctx.createLinearGradient(0, cy - 60, 0, cy + 30);
  textGrad.addColorStop(0, '#fff9d6');
  textGrad.addColorStop(0.55, accent);
  textGrad.addColorStop(1, '#d93818');
  ctx.fillStyle = textGrad;
  ctx.fillText(title, cx, cy + 20);

  if (subtitle) {
    ctx.font = '900 28px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#0c0814';
    ctx.strokeText(subtitle, cx, cy + 56);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(subtitle, cx, cy + 56);
  }
  ctx.restore();
}

function drawControlsFooter(ctx, match) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 7, 15, 0.72)';
  ctx.fillRect(0, GAME_HEIGHT - 30, GAME_WIDTH, 30);
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = '#cbd4e8';
  ctx.textAlign = 'center';
  const text =
    match.mode === 'versus'
      ? 'P1: A/D Move • W Jump • S Block • F Jab • G Sweep • H Heavy • J Skill (2x A/D Dash)   |   P2: ←/→ Move • ↑ Jump • ↓ Block • , Jab • . Sweep • / Heavy • RShift Skill   |   R Rematch • M Mute • Esc Menu'
      : 'P1: A/D Move • W Jump • S Block • F Jab • G Sweep • H Heavy • J Skill (Fwd+J / Back+J Variants) • 2x A/D Dash   |   R Rematch • M Mute • Esc Menu';
  ctx.fillText(text, GAME_WIDTH / 2, GAME_HEIGHT - 11);
  ctx.restore();
}

export function renderMatchFrame(ctx, match, arcadeLadder = null, showHud = true) {
  const timeSeconds = match.frameCount / 60;
  ctx.save();
  ctx.translate(match.shakeX, match.shakeY);

  drawStage(ctx, match.stageId, timeSeconds);

  // Draw fighters (draw defeated fighter first so victor stands cleanly in front)
  const order =
    match.fighters[0].state === 'ko'
      ? [match.fighters[0], match.fighters[1]]
      : [match.fighters[1], match.fighters[0]];
  for (const f of order) {
    drawFighter(ctx, f);
  }

  drawProjectilesAndTraps(ctx, match);
  drawSparksAndParticles(ctx, match);
  ctx.restore();

  if (showHud) {
    drawHud(ctx, match, arcadeLadder);
    drawPhaseBanner(ctx, match);
    drawControlsFooter(ctx, match);
  }
}

// Renders a clean procedural fighter portrait inside Character Select cards.
export function renderFighterPortrait(canvas, fighterId, useAlt = false) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const def = getFighterDef(fighterId);
  const pal = useAlt ? def.altPalette : def.palette;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Radial archetype backdrop
  const bg = ctx.createRadialGradient(
    canvas.width * 0.5,
    canvas.height * 0.45,
    10,
    canvas.width * 0.5,
    canvas.height * 0.5,
    canvas.width * 0.65
  );
  bg.addColorStop(0, pal.banner + '55');
  bg.addColorStop(1, '#100d1c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Diagonal light accent slash
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.beginPath();
  ctx.moveTo(0, canvas.height * 0.72);
  ctx.lineTo(canvas.width, canvas.height * 0.25);
  ctx.lineTo(canvas.width, canvas.height * 0.42);
  ctx.lineTo(0, canvas.height * 0.88);
  ctx.closePath();
  ctx.fill();

  const mockFighter = {
    id: def.id,
    def,
    palette: pal,
    state: 'idle',
    moveId: null,
    moveFrame: 0,
    armorFlash: 0,
    animPhase: 0.7,
    afterimages: [],
  };

  ctx.save();
  ctx.translate(canvas.width * 0.5, canvas.height - 10);
  const scale = def.id === 'bram' ? 0.86 : def.id === 'ruka' ? 0.92 : 0.98;
  ctx.scale(scale, scale);
  drawFighterModel(ctx, mockFighter, pal, { t: 0.8, move: null, phase: 'neutral', progress: 0 });
  ctx.restore();
}
