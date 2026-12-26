// Yumi, la anunciadora gyaru del torneo: retrato en pixel art, frases escritas y voz del propio
// teléfono. Todo ocurre en el dispositivo; no hay ninguna IA ni conexión.
const LINES = {
  hola: ['¡Holiii! Soy Yumi, tu anunciadora. ¡A limpiar con estilo!', '¡Yahoo! ¿Lista la galería? Yo ya me puse brillo.', '¡Holi, holi! Hoy borramos cosas feas, ¿sí?', '¡Heyyy! Qué bien verte. ¡Vamos a por todas!'],
  ronda: ['¡Ronda nueva! Ponle ganas, porfa.', '¡Ahí viene otro! Súper random.', 'O sea, ¿otro? ¡Dale duro!'],
  jefe: ['¡Alerta jefe! Qué fuerte me parece.', 'Ay no, ese tiene una pinta fatal. ¡Tú puedes!', '¡Jefazo! Esto es de verdad, ¿eh?'],
  rapido: ['¡Qué rapidez! Literal un rayo.', '¡Ageage! Así se hace.', '¡Flipo! Ni pestañeé.', 'Súper veloz, me encanta.'],
  combo: ['¡Combazo! Estás on fire.', '¡Racha divina! Me muero.', 'O sea, ¡imparable total!'],
  golpe: ['¡Auch! Eso dolió hasta aquí.', '¡Oye! Más rapidito, porfa.', 'Nooo, mi héroe. ¡Reacciona!', 'Qué grosero el bicho.'],
  peligro: ['¡Último corazón! Yabai, yabai.', '¡Ay, que te quedas sin vida! ¡Corre!'],
  victoria: ['¡Ganaste! Obvio.', '¡Toma ya! Qué monada de golpe.', 'Fácil. Siguiente.'],
  jefeKO: ['¡Jefe al suelo! Eres leyenda, literal.', '¡Kyaaa! ¡Lo tumbaste!'],
  derrota: ['Jo, casi. Otra vuelta, ¿sí?', 'Ni modo. Igual limpiaste un montón.', 'Ánimo, que yo te sigo apoyando.'],
  tienda: ['¡De compras! Elige la más cuqui.', 'El mercader trae cositas. ¡Mira!'],
  emboscada: ['¡Se salió de la foto! Qué miedo.', '¡Emboscada! Eso no estaba en el guion.'],
  revancha: ['Revancha sin papelera. Ojito con lo que borras, ¿eh?'],
};
export const EVENTS = Object.keys(LINES);
const URGENT = new Set(['hola', 'jefe', 'jefeKO', 'derrota', 'peligro', 'revancha']);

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

let muted = false, quietUntil = 0, timer = 0, mouth = 0, last = '';
const faces = {};
const face = (mood, talking) => (faces[mood + talking] ||= portrait(mood, talking));
const moodOf = e => ['golpe', 'peligro', 'emboscada', 'derrota'].includes(e) ? 'susto' : ['rapido', 'combo', 'jefeKO', 'victoria', 'hola'].includes(e) ? 'guino' : 'normal';

function speak(text) {
  if (muted) return;
  const plain = text.replace(/[~★♥]/g, '');
  if (window.Native?.say) window.Native.say(plain);
  else if (window.speechSynthesis) {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(plain); u.lang = 'es-ES'; u.pitch = 1.5; u.rate = 1.15; speechSynthesis.speak(u);
  }
}
export function hush() { window.Native?.hush ? window.Native.hush() : window.speechSynthesis?.cancel(); }
export function setVoice(off) { muted = off; if (off) hush(); }

export function show(event = 'hola') {
  const box = document.getElementById('ann');
  box.querySelector('i').style.backgroundImage = `url(${face(moodOf(event), false)})`;
  return box;
}
// Comenta un momento de la partida. Lo corriente no se pisa ni se repite sin parar.
export function say(event) {
  const now = performance.now();
  if (!URGENT.has(event) && now < quietUntil) return;
  const pool = LINES[event].filter(l => l !== last), text = (last = pool[Math.floor(Math.random() * pool.length)] || LINES[event][0]);
  quietUntil = now + 4500;
  const box = show(event), bubble = box.querySelector('p'), img = box.querySelector('i');
  bubble.textContent = text; box.classList.add('talk');
  clearTimeout(timer); clearInterval(mouth);
  let open = false, beats = Math.min(16, Math.round(text.length / 3));
  mouth = setInterval(() => { open = beats-- > 0 && !open; img.style.backgroundImage = `url(${face(moodOf(event), open)})`; if (beats < 0) clearInterval(mouth); }, 130);
  timer = setTimeout(() => box.classList.remove('talk'), 1600 + text.length * 35);
  speak(text);
}
