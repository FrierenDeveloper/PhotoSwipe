import { duck } from './music.js';
// Yumi, la anunciadora gyaru del torneo: retrato en pixel art y frases en japonés grabadas de
// antemano (voz "Leda" de Gemini), con subtítulo. La app solo reproduce archivos: ni IA ni conexión.

// evento: [archivo de voz/, subtítulo]
export const CLIPS = {
  rapido: [['rapido1', '¡Qué rápido!'], ['rapido2', 'Mmm, nada mal.'], ['rapido3', '¡Naaais!']],
  combo: [['combo1', '¡Vaya combo!'], ['combo2', '¡Me parto!'], ['combo3', '¡Eh, qué tramposo!']],
  victoria: [['victoria1', '¡Hala, ganado!'], ['victoria2', 'Facilísimo~']],
  golpe: [['golpe1', 'Pfff, te han dado~'], ['golpe2', '¡Lentooo!'], ['golpe3', '¡Auch!']],
  lento: [['lento1', 'Oye, ¿te has dormido?'], ['lento2', 'Venga, venga, que viene~']],
  peligro: [['peligro1', 'Te queda un corazón, ¿eh?'], ['peligro2', '¡Que la palmas, que la palmas!']],
  emboscada: [['emboscada1', '¡Kyaa, ha salido de la foto!']],
  hola: [['hola1', '¡Yahooo! Soy Yumi~'], ['hola2', '¿Otra vez limpiando? En fin~']],
  ronda: [['ronda1', 'Venga, siguiente~'], ['ronda2', 'Y tu próximo rival es…']],
  jefe: [['jefe1', 'Uy, ha salido un jefe.'], ['jefe2', 'No vayas a llorar, ¿eh?']],
  jefeKO: [['jefeKO1', '¿¡Lo has tumbado!? ¡Olé!']],
  tienda: [['tienda1', 'Hora de compras~'], ['tienda2', 'A ver qué gusto tienes.']],
  derrota: [['derrota1', 'Vaya, has perdido. Jiji.'], ['derrota2', 'Te concedo otra ronda, va.']],
  revancha: [['revancha1', 'Lo que borres no vuelve, ¿eh?']],
  grande: [['grande1', '¡No paras!'], ['grande2', '¿Aún sigues? ¡Brutal!']],
  remate: [['remate1', '¡Ya casi!'], ['remate2', '¡Remátalo!']],
  cartas: [['cartas1', 'Que se te acaban las cartas~'], ['cartas2', '¡Corre, corre!']],
};
export const EVENTS = Object.keys(CLIPS);
// El juego va a una foto cada uno o dos segundos: nada se solapa. Solo interrumpe lo más importante.
// 1 gritos cortos (con descanso entre ellos) · 2 momentos de la ronda · 3 lo que no puede perderse.
const RANK = { rapido: 1, combo: 1, golpe: 1, lento: 1, ronda: 2, grande: 2, remate: 2, cartas: 2, victoria: 2, tienda: 2, emboscada: 2, hola: 3, jefe: 3, jefeKO: 3, derrota: 3, peligro: 3, revancha: 3 };
const ODDS = { rapido: .35, golpe: .7, lento: .6, ronda: .7 }; // lo que se repite mucho no suena siempre

export function portrait(mood = 'normal', talking = false) {
  const g = Array.from({ length: 32 }, () => Array(32).fill(null));
  const r = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && i >= 0 && i < 32) g[j][i] = c; };
  const o = (cx, cy, a, b, c) => { for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) if (((i + .5 - cx) / a) ** 2 + ((j + .5 - cy) / b) ** 2 <= 1) g[j][i] = c; };
  const hair = '#ffd86b', shade = '#e8a93c', skin = '#c98a5c', pink = '#ff5fa2';
  o(16, 14, 12.5, 12.5, hair); r(3, 14, 6, 15, hair); r(23, 14, 6, 15, hair); r(3, 24, 3, 6, shade); r(26, 24, 3, 6, shade);
  r(13, 21, 6, 5, skin); r(7, 26, 18, 6, '#e0b060'); for (const [x, y] of [[9, 28], [14, 30], [19, 27], [22, 30], [11, 31]]) r(x, y, 2, 1, '#4a2a1a'); r(14, 26, 4, 3, '#fff6ec');
  o(16, 15.5, 7.5, 8.5, skin); // cara
  r(8, 7, 16, 4, hair); r(8, 11, 4, 3, hair); r(14, 10, 3, 2, hair); r(21, 11, 3, 2, hair); r(10, 6, 9, 1, '#fff0b0');
  const eye = x => { r(x, 14, 4, 1, '#1a0710'); r(x + 1, 15, 2, 2, '#4a2a6a'); r(x + 1, 15, 1, 1, '#fff'); r(x - (x < 16 ? 1 : -4), 13, 1, 1, '#1a0710'); };
  if (mood === 'guino') { eye(10); r(18, 15, 4, 1, '#1a0710'); r(19, 14, 2, 1, '#1a0710'); }
  else { eye(10); eye(18); if (mood === 'susto') { r(10, 12, 4, 1, shade); r(18, 12, 4, 1, shade); } }
  r(10, 17, 3, 1, '#fff6ec'); r(19, 17, 3, 1, '#fff6ec'); r(9, 18, 3, 1, '#ff8fa0'); r(20, 18, 3, 1, '#ff8fa0');
  if (mood === 'susto') r(14, 19, 4, 3, '#7a2030');
  else if (talking) { r(13, 19, 6, 3, '#7a2030'); r(14, 19, 4, 1, '#fff'); r(14, 21, 4, 1, pink); }
  else { r(13, 20, 6, 1, pink); r(12, 19, 1, 1, pink); r(19, 19, 1, 1, pink); }
  r(20, 6, 6, 2, pink); r(22, 4, 2, 6, pink); r(22, 6, 2, 2, '#fff'); // horquilla
  r(7, 19, 2, 2, '#7be0c3'); r(23, 19, 2, 2, '#7be0c3'); // pendientes
  // mano con uñas largas haciendo la V
  r(1, 22, 6, 6, skin); r(1, 16, 2, 7, skin); r(5, 16, 2, 7, skin); r(1, 15, 2, 2, pink); r(5, 15, 2, 2, pink); r(2, 28, 4, 4, '#e0b060');
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const cx = cv.getContext('2d');
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const c = g[y][x] || (g[y - 1]?.[x] || g[y + 1]?.[x] || g[y][x - 1] || g[y][x + 1] ? '#1a0710' : null);
    if (c) { cx.fillStyle = c; cx.fillRect(x, y, 1, 1); }
  }
  return cv.toDataURL();
}

let muted = false, timer = 0, mouth = 0, now = null, barkAfter = 0, ctx = null;
const faces = {}, buffers = {}, last = {};
const face = (mood, talking) => (faces[mood + talking] ||= portrait(mood, talking));
const moodOf = e => ['golpe', 'peligro', 'emboscada', 'derrota', 'cartas'].includes(e) ? 'susto' : ['rapido', 'combo', 'grande', 'remate', 'jefeKO', 'victoria', 'hola'].includes(e) ? 'guino' : 'normal';

const audio = () => (ctx ||= new (window.AudioContext || window.webkitAudioContext)());
globalThis.addEventListener?.('pointerdown', () => ctx?.state === 'suspended' && ctx.resume(), true);
const load = file => (buffers[file] ||= fetch(`voz/${file}.mp3`).then(r => r.arrayBuffer()).then(b => audio().decodeAudioData(b)));

export function hush() {
  if (!now) return;
  try { now.source?.stop(); } catch {}
  now = null; clearTimeout(timer); clearInterval(mouth);
  document.getElementById('ann')?.classList.remove('talk');
}
export function setVoice(off) { muted = off; if (off) hush(); }
globalThis.document?.addEventListener('visibilitychange', () => document.hidden && hush());

export function show(event = 'hola') {
  const box = document.getElementById('ann');
  const stage = document.getElementById('stage').getBoundingClientRect();
  if (stage.height) box.style.setProperty('--ann', stage.bottom + 'px');
  box.querySelector('i').style.backgroundImage = `url(${face(moodOf(event), false)})`;
  return box;
}

// Comenta un momento de la partida: voz y subtítulo, sin pisar algo igual o más importante.
export async function say(event) {
  const rank = RANK[event], t = performance.now();
  if (now && now.rank >= rank) return;
  if (rank === 1 && (t < barkAfter || Math.random() > (ODDS[event] ?? 1))) return;
  if (rank === 2 && Math.random() > (ODDS[event] ?? 1)) return;
  hush();
  const pool = CLIPS[event].filter(c => c[0] !== last[event]);
  const [file, text] = pool[Math.floor(Math.random() * pool.length)] || CLIPS[event][0];
  last[event] = file;
  const mine = (now = { rank, source: null });
  let seconds = 1.5;
  if (!muted) try {
    const buffer = await load(file);
    if (now !== mine) return; // mientras cargaba llegó algo más importante
    const source = audio().createBufferSource(), rate = rank === 1 ? 1.08 : 1; // los gritos, un pelín más vivos
    source.buffer = buffer; source.playbackRate.value = rate;
    const volume = audio().createGain(); volume.gain.value = .9; // un 10 % por debajo, frente a la música
    source.connect(volume).connect(audio().destination);
    if (audio().state === 'suspended') audio().resume();
    source.start(); mine.source = source; seconds = buffer.duration / rate;
    duck(seconds);
  } catch { /* sin audio queda el subtítulo */ }
  barkAfter = performance.now() + seconds * 1000 + 3000;
  const box = show(event), img = box.querySelector('i');
  box.querySelector('p').textContent = text; box.classList.add('talk');
  let open = false, beats = Math.floor(seconds / .13);
  mouth = setInterval(() => { open = beats-- > 0 && !open; img.style.backgroundImage = `url(${face(moodOf(event), open)})`; if (beats < 0) clearInterval(mouth); }, 130);
  timer = setTimeout(() => { box.classList.remove('talk'); if (now === mine) now = null; }, seconds * 1000 + 500);
}
