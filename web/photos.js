// De dónde salen las fotos. Cada fuente ofrece: kind, list(), url(foto), remove(fotos) -> fotos borradas.
// Las papeleras añaden trash: true y restore(fotos). forever: lo borrado no se recupera.
import { rand } from './engine.js';

const isShot = s => /screenshot|captura|pantallazo/i.test(s || '');

// Progreso. En Android va a un archivo de la app en el acto: el localStorage del WebView tarda
// segundos en llegar al disco y se perdería lo último si el sistema mata el proceso.
export const store = {
  get(k) { try { return window.Native ? window.Native.load(k) || null : localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { window.Native ? window.Native.save(k, v) : localStorage.setItem(k, v); } catch {} },
};

/* ---------- Android: galería real a través de la app ---------- */
const batches = async (photos, call) => {
  const done = [];
  for (let i = 0; i < photos.length; i += 500) { // Android limita cuántas caben en una petición
    const part = photos.slice(i, i + 500);
    const ok = await new Promise(r => { waiting.trash = r; window.Native[call](JSON.stringify(part.map(p => p.id))); });
    if (!ok) break;
    done.push(...part);
  }
  return done;
};
const gallery = {
  kind: 'android',
  query: '',
  access: () => window.Native.access(), // full | partial | none
  ask: () => new Promise(ok => { waiting.access = ok; window.Native.requestAccess(); }),
  async list() {
    const r = await fetch('/api/photos' + this.query);
    if (!r.ok) throw new Error('No se pudo leer la galería');
    return (await r.json()).map(p => ({ id: String(p.id), size: p.size, date: p.date, name: p.name, shot: isShot(p.album) || isShot(p.name), album: p.album }));
  },
  url: async (p, w = 1080) => `/photo/${p.id}?w=${w}`,
  remove: photos => batches(photos, 'trash'),
  erase: photos => batches(photos, 'erase'), // sin papelera: solo lo marcado en una revancha
};
export const native = window.Native ? gallery : null;
export const nativeTrash = window.Native ? {
  ...gallery, kind: 'papelera', query: '?trash=1', trash: true, forever: true,
  remove: photos => batches(photos, 'erase'),
  restore: photos => batches(photos, 'restore'),
} : null;
const waiting = {};
window.nativeEvent = (type, value) => { const f = waiting[type]; delete waiting[type]; f?.(value); };

/* ---------- Carpeta en Chrome ---------- */
export const canFolder = !native && 'showDirectoryPicker' in window && window.top === window.self;
export async function folder() {
  const root = await window.showDirectoryPicker({ mode: 'readwrite' });
  const urls = new Map();
  return {
    kind: 'carpeta', forever: true,
    async list() {
      const out = [];
      const walk = async (dir, path) => {
        for await (const h of dir.values()) {
          if (h.kind === 'directory') await walk(h, path + h.name + '/');
          else if (/\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(h.name)) {
            const f = await h.getFile();
            out.push({ id: `${path}${h.name}|${f.size}|${f.lastModified}`, name: h.name, size: f.size, date: f.lastModified, shot: isShot(path + h.name), album: dir.name, h, dir });
          }
        }
      };
      await walk(root, root.name + '/');
      return out;
    },
    async url(p) {
      if (!urls.has(p.id)) {
        if (urls.size > 60) { const [k, u] = urls.entries().next().value; URL.revokeObjectURL(u); urls.delete(k); }
        urls.set(p.id, URL.createObjectURL(await p.h.getFile()));
      }
      return urls.get(p.id);
    },
    async remove(photos) {
      const done = [];
      for (const p of photos) try { await p.dir.removeEntry(p.h.name); done.push(p); } catch (e) { console.warn(p.name, e); }
      return done;
    },
  };
}

/* ---------- Muestra: fotos dibujadas ---------- */
const scenes = {
  playa(g, r) {
    sky(g, r() < .5 ? ['#ff9a62', '#ffe0a3'] : ['#4fb6e8', '#d5f3ff']);
    disc(g, 90 + r() * 220, 130 + r() * 60, 34, '#fff3c4');
    box(g, 0, 260, 400, 110, '#1c7f9c'); box(g, 0, 262, 400, 14, '#5fb9c9');
    blob(g, [[0, 350], [140, 330], [270, 372], [400, 345], [400, 500], [0, 500]], '#efcf96');
    const x = 110 + r() * 160; g.save(); g.translate(x, 400); g.rotate(-.15);
    box(g, -3, -100, 6, 130, '#8a5a35');
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, -115); g.arc(0, -92, 78, Math.PI * (1 + i / 6), Math.PI * (1 + (i + 1) / 6)); g.closePath(); g.fillStyle = i % 2 ? '#fff' : '#e23b4e'; g.fill(); }
    g.restore();
  },
  monte(g, r) {
    sky(g, ['#6aa7d8', '#f6ddc6']);
    for (const [y, c] of [[230, '#8fa6c4'], [290, '#56749a'], [350, '#2f4b63']]) {
      const p = [[0, 500], [0, y + r() * 40]];
      for (let x = 50; x <= 400; x += 50) p.push([x, y - 80 + r() * 130]);
      poly(g, [...p, [400, 500]], c);
    }
    for (let i = 0; i < 13; i++) { const x = r() * 400, h = 60 + r() * 60; poly(g, [[x - 20, 500], [x, 500 - h - 30], [x + 20, 500]], '#17303a'); }
  },
  gato(g, r) {
    const c = ['#e08a3c', '#4a4650', '#d9cbb8'][Math.floor(r() * 3)];
    sky(g, ['#e9b9a8', '#d99a8a']); box(g, 0, 380, 400, 120, '#8d4c4c');
    const y = 250 + r() * 30;
    ell(g, 200, y + 190, 130, 150, c);
    poly(g, [[105, y - 20], [112, y - 125], [190, y - 70]], c); poly(g, [[295, y - 20], [288, y - 125], [210, y - 70]], c);
    ell(g, 200, y, 108, 92, c);
    for (const s of [-1, 1]) { ell(g, 200 + s * 42, y - 8, 21, 23, '#f3e27a'); ell(g, 200 + s * 42, y - 8, 7, 20, '#1b1418'); }
    poly(g, [[190, y + 26], [210, y + 26], [200, y + 38]], '#d8687a');
    g.strokeStyle = '#fff9'; g.lineWidth = 2;
    for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(200 + s * 40, y + 38 + k * 5); g.lineTo(200 + s * 130, y + 34 + k * 17); g.stroke(); }
  },
  comida(g, r) {
    sky(g, ['#a8714a', '#8c5936']); for (let y = 60; y < 500; y += 80) box(g, 0, y, 400, 3, '#7a4a2b');
    ell(g, 206, 262, 162, 162, '#0003'); ell(g, 200, 250, 160, 160, '#f7f3ea'); ell(g, 200, 250, 122, 122, '#e4ddcf');
    ell(g, 200, 250, 112, 112, '#e9a63a'); ell(g, 200, 250, 98, 98, '#f5cf62');
    for (let i = 0; i < 9; i++) { const a = r() * 6.3, d = 20 + r() * 60; ell(g, 200 + Math.cos(a) * d, 250 + Math.sin(a) * d, 15, 15, i % 3 ? '#cf3a2a' : '#4d8a3a'); }
  },
  ciudad(g, r) {
    sky(g, ['#14183a', '#c4567a']); disc(g, 300, 90, 24, '#fbe9c8');
    for (let x = -10; x < 400; x += 58) {
      const h = 140 + r() * 220; box(g, x, 500 - h, 54, h, '#0f1230');
      for (let y = 516 - h; y < 490; y += 22) for (let k = 0; k < 3; k++) if (r() < .55) box(g, x + 8 + k * 15, y, 8, 11, '#ffd36b');
    }
  },
  retrato(g, r) {
    sky(g, [['#7cc3b2', '#4c9a8b'], ['#f2b84b', '#e08f2f'], ['#9fb7e0', '#6c86bd']][Math.floor(r() * 3)]);
    const skin = ['#f0c09a', '#a86c45', '#6f4329'][Math.floor(r() * 3)], hair = ['#2a1a18', '#7c3f1d', '#d9a441'][Math.floor(r() * 3)];
    ell(g, 200, 215, 108, 128, hair); ell(g, 200, 500, 155, 135, ['#d8344a', '#28486b', '#f5efe2'][Math.floor(r() * 3)]);
    box(g, 172, 300, 56, 80, skin); ell(g, 200, 235, 80, 98, skin);
    g.beginPath(); g.ellipse(200, 175, 88, 52, 0, Math.PI, 0); g.fillStyle = hair; g.fill();
    for (const s of [-1, 1]) ell(g, 200 + s * 30, 230, 7, 9, '#231515');
    g.beginPath(); g.arc(200, 262, 28, .25, Math.PI - .25); g.strokeStyle = '#7a2530'; g.lineWidth = 6; g.stroke();
  },
  captura(g, r) {
    box(g, 0, 0, 400, 500, '#eef1ee'); box(g, 0, 0, 400, 62, '#1f7a5c'); ell(g, 42, 36, 16, 16, '#cfe8dc'); box(g, 70, 29, 110, 13, '#fff');
    for (let y = 88, i = 0; y < 450; i++) { const h = 34 + Math.floor(r() * 3) * 20, w = 130 + r() * 130, me = r() < .5; box(g, me ? 384 - w : 16, y, w, h, me ? '#c9edc0' : '#fff'); for (let k = 14; k < h - 8; k += 17) box(g, (me ? 384 - w : 16) + 12, y + k, w * (.5 + r() * .3), 7, '#8b9a93'); y += h + 14; }
  },
  recibo(g, r) {
    sky(g, ['#6b4a3a', '#54382c']); g.save(); g.translate(200, 255); g.rotate(-.12 + r() * .24); box(g, -96, -210, 200, 430, '#0003'); box(g, -105, -220, 200, 430, '#fbfaf5');
    for (let y = -190; y < 130; y += 24) { box(g, -88, y, 70 + r() * 40, 8, '#77706c'); box(g, 46, y, 34, 8, '#77706c'); }
    for (let x = -80; x < 70; x += 7) box(g, x, 150, 2 + r() * 4, 42, '#2d2928'); g.restore();
  },
};
let bare = false; // dibujar solo la figura, sin fondo
const box = (g, x, y, w, h, c) => { if (bare && w >= 400) return; g.fillStyle = c; g.fillRect(x, y, w, h); };
const ell = (g, x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
const disc = (g, x, y, r, c) => { g.globalAlpha = .25; ell(g, x, y, r * 1.8, r * 1.8, c); g.globalAlpha = 1; ell(g, x, y, r, r, c); };
const poly = (g, p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.fill(); };
const blob = (g, p, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(...p[0]); g.bezierCurveTo(...p[1], ...p[2], ...p[3]); p.slice(4).forEach(q => g.lineTo(...q)); g.fill(); };
const sky = (g, [a, b]) => { if (bare) return; const q = g.createLinearGradient(0, 0, 0, 400); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, 400, 500); };

export function demo() {
  const s = { rs: 2024 }, kinds = Object.keys(scenes), photos = [], urls = new Map();
  let date = Date.UTC(2023, 5, 1, 12);
  for (let i = 0; photos.length < 240; i++) {
    const scene = kinds[Math.floor(rand(s) * kinds.length)], seed = Math.floor(rand(s) * 1e9), shot = scene === 'captura';
    const n = !shot && rand(s) < .3 ? 2 + Math.floor(rand(s) * 4) : 1; // ráfagas casi idénticas
    date += 3600e3 * (5 + rand(s) * 90);
    const q = rand(s);
    for (let k = 0; k < n; k++) photos.push({ id: `m${i}-${k}`, scene, seed, k, shot, name: shot ? 'Captura' : 'Foto', date: date + k * 1500, size: Math.round((shot ? .4 : 1.8 + rand(s) * 5) * 1e6), flaw: shot ? '' : q < .1 ? 'blur' : q < .17 ? 'dark' : '' });
  }
  const inTrash = new Set(photos.slice(150).map(p => p.id));
  const gone = new Set();
  const draw = p => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 750;
    const g = c.getContext('2d'), st = { rs: p.seed };
    g.scale(1.5, 1.5);
    if (p.flaw === 'blur' && !bare) g.filter = 'blur(13px)';
    if (p.k) { g.translate(200, 250); g.rotate(p.k * .02); g.scale(1.06, 1.06); g.translate(-200 + p.k * 4, -250); }
    scenes[p.scene](g, () => rand(st));
    if (p.flaw === 'dark' && !bare) { g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'none'; box(g, 0, 0, 600, 750, '#050308e0'); }
    return c;
  };
  const base = {
    figure(p) { // al ser dibujos, la silueta se conoce y no hace falta el reconocedor
      const kind = { gato: 'gato', retrato: 'persona' }[p.scene];
      if (!kind) return null;
      bare = true; try { return { kind, mask: draw(p).toDataURL() }; } finally { bare = false; }
    },
    demo: true,
    async url(p) {
      if (!urls.has(p.id)) {
        const c = draw(p);
        urls.set(p.id, URL.createObjectURL(await new Promise(r => c.toBlob(r, 'image/jpeg', .85))));
      }
      return urls.get(p.id);
    },
  };
  return {
    gallery: { ...base, kind: 'muestra', list: async () => photos.filter(p => !inTrash.has(p.id) && !gone.has(p.id)), remove: async l => { l.forEach(p => inTrash.add(p.id)); return l; },
      erase: async l => { l.forEach(p => gone.add(p.id)); return l; } },
    trash: { ...base, kind: 'muestra-papelera', trash: true, forever: true, list: async () => photos.filter(p => inTrash.has(p.id)),
      remove: async l => { l.forEach(p => { inTrash.delete(p.id); gone.add(p.id); }); return l; },
      restore: async l => { l.forEach(p => inTrash.delete(p.id)); return l; } },
  };
}

/* ---------- Bola de cristal: borrosa, oscura o repetida ---------- */
const lc = document.createElement('canvas'); lc.width = lc.height = 128;
const lg = lc.getContext('2d', { willReadFrequently: true });
export function inspect(img, id, seen) {
  lg.drawImage(img, 0, 0, 128, 128);
  const d = lg.getImageData(0, 0, 128, 128).data, y = new Float32Array(128 * 128);
  let sum = 0;
  for (let i = 0; i < y.length; i++) sum += y[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
  let hash = '';
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { // diferencia entre celdas vecinas
    const m = k => { let s = 0; for (let a = 0; a < 14; a++) for (let b = 0; b < 14; b++) s += y[(r * 16 + a) * 128 + k * 14 + b]; return s; };
    hash += m(c) > m(c + 1) ? 1 : 0;
  }
  let twin = false;
  for (const [k, h] of seen) if (k !== id) { let n = 0; for (let i = 0; i < 64; i++) n += h[i] !== hash[i]; if (n <= 6) { twin = true; break; } }
  seen.set(id, hash);
  if (sum / y.length < 28) return 'Muy oscura';
  let max = 0; // una foto nítida tiene al menos algún borde fuerte
  const e = [];
  for (let r = 1; r < 127; r++) for (let c = 1; c < 127; c++) { const i = r * 128 + c; e.push(Math.abs(4 * y[i] - y[i - 1] - y[i + 1] - y[i - 128] - y[i + 128])); }
  e.sort((a, b) => a - b); max = e[Math.floor(e.length * .99)];
  if (max < 14) return 'Parece borrosa';
  return twin ? 'Parece repetida' : '';
}
