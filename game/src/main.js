// Top-level application controller for ECHO ARENA v2:
// Fixed-timestep game loop, screen state machine (title, select, arcadeIntro, fight, matchEnd),
// and DOM/canvas wiring for Versus, Arcade Ladder, and Training Lab.

import { createAiController, decideTrainingDummy } from './ai.js';
import { createAudioEngine } from './audio.js';
import { createMatchState, resetTrainingPositions, stepMatch } from './combat.js';
import { FIXED_DT, GAME_HEIGHT, GAME_WIDTH, METER_MAX } from './config.js';
import { FIGHTER_ORDER, getFighterDef } from './fighters.js';
import { createInputManager } from './input.js';
import {
  advanceArcadeLadder,
  createArcadeLadder,
  createTrainingState,
  cycleDummyBehavior,
  getCurrentArcadeRung,
} from './modes.js';
import { getMoveListForFighter } from './moves.js';
import { renderFighterPortrait, renderMatchFrame } from './render.js';
import { buildShotScene, parseShotParams } from './shots.js';
import { getStageDef, renderStageThumbnail, STAGE_ORDER } from './stage.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

const screens = {
  title: document.getElementById('screen-title'),
  select: document.getElementById('screen-select'),
  arcade: document.getElementById('screen-arcade'),
  matchEnd: document.getElementById('screen-match-end'),
};

const trainingPanel = document.getElementById('training-panel');
const muteBtn = document.getElementById('btn-mute');

const audio = createAudioEngine();
const input = createInputManager();

const app = {
  screen: 'title', // title | select | arcade | fight | matchEnd
  mode: 'versus', // versus | arcade | training
  p1Index: 0,
  p2Index: 1,
  p1Locked: false,
  p2Locked: false,
  stageIndex: 0,
  match: null,
  arcadeLadder: null,
  aiController: null,
  training: createTrainingState(),
  shotMode: false,
  titleBgTime: 0,
};

function showScreen(name) {
  app.screen = name;
  for (const [key, el] of Object.entries(screens)) {
    if (!el) continue;
    el.classList.toggle('hidden', key !== name);
  }
  const showTraining = name === 'fight' && app.mode === 'training' && !app.shotMode;
  if (trainingPanel) trainingPanel.classList.toggle('hidden', !showTraining);
}

function renderRatingBars(ratings) {
  const rows = [
    ['SPD', ratings.speed],
    ['PWR', ratings.power],
    ['RCH', ratings.reach],
    ['HP ', ratings.health],
  ];
  return rows
    .map(
      ([label, val]) => `
      <div class="stat-row">
        <span class="stat-label">${label}</span>
        <div class="stat-track"><div class="stat-fill" style="width:${val * 20}%"></div></div>
      </div>`
    )
    .join('');
}

function buildSelectUI() {
  const rosterGrid = document.getElementById('roster-grid');
  const stageGrid = document.getElementById('stage-grid');
  const modeBadge = document.getElementById('select-mode-badge');
  const p2Hint = document.getElementById('select-p2-hint');

  if (modeBadge) {
    modeBadge.textContent =
      app.mode === 'arcade'
        ? 'ARCADE LADDER — PICK YOUR FIGHTER'
        : app.mode === 'training'
          ? 'TRAINING LAB — PICK FIGHTER, DUMMY & STAGE'
          : 'VERSUS 2P — SELECT FIGHTERS & STAGE';
  }
  if (p2Hint) {
    p2Hint.textContent =
      app.mode === 'arcade'
        ? 'Arcade opponents are assigned automatically across 3 ladder stages'
        : 'P2: ←/→ Select • "," Confirm (or click card)';
  }

  rosterGrid.innerHTML = '';
  FIGHTER_ORDER.forEach((id, idx) => {
    const def = getFighterDef(id);
    const card = document.createElement('div');
    card.className = 'fighter-card';
    card.dataset.fighter = id;
    card.dataset.index = String(idx);
    card.style.setProperty('--fighter-accent', def.palette.banner);
    card.innerHTML = `
      <div class="card-badges">
        <span class="badge-p1 hidden">P1</span>
        <span class="badge-p2 hidden">${app.mode === 'training' ? 'DUMMY' : 'P2'}</span>
      </div>
      <canvas class="portrait-canvas" width="220" height="176"></canvas>
      <div class="card-body">
        <div class="card-head">
          <span class="fighter-name">${def.name}</span>
          <span class="fighter-role">${def.role}</span>
        </div>
        <div class="fighter-special">${def.specialSummary}</div>
        <div class="stat-grid">${renderRatingBars(def.ratings)}</div>
      </div>
    `;

    card.addEventListener('click', (ev) => {
      audio.play('ui');
      if (app.mode === 'arcade') {
        app.p1Index = idx;
        app.p1Locked = true;
        updateSelectHighlights();
        return;
      }
      if (ev.shiftKey || (app.p1Locked && !app.p2Locked)) {
        app.p2Index = idx;
        app.p2Locked = true;
      } else {
        app.p1Index = idx;
        app.p1Locked = true;
      }
      updateSelectHighlights();
    });

    card.addEventListener('contextmenu', (ev) => {
      ev.preventDefault();
      if (app.mode === 'arcade') return;
      audio.play('ui');
      app.p2Index = idx;
      app.p2Locked = true;
      updateSelectHighlights();
    });

    rosterGrid.appendChild(card);
    const pCanvas = card.querySelector('.portrait-canvas');
    renderFighterPortrait(pCanvas, id, false);
  });

  stageGrid.innerHTML = '';
  STAGE_ORDER.forEach((stageId, idx) => {
    const st = getStageDef(stageId);
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'stage-tile';
    tile.dataset.stage = stageId;
    tile.dataset.index = String(idx);
    tile.style.setProperty('--stage-accent', st.accent);
    tile.innerHTML = `
      <canvas class="stage-thumb" width="224" height="96"></canvas>
      <div class="stage-meta">
        <span class="stage-name">${st.name}</span>
        <span class="stage-sub">${st.subtitle}</span>
      </div>
    `;
    tile.addEventListener('click', () => {
      audio.play('ui');
      app.stageIndex = idx;
      updateSelectHighlights();
    });
    stageGrid.appendChild(tile);
    renderStageThumbnail(tile.querySelector('.stage-thumb'), stageId);
  });

  updateSelectHighlights();
}

function updateSelectHighlights() {
  const cards = document.querySelectorAll('#roster-grid .fighter-card');
  cards.forEach((card, idx) => {
    const isP1 = idx === app.p1Index;
    const isP2 = app.mode !== 'arcade' && idx === app.p2Index;
    card.classList.toggle('selected-p1', isP1);
    card.classList.toggle('selected-p2', isP2);
    card.classList.toggle('locked-p1', isP1 && app.p1Locked);
    card.classList.toggle('locked-p2', isP2 && app.p2Locked);

    const b1 = card.querySelector('.badge-p1');
    const b2 = card.querySelector('.badge-p2');
    if (b1) {
      b1.classList.toggle('hidden', !isP1);
      b1.textContent = app.p1Locked ? 'P1 READY' : 'P1';
    }
    if (b2) {
      b2.classList.toggle('hidden', !isP2);
      const label = app.mode === 'training' ? 'DUMMY' : 'P2';
      b2.textContent = app.p2Locked ? `${label} READY` : label;
    }
  });

  const stageTiles = document.querySelectorAll('#stage-grid .stage-tile');
  stageTiles.forEach((tile, idx) => {
    tile.classList.toggle('selected', idx === app.stageIndex);
  });
}

function renderArcadeLadderScreen() {
  const grid = document.getElementById('arcade-ladder-cards');
  const titleEl = document.getElementById('arcade-ladder-title');
  const btnStart = document.getElementById('btn-arcade-fight');
  if (!grid || !app.arcadeLadder) return;

  const pDef = getFighterDef(app.arcadeLadder.playerFighterId);
  const current = getCurrentArcadeRung(app.arcadeLadder);
  titleEl.textContent = `${pDef.name} — ARCADE LADDER (STAGE ${app.arcadeLadder.currentRung + 1} OF 3)`;
  btnStart.textContent = `FIGHT STAGE ${app.arcadeLadder.currentRung + 1}`;

  grid.innerHTML = '';
  app.arcadeLadder.rungs.forEach((rung, idx) => {
    const opp = getFighterDef(rung.opponentId);
    const st = getStageDef(rung.stageId);
    const isCurrent = idx === app.arcadeLadder.currentRung;
    const card = document.createElement('div');
    card.className = `ladder-card ${rung.cleared ? 'cleared' : ''} ${isCurrent ? 'active' : ''}`;
    card.innerHTML = `
      <div class="ladder-tier">STAGE ${rung.stageNumber} • ${rung.aiTier.difficultyName}</div>
      <canvas class="ladder-portrait" width="180" height="145"></canvas>
      <div class="ladder-opp">${opp.name}</div>
      <div class="ladder-role">${opp.role}</div>
      <div class="ladder-stage">${st.name}</div>
      <div class="ladder-status">${rung.cleared ? 'DEFEATED' : isCurrent ? 'NEXT OPPONENT' : 'LOCKED'}</div>
    `;
    grid.appendChild(card);
    renderFighterPortrait(card.querySelector('.ladder-portrait'), rung.opponentId, false);
  });
}

function populateTrainingPanel(fighterId) {
  const tableBody = document.getElementById('training-move-rows');
  const header = document.getElementById('training-fighter-name');
  const dummyBtn = document.getElementById('btn-dummy-mode');
  const meterBtn = document.getElementById('btn-auto-meter');

  const def = getFighterDef(fighterId);
  if (header) header.textContent = `${def.name} — MOVE LIST & FRAME DATA`;
  if (dummyBtn) dummyBtn.textContent = `Dummy: ${app.training.dummyBehavior.toUpperCase()}`;
  if (meterBtn) meterBtn.textContent = `Auto Meter: ${app.training.autoMeter ? 'ON' : 'OFF'}`;

  if (tableBody) {
    const moves = getMoveListForFighter(fighterId);
    tableBody.innerHTML = moves
      .map(
        (m) => `
        <tr>
          <td><strong>${m.name}</strong></td>
          <td>${m.input}</td>
          <td>${m.damage}</td>
          <td>${m.startup}/${m.recovery}</td>
          <td>${m.range}</td>
        </tr>`
      )
      .join('');
  }
}

function openSelectForMode(mode) {
  app.mode = mode;
  app.p1Locked = false;
  app.p2Locked = false;
  if (app.p1Index === app.p2Index) {
    app.p2Index = (app.p1Index + 1) % FIGHTER_ORDER.length;
  }
  buildSelectUI();
  showScreen('select');
}

function launchMatchFromSelect() {
  const p1Id = FIGHTER_ORDER[app.p1Index];
  const p2Id = FIGHTER_ORDER[app.p2Index];
  const stageId = STAGE_ORDER[app.stageIndex];

  if (app.mode === 'arcade') {
    app.arcadeLadder = createArcadeLadder(p1Id);
    renderArcadeLadderScreen();
    showScreen('arcade');
    return;
  }

  app.arcadeLadder = null;
  app.aiController = null;
  app.match = createMatchState({
    p1Id,
    p2Id,
    stageId,
    mode: app.mode,
    seed: Date.now() & 0xffff,
    skipIntro: app.mode === 'training',
  });

  if (app.mode === 'training') {
    app.match.fighters[0].meter = METER_MAX;
    app.match.fighters[1].meter = METER_MAX;
    app.match.trainingAutoMeter = app.training.autoMeter;
    populateTrainingPanel(p1Id);
  }

  input.clearBuffers();
  showScreen('fight');
}

function startCurrentArcadeRung() {
  const rung = getCurrentArcadeRung(app.arcadeLadder);
  if (!rung) return;
  app.aiController = createAiController(rung.tier);
  app.match = createMatchState({
    p1Id: app.arcadeLadder.playerFighterId,
    p2Id: rung.opponentId,
    stageId: rung.stageId,
    mode: 'arcade',
    seed: (rung.stageNumber * 997 + Date.now()) & 0xffff,
    p2DamageScale: rung.aiTier.damageScale,
  });
  input.clearBuffers();
  showScreen('fight');
}

function openMatchEndScreen() {
  const titleEl = document.getElementById('match-end-title');
  const subEl = document.getElementById('match-end-sub');
  const primaryBtn = document.getElementById('btn-rematch');

  const winner = app.match.fighters[app.match.matchWinnerSlot];
  if (app.mode === 'arcade' && app.arcadeLadder) {
    if (app.match.matchWinnerSlot === 0) {
      const becameChampion = advanceArcadeLadder(app.arcadeLadder);
      if (becameChampion) {
        titleEl.textContent = `${winner.name} — ARCADE CHAMPION!`;
        subEl.textContent = 'All 3 ladder stages conquered!';
        primaryBtn.textContent = 'PLAY ARCADE AGAIN (R)';
      } else {
        const nextRung = getCurrentArcadeRung(app.arcadeLadder);
        const nextOpp = getFighterDef(nextRung.opponentId);
        titleEl.textContent = `STAGE ${app.arcadeLadder.currentRung} CLEARED!`;
        subEl.textContent = `Next challenger: ${nextOpp.name} (${nextRung.aiTier.difficultyName})`;
        primaryBtn.textContent = 'NEXT STAGE (R / ENTER)';
      }
    } else {
      titleEl.textContent = 'DEFEATED';
      subEl.textContent = `Stage ${app.arcadeLadder.currentRung + 1} — Try again to climb the ladder`;
      primaryBtn.textContent = 'RETRY STAGE (R)';
    }
  } else {
    titleEl.textContent = `${winner.name} WINS!`;
    subEl.textContent = `Final Score: ${app.match.p1Rounds} — ${app.match.p2Rounds}`;
    primaryBtn.textContent = 'REMATCH (R)';
  }

  showScreen('matchEnd');
}

function handlePrimaryEndAction() {
  if (app.mode === 'arcade' && app.arcadeLadder) {
    if (app.arcadeLadder.champion) {
      app.arcadeLadder = createArcadeLadder(app.arcadeLadder.playerFighterId);
      renderArcadeLadderScreen();
      showScreen('arcade');
    } else if (app.match && app.match.matchWinnerSlot === 0) {
      renderArcadeLadderScreen();
      showScreen('arcade');
    } else {
      startCurrentArcadeRung();
    }
    return;
  }

  if (app.match) {
    app.match = createMatchState({
      p1Id: app.match.fighters[0].id,
      p2Id: app.match.fighters[1].id,
      stageId: app.match.stageId,
      mode: app.mode,
      seed: Date.now() & 0xffff,
    });
    input.clearBuffers();
    showScreen('fight');
  }
}

function wireDomEvents() {
  document.getElementById('btn-mode-versus')?.addEventListener('click', () => {
    audio.play('ui');
    openSelectForMode('versus');
  });
  document.getElementById('btn-mode-arcade')?.addEventListener('click', () => {
    audio.play('ui');
    openSelectForMode('arcade');
  });
  document.getElementById('btn-mode-training')?.addEventListener('click', () => {
    audio.play('ui');
    openSelectForMode('training');
  });

  document.getElementById('btn-select-start')?.addEventListener('click', () => {
    audio.play('ui');
    launchMatchFromSelect();
  });
  document.getElementById('btn-select-back')?.addEventListener('click', () => {
    audio.play('ui');
    showScreen('title');
  });
  document.getElementById('btn-stage-cycle')?.addEventListener('click', () => {
    audio.play('ui');
    app.stageIndex = (app.stageIndex + 1) % STAGE_ORDER.length;
    updateSelectHighlights();
  });

  document.getElementById('btn-arcade-fight')?.addEventListener('click', () => {
    audio.play('ui');
    startCurrentArcadeRung();
  });
  document.getElementById('btn-arcade-back')?.addEventListener('click', () => {
    audio.play('ui');
    showScreen('title');
  });

  document.getElementById('btn-rematch')?.addEventListener('click', () => {
    audio.play('ui');
    handlePrimaryEndAction();
  });
  document.getElementById('btn-end-select')?.addEventListener('click', () => {
    audio.play('ui');
    openSelectForMode(app.mode);
  });
  document.getElementById('btn-end-menu')?.addEventListener('click', () => {
    audio.play('ui');
    showScreen('title');
  });

  // Training Lab buttons
  document.getElementById('btn-dummy-mode')?.addEventListener('click', () => {
    audio.play('ui');
    cycleDummyBehavior(app.training);
    if (app.match) populateTrainingPanel(app.match.fighters[0].id);
  });
  document.getElementById('btn-auto-meter')?.addEventListener('click', () => {
    audio.play('ui');
    app.training.autoMeter = !app.training.autoMeter;
    if (app.match) {
      app.match.trainingAutoMeter = app.training.autoMeter;
      populateTrainingPanel(app.match.fighters[0].id);
    }
  });
  document.getElementById('btn-fill-meter')?.addEventListener('click', () => {
    audio.play('ui');
    if (app.match) {
      app.match.fighters[0].meter = METER_MAX;
      app.match.fighters[1].meter = METER_MAX;
    }
  });
  document.getElementById('btn-reset-pos')?.addEventListener('click', () => {
    audio.play('ui');
    if (app.match) resetTrainingPositions(app.match);
  });

  muteBtn?.addEventListener('click', () => {
    const muted = audio.toggleMute();
    muteBtn.textContent = muted ? 'AUDIO: OFF (M)' : 'AUDIO: ON (M)';
  });

  // Global keyboard shortcuts for menus & select screen
  input.onKey((code) => {
    if (app.shotMode) return;

    if (code === 'KeyM') {
      const muted = audio.toggleMute();
      if (muteBtn) muteBtn.textContent = muted ? 'AUDIO: OFF (M)' : 'AUDIO: ON (M)';
      return;
    }

    if (code === 'Escape') {
      if (app.screen !== 'title') {
        audio.play('ui');
        showScreen('title');
      }
      return;
    }

    if (app.screen === 'title') {
      if (code === 'Enter' || code === 'Space') {
        audio.play('ui');
        openSelectForMode('versus');
      }
      return;
    }

    if (app.screen === 'select') {
      if (code === 'KeyA') {
        app.p1Index = (app.p1Index + FIGHTER_ORDER.length - 1) % FIGHTER_ORDER.length;
        app.p1Locked = false;
        audio.play('ui');
        updateSelectHighlights();
      } else if (code === 'KeyD') {
        app.p1Index = (app.p1Index + 1) % FIGHTER_ORDER.length;
        app.p1Locked = false;
        audio.play('ui');
        updateSelectHighlights();
      } else if (code === 'KeyF') {
        app.p1Locked = true;
        audio.play('ui');
        updateSelectHighlights();
        if (app.mode === 'arcade' || app.p2Locked) launchMatchFromSelect();
      } else if (code === 'ArrowLeft' && app.mode !== 'arcade') {
        app.p2Index = (app.p2Index + FIGHTER_ORDER.length - 1) % FIGHTER_ORDER.length;
        app.p2Locked = false;
        audio.play('ui');
        updateSelectHighlights();
      } else if (code === 'ArrowRight' && app.mode !== 'arcade') {
        app.p2Index = (app.p2Index + 1) % FIGHTER_ORDER.length;
        app.p2Locked = false;
        audio.play('ui');
        updateSelectHighlights();
      } else if (code === 'Comma' && app.mode !== 'arcade') {
        app.p2Locked = true;
        audio.play('ui');
        updateSelectHighlights();
        if (app.p1Locked) launchMatchFromSelect();
      } else if (code === 'Tab' || code === 'KeyQ' || code === 'KeyE') {
        app.stageIndex = (app.stageIndex + 1) % STAGE_ORDER.length;
        audio.play('ui');
        updateSelectHighlights();
      } else if (code === 'Enter') {
        audio.play('ui');
        launchMatchFromSelect();
      }
      return;
    }

    if (app.screen === 'arcade') {
      if (code === 'Enter' || code === 'Space') {
        audio.play('ui');
        startCurrentArcadeRung();
      }
      return;
    }

    if (app.screen === 'fight') {
      if (code === 'KeyR' && app.match) {
        if (app.mode === 'training') {
          resetTrainingPositions(app.match);
        } else {
          handlePrimaryEndAction();
        }
      }
      return;
    }

    if (app.screen === 'matchEnd') {
      if (code === 'KeyR' || code === 'Enter') {
        audio.play('ui');
        handlePrimaryEndAction();
      }
    }
  });
}

// Animated title backdrop showcase (two fighters posed on Echo Cliffs)
const titleBackdropMatch = createMatchState({
  p1Id: 'bram',
  p2Id: 'lira',
  stageId: 'echoCliffs',
  mode: 'versus',
  seed: 7,
  skipIntro: true,
});
titleBackdropMatch.fighters[0].x = 340;
titleBackdropMatch.fighters[1].x = 940;

let accumulator = 0;
let lastTimestamp = 0;

function tick(ts) {
  if (!lastTimestamp) lastTimestamp = ts;
  const elapsed = Math.min(0.05, (ts - lastTimestamp) / 1000);
  lastTimestamp = ts;

  if (app.screen === 'fight' && app.match) {
    accumulator += elapsed;
    while (accumulator >= FIXED_DT) {
      const p1Cmd = input.samplePlayer(0);
      let p2Cmd;
      if (app.mode === 'arcade' && app.aiController) {
        p2Cmd = app.aiController.decide(app.match, 1);
      } else if (app.mode === 'training') {
        p2Cmd = decideTrainingDummy(app.match, app.training.dummyBehavior);
      } else {
        p2Cmd = input.samplePlayer(1);
      }

      stepMatch(app.match, p1Cmd, p2Cmd, audio);
      accumulator -= FIXED_DT;

      if (app.match.phase === 'matchEnd') {
        openMatchEndScreen();
        break;
      }
    }
    renderMatchFrame(ctx, app.match, app.arcadeLadder);
  } else {
    // Render atmospheric animated backdrop behind Title / Select / Arcade / MatchEnd screens
    titleBackdropMatch.frameCount += 1;
    titleBackdropMatch.fighters[0].animPhase += elapsed * 3.8;
    titleBackdropMatch.fighters[1].animPhase += elapsed * 4.2;
    renderMatchFrame(ctx, titleBackdropMatch, null, false);
  }

  requestAnimationFrame(tick);
}

// Expose minimal read-only debug/test handle on window for headless automated playtesting
window.__ECHO_ARENA__ = {
  getState: () => ({
    screen: app.screen,
    mode: app.mode,
    stageId: STAGE_ORDER[app.stageIndex],
    match: app.match
      ? {
          phase: app.match.phase,
          roundNumber: app.match.roundNumber,
          p1Rounds: app.match.p1Rounds,
          p2Rounds: app.match.p2Rounds,
          p1Hp: app.match.fighters[0].hp,
          p2Hp: app.match.fighters[1].hp,
          p1Id: app.match.fighters[0].id,
          p2Id: app.match.fighters[1].id,
          winnerSlot: app.match.winnerSlot,
          matchWinnerSlot: app.match.matchWinnerSlot,
        }
      : null,
    arcadeLadder: app.arcadeLadder
      ? {
          currentRung: app.arcadeLadder.currentRung,
          champion: app.arcadeLadder.champion,
          clearedCount: app.arcadeLadder.rungs.filter((r) => r.cleared).length,
        }
      : null,
  }),
};

function init() {
  wireDomEvents();

  // Check deterministic screenshot mode (?shot=cover|select|arcade|ko&seed=1)
  const shotParams = parseShotParams();
  if (shotParams) {
    const scene = buildShotScene(shotParams.shot, shotParams.seed);
    if (scene) {
      app.shotMode = true;
      if (muteBtn) muteBtn.classList.add('hidden');

      if (scene.screen === 'select') {
        app.mode = scene.mode;
        app.p1Index = FIGHTER_ORDER.indexOf(scene.p1Id);
        app.p2Index = FIGHTER_ORDER.indexOf(scene.p2Id);
        app.p1Locked = true;
        app.p2Locked = true;
        app.stageIndex = STAGE_ORDER.indexOf(scene.stageId);
        buildSelectUI();
        showScreen('select');
        renderMatchFrame(ctx, titleBackdropMatch, null, false);
      } else {
        app.match = scene.match;
        app.arcadeLadder = scene.arcadeLadder;
        showScreen('fight');
        renderMatchFrame(ctx, scene.match, scene.arcadeLadder);
      }
      document.documentElement.dataset.shotReady = '1';
      return;
    }
  }

  // Normal interactive startup
  showScreen('title');
  requestAnimationFrame(tick);
}

init();
