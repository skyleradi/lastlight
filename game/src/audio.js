// Sound from the browser's own synth, so the game ships no audio file: a note rising with the length of
// the word, a dull thud for a refusal, a low sweep when a letter burns.
let ctx = null;
let armed = false;

/** The browser only lets sound start after a real key press, so nothing is created before one. */
export function arm() {
  armed = true;
}

function audio() {
  if (!armed) return null;
  if (!ctx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, duration = 0.16, type = 'sine', gainValue = 0.05, slideTo = null) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + duration);
  gain.gain.setValueAtTime(0.0001, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(gainValue, ac.currentTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + duration + 0.02);
}

/** A word lands: a small rising arpeggio whose height follows the word's length. */
export function light(length) {
  const base = 320 + length * 34;
  tone(base, 0.1, 'triangle', 0.045);
  setTimeout(() => tone(base * 1.26, 0.12, 'triangle', 0.04), 70);
  setTimeout(() => tone(base * 1.6, 0.16, 'sine', 0.035), 140);
}

/** A refused word: one flat buzz. */
export function refuse() {
  tone(150, 0.13, 'square', 0.03, 110);
}

/** A burned letter going out. */
export function burn() {
  tone(420, 0.2, 'sawtooth', 0.022, 120);
}

/** The stage closing. */
export function clear() {
  [392, 494, 587, 784].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.04), i * 110));
}

/** The run ending. */
export function dark() {
  tone(220, 0.5, 'sine', 0.04, 70);
}

/** A hint being spent. */
export function hint() {
  tone(880, 0.1, 'sine', 0.03);
}
