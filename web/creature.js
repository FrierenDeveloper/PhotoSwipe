// Qué hay en una foto y de qué colores es. Sin DOM: recibe píxeles y lo que ha visto el reconocedor.

// Clases del modelo (Pascal VOC), por orden.
export const KINDS = ['', 'avion', 'bici', 'ave', 'barco', 'botella', 'autobus', 'coche', 'gato', 'silla', 'vaca', 'mesa', 'perro', 'caballo', 'moto', 'persona', 'planta', 'oveja', 'sofa', 'tren', 'tele'];
const MADE = new Set(['avion', 'bici', 'barco', 'botella', 'autobus', 'coche', 'silla', 'moto', 'tren', 'tele']);
const DULL = new Set(['mesa', 'sofa']); // casi siempre salen a trozos

/** Busca la figura más grande que sirva de rival: { kind, mask, box } o null. */
export function findSubject(cat, w, h) {
  const seen = new Uint8Array(w * h), stack = new Int32Array(w * h);
  let best = null;
  for (let s = 0; s < cat.length; s++) {
    const k = cat[s];
    if (seen[s] || !KINDS[k] || DULL.has(KINDS[k])) continue;
    let n = 0, top = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
    stack[top++] = s; seen[s] = 1;
    while (top) {
      const i = stack[--top], x = i % w, y = (i / w) | 0;
      n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, y < h - 1 ? i + w : -1]) if (j >= 0 && !seen[j] && cat[j] === k) { seen[j] = 1; stack[top++] = j; }
    }
    if (!best || n > best.n) best = { n, seed: s, k, box: [x0, y0, x1 + 1, y1 + 1] };
  }
  if (!best) return null;
  const [x0, y0, x1, y1] = best.box, part = best.n / (w * h);
  // Ni demasiado pequeña, ni tan grande que no se distinga la silueta, ni un hilo suelto.
  if (part < .05 || part > .7 || Math.min(x1 - x0, y1 - y0) < .15 * Math.min(w, h) || best.n / ((x1 - x0) * (y1 - y0)) < .25) return null;
  const mask = new Uint8Array(w * h);
  let top = 0; stack[top++] = best.seed; mask[best.seed] = 1;
  while (top) {
    const i = stack[--top], x = i % w, y = (i / w) | 0;
    for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, y < h - 1 ? i + w : -1]) if (j >= 0 && !mask[j] && cat[j] === best.k) { mask[j] = 1; stack[top++] = j; }
  }
  return { kind: KINDS[best.k], mask, box: best.box };
}

const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
const dist = (a, b) => (a[0] - b[0]) ** 2 * .3 + (a[1] - b[1]) ** 2 * .5 + (a[2] - b[2]) ** 2 * .2;
const green = c => c[1] > c[0] * 1.05 && c[1] > c[2] * 1.15;
const skinny = c => c[0] > 70 && c[0] > c[1] * 1.08 && c[1] >= c[2] * .95 && c[0] - c[2] > 18 && c[0] - c[2] < 150;
// Un color de la foto, avivado y sin llegar a negro o blanco puros, para que se vean el contorno y la luz.
function vivid(c) {
  const l = Math.max(lum(c), 1), t = Math.max(52, Math.min(232, l * 1.12));
  return c.map(v => t + (v - l) * Math.min(t / l, 1.5) * 1.3);
}
// Agrupa colores (k-medias) y los devuelve de más a menos frecuente: [{ c, part }].
function groups(px, k = 6) {
  if (!px.length) return [];
  const mid = [[...px[0]]];
  while (mid.length < k) { let far = null, d = 60; for (const p of px) { const e = Math.min(...mid.map(q => dist(p, q))); if (e > d) { d = e; far = p; } } if (!far) break; mid.push([...far]); }
  let n;
  for (let it = 0; it < 8; it++) {
    const sum = mid.map(() => [0, 0, 0, 0]);
    for (const p of px) { let b = 0; for (let i = 1; i < mid.length; i++) if (dist(p, mid[i]) < dist(p, mid[b])) b = i; for (let i = 0; i < 3; i++) sum[b][i] += p[i]; sum[b][3]++; }
    sum.forEach((a, i) => { if (a[3]) mid[i] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; }); n = sum.map(a => a[3]);
  }
  return mid.map((c, i) => ({ c, part: n[i] / px.length })).filter(g => g.part > .01).sort((a, b) => b.part - a.part);
}

/** Los colores de la figura, repartidos según lo que es: pelo, piel y ropa; pétalos y hojas; pelaje y manchas… */
export function palette(raw, w, subject) {
  // Si toda la foto está oscura, primero se le da luz: así no salen caras ni pelajes negros por culpa de la exposición.
  const l = []; for (let i = 0; i < raw.length; i += 4 * 97) l.push(lum([raw[i], raw[i + 1], raw[i + 2]]));
  const bright = l.sort((a, b) => a - b)[Math.floor(l.length * .95)], gain = Math.min(8, Math.max(1, 190 / Math.max(bright, 1)));
  return pickColors(gain > 1.35 ? raw.map((v, i) => i % 4 === 3 ? v : Math.min(255, v * gain)) : raw, w, subject);
}
function pickColors(rgba, w, { kind, mask, box: [x0, y0, x1, y1] }) {
  const h = y1 - y0, step = Math.max(1, Math.round(Math.max(x1 - x0, h) / 60)), px = [];
  for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) if (mask[y * w + x]) { const q = (y * w + x) * 4, c = [rgba[q], rgba[q + 1], rgba[q + 2]]; c.v = (y - y0) / h; c.u = (x - x0) / (x1 - x0); px.push(c); }
  const pick = (list, or) => { const g = groups(list, 4)[0]; return g ? hex(vivid(g.c)) : or; };
  // Dos colores que se distingan entre sí, y un tercero para manchas si lo hay.
  const spread = list => {
    const g = groups(list);
    if (MADE.has(kind)) { const live = q => q.part * (1 + 12 * (Math.max(...q.c) - Math.min(...q.c)) / (Math.max(...q.c) + 30)); g.sort((p, q) => live(q) - live(p)); } // en las cosas manda el color vivo
    const a = g[0]?.c || [140, 110, 90], b = g.find(q => q.part > .07 && dist(q.c, a) > 1100)?.c;
    const c = b && g.find(q => q.part > .07 && dist(q.c, a) > 1100 && dist(q.c, b) > 1100)?.c;
    const la = lum(a), other = a.map(v => la > 150 ? v * .72 : v + (255 - v) * .45);
    // La panza va del color más claro de los dos secundarios; el otro son las manchas.
    const [hi, lo] = b && c && lum(c) > lum(b) ? [c, b] : [b, c];
    return { a: hex(vivid(a)), b: hex(vivid(hi || other)), ...(lo && { c: hex(vivid(lo)) }) };
  };
  if (kind === 'persona') {
    // Tamaño de la cabeza a partir de la silueta: el ancho de las primeras filas da el alto.
    const span = v => { const y = Math.min(y1 - 1, Math.round(y0 + v)); let l = -1, r = 0; for (let x = x0; x < x1; x++) if (mask[y * w + x]) { if (l < 0) l = x; r = x; } else if (l >= 0 && r - l > 6) break; return l < 0 ? [x0, x1] : [l, r]; };
    let hh = Math.min(h, (([l, r]) => r - l)(span(h * .04)) * 1.35), at = span(h * .04);
    for (let k = 0; k < 4; k++) { at = span(hh * .45); hh = Math.max(h * .1, Math.min(h * .6, (at[1] - at[0]) * 1.35)); }
    const mid = (at[0] + at[1]) / 2, hw = (at[1] - at[0]) / 2, zone = (a, b, u = 9) => { const out = []; const e = Math.max(1, Math.round(hh / 30)); for (let y = Math.round(y0 + hh * a); y < Math.min(y1, y0 + hh * b); y += e) for (let x = x0; x < x1; x += e) if (mask[y * w + x] && Math.abs(x - mid) < hw * u) { const q = (y * w + x) * 4; out.push([rgba[q], rgba[q + 1], rgba[q + 2]]); } return out.sort((p, q) => lum(p) - lum(q)); };
    // El tono de piel se toma tal cual (la mediana de la cara), sin aclararlo ni avivarlo.
    const face = zone(.35, .8, .55), sk = face.filter(skinny), use = sk.length > face.length * .25 ? sk : face, skin = use.length ? use[use.length >> 1] : [190, 140, 105];
    const crown = zone(.02, .22, .7), hair = crown.length ? crown[Math.floor(crown.length * .3)] : [74, 47, 34];
    const top = zone(1.25, 2.6), low = zone(4.6, 6.2), t = spread(top.length > 20 ? top : px);
    return { a: t.a, top: t.a, b2: t.b, skin: hex(skin.map(v => Math.max(v, 38))), hair: hex(hair.map(v => Math.max(v, 30))), legs: low.length > 20 ? pick(low, '#3d4254') : hex([1, 3, 5].map(i => Math.max(40, parseInt(t.a.slice(i, i + 2), 16) * .6))) };
  }
  if (kind === 'planta') {
    const leaf = px.filter(green), bloom = px.filter(c => !green(c) && lum(c) > 60 && Math.max(...c) - Math.min(...c) > 45), l = pick(leaf, '#5a9a3c');
    const flower = bloom.length > px.length * .12 ? spread(bloom) : { a: l, b: '#a5d66b' };
    return { a: flower.a, b: flower.b, leaf: l };
  }
  return spread(px);
}
