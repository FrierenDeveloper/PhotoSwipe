// Qué fotos son iguales o parecidas. Todo ocurre en el dispositivo.
// Cada foto se resume en una huella de 128 bits (dónde se aclara y dónde se oscurece la imagen).

const bits = n => { n -= (n >>> 1) & 0x55555555; n = (n & 0x33333333) + ((n >>> 2) & 0x33333333); return (((n + (n >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
export const distance = (a, b) => bits(a[0] ^ b[0]) + bits(a[1] ^ b[1]) + bits(a[2] ^ b[2]) + bits(a[3] ^ b[3]);

// `luma` son 9×9 celdas de brillo medio. Devuelve null si la imagen es casi lisa: no hay con qué comparar.
export function fingerprint(luma) {
  const h = [0, 0, 0, 0];
  let contrast = 0;
  for (let r = 0, i = 0; r < 8; r++) for (let c = 0; c < 8; c++, i++) {
    const v = luma[r * 9 + c], right = luma[r * 9 + c + 1] - v, down = luma[(r + 1) * 9 + c] - v;
    contrast += Math.abs(right) + Math.abs(down);
    if (right > 1) h[i >> 5] |= 1 << (i & 31);
    if (down > 1) h[2 + (i >> 5)] |= 1 << (i & 31);
  }
  return contrast / 128 < 1.5 ? null : h;
}

const NEAR = 120000; // dentro de 2 minutos se admite más diferencia: es la misma escena
export function alike(a, b) {
  const dt = Math.abs(a.date - b.date);
  if (a.hash && b.hash) return distance(a.hash, b.hash) <= (dt <= NEAR ? 28 : 4);
  if (a.size === b.size && a.size > 20000) return true; // copia exacta que no se puede comparar
  return a.hash === undefined || b.hash === undefined ? dt <= 5000 : false; // sin huella todavía: solo ráfagas
}

/** Asigna a `lead` su familia (p.fam) si aún no la tiene. */
export function link(lead, all, max = 12) {
  if (lead.fam) return;
  const f = all.filter(p => p !== lead && !p.fam && alike(lead, p)).slice(0, max - 1);
  if (!f.length) return;
  for (const p of [lead, ...f]) p.fam = lead.id;
}
export const family = (p, all) => p.fam ? all.filter(q => q.fam === p.fam).sort((a, b) => a.date - b.date) : [p];

const cv = typeof document === 'undefined' ? null : Object.assign(document.createElement('canvas'), { width: 72, height: 72 });
function read(img) {
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, 72, 72);
  const d = g.getImageData(0, 0, 72, 72).data, out = new Float32Array(81);
  for (let y = 0; y < 72; y++) for (let x = 0; x < 72; x++) { const i = (y * 72 + x) * 4; out[(y >> 3) * 9 + (x >> 3)] += (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 64; }
  return fingerprint(out);
}

/** Calcula en segundo plano las huellas que falten y las guarda. Devuelve una función para parar. */
export function index(photos, url, store, key) {
  let stop = false, fresh = 0, known = {};
  try { known = JSON.parse(store.get(key)) || {}; } catch {}
  for (const p of photos) if (p.id in known) p.hash = known[p.id];
  const todo = photos.filter(p => p.hash === undefined).sort((a, b) => b.date - a.date);
  const save = () => { const o = {}; for (const p of photos) if (p.hash !== undefined) o[p.id] = p.hash; store.set(key, JSON.stringify(o)); fresh = 0; };
  const work = async () => {
    while (todo.length && !stop) {
      if (document.hidden) { await new Promise(r => setTimeout(r, 1000)); continue; }
      const p = todo.shift(), img = new Image();
      try { img.src = await url(p, 128); await img.decode(); p.hash = read(img); } catch { p.hash = null; }
      if (++fresh >= 300) save();
      await new Promise(r => setTimeout(r, 4)); // deja respirar a la animación
    }
  };
  Promise.all([work(), work()]).then(() => { if (fresh && !stop) save(); });
  return () => { stop = true; if (fresh) save(); };
}
