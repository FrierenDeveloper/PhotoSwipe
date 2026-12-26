// Jefes en pixel art, dibujados por código sobre una rejilla de 48×36.
// m() pinta en espejo, r() un rectángulo suelto, o() una elipse. El contorno y la luz se añaden solos.
export const W = 48, H = 36;

const art = {
  trol({ m, r, o }) {
    m(16, 27, 5, 7, '#4f7a35'); m(15, 32, 6, 2, '#3c5e2a');           // piernas
    m(11, 16, 5, 9, '#6a9c45'); m(10, 23, 5, 5, '#5a8a3b');            // brazos
    o(24, 21, 10, 9, '#6a9c45'); o(24, 23, 7, 6, '#a5c66b');           // panza
    r(23, 23, 2, 1, '#5a8a3b');
    r(15, 27, 18, 3, '#7b4a2a'); r(18, 30, 12, 2, '#5f3620'); r(22, 27, 4, 3, '#e0b23c');
    r(14, 14, 3, 13, '#7b4a2a'); r(17, 13, 3, 3, '#7b4a2a');           // correa
    m(12, 7, 5, 3, '#6a9c45'); m(13, 8, 3, 1, '#d08a7a');              // orejas
    o(24, 9, 8, 7, '#7db052'); m(17, 11, 4, 4, '#7db052');
    m(18, 6, 5, 1, '#2f4a20'); m(19, 7, 3, 2, '#ffe04a'); m(21, 7, 1, 2, '#1c1010');
    r(22, 9, 4, 3, '#5a8a3b'); r(19, 13, 10, 2, '#3a1218'); m(19, 11, 2, 3, '#fff3d6');
    r(23, 1, 2, 3, '#2b1a14'); r(22, 0, 4, 1, '#2b1a14');
    r(36, 4, 6, 14, '#8a5a34'); r(37, 18, 4, 9, '#6b4326'); r(35, 7, 8, 2, '#9aa3ad'); r(35, 13, 8, 2, '#9aa3ad');
    r(34, 7, 1, 1, '#e8edf2'); r(43, 13, 1, 1, '#e8edf2'); r(35, 21, 5, 4, '#6a9c45');
  },
  campanero({ m, r, o }) {
    r(16, 30, 16, 4, '#54341f'); o(24, 25, 9, 9, '#6e4629'); r(14, 26, 20, 8, '#6e4629'); // hábito
    r(22, 17, 4, 17, '#7f5433'); r(15, 24, 18, 2, '#e3cf9a'); r(27, 25, 2, 6, '#e3cf9a'); r(27, 28, 2, 1, '#a88f58');
    o(24, 11, 9, 9, '#6e4629'); r(20, 1, 6, 3, '#6e4629');              // capucha
    o(24, 13, 6, 6, '#1d0f12'); r(20, 15, 8, 4, '#d9b48c'); r(20, 16, 8, 6, '#cfd2d6'); r(22, 22, 4, 2, '#cfd2d6');
    m(20, 12, 3, 2, '#ffb02e'); m(21, 12, 1, 1, '#fff6b0'); r(23, 14, 2, 3, '#c79a70');
    m(12, 18, 5, 5, '#5d3a22'); m(10, 20, 4, 4, '#5d3a22');
    r(34, 17, 3, 6, '#5d3a22'); r(37, 2, 2, 5, '#a88f58'); r(35, 5, 6, 2, '#b5812a');   // campana
    r(34, 7, 8, 5, '#e0a93a'); r(33, 12, 10, 3, '#e0a93a'); r(32, 15, 12, 2, '#b5812a'); r(37, 17, 2, 2, '#5f3620'); r(35, 8, 1, 6, '#ffe28a'); r(36, 1, 4, 3, '#d9b48c'); r(41, 3, 3, 17, '#5d3a22'); r(38, 1, 5, 3, '#5d3a22'); r(35, 1, 4, 3, '#d9b48c'); r(35, 19, 9, 3, '#5d3a22');
    r(7, 4, 2, 30, '#8a5a34'); r(6, 22, 4, 3, '#d9b48c');                // cayado con reloj de arena
    r(4, 3, 8, 1, '#e0a93a'); r(4, 12, 8, 1, '#e0a93a'); r(5, 4, 6, 3, '#cfeaf0'); r(6, 7, 4, 1, '#cfeaf0'); r(7, 8, 2, 1, '#ffd23f'); r(6, 9, 4, 1, '#cfeaf0'); r(5, 10, 6, 2, '#ffd23f');
  },
  nigromante({ m, r, o }) {
    r(16, 22, 16, 12, '#2c3a63'); r(14, 28, 20, 6, '#2c3a63'); m(13, 32, 4, 2, '#223052');
    r(21, 18, 6, 16, '#3f5488'); r(23, 18, 2, 16, '#7be0c3'); 
    m(11, 17, 7, 6, '#364778'); m(9, 21, 5, 5, '#364778'); m(12, 16, 5, 2, '#e8dcc0'); // hombreras de hueso
    m(9, 25, 4, 3, '#e8dcc0');
    o(24, 11, 8, 8, '#223052'); m(15, 9, 3, 10, '#223052');
    o(24, 11, 6, 6, '#f0e6cc'); r(20, 15, 8, 3, '#f0e6cc');            // calavera
    m(20, 10, 3, 3, '#1b1024'); m(21, 11, 1, 1, '#7be0c3'); r(23, 14, 2, 1, '#1b1024');
    for (const x of [21, 23, 25]) r(x, 16, 1, 2, '#1b1024');
    r(17, 4, 14, 2, '#e0a93a'); for (const x of [17, 20, 23, 27, 30]) r(x, 1, 1, 3, '#e0a93a'); r(23, 2, 2, 2, '#e23b4e');
    r(37, 8, 2, 26, '#6b4326'); r(35, 7, 6, 2, '#8a5a34'); r(35, 3, 1, 4, '#8a5a34'); r(40, 3, 1, 4, '#8a5a34');
    o(38, 4, 3, 3, '#7be0c3'); r(37, 3, 1, 1, '#eafff8'); r(36, 24, 4, 3, '#e8dcc0');
    o(10, 21, 2, 3, '#7be0c3'); r(9, 17, 1, 2, '#7be0c3'); r(10, 21, 1, 2, '#eafff8');   // llama en la mano
  },
  verdugo({ m, r, o }) {
    m(16, 27, 6, 7, '#3a2a33'); m(15, 32, 7, 2, '#221820');
    m(11, 16, 6, 8, '#d99a72'); m(11, 23, 5, 4, '#7b4a2a');
    r(15, 15, 18, 13, '#d99a72'); r(17, 15, 14, 5, '#e4ab83'); m(19, 18, 4, 1, '#b87850'); r(23, 21, 2, 4, '#b87850');
    r(15, 26, 18, 3, '#7b4a2a'); r(22, 25, 4, 5, '#c9ced6'); r(23, 26, 2, 3, '#7b4a2a');
    m(15, 14, 3, 14, '#5f3620'); m(11, 14, 6, 4, '#4b3040');
    m(12, 13, 1, 1, '#c9ced6'); m(14, 13, 1, 1, '#c9ced6');
    o(24, 8, 7, 7, '#a3202f'); r(17, 8, 14, 6, '#a3202f'); r(19, 14, 10, 3, '#a3202f'); r(23, 0, 2, 2, '#a3202f');
    r(18, 7, 12, 4, '#6d0f1c'); m(19, 8, 3, 2, '#fff3d6'); m(21, 8, 1, 2, '#1c1010');
    r(37, 3, 2, 31, '#8a5a34'); r(36, 23, 4, 4, '#d99a72');                             // hacha
    r(39, 5, 3, 9, '#9aa3ad'); r(42, 4, 2, 11, '#c9ced6'); r(44, 3, 2, 13, '#f2f6fa'); r(34, 6, 3, 7, '#9aa3ad'); r(32, 5, 2, 9, '#c9ced6'); r(31, 4, 1, 11, '#f2f6fa');
  },
  caballero({ m, r, o }) {
    m(17, 26, 5, 8, '#3d4254'); m(17, 28, 5, 2, '#6b7288'); m(15, 32, 7, 2, '#2b2e3c');
    r(13, 15, 22, 16, '#8f1d2c'); m(12, 28, 4, 5, '#8f1d2c');           // capa
    r(16, 15, 16, 12, '#4d5368'); r(18, 16, 12, 6, '#6b7288'); r(23, 16, 2, 11, '#3d4254');
    r(16, 25, 16, 2, '#e0a93a'); r(18, 27, 12, 3, '#3d4254');
    m(10, 14, 7, 5, '#6b7288'); m(10, 14, 7, 1, '#aab2c8'); m(9, 12, 2, 3, '#aab2c8'); m(11, 19, 4, 6, '#4d5368'); m(10, 24, 5, 3, '#6b7288');
    r(18, 3, 12, 12, '#4d5368'); r(19, 2, 10, 1, '#4d5368'); r(20, 14, 8, 2, '#3d4254');
    r(18, 7, 12, 3, '#14121c'); m(20, 8, 3, 1, '#ff4a3a'); r(23, 3, 2, 12, '#aab2c8'); r(23, 7, 2, 3, '#6b7288');
    for (const y of [11, 13]) m(20, y, 1, 1, '#14121c');
    m(15, 3, 3, 3, '#d8cdb0'); m(13, 0, 3, 4, '#d8cdb0');                 // cuernos
    r(5, 17, 12, 9, '#8f1d2c'); r(6, 26, 10, 3, '#8f1d2c'); r(8, 29, 6, 2, '#8f1d2c'); r(10, 31, 2, 1, '#8f1d2c');
    r(10, 18, 2, 11, '#e0a93a'); r(7, 21, 8, 2, '#e0a93a');               // escudo
    r(38, 1, 3, 20, '#dfe5ee'); r(39, 0, 1, 1, '#dfe5ee'); r(40, 1, 1, 20, '#9aa3ad'); r(35, 21, 9, 2, '#e0a93a'); r(38, 23, 3, 5, '#6b4326'); r(38, 28, 3, 2, '#e0a93a');
  },
  dragon({ m, r, o }) {
    m(1, 5, 2, 3, '#e8dcc0'); // garras del ala
    for (let i = 0; i < 14; i++) m(2 + i, 5 + Math.floor(i * .55), 1, 15 - Math.abs((i % 5) - 2) * 2 - (i > 10 ? 2 : 0), i % 5 === 0 ? '#8c1626' : '#f08a3c');
    for (let i = 0; i < 14; i++) m(2 + i, 4 + Math.floor(i * .55), 1, 2, '#8c1626');
    o(24, 25, 10, 9, '#c4283a'); r(19, 18, 10, 16, '#f2c46a'); for (let y = 20; y < 34; y += 3) r(19, y, 10, 1, '#d29a45');
    m(14, 29, 6, 5, '#a81e30'); m(13, 33, 2, 1, '#fff3d6'); m(16, 33, 2, 1, '#fff3d6');
    r(34, 29, 5, 3, '#a81e30'); r(38, 27, 4, 3, '#a81e30'); r(41, 24, 3, 4, '#a81e30'); r(42, 21, 4, 3, '#f08a3c');
    r(19, 12, 10, 8, '#c4283a');
    r(17, 5, 14, 8, '#d63a48'); r(18, 4, 12, 1, '#d63a48'); r(19, 12, 10, 4, '#d63a48');
    m(15, 1, 2, 4, '#fff3d6'); m(16, 3, 3, 3, '#e8dcc0'); m(14, 0, 1, 2, '#fff3d6'); m(14, 7, 3, 3, '#a81e30');
    m(18, 6, 4, 1, '#7a1020'); m(19, 7, 3, 2, '#ffe04a'); m(21, 7, 1, 2, '#1c1010');
    m(20, 11, 2, 1, '#5a0c18'); r(20, 14, 8, 1, '#5a0c18'); m(20, 15, 1, 2, '#fff3d6'); m(22, 15, 1, 1, '#fff3d6'); r(23, 2, 2, 3, '#f08a3c');
  },
};

const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const cache = {};

/** { url: hoja de 2 fotogramas, cells: [{x, y, c}] } */
export function sprite(id) {
  if (cache[id]) return cache[id];
  const g = Array.from({ length: H }, () => Array(W).fill(null));
  const r = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && i >= 0 && i < W) g[j][i] = c; };
  const m = (x, y, w, h, c) => { r(x, y, w, h, c); r(W - x - w, y, w, h, c); };
  const o = (cx, cy, a, b, c) => { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (((i + .5 - cx) / a) ** 2 + ((j + .5 - cy) / b) ** 2 <= 1) g[j][i] = c; };
  art[id]({ m, r, o });

  const at = (x, y) => g[y]?.[x], cells = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c = at(x, y);
    if (!c) { if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) cells.push({ x, y, c: '#1a0710' }); continue; }
    // Luz desde arriba a la izquierda: bordes claros ahí, sombra abajo a la derecha.
    const k = !at(x - 1, y) || !at(x, y - 1) ? 1.22 : !at(x + 1, y) || !at(x + 2, y) || !at(x, y + 1) ? .68 : x > W / 2 + 4 && (x + y) % 2 && !at(x + 4, y) ? .8 : 1;
    cells.push({ x, y, c: `rgb(${rgb(c).map(v => Math.min(255, Math.round(v * k)))})` });
  }
  const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H;
  const cx = cv.getContext('2d');
  // Segundo fotograma: el torso baja un píxel, como si respirase.
  for (const f of [0, 1]) for (const p of cells) { cx.fillStyle = p.c; cx.fillRect(p.x + f * W, p.y + (f && p.y < 24 ? 1 : 0), 1, 1); }
  return (cache[id] = { url: cv.toDataURL(), cells });
}

/** Fondo de castillo al anochecer, a baja resolución. */
export function castle(cv, w, h) {
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), box = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); };
  const floor = h - Math.max(7, Math.round(h * .12));
  ['#2a0f33', '#4a1638', '#7a2038', '#b5393a', '#e06a3e'].forEach((c, i) => { // cielo en franjas con tramado
    const y = Math.round(floor * i / 5), n = Math.ceil(floor / 5);
    box(0, y, w, n + 1, c);
    if (i) for (let x = 0; x < w; x += 2) { box(x, y - 1, 1, 1, c); box(x + 1, y - 3, 1, 1, c); }
  });
  const mx = Math.round(w * .76), my = Math.round(floor * .3), mr = Math.max(5, Math.round(h * .11));
  for (let y = -mr; y <= mr; y++) { const a = Math.floor(Math.sqrt(mr * mr - y * y)); box(mx - a, my + y, a * 2, 1, '#ffd98a'); }
  box(mx - mr / 2, my - 1, 2, 2, '#e8b45e'); box(mx + 1, my + mr / 3, 3, 1, '#e8b45e');
  const wall = (x, y, a, c) => { box(x, y, a, floor - y, c); for (let i = 0; i < a; i += 4) box(x + i, y - 2, 2, 2, c); };
  for (let x = 0; x < w; x += 36) wall(x + 14, floor * .62, 12, '#5a1a35');
  wall(0, floor * .74, w, '#4a1430');
  for (const x of [w * .06, w * .58, w * .88]) {
    const a = 12, y = floor * .45; wall(x, y, a, '#35102a'); box(x + 5, y + 6, 2, 4, '#ffb02e');
    box(x + 5, y - 11, 1, 9, '#1a0710'); box(x + 6, y - 11, 5, 3, '#e23b4e');
  }
  box(0, floor, w, h - floor, '#2b0f20'); box(0, floor, w, 1, '#6a3044');
  for (let y = floor + 3, k = 0; y < h; y += 4, k++) { box(0, y, w, 1, '#1a0710'); for (let x = k % 2 * 5; x < w; x += 10) box(x, y - 3, 1, 3, '#1a0710'); }
}
