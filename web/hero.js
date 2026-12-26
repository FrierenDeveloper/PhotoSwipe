// El caballero-cámara en combate: cada acción es una tira de fotogramas generada a partir de
// unas pocas posturas clave, con las intermedias calculadas para que el movimiento sea fluido.
export const HW = 64, HH = 48;

const BASE = { x: 0, y: 0, lean: 0, hx: 0, hy: 0, a: -75, sx: 0, sy: 0, feet: 0, cape: 0, glow: 0, flip: 0 };
// x/y cuerpo · lean inclinación · hx/hy mano de la espada · a ángulo de la hoja · sx/sy escudo
// feet zancada · cape vuelo de la capa · glow brillo de la hoja · flip de espaldas (giro)
const ACTIONS = {
  idle: { per: 3, keys: [{}, { y: 1, cape: 1, a: -72, sy: 1 }, { y: 1, cape: 3, a: -69, sy: 2, hy: 1 }, { cape: 2, a: -73 }, {}] },
  tajo: { per: 3, keys: [{}, { lean: -3, hx: -5, hy: -9, a: -140, feet: -2, cape: -1 }, { x: 8, y: -3, lean: 3, hx: 5, hy: -5, a: -30, feet: 6, cape: 5, glow: 1 }, { x: 10, y: 1, lean: 4, hx: 6, hy: 4, a: 55, feet: 7, cape: 3, glow: 1 }, {}] },
  estocada: { per: 3, keys: [{}, { x: -4, y: 2, lean: -3, hx: -9, hy: 1, a: -12, feet: -3 }, { x: 12, y: -1, lean: 5, hx: 9, hy: -4, a: -28, feet: 9, cape: 7, glow: 1, sx: -3 }, { x: 11, lean: 4, hx: 8, hy: -3, a: -28, feet: 8, cape: 4, glow: 1 }, {}] },
  fuego: { per: 3, keys: [{}, { lean: -2, hx: -2, hy: -6, a: -95, sx: 4, sy: -4, glow: 1 }, { y: 2, lean: -3, hx: -4, hy: -4, a: -110, sx: 7, sy: -6, cape: -2, glow: 1 }, { x: 4, lean: 4, hx: 6, hy: -2, a: -35, sx: 12, sy: -5, cape: 5, feet: 4 }, {}] },
  rayo: { per: 3, keys: [{}, { y: 3, hx: -3, hy: -2, a: -90, feet: 2 }, { y: -4, hx: -4, hy: -13, a: -90, cape: 4, glow: 1 }, { y: -5, hx: -4, hy: -14, a: -88, cape: 6, glow: 1 }, { x: 3, y: 1, lean: 3, hx: 5, hy: -1, a: -15, glow: 1, cape: 2 }, {}] },
  torbellino: { per: 2, keys: [{}, { lean: -2, hx: -6, a: -170, feet: -2 }, { y: -3, hx: 6, a: 0, glow: 1, cape: 6 }, { y: -5, a: 90, flip: 1, glow: 1, cape: -5, feet: 4 }, { y: -4, hx: -6, a: 180, glow: 1, cape: 6 }, { y: -2, hx: 6, a: 360, glow: 1, cape: -4 }, { a: 285 }] },
  foto: { per: 3, keys: [{}, { x: -3, lean: -4, sx: -9, sy: -7, hx: 2, a: -60, feet: -2 }, { x: 6, y: -3, lean: 4, sx: 20, sy: -12, a: -100, cape: 5, feet: 6 }, { x: 5, lean: 3, sx: 16, sy: -6, a: -90, feet: 5 }, {}] },
  dano: { per: 2, keys: [{}, { x: -6, y: -2, lean: -6, hx: -4, hy: 4, a: -130, sx: -3, cape: -6, feet: -4 }, { x: -4, y: 2, lean: -3, hy: 5, a: -110, feet: -2 }, {}] },
  escudo: { per: 2, keys: [{}, { x: -3, y: 3, lean: -2, sx: 17, sy: -5, hx: -6, a: -100, feet: 3 }, { x: -4, y: 3, sx: 17, sy: -5, hx: -6, a: -100, feet: 3 }, {}] },
};
export const HERO_ACTIONS = Object.keys(ACTIONS);

export function poses(action) {
  const { keys, per } = ACTIONS[action], full = keys.map(k => ({ ...BASE, ...k })), out = [];
  for (let i = 0; i < full.length - 1; i++) for (let j = 0; j < per; j++) {
    const t = j / per, e = t * t * (3 - 2 * t), p = {};
    for (const n in BASE) p[n] = full[i][n] + (full[i + 1][n] - full[i][n]) * e;
    p.flip = t < .5 ? full[i].flip : full[i + 1].flip;
    out.push(p);
  }
  if (action !== 'idle') out.push(full.at(-1)); // en reposo el último repetiría el primero
  return out;
}

export function draw(p) {
  const g = Array.from({ length: HH }, () => Array(HW).fill(null));
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (y >= 0 && y < HH && x >= 0 && x < HW) g[y][x] = c; };
  const r = (x, y, w, h, c) => { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
  const l = (x1, y1, x2, y2, t, c) => { const n = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1)); for (let i = 0; i <= n; i++) r(x1 + (x2 - x1) * i / n - t / 2 + .5, y1 + (y2 - y1) * i / n - t / 2 + .5, t, t, c); };
  const o = (cx, cy, a, b, c) => { for (let j = 0; j < HH; j++) for (let i = 0; i < HW; i++) if (((i + .5 - cx) / a) ** 2 + ((j + .5 - cy) / b) ** 2 <= 1) g[j][i] = c; };

  const cx = 24 + p.x, hip = 37 + p.y, chest = cx + p.lean, top = hip - 12, head = chest + p.lean * .5, face = p.flip > .5 ? -1 : 1;
  for (let i = 0; i < 15; i++) { // capa
    const k = i / 14;
    r(chest - 8 - p.cape * k * 1.4 - k * 3, top + i - p.cape * k * .5, 7 + k * 3, 1, i % 4 === 3 ? '#701522' : '#8f1d2c');
  }
  const step = p.feet; // piernas
  l(cx - 3, hip, cx - 5 - step * .5, 45, 4, '#6b7288'); r(cx - 8 - step * .5, 45, 6, 3, '#3d4254');
  l(cx + 3, hip, cx + 5 + step, 45, 4, '#6b7288'); r(cx + 3 + step, 45, 6, 3, '#3d4254');
  for (let i = 0; i < 12; i++) r(chest - 7 - p.lean * i / 11, top + i, 14, 1, '#2f6f9c');
  r(chest - 1 - p.lean * .4, top, 2, 11, '#ffd98a'); r(chest - 5 - p.lean * .3, top + 3, 10, 2, '#ffd98a'); r(cx - 7, hip - 3, 14, 2, '#6b4326');
  r(chest - 10, top - 1, 6, 4, '#aab2c8'); r(chest + 4, top - 1, 6, 4, '#aab2c8');
  // yelmo-cámara y penacho
  o(head, top - 7, 9, 8, '#8d95aa'); r(head - 8, top - 13, 16, 3, '#aab2c8'); r(head - 7, top - 1, 14, 2, '#4d5368');
  for (let i = 0; i < 9; i++) r(head - 2 - i * .8 - p.cape * i / 9, top - 17 + Math.abs(i - 3) * .7, 3, 3, i > 5 ? '#c4283a' : '#e23b4e');
  if (face > 0) { o(head + 2, top - 6, 5.4, 5.4, '#3d4254'); o(head + 2, top - 6, 4, 4, '#1a2440'); o(head + 2, top - 6, 2.6, 2.6, '#3f8fc4'); r(head, top - 8, 2, 2, '#eafff8'); r(head + 7, top - 12, 3, 2, '#fff6b0'); }
  // brazo y espada
  const hx = chest + 11 + p.hx, hy = top + 8 + p.hy, a = p.a * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
  l(chest + 6, top + 2, hx, hy, 4, '#6b7288');
  l(hx + dx * 3, hy + dy * 3, hx + dx * 21, hy + dy * 21, 3, p.glow > .5 ? '#fff6b0' : '#dfe5ee');
  l(hx + dx * 5, hy + dy * 5, hx + dx * 20, hy + dy * 20, 1, p.glow > .5 ? '#ffd23f' : '#9aa3ad');
  l(hx + dx * 3 - dy * 4, hy + dy * 3 + dx * 4, hx + dx * 3 + dy * 4, hy + dy * 3 - dx * 4, 2, '#e0a93a');
  l(hx, hy, hx - dx * 3, hy - dy * 3, 2, '#6b4326'); r(hx - 2, hy - 2, 4, 4, '#aab2c8');
  // escudo-foto
  const sx = chest - 17 + p.sx, sy = top + 1 + p.sy;
  l(chest - 6, top + 3, sx + 6, sy + 7, 3, '#6b7288');
  r(sx, sy, 12, 15, '#fff6ec'); r(sx + 2, sy + 2, 8, 9, '#ff9a62'); r(sx + 2, sy + 7, 8, 4, '#2f4b63'); r(sx + 4, sy + 5, 3, 2, '#2f4b63'); r(sx + 6, sy + 3, 2, 2, '#fff3c4');
  return g;
}

// Contorno oscuro y luz desde arriba a la izquierda, como el resto de personajes.
function paint(cx, g, ox) {
  const at = (x, y) => g[y]?.[x];
  for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
    const c = at(x, y);
    if (!c) { if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) { cx.fillStyle = '#1a0710'; cx.fillRect(ox + x, y, 1, 1); } continue; }
    const k = !at(x - 1, y) || !at(x, y - 1) ? 1.22 : !at(x + 1, y) || !at(x, y + 1) ? .68 : 1;
    const n = parseInt(c.slice(1), 16);
    cx.fillStyle = `rgb(${[n >> 16, n >> 8 & 255, n & 255].map(v => Math.min(255, Math.round(v * k)))})`;
    cx.fillRect(ox + x, y, 1, 1);
  }
}

const cache = {};
export function sheet(action) {
  if (cache[action]) return cache[action];
  const list = poses(action), cv = document.createElement('canvas');
  cv.width = HW * list.length; cv.height = HH;
  const cx = cv.getContext('2d');
  list.forEach((p, i) => paint(cx, draw(p), i * HW));
  return (cache[action] = { url: cv.toDataURL(), n: list.length });
}

// Reproduce una acción en el elemento y vuelve al reposo.
export function play(node, action = 'idle', ms = 480) {
  const s = sheet(action), loop = action === 'idle';
  clearTimeout(node.back);
  node.getAnimations().forEach(a => a.id === 'hero' && a.cancel());
  node.style.backgroundImage = `url(${s.url})`;
  node.style.backgroundSize = `${s.n * 100}% 100%`;
  const a = node.animate([{ backgroundPositionX: '0%' }, { backgroundPositionX: '100%' }],
    { duration: loop ? 1100 : ms, easing: `steps(${s.n}, jump-none)`, iterations: loop ? Infinity : 1, fill: 'forwards' });
  a.id = 'hero';
  if (!loop) node.back = setTimeout(() => play(node), ms);
}
