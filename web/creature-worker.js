// Mira una foto y dice qué hay en ella, dónde y de qué colores. Va en un proceso aparte para no frenar la animación.
import { KINDS, findSubject, palette } from './creature.js';

const at = f => new URL('./vision/' + f, import.meta.url).href;
const load = () => import('./vision/vision_bundle.js').then(({ ImageSegmenter }) => ImageSegmenter.createFromOptions({ wasmLoaderPath: at('vision_wasm_module_internal.js'), wasmBinaryPath: at('vision_wasm_module_internal.wasm') },
  { baseOptions: { modelAssetPath: at('deeplab_v3.tflite'), delegate: 'CPU' }, runningMode: 'IMAGE', outputCategoryMask: true, outputConfidenceMasks: false }));
let ready;
const model = () => ready ||= load().catch(e => { postMessage({ fail: String(e) }); throw e; });

onmessage = async ({ data: { id, url, hint } }) => {
  let out = null, cut;
  try {
    const seg = hint ? null : await model(), img = await createImageBitmap(await (await fetch(url)).blob()), k = Math.min(1, 512 / Math.max(img.width, img.height));
    const cv = new OffscreenCanvas(Math.round(img.width * k), Math.round(img.height * k)), g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, cv.width, cv.height); img.close();
    const data = g.getImageData(0, 0, cv.width, cv.height);
    let cat;
    if (hint) { // fotos de muestra: son dibujos y ya se sabe dónde está la figura
      const im = await createImageBitmap(await (await fetch(hint.mask)).blob()); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
      const a = g.getImageData(0, 0, cv.width, cv.height).data; cat = new Uint8Array(a.length / 4).map((_, i) => a[i * 4 + 3] > 128 ? KINDS.indexOf(hint.kind) : 0);
    } else { // el modelo espera un cuadrado: se rellena con gris en vez de deformar la foto
      const n = Math.max(cv.width, cv.height), sq = new OffscreenCanvas(n, n), q = sq.getContext('2d', { willReadFrequently: true });
      q.fillStyle = '#808080'; q.fillRect(0, 0, n, n); q.drawImage(cv, 0, 0);
      const r = seg.segment(q.getImageData(0, 0, n, n)), m = r.categoryMask;
      if (m.width === n && m.height === n) { const all = m.getAsUint8Array(); cat = new Uint8Array(cv.width * cv.height); for (let y = 0; y < cv.height; y++) cat.set(all.subarray(y * n, y * n + cv.width), y * cv.width); }
      r.close();
    }
    const s = cat && findSubject(cat, cv.width, cv.height);
    if (s) {
      out = { kind: s.kind, colors: palette(data.data, cv.width, s), box: s.box, w: cv.width, h: cv.height };
      for (let i = 0; i < s.mask.length; i++) if (!s.mask[i]) data.data[i * 4 + 3] = 0;
      g.putImageData(data, 0, 0); cut = cv.transferToImageBitmap(); // la figura recortada, para la animación
    }
  } catch (e) { console.warn('Sin figura:', String(e)); }
  postMessage({ id, out, cut }, cut ? [cut] : []);
};
