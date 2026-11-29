/**
 * ECHO ARENA entry point: manages screen state machine (title, character select,
 * active match, match end), fixed 60Hz simulation loop, UI wiring, and deterministic
 * screenshot mode (?shot=...).
 */

import { STAGE, MATCH } from './config.js';
import { FIGHTER_ROSTER, FIGHTER_ORDER } from './fighters.js';
import { createMatchState, stepMatchSimulation } from './combat.js';
import { createInputController } from './input.js';
import { renderMatchFrame } from './render.js';
import { createAudioEngine } from './audio.js';
import { parseShotParams, buildShotMatch } from './shots.js';

const canvas = document.getElementById('arena');
const ctx = canvas.getContext('2d');
canvas.width = STAGE.WIDTH;
canvas.height = STAGE.HEIGHT;

const screens = {
  title: document.getElementById('screen-title'),
  select: document.getElementById('screen-select'),
  matchEnd: document.getElementById('screen-match-end'),
};

const btnPlay = document.getElementById('btn-play');
const btnStartMatch = document.getElementById('btn-start-match');
const btnRematch = document.getElementById('btn-rematch');
const btnBackMenu = document.getElementById('btn-back-menu');
const btnMute = document.getElementById('btn-mute');

const p1SelectName = document.getElementById('p1-select-name');
const p1SelectRole = document.getElementById('p1-select-role');
const p1SelectStatus = document.getElementById('p1-select-status');
const p2SelectName = document.getElementById('p2-select-name');
const p2SelectRole = document.getElementById('p2-select-role');
const p2SelectStatus = document.getElementById('p2-select-status');
const mirrorNote = document.getElementById('mirror-note');

const winnerHeading = document.getElementById('winner-heading');
const winnerScore = document.getElementById('winner-score');

const audio = createAudioEngine();

const app = {
  screen: 'title', // 'title' | 'select' | 'play' | 'matchEnd' | 'shot'
  p1Index: 0,
  p2Index: 1,
  p1Locked: false,
  p2Locked: false,
  match: createMatchState('ruka', 'sera', 1),
  accumulator: 0,
  lastTimestamp: 0,
};

function setOverlayVisibility(activeScreen) {
  app.screen = activeScreen;
  screens.title.classList.toggle('hidden', activeScreen !== 'title');
  screens.select.classList.toggle('hidden', activeScreen !== 'select');
  screens.matchEnd.classList.toggle('hidden', activeScreen !== 'matchEnd');
  btnMute.classList.toggle('hidden', activeScreen === 'shot');
}

function updateSelectDisplay() {
  const f1 = FIGHTER_ROSTER[FIGHTER_ORDER[app.p1Index]];
  const f2 = FIGHTER_ROSTER[FIGHTER_ORDER[app.p2Index]];

  p1SelectName.textContent = f1.name;
  p1SelectRole.textContent = `${f1.title} · ${f1.archetype}`;
  p1SelectStatus.textContent = app.p1Locked ? 'READY!' : 'A / D choose · F lock';
  p1SelectStatus.classList.toggle('locked', app.p1Locked);

  p2SelectName.textContent = f2.name;
  p2SelectRole.textContent = `${f2.title} · ${f2.archetype}`;
  p2SelectStatus.textContent = app.p2Locked ? 'READY!' : '← / → choose · , lock';
  p2SelectStatus.classList.toggle('locked', app.p2Locked);

  mirrorNote.classList.toggle('hidden', f1.id !== f2.id);

  // Live preview of selected fighters on stage behind select UI
  app.match = createMatchState(f1.id, f2.id, 1);
  app.match.phase = 'fight';
}

function startNewMatch() {
  audio.unlock();
  const p1Id = FIGHTER_ORDER[app.p1Index];
  const p2Id = FIGHTER_ORDER[app.p2Index];
  app.match = createMatchState(p1Id, p2Id, Math.floor(Date.now() % 100000) || 1);
  setOverlayVisibility('play');
}

function openCharacterSelect() {
  audio.unlock();
  app.p1Locked = false;
  app.p2Locked = false;
  updateSelectDisplay();
  setOverlayVisibility('select');
}

function updateMuteButton() {
  btnMute.textContent = audio.isMuted() ? 'SOUND: OFF (M)' : 'SOUND: ON (M)';
}

function handleGlobalKey(code) {
  if (app.screen === 'shot') return;

  if (code === 'KeyM') {
    audio.toggleMute();
    updateMuteButton();
    return;
  }

  if (app.screen === 'title') {
    if (code === 'Enter' || code === 'Space') {
      openCharacterSelect();
    }
    return;
  }

  if (app.screen === 'select') {
    if (code === 'Escape') {
      setOverlayVisibility('title');
      return;
    }
    if (code === 'Enter') {
      startNewMatch();
      return;
    }
    if (!app.p1Locked && (code === 'KeyA' || code === 'KeyD')) {
      app.p1Index = (app.p1Index + 1) % FIGHTER_ORDER.length;
      audio.playWhoosh('jab');
      updateSelectDisplay();
    } else if (code === 'KeyF') {
      app.p1Locked = !app.p1Locked;
      audio.playBlock();
      updateSelectDisplay();
    }
    if (!app.p2Locked && (code === 'ArrowLeft' || code === 'ArrowRight')) {
      app.p2Index = (app.p2Index + 1) % FIGHTER_ORDER.length;
      audio.playWhoosh('jab');
      updateSelectDisplay();
    } else if (code === 'Comma') {
      app.p2Locked = !app.p2Locked;
      audio.playBlock();
      updateSelectDisplay();
    }
    if (app.p1Locked && app.p2Locked) {
      startNewMatch();
    }
    return;
  }

  if (app.screen === 'play') {
    if (code === 'Escape') {
      setOverlayVisibility('title');
    } else if (code === 'KeyR') {
      startNewMatch();
    }
    return;
  }

  if (app.screen === 'matchEnd') {
    if (code === 'KeyR' || code === 'Enter') {
      startNewMatch();
    } else if (code === 'Escape') {
      setOverlayVisibility('title');
    }
  }
}

const input = createInputController(handleGlobalKey);

btnPlay.addEventListener('click', openCharacterSelect);
btnStartMatch.addEventListener('click', startNewMatch);
btnRematch.addEventListener('click', startNewMatch);
btnBackMenu.addEventListener('click', () => setOverlayVisibility('title'));
btnMute.addEventListener('click', () => {
  audio.toggleMute();
  updateMuteButton();
});

document.getElementById('p1-cycle').addEventListener('click', () => {
  app.p1Index = (app.p1Index + 1) % FIGHTER_ORDER.length;
  app.p1Locked = false;
  updateSelectDisplay();
});
document.getElementById('p2-cycle').addEventListener('click', () => {
  app.p2Index = (app.p2Index + 1) % FIGHTER_ORDER.length;
  app.p2Locked = false;
  updateSelectDisplay();
});

function showMatchEndOverlay() {
  const [w0, w1] = app.match.wins;
  const winnerIdx = w0 >= w1 ? 0 : 1;
  const winner = app.match.fighters[winnerIdx];
  winnerHeading.textContent = `${winner.name} WINS!`;
  winnerScore.textContent = `FINAL ROUNDS: ${w0} – ${w1}`;
  setOverlayVisibility('matchEnd');
}

function tickFrame(timestamp) {
  if (!app.lastTimestamp) app.lastTimestamp = timestamp;
  const elapsed = Math.min(0.05, (timestamp - app.lastTimestamp) / 1000);
  app.lastTimestamp = timestamp;

  if (app.screen === 'play') {
    app.accumulator += elapsed;
    while (app.accumulator >= MATCH.FIXED_DT) {
      const frameInputs = input.pollFrame();
      stepMatchSimulation(app.match, frameInputs, audio);
      app.accumulator -= MATCH.FIXED_DT;
      if (app.match.phase === 'matchEnd') {
        showMatchEndOverlay();
        break;
      }
    }
  } else if (app.screen === 'title' || app.screen === 'select') {
    app.match.time += elapsed;
  }

  renderMatchFrame(ctx, app.match);
  requestAnimationFrame(tickFrame);
}

// Check for deterministic screenshot mode (?shot=cover&seed=1 etc.)
const shotParams = parseShotParams();
if (shotParams) {
  app.match = buildShotMatch(shotParams.shot, shotParams.seed);
  setOverlayVisibility('shot');
  renderMatchFrame(ctx, app.match);
  window.__ECHO_ARENA_READY__ = true;
} else {
  app.match.phase = 'fight';
  updateSelectDisplay();
  updateMuteButton();
  setOverlayVisibility('title');
  requestAnimationFrame(tickFrame);
}
