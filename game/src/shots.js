/**
 * Deterministic screenshot scene builder triggered ONLY when the URL includes
 * `?shot=<name>&seed=<n>`. Normal gameplay does not depend on this module.
 */

import { STAGE } from './config.js';
import { FIGHTER_ROSTER, getFighterPalette } from './fighters.js';
import { getMoveSpec } from './moves.js';
import { createMatchState, spawnImpactSpark, spawnDustBurst, spawnCallout } from './combat.js';

export function parseShotParams(search = window.location.search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  if (!shot) return null;
  const rawSeed = Number.parseInt(params.get('seed') || '1', 10);
  const seed = Number.isFinite(rawSeed) && rawSeed > 0 ? rawSeed : 1;
  return { shot: shot.toLowerCase(), seed };
}

export function buildShotMatch(shotName, seed = 1) {
  const match = createMatchState('ruka', 'sera', seed);
  const [ruka, sera] = match.fighters;
  match.phase = 'fight';
  match.phaseFrame = 180;
  match.time = 3.25;

  if (shotName === 'cover') {
    match.round = 2;
    match.wins = [1, 0];
    match.timerFrames = 42 * 60;

    ruka.x = 456;
    ruka.y = STAGE.GROUND_Y;
    ruka.facing = 1;
    ruka.hp = 88;
    ruka.trailHp = 98;
    ruka.meter = 68;
    ruka.state = 'attack';
    ruka.activeMove = getMoveSpec(FIGHTER_ROSTER.ruka, 'heavy');
    ruka.stateFrame = ruka.activeMove.startup + 3;

    sera.x = 808;
    sera.y = STAGE.GROUND_Y;
    sera.facing = -1;
    sera.hp = 56;
    sera.trailHp = 82;
    sera.meter = 58;
    sera.state = 'attack';
    sera.activeMove = getMoveSpec(FIGHTER_ROSTER.sera, 'jab');
    sera.stateFrame = sera.activeMove.startup + 2;
    sera.hitFlash = 3;

    // Dash afterimage trail behind SERA to showcase agility
    sera.afterimages.push(
      {
        x: 892,
        y: STAGE.GROUND_Y,
        facing: -1,
        state: 'dash',
        stateFrame: 6,
        dashDir: -1,
        fighterId: 'sera',
        useAltPalette: false,
        life: 6,
        maxLife: 11,
      },
      {
        x: 850,
        y: STAGE.GROUND_Y,
        facing: -1,
        state: 'dash',
        stateFrame: 9,
        dashDir: -1,
        fighterId: 'sera',
        useAltPalette: false,
        life: 9,
        maxLife: 11,
      }
    );

    spawnImpactSpark(match, 646, 456, 'hit', 1.26, '#ff982b');
    spawnDustBurst(match, 434, STAGE.GROUND_Y, 9, -1);
    spawnDustBurst(match, 822, STAGE.GROUND_Y, 8, 1);
    spawnCallout(match, 646, 336, '2 HIT!', '#ffd559');
    return match;
  }

  if (shotName === 'bolt') {
    match.round = 1;
    match.wins = [0, 0];
    match.timerFrames = 36 * 60;
    match.time = 4.6;

    ruka.x = 278;
    ruka.y = STAGE.GROUND_Y;
    ruka.facing = 1;
    ruka.hp = 92;
    ruka.trailHp = 98;
    ruka.meter = 46;
    ruka.state = 'block';
    ruka.stateFrame = 10;
    ruka.blockFlash = 8;

    sera.x = 1002;
    sera.y = STAGE.GROUND_Y;
    sera.facing = -1;
    sera.hp = 72;
    sera.trailHp = 72;
    sera.meter = 24;
    sera.state = 'attack';
    sera.activeMove = getMoveSpec(FIGHTER_ROSTER.sera, 'bolt');
    sera.stateFrame = sera.activeMove.startup + 6;

    const pal = getFighterPalette(sera);
    const boltMove = getMoveSpec(FIGHTER_ROSTER.sera, 'bolt');
    match.projectiles.push({
      ownerSlot: 1,
      fighterId: 'sera',
      x: 504,
      y: STAGE.GROUND_Y - 140,
      originX: 906,
      vx: -boltMove.projectileSpeed,
      facing: -1,
      radius: 30,
      move: boltMove,
      coreColor: pal.boltCore,
      outerColor: pal.boltOuter,
      frame: 14,
      alive: true,
    });

    spawnImpactSpark(match, 392, STAGE.GROUND_Y - 140, 'block', 1.18, '#59f2ff');
    spawnDustBurst(match, 256, STAGE.GROUND_Y, 8, -1);
    spawnDustBurst(match, 1016, STAGE.GROUND_Y, 7, 1);
    spawnCallout(match, 392, STAGE.GROUND_Y - 236, 'BLOCK!', '#7af7ff');
    return match;
  }

  if (shotName === 'sweep') {
    match.round = 1;
    match.wins = [0, 0];
    match.timerFrames = 29 * 60;
    match.time = 5.4;

    ruka.x = 474;
    ruka.y = STAGE.GROUND_Y;
    ruka.facing = 1;
    ruka.hp = 78;
    ruka.trailHp = 78;
    ruka.meter = 82;
    ruka.state = 'attack';
    ruka.activeMove = getMoveSpec(FIGHTER_ROSTER.ruka, 'sweep');
    ruka.stateFrame = ruka.activeMove.startup + 3;

    sera.x = 796;
    sera.y = STAGE.GROUND_Y - 56;
    sera.facing = -1;
    sera.hp = 24;
    sera.trailHp = 44;
    sera.meter = 62;
    sera.state = 'knockdown';
    sera.stateFrame = 6;
    sera.hitFlash = 3;

    spawnImpactSpark(match, 678, STAGE.GROUND_Y - 30, 'hit', 1.16, '#ff9429');
    spawnDustBurst(match, 672, STAGE.GROUND_Y, 15, 1);
    spawnDustBurst(match, 488, STAGE.GROUND_Y, 6, -1);
    spawnCallout(match, 782, STAGE.GROUND_Y - 210, 'KNOCKDOWN!', '#ff9d3b');
    return match;
  }

  // Default / 'ko': Round ends with decisive K.O.! banner and winner pose
  match.round = 1;
  match.wins = [1, 0];
  match.timerFrames = 19 * 60;
  match.phase = 'roundEnd';
  match.phaseFrame = 54;
  match.roundWinner = 0;
  match.endReason = 'K.O.!';
  match.time = 7.2;

  ruka.x = 436;
  ruka.y = STAGE.GROUND_Y;
  ruka.facing = 1;
  ruka.hp = 64;
  ruka.trailHp = 64;
  ruka.meter = 92;
  ruka.state = 'victory';
  ruka.stateFrame = 42;

  sera.x = 840;
  sera.y = STAGE.GROUND_Y;
  sera.facing = -1;
  sera.hp = 0;
  sera.trailHp = 0;
  sera.meter = 40;
  sera.state = 'ko';
  sera.stateFrame = 46;

  spawnDustBurst(match, 840, STAGE.GROUND_Y, 12, 1);
  return match;
}
