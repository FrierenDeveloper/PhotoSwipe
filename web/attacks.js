// Los seis ataques del caballero y el zarpazo del enemigo. Los efectos se pintan en un lienzo a un
// tercio de resolución (pixel art) que no recibe toques: se puede seguir deslizando mientras tanto.
import { play } from './hero.js';

export const ATTACKS = ['tajo', 'estocada', 'fuego', 'foto', 'torbellino', 'rayo'];
export const ATTACK_NAMES = { tajo: '¡Tajo!', estocada: '¡Estocada!', fuego: '¡Bola de fuego!', foto: '¡Fotazo!', torbellino: '¡Torbellino!', rayo: '¡Rayo del cielo!' };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const S = 3;
let cv, cx, live = [], raf = 0;

function canvas() {
  if (cv) return;
  cv = document.createElement('canvas'); cv.id = 'vfx'; cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv); cx = cv.getContext('2d');
}
function tick(t) {
  const w = Math.ceil(innerWidth / S), h = Math.ceil(innerHeight / S);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  cx.clearRect(0, 0, w, h);
  live = live.filter(e => {
    const k = (t - e.t0) / e.ms;
    if (k >= 1) return false;
    if (k >= 0) e.paint(k);
    return true;
  });
  raf = live.length ? requestAnimationFrame(tick) : 0;
}
// Un efecto: función de 0 a 1 que pinta un fotograma.
function fx(ms, paint, delay = 0) {
  canvas(); live.push({ t0: performance.now() + delay, ms, paint });
  raf ||= requestAnimationFrame(tick);
}
const px = (x, y, s, c) => { cx.fillStyle = c; cx.fillRect(Math.round(x / S - s / 2), Math.round(y / S - s / 2), Math.max(1, Math.round(s)), Math.max(1, Math.round(s))); };
const line = (a, b, s, c) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / S) || 1; for (let i = 0; i <= n; i++) px(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, s, c); };
const mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
const noise = i => { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); };

// Media luna de acero que barre de un ángulo a otro dejando estela.
function arc(at, r, from, to, color, ms, delay) {
  fx(ms, k => {
    const head = Math.min(1, k * 1.8), tail = Math.max(0, k * 1.8 - .8);
    for (let i = 0; i <= 60; i++) {
      const u = i / 60; if (u < tail || u > head) continue;
      const a = (from + (to - from) * u) * Math.PI / 180, w = Math.sin(Math.PI * (u - tail) / Math.max(head - tail, .01));
      for (let j = 0; j < 4; j++) px(at.x + Math.cos(a) * (r - j * 5 * w), at.y + Math.sin(a) * (r - j * 5 * w), 1 + 3 * w, j ? color : '#fff6ec');
    }
  }, delay);
}
function burst(at, colors, size = 1, delay = 0) {
  fx(420, k => {
    for (let i = 0; i < 46; i++) {
      const a = noise(i) * 6.28, v = (40 + noise(i + 9) * 110) * size, d = v * (1 - (1 - k) ** 3);
      px(at.x + Math.cos(a) * d, at.y + Math.sin(a) * d + 60 * k * k, (1 - k) * (2 + noise(i + 3) * 4) * size, colors[i % colors.length]);
    }
    if (k < .25) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line(at, { x: at.x + Math.cos(a) * 90 * size * (k * 4), y: at.y + Math.sin(a) * 90 * size * (k * 4) }, i % 2 ? 2 : 4, '#fff6ec'); }
  }, delay);
}
function ring(at, color, delay) {
  fx(300, k => { for (let i = 0; i < 70; i++) { const a = i / 70 * 6.28, r = 20 + 110 * k; px(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r * .6, 3 * (1 - k) + 1, color); } }, delay);
}

const move = (node, frames, ms) => node.animate(frames, { duration: ms, easing: 'ease-out' });
const shift = (from, to, k) => `translate(${(to.x - from.x) * k}px,${(to.y - from.y) * k}px)`;
// El caballero sube por el lateral, sin pasar por delante de la foto.
const side = (from, to) => ({ x: Math.min(from.x + 30, to.x - 100), y: to.y + 24 });
const mid = n => { const b = n.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; };

// Cada ataque mueve al caballero, pinta sus efectos y devuelve a los cuántos milisegundos impacta.
const MOVES = {
  tajo(h, from, to) {
    const at = side(from, to);
    move(h, [{ transform: 'none' }, { transform: shift(from, at, 1) + ' scale(1.35)', offset: .45 }, { transform: shift(from, at, 1.04) + ' scale(1.35)', offset: .65 }, { transform: 'none' }], 520);
    arc(to, 70, -150, 45, '#ffd23f', 300, 190); burst(to, ['#fff6ec', '#ffd23f'], .8, 250);
    return 250;
  },
  estocada(h, from, to) {
    const at = side(from, to), lane = i => ({ x: at.x, y: at.y + (i - 2) * 9 });
    move(h, [{ transform: 'none' }, { transform: 'translate(-10px,6px)', offset: .25 }, { transform: shift(from, at, 1) + ' scale(1.3)', offset: .5 }, { transform: shift(from, at, 1.08) + ' scale(1.3)', offset: .65 }, { transform: 'none' }], 520);
    for (let i = 0; i < 5; i++) fx(170, k => line(mix(lane(i), to, Math.max(0, k - .35 - i * .06)), mix(lane(i), to, Math.min(1, k + .1 - i * .05)), 2, i % 2 ? '#7be0c3' : '#fff6ec'), 200 + i * 14);
    burst(to, ['#fff6ec', '#7be0c3'], .9, 260); ring(to, '#fff6ec', 260);
    return 260;
  },
  fuego(h, from, to) {
    const hand = { x: from.x + 30, y: from.y - 20 };
    fx(190, k => { for (let i = 0; i < 24; i++) { const a = noise(i) * 6.28 + k * 6, r = 46 * (1 - k); px(hand.x + Math.cos(a) * r, hand.y + Math.sin(a) * r, 2 + 3 * k, i % 2 ? '#ffd23f' : '#ff7a3c'); } });
    fx(190, k => {
      const at = u => { const p = mix(hand, to, u); p.y -= Math.sin(Math.PI * u) * 60; return p; };
      for (let i = 12; i >= 0; i--) { const p = at(Math.max(0, k - i * .03)); px(p.x + (noise(i + k * 9) - .5) * i * 3, p.y + (noise(i + 4 + k * 7) - .5) * i * 3, 9 - i * .6, i > 7 ? '#d8253f' : i > 2 ? '#ff7a3c' : '#fff6b0'); }
    }, 170);
    burst(to, ['#fff6b0', '#ffd23f', '#ff7a3c', '#d8253f'], 1.2, 350);
    return 350;
  },
  foto(h, from, to, photo) {
    if (photo) {
      const n = document.createElement('img'); n.src = photo; n.className = 'shot'; n.alt = '';
      n.style.left = `${from.x}px`; n.style.top = `${from.y - 30}px`; document.body.append(n);
      n.animate([{ transform: 'translate(-50%,-50%) scale(1.6) rotate(0)' }, { offset: .5, transform: `translate(${(to.x - from.x) * .4 - 40}px,${(to.y - from.y) * .8 - 40}px) scale(1.1) rotate(400deg)` }, { transform: `translate(${to.x - from.x - 25}px,${to.y - from.y}px) scale(.55) rotate(740deg)` }],
        { duration: 250, delay: 110, easing: 'ease-in', fill: 'both' }).onfinish = () => n.remove();
      setTimeout(() => n.remove(), 700);
    }
    burst(to, ['#fff6ec', '#f3dfb4', '#ff6a5a'], 1.1, 360); ring(to, '#ffd23f', 360);
    return 360;
  },
  torbellino(h, from, to) {
    const at = side(from, to);
    move(h, [{ transform: 'none' }, { transform: shift(from, at, 1) + ' scale(1.3)', offset: .35 }, { transform: shift(from, at, 1.1) + ' scale(1.3)', offset: .7 }, { transform: 'none' }], 640);
    for (let i = 0; i < 4; i++) arc({ x: to.x, y: to.y + (i - 1.5) * 16 }, 48 + i * 14, i * 95, i * 95 + 300, i % 2 ? '#7be0c3' : '#ffd23f', 240, 180 + i * 55);
    burst(to, ['#fff6ec', '#7be0c3', '#ffd23f'], 1.1, 350);
    return 300;
  },
  rayo(h, from, to) {
    const sword = { x: from.x + 14, y: from.y - 56 };
    fx(220, k => { for (let i = 0; i < 12; i++) px(sword.x + (noise(i + k * 20) - .5) * 40, sword.y + (noise(i + 7 + k * 20) - .5) * 40, 2, '#fff6b0'); });
    fx(300, k => {
      if (k > .75 && k < .85) return;
      let p = { x: to.x, y: 0 };
      for (let i = 1; i <= 9; i++) {
        const q = { x: i === 9 ? to.x : to.x + (noise(i + Math.floor(k * 8) * 13) - .5) * 70, y: to.y * i / 9 };
        line(p, q, 9 * (1 - k) + 2, '#ffd23f'); line(p, q, 4 * (1 - k) + 1, '#fff6ec'); p = q;
      }
    }, 180);
    burst(to, ['#fff6ec', '#fff6b0', '#ffd23f'], 1.4, 220); ring({ x: to.x, y: to.y + 40 }, '#fff6b0', 220);
    return 220;
  },
};

// h: el caballero; foe: el monstruo; photo: imagen de la carta recién decidida.
export function attack(kind, { hero, foe, photo }, onHit) {
  if (calm) return void setTimeout(onHit, 80);
  const from = mid(hero), to = mid(foe);
  play(hero, kind, kind === 'torbellino' ? 640 : kind === 'rayo' ? 560 : 500);
  setTimeout(onHit, MOVES[kind](hero, from, to, photo));
}

// El monstruo se lanza sobre la foto: tres zarpazos que duran un instante.
export function claws(foe, card, blocked) {
  if (calm || !card) return;
  move(foe, [{ translate: '0 0', scale: 1 }, { translate: '0 -16px', scale: 1.06, offset: .2 }, { translate: '0 90px', scale: 1.3, offset: .55 }, { translate: '0 0', scale: 1 }], 520);
  const b = card.getBoundingClientRect(), c = { x: b.left + b.width / 2, y: b.top + b.height * .38 };
  if (blocked) return void burst(c, ['#aab2c8', '#fff6ec'], 1.2, 240);
  for (let i = -1; i <= 1; i++) fx(330, k => {
    const a = { x: c.x + i * 44 + 50, y: c.y - 90 }, z = { x: c.x + i * 44 - 50, y: c.y + 90 };
    line(mix(a, z, Math.max(0, k * 2 - 1)), mix(a, z, Math.min(1, k * 2)), 5 * (1 - k) + 1, '#d8253f');
    line(mix(a, z, Math.max(0, k * 2 - .8)), mix(a, z, Math.min(1, k * 2)), 2, '#fff6ec');
  }, 240 + (i + 1) * 30);
}
