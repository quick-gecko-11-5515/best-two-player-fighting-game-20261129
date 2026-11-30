// Three-tier Arcade AI controller and Training dummy behavior generator.
// Tier 1 (Rookie): measured pace, occasional blocks, basic spacing.
// Tier 2 (Veteran): reacts to attacks/projectiles, dashes in, uses specials and combos.
// Tier 3 (Champion): crisp blocking, optimal range zoning/grappling, aggressive punishes & higher damage.

export const AI_TIERS = [
  {
    tier: 1,
    label: 'STAGE 1 — CHALLENGER',
    difficultyName: 'EASY',
    thinkInterval: 18,
    blockChance: 0.24,
    aggression: 0.45,
    specialChance: 0.28,
    dashChance: 0.14,
    jumpChance: 0.1,
    damageScale: 0.85,
  },
  {
    tier: 2,
    label: 'STAGE 2 — RIVAL',
    difficultyName: 'MEDIUM',
    thinkInterval: 11,
    blockChance: 0.5,
    aggression: 0.68,
    specialChance: 0.52,
    dashChance: 0.3,
    jumpChance: 0.18,
    damageScale: 1.0,
  },
  {
    tier: 3,
    label: 'STAGE 3 — CHAMPION',
    difficultyName: 'HARD',
    thinkInterval: 6,
    blockChance: 0.74,
    aggression: 0.86,
    specialChance: 0.72,
    dashChance: 0.45,
    jumpChance: 0.24,
    damageScale: 1.15,
  },
];

export function createAiController(tierIndex = 0) {
  const cfg = AI_TIERS[Math.max(0, Math.min(AI_TIERS.length - 1, tierIndex))];
  let cooldown = 0;
  let heldMoveDir = 0;
  let blockFrames = 0;

  function emptyCmd() {
    return {
      dirX: 0,
      jump: false,
      block: false,
      jab: false,
      sweep: false,
      heavy: false,
      special: false,
      dashDir: 0,
    };
  }

  function decide(match, selfSlot = 1) {
    const cmd = emptyCmd();
    if (match.phase !== 'fight') return cmd;

    const self = match.fighters[selfSlot];
    const opp = match.fighters[1 - selfSlot];
    const rng = match.rng;

    const dx = opp.x - self.x;
    const dist = Math.abs(dx);
    const toward = dx >= 0 ? 1 : -1;

    // Maintain active guard hold
    if (blockFrames > 0) {
      blockFrames -= 1;
      cmd.block = true;
      return cmd;
    }

    // Check incoming projectiles threatening this fighter
    const incomingProj = match.projectiles.find(
      (p) =>
        p.ownerSlot !== selfSlot &&
        Math.abs(p.x - self.x) < 190 &&
        Math.sign(p.vx) === Math.sign(self.x - p.x)
    );
    if (incomingProj && rng.chance(cfg.blockChance)) {
      if (self.id === 'sera' || self.id === 'lira') {
        if (rng.chance(0.42)) {
          cmd.jump = true;
          cmd.dirX = toward;
          return cmd;
        }
      }
      blockFrames = 14;
      cmd.block = true;
      return cmd;
    }

    // Reactive block against close melee attack
    if (opp.state === 'attack' && dist < 175 && rng.chance(cfg.blockChance * 0.45)) {
      blockFrames = 12;
      cmd.block = true;
      return cmd;
    }

    // Keep moving between decision ticks
    if (cooldown > 0) {
      cooldown -= 1;
      cmd.dirX = heldMoveDir;
      return cmd;
    }

    cooldown = cfg.thinkInterval + rng.int(0, Math.ceil(cfg.thinkInterval * 0.5));

    // Archetype preferred range
    const preferredRange =
      self.id === 'lira' ? 320 : self.id === 'bram' ? 92 : self.id === 'sera' ? 105 : 138;

    // Lira zoning logic
    if (self.id === 'lira') {
      if (self.meter >= 100 && dist > 180 && rng.chance(cfg.specialChance * 0.7)) {
        cmd.dirX = self.facing;
        cmd.special = true;
        return cmd;
      }
      if (self.meter >= 50 && match.traps.length === 0 && dist > 150 && dist < 340 && rng.chance(cfg.specialChance * 0.55)) {
        cmd.dirX = -self.facing;
        cmd.special = true;
        return cmd;
      }
      if (self.meter >= 25 && dist > 200 && rng.chance(cfg.specialChance)) {
        cmd.special = true;
        return cmd;
      }
    }

    // Bram grappler & Shoulder Charge logic
    if (self.id === 'bram') {
      if (dist <= 96 && self.meter >= 50 && rng.chance(cfg.specialChance * 0.85)) {
        cmd.dirX = 0;
        cmd.special = true;
        return cmd;
      }
      if (dist > 155 && dist < 360 && self.meter >= 25 && rng.chance(cfg.specialChance * 0.75)) {
        cmd.dirX = self.facing;
        cmd.special = true;
        return cmd;
      }
    }

    // Ruka / Sera Echo Bolt at mid-to-long range
    if ((self.id === 'ruka' || self.id === 'sera') && self.meter >= 50 && dist > 230 && rng.chance(cfg.specialChance)) {
      cmd.special = true;
      return cmd;
    }

    // Close / mid combat offense
    if (dist <= preferredRange + 42 && rng.chance(cfg.aggression)) {
      const roll = rng.next();
      if (dist < 102 && roll < 0.44) {
        cmd.jab = true;
      } else if (roll < 0.74) {
        cmd.sweep = true;
      } else {
        cmd.heavy = true;
      }
      heldMoveDir = 0;
      return cmd;
    }

    // Movement / spacing / dash / jump-in
    if (dist > preferredRange + 35) {
      if (dist > 230 && rng.chance(cfg.dashChance)) {
        cmd.dashDir = toward;
      } else if (dist < 260 && rng.chance(cfg.jumpChance)) {
        cmd.jump = true;
        cmd.dirX = toward;
      } else {
        heldMoveDir = toward;
        cmd.dirX = toward;
      }
    } else if (dist < preferredRange - 55) {
      heldMoveDir = rng.chance(0.65) ? -toward : 0;
      cmd.dirX = heldMoveDir;
    } else {
      heldMoveDir = rng.chance(0.4) ? toward : 0;
      cmd.dirX = heldMoveDir;
    }

    return cmd;
  }

  return { config: cfg, decide };
}

// Training mode dummy behavior: 'stand' | 'block' | 'move'
export function decideTrainingDummy(match, behavior = 'stand') {
  const cmd = {
    dirX: 0,
    jump: false,
    block: false,
    jab: false,
    sweep: false,
    heavy: false,
    special: false,
    dashDir: 0,
  };
  if (match.phase !== 'fight') return cmd;

  if (behavior === 'block') {
    cmd.block = true;
    return cmd;
  }

  if (behavior === 'move') {
    const cycle = Math.floor(match.frameCount / 55) % 4;
    if (cycle === 0) cmd.dirX = -1;
    else if (cycle === 1) cmd.dirX = 1;
    else if (cycle === 2 && match.frameCount % 55 === 0) cmd.jump = true;
    else cmd.dirX = 0;
  }

  return cmd;
}
