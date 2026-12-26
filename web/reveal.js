// Animación de emboscada: la foto brilla, un escáner la recorre, la figura se enciende, se pixela, se transforma en su personaje y salta fuera.
import { sfx } from './fx.js';
import { W, H } from './bosses.js';
import { beast } from './beasts.js';

const ease = t => 1 - (1 - t) ** 3, clamp = t => Math.max(0, Math.min(1, t));

/** Devuelve, al acabar, dónde está la figura en la pantalla. Tocar la pantalla la adelanta. */
export function reveal(tile, prey, alive) {
  const img = tile.querySelector('img'), b = tile.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  const veil = document.createElement('div'), cv = document.createElement('canvas');
  veil.className = 'veil'; cv.width = b.width * dpr; cv.height = b.height * dpr;
  cv.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`;
  veil.append(cv); document.body.append(veil);
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  // Mismo encuadre que la foto en la carta.
  const k = (tile.classList.contains('fit') ? Math.min : Math.max)(b.width / prey.w, b.height / prey.h), pw = prey.w * k, ph = prey.h * k, px = (b.width - pw) / 2, py = (b.height - ph) / 2;
  const [x0, y0, x1, y1] = prey.box, cx = px + (x0 + x1) / 2 * k, bottom = py + y1 * k;
  // El sprite, colocado sobre la figura y a su tamaño.
  const { cells } = beast(prey), z = Math.max(4, Math.min(Math.max((x1 - x0) * k / 42, (y1 - y0) * k / 32), b.width / 44));
  const low = Math.min(bottom, b.height - 2), mid = Math.max(24 * z - 4 * z, Math.min(b.width - 20 * z, cx));
  const spot = { left: b.left + mid - 24 * z, top: b.top + low - (H - 1) * z, width: W * z, height: H * z };
  // Halo: la silueta en un solo color, repetida alrededor.
  const halo = document.createElement('canvas'); halo.width = prey.w; halo.height = prey.h;
  const hg = halo.getContext('2d'); hg.drawImage(prey.cut, 0, 0); hg.globalCompositeOperation = 'source-in'; hg.fillStyle = '#fff6b0'; hg.fillRect(0, 0, prey.w, prey.h);
  const small = document.createElement('canvas'), sg = small.getContext('2d');
  let skip = false, beeps = 0;
  veil.onpointerdown = () => { skip = true; };
  sfx.scan();

  return new Promise(done => {
    const t0 = performance.now();
    const frame = now => {
      const t = skip ? 1e9 : now - t0;
      if (!alive()) { veil.remove(); return done(spot); }
      const flash = clamp(1 - t / 380), scan = clamp((t - 300) / 850), lock = clamp((t - 1150) / 300), pix = clamp((t - 1450) / 550), line = scan * b.height;
      if (scan * 5 > beeps + 1) { beeps++; sfx.blip(beeps); }
      g.clearRect(0, 0, b.width, b.height);
      if (img?.naturalWidth) g.drawImage(img, px, py, pw, ph); else { g.fillStyle = '#1a0710'; g.fillRect(0, 0, b.width, b.height); }
      // Por encima de la línea, el fondo ya está apagado y la figura encendida.
      g.save(); g.beginPath(); g.rect(0, 0, b.width, line); g.clip();
      g.fillStyle = '#0b0418cc'; g.fillRect(0, 0, b.width, b.height);
      const glow = 3 + 2 * Math.sin(now / 70) + lock * 4;
      if (pix < 1) {
        g.globalAlpha = .55 * (1 - pix);
        for (let i = 0; i < 12; i++) g.drawImage(halo, px + Math.cos(i * .5236) * glow, py + Math.sin(i * .5236) * glow, pw, ph);
        g.globalAlpha = 1;
      }
      if (!pix) {
        g.drawImage(prey.cut, px, py, pw, ph);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = .1 + .3 * lock * Math.abs(Math.sin(now / 90)); g.drawImage(prey.cut, px, py, pw, ph);
      } else if (pix < .6) { // cada vez con menos píxeles
        const n = [90, 60, 40][Math.floor(pix * 5)], r = n / prey.w;
        small.width = n; small.height = Math.max(1, Math.round(prey.h * r)); sg.drawImage(prey.cut, 0, 0, small.width, small.height);
        g.imageSmoothingEnabled = false; g.drawImage(small, px, py, pw, ph); g.imageSmoothingEnabled = true;
      }
      g.restore();
      if (pix >= .6) for (const c of cells) { g.fillStyle = c.c; g.fillRect(Math.floor(mid + (c.x - 24) * z), Math.floor(low + (c.y - H + 1) * z), Math.ceil(z), Math.ceil(z)); }
      if (scan > 0 && scan < 1) {
        const y = Math.round(line / 4) * 4;
        g.fillStyle = '#7be0c340'; g.fillRect(0, y - 34, b.width, 34); g.fillStyle = '#7be0c3'; g.fillRect(0, y - 4, b.width, 8); g.fillStyle = '#fff'; g.fillRect(0, y - 1, b.width, 3);
      }
      if (lock && pix < .6) { // mira de esquinas alrededor de la figura
        const m = 10 + (1 - ease(lock)) * 40, L = Math.max(4, px + x0 * k - m), T = Math.max(4, py + y0 * k - m), R = Math.min(b.width - 4, px + x1 * k + m), B = Math.min(b.height - 4, bottom + m);
        g.fillStyle = '#ffd23f';
        for (const [x, y, sx, sy] of [[L, T, 1, 1], [R, T, -1, 1], [L, B, 1, -1], [R, B, -1, -1]]) { g.fillRect(x, y, 26 * sx, 5 * sy); g.fillRect(x, y, 5 * sx, 26 * sy); }
      }
      const white = Math.max(flash * .9, pix > .5 && pix < .75 ? .7 : 0);
      if (white) { g.globalAlpha = white; g.fillStyle = '#fff'; g.fillRect(0, 0, b.width, b.height); g.globalAlpha = 1; }
      if (t < 2150) return requestAnimationFrame(frame);
      veil.classList.add('out'); setTimeout(() => veil.remove(), 260);
      done(spot);
    };
    requestAnimationFrame(frame);
  });
}

/** El sprite salta en arco desde la foto hasta su puesto. */
export async function leap(url, from, to) {
  const n = document.createElement('div');
  n.className = 'leaper beast'; n.style.cssText = `left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px;background-image:url(${url})`;
  document.body.append(n);
  const s = from.width / to.width, dx = from.left - to.left, dy = from.top - to.top, at = (x, y, k) => `translate(${x}px,${y}px) scale(${k})`;
  const big = Math.min(s * 1.15, innerWidth * .95 / to.width);
  await n.animate([
    { transform: at(dx, dy, s) },
    { transform: at(dx * .9, dy - 50, big), offset: .35, easing: 'ease-in' },
    { transform: at(0, 0, 1) },
  ], { duration: 620, easing: 'ease-out' }).finished.catch(() => {});
  n.remove();
}
