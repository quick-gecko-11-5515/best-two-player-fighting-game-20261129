// Keyboard input manager with P1/P2 bindings, double-tap dash detection, and 8-frame action buffering.

import { DASH_DOUBLE_TAP_MS, INPUT_BUFFER_FRAMES } from './config.js';

const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  sweep: 'KeyG',
  heavy: 'KeyH',
  special: 'KeyJ',
};

const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'Comma',
  sweep: 'Period',
  heavy: 'Slash',
  special: 'ShiftRight',
};

const PREVENT_CODES = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  'Slash',
]);

export function createInputManager() {
  const held = new Set();
  const buffers = [createBufferState(), createBufferState()];
  const lastTap = [
    { dir: 0, time: 0 },
    { dir: 0, time: 0 },
  ];
  const globalListeners = [];

  function createBufferState() {
    return {
      jump: 0,
      jab: 0,
      sweep: 0,
      heavy: 0,
      special: 0,
      dashDir: 0,
      dashTimer: 0,
    };
  }

  function registerTap(slot, dir, now) {
    const prev = lastTap[slot];
    if (prev.dir === dir && now - prev.time <= DASH_DOUBLE_TAP_MS) {
      buffers[slot].dashDir = dir;
      buffers[slot].dashTimer = INPUT_BUFFER_FRAMES;
      prev.dir = 0;
      prev.time = 0;
    } else {
      prev.dir = dir;
      prev.time = now;
    }
  }

  function handleKeyDown(e) {
    if (PREVENT_CODES.has(e.code)) {
      e.preventDefault();
    }
    const isFresh = !held.has(e.code);
    held.add(e.code);

    if (!isFresh) return;
    const now = performance.now();

    // P1 buffered triggers
    if (e.code === P1_KEYS.left) registerTap(0, -1, now);
    if (e.code === P1_KEYS.right) registerTap(0, 1, now);
    if (e.code === P1_KEYS.jump) buffers[0].jump = INPUT_BUFFER_FRAMES;
    if (e.code === P1_KEYS.jab) buffers[0].jab = INPUT_BUFFER_FRAMES;
    if (e.code === P1_KEYS.sweep) buffers[0].sweep = INPUT_BUFFER_FRAMES;
    if (e.code === P1_KEYS.heavy) buffers[0].heavy = INPUT_BUFFER_FRAMES;
    if (e.code === P1_KEYS.special) buffers[0].special = INPUT_BUFFER_FRAMES;

    // P2 buffered triggers
    if (e.code === P2_KEYS.left) registerTap(1, -1, now);
    if (e.code === P2_KEYS.right) registerTap(1, 1, now);
    if (e.code === P2_KEYS.jump) buffers[1].jump = INPUT_BUFFER_FRAMES;
    if (e.code === P2_KEYS.jab) buffers[1].jab = INPUT_BUFFER_FRAMES;
    if (e.code === P2_KEYS.sweep) buffers[1].sweep = INPUT_BUFFER_FRAMES;
    if (e.code === P2_KEYS.heavy) buffers[1].heavy = INPUT_BUFFER_FRAMES;
    if (e.code === P2_KEYS.special) buffers[1].special = INPUT_BUFFER_FRAMES;

    for (const fn of globalListeners) fn(e.code);
  }

  function handleKeyUp(e) {
    held.delete(e.code);
  }

  function handleBlur() {
    held.clear();
  }

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);

  function samplePlayer(slot) {
    const map = slot === 0 ? P1_KEYS : P2_KEYS;
    const buf = buffers[slot];
    const left = held.has(map.left);
    const right = held.has(map.right);
    const dirX = (right ? 1 : 0) - (left ? 1 : 0);

    const cmd = {
      dirX,
      block: held.has(map.block),
      jump: buf.jump > 0,
      jab: buf.jab > 0,
      sweep: buf.sweep > 0,
      heavy: buf.heavy > 0,
      special: buf.special > 0,
      dashDir: buf.dashTimer > 0 ? buf.dashDir : 0,
    };

    // Consume buffered triggers once fired; decay remaining buffers
    if (buf.jump > 0) buf.jump = 0;
    if (buf.jab > 0) buf.jab = 0;
    if (buf.sweep > 0) buf.sweep = 0;
    if (buf.heavy > 0) buf.heavy = 0;
    if (buf.special > 0) buf.special = 0;
    if (buf.dashTimer > 0) {
      buf.dashTimer = 0;
      buf.dashDir = 0;
    }

    return cmd;
  }

  function clearBuffers() {
    for (const buf of buffers) {
      buf.jump = 0;
      buf.jab = 0;
      buf.sweep = 0;
      buf.heavy = 0;
      buf.special = 0;
      buf.dashDir = 0;
      buf.dashTimer = 0;
    }
  }

  function onKey(listener) {
    globalListeners.push(listener);
  }

  return {
    samplePlayer,
    clearBuffers,
    onKey,
  };
}
