// Deterministic screenshot scene builder for ECHO ARENA v2 (?shot=cover|select|arcade|ko&seed=1).
// Builds exact reproducible showcase states using the real game renderer and combat data structures.

import { createMatchState, spawnCallout, spawnDust, spawnSpark } from './combat.js';
import { FLOOR_Y } from './config.js';
import { createArcadeLadder } from './modes.js';
import { getMoveDef } from './moves.js';

export function parseShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') || 1) || 1;
  return { shot, seed };
}

export function buildShotScene(shotName, seed = 1) {
  if (shotName === 'select') {
    return {
      screen: 'select',
      mode: 'versus',
      p1Id: 'bram',
      p2Id: 'lira',
      stageId: 'emberFoundry',
    };
  }

  if (shotName === 'cover') {
    // BRAM vs LIRA mid-screen in Ember Foundry: Shoulder Charge clashing with Star Lance!
    const match = createMatchState({
      p1Id: 'bram',
      p2Id: 'lira',
      stageId: 'emberFoundry',
      mode: 'versus',
      seed,
      p1Rounds: 1,
      p2Rounds: 0,
      roundNumber: 2,
      skipIntro: true,
    });
    match.frameCount = 152;
    match.timerFrames = 41 * 60;

    const [bram, lira] = match.fighters;
    bram.x = 480;
    bram.y = FLOOR_Y;
    bram.facing = 1;
    bram.hp = 92;
    bram.displayHp = 104;
    bram.meter = 75;
    bram.state = 'attack';
    bram.moveId = 'charge';
    bram.moveFrame = 15;
    bram.comboCount = 3;
    bram.comboDisplayTimer = 60;
    bram.afterimages = [
      { x: 405, y: FLOOR_Y, facing: 1, state: 'attack', moveId: 'charge', alpha: 0.55 },
      { x: 335, y: FLOOR_Y, facing: 1, state: 'attack', moveId: 'charge', alpha: 0.34 },
    ];

    lira.x = 855;
    lira.y = FLOOR_Y;
    lira.facing = -1;
    lira.hp = 52;
    lira.displayHp = 66;
    lira.meter = 55;
    lira.state = 'attack';
    lira.moveId = 'lance';
    lira.moveFrame = 11;

    const lanceMove = getMoveDef('lira', 'lance');
    match.projectiles.push({
      ownerSlot: 1,
      fighterId: 'lira',
      style: 'starLance',
      x: 650,
      y: FLOOR_Y - 122,
      vx: -900,
      vy: 0,
      facing: -1,
      radius: 20,
      ttl: 70,
      age: 8,
      color: '#b47cff',
      core: '#ffffff',
      move: lanceMove,
    });

    // Dramatic Orbit Trap hovering above mid-arena for extra zoner visual depth
    match.traps.push({
      ownerSlot: 1,
      x: 725,
      y: FLOOR_Y - 246,
      radius: 34,
      ttl: 200,
      armFrames: 18,
      age: 42,
      color: '#d4a6ff',
      accent: '#7344c7',
      move: getMoveDef('lira', 'trap'),
    });

    spawnSpark(match, 616, FLOOR_Y - 120, 'heavy', '#ffdd55', 28);
    spawnSpark(match, 642, FLOOR_Y - 124, 'star', '#d4a6ff', 18);
    spawnDust(match, 425, FLOOR_Y, -1, 12, '#e8b93c');
    spawnCallout(match, 626, FLOOR_Y - 196, 'CLASH!', '#ffe566');

    return { screen: 'fight', match, arcadeLadder: null };
  }

  if (shotName === 'arcade') {
    // Arcade Mode Stage 2/3: RUKA vs SERA (CPU) in Frostspire Garden
    // SERA fires Echo Bolt impacting RUKA's guard shield with bright block spark
    const ladder = createArcadeLadder('ruka');
    ladder.rungs[0] = {
      ...ladder.rungs[0],
      opponentId: 'bram',
      stageId: 'echoCliffs',
      cleared: true,
    };
    ladder.rungs[1] = {
      ...ladder.rungs[1],
      opponentId: 'sera',
      stageId: 'frostspireGarden',
      cleared: false,
    };
    ladder.rungs[2] = {
      ...ladder.rungs[2],
      opponentId: 'lira',
      stageId: 'emberFoundry',
      cleared: false,
    };
    ladder.currentRung = 1;

    const match = createMatchState({
      p1Id: 'ruka',
      p2Id: 'sera',
      stageId: 'frostspireGarden',
      mode: 'arcade',
      seed,
      p1Rounds: 1,
      p2Rounds: 0,
      roundNumber: 2,
      skipIntro: true,
    });
    match.frameCount = 198;
    match.timerFrames = 36 * 60;

    const [ruka, sera] = match.fighters;
    ruka.x = 375;
    ruka.y = FLOOR_Y;
    ruka.facing = 1;
    ruka.hp = 88;
    ruka.displayHp = 96;
    ruka.meter = 64;
    ruka.state = 'block';
    ruka.blockFlash = 10;

    sera.x = 915;
    sera.y = FLOOR_Y;
    sera.facing = -1;
    sera.hp = 64;
    sera.displayHp = 75;
    sera.meter = 38;
    sera.state = 'attack';
    sera.moveId = 'special';
    sera.moveFrame = 12;

    const boltMove = getMoveDef('sera', 'special');
    match.projectiles.push({
      ownerSlot: 1,
      fighterId: 'sera',
      style: 'galeBolt',
      x: 525,
      y: FLOOR_Y - 114,
      vx: -780,
      vy: 0,
      facing: -1,
      radius: 26,
      ttl: 65,
      age: 14,
      color: '#34f0dc',
      core: '#f4ffff',
      move: boltMove,
    });

    spawnSpark(match, 466, FLOOR_Y - 114, 'block', '#7ef4ff', 22);
    spawnCallout(match, 452, FLOOR_Y - 210, 'GUARD!', '#8ef5ff');
    spawnDust(match, 340, FLOOR_Y, -1, 10, '#c8ecff');

    return { screen: 'fight', match, arcadeLadder: ladder };
  }

  if (shotName === 'ko') {
    // Round End KO in Echo Cliffs: BRAM victorious pose, LIRA floored, health empty, K.O.! banner
    const match = createMatchState({
      p1Id: 'bram',
      p2Id: 'lira',
      stageId: 'echoCliffs',
      mode: 'versus',
      seed,
      p1Rounds: 2,
      p2Rounds: 1,
      roundNumber: 3,
      skipIntro: true,
    });
    match.frameCount = 240;
    match.timerFrames = 23 * 60;
    match.phase = 'ko';
    match.phaseTimer = 95;
    match.winnerSlot = 0;
    match.endReason = 'KO';

    const [bram, lira] = match.fighters;
    bram.x = 445;
    bram.y = FLOOR_Y;
    bram.facing = 1;
    bram.hp = 68;
    bram.displayHp = 68;
    bram.meter = 100;
    bram.state = 'victory';

    lira.x = 855;
    lira.y = FLOOR_Y;
    lira.facing = -1;
    lira.hp = 0;
    lira.displayHp = 0;
    lira.meter = 45;
    lira.state = 'ko';

    spawnSpark(match, 835, FLOOR_Y - 46, 'heavy', '#ffd654', 26);
    spawnDust(match, 855, FLOOR_Y, 1, 16, '#d4b8e8');

    return { screen: 'fight', match, arcadeLadder: null };
  }

  return null;
}
