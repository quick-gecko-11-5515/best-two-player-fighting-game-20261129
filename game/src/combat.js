// Core combat simulation: fighter state, movement, hitboxes, super armor, command grabs,
// projectiles, orbit traps, hitstop, screen shake, combo scaling, and round lifecycle.

import {
  AIR_FRICTION,
  CHIP_DAMAGE_RATIO,
  COMBO_SCALING_FLOOR,
  COMBO_SCALING_STEP,
  FIXED_DT,
  FLOOR_Y,
  GRAVITY,
  GROUND_FRICTION,
  HITSTOP_KO,
  KO_SLOWMO_FRAMES,
  KO_SLOWMO_SCALE,
  METER_GAIN_BLOCK,
  METER_GAIN_HIT,
  METER_GAIN_HURT,
  METER_GAIN_WHIFF,
  METER_MAX,
  PUSHBOX_SEPARATION,
  ROUND_END_FRAMES,
  ROUND_INTRO_FRAMES,
  ROUND_TIME_SECONDS,
  ROUNDS_TO_WIN,
  STAGE_LEFT,
  STAGE_RIGHT,
} from './config.js';
import { getFighterDef, getFighterPalette } from './fighters.js';
import { getMoveDef, resolveSpecialMoveId } from './moves.js';
import { createRng } from './random.js';

export function createFighterState(slot, fighterId, x, facing, useAltPalette = false) {
  const def = getFighterDef(fighterId);
  return {
    slot,
    id: def.id,
    name: def.name,
    def,
    palette: getFighterPalette(def.id, useAltPalette),
    useAltPalette,
    x,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: def.maxHp,
    displayHp: def.maxHp,
    maxHp: def.maxHp,
    meter: 25,
    state: 'idle', // idle | walk | jump | dash | block | attack | grabHold | hit | knockdown | ko | victory
    stateTimer: 0,
    jumpsUsed: 0,
    dashCooldown: 0,
    dashDir: 0,
    moveId: null,
    moveFrame: 0,
    moveHasHit: false,
    armorFlash: 0,
    hitFlash: 0,
    blockFlash: 0,
    comboHitsTaken: 0,
    comboCount: 0,
    comboDisplayTimer: 0,
    invulnFrames: 0,
    grabTargetSlot: -1,
    animPhase: slot * 1.7,
    scarfHistory: Array.from({ length: 7 }, () => ({ x, y: FLOOR_Y - 110 })),
    afterimages: [],
    damageScale: 1,
  };
}

export function createMatchState({
  p1Id = 'ruka',
  p2Id = 'sera',
  stageId = 'echoCliffs',
  mode = 'versus',
  seed = 1,
  p1Rounds = 0,
  p2Rounds = 0,
  roundNumber = 1,
  p2DamageScale = 1,
  skipIntro = false,
} = {}) {
  const mirror = p1Id === p2Id;
  const p1 = createFighterState(0, p1Id, 380, 1, false);
  const p2 = createFighterState(1, p2Id, 900, -1, mirror);
  p2.damageScale = p2DamageScale;

  return {
    mode,
    stageId,
    seed,
    rng: createRng(seed),
    roundNumber,
    p1Rounds,
    p2Rounds,
    roundsToWin: ROUNDS_TO_WIN,
    timerFrames: ROUND_TIME_SECONDS * 60,
    phase: skipIntro ? 'fight' : 'intro', // intro | fight | ko | roundEnd | matchEnd
    phaseTimer: skipIntro ? 0 : ROUND_INTRO_FRAMES,
    winnerSlot: -1, // 0, 1, or 2 (draw)
    matchWinnerSlot: -1,
    endReason: '', // 'KO' | 'TIME UP'
    fighters: [p1, p2],
    projectiles: [],
    traps: [],
    sparks: [],
    particles: [],
    callouts: [],
    hitstop: 0,
    slowmoFrames: 0,
    shakePower: 0,
    shakeX: 0,
    shakeY: 0,
    frameCount: 0,
    trainingAutoMeter: mode === 'training',
    lastHitInfo: null,
  };
}

export function resetRoundState(match, skipIntro = false) {
  const p1 = match.fighters[0];
  const p2 = match.fighters[1];
  const mirror = p1.id === p2.id;
  const p2Scale = p2.damageScale;

  match.fighters[0] = createFighterState(0, p1.id, 380, 1, false);
  match.fighters[1] = createFighterState(1, p2.id, 900, -1, mirror);
  match.fighters[1].damageScale = p2Scale;
  if (match.mode === 'training') {
    match.fighters[0].meter = METER_MAX;
    match.fighters[1].meter = METER_MAX;
  }

  match.timerFrames = ROUND_TIME_SECONDS * 60;
  match.phase = skipIntro ? 'fight' : 'intro';
  match.phaseTimer = skipIntro ? 0 : ROUND_INTRO_FRAMES;
  match.winnerSlot = -1;
  match.endReason = '';
  match.projectiles = [];
  match.traps = [];
  match.sparks = [];
  match.particles = [];
  match.callouts = [];
  match.hitstop = 0;
  match.slowmoFrames = 0;
  match.shakePower = 0;
  match.shakeX = 0;
  match.shakeY = 0;
}

export function resetTrainingPositions(match) {
  const [p1, p2] = match.fighters;
  p1.x = 400;
  p1.y = FLOOR_Y;
  p1.vx = 0;
  p1.vy = 0;
  p1.facing = 1;
  p1.hp = p1.maxHp;
  p1.displayHp = p1.maxHp;
  p1.meter = METER_MAX;
  p1.state = 'idle';
  p1.moveId = null;

  p2.x = 880;
  p2.y = FLOOR_Y;
  p2.vx = 0;
  p2.vy = 0;
  p2.facing = -1;
  p2.hp = p2.maxHp;
  p2.displayHp = p2.maxHp;
  p2.meter = METER_MAX;
  p2.state = 'idle';
  p2.moveId = null;

  match.projectiles = [];
  match.traps = [];
  match.callouts = [];
}

function addMeter(fighter, amount) {
  fighter.meter = Math.min(METER_MAX, Math.max(0, fighter.meter + amount));
}

export function spawnSpark(match, x, y, type, color, count = 14) {
  match.sparks.push({
    x,
    y,
    type, // 'hit' | 'heavy' | 'block' | 'armor' | 'grab' | 'star'
    color,
    frame: 0,
    maxFrames: type === 'heavy' || type === 'grab' ? 20 : 14,
    angle: match.rng.range(0, Math.PI * 2),
  });

  for (let i = 0; i < count; i++) {
    const ang = match.rng.range(0, Math.PI * 2);
    const spd = match.rng.range(160, type === 'heavy' || type === 'grab' ? 680 : 440);
    match.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 60,
      size: match.rng.range(2.5, type === 'heavy' ? 7 : 5),
      color: i % 3 === 0 ? '#ffffff' : color,
      life: 0,
      maxLife: match.rng.int(12, 24),
      gravity: 650,
      kind: 'spark',
    });
  }
}

export function spawnDust(match, x, y, dir = 0, count = 7, color = '#cfc4b4') {
  for (let i = 0; i < count; i++) {
    match.particles.push({
      x: x + match.rng.range(-18, 18),
      y: y - match.rng.range(2, 10),
      vx: dir * match.rng.range(40, 160) + match.rng.range(-90, 90),
      vy: -match.rng.range(40, 150),
      size: match.rng.range(6, 15),
      color,
      life: 0,
      maxLife: match.rng.int(18, 32),
      gravity: -20,
      kind: 'dust',
    });
  }
}

export function spawnCallout(match, x, y, text, color = '#ffe566') {
  match.callouts.push({
    x,
    y,
    text,
    color,
    life: 0,
    maxLife: 42,
  });
}

function getHurtbox(fighter) {
  const crouchScale = fighter.state === 'knockdown' || fighter.state === 'ko' ? 0.35 : 1;
  const h = fighter.def.height * crouchScale;
  const w = fighter.def.width * 0.86;
  return {
    left: fighter.x - w / 2,
    right: fighter.x + w / 2,
    top: fighter.y - h,
    bottom: fighter.y,
  };
}

function getMoveHitbox(fighter, move) {
  const dir = fighter.facing;
  const startX = fighter.x + dir * (fighter.def.width * 0.25);
  const endX = fighter.x + dir * move.range;
  const left = Math.min(startX, endX);
  const right = Math.max(startX, endX);
  const cy = fighter.y + move.yOffset;
  return {
    left,
    right,
    top: cy - move.height / 2,
    bottom: cy + move.height / 2,
  };
}

function boxesOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function isArmored(fighter) {
  if (fighter.state !== 'attack' || !fighter.moveId) return false;
  const move = getMoveDef(fighter.id, fighter.moveId);
  if (!move || !move.armorFrames) return false;
  return fighter.moveFrame >= move.armorFrames[0] && fighter.moveFrame <= move.armorFrames[1];
}

function startMove(match, fighter, moveId, audio) {
  const move = getMoveDef(fighter.id, moveId);
  if (!move) return false;
  if (fighter.meter < (move.meterCost || 0)) return false;

  fighter.meter -= move.meterCost || 0;
  fighter.state = 'attack';
  fighter.moveId = moveId;
  fighter.moveFrame = 0;
  fighter.moveHasHit = false;
  fighter.stateTimer = move.startup + move.active + move.recovery;
  addMeter(fighter, METER_GAIN_WHIFF);

  if (move.lungeSpeed) {
    fighter.vx = fighter.facing * move.lungeSpeed;
  } else if (fighter.y >= FLOOR_Y) {
    fighter.vx *= 0.25;
  }

  if (audio) {
    if (move.kind === 'projectile' || move.kind === 'trap' || move.kind === 'starfall') {
      audio.play(move.sound || 'bolt');
    } else {
      audio.play('whoosh');
    }
  }
  return true;
}

function canCancelCurrentMove(fighter, nextMoveId) {
  if (fighter.state !== 'attack' || !fighter.moveHasHit || !fighter.moveId) return false;
  const current = getMoveDef(fighter.id, fighter.moveId);
  if (!current || !current.cancelInto) return false;
  return current.cancelInto.includes(nextMoveId);
}

function applyDamage(match, attacker, defender, move, impactX, impactY, audio, sourceKind = 'strike') {
  const isGrab = move.kind === 'grab';
  const blocking =
    !isGrab &&
    !move.unblockable &&
    defender.state === 'block' &&
    defender.y >= FLOOR_Y;

  if (blocking) {
    const chip = Math.max(1, Math.round(move.damage * CHIP_DAMAGE_RATIO * attacker.damageScale));
    defender.hp = Math.max(1, defender.hp - chip);
    defender.stateTimer = Math.max(defender.stateTimer, move.blockstun);
    defender.blockFlash = 10;
    defender.vx = attacker.facing * move.knockbackX * 0.55;
    addMeter(defender, METER_GAIN_BLOCK);
    addMeter(attacker, Math.round(METER_GAIN_HIT * 0.45));
    match.hitstop = Math.max(match.hitstop, Math.max(3, Math.floor((move.hitstop || 5) * 0.7)));
    match.shakePower = Math.max(match.shakePower, 3);
    spawnSpark(match, impactX, impactY, 'block', '#78e8ff', 10);
    spawnCallout(match, impactX, impactY - 38, 'GUARD', '#78f0ff');
    if (audio) audio.play('block');
    match.lastHitInfo = { attacker: attacker.slot, move: move.name, damage: chip, blocked: true };
    return;
  }

  // Super Armor check (Bram heavy / Shoulder Charge windup)
  if (!isGrab && isArmored(defender)) {
    const armorDmg = Math.max(2, Math.round(move.damage * 0.5 * attacker.damageScale));
    defender.hp = Math.max(1, defender.hp - armorDmg);
    defender.armorFlash = 14;
    addMeter(defender, METER_GAIN_HURT);
    match.hitstop = Math.max(match.hitstop, 5);
    match.shakePower = Math.max(match.shakePower, 5);
    spawnSpark(match, impactX, impactY, 'armor', '#ffe066', 14);
    spawnCallout(match, defender.x, defender.y - defender.def.height - 16, 'ARMOR!', '#ffe066');
    if (audio) audio.play('armor');
    match.lastHitInfo = { attacker: attacker.slot, move: move.name, damage: armorDmg, armored: true };
    return;
  }

  // Combo scaling
  const scale = Math.max(
    COMBO_SCALING_FLOOR,
    1 - defender.comboHitsTaken * COMBO_SCALING_STEP
  );
  const dmg = Math.max(1, Math.round(move.damage * scale * attacker.damageScale));
  defender.hp = Math.max(0, defender.hp - dmg);
  defender.hitFlash = 10;
  defender.comboHitsTaken += 1;
  attacker.comboCount = defender.comboHitsTaken;
  attacker.comboDisplayTimer = 75;

  addMeter(attacker, METER_GAIN_HIT);
  addMeter(defender, METER_GAIN_HURT);

  const knockScale = 1 / defender.def.weight;
  defender.vx = attacker.facing * move.knockbackX * knockScale;
  if (move.knockbackY) {
    defender.vy = move.knockbackY;
    defender.y = Math.min(defender.y, FLOOR_Y - 2);
  }

  if (isGrab) {
    // Iron Grasp slam lift & bounce!
    defender.x = Math.max(STAGE_LEFT + 40, Math.min(STAGE_RIGHT - 40, attacker.x + attacker.facing * 94));
    defender.y = FLOOR_Y - 12;
    defender.vy = -420;
    defender.state = 'knockdown';
    defender.stateTimer = 46;
    spawnSpark(match, defender.x, FLOOR_Y - 28, 'grab', '#ffd654', 24);
    spawnDust(match, defender.x, FLOOR_Y, attacker.facing, 14, '#d9c8a9');
    spawnCallout(match, defender.x, FLOOR_Y - 125, 'IRON GRASP!', '#ffd654');
  } else if (move.knockdown) {
    defender.state = 'knockdown';
    defender.stateTimer = Math.max(30, move.hitstun);
    spawnDust(match, defender.x, FLOOR_Y, attacker.facing, 9, '#cfc4b4');
  } else {
    defender.state = 'hit';
    defender.stateTimer = move.hitstun;
  }

  defender.moveId = null;
  defender.moveFrame = 0;

  const sparkType = isGrab
    ? 'grab'
    : sourceKind === 'star'
      ? 'star'
      : move.damage >= 16
        ? 'heavy'
        : 'hit';
  spawnSpark(
    match,
    impactX,
    impactY,
    sparkType,
    attacker.palette.spark,
    sparkType === 'heavy' || sparkType === 'grab' ? 22 : 14
  );

  match.hitstop = Math.max(match.hitstop, move.hitstop || 5);
  match.shakePower = Math.max(match.shakePower, move.shake || (move.damage >= 15 ? 9 : 4));

  if (audio) audio.play(move.sound || 'hitMed');

  match.lastHitInfo = {
    attacker: attacker.slot,
    move: move.name,
    damage: dmg,
    blocked: false,
    combo: attacker.comboCount,
  };

  if (defender.hp <= 0) {
    if (match.mode === 'training') {
      // Training dummy regenerates automatically instead of ending the session
      defender.hp = defender.maxHp;
      defender.displayHp = defender.maxHp;
      spawnCallout(match, defender.x, defender.y - 140, 'RESET HP', '#7ef7d4');
    } else {
      triggerKO(match, attacker.slot, defender.slot, audio);
    }
  }
}

function triggerKO(match, winnerSlot, loserSlot, audio) {
  const winner = match.fighters[winnerSlot];
  const loser = match.fighters[loserSlot];
  match.phase = 'ko';
  match.phaseTimer = ROUND_END_FRAMES;
  match.winnerSlot = winnerSlot;
  match.endReason = 'KO';
  match.hitstop = HITSTOP_KO;
  match.slowmoFrames = KO_SLOWMO_FRAMES;
  match.shakePower = 18;

  loser.hp = 0;
  loser.state = 'ko';
  loser.vx = winner.facing * 430;
  loser.vy = -380;
  loser.y = Math.min(loser.y, FLOOR_Y - 4);
  loser.moveId = null;

  if (winnerSlot === 0) match.p1Rounds += 1;
  else if (winnerSlot === 1) match.p2Rounds += 1;

  spawnSpark(match, loser.x, loser.y - 78, 'heavy', '#ffdd55', 30);
  if (audio) audio.play('ko');
}

function triggerTimeout(match, audio) {
  const [p1, p2] = match.fighters;
  const p1Ratio = p1.hp / p1.maxHp;
  const p2Ratio = p2.hp / p2.maxHp;
  let winnerSlot = 2;
  if (p1Ratio > p2Ratio) {
    winnerSlot = 0;
    match.p1Rounds += 1;
  } else if (p2Ratio > p1Ratio) {
    winnerSlot = 1;
    match.p2Rounds += 1;
  }
  match.phase = 'roundEnd';
  match.phaseTimer = ROUND_END_FRAMES;
  match.winnerSlot = winnerSlot;
  match.endReason = 'TIME UP';
  if (winnerSlot === 0 || winnerSlot === 1) {
    match.fighters[winnerSlot].state = 'victory';
    match.fighters[1 - winnerSlot].state = 'idle';
  }
  if (audio) audio.play('victory');
}

function spawnProjectileFromMove(match, fighter, move) {
  const p = move.projectile;
  match.projectiles.push({
    ownerSlot: fighter.slot,
    fighterId: fighter.id,
    style: p.style,
    x: fighter.x + fighter.facing * (fighter.def.width * 0.65),
    y: fighter.y + p.yOffset,
    vx: fighter.facing * p.speed,
    vy: 0,
    facing: fighter.facing,
    radius: p.radius,
    ttl: p.ttl,
    age: 0,
    color: fighter.useAltPalette ? fighter.palette.accent : p.color,
    core: p.core,
    move,
  });
}

function spawnTrapFromMove(match, fighter, move) {
  const t = move.trap;
  const tx = Math.max(STAGE_LEFT + 50, Math.min(STAGE_RIGHT - 50, fighter.x + fighter.facing * t.offsetX));
  // Keep at most 2 active traps per fighter
  match.traps = match.traps.filter((tr) => tr.ownerSlot !== fighter.slot).slice(-1);
  match.traps.push({
    ownerSlot: fighter.slot,
    x: tx,
    y: FLOOR_Y + t.yOffset,
    radius: t.radius,
    ttl: t.ttl,
    armFrames: t.armFrames,
    age: 0,
    color: fighter.palette.glow,
    accent: fighter.palette.primary,
    move,
  });
}

function spawnStarfallFromMove(match, fighter, opponent, move) {
  const center = Math.max(STAGE_LEFT + 140, Math.min(STAGE_RIGHT - 140, opponent.x));
  for (let i = 0; i < 5; i++) {
    const offset = (i - 2) * 74;
    match.projectiles.push({
      ownerSlot: fighter.slot,
      fighterId: fighter.id,
      style: 'starfallShard',
      x: Math.max(STAGE_LEFT + 30, Math.min(STAGE_RIGHT - 30, center + offset)),
      y: 70 - i * 42,
      vx: fighter.facing * 90,
      vy: 660,
      facing: fighter.facing,
      radius: 18,
      ttl: 90,
      age: 0,
      color: fighter.palette.glow,
      core: '#ffffff',
      move,
    });
  }
  spawnCallout(match, fighter.x, fighter.y - 165, 'STARFALL!', '#dcb4ff');
}

function updateFighterControl(match, fighter, opponent, cmd, audio) {
  if (fighter.state === 'ko' || fighter.state === 'victory') return;

  const grounded = fighter.y >= FLOOR_Y - 0.5;
  const inHitstun = fighter.state === 'hit' || fighter.state === 'knockdown';

  // Auto-face opponent when neutral
  if (grounded && (fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'block')) {
    if (opponent.x > fighter.x + 8) fighter.facing = 1;
    else if (opponent.x < fighter.x - 8) fighter.facing = -1;
  }

  if (inHitstun) return;

  // Determine requested attack (with cancel support on hit)
  const wantSpecial = cmd.special;
  const wantHeavy = cmd.heavy;
  const wantSweep = cmd.sweep;
  const wantJab = cmd.jab;

  const requestedMove = (() => {
    if (!grounded) {
      if (wantJab || wantSweep || wantHeavy || wantSpecial) return 'air';
      return null;
    }
    if (wantSpecial) return resolveSpecialMoveId(fighter, opponent, cmd.dirX, cmd.block);
    if (wantHeavy) return 'heavy';
    if (wantSweep) return 'sweep';
    if (wantJab) return 'jab';
    return null;
  })();

  if (fighter.state === 'attack') {
    if (requestedMove && canCancelCurrentMove(fighter, requestedMove)) {
      startMove(match, fighter, requestedMove, audio);
    }
    return;
  }

  if (fighter.state === 'dash') {
    if (requestedMove && fighter.stateTimer <= fighter.def.dashFrames - 4) {
      startMove(match, fighter, requestedMove, audio);
    }
    return;
  }

  // Trigger attacks from idle/walk/jump/block
  if (requestedMove) {
    if (startMove(match, fighter, requestedMove, audio)) return;
  }

  // Jump / Double Jump (Lira has 2 jumps)
  if (cmd.jump && fighter.jumpsUsed < fighter.def.maxJumps) {
    const isDouble = fighter.jumpsUsed > 0;
    fighter.vy = fighter.def.jumpVelocity * (isDouble ? 0.88 : 1);
    fighter.y = Math.min(fighter.y, FLOOR_Y - 2);
    fighter.vx = cmd.dirX * fighter.def.walkSpeed * 1.05;
    fighter.jumpsUsed += 1;
    fighter.state = 'jump';
    spawnDust(match, fighter.x, isDouble ? fighter.y : FLOOR_Y, -cmd.dirX, isDouble ? 8 : 6, isDouble ? fighter.palette.glow : '#cfc4b4');
    if (audio) audio.play('jump');
    return;
  }

  // Dash (double-tap left/right)
  if (grounded && cmd.dashDir && fighter.dashCooldown <= 0) {
    fighter.state = 'dash';
    fighter.dashDir = cmd.dashDir;
    fighter.stateTimer = fighter.def.dashFrames;
    fighter.dashCooldown = fighter.def.dashCooldown;
    fighter.vx = cmd.dashDir * fighter.def.dashSpeed;
    spawnDust(match, fighter.x, FLOOR_Y, -cmd.dashDir, 8, fighter.palette.glow);
    if (audio) audio.play('dash');
    return;
  }

  // Block
  if (grounded && cmd.block) {
    fighter.state = 'block';
    fighter.vx *= 0.65;
    return;
  }

  // Ground walk / air drift
  if (grounded) {
    if (cmd.dirX !== 0) {
      const movingForward = cmd.dirX === fighter.facing;
      fighter.vx = cmd.dirX * (movingForward ? fighter.def.walkSpeed : fighter.def.backSpeed);
      fighter.state = 'walk';
    } else {
      fighter.vx *= GROUND_FRICTION;
      if (Math.abs(fighter.vx) < 8) fighter.vx = 0;
      fighter.state = 'idle';
    }
  } else {
    fighter.state = 'jump';
    if (cmd.dirX !== 0) {
      fighter.vx += cmd.dirX * 26;
      const cap = fighter.def.walkSpeed * 1.18;
      fighter.vx = Math.max(-cap, Math.min(cap, fighter.vx));
    } else {
      fighter.vx *= AIR_FRICTION;
    }
  }
}

function updateFighterPhysicsAndMoves(match, fighter, opponent, dt, audio) {
  fighter.animPhase += dt * (fighter.state === 'walk' ? 11 : 4.2);
  if (fighter.dashCooldown > 0) fighter.dashCooldown -= 1;
  if (fighter.armorFlash > 0) fighter.armorFlash -= 1;
  if (fighter.hitFlash > 0) fighter.hitFlash -= 1;
  if (fighter.blockFlash > 0) fighter.blockFlash -= 1;
  if (fighter.invulnFrames > 0) fighter.invulnFrames -= 1;
  if (fighter.comboDisplayTimer > 0) {
    fighter.comboDisplayTimer -= 1;
    if (fighter.comboDisplayTimer === 0) fighter.comboCount = 0;
  }

  // Smooth trailing yellow damage bar
  if (fighter.displayHp > fighter.hp) {
    fighter.displayHp = Math.max(fighter.hp, fighter.displayHp - 42 * dt);
  } else {
    fighter.displayHp = fighter.hp;
  }

  // Update afterimages for dash / shoulder charge
  for (let i = fighter.afterimages.length - 1; i >= 0; i--) {
    fighter.afterimages[i].alpha -= 0.095;
    if (fighter.afterimages[i].alpha <= 0) fighter.afterimages.splice(i, 1);
  }
  if (
    fighter.state === 'dash' ||
    (fighter.state === 'attack' && fighter.moveId === 'charge')
  ) {
    if (match.frameCount % 2 === 0) {
      fighter.afterimages.push({
        x: fighter.x,
        y: fighter.y,
        facing: fighter.facing,
        state: fighter.state,
        moveId: fighter.moveId,
        alpha: 0.55,
      });
    }
  }

  // Active attack progression
  if (fighter.state === 'attack' && fighter.moveId) {
    const move = getMoveDef(fighter.id, fighter.moveId);
    fighter.moveFrame += 1;

    if (move.kind === 'charge') {
      if (fighter.moveFrame >= move.startup && fighter.moveFrame < move.startup + move.active) {
        fighter.vx = fighter.facing * move.chargeSpeed;
        if (match.frameCount % 3 === 0) {
          spawnDust(match, fighter.x - fighter.facing * 24, FLOOR_Y, -fighter.facing, 2, fighter.palette.accent);
        }
      } else {
        fighter.vx *= 0.8;
      }
    }

    // Spawn projectile / trap / starfall on first active frame
    if (fighter.moveFrame === move.startup) {
      if (move.kind === 'projectile') {
        spawnProjectileFromMove(match, fighter, move);
      } else if (move.kind === 'trap') {
        spawnTrapFromMove(match, fighter, move);
      } else if (move.kind === 'starfall') {
        spawnStarfallFromMove(match, fighter, opponent, move);
      }
    }

    // Melee / grab / charge hitbox check
    if (
      (move.kind === 'strike' || move.kind === 'grab' || move.kind === 'charge') &&
      !fighter.moveHasHit &&
      fighter.moveFrame >= move.startup &&
      fighter.moveFrame < move.startup + move.active &&
      opponent.state !== 'ko' &&
      opponent.invulnFrames <= 0
    ) {
      const hb = getMoveHitbox(fighter, move);
      const hurt = getHurtbox(opponent);
      if (boxesOverlap(hb, hurt)) {
        fighter.moveHasHit = true;
        const impactX = (Math.max(hb.left, hurt.left) + Math.min(hb.right, hurt.right)) * 0.5;
        const impactY = (Math.max(hb.top, hurt.top) + Math.min(hb.bottom, hurt.bottom)) * 0.5;
        applyDamage(match, fighter, opponent, move, impactX, impactY, audio, 'strike');
      }
    }

    fighter.stateTimer -= 1;
    if (fighter.stateTimer <= 0) {
      fighter.state = fighter.y < FLOOR_Y ? 'jump' : 'idle';
      fighter.moveId = null;
      fighter.moveFrame = 0;
    }
  } else if (fighter.state === 'dash') {
    fighter.stateTimer -= 1;
    if (fighter.stateTimer <= 0) {
      fighter.state = 'idle';
      fighter.vx *= 0.4;
    }
  } else if (fighter.state === 'hit' || fighter.state === 'knockdown') {
    fighter.stateTimer -= 1;
    if (fighter.y >= FLOOR_Y) fighter.vx *= 0.84;
    if (fighter.stateTimer <= 0 && fighter.y >= FLOOR_Y - 1) {
      fighter.state = 'idle';
      fighter.comboHitsTaken = 0;
      if (fighter.state === 'knockdown') fighter.invulnFrames = 14;
    }
  }

  // Gravity & vertical integration
  const gravScale =
    fighter.def.airFloatGravityScale && fighter.vy > 0 && fighter.jumpsUsed > 1
      ? fighter.def.airFloatGravityScale
      : 1;
  if (fighter.y < FLOOR_Y || fighter.vy < 0) {
    fighter.vy += GRAVITY * gravScale * dt;
    fighter.y += fighter.vy * dt;
    if (fighter.y >= FLOOR_Y) {
      fighter.y = FLOOR_Y;
      const landingSpeed = fighter.vy;
      fighter.vy = 0;
      fighter.jumpsUsed = 0;
      if (landingSpeed > 260) {
        spawnDust(match, fighter.x, FLOOR_Y, 0, fighter.state === 'ko' ? 12 : 6);
      }
      if (fighter.state === 'jump') {
        fighter.state = 'idle';
      } else if (fighter.state === 'attack' && fighter.moveId === 'air') {
        fighter.state = 'idle';
        fighter.moveId = null;
      } else if (fighter.state === 'ko') {
        fighter.vx *= 0.35;
      }
    }
  }

  // Horizontal integration & arena bounds
  fighter.x += fighter.vx * dt;
  const half = fighter.def.pushRadius;
  if (fighter.x < STAGE_LEFT + half) {
    fighter.x = STAGE_LEFT + half;
    if (fighter.vx < 0) fighter.vx = 0;
  } else if (fighter.x > STAGE_RIGHT - half) {
    fighter.x = STAGE_RIGHT - half;
    if (fighter.vx > 0) fighter.vx = 0;
  }

  // Update trailing cloth/scarf anchor chain for SERA / LIRA
  const anchorX = fighter.x - fighter.facing * 12;
  const anchorY = fighter.y - fighter.def.height * 0.78;
  fighter.scarfHistory.unshift({ x: anchorX, y: anchorY });
  if (fighter.scarfHistory.length > 8) fighter.scarfHistory.pop();
}

function resolvePushboxes(p1, p2) {
  if (p1.state === 'ko' || p2.state === 'ko') return;
  const verticalOverlap = Math.abs(p1.y - p2.y) < 110;
  if (!verticalOverlap) return;

  const minDist = p1.def.pushRadius + p2.def.pushRadius;
  const dx = p2.x - p1.x;
  const absDx = Math.abs(dx);
  if (absDx < minDist) {
    const overlap = (minDist - absDx) * PUSHBOX_SEPARATION;
    const sign = dx >= 0 ? 1 : -1;
    p1.x = Math.max(STAGE_LEFT + p1.def.pushRadius, Math.min(STAGE_RIGHT - p1.def.pushRadius, p1.x - sign * overlap));
    p2.x = Math.max(STAGE_LEFT + p2.def.pushRadius, Math.min(STAGE_RIGHT - p2.def.pushRadius, p2.x + sign * overlap));
  }
}

function updateProjectilesAndTraps(match, dt, audio) {
  // Projectiles
  for (let i = match.projectiles.length - 1; i >= 0; i--) {
    const p = match.projectiles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.age += 1;
    p.ttl -= 1;

    // Out of bounds or hit floor
    if (p.ttl <= 0 || p.x < STAGE_LEFT - 60 || p.x > STAGE_RIGHT + 60 || p.y > FLOOR_Y + 6) {
      if (p.y > FLOOR_Y + 6) {
        spawnSpark(match, p.x, FLOOR_Y - 6, 'star', p.color, 8);
      }
      match.projectiles.splice(i, 1);
      continue;
    }

    // Projectile clash
    let clashed = false;
    for (let j = i - 1; j >= 0; j--) {
      const other = match.projectiles[j];
      if (other.ownerSlot === p.ownerSlot) continue;
      const dist = Math.hypot(other.x - p.x, other.y - p.y);
      if (dist < p.radius + other.radius) {
        spawnSpark(match, (p.x + other.x) * 0.5, (p.y + other.y) * 0.5, 'heavy', '#ffffff', 16);
        match.projectiles.splice(i, 1);
        match.projectiles.splice(j, 1);
        i -= 1;
        clashed = true;
        if (audio) audio.play('block');
        break;
      }
    }
    if (clashed) continue;

    const target = match.fighters[1 - p.ownerSlot];
    const owner = match.fighters[p.ownerSlot];
    if (target.state === 'ko' || target.invulnFrames > 0) continue;

    const hurt = getHurtbox(target);
    const pBox = {
      left: p.x - p.radius,
      right: p.x + p.radius,
      top: p.y - p.radius,
      bottom: p.y + p.radius,
    };
    if (boxesOverlap(pBox, hurt)) {
      const kind = p.style === 'starLance' || p.style === 'starfallShard' ? 'star' : 'strike';
      applyDamage(match, owner, target, p.move, p.x, p.y, audio, kind);
      match.projectiles.splice(i, 1);
    }
  }

  // Orbit Traps (Lira)
  for (let i = match.traps.length - 1; i >= 0; i--) {
    const tr = match.traps[i];
    tr.age += 1;
    tr.ttl -= 1;
    if (tr.ttl <= 0) {
      spawnSpark(match, tr.x, tr.y, 'star', tr.color, 10);
      match.traps.splice(i, 1);
      continue;
    }
    if (tr.age < tr.armFrames) continue;

    const target = match.fighters[1 - tr.ownerSlot];
    const owner = match.fighters[tr.ownerSlot];
    if (target.state === 'ko' || target.invulnFrames > 0) continue;

    const hurt = getHurtbox(target);
    const tBox = {
      left: tr.x - tr.radius,
      right: tr.x + tr.radius,
      top: tr.y - tr.radius,
      bottom: tr.y + tr.radius,
    };
    if (boxesOverlap(tBox, hurt)) {
      applyDamage(match, owner, target, tr.move, tr.x, tr.y, audio, 'star');
      spawnCallout(match, tr.x, tr.y - 36, 'TRAP BURST!', '#dcb4ff');
      match.traps.splice(i, 1);
    }
  }
}

function updateEffects(match, dt) {
  for (let i = match.sparks.length - 1; i >= 0; i--) {
    match.sparks[i].frame += 1;
    if (match.sparks[i].frame >= match.sparks[i].maxFrames) {
      match.sparks.splice(i, 1);
    }
  }

  for (let i = match.particles.length - 1; i >= 0; i--) {
    const pt = match.particles[i];
    pt.life += 1;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += pt.gravity * dt;
    if (pt.life >= pt.maxLife) match.particles.splice(i, 1);
  }

  for (let i = match.callouts.length - 1; i >= 0; i--) {
    const c = match.callouts[i];
    c.life += 1;
    c.y -= 28 * dt;
    if (c.life >= c.maxLife) match.callouts.splice(i, 1);
  }

  if (match.shakePower > 0.2) {
    match.shakeX = match.rng.range(-match.shakePower, match.shakePower);
    match.shakeY = match.rng.range(-match.shakePower, match.shakePower);
    match.shakePower *= 0.82;
  } else {
    match.shakePower = 0;
    match.shakeX = 0;
    match.shakeY = 0;
  }
}

export function stepMatch(match, p1Cmd, p2Cmd, audio) {
  match.frameCount += 1;

  // Hitstop freeze frame (effects & shake still pulse gently)
  if (match.hitstop > 0) {
    match.hitstop -= 1;
    if (match.shakePower > 0.2) {
      match.shakeX = match.rng.range(-match.shakePower, match.shakePower);
      match.shakeY = match.rng.range(-match.shakePower, match.shakePower);
    }
    return;
  }

  let simDt = FIXED_DT;
  if (match.slowmoFrames > 0) {
    match.slowmoFrames -= 1;
    simDt = FIXED_DT * KO_SLOWMO_SCALE;
  }

  const [p1, p2] = match.fighters;

  // Training mode auto-meter refill
  if (match.mode === 'training' && match.trainingAutoMeter) {
    p1.meter = Math.min(METER_MAX, p1.meter + 1.5);
    p2.meter = Math.min(METER_MAX, p2.meter + 1.5);
  }

  if (match.phase === 'intro') {
    match.phaseTimer -= 1;
    if (match.phaseTimer === ROUND_INTRO_FRAMES - 1 && audio) audio.play('roundStart');
    if (match.phaseTimer === 28 && audio) audio.play('fightStart');
    if (match.phaseTimer <= 0) {
      match.phase = 'fight';
    }
    updateFighterPhysicsAndMoves(match, p1, p2, simDt, audio);
    updateFighterPhysicsAndMoves(match, p2, p1, simDt, audio);
    updateEffects(match, simDt);
    return;
  }

  if (match.phase === 'fight') {
    updateFighterControl(match, p1, p2, p1Cmd, audio);
    updateFighterControl(match, p2, p1, p2Cmd, audio);

    updateFighterPhysicsAndMoves(match, p1, p2, simDt, audio);
    updateFighterPhysicsAndMoves(match, p2, p1, simDt, audio);
    resolvePushboxes(p1, p2);
    updateProjectilesAndTraps(match, simDt, audio);

    if (match.mode !== 'training') {
      match.timerFrames = Math.max(0, match.timerFrames - 1);
      if (match.timerFrames <= 0 && match.phase === 'fight') {
        triggerTimeout(match, audio);
      }
    }
    updateEffects(match, simDt);
    return;
  }

  if (match.phase === 'ko' || match.phase === 'roundEnd') {
    updateFighterPhysicsAndMoves(match, p1, p2, simDt, audio);
    updateFighterPhysicsAndMoves(match, p2, p1, simDt, audio);
    updateEffects(match, simDt);

    if (match.phase === 'ko' && match.slowmoFrames === 0 && match.winnerSlot >= 0) {
      const winner = match.fighters[match.winnerSlot];
      if (winner.y >= FLOOR_Y && winner.state !== 'victory') {
        winner.state = 'victory';
        winner.vx = 0;
        if (audio) audio.play('victory');
      }
    }

    match.phaseTimer -= 1;
    if (match.phaseTimer <= 0) {
      if (match.p1Rounds >= match.roundsToWin || match.p2Rounds >= match.roundsToWin) {
        match.phase = 'matchEnd';
        match.matchWinnerSlot = match.p1Rounds >= match.roundsToWin ? 0 : 1;
      } else {
        match.roundNumber += 1;
        resetRoundState(match, false);
      }
    }
  }
}
