// Efectos: trituradora, chispas y sonido sintetizado.
const cv = document.getElementById('fx'), cx = cv.getContext('2d');
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let bits = [], raf = 0, last = 0;

function size() {
  const d = Math.min(devicePixelRatio || 1, 2);
  cv.width = innerWidth * d; cv.height = innerHeight * d;
  cx.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', size); size();

function tick(t) {
  const dt = Math.min((t - last) / 1000, 0.04); last = t;
  cx.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter(b => (b.life -= dt) > 0 && b.y < innerHeight + 500);
  for (const b of bits) {
    b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
    cx.save();
    cx.globalAlpha = Math.min(1, b.life * 3);
    cx.translate(b.x, b.y); cx.rotate(b.a);
    if (b.img) cx.drawImage(b.img, b.sx, 0, b.sw, b.img.height, -b.w / 2, -b.h / 2, b.w, b.h);
    else { cx.fillStyle = b.c; cx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); }
    cx.restore();
  }
  raf = bits.length ? requestAnimationFrame(tick) : 0;
}
function go() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
const R = (a, b) => a + Math.random() * (b - a);

export function sparks(x, y, n, colors, power = 1) {
  if (calm) return;
  for (let i = 0; i < n; i++) {
    const a = R(0, 6.28), v = R(120, 620) * power;
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 180, g: 1100, a: R(0, 6), va: R(-12, 12), w: R(4, 12), h: R(4, 12), c: colors[i % colors.length], life: R(.4, 1) });
  }
  go();
}

// Copia la carta a un lienzo y la suelta cortada en tiras.
export function shred(card, dx, rot) {
  if (calm) return;
  const W = card.offsetWidth, H = card.offsetHeight, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#f3dfb4'; g.fillRect(0, 0, W, H);
  for (const t of card.querySelectorAll('.tile')) {
    const im = t.querySelector('img'), w = t.offsetWidth, h = t.offsetHeight;
    if (!im.naturalWidth) continue;
    const f = t.classList.contains('fit') ? Math.min : Math.max;
    const k = f(w / im.naturalWidth, h / im.naturalHeight), sw = w / k, sh = h / k;
    if (f === Math.max) g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, t.offsetLeft, t.offsetTop, w, h);
    else g.drawImage(im, t.offsetLeft + (w - im.naturalWidth * k) / 2, t.offsetTop + (h - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
  }
  const b = card.parentElement.getBoundingClientRect();
  const x0 = b.left + card.offsetLeft + dx, y0 = b.top + card.offsetTop + H / 2, n = 11, s = W / n;
  for (let i = 0; i < n; i++) {
    const off = i - (n - 1) / 2;
    bits.push({ img: c, sx: i * s, sw: s, w: s, h: H, x: x0 + s * (i + .5), y: y0 + off * s * Math.sin(rot), vx: off * 42 + dx * .9 + R(-30, 30), vy: R(-330, -60), g: 2100, a: rot, va: R(-1.6, 1.6), life: 1.5 });
  }
  go();
}

let ac, muted = false;
export const setMuted = m => { muted = m; };
function audio() {
  if (muted) return null;
  try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; }
}
function tone(f, len, type = 'triangle', vol = .12, at = 0, to = f) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + len);
}
function noise(len, freq, vol) {
  const a = audio(); if (!a) return;
  const b = a.createBuffer(1, a.sampleRate * len, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) * (Math.sin(i / 90) > -.2 ? 1 : .2);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination); s.start();
}
const scale = [0, 2, 4, 7, 9]; // pentatónica: la racha sube de nota
const note = n => 330 * 2 ** ((scale[n % 5] + 12 * Math.min(2, Math.floor(n / 5))) / 12);
// Proyectil de píxeles de la carta al jefe.
export function bolt(from, to, color, done) {
  if (calm) return done();
  const t = .24;
  for (let i = 0; i < 9; i++) bits.push({ x: from.x + R(-16, 16), y: from.y + R(-16, 16), vx: (to.x - from.x) / t, vy: (to.y - from.y) / t, g: 0, a: 0, va: 0, w: i ? 6 : 14, h: i ? 6 : 14, c: i % 3 ? color : '#fff6ec', life: t + i * .008 });
  go(); setTimeout(done, t * 1000);
}
// Deshace un sprite en sus propios píxeles.
export function crumble(box, cells, cols) {
  if (calm) return;
  const z = box.width / cols;
  for (const p of cells) if ((p.x + p.y) % 2 === 0) bits.push({ x: box.left + p.x * z, y: box.top + p.y * z, vx: (p.x - cols / 2) * R(4, 16), vy: R(-420, 40), g: 1300, a: 0, va: 0, w: z * 1.5, h: z * 1.5, c: p.c, life: R(.6, 1.3) });
  go();
}
export const sfx = {
  hit() { noise(.1, 420, .5); tone(170, .1, 'square', .07, 0, 70); },
  clank() { tone(1250, .09, 'square', .04); tone(1720, .13, 'square', .03, .02); },
  roar() { tone(120, .6, 'sawtooth', .1, 0, 48); noise(.5, 260, .4); [0, 3, 6].forEach((s, i) => tone(147 * 2 ** (s / 12), .3, 'square', .05, .35 + i * .16)); },
  slay() { noise(.5, 300, .6); [0, 5, 9, 12].forEach((s, i) => tone(262 * 2 ** (s / 12), .22, 'square', .06, .12 + i * .1)); },
  del(n) { noise(.24, 1900, .35); tone(note(n), .16, 'square', .05); },
  keep(n) { tone(note(n), .2); tone(note(n) * 1.5, .22, 'sine', .07, .05); },
  crit() { [0, 4, 7, 12].forEach((s, i) => tone(660 * 2 ** (s / 12), .2, 'square', .05, i * .045)); },
  cool() { tone(300, .3, 'sawtooth', .05, 0, 110); },
  win() { [0, 4, 7, 12, 16].forEach((s, i) => tone(392 * 2 ** (s / 12), .35, 'triangle', .12, i * .09)); },
  lose() { [7, 4, 0].forEach((s, i) => tone(196 * 2 ** (s / 12), .4, 'triangle', .13, i * .17)); },
  scan() { tone(1400, .3, 'sine', .06, 0, 500); tone(180, .9, 'sawtooth', .03, .3, 520); },
  blip(n) { tone(620 + n * 110, .06, 'square', .04); },
  pick() { tone(520, .1); tone(780, .2, 'triangle', .12, .08); },
};
export function buzz(ms) {
  if (window.Native) window.Native.vibrate(ms); else navigator.vibrate?.(ms);
}
