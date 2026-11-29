/**
 * Keyboard input handler for P1 and P2 with double-tap dash detection
 * and an 9-frame move input buffer so attacks come out crisply on wakeup/recovery.
 */

import { MATCH } from './config.js';

const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  sweep: 'KeyG',
  heavy: 'KeyH',
  bolt: 'KeyJ',
};

const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'Comma',
  sweep: 'Period',
  heavy: 'Slash',
  bolt: 'ShiftRight',
};

const MOVE_PRIORITY = ['bolt', 'heavy', 'sweep', 'jab'];

function createPlayerBuffer(keyMap) {
  return {
    keyMap,
    held: new Set(),
    justPressed: new Set(),
    bufferedMove: null,
    bufferFrames: 0,
    lastTapDir: 0,
    lastTapFrame: -999,
    pendingDashDir: 0,
  };
}

export function createInputController(onGlobalKey) {
  const players = [createPlayerBuffer(P1_KEYS), createPlayerBuffer(P2_KEYS)];
  let tick = 0;

  function handleKeyDown(event) {
    const code = event.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      event.preventDefault();
    }

    if (!event.repeat) {
      onGlobalKey?.(code);
    }

    for (const p of players) {
      const km = p.keyMap;
      if (!event.repeat) {
        if (!p.held.has(code)) {
          p.justPressed.add(code);
        }
        // Double-tap left/right dash detection
        if (code === km.left || code === km.right) {
          const dir = code === km.left ? -1 : 1;
          if (p.lastTapDir === dir && tick - p.lastTapFrame <= MATCH.DOUBLE_TAP_WINDOW_FRAMES) {
            p.pendingDashDir = dir;
            p.lastTapDir = 0;
          } else {
            p.lastTapDir = dir;
            p.lastTapFrame = tick;
          }
        }
        // Attack move buffering
        for (const moveId of MOVE_PRIORITY) {
          if (code === km[moveId]) {
            p.bufferedMove = moveId;
            p.bufferFrames = MATCH.INPUT_BUFFER_FRAMES;
            break;
          }
        }
      }
      p.held.add(code);
    }
  }

  function handleKeyUp(event) {
    const code = event.code;
    for (const p of players) {
      p.held.delete(code);
    }
  }

  function handleBlur() {
    for (const p of players) {
      p.held.clear();
      p.justPressed.clear();
      p.bufferedMove = null;
      p.bufferFrames = 0;
      p.pendingDashDir = 0;
    }
  }

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);

  return {
    pollFrame() {
      tick += 1;
      return players.map((p) => {
        const km = p.keyMap;
        const left = p.held.has(km.left);
        const right = p.held.has(km.right);
        const moveX = (right ? 1 : 0) - (left ? 1 : 0);
        const jump = p.justPressed.has(km.jump);
        const block = p.held.has(km.block);
        const dashDir = p.pendingDashDir;
        const bufferedMove = p.bufferFrames > 0 ? p.bufferedMove : null;

        p.justPressed.clear();
        p.pendingDashDir = 0;
        if (p.bufferFrames > 0) {
          p.bufferFrames -= 1;
          if (p.bufferFrames === 0) p.bufferedMove = null;
        }

        return {
          moveX,
          jump,
          block,
          dashDir,
          bufferedMove,
          consumeMove() {
            p.bufferedMove = null;
            p.bufferFrames = 0;
          },
        };
      });
    },
    destroy() {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    },
  };
}
