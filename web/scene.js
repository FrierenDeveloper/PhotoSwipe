// Escenarios e iconos en pixel art, dibujados por código a baja resolución.

const LANDS = {
  aldea: { sky: ['#2a1740', '#5a2352', '#a03a55', '#e0704a', '#f7b25e'], far: '#7a3350', mid: '#54243f', near: '#33142c', ground: ['#3b2a2a', '#5f7a35', '#241818'], moon: '#ffe9b0', win: '#ffd060' },
  bosque: { sky: ['#0d1430', '#152448', '#1d3d5e', '#2a6070', '#4f9080'], far: '#1f4a58', mid: '#153643', near: '#0b2029', ground: ['#1c2a26', '#3d6b45', '#101a18'], moon: '#dff3ff', win: '#ffd060' },
  castillo: { sky: ['#2a0f33', '#4a1638', '#7a2038', '#b5393a', '#e06a3e'], far: '#5a1a35', mid: '#4a1430', near: '#35102a', ground: ['#2b0f20', '#6a3044', '#1a0710'], moon: '#ffd98a', win: '#ffb02e' },
};
export const landOf = round => Object.keys(LANDS)[Math.floor((round - 1) / 3) % 3];

/** Pinta un paisaje en `cv`, con cada píxel ampliado `zoom` veces. */
export function scene(cv, land, zoom) {
  const w = Math.max(20, Math.ceil(cv.clientWidth / zoom)), h = Math.max(20, Math.ceil(cv.clientHeight / zoom)), L = LANDS[land];
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), box = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); };
  const floor = h - Math.max(6, Math.round(h * .12)), noise = n => { const v = Math.sin(n * 91.7) * 4375.5; return v - Math.floor(v); };
  L.sky.forEach((c, i) => { // franjas de cielo con tramado
    const y = Math.round(floor * i / 5); box(0, y, w, floor - y, c);
    if (i) for (let x = 0; x < w; x += 2) { box(x, y - 1, 1, 1, c); box(x + 1, y - 2, 1, 1, c); if (x % 4 === 0) box(x, y - 4, 1, 1, c); }
  });
  for (let i = 0; i < w * h / 260; i++) box(noise(i) * w, noise(i + 50) * floor * .45, 1, 1, i % 3 ? '#ffffff66' : '#fff');
  const mr = Math.max(4, Math.round(Math.min(h * .1, w * .16))), mx = Math.round(w * .76), my = Math.max(mr + 2, Math.round(floor * .2));
  for (let y = -mr; y <= mr; y++) { const a = Math.floor(Math.sqrt(mr * mr - y * y)); box(mx - a, my + y, a * 2, 1, L.moon); }
  box(mx - mr / 2, my - 2, 2, 2, '#0002'); box(mx + 1, my + mr / 3, 3, 1, '#0002');
  for (const [cx, cy, a] of [[.2, .16, 16], [.55, .3, 12], [.95, .36, 18]]) { box(w * cx - a / 2, floor * cy, a, 2, '#ffffff1f'); box(w * cx - a / 3, floor * cy - 2, a / 2, 2, '#ffffff1f'); }
  const hills = (y, amp, c, k) => { for (let x = 0; x < w; x++) { const t = y + Math.round(Math.sin(x / 13 + k) * amp + Math.sin(x / 5 + k * 3) * amp * .3); box(x, t, 1, floor - t, c); } };
  hills(floor * .66, Math.min(6, h * .05), L.far, 1);

  if (land === 'aldea') {
    const house = (x, s, c) => { // casa con tejado a dos aguas
      const y = floor - s; box(x, y, s * 1.3, s, c); for (let i = 0; i <= s * .8; i++) box(x - 2 + i * .8, y - i, s * 1.3 + 4 - i * 1.6, 1, '#7a2a30');
      box(x + s * .2, y + s * .3, 3, 3, L.win); box(x + s * .8, y + s * .3, 3, 3, L.win); box(x + s * .5, floor - s * .45, 4, s * .45, '#1a0710'); box(x + s, y - s * .8, 3, 6, L.near);
    };
    const s = Math.max(8, Math.min(18, h * .16));
    for (let x = 4, i = 0; x < w; x += s * 2.3, i++) house(x, s * (.75 + noise(i + 3) * .5), i % 2 ? L.mid : L.near);
    const x = Math.round(w * .3), y = Math.round(floor - s * 2.4); box(x, y, 9, floor - y, L.near); for (let i = 0; i < 7; i++) box(x - 1 + i * .8, y - i, 11 - i * 1.6, 1, '#7a2a30'); // molino
    for (let i = 1; i < 12; i++) for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) box(x + 4 + a * i, y + 2 + b * i, i > 3 ? 2 : 1, 1, '#f3dfb4');
  } else if (land === 'bosque') {
    const pine = (x, s, c) => { box(x - 1, floor - s * .2, 3, s * .2, '#120c10'); for (let i = 0; i < s; i++) { const a = Math.round((i % Math.ceil(s / 3)) * .55 + i * .16); box(x - a, floor - s * 1.1 + i, a * 2 + 1, 1, c); } };
    for (let x = 0, i = 0; x < w + 6; x += 7, i++) pine(x, h * (.3 + noise(i) * .16), L.mid);
    for (let x = 3, i = 0; x < w + 9; x += 15, i++) pine(x + noise(i) * 5, h * (.24 + noise(i + 9) * .22), L.near);
    for (let i = 0; i < w / 11; i++) { const x = noise(i + 20) * w, y = floor - 3 - noise(i + 30) * h * .2; box(x, y, 1, 1, '#ffe98a'); if (i % 3 === 0) box(x + 2, y, 1, 1, '#ffe98a'); }
  } else {
    const wall = (x, y, a, c) => { box(x, y, a, floor - y, c); for (let i = 0; i < a; i += 4) box(x + i, y - 2, 2, 2, c); };
    for (let x = 0; x < w; x += 36) wall(x + 14, floor * .6, 12, L.far);
    wall(0, floor * .76, w, L.mid);
    for (const x of [w * .06, w * .58, w * .88]) { const y = floor * .46; wall(x, y, 12, L.near); box(x + 5, y + 6, 2, 4, L.win); box(x + 5, y - 11, 1, 9, '#1a0710'); box(x + 6, y - 11, 5, 3, '#e23b4e'); }
  }
  box(0, floor, w, h - floor, L.ground[0]); box(0, floor, w, 1, L.ground[1]);
  if (land === 'castillo') for (let y = floor + 3, k = 0; y < h; y += 4, k++) { box(0, y, w, 1, L.ground[2]); for (let x = k % 2 * 5; x < w; x += 10) box(x, y - 3, 1, 3, L.ground[2]); }
  else for (let i = 0; i < w; i++) { if (noise(i) > .5) box(i, floor - 1, 1, 1, L.ground[1]); if (noise(i + 7) > .6) box(noise(i + 1) * w, floor + 2 + noise(i + 2) * (h - floor), 2, 1, i % 2 ? L.ground[2] : L.ground[1]); }
}

/* ---------- Iconos 16×16 ---------- */
const G = '#ffd23f', D = '#b5812a', S = '#c9ced6', B = '#8a5a34', R = '#e23b4e', P = '#fff6ec', M = '#7be0c3', K = '#1a0710';
const ICONS = {
  pack: (r) => { r(7, 1, 2, 14, B); r(3, 3, 4, 6, S); r(1, 2, 2, 8, P); r(9, 3, 4, 6, S); r(13, 2, 2, 8, P); },
  burst: (r) => { for (const y of [3, 7, 11]) { r(2, y, 10, 1, B); r(11, y - 1, 2, 3, S); r(13, y, 2, 1, P); r(1, y - 1, 2, 1, R); r(1, y + 1, 2, 1, R); } },
  shots: (r) => { r(2, 2, 12, 12, D); for (const x of [4, 7, 10]) for (const y of [4, 7, 10]) r(x, y, 2, 2, '#54341f'); r(5, 5, 6, 7, M); r(6, 6, 4, 4, '#1d6b5a'); },
  series: (r) => { r(1, 5, 5, 7, P); r(2, 6, 3, 3, '#4fb6e8'); r(6, 4, 5, 8, P); r(7, 5, 3, 4, '#ff9a62'); r(11, 3, 4, 9, P); r(12, 4, 2, 5, '#6a9c45'); },
  bomb: (r, o) => { r(1, 12, 14, 2, B); o(4, 13.5, 2, 2, D); o(12, 13.5, 2, 2, D); for (let i = 0; i < 8; i++) r(4 + i, 11 - i, 2, 2, B); o(12.5, 3.5, 2.5, 2.5, '#8f949e'); r(6, 7, 2, 5, '#6b4326'); },
  big: (r, o) => { o(8, 9, 6, 5, '#8c6a50'); o(8, 6, 4, 4, '#a8825f'); r(1, 1, 2, 5, P); r(3, 4, 2, 2, P); r(13, 1, 2, 5, P); r(11, 4, 2, 2, P); r(6, 5, 1, 1, K); r(9, 5, 1, 1, K); r(7, 8, 2, 1, K); r(4, 12, 2, 2, '#54341f'); r(10, 12, 2, 2, '#54341f'); },
  lens: (r, o) => { o(8, 6.5, 5.5, 5.5, '#5a3f9c'); o(7.5, 6, 3.5, 3.5, '#b48cf0'); r(5, 4, 2, 2, P); r(4, 12, 8, 2, D); r(5, 11, 6, 1, G); r(3, 14, 10, 1, D); },
  base: (r) => { for (let i = 0; i < 9; i++) { r(5 + i, 9 - i, 2, 2, S); r(5 + i, 9 - i, 1, 1, P); } r(2, 8, 2, 2, G); r(4, 10, 2, 2, G); r(6, 12, 2, 2, G); r(3, 11, 2, 2, B); r(1, 13, 2, 2, B); },
  mult: (r, o) => { r(7, 8, 3, 7, B); r(5, 7, 7, 2, D); o(8.5, 4.5, 3.5, 4, '#ff7a2a'); o(8.5, 5.2, 2, 2.6, G); r(8, 0, 1, 2, '#ff7a2a'); },
  step: (r, o) => { o(8, 10, 5, 5, R); r(5, 5, 6, 4, R); r(6, 3, 4, 3, R); r(7, 1, 2, 3, R); r(5, 9, 2, 3, '#ff9aa6'); },
  time: (r) => { r(3, 1, 10, 2, D); r(3, 13, 10, 2, D); r(4, 3, 8, 3, '#cfeaf0'); r(5, 6, 6, 1, '#cfeaf0'); r(7, 7, 2, 2, G); r(5, 9, 6, 1, '#cfeaf0'); r(4, 10, 8, 3, G); r(5, 4, 6, 2, G); },
  crit: (r) => { r(8, 1, 4, 3, G); r(6, 4, 4, 3, G); r(4, 7, 8, 2, G); r(8, 9, 3, 2, G); r(6, 11, 3, 2, G); r(5, 13, 2, 2, G); r(8, 1, 2, 2, P); },
  shield: (r) => { r(2, 2, 12, 7, B); r(3, 9, 10, 2, B); r(5, 11, 6, 2, B); r(7, 13, 2, 1, B); r(7, 2, 2, 12, S); r(2, 5, 12, 2, S); r(7, 5, 2, 2, G); },
  extra: (r) => { r(2, 1, 1, 14, B); r(3, 2, 11, 8, R); r(11, 5, 3, 2, '#0000'); r(6, 4, 3, 4, G); r(5, 5, 5, 2, G); },
  echo: (r, o) => { o(6, 10, 4.5, 4.5, B); o(6, 10, 1.6, 1.6, K); for (let i = 0; i < 6; i++) r(8 + i, 7 - i, 2, 2, '#54341f'); r(13, 0, 2, 3, D); r(3, 5, 1, 1, G); r(1, 3, 1, 1, G); r(12, 9, 2, 1, M); r(12, 11, 3, 1, M); },
  gold: (r) => { r(2, 9, 12, 4, G); r(2, 4, 2, 6, G); r(5, 6, 2, 4, G); r(7, 3, 2, 7, G); r(9, 6, 2, 4, G); r(12, 4, 2, 6, G); r(4, 10, 2, 2, R); r(7, 10, 2, 2, M); r(10, 10, 2, 2, R); r(2, 13, 12, 1, D); },
  calm: (r) => { r(3, 2, 10, 5, G); r(4, 7, 8, 2, G); r(7, 9, 2, 3, D); r(5, 12, 6, 2, G); r(4, 2, 8, 1, '#a3202f'); r(5, 4, 1, 3, P); r(1, 3, 2, 3, D); r(13, 3, 2, 3, D); },
  trash: (r) => { r(6, 1, 4, 2, P); r(2, 3, 12, 2, P); r(3, 6, 10, 9, '#ff8c8c'); for (const x of [5, 7, 9]) r(x + (x > 5 ? 0 : 0), 7, 1, 7, '#8f1d2c'); r(11, 7, 1, 7, '#8f1d2c'); },
  heart: (r) => { r(2, 3, 5, 5, R); r(9, 3, 5, 5, R); r(3, 2, 3, 1, R); r(10, 2, 3, 1, R); r(3, 6, 10, 4, R); r(4, 10, 8, 1, R); r(5, 11, 6, 1, R); r(6, 12, 4, 1, R); r(7, 13, 2, 1, R); r(4, 4, 2, 2, '#ffc0c8'); },
  undo: (r) => { r(1, 5, 2, 2, P); r(3, 3, 2, 6, P); r(5, 1, 1, 10, P); r(6, 5, 6, 2, P); r(12, 6, 2, 5, P); r(6, 11, 7, 2, P); },
  sound: (r) => { r(2, 6, 3, 5, G); r(5, 5, 2, 7, G); r(7, 3, 2, 11, G); r(11, 6, 1, 5, P); r(13, 4, 1, 9, P); },
  mute: (r) => { r(2, 6, 3, 5, S); r(5, 5, 2, 7, S); r(7, 3, 2, 11, S); for (let i = 0; i < 5; i++) { r(10 + i, 6 + i, 1, 1, R); r(14 - i, 6 + i, 1, 1, R); } },
};
const made = {};
export function iconUrl(id) {
  if (made[id]) return made[id];
  const g = Array.from({ length: 16 }, () => Array(16).fill(null));
  const r = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && i >= 0 && i < 16) g[j][i] = c === '#0000' ? null : c; };
  const o = (cx, cy, a, b, c) => { for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) if (((i + .5 - cx) / a) ** 2 + ((j + .5 - cy) / b) ** 2 <= 1) g[j][i] = c; };
  ICONS[id](r, o);
  const cv = document.createElement('canvas'); cv.width = cv.height = 18;
  const cx = cv.getContext('2d'), at = (x, y) => g[y]?.[x];
  for (let y = -1; y < 17; y++) for (let x = -1; x < 17; x++) {
    const c = at(x, y), n = at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1);
    if (c) { cx.fillStyle = c; cx.fillRect(x + 1, y + 1, 1, 1); if (!at(x, y + 1) || !at(x + 1, y)) { cx.fillStyle = '#0004'; cx.fillRect(x + 1, y + 1, 1, 1); } }
    else if (n) { cx.fillStyle = K; cx.fillRect(x + 1, y + 1, 1, 1); }
  }
  return (made[id] = cv.toDataURL());
}
export const icon = id => `<i class="px" style="background-image:url(${iconUrl(id)})" aria-hidden="true"></i>`;
export const iconIds = Object.keys(ICONS);
