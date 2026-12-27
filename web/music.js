// Música del combate: pistas propias (ver pistas.js). Rave en las rondas, nightcore contra los jefes y algo
// más tranquilo en la tienda. Cuando la pelea aprieta se acelera un poco. También dice si un gesto va al compás.
import { TRACKS } from './pistas.js';
export const WINDOW = .065; // segundos de margen a cada lado del pulso
const LEVEL = { rave: .63, night: .63, shop: .35 };

let el = null, track = null, mode = null, paused = false, duckUntil = 0;
const urls = {};
// Se cargan enteras como blob: así se pueden repetir en bucle también dentro de Android.
const load = file => (urls[file] ||= fetch(`musica/${file}.mp3`).then(r => r.blob()).then(b => URL.createObjectURL(b)));

async function change() {
  const mine = track;
  el?.pause();
  if (!mine) return;
  el ||= Object.assign(new Audio(), { loop: true, preservesPitch: false });
  try {
    const url = await load(mine.file);
    if (track !== mine) return;
    if (el.src !== url) el.src = url;
    wake();
  } catch { delete urls[mine.file]; /* sin audio no hay música */ }
}
function wake() {
  if (mode && !paused && el?.src && el.paused && !globalThis.document?.hidden) el.play()?.catch(() => {}); // el navegador puede exigir un toque antes
}
function stop() { el?.pause(); }
globalThis.addEventListener?.('pointerdown', wake, true);
globalThis.addEventListener?.('keydown', wake, true);
globalThis.document?.addEventListener('visibilitychange', () => (document.hidden ? stop() : wake()));
globalThis.document?.addEventListener('apppause', () => { paused = true; stop(); });
globalThis.document?.addEventListener('appresume', () => { paused = false; wake(); });

// Qué debe sonar ahora: 'rave', 'night', 'shop' o null. Se llama en cada fotograma.
export function play(style, { tense = false, round = 0 } = {}) {
  mode = style;
  const list = TRACKS[style], next = list ? list[(style === 'night' ? Math.floor(round / 5) : round) % list.length] : null;
  if (next !== track) { track = next; change(); }
  if (!el || !next) return;
  el.playbackRate = tense ? 1.06 : 1;
  const want = LEVEL[style] * (performance.now() < duckUntil ? .35 : 1); // baja cuando habla Yumi
  el.volume = Math.abs(want - el.volume) < .02 ? want : el.volume + (want - el.volume) * .15;
}
export function duck(seconds) { duckUntil = performance.now() + seconds * 1000; }

// Entre qué dos pulsos va la canción: { d: segundos hasta el más cercano, phase: 0 en el pulso → 1 }.
function beat() {
  if (!track || !el || el.paused || mode === 'shop') return null;
  const b = track.beats, t = el.currentTime * 1000;
  let lo = 0, hi = b.length - 1;
  if (t < b[lo] || t >= b[hi]) return null;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (b[m] <= t) lo = m; else hi = m; }
  const since = t - b[lo], left = b[hi] - t;
  return { d: Math.min(since, left) / 1000 / el.playbackRate, phase: since / (b[hi] - b[lo]) };
}
export const onBeat = () => { const x = beat(); return x !== null && x.d <= WINDOW; };
export const phase = () => beat()?.phase ?? null;
