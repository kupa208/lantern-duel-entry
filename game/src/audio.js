// Tiny WebAudio synth for Lantern Duel. No audio files, no network.
// The context only starts after the first click or key press.

let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

// Call from any user gesture; safe to call again and again.
export function unlockAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  context = new AudioCtor();
}

function tone(freq, start, length, type = 'sine', gain = 0.12, slideTo = null) {
  if (!context || muted) return;
  const t0 = context.currentTime + start;
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + length);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(amp).connect(context.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.05);
}

function noiseBurst(start, length, gain = 0.08) {
  if (!context || muted) return;
  const t0 = context.currentTime + start;
  const size = Math.floor(context.sampleRate * length);
  const buffer = context.createBuffer(1, size, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const amp = context.createGain();
  amp.gain.value = gain;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;
  source.connect(filter).connect(amp).connect(context.destination);
  source.start(t0);
}

// One named sound per game moment.
export function playSound(name) {
  if (!context || muted) return;
  if (name === 'deal') {
    noiseBurst(0, 0.12, 0.05);
    tone(520, 0, 0.08, 'triangle', 0.05, 700);
  } else if (name === 'select') {
    tone(660, 0, 0.07, 'triangle', 0.06);
  } else if (name === 'play') {
    noiseBurst(0, 0.16, 0.09);
    tone(392, 0, 0.14, 'triangle', 0.1, 587);
  } else if (name === 'hit') {
    tone(160, 0, 0.22, 'sawtooth', 0.1, 70);
    noiseBurst(0, 0.18, 0.1);
  } else if (name === 'counter') {
    tone(880, 0, 0.12, 'square', 0.05);
    tone(1175, 0.09, 0.18, 'square', 0.05);
    tone(1568, 0.18, 0.24, 'triangle', 0.08);
  } else if (name === 'shield') {
    tone(523, 0, 0.2, 'sine', 0.1);
    tone(784, 0.08, 0.24, 'sine', 0.08);
  } else if (name === 'heal') {
    tone(523, 0, 0.18, 'sine', 0.09);
    tone(659, 0.12, 0.18, 'sine', 0.09);
    tone(784, 0.24, 0.3, 'sine', 0.09);
  } else if (name === 'shift') {
    tone(440, 0, 0.25, 'triangle', 0.09, 880);
  } else if (name === 'hurt') {
    tone(220, 0, 0.25, 'sawtooth', 0.09, 110);
  } else if (name === 'win') {
    [523, 659, 784, 1047].forEach((freq, i) => tone(freq, i * 0.14, 0.4, 'triangle', 0.12));
  } else if (name === 'lose') {
    [392, 330, 262, 196].forEach((freq, i) => tone(freq, i * 0.18, 0.42, 'triangle', 0.11));
  } else if (name === 'turn') {
    tone(587, 0, 0.1, 'triangle', 0.07);
    tone(880, 0.09, 0.14, 'triangle', 0.07);
  }
}
