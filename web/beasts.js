// Rivales que salen de las fotos: un personaje por cada cosa que sabe reconocer la app, pintado con los colores de la foto.
// Cada uno se dibuja en 9 posturas: 4 de reposo, 3 de ataque y 2 de recibir daño. Miran a la derecha.
import { W, H, sheet } from './bosses.js';

// b: baja el cuerpo; s: vaivén (0 a 2); x: se desplaza; at: fase del ataque; hu: fase del golpe recibido
const POSES = [{ b: 0, s: 0 }, { b: 0, s: 1 }, { b: 1, s: 2 }, { b: 1, s: 1 },
  { b: 1, s: 0, x: -3, at: 1 }, { b: 0, s: 2, x: 1, at: 2 }, { b: 0, s: 1, x: 1, at: 3 },
  { b: 0, s: 2, x: -4, hu: 1 }, { b: 1, s: 0, x: -2, hu: 2 }].map(p => ({ x: 0, at: 0, hu: 0, ...p }));
export const FRAMES = POSES.length;

const parse = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const tint = (c, k) => '#' + parse(c).map(v => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k))).toString(16).padStart(2, '0')).join('');
const INK = '#1a0710', BONE = '#fff6ec', RED = '#e23b4e', GOLD = '#ffd23f', IRON = '#8d95aa', DARK = '#3d4254', WOOD = '#6b4326';

/* ---------- Piezas comunes ---------- */
function eye(g, x, y, P, big) { // enfadado; al atacar brilla, y con el golpe se cierra
  const n = big ? 4 : 3;
  if (P.hu) { g.r(x, y, 1, 1, INK); g.r(x + 1, y + 1, 1, 1, INK); g.r(x + 2, y, 1, 1, INK); g.r(x, y + 2, 1, 1, INK); g.r(x + 2, y + 2, 1, 1, INK); return; }
  g.r(x, y, n, n - (big ? 0 : 1), P.at ? GOLD : BONE); g.r(x + n - 2, y + (big ? 1 : 0), 2, 2, P.at ? RED : INK); g.r(x - 1, y - 1, n, 1, INK);
}
function slash(g, x, y, P) { // estela del golpe
  if (P.at !== 2) return;
  for (const [i, j, h] of [[0, 0, 3], [1, 2, 4], [2, 5, 5], [1, 9, 4], [0, 12, 3]]) g.r(x + i, y + j, 2, h, i === 2 ? '#ffffff' : '#fff0b0');
}
function wheel(g, x, y, R, P, hub = IRON) {
  g.e(x, y, R, R, DARK); g.e(x, y, R - 1.6, R - 1.6, hub);
  P.s % 2 ? (g.r(x - R + 1, y, R * 2 - 2, 1, DARK)) : (g.r(x, y - R + 1, 1, R * 2 - 2, DARK)); g.r(x - 1, y - 1, 2, 2, GOLD);
}
function teeth(g, x, y, n, P) { g.r(x, y, n, P.at === 2 ? 5 : 3, INK); for (let i = 0; i < n; i += 2) { g.r(x + i, y, 1, 1, BONE); if (P.at === 2) g.r(x + i + 1, y + 4, 1, 1, BONE); } }

// Animal de cuatro patas. q: medidas de cada especie.
function quad(g, C, P, q) {
  const y = q.y + P.b, back = tint(C.a, .62), hx = q.hx + (P.at === 2 ? 1 : 0) - (P.hu ? 2 : 0), hy = q.hy + (P.s === 2 && !P.at ? 1 : 0) + (P.at === 1 ? 3 : 0) - (P.hu ? 2 : 0);
  const leg = (x, c, k) => { // al atacar, las de delante se levantan
    if (P.at === 2 && k) { g.s(x, y + 2, x + 6, y + 4, q.lw, c); g.r(x + 6, y + 3, 3, 3, q.hoof || C.b); return; }
    const o = P.at === 1 ? -1 : P.hu ? (k ? 2 : -1) : 0; g.s(x, y + 2, x + o, 32, q.lw, c); g.r(x + o - 1, 32, q.lw + 1, 2, q.hoof || C.b);
  };
  leg(q.x - q.rx + 4, back); leg(q.x + q.rx - 1, back, 1);
  q.tail(g, q.x - q.rx + 1, y - 2, P, C);
  g.e(q.x, y, q.rx, q.ry, C.a); if (q.wool) for (const [i, j] of [[-7, -4], [-2, -6], [4, -5], [8, -1], [-9, 1], [0, 4], [6, 4]]) g.e(q.x + i, y + j, 4, 3.6, C.a);
  g.e(q.x, y + q.ry * .62, q.rx * .66, q.ry * .42, C.b);
  if (C.c && !q.wool) { g.e(q.x - 3, y - 2, q.rx * .5, q.ry * .55, C.c); }
  leg(q.x - q.rx + 1, C.a); leg(q.x + q.rx - 5, C.a, 1);
  g.s(q.x + q.rx - 3, y - 2, hx - 1, hy + 2, q.neck, C.a);
  q.head(g, hx, hy, P, C);
}
const tail = (len, up, t = 2) => (g, x, y, P, C) => g.s(x, y, x - len + P.s, y - up + (P.s === 1 ? 1 : 0) * 2, t, C.a);

/* ---------- Personajes ---------- */
const art = {
  perro(g, C, P) {
    quad(g, C, P, { x: 19, y: 22, rx: 10, ry: 5.5, hx: 32, hy: 13, lw: 3, neck: 6, tail(g, x, y, P, C) { g.s(x, y, x - 4 + P.s, y - 8, 3, C.a); g.r(x - 5 + P.s, y - 10, 3, 3, C.b); },
      head(g, x, y, P, C) {
        g.e(x, y, 5.6, 5.2, C.a); g.r(x + 3, y, 7, 4, C.b); g.r(x + 8, y - 1, 3, 2, INK);                    // morro y trufa
        if (P.at === 2) { g.r(x + 2, y + 4, 7, 4, '#7a1020'); g.r(x + 3, y + 4, 1, 2, BONE); g.r(x + 7, y + 4, 1, 2, BONE); g.r(x + 2, y + 7, 7, 2, C.b); } else { g.r(x + 3, y + 4, 5, 1, INK); g.r(x + 7, y + 4, 1, 2, BONE); }
        g.s(x - 4, y - 4, x - 6, y + 2 + (P.s === 1 ? 1 : 0), 4, C.c || tint(C.a, .62)); eye(g, x + 1, y - 3, P);
        g.s(x - 5, y + 6, x + 1, y + 7, 2, RED); for (const i of [-5, -2, 1]) g.r(x + i, y + 8, 1, 2, BONE); // collar de pinchos
      } });
    slash(g, 41, 12, P);
  },
  gato(g, C, P) {
    quad(g, C, P, { x: 19, y: 24, rx: 9, ry: 4.6, hx: 31, hy: 17, lw: 2, neck: 5, tail(g, x, y, P, C) { g.s(x, y, x - 5, y - 6, 2, C.a); g.s(x - 5, y - 6, x - 3 + P.s, y - 13, 2, C.a); g.r(x - 3 + P.s, y - 14, 2, 3, C.b); },
      head(g, x, y, P, C) {
        g.e(x, y, 6, 5, C.a); for (const d of [-5, 2]) { g.r(x + d, y - 7, 3, 4, C.a); g.r(x + d + 1, y - 6, 1, 2, '#ff9aa8'); }
        g.r(x, y + 1, 6, 3, C.b); g.r(x + 3, y + 1, 2, 1, '#e2788a'); if (P.at === 2) { g.r(x + 1, y + 3, 4, 3, '#7a1020'); g.r(x + 1, y + 3, 1, 1, BONE); g.r(x + 4, y + 3, 1, 1, BONE); }
        g.r(x + 6, y + 1, 3, 1, BONE); g.r(x + 6, y + 3, 3, 1, BONE); eye(g, x - 3, y - 2, P); eye(g, x + 2, y - 2, P);
        g.r(x - 7, y - 6, 14, 2, '#4a2a7a'); g.r(x - 4, y - 9, 8, 3, '#5a3592'); g.r(x - 4, y - 7, 8, 1, GOLD); g.r(x - 3, y - 12, 5, 3, '#5a3592'); g.r(x - 4 - (P.s === 2 ? 1 : 0), y - 14, 3, 3, '#5a3592'); // gorro de brujo
      } });
    slash(g, 41, 13, P);
  },
  caballo(g, C, P) {
    quad(g, C, P, { x: 18, y: 20, rx: 10, ry: 5.4, hx: 32, hy: 9, lw: 3, neck: 6, hoof: '#3a2620', tail(g, x, y, P, C) { g.s(x, y, x - 4 + P.s, y + 9, 3, C.c || tint(C.a, .5)); },
      head(g, x, y, P, C) {
        const mane = C.c || tint(C.a, .5); g.s(x - 4, y - 3, x - 10, y + 8, 4, mane);
        g.e(x, y, 4.4, 4.2, C.a); g.s(x + 1, y + 1, x + 7, y + 5, 5, C.a); g.r(x + 6, y + 4, 4, 4, C.b); g.r(x + 8, y + 5, 1, 1, INK); if (P.at === 2) g.r(x + 5, y + 8, 4, 2, BONE);
        g.r(x - 3, y - 7, 2, 4, C.a); g.r(x + 1, y - 7, 2, 4, C.a); eye(g, x, y - 2, P);
        g.r(x + 3, y - 4, 3, 5, IRON); g.r(x + 5, y - 8, 1, 5, GOLD);                                          // testera con pincho
      } });
    g.r(11, 17 + P.b, 12, 9, RED); g.r(11, 24 + P.b, 12, 2, GOLD); g.r(16, 18 + P.b, 2, 6, GOLD); g.r(14, 20 + P.b, 6, 2, GOLD); // gualdrapa
    slash(g, 42, 10, P);
  },
  vaca(g, C, P) {
    quad(g, C, P, { x: 19, y: 20, rx: 11, ry: 6.6, hx: 33, hy: 15, lw: 4, neck: 8, hoof: '#3a2620', tail(g, x, y, P, C) { g.s(x, y, x - 3 + P.s, y + 9, 1, C.a); g.r(x - 4 + P.s, y + 9, 3, 3, INK); },
      head(g, x, y, P, C) {
        g.e(x, y, 5.4, 5, C.a); g.r(x + 1, y + 1, 8, 6, '#e8a79a'); g.r(x + 3, y + 3, 1, 2, INK); g.r(x + 7, y + 3, 1, 2, INK); g.e(x + 5, y + 7, 1.6, 1.6, GOLD);
        g.r(x - 7, y - 1, 3, 2, C.b); for (const d of [-4, 3]) { g.s(x + d, y - 4, x + d + (d < 0 ? -3 : 3), y - 8, 2, BONE); g.r(x + d + (d < 0 ? -4 : 4), y - 11, 2, 3, '#e8dcc0'); }
        eye(g, x + 1, y - 3, P); if (P.at) { g.r(x + 10, y + 3, 3, 1, BONE); g.r(x + 10, y + 5, 2, 1, BONE); }
      } });
    slash(g, 43, 10, P);
  },
  oveja(g, C, P) {
    quad(g, C, P, { x: 19, y: 20, rx: 10, ry: 7, wool: 1, hx: 32, hy: 17, lw: 3, neck: 4, hoof: '#3a2620', tail(g, x, y, P, C) { g.e(x - 1, y + P.s, 2.4, 2.4, C.a); },
      head(g, x, y, P, C) {
        const f = C.c || C.b; g.e(x + 1, y + 1, 4.8, 5.6, f); g.r(x + 3, y + 3, 5, 3, f); g.r(x + 7, y + 4, 1, 1, INK); g.e(x - 1, y - 4, 4.6, 3, C.a);
        g.e(x - 4, y + 1, 4.4, 4.4, '#cbb98a'); g.e(x - 4, y + 1, 2.4, 2.4, '#8a764a'); g.r(x - 5, y, 2, 2, '#e8dcc0'); eye(g, x + 2, y - 1, P); // cuerno enroscado
      } });
    slash(g, 41, 12, P);
  },
  ave(g, C, P) {
    const y = 18 + P.b * 2, up = P.hu ? 2 : P.at === 1 ? 0 : P.at === 2 ? 2 : [0, 1, 2, 1][P.b * 2 + (P.s === 1 ? 1 : 0)];
    const wing = (x, c) => { const h = [-13, -4, 7][up]; g.s(x, y, x - 8, y + h, 5, c); g.s(x - 8, y + h, x - 14, y + h + (up === 2 ? 3 : 1), 3, c); for (const i of [0, 3, 6]) g.s(x - 7 - i, y + h, x - 8 - i, y + h + 6, 1, C.b); };
    g.s(16, y + 3, 8, y + 8, 4, C.c || tint(C.a, .7)); wing(27, tint(C.a, .62)); g.e(22, y + 2, 8, 6, C.a); g.e(24, y + 4, 5, 3.6, C.b); wing(22, tint(C.a, .85));
    g.e(31, y - 5, 5, 4.8, C.a); g.r(35, y - 6, 5, 3, GOLD); g.r(38, y - 4, 2, 3, '#e0a93a'); if (P.at === 2) g.r(35, y - 2, 4, 2, '#e0a93a');
    eye(g, 31, y - 7, P); g.r(27, y - 11, 8, 2, IRON); g.r(29, y - 13, 4, 2, IRON); g.r(26, y - 14, 3, 4, RED);       // yelmo con pluma
    for (const i of [20, 25]) { const k = P.at === 2 ? 5 : 0; g.s(i, y + 7, i + k, y + 11, 2, GOLD); g.r(i + k - 1, y + 12, 1, 2, GOLD); g.r(i + k + 2, y + 12, 1, 2, GOLD); }
    slash(g, 41, y - 9, P);
  },
  persona(g, C, P) {
    const y = P.b, sk = C.skin, t = C.top, lean = P.at === 2 ? 2 : 0;
    g.s(18 + lean, 13 + y, 13 - P.s, 28, 4, tint(RED, .75));                                                   // capa
    const st = P.at === 2 ? 4 : 0; g.s(20, 25, 18 - st, 31, 4, C.legs); g.s(26, 25, 27 + st, 31, 4, C.legs); g.r(17 - st, 32, 6, 2, WOOD); g.r(26 + st, 32, 6, 2, WOOD);
    g.r(17 + lean, 15 + y, 13, 11, t); g.r(22 + lean, 15 + y, 3, 11, C.b2); g.r(17 + lean, 24 + y, 13, 2, WOOD); g.r(22 + lean, 24 + y, 3, 2, GOLD);
    g.r(19 + lean, 5 + y, 10, 10, sk); g.r(18 + lean, 3 + y, 12, 4, C.hair); g.r(17 + lean, 4 + y, 3, 7, C.hair); g.r(20 + lean, 2 + y, 8, 2, C.hair);
    g.r(18 + lean, 4 + y, 12, 1, GOLD);                                                                         // diadema
    if (P.hu) { eye(g, 21 + lean, 8 + y, P); eye(g, 26 + lean, 8 + y, P); g.r(23 + lean, 12 + y, 4, 2, '#7a1020'); }
    else { for (const x of [22, 26]) { g.r(x + lean, 8 + y, 2, 2, P.at ? RED : INK); g.r(x + lean, 7 + y, 2, 1, C.hair); } g.r(23 + lean, 12 + y, 4, P.at === 2 ? 2 : 1, '#7a2f2a'); }
    const sword = (x0, y0, x1, y1) => { g.s(x0, y0, x1, y1, 2, '#dfe5ee'); g.r(x0 - 1, y0 - 1, 4, 4, GOLD); };
    if (P.at === 1) { g.s(28, 16 + y, 31, 9, 3, t); sword(31, 6, 22, 1); } else if (P.at === 2) { g.s(31, 17, 35, 18, 3, t); sword(35, 18, 42, 18); g.r(34, 18, 3, 3, sk); }
    else if (P.at === 3) { g.s(30, 17, 33, 23, 3, t); sword(33, 24, 40, 32); } else { g.s(29, 16 + y, 33, 20 + y, 3, t); g.r(33, 19 + y, 3, 3, sk); sword(34, 17 + y, 36 + (P.s === 2 ? 1 : 0), 5 + y); }
    const h = P.hu ? -3 : 0; g.r(10 + lean, 16 + y + h, 9, 7, C.b2); g.r(11 + lean, 23 + y + h, 7, 2, C.b2); g.r(13 + lean, 25 + y + h, 3, 1, C.b2); g.r(14 + lean, 17 + y + h, 1, 8, GOLD); g.r(11 + lean, 19 + y + h, 7, 1, GOLD); // escudo
    slash(g, 41, 8, P);
  },
  planta(g, C, P) {
    const f = C.leaf, sw = [-1, 0, 1][P.s], hx = 23 + sw * 2 + (P.at === 1 ? -4 : P.at === 2 ? 7 : 0) - (P.hu ? 5 : 0), hy = 11 + P.b + (P.at === 2 ? 3 : 0);
    g.s(23, 25, 23 + sw, 19, 3, tint(f, .8)); g.s(23 + sw, 19, hx, hy + 4, 3, tint(f, .8));
    for (const d of [-1, 1]) { const w = (P.s === 2 ? 2 : 0) + (P.at === 2 && d > 0 ? -5 : 0); g.s(23 + d * 2, 22, 23 + d * 9, 18 + w, 3, f); g.s(23 + d * 9, 18 + w, 23 + d * 14, 21 + w, 2, f); g.r(23 + d * 14, 22 + w, 1, 2, BONE); }
    for (let i = 0; i < 8; i++) { const a = i * .785 + (P.s ? .2 : 0); g.e(hx + Math.cos(a) * 6.6, hy + Math.sin(a) * 6, 3.3, 3.3, i % 2 ? C.a : tint(C.a, .82)); }
    g.e(hx, hy, 5.8, 5.4, C.b); eye(g, hx - 4, hy - 3, P); eye(g, hx + 1, hy - 3, P); teeth(g, hx - 3, hy + 1, 7, P);
    g.r(16, 25, 16, 3, '#c4683a'); g.r(17, 28, 14, 5, '#a8522c'); g.r(20, 29, 8, 1, '#e08a4c'); for (const x of [18, 27]) g.r(x + (P.s === 1 ? 1 : 0), 33, 4, 1, WOOD);
    slash(g, 41, 7, P);
  },
  botella(g, C, P) {
    const y = P.b, k = P.at === 2 ? 4 : P.hu ? -2 : 0;
    g.s(19, 30, 18, 33, 2, WOOD); g.s(27, 30, 28, 33, 2, WOOD); g.r(20 + k, 5 + y, 7, 8, tint(C.a, 1.35)); g.e(23.5, 22 + y, 10, 9, tint(C.a, 1.35)); g.e(23.5, 23 + y, 8.4, 7.4, C.a);
    g.r(15, 19 + y + (P.s === 1 ? 1 : 0), 17, 2, tint(C.a, 1.5)); for (const [i, j] of [[17, 25], [29, 27], [25, 29]]) g.r(i, j - P.s, 2, 2, tint(C.a, 1.6));
    g.r(19 + k, 11 + y, 9, 2, GOLD); if (P.at === 2) { for (const [i, j, r] of [[33, 6, 3], [38, 10, 2.6], [41, 16, 2]]) g.e(i, j, r, r, tint(C.a, 1.3)); } else g.r(20 + k, 2 + y - (P.hu ? 2 : 0), 7, 4, '#c08a54');
    eye(g, 18, 19 + y, P, 1); eye(g, 25, 19 + y, P, 1); teeth(g, 20, 25 + y, 8, P);
    for (const d of [-1, 1]) g.s(23 + d * 10, 20 + y, 23 + d * 14, 17 + y + P.s * 2 - (P.at ? 5 : 0), 2, WOOD);
  },
  silla(g, C, P) {
    const y = P.b, up = P.at === 2 ? 5 : 0;
    g.s(14, 24, 13 - P.s, 33, 3, tint(C.a, .7)); g.s(30, 24, 31 + (P.s === 1 ? 1 : 0) + up, 33 - up, 3, tint(C.a, .7));
    g.r(13, 3 + y, 19, 18, C.a); g.r(15, 5 + y, 15, 14, C.b); for (const x of [13, 29]) { g.r(x, 1 + y, 3, 3, GOLD); }
    g.r(11, 21 + y, 23, 4, C.a); g.r(12, 20 + y, 21, 2, C.b); g.s(17, 25, 18, 33, 3, C.a); g.s(27, 25, 26 + up, 33 - up, 3, C.a);
    eye(g, 17, 8 + y, P, 1); eye(g, 25, 8 + y, P, 1); teeth(g, 18, 14 + y, 10, P);
    const a = P.at === 1 ? -8 : P.at === 2 ? 2 : P.s; g.s(33, 14 + y, 39, 13 + a + y, 3, C.a); g.s(12, 14 + y, 7, 15 + P.s + y, 3, C.a); for (const i of [0, 2, 4]) g.r(40, 11 + a + y + i, 2, 1, BONE);
    slash(g, 43, 8, P);
  },
  tele(g, C, P) { // un espejo mágico
    const y = P.b, gl = P.hu ? '#5a1626' : C.a;
    g.r(18, 29, 10, 3, '#a8763f'); g.r(14, 32, 18, 2, '#a8763f'); g.r(7, 5 + y, 32, 23, '#c9963a'); g.r(9, 7 + y, 28, 19, '#7a5a1e'); g.r(10, 8 + y, 26, 17, gl); g.r(10, 8 + y, 26, 3, tint(gl, 1.3));
    for (const [i, j] of [[5, 3], [36, 3], [5, 25], [36, 25]]) g.r(i, j + y, 5, 5, GOLD); g.r(20, 1 + y, 6, 4, GOLD); g.r(22, 2 + y, 2, 2, RED);
    g.s(12 + P.s * 4, 23 + y, 16 + P.s * 4, 9 + y, 1, tint(gl, 1.6)); eye(g, 15, 12 + y, P, 1); eye(g, 27, 12 + y, P, 1); teeth(g, 17, 19 + y, 12, P);
    if (P.at === 2) { g.s(37, 15, 41, 12, 2, GOLD); g.s(41, 12, 39, 18, 2, '#ffffff'); g.s(39, 18, 42, 22, 2, GOLD); }
  },
  coche(g, C, P) {
    const y = P.b; g.r(14, 11 + y, 15, 9, C.a); g.r(12, 14 + y, 19, 6, C.a); g.r(16, 13 + y, 5, 6, '#9fd0e8'); g.r(23, 13 + y, 6, 6, '#9fd0e8'); g.r(24, 14 + y, 3, 1, '#ffffff');
    g.r(5, 19 + y, 35, 9, C.a); g.r(5, 25 + y, 35, 3, C.b); g.r(3, 21 + y, 3, 3, RED); g.r(20, 21 + y, 1, 4, tint(C.a, .6)); g.r(17, 22 + y, 2, 1, BONE);
    eye(g, 34, 20 + y, P, 1); teeth(g, 32, 25 + y, 8, P); g.s(39, 27 + y, 42, 25 + y, 2, BONE); for (const i of [16, 21, 26]) g.r(i, 9 + y, 2, 2, IRON);
    wheel(g, 12, 29, 5, P); wheel(g, 30, 29, 5, P); puff(g, 2, 24 + y, P);
  },
  autobus(g, C, P) {
    const y = P.b; g.r(4, 6 + y, 36, 23, C.a); g.r(4, 5 + y, 36, 2, tint(C.a, 1.3)); g.r(4, 21 + y, 36, 3, C.b); for (const x of [7, 14, 21]) { g.r(x, 10 + y, 5, 7, '#9fd0e8'); g.r(x, 10 + y, 5, 2, '#d6eef8'); }
    g.r(28, 9 + y, 11, 8, '#2a3448'); eye(g, 29, 11 + y, P, 1); eye(g, 35, 11 + y, P, 1); teeth(g, 30, 20 + y, 10, P); g.r(40, 25 + y, 2, 3, IRON); for (const i of [8, 16, 24, 32]) g.r(i, 3 + y, 2, 2, IRON);
    wheel(g, 12, 30, 4, P); wheel(g, 31, 30, 4, P); puff(g, 1, 25 + y, P);
  },
  tren(g, C, P) {
    const y = P.b; g.r(5, 6 + y, 12, 20, C.a); g.r(3, 4 + y, 16, 3, C.b); g.r(8, 10 + y, 6, 6, '#ffe08a'); g.r(17, 14 + y, 20, 12, C.a); g.r(17, 14 + y, 20, 2, tint(C.a, 1.3)); for (const x of [21, 28]) g.r(x, 14 + y, 2, 12, GOLD);
    g.e(37, 20 + y, 4, 6.4, DARK); eye(g, 35, 16 + y, P, 1); teeth(g, 33, 22 + y, 8, P); g.r(29, 7 + y, 4, 7, DARK); g.r(28, 5 + y, 6, 3, C.b); for (let i = 0; i < 4; i++) g.s(36 + i, 27, 38 + i * 1.3, 32, 1, RED);
    wheel(g, 10, 29, 4, P); wheel(g, 20, 30, 3.4, P); wheel(g, 29, 30, 3.4, P); g.r(10, 29 + (P.s === 1 ? 1 : -1), 20, 1, IRON);
    const n = P.at ? RED : '#d8d0dc'; g.e(27 - P.s * 2, 3, 2.6, 2.2, n); g.e(21 - P.s * 2, 2, 2, 1.6, n);
  },
  moto(g, C, P) { cycle(g, C, P, 1); },
  bici(g, C, P) { cycle(g, C, P, 0); },
  avion(g, C, P) {
    const y = 18 + P.b * 2 + (P.at === 2 ? 2 : 0); g.s(6, y - 2, 4, y - 10, 4, C.b); g.s(5, y, 1, y - 2, 2, C.b); g.s(20, y - 2, 13, y - 8, 3, tint(C.b, .7)); g.e(21, y, 17, 5.4, C.a); g.r(6, y + 1, 28, 2, C.b); g.r(24, y - 5, 7, 3, '#9fd0e8');
    for (const x of [12, 16, 20]) g.r(x, y - 2, 2, 2, '#2a3448'); g.s(22, y + 3, 11, y + 11 + (P.s === 2 ? 1 : 0), 5, C.b); g.r(10, y + 9, 5, 2, RED);
    eye(g, 29, y - 2, P); teeth(g, 30, y + 2, 7, P); g.r(38, y - 2, 2, 4, GOLD); P.s % 2 ? g.r(40, y - 8, 1, 16, BONE) : g.r(40, y - 4, 2, 8, IRON);
    if (P.at === 2) for (const i of [-9, 9]) g.r(36, y + i, 7, 1, GOLD);
  },
  barco(g, C, P) {
    const y = [0, 1, 2, 1][P.b * 2 + (P.s === 1 ? 1 : 0)]; g.r(21, 2 + y, 2, 22, WOOD); g.r(23, 2 + y, 5 - (P.s === 1 ? 1 : 0), 3, RED);
    const v = P.at === 2 ? 3 : P.s === 2 ? 1 : 0; g.r(11, 6 + y, 22 + v, 14, C.b); g.r(10, 5 + y, 24, 2, WOOD); g.r(13, 18 + y, 18 + v, 3, tint(C.b, .8)); eye(g, 15, 9 + y, P, 1); eye(g, 25, 9 + y, P, 1); teeth(g, 17, 15 + y, 10, P);
    g.r(5, 23 + y, 35, 4, C.a); g.r(7, 27 + y, 30, 3, tint(C.a, .8)); g.r(10, 30 + y, 24, 2, tint(C.a, .65)); g.r(4, 21 + y, 5, 4, C.a); g.s(39, 23 + y, 43, 19 + y, 2, GOLD); for (const x of [12, 19, 26]) { g.r(x, 25 + y, 3, 3, INK); if (P.at === 2) g.e(x + 1, 24, 2, 2, GOLD); }
    for (let x = 2; x < 44; x += 6) g.r(x + P.s + P.b, 32, 4, 2, '#5fc0d8');
  },
};
function puff(g, x, y, P) { g.e(x + (P.s ? 0 : 1), y + 2 - P.s, 1.6 + P.s * .4, 1.6 + P.s * .4, P.at ? '#ff9a3c' : '#cfc6d4'); }
function cycle(g, C, P, motor) { // montura de dos ruedas con cabeza de caballo de hierro
  const y = P.b, lift = P.at === 2 ? 6 : 0;
  wheel(g, 11, 28, 6, P, motor ? IRON : '#5b4b5e'); wheel(g, 32 + lift / 3, 28 - lift, 6, P, motor ? IRON : '#5b4b5e');
  g.s(11, 27, 18, 17 + y, 2, C.a); g.s(18, 17 + y, 31, 18 + y - lift / 2, motor ? 6 : 2, C.a); g.s(20, 27, 31, 18 + y - lift / 2, 2, C.a); g.s(11, 27, 20, 27, 2, C.a); g.s(33, 18 + y - lift / 2, 32, 27 - lift, 2, IRON);
  if (motor) { g.r(17, 21 + y, 9, 6, DARK); g.r(18, 22 + y, 7, 1, IRON); g.r(18, 24 + y, 7, 1, IRON); g.s(18, 28, 5, 29, 2, IRON); puff(g, 3, 27, P); } else { g.e(20, 27, 2.6, 2.6, GOLD); g.s(20, 27, 20 + P.s - 1, 32, 1, INK); }
  g.r(12, 14 + y, 9, 3, motor ? INK : WOOD);
  const hx = 34 + (P.at === 2 ? 1 : 0) - (P.hu ? 2 : 0), hy = 11 + y - lift / 2 - (P.hu ? 1 : 0); g.s(31, 17 + y - lift / 2, hx - 1, hy + 1, 5, C.b); g.e(hx, hy, 4.6, 4.4, C.b); g.s(hx + 1, hy + 1, hx + 5, hy + 3, 4, C.b); eye(g, hx, hy - 2, P); teeth(g, hx + 2, hy + 3, 6, P);
  for (const d of [-4, 1]) g.s(hx + d, hy - 4, hx + d - 2, hy - 9, 2, BONE); g.r(hx - 6, hy - 1, 3, 6, RED);
}
export const DRAWN = Object.keys(art);
// Colores de los secuaces que defienden cada ronda.
export const COLORS = {
  perro: { a: '#a8703c', b: '#e8d4b8', c: '#4a3426' }, gato: { a: '#5a5266', b: '#b8b0c4' }, ave: { a: '#3c4460', b: '#8a90b0' },
  vaca: { a: '#7a3a34', b: '#d8b49a', c: '#3a1c18' }, oveja: { a: '#c9c2b4', b: '#a89e8e', c: '#4a4240' }, planta: { a: '#c4408a', b: '#f0a0d0', leaf: '#4a8a3c' },
  botella: { a: '#8a4fc4', b: '#ddd' }, silla: { a: '#8a5a34', b: '#5a3a9c' }, tele: { a: '#2f8a7a', b: '#ddd' }, caballo: { a: '#4a4650', b: '#c9c2b4' },
};

const cache = new Map();
/** Hoja con las 9 posturas: { url, cells (primera postura), n }. */
export function beast({ kind, colors }) {
  const key = kind + JSON.stringify(colors);
  if (cache.has(key)) return cache.get(key);
  const out = sheet(grids(kind, colors)); out.n = FRAMES;
  if (cache.size > 12) cache.clear();
  cache.set(key, out); return out;
}
export const grids = (kind, colors) => POSES.map(P => {
  const m = Array.from({ length: H }, () => Array(W).fill(null)), ox = P.x + 1;
  const set = (x, y, c) => { x = Math.round(x) + ox; y = Math.round(y); if (x > 0 && x < W - 1 && y > 0 && y < H - 1) m[y][x] = c; };
  const g = {
    r(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); },
    e(cx, cy, a, b, c) { for (let j = Math.floor(cy - b); j <= cy + b; j++) for (let i = Math.floor(cx - a); i <= cx + a; i++) if (((i + .5 - cx) / a) ** 2 + ((j + .5 - cy) / b) ** 2 <= 1) set(i, j, c); },
    s(x1, y1, x2, y2, t, c) { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1), h = t >> 1; for (let i = 0; i <= n; i++) this.r(Math.round(x1 + (x2 - x1) * i / n) - h, Math.round(y1 + (y2 - y1) * i / n) - h, t, t, c); },
  };
  art[kind](g, colors, P);
  return m;
});
