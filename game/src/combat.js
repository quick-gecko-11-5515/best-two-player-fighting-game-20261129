/**
 * Core fighting simulation: fighter state machines, hitbox/hurtbox resolution,
 * blocking, hitstop, Echo Bolt projectiles, knockdowns, particles, round timer,
 * and best-of-3 round scoring.
 */

import { STAGE, MATCH, PHYSICS, METER } from './config.js';
import { FIGHTER_ROSTER, getFighterPalette } from './fighters.js';
import { getMoveSpec } from './moves.js';
import { createSeededRng } from './random.js';

export function createFighterState(slot, fighterId, useAltPalette = false) {
  const spec = FIGHTER_ROSTER[fighterId];
  const isP1 = slot === 0;
  return {
    slot,
    fighterId,
    name: spec.name,
    useAltPalette,
    x: isP1 ? STAGE.SPAWN_P1_X : STAGE.SPAWN_P2_X,
    y: STAGE.GROUND_Y,
    vx: 0,
    vy: 0,
    facing: isP1 ? 1 : -1,
    hp: spec.maxHp,
    maxHp: spec.maxHp,
    trailHp: spec.maxHp,
    meter: 25,
    state: 'idle',
    stateFrame: 0,
    activeMove: null,
    moveHitConnected: false,
    dashDir: 0,
    dashCooldown: 0,
    stunFrames: 0,
    invulnFrames: 0,
    hitFlash: 0,
    blockFlash: 0,
    comboCount: 0,
    comboTimer: 0,
    afterimages: [],
  };
}

export function createMatchState(p1Id = 'ruka', p2Id = 'sera', seed = 1) {
  const mirror = p1Id === p2Id;
  return {
    seed,
    rng: createSeededRng(seed),
    round: 1,
    wins: [0, 0],
    timerFrames: MATCH.ROUND_SECONDS * 60,
    phase: 'intro', // 'intro' | 'fight' | 'roundEnd' | 'matchEnd'
    phaseFrame: 0,
    roundWinner: -1, // 0, 1, or 2 (draw)
    endReason: '', // 'K.O.!' | 'TIME UP'
    hitstopFrames: 0,
    slowmoFrames: 0,
    slowmoAccum: 0,
    shakeFrames: 0,
    shakePower: 0,
    time: 0,
    fighters: [
      createFighterState(0, p1Id, false),
      createFighterState(1, p2Id, mirror),
    ],
    projectiles: [],
    sparks: [],
    dust: [],
    callouts: [],
  };
}

export function resetForNextRound(match) {
  const p1Id = match.fighters[0].fighterId;
  const p2Id = match.fighters[1].fighterId;
  const mirror = p1Id === p2Id;
  match.round += 1;
  match.timerFrames = MATCH.ROUND_SECONDS * 60;
  match.phase = 'intro';
  match.phaseFrame = 0;
  match.roundWinner = -1;
  match.endReason = '';
  match.hitstopFrames = 0;
  match.slowmoFrames = 0;
  match.shakeFrames = 0;
  match.shakePower = 0;
  match.projectiles = [];
  match.sparks = [];
  match.dust = [];
  match.callouts = [];
  match.fighters = [
    createFighterState(0, p1Id, false),
    createFighterState(1, p2Id, mirror),
  ];
}

function getHurtbox(fighter) {
  const spec = FIGHTER_ROSTER[fighter.fighterId];
  const crouched = fighter.state === 'attack' && fighter.activeMove?.id === 'sweep';
  const h = crouched ? spec.hurtHeight * 0.62 : spec.hurtHeight;
  const w = spec.hurtWidth;
  return {
    x: fighter.x - w * 0.5,
    y: fighter.y - h,
    w,
    h,
  };
}

function getAttackHitbox(fighter) {
  const move = fighter.activeMove;
  if (!move || move.id === 'bolt') return null;
  const f = fighter.stateFrame;
  if (f < move.startup || f >= move.startup + move.active) return null;

  const reachStart = 18;
  const reachEnd = move.range;
  const x1 = fighter.facing > 0 ? fighter.x + reachStart : fighter.x - reachEnd;
  const width = reachEnd - reachStart;
  const y1 = fighter.y - move.heightOffset - move.boxHeight * 0.5;
  return { x: x1, y: y1, w: width, h: move.boxHeight };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function spawnImpactSpark(match, x, y, type, scale = 1, color = '#ffb43b') {
  const count = type === 'block' ? 12 : Math.round(14 * scale);
  const rays = [];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + match.rng.range(-0.22, 0.22);
    const speed = match.rng.range(240, 660) * scale;
    rays.push({
      angle,
      len: match.rng.range(34, 88) * scale,
      speed,
      dist: match.rng.range(6, 18),
      width: match.rng.range(2.5, 5.5) * scale,
    });
  }
  match.sparks.push({
    x,
    y,
    type, // 'hit' | 'block' | 'clash'
    scale,
    color,
    frame: 0,
    maxFrames: type === 'block' ? 14 : 16,
    rays,
  });
}

export function spawnDustBurst(match, x, y, count = 8, dir = 0) {
  for (let i = 0; i < count; i++) {
    match.dust.push({
      x: x + match.rng.range(-24, 24),
      y: y - match.rng.range(2, 16),
      vx: dir * match.rng.range(80, 220) + match.rng.range(-120, 120),
      vy: -match.rng.range(40, 165),
      radius: match.rng.range(10, 26),
      frame: 0,
      maxFrames: match.rng.int(18, 32),
    });
  }
}

export function spawnCallout(match, x, y, text, color) {
  match.callouts.push({
    x,
    y,
    text,
    color,
    frame: 0,
    maxFrames: 36,
  });
}

function addMeter(fighter, amount) {
  fighter.meter = Math.min(METER.MAX, Math.max(0, fighter.meter + amount));
}

function canAcceptAction(fighter) {
  return fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'block';
}

function startMove(match, fighter, moveId, audio) {
  const spec = FIGHTER_ROSTER[fighter.fighterId];
  const move = getMoveSpec(spec, moveId);
  if (!move) return false;
  if (move.meterCost > 0 && fighter.meter < move.meterCost) return false;

  fighter.meter -= move.meterCost;
  fighter.state = 'attack';
  fighter.stateFrame = 0;
  fighter.activeMove = move;
  fighter.moveHitConnected = false;
  fighter.vx = fighter.facing * move.lungeSpeed;
  addMeter(fighter, METER.GAIN_WHIFF);
  audio?.playWhoosh(moveId);
  return true;
}

function spawnEchoBolt(match, shooter, move, audio) {
  const pal = getFighterPalette(shooter);
  const startX = shooter.x + shooter.facing * 98;
  const startY = shooter.y - 138;
  match.projectiles.push({
    ownerSlot: shooter.slot,
    fighterId: shooter.fighterId,
    x: startX,
    y: startY,
    originX: startX,
    vx: shooter.facing * move.projectileSpeed,
    facing: shooter.facing,
    radius: move.projectileRadius,
    move,
    coreColor: pal.boltCore,
    outerColor: pal.boltOuter,
    frame: 0,
    alive: true,
  });
  spawnDustBurst(match, shooter.x, STAGE.GROUND_Y, 5, -shooter.facing);
  audio?.playBoltCast();
}

function applyHitToDefender(match, attacker, defender, move, hitX, hitY, audio) {
  const isBlocking =
    defender.state === 'block' &&
    defender.y >= STAGE.GROUND_Y - 2 &&
    defender.facing !== attacker.facing;

  if (isBlocking) {
    const chip = Math.min(Math.max(0, defender.hp - 1), move.chipDamage);
    defender.hp = Math.max(1, defender.hp - chip);
    defender.stunFrames = move.blockstun;
    defender.blockFlash = 10;
    defender.vx = attacker.facing * move.knockbackX * 0.62;
    addMeter(attacker, METER.GAIN_BLOCK_ATTACKER);
    addMeter(defender, METER.GAIN_BLOCK_DEFENDER);
    match.hitstopFrames = Math.max(match.hitstopFrames, Math.max(3, move.hitstop - 1));
    match.shakeFrames = Math.max(match.shakeFrames, 5);
    match.shakePower = Math.max(match.shakePower, move.shake * 0.45);
    spawnImpactSpark(match, hitX, hitY, 'block', Math.max(1, move.sparkScale * 0.9), '#6ff4ff');
    spawnCallout(match, hitX, hitY - 48, 'BLOCK!', '#7af7ff');
    audio?.playBlock();
    return;
  }

  defender.hp = Math.max(0, defender.hp - move.damage);
  defender.hitFlash = 8;
  defender.activeMove = null;
  defender.vx = attacker.facing * move.knockbackX;
  defender.vy = move.knockbackY;
  addMeter(attacker, METER.GAIN_HIT_ATTACKER);
  addMeter(defender, METER.GAIN_HIT_DEFENDER);

  attacker.comboCount += 1;
  attacker.comboTimer = 78;

  match.hitstopFrames = Math.max(match.hitstopFrames, move.hitstop);
  match.shakeFrames = Math.max(match.shakeFrames, move.id === 'heavy' ? 12 : 7);
  match.shakePower = Math.max(match.shakePower, move.shake);

  const pal = getFighterPalette(attacker);
  spawnImpactSpark(match, hitX, hitY, 'hit', move.sparkScale, pal.accent);

  if (defender.hp <= 0) {
    defender.state = 'ko';
    defender.stateFrame = 0;
    defender.vy = -340;
    defender.vx = attacker.facing * 420;
    match.slowmoFrames = MATCH.KO_SLOWMO_FRAMES;
    match.shakeFrames = 20;
    match.shakePower = 18;
    spawnDustBurst(match, defender.x, STAGE.GROUND_Y, 14, attacker.facing);
    audio?.playKo();
    finishRound(match, attacker.slot, 'K.O.!');
    return;
  }

  if (move.knockdown) {
    defender.state = 'knockdown';
    defender.stateFrame = 0;
    defender.stunFrames = PHYSICS.KNOCKDOWN_FRAMES;
    spawnDustBurst(match, defender.x, STAGE.GROUND_Y, 12, attacker.facing);
    spawnCallout(match, defender.x, defender.y - 165, 'KNOCKDOWN!', '#ff9d3b');
  } else {
    defender.state = 'hit';
    defender.stateFrame = 0;
    defender.stunFrames = move.hitstun;
  }

  if (attacker.comboCount >= 2) {
    spawnCallout(match, hitX, hitY - 58, `${attacker.comboCount} HIT!`, '#ffd559');
  }

  audio?.playHit(move.id);
}

function finishRound(match, winnerSlot, reason) {
  if (match.phase === 'roundEnd' || match.phase === 'matchEnd') return;
  match.phase = 'roundEnd';
  match.phaseFrame = 0;
  match.roundWinner = winnerSlot;
  match.endReason = reason;
  match.projectiles = [];
  if (winnerSlot === 0 || winnerSlot === 1) {
    match.wins[winnerSlot] += 1;
  }
}

function updateFighter(match, fighter, opponent, cmd, dt, audio) {
  const spec = FIGHTER_ROSTER[fighter.fighterId];

  // Trailing health bar smooth decay
  if (fighter.trailHp > fighter.hp) {
    fighter.trailHp = Math.max(fighter.hp, fighter.trailHp - 0.55);
  } else {
    fighter.trailHp = fighter.hp;
  }

  if (fighter.hitFlash > 0) fighter.hitFlash -= 1;
  if (fighter.blockFlash > 0) fighter.blockFlash -= 1;
  if (fighter.invulnFrames > 0) fighter.invulnFrames -= 1;
  if (fighter.dashCooldown > 0) fighter.dashCooldown -= 1;
  if (fighter.comboTimer > 0) {
    fighter.comboTimer -= 1;
    if (fighter.comboTimer === 0) fighter.comboCount = 0;
  }

  // Age dash afterimages
  for (let i = fighter.afterimages.length - 1; i >= 0; i--) {
    fighter.afterimages[i].life -= 1;
    if (fighter.afterimages[i].life <= 0) fighter.afterimages.splice(i, 1);
  }

  const onGround = fighter.y >= STAGE.GROUND_Y - 0.5;
  fighter.stateFrame += 1;

  // Auto-face opponent when grounded and neutral
  if (onGround && (fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'block')) {
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  }

  // Round-end victory/ko posing
  if (match.phase === 'roundEnd' || match.phase === 'matchEnd') {
    if (match.roundWinner === fighter.slot && onGround && fighter.state !== 'victory') {
      fighter.state = 'victory';
      fighter.stateFrame = 0;
      fighter.vx = 0;
    } else if (fighter.hp <= 0) {
      fighter.state = 'ko';
    }
  } else if (match.phase === 'fight') {
    if (fighter.state === 'hit') {
      fighter.stunFrames -= 1;
      if (fighter.stunFrames <= 0 && onGround) {
        fighter.state = 'idle';
        fighter.stateFrame = 0;
      }
    } else if (fighter.state === 'knockdown') {
      fighter.stunFrames -= 1;
      if (fighter.stunFrames <= 0 && onGround) {
        fighter.state = 'idle';
        fighter.stateFrame = 0;
        fighter.invulnFrames = PHYSICS.WAKEUP_INVULN_FRAMES;
      }
    } else if (fighter.state === 'dash') {
      if (fighter.stateFrame % 3 === 1) {
        fighter.afterimages.push({
          x: fighter.x,
          y: fighter.y,
          facing: fighter.facing,
          state: 'dash',
          stateFrame: fighter.stateFrame,
          dashDir: fighter.dashDir,
          fighterId: fighter.fighterId,
          useAltPalette: fighter.useAltPalette,
          life: 11,
          maxLife: 11,
        });
      }
      if (fighter.stateFrame >= PHYSICS.DASH_DURATION) {
        fighter.state = onGround ? 'idle' : 'jump';
        fighter.stateFrame = 0;
        fighter.vx *= 0.45;
      }
    } else if (fighter.state === 'attack' && fighter.activeMove) {
      const m = fighter.activeMove;
      if (m.id === 'bolt' && fighter.stateFrame === m.startup) {
        spawnEchoBolt(match, fighter, m, audio);
      }
      const total = m.startup + m.active + m.recovery;
      if (fighter.stateFrame >= total) {
        fighter.activeMove = null;
        fighter.state = onGround ? 'idle' : 'jump';
        fighter.stateFrame = 0;
      }
    } else if (fighter.state === 'block' && fighter.stunFrames > 0) {
      fighter.stunFrames -= 1;
    } else if (canAcceptAction(fighter) && onGround) {
      // Buffered move execution (priority: bolt > heavy > sweep > jab)
      if (cmd.bufferedMove && startMove(match, fighter, cmd.bufferedMove, audio)) {
        cmd.consumeMove();
      } else if (cmd.dashDir !== 0 && fighter.dashCooldown <= 0) {
        fighter.state = 'dash';
        fighter.stateFrame = 0;
        fighter.dashDir = cmd.dashDir;
        fighter.dashCooldown = PHYSICS.DASH_COOLDOWN;
        fighter.vx = cmd.dashDir * spec.dashSpeed;
        spawnDustBurst(match, fighter.x, STAGE.GROUND_Y, 6, -cmd.dashDir);
        audio?.playDash();
      } else if (cmd.jump) {
        fighter.state = 'jump';
        fighter.stateFrame = 0;
        fighter.vy = spec.jumpVelocity;
        fighter.vx = cmd.moveX * spec.walkSpeed * 0.9;
        spawnDustBurst(match, fighter.x, STAGE.GROUND_Y, 5, 0);
        audio?.playJump();
      } else if (cmd.block) {
        fighter.state = 'block';
        fighter.vx *= 0.65;
      } else if (cmd.moveX !== 0) {
        fighter.state = 'walk';
        const movingForward = cmd.moveX === fighter.facing;
        fighter.vx = cmd.moveX * (movingForward ? spec.walkSpeed : spec.backWalkSpeed);
      } else {
        fighter.state = 'idle';
      }
    } else if (fighter.state === 'jump') {
      // Allow aerial jab/heavy for air combat feel
      if (cmd.bufferedMove && (cmd.bufferedMove === 'jab' || cmd.bufferedMove === 'heavy')) {
        if (startMove(match, fighter, cmd.bufferedMove, audio)) {
          cmd.consumeMove();
        }
      }
    }
  }

  // Integrate physics
  if (!onGround || fighter.vy < 0) {
    fighter.vy += PHYSICS.GRAVITY * dt;
  }
  fighter.x += fighter.vx * dt;
  fighter.y += fighter.vy * dt;

  // Landing on stage floor
  if (fighter.y >= STAGE.GROUND_Y) {
    const landedHard = fighter.vy > 320;
    fighter.y = STAGE.GROUND_Y;
    fighter.vy = 0;
    if (landedHard) {
      spawnDustBurst(match, fighter.x, STAGE.GROUND_Y, fighter.state === 'knockdown' ? 10 : 5, 0);
    }
    if (fighter.state === 'jump') {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
    }
  }

  // Horizontal friction
  if (fighter.state === 'idle' || fighter.state === 'block' || fighter.state === 'attack' || fighter.state === 'hit' || fighter.state === 'knockdown' || fighter.state === 'ko') {
    fighter.vx *= onGround ? PHYSICS.GROUND_FRICTION : PHYSICS.AIR_DRAG;
    if (Math.abs(fighter.vx) < 4) fighter.vx = 0;
  }

  // Stage bounds
  fighter.x = Math.max(STAGE.LEFT_WALL, Math.min(STAGE.RIGHT_WALL, fighter.x));
}

function resolveBodyPushbox(f1, f2) {
  const dx = f2.x - f1.x;
  const dist = Math.abs(dx);
  const overlapY = Math.abs(f1.y - f2.y) < 110;
  if (overlapY && dist < STAGE.MIN_FIGHTER_GAP) {
    const push = (STAGE.MIN_FIGHTER_GAP - dist) * 0.5;
    const dir = dx >= 0 ? 1 : -1;
    f1.x = Math.max(STAGE.LEFT_WALL, Math.min(STAGE.RIGHT_WALL, f1.x - dir * push));
    f2.x = Math.max(STAGE.LEFT_WALL, Math.min(STAGE.RIGHT_WALL, f2.x + dir * push));
  }
}

function updateProjectiles(match, dt, audio) {
  for (let i = match.projectiles.length - 1; i >= 0; i--) {
    const proj = match.projectiles[i];
    proj.frame += 1;
    proj.x += proj.vx * dt;

    if (proj.x < -80 || proj.x > STAGE.WIDTH + 80) {
      proj.alive = false;
    }

    // Projectile vs opponent
    if (proj.alive) {
      const target = match.fighters[1 - proj.ownerSlot];
      if (target.invulnFrames <= 0 && target.state !== 'ko') {
        const hb = getHurtbox(target);
        const pb = {
          x: proj.x - proj.radius,
          y: proj.y - proj.radius,
          w: proj.radius * 2,
          h: proj.radius * 2,
        };
        if (rectsOverlap(pb, hb)) {
          const attacker = match.fighters[proj.ownerSlot];
          applyHitToDefender(match, attacker, target, proj.move, proj.x, proj.y, audio);
          proj.alive = false;
        }
      }
    }

    if (!proj.alive) {
      match.projectiles.splice(i, 1);
    }
  }
}

function updateParticles(match, dt) {
  for (let i = match.sparks.length - 1; i >= 0; i--) {
    const sp = match.sparks[i];
    sp.frame += 1;
    for (const r of sp.rays) {
      r.dist += r.speed * dt;
    }
    if (sp.frame >= sp.maxFrames) match.sparks.splice(i, 1);
  }
  for (let i = match.dust.length - 1; i >= 0; i--) {
    const d = match.dust[i];
    d.frame += 1;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vx *= 0.92;
    d.vy *= 0.92;
    d.radius += 0.45;
    if (d.frame >= d.maxFrames) match.dust.splice(i, 1);
  }
  for (let i = match.callouts.length - 1; i >= 0; i--) {
    const c = match.callouts[i];
    c.frame += 1;
    c.y -= 1.05;
    if (c.frame >= c.maxFrames) match.callouts.splice(i, 1);
  }
}

export function stepMatchSimulation(match, inputs, audio) {
  const dt = MATCH.FIXED_DT;
  match.time += dt;

  if (match.shakeFrames > 0) match.shakeFrames -= 1;

  // Hitstop freezes combat simulation while keeping particles crisp
  if (match.hitstopFrames > 0) {
    match.hitstopFrames -= 1;
    return;
  }

  // KO slow-motion pacing
  if (match.slowmoFrames > 0) {
    match.slowmoFrames -= 1;
    match.slowmoAccum += MATCH.KO_SLOWMO_SCALE;
    if (match.slowmoAccum < 1) {
      updateParticles(match, dt * MATCH.KO_SLOWMO_SCALE);
      return;
    }
    match.slowmoAccum -= 1;
  }

  match.phaseFrame += 1;

  if (match.phase === 'intro') {
    if (match.phaseFrame === 1) audio?.playRoundBell();
    if (match.phaseFrame >= MATCH.INTRO_FRAMES) {
      match.phase = 'fight';
      match.phaseFrame = 0;
      audio?.playFightGo();
    }
  } else if (match.phase === 'fight') {
    if (match.timerFrames > 0) {
      match.timerFrames -= 1;
    } else {
      const [f0, f1] = match.fighters;
      const pct0 = f0.hp / f0.maxHp;
      const pct1 = f1.hp / f1.maxHp;
      const winner = pct0 > pct1 ? 0 : pct1 > pct0 ? 1 : 2;
      finishRound(match, winner, 'TIME UP');
      audio?.playRoundBell();
    }
  } else if (match.phase === 'roundEnd') {
    if (match.phaseFrame === 18) {
      audio?.playVictoryJingle();
    }
    if (match.phaseFrame >= MATCH.ROUND_END_FRAMES) {
      if (match.wins[0] >= MATCH.ROUNDS_TO_WIN || match.wins[1] >= MATCH.ROUNDS_TO_WIN) {
        match.phase = 'matchEnd';
        match.phaseFrame = 0;
      } else {
        resetForNextRound(match);
      }
    }
  }

  const [f0, f1] = match.fighters;
  updateFighter(match, f0, f1, inputs[0], dt, audio);
  updateFighter(match, f1, f0, inputs[1], dt, audio);
  resolveBodyPushbox(f0, f1);

  if (match.phase === 'fight') {
    const pairs = [
      [f0, f1],
      [f1, f0],
    ];
    for (const [atk, def] of pairs) {
      if (atk.state !== 'attack' || atk.moveHitConnected || def.invulnFrames > 0 || def.state === 'ko') {
        continue;
      }
      const box = getAttackHitbox(atk);
      if (!box) continue;
      const hurt = getHurtbox(def);
      if (rectsOverlap(box, hurt)) {
        atk.moveHitConnected = true;
        const hitX = (Math.max(box.x, hurt.x) + Math.min(box.x + box.w, hurt.x + hurt.w)) * 0.5;
        const hitY = (Math.max(box.y, hurt.y) + Math.min(box.y + box.h, hurt.y + hurt.h)) * 0.5;
        applyHitToDefender(match, atk, def, atk.activeMove, hitX, hitY, audio);
      }
    }
    updateProjectiles(match, dt, audio);
  }

  updateParticles(match, dt);
}
