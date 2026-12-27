// Música del combate, sintetizada por la app (nada de canciones ajenas): rave a 150 pulsos por minuto
// en las rondas y nightcore a 174 contra los jefes. También dice si un gesto ha caído al compás.
export const STYLES = { rave: { bpm: 150, octave: 0 }, night: { bpm: 174, octave: 12 } };
export const WINDOW = .065; // segundos de margen a cada lado del pulso

const ROOTS = [57, 53, 48, 55], CHORDS = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]]; // la m, fa, do, sol
// Melodías de 16 pasos: nota del acorde (3 = la raíz, una octava arriba) o nada. Cambian cada ronda.
const RIFFS = [
  [0, , 2, , 3, , 2, 1, , 2, , 3, 4, , 3, 2], [3, , , 2, , , 1, , 3, , 4, , 5, 4, 3, ], [0, 1, 2, 3, , 2, , 3, 5, , 4, , 3, , 2, ],
  [5, , 3, , 4, , 2, , 3, 3, , 2, , 1, 0, ], [2, , 2, 3, , 5, , 3, 2, , 1, , 2, , , ],
];
const hz = n => 440 * 2 ** ((n - 69) / 12);

function kit(ctx) {
  const comp = ctx.createDynamicsCompressor(), master = ctx.createGain(), pump = ctx.createGain();
  master.gain.value = 0; pump.connect(master); master.connect(comp); comp.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate), d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return { ctx, master, pump, noise };
}
function env(k, t, len, vol, out) {
  const g = k.ctx.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  g.connect(out); return g;
}
function osc(k, type, freq, t, len, out, detune = 0) {
  const o = k.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = detune;
  o.connect(out); o.start(t); o.stop(t + len); return o;
}
function filter(k, type, freq, out) { const f = k.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.connect(out); return f; }
function hiss(k, t, len, type, freq, vol) {
  const s = k.ctx.createBufferSource(); s.buffer = k.noise; s.connect(filter(k, type, freq, env(k, t, len, vol, k.master)));
  s.start(t); s.stop(t + len);
}

// Un paso de semicorchea: bombo a negras, platillo a contratiempo, bajo, acordes «supersaw» y melodía.
function step(k, n, t, style, riff, hype) {
  const s = n % 16, bar = Math.floor(n / 16), c = bar % 4, root = ROOTS[c], len = 15 / STYLES[style].bpm;
  if (s % 4 === 0) {
    const o = osc(k, 'sine', 160, t, .28, env(k, t, .28, .9, k.master)); o.frequency.exponentialRampToValueAtTime(44, t + .13);
    k.pump.gain.setValueAtTime(.25, t); k.pump.gain.linearRampToValueAtTime(1, t + len * 3); // el «bombeo» de la rave
  }
  if (s % 4 === 2) hiss(k, t, .07, 'highpass', 8000, .22);
  if (s === 4 || s === 12) hiss(k, t, .14, 'bandpass', 1800, .4);
  if (hype && s % 2 === 0) hiss(k, t, .05, 'bandpass', 2600, .1 + s / 100); // redoble cuando la cosa aprieta
  if (s % 4 !== 0) {
    const f = filter(k, 'lowpass', 500, env(k, t, len * .95, .22, k.pump));
    f.Q.value = 7; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(260, t + len);
    osc(k, 'sawtooth', hz(root - 24 + (s % 4 === 3 ? 12 : 0)), t, len, f);
  }
  if (s === 2 || s === 6 || s === 11) {
    const g = filter(k, 'lowpass', 3800, env(k, t, len * 2, .035, k.pump));
    for (const i of CHORDS[c]) for (const d of [-14, 0, 14]) osc(k, 'sawtooth', hz(root + i), t, len * 2, g, d);
  }
  const note = bar % 8 < 2 ? undefined : riff[s]; // dos compases sin melodía antes de cada subidón
  if (note !== undefined) {
    const f = hz(root + 12 + STYLES[style].octave + CHORDS[c][note % 3] + 12 * Math.floor(note / 3));
    const g = env(k, t, len * 1.8, style === 'night' ? .07 : .06, k.pump);
    osc(k, 'square', f, t, len * 1.8, g, -7); osc(k, 'sawtooth', f, t, len * 1.8, g, 9);
  }
  if (bar % 8 === 1 && s === 0) hiss(k, t, .5, 'highpass', 3000, .12);
}

let k = null, mode = null, hype = false, riff = 0, n = 0, next = 0, timer = 0, paused = false, duckUntil = 0;
let beats = []; // momentos (del reloj de audio) de los últimos pulsos programados
const LEVEL = .5;

function tick() {
  if (!k) return;
  const ctx = k.ctx, now = ctx.currentTime, on = mode && !paused && !globalThis.document?.hidden;
  k.master.gain.setTargetAtTime(!on ? 0 : now < duckUntil ? LEVEL * .3 : LEVEL, now, .08); // baja cuando habla Yumi
  if (!on) { if (!mode || paused) { clearInterval(timer); timer = 0; beats = []; } return; }
  if (next < now) { next = now + .05; n = 0; beats = []; }
  while (next < now + .15) {
    if (n % 4 === 0) { beats.push(next); if (beats.length > 8) beats.shift(); }
    step(k, n, next, mode, RIFFS[riff % RIFFS.length], hype);
    n++; next += 15 / STYLES[mode].bpm;
  }
}
function wake() {
  if (!mode || paused) return;
  try {
    k ||= kit(new (globalThis.AudioContext || globalThis.webkitAudioContext)());
    if (k.ctx.state === 'suspended') k.ctx.resume();
    timer ||= setInterval(tick, 30);
  } catch { /* sin audio no hay música */ }
}
globalThis.addEventListener?.('pointerdown', wake, true);
globalThis.document?.addEventListener('apppause', () => { paused = true; k?.ctx.suspend(); });
globalThis.document?.addEventListener('appresume', () => { paused = false; wake(); });

// Qué debe sonar ahora: 'rave', 'night' o null. Se llama en cada fotograma.
export function play(style, { tense = false, round = 0 } = {}) {
  hype = tense; riff = round;
  if (style === mode) return;
  mode = style; wake();
}
export function duck(seconds) { if (k) duckUntil = k.ctx.currentTime + seconds; }
// Cuánto falta o sobra respecto al pulso más cercano, en segundos, tal como se oye por el altavoz.
function offset() {
  if (!mode || !beats.length || k.ctx.state !== 'running') return null;
  const heard = k.ctx.currentTime - (k.ctx.outputLatency || k.ctx.baseLatency || 0), period = 60 / STYLES[mode].bpm;
  const d = (((heard - beats[0]) % period) + period) % period;
  return d > period / 2 ? d - period : d;
}
export const onBeat = () => { const d = offset(); return d !== null && Math.abs(d) <= WINDOW; };
// 0 justo en el pulso, hasta 1 justo antes del siguiente; null si no suena nada.
export function phase() { const d = offset(); return d === null ? null : (d / (60 / STYLES[mode].bpm) + 1) % 1; }

// Para escuchar o probar un estilo sin altavoz (OfflineAudioContext).
export function render(ctx, style, seconds, tense = false) {
  const kk = kit(ctx); kk.master.gain.value = LEVEL;
  for (let i = 0, t = 0; t < seconds; i++, t += 15 / STYLES[style].bpm) step(kk, i + 32, t, style, RIFFS[0], tense);
  return ctx.startRendering();
}
