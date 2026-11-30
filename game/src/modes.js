// Game mode managers for Versus (2P local), Arcade Ladder (3-tier CPU gauntlet), and Training Lab.

import { AI_TIERS } from './ai.js';
import { FIGHTER_ORDER } from './fighters.js';
import { STAGE_ORDER } from './stage.js';

export const GAME_MODES = {
  versus: {
    id: 'versus',
    name: 'VERSUS 2P',
    subtitle: 'Local 2-player showdown on one keyboard',
  },
  arcade: {
    id: 'arcade',
    name: 'ARCADE LADDER',
    subtitle: '3-stage CPU gauntlet: Easy, Medium & Champion',
  },
  training: {
    id: 'training',
    name: 'TRAINING LAB',
    subtitle: 'Practice combos, frame data & configurable dummy',
  },
};

export function createArcadeLadder(playerFighterId) {
  const opponents = FIGHTER_ORDER.filter((id) => id !== playerFighterId);
  const stages = [...STAGE_ORDER];

  const rungs = opponents.slice(0, 3).map((oppId, idx) => ({
    tier: idx,
    stageNumber: idx + 1,
    opponentId: oppId,
    stageId: stages[idx % stages.length],
    aiTier: AI_TIERS[idx],
    cleared: false,
  }));

  return {
    playerFighterId,
    currentRung: 0,
    rungs,
    champion: false,
  };
}

export function getCurrentArcadeRung(ladder) {
  if (!ladder) return null;
  return ladder.rungs[ladder.currentRung] || null;
}

export function advanceArcadeLadder(ladder) {
  if (!ladder) return false;
  const rung = ladder.rungs[ladder.currentRung];
  if (rung) rung.cleared = true;
  if (ladder.currentRung + 1 >= ladder.rungs.length) {
    ladder.champion = true;
    return true;
  }
  ladder.currentRung += 1;
  return false;
}

export function createTrainingState() {
  return {
    dummyBehavior: 'stand', // 'stand' | 'block' | 'move'
    autoMeter: true,
    showMoveList: true,
  };
}

export function cycleDummyBehavior(training) {
  const order = ['stand', 'block', 'move'];
  const idx = order.indexOf(training.dummyBehavior);
  training.dummyBehavior = order[(idx + 1) % order.length];
  return training.dummyBehavior;
}
