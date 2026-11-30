// Procedural WebAudio sound synthesizer (zero external audio files).
// Produces distinct SFX for light/medium/heavy strikes, blocks, armor glints, grabs, projectiles, and KOs.

export function createAudioEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = new AudioCtor();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playNoiseBurst(audioCtx, duration, filterFreq, gainVal, q = 1.5) {
    const sampleCount = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
    const buffer = audioCtx.createBuffer(1, sampleCount, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.35));
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = q;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    src.start();
  }

  function playTone(audioCtx, type, startFreq, endFreq, duration, gainVal, delay = 0) {
    const t0 = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(gainVal, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function play(name) {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    switch (name) {
      case 'whoosh':
        playNoiseBurst(audioCtx, 0.09, 950, 0.12, 1.2);
        break;
      case 'hitLight':
        playTone(audioCtx, 'triangle', 220, 75, 0.09, 0.24);
        playNoiseBurst(audioCtx, 0.06, 1500, 0.16, 1.0);
        break;
      case 'hitMed':
        playTone(audioCtx, 'sawtooth', 180, 52, 0.14, 0.26);
        playNoiseBurst(audioCtx, 0.1, 1050, 0.22, 0.9);
        break;
      case 'hitHeavy':
        playTone(audioCtx, 'sawtooth', 145, 36, 0.22, 0.34);
        playNoiseBurst(audioCtx, 0.16, 650, 0.3, 0.8);
        break;
      case 'grabSlam':
        playTone(audioCtx, 'square', 110, 28, 0.3, 0.36);
        playNoiseBurst(audioCtx, 0.24, 420, 0.34, 0.7);
        break;
      case 'block':
        playTone(audioCtx, 'square', 820, 510, 0.11, 0.18);
        playTone(audioCtx, 'triangle', 1420, 960, 0.09, 0.14);
        break;
      case 'armor':
        playTone(audioCtx, 'sawtooth', 520, 320, 0.14, 0.22);
        playTone(audioCtx, 'square', 1180, 880, 0.12, 0.15);
        break;
      case 'bolt':
        playTone(audioCtx, 'sawtooth', 420, 780, 0.16, 0.16);
        playTone(audioCtx, 'sine', 640, 290, 0.22, 0.12, 0.03);
        break;
      case 'starLance':
        playTone(audioCtx, 'sine', 1040, 520, 0.18, 0.18);
        playTone(audioCtx, 'triangle', 1560, 880, 0.14, 0.12);
        break;
      case 'starTrap':
        playTone(audioCtx, 'sine', 660, 990, 0.2, 0.14);
        break;
      case 'starfall':
        playTone(audioCtx, 'sine', 1200, 380, 0.35, 0.2);
        playTone(audioCtx, 'triangle', 880, 240, 0.35, 0.16, 0.08);
        break;
      case 'jump':
        playTone(audioCtx, 'sine', 240, 460, 0.1, 0.11);
        break;
      case 'dash':
        playNoiseBurst(audioCtx, 0.1, 1800, 0.14, 1.8);
        break;
      case 'roundStart':
        playTone(audioCtx, 'triangle', 392, 392, 0.16, 0.18);
        playTone(audioCtx, 'triangle', 523, 523, 0.22, 0.2, 0.18);
        break;
      case 'fightStart':
        playTone(audioCtx, 'sawtooth', 523, 659, 0.22, 0.22);
        break;
      case 'ko':
        playTone(audioCtx, 'sawtooth', 160, 28, 0.55, 0.38);
        playNoiseBurst(audioCtx, 0.36, 360, 0.36, 0.6);
        break;
      case 'victory':
        playTone(audioCtx, 'triangle', 523, 523, 0.14, 0.18, 0);
        playTone(audioCtx, 'triangle', 659, 659, 0.14, 0.18, 0.13);
        playTone(audioCtx, 'triangle', 784, 784, 0.28, 0.22, 0.26);
        break;
      case 'ui':
        playTone(audioCtx, 'triangle', 620, 740, 0.06, 0.11);
        break;
      default:
        break;
    }
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return { play, toggleMute, isMuted };
}
