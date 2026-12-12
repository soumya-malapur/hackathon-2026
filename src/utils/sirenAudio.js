// Web Audio API Emergency Siren & Flood Warning Tone Generator (no external audio files required)
let audioCtx = null;
let sirenInterval = null;
let activeOsc = null;
let activeGain = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function stopSiren() {
  if (sirenInterval) {
    clearInterval(sirenInterval);
    sirenInterval = null;
  }
  if (activeOsc) {
    try {
      activeOsc.stop();
      activeOsc.disconnect();
    } catch {
      // ignore
    }
    activeOsc = null;
  }
  if (activeGain) {
    try {
      activeGain.disconnect();
    } catch {
      // ignore
    }
    activeGain = null;
  }
}

export function startSiren({ durationMs = 10000 } = {}) {
  stopSiren();
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(680, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    activeOsc = osc;
    activeGain = gain;

    let high = false;
    sirenInterval = setInterval(() => {
      if (!activeOsc || !audioCtx) return;
      high = !high;
      activeOsc.frequency.setValueAtTime(high ? 960 : 660, audioCtx.currentTime);
    }, 380);

    if (durationMs > 0) {
      setTimeout(() => {
        stopSiren();
      }, durationMs);
    }
    return true;
  } catch {
    return false;
  }
}

export function playWarningTone() {
  const ctx = getAudioContext();
  if (!ctx) return false;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.setValueAtTime(660, ctx.currentTime + 0.18);
    osc.frequency.setValueAtTime(520, ctx.currentTime + 0.36);

    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.68);
    return true;
  } catch {
    return false;
  }
}
