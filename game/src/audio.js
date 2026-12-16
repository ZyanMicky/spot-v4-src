// audio.js — tiny WebAudio chimes, synthesized live, no sound files.
// Every cue is a few sine/triangle notes with a soft envelope so finds
// feel rewarding and mistakes sting just a little.

let context = null;
let enabled = true;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

export function setSoundEnabled(on) {
  enabled = on;
  if (on) ensureContext();
}

export function soundEnabled() {
  return enabled;
}

function tone(freq, startAt, duration, type, volume) {
  const ctx = ensureContext();
  if (!ctx || !enabled) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t0 = ctx.currentTime + startAt;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

// Rising two-note chime; pitch climbs with the current streak.
export function playFind(streak) {
  const base = 660 * Math.pow(1.059, Math.min(streak, 8));
  tone(base, 0, 0.22, 'sine', 0.16);
  tone(base * 1.5, 0.07, 0.3, 'sine', 0.16);
  tone(base * 2, 0.14, 0.34, 'triangle', 0.08);
}

export function playWrong() {
  tone(196, 0, 0.2, 'square', 0.05);
  tone(147, 0.05, 0.26, 'square', 0.05);
}

export function playHint() {
  tone(1046, 0, 0.18, 'sine', 0.1);
  tone(1568, 0.1, 0.26, 'sine', 0.1);
}

export function playClick() {
  tone(880, 0, 0.07, 'triangle', 0.06);
}

export function playWin() {
  const notes = [523, 659, 784, 1046, 784, 1046, 1318];
  notes.forEach((freq, i) => tone(freq, i * 0.11, 0.42, 'triangle', 0.13));
  tone(262, 0, 0.9, 'sine', 0.07);
  tone(392, 0.22, 0.8, 'sine', 0.06);
}

export function playTimeUp() {
  tone(392, 0, 0.3, 'triangle', 0.1);
  tone(330, 0.18, 0.3, 'triangle', 0.1);
  tone(262, 0.36, 0.55, 'triangle', 0.11);
}
