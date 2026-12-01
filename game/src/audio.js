// Four Seasons Garden — synthesized sound effects.
// One file, one job: every sound the game makes, built from raw WebAudio
// oscillators, so the game ships no audio files at all. All sounds are
// guarded: with no user gesture yet, or in a headless screenshot run, the
// audio context simply never starts and nothing throws.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function ensureAudio() {
  if (ctx || muted) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

function patter(dur) {
  // Water: a quick patter of short filtered blips.
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime;
    for (let i = 0; i < 9; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(900 + Math.random() * 900, t0 + i * 0.05);
      gain.gain.setValueAtTime(0.0001, t0 + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.08, t0 + i * 0.05 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.05 + 0.07);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0 + i * 0.05);
      osc.stop(t0 + i * 0.05 + 0.08);
    }
  } catch {
    // ignore
  }
  void dur;
}

export function playSound(name) {
  if (muted) return;
  ensureAudio();
  if (!ctx) return;
  switch (name) {
    case 'plant': tone(220, 0.12, 'triangle', 0.16, 0, 330); break;
    case 'water': patter(); tone(520, 0.5, 'sine', 0.05, 0, 260); break;
    case 'harvest': tone(523, 0.1, 'triangle', 0.16); tone(659, 0.1, 'triangle', 0.16, 0.09); tone(784, 0.18, 'triangle', 0.16, 0.18); break;
    case 'coin': tone(988, 0.09, 'square', 0.07); tone(1319, 0.14, 'square', 0.07, 0.08); break;
    case 'sell': tone(784, 0.1, 'triangle', 0.15); tone(1047, 0.2, 'triangle', 0.15, 0.09); break;
    case 'weed': tone(180, 0.14, 'sawtooth', 0.1, 0, 90); break;
    case 'day': tone(392, 0.12, 'sine', 0.12); tone(523, 0.16, 'sine', 0.12, 0.11); break;
    case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.13)); break;
    case 'lose': tone(330, 0.3, 'sine', 0.12, 0, 220); tone(262, 0.4, 'sine', 0.12, 0.25); break;
    case 'error': tone(140, 0.12, 'square', 0.08); break;
    default: break;
  }
}
