/**
 * Procedural WebAudio synthesizer for combat impacts, whooshes, metallic guard clangs,
 * Echo Bolt launches, KO shockwave booms, round bells, and victory fanfare.
 */

export function createAudioEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playNoiseBurst(duration, filterFreq, gainPeak, q = 1.2) {
    const audio = ensureContext();
    if (!audio) return;
    const sampleCount = Math.max(1, Math.floor(audio.sampleRate * duration));
    const buffer = audio.createBuffer(1, sampleCount, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.42));
    }
    const src = audio.createBufferSource();
    src.buffer = buffer;

    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = q;

    const gain = audio.createGain();
    const now = audio.currentTime;
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    src.start(now);
  }

  function playTone(type, startFreq, endFreq, duration, gainPeak, delay = 0) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    unlock() {
      ensureContext();
    },
    playWhoosh(moveId) {
      const freq = moveId === 'heavy' ? 320 : moveId === 'sweep' ? 460 : 720;
      const dur = moveId === 'heavy' ? 0.16 : 0.09;
      playNoiseBurst(dur, freq, 0.14, 1.8);
    },
    playHit(moveId) {
      if (moveId === 'heavy') {
        playTone('sawtooth', 160, 42, 0.22, 0.28);
        playNoiseBurst(0.16, 420, 0.24, 0.9);
      } else if (moveId === 'sweep') {
        playTone('triangle', 210, 65, 0.16, 0.22);
        playNoiseBurst(0.12, 680, 0.18, 1.1);
      } else {
        playTone('triangle', 260, 95, 0.09, 0.18);
        playNoiseBurst(0.07, 1100, 0.14, 1.4);
      }
    },
    playBlock() {
      playTone('square', 920, 560, 0.11, 0.14);
      playTone('triangle', 1480, 1120, 0.13, 0.12);
      playNoiseBurst(0.06, 2200, 0.12, 3.0);
    },
    playDash() {
      playNoiseBurst(0.1, 1300, 0.11, 2.2);
    },
    playJump() {
      playTone('sine', 190, 420, 0.11, 0.09);
    },
    playBoltCast() {
      playTone('sawtooth', 540, 180, 0.22, 0.16);
      playTone('sine', 880, 1320, 0.14, 0.12);
    },
    playKo() {
      playTone('sawtooth', 135, 32, 0.55, 0.32);
      playTone('sine', 95, 28, 0.65, 0.28);
      playNoiseBurst(0.35, 280, 0.26, 0.7);
    },
    playRoundBell() {
      playTone('triangle', 660, 655, 0.45, 0.15);
      playTone('sine', 1320, 1310, 0.35, 0.08);
    },
    playFightGo() {
      playTone('sawtooth', 440, 880, 0.18, 0.16);
    },
    playVictoryJingle() {
      playTone('triangle', 523.25, 523.25, 0.16, 0.14, 0.0);
      playTone('triangle', 659.25, 659.25, 0.16, 0.14, 0.13);
      playTone('triangle', 783.99, 783.99, 0.32, 0.18, 0.26);
    },
  };
}
