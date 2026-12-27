import * as E from './engine.js';
import { native, nativeTrash, canFolder, folder, demo, inspect, store } from './photos.js';
import { sprite, W } from './bosses.js';
import { scene, landOf, icon } from './scene.js';
import { family, index, link } from './similar.js';
import { beast, COLORS } from './beasts.js';
import { reveal, leap } from './reveal.js';
import * as music from './music.js';
import { crumble, sparks, shred, sfx, buzz, setMuted, calm } from './fx.js';
import * as hero from './hero.js';
import * as yumi from './announcer.js';
import { attack, claws, ATTACKS } from './attacks.js';

const $ = id => document.getElementById(id);
const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const num = n => Math.round(n).toLocaleString('es');
const mb = b => b >= 1e9 ? (b / 1e9).toLocaleString('es', { maximumFractionDigits: 1 }) + ' GB' : (b / 1e6).toLocaleString('es', { maximumFractionDigits: b < 1e7 ? 1 : 0 }) + ' MB';
const fotos = n => `${num(n)} ${n === 1 ? 'foto' : 'fotos'}`;

/* ---------- Estado ---------- */
const sample = native ? null : demo();
const sources = native ? { gallery: native, trash: nativeTrash } : sample;
let src, all = [], byId = new Map(), pool = [], run = null, cur = null, next = null;
let kept = new Set(), marked = new Set(), stats = {}, history = [], seen = new Map();
let halt = () => {}; // para el cálculo de parecidas
let doom = new Set(), revenge = null; // lo marcado en una revancha no pasa por la papelera
let cut = false, heat = 0, heatMax = 1, screen = 'home', cardEl = null, nextEl = null, busy = false;

const key = () => 'photoswipe.' + src.kind;
function load() {
  let s = {};
  try { s = JSON.parse(store.get(key())) || {}; } catch {}
  kept = new Set((s.kept || []).filter(id => byId.has(id)));
  marked = new Set((s.marked || []).filter(id => byId.has(id)));
  doom = new Set((s.doom || []).filter(id => marked.has(id))); revenge = s.revenge || null;
  stats = { best: 0, round: 0, freed: 0, gone: 0, ...s.stats };
  cut = !!s.playing && Date.now() - s.at < 6e5; // se cerró a media partida hace poco
  run = s.run?.mode && (!s.run.boss || E.foe(s.run)) ? s.run : null;
  if (run) { run.minion ||= 'perro'; run.hp ??= E.maxHearts(run); } // partidas de antes de los combates
  if (run) for (const id in run.ups) if (!E.UP[id]) delete run.ups[id]; // mejoras de versiones anteriores
}
function save() {
  store.set(key(), JSON.stringify({ kept: [...kept], marked: [...marked], doom: [...doom], revenge, stats, run, playing: /game|boss|shop/.test(screen), at: Date.now() }));
  store.set('photoswipe.last', src.trash ? 'trash' : 'gallery');
}
// 0: todo · 2: sin música · 1: silencio
let sound = +store.get('photoswipe.mute') || 0, groove = 0;

function show(id) {
  screen = id; $('toast').classList.remove('on');
  $('ann').classList.toggle('on', ['home', 'game', 'shop', 'over'].includes(id)); // en la presentación del jefe y al revisar no estorba
  document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== id; });
}
let toastT;
function toast(t, ms = 1500) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), ms); }
function again(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
function btn(text, fn, alt) { const b = el('button', 'big' + (alt ? ' alt' : ''), text); b.onclick = fn; return b; }

/* ---------- Inicio ---------- */
async function open(source) {
  toast('Reuniendo tus fotos…', 60000);
  try {
    src = source;
    all = await src.list();
    byId = new Map(all.map(p => [p.id, p]));
    load();
    halt(); halt = index(all, src.url, store, 'photoswipe.huellas.' + src.kind.replace(/[^a-z]/g, ''));
    toast(fotos(all.length), 900);
    return true;
  } catch (e) { console.error(e); toast('No se pudieron leer las fotos', 2500); return false; }
}
const pending = () => marked.size + (src.trash ? kept.size : 0); // decidido pero sin aplicar
const fresh = () => all.filter(p => !kept.has(p.id) && !marked.has(p.id));

async function countTrash() {
  const n = (src.trash ? all : await sources.trash.list().catch(() => [])).length;
  $('tabTrash').textContent = 'Papelera' + (n ? ` (${num(n)})` : '');
}

async function home() {
  show('home'); travel(src?.trash ? 'castillo' : 'aldea');
  const b = $('homeBtns'); b.replaceChildren();
  $('tabs').hidden = !src || src.kind === 'carpeta';
  $('tabGallery').ariaPressed = !src?.trash; $('tabTrash').ariaPressed = !!src?.trash;
  $('intro').textContent = src?.trash ? 'Aquí salen en grupos. Izquierda borra para siempre, derecha recupera. Toca una foto del grupo para salvarla.'
    : 'Las fotos salen una a una, y las parecidas, seguidas. Izquierda borra, derecha guarda.';
  const note = $('homeNote'); note.textContent = '';
  if (native) {
    const a = native.access();
    if (a === 'none') {
      b.append(btn('Dar acceso a mis fotos', async () => { await native.ask(); start(); }));
      note.textContent = 'La app no tiene permiso de Internet: las fotos no salen del móvil.';
      return;
    }
    if (a === 'partial') {
      const more = el('button', 'ghost', 'Dar acceso a más fotos');
      more.onclick = async () => { await native.ask(); start(); };
      b.append(more);
    }
  }
  if (src) {
    if (src.kind !== 'carpeta') countTrash();
    const left = fresh().length;
    if (left) b.prepend(btn(run ? `Seguir en la ronda ${run.round}` : 'Jugar', () => run ? resume() : begin()));
    if (pending()) b.append(btn(reviewText(), review, true));
    if (revenge && !run) b.append(rematchButton());
    if (!left && kept.size && !src.trash) b.append(btn('Repasar las guardadas', () => { kept.clear(); run = null; save(); begin(); }, true));
    note.textContent = !all.length ? (src.trash ? 'La papelera está vacía.' : 'No hay fotos aquí.') : !left ? 'Ya has pasado por todas las fotos.' :
      (src.trash ? `Hay ${fotos(left)} en la papelera.` : `Quedan ${fotos(left)} por ver.`) + (stats.best ? ` Récord: ${num(stats.best)} puntos.` : '') + (stats.freed ? ` Liberado: ${mb(stats.freed)}.` : '');
  }
  if (src?.demo) note.append(el('br'), 'Estas fotos son de muestra. Las de verdad se borran desde la app de Android.');
  if (canFolder) {
    const f = el('button', 'ghost', 'Abrir una carpeta de este equipo');
    f.onclick = async () => { try { if (await open(await folder())) home(); } catch (e) { if (e.name !== 'AbortError') toast('No se pudo abrir la carpeta', 2500); } };
    b.append(f);
  }
}
const reviewText = () => src.trash ? `Revisar ${num(pending())} decididas` : `Revisar ${num(marked.size)} para borrar`;
// Android puede reiniciar la app mientras pregunta por el permiso: al volver se comprueba otra vez.
window.woke = () => { if (native && !src && native.access() !== 'none') start(true); };

let greeted = false;
async function start(first) {
  if (!greeted) { greeted = true; setTimeout(() => screen === 'home' && yumi.say('hola'), 700); }
  if (native && native.access() === 'none') return home();
  if (await open((src ? src.trash : store.get('photoswipe.last') === 'trash') ? sources.trash : sources.gallery)) {
    if (!first || !cut || !run) return home();
    toast('Seguimos donde estabas', 1500); resume(); // Android cerró la app a media partida
  }
}
// El paisaje de fondo cambia cada 3 rondas: aldea, bosque, castillo.
let land = '';
function travel(to, force) {
  if (to === land && !force) return;
  land = to; scene($('sky'), land, innerWidth > 700 ? 6 : 5);
}
addEventListener('resize', () => { if (land) travel(land, true); });

/* ---------- Partida ---------- */
function begin() {
  revenge = null;
  run = E.newRun((Math.random() * 2 ** 31) | 0, src.trash ? 'papelera' : 'galeria');
  resume();
}
// Revancha: el mismo jefe con las mismas fotos en el mismo orden. A cambio, lo que se borre
// desde ese momento hasta el siguiente jefe no va a la papelera.
function rematch() {
  yumi.say('revancha');
  const v = revenge; revenge = null;
  run = JSON.parse(v.run); run.permanent = true;
  history = []; cur = next = nextEl = null;
  const first = v.ids.map(id => byId.get(id)).filter(Boolean), again = new Set(v.ids);
  first.forEach(p => { marked.delete(p.id); kept.delete(p.id); doom.delete(p.id); });
  pool = [...first, ...E.shuffle({ rs: run.seed }, fresh().filter(p => !again.has(p.id)))];
  $('keep').ariaLabel = src.trash ? 'Recuperar' : 'Guardar';
  enter();
}
function rematchButton() {
  let sure = false;
  const boss = E.BOSSES[JSON.parse(revenge.run).boss].name;
  const b = btn(`Revancha contra ${boss}`, () => {
    if (sure) return rematch();
    sure = true; b.textContent = 'Sí, sin papelera hasta otro jefe';
    toast('Mismas fotos y mismo orden. Hasta el siguiente jefe, lo que borres no irá a la papelera: no se podrá recuperar.', 6000);
  }, true);
  return b;
}
function resume() {
  history = []; cur = next = nextEl = null;
  pool = E.shuffle({ rs: run.seed }, fresh());
  $('keep').ariaLabel = src.trash ? 'Recuperar' : 'Guardar';
  if (run.phase === 'shop') return shop();
  if (run.boss === 'foto' && E.roundOver(run)) E.endAmbush(run);
  if (E.roundOver(run)) return finish(false);
  enter();
}
function enter() {
  if (run.boss && run.boss !== 'foto' && !run.done) return meet();
  show('game'); save(); deal(); intro();
}
const art = r => r.boss === 'foto' ? beast(r.wild) : r.boss ? sprite(r.boss) : beast({ kind: r.minion, colors: COLORS[r.minion] });
// El monstruo, todo lo grande que quepa sin quitarle sitio a la foto.
const size = () => $('game').style.setProperty('--fz', `${Math.max(3, Math.floor(Math.min((innerWidth - 24) / 48, innerHeight * .24 / 36)))}px`);
addEventListener('resize', size);
const paint = (node, id) => { const a = id === 'enemy' ? art(run) : sprite(id); node.style.backgroundImage = `url(${a.url})`; node.classList.toggle('beast', !!a.n); };
// Algunos jefes estorban la vista. Con el dedo sobre la foto siempre se ve limpia.
const HEXES = {
  arana: 'Sus telarañas tapan las esquinas de la foto.', espectro: 'Su niebla difumina la foto a ratos.',
  bruja: 'Su hechizo tiñe la foto de verde.', bufon: 'Hace bailar la foto.',
  nigromante: 'Cubre la foto de sombras.', gargola: 'Vuelve gris la foto, como piedra.',
};
function hex() { $('deck').dataset.hex = run && HEXES[run.boss] ? run.boss : ''; }
function meet() { // presentación del jefe, con el reloj parado
  const f = E.BOSSES[run.boss];
  show('boss');
  travel(landOf(run.round));
  // El orden de las fotos antes de empezar, por si hay revancha.
  revenge = { run: JSON.stringify(run), ids: pool.slice(0, 200).map(p => p.id) };
  save();
  paint($('bossSprite'), run.boss);
  $('bossName').textContent = f.name; $('bossRule').textContent = `${f.d}${HEXES[run.boss] ? `\n${HEXES[run.boss]} Deja el dedo encima para verla limpia.` : ''}\nVida ${num(run.target)}, ${run.cards} cartas`;
  sfx.roar(); buzz(70);
}
$('fight').onclick = () => { show('game'); save(); deal(); intro(); };
let swings = 0;
function hitEnemy(r, del, photo) {
  const foe = $('foe'), f = foe.getBoundingClientRect(), slain = E.won(run), wild = run.boss === 'foto', cells = art(run).cells;
  // Los ataques van rotando; el golpe de racha y el crítico traen el rayo. Lanzar la foto, solo al borrar.
  const turn = ATTACKS.filter(k => k !== 'rayo' && (del && photo || k !== 'foto'));
  const kind = r.crit || r.combo ? 'rayo' : turn[swings++ % turn.length];
  attack(kind, { hero: $('me'), foe, photo }, () => {
    if (screen !== 'game') return;
    foe.classList.remove('strike', 'hurt', 'block');
    if (slain && wild) { again(foe, 'yield'); sfx.slay(); buzz(60); }
    else if (slain) { crumble(f, cells, W); foe.classList.add('dead'); sfx.slay(); buzz(120); again($('table'), 'shake'); banner(run.boss ? '¡Jefe derrotado!' : '¡Victoria!'); flash('gold'); yumi.say(run.boss ? 'jefeKO' : 'victoria'); }
    else if (r.block) { again(foe, 'block'); sfx.clank(); }
    else { again(foe, 'hurt'); sfx.hit(); if (r.crit || r.combo) { again($('table'), 'shake'); flash('white'); buzz(60); } }
    const n = el('div', 'dmg' + (r.crit || r.combo ? ' huge' : r.quick ? ' quick' : ''), r.miss ? '¡Parado!' : `-${num(r.pts)}`);
    n.style.left = `${f.left + f.width / 2}px`; n.style.top = `${f.top + f.height * .25}px`; document.body.append(n); setTimeout(() => n.remove(), 900);
    // Momentos tensos: el enemigo está a punto de caer, o se acaban las cartas.
    const left = run.cards - run.done, life = 1 - run.score / run.target;
    if (!slain && life <= .25 && life + r.pts / run.target > .25) yumi.say('remate');
    else if (!slain && left === 3 && life > .25) yumi.say('cartas');
    if (r.revived) { toast('¡Se ha vuelto a levantar!', 1300); sfx.roar(); }
    else if (r.healed) toast(`Recupera ${num(r.healed)} de vida`, 900);
  });
}
function intro() {
  if (run) travel(landOf(run.round));
  if (screen !== 'game') return; // sin fotos, deal() ya ha terminado la partida
  $('roundName').textContent = `Ronda ${run.round}${run.fury ? ` · Furia ${run.fury}` : ''}${run.permanent ? ' · sin papelera' : ''}`;
  size(); $('me').className = 'sprite'; hero.play($('me'));
  $('foe').className = 'sprite arrive'; paint($('foe'), 'enemy'); $('foeName').textContent = E.foe(run).name.replace(/^(El|La) /, '');
  missed = 0; arm(); hud();
  if (!run.boss) { sfx.roar(); yumi.say('ronda'); }
  else if (run.boss !== 'foto' && !run.done) yumi.say('jefe');
  heat += 1.6; // la entrada no cuenta para el ataque
}
function banner(text) { document.querySelector('.banner')?.remove(); const n = el('div', 'banner', text); $('table').append(n); setTimeout(() => n.remove(), 1100); }
function flash(color) { const n = $('flash'); n.dataset.c = color; again(n, 'on'); }

// El enemigo ha cargado su golpe.
let missed = 0, shownAt = 0; // dos golpes sin decidir nada: pausa.
function strikeBack() {
  const c = E.attack(run), foe = $('foe'); arm(); save();
  foe.classList.remove('windup', 'hurt', 'block', 'arrive'); again(foe, 'strike'); sfx.roar();
  claws(foe, cardEl, c === 'shield');
  const mine = run;
  setTimeout(() => {
    if (screen !== 'game' || run !== mine) return;
    hud();
    if (c === 'shield') { hero.play($('me'), 'escudo', 420); sfx.clank(); banner('¡Escudo!'); return; }
    hero.play($('me'), 'dano', 420); yumi.say(run.hp === 1 ? 'peligro' : 'golpe'); again($('table'), 'shake'); flash('red'); sfx.cool(); buzz(150);
    banner(c === 'heal' ? '¡Le crece otra cabeza!' : '¡Te han dado!');
    if (E.dead(run)) { busy = true; setTimeout(() => { busy = false; finish(false); }, 900); }
  }, 260);
  if (++missed >= 2) { paused = true; toast('En pausa. Decide una foto para seguir', 4000); }
}
let paused = false;
function giveBack() { pool.unshift(...(cur || []), ...(next || [])); cur = next = null; }

const take = sheet => E.draw(run, pool, sheet, p => link(p, all));

function deal() {
  const ready = nextEl; // ya tiene las imágenes cargadas
  document.querySelectorAll('#deck .card:not(.fly)').forEach(c => { if (c !== ready) c.remove(); });
  cur ||= take();
  if (!cur) return finish(true);
  if (!next && run.done + 1 < run.cards) next = take();
  nextEl = next && build(next, true);
  if (ready && ready.photos === cur) {
    cardEl = ready; cardEl.classList.replace('next', 'back');
    const old = cardEl.querySelector('.strip');
    if (old) { old.remove(); strip(cardEl, cur[0]); }
  }
  else { ready?.remove(); cardEl = build(cur); $('deck').prepend(cardEl); }
  if (nextEl) $('deck').prepend(nextEl);
  shownAt = performance.now(); hex(); hud(); scout();
}
function arm() { heatMax = heat = E.windowFor(run); }

function build(photos, behind) {
  const c = el('div', 'card' + (behind ? ' next' : '')), n = photos.length;
  c.photos = photos; c.saved = new Set();
  const cols = n === 1 ? 1 : n <= 4 ? 2 : 3;
  c.style.gridTemplateColumns = `repeat(${n === 2 ? 1 : cols},minmax(0,1fr))`;
  c.style.gridAutoRows = 'minmax(0,1fr)';
  photos.forEach((p, i) => {
    const t = el('div', 'tile'), im = el('img'); im.alt = '';
    if (n === 3 && i === 0) t.style.gridColumn = '1/-1';
    if (n > 3 && i === n - 1 && n % cols) t.style.gridColumn = `span ${cols - (n % cols) + 1}`;
    im.onload = () => { im.classList.add('on'); if (E.lv(run, 'lens')) { try { const s = inspect(im, p.id, seen); if (s) t.append(el('div', 'tag', s)); } catch {} } };
    im.onerror = () => { im.remove(); t.append(el('div', 'tag', 'No se puede mostrar')); };
    src.url(p, n > 1 ? 720 : 1080).then(u => { im.src = u; }, () => im.onerror());
    t.append(im); c.append(t);
  });
  if (n === 1 && !src.trash) strip(c, photos[0]);
  const cap = el('div', 'cap');
  cap.append(el('span', '', n > 1 ? `${n} fotos. Toca para salvar` : new Date(photos[0].date).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })),
    el('span', '', mb(photos.reduce((s, p) => s + p.size, 0))));
  c.append(cap, el('div', 'stamp d', run.permanent ? 'Para siempre' : 'Borrar'), el('div', 'stamp k', src.trash ? 'Recuperar' : 'Guardar'));
  c.querySelectorAll('.stamp').forEach(s => { s.ariaHidden = 'true'; }); // ya están los botones
  drag(c);
  return c;
}

// Tira con las parecidas: se ven juntas, pero solo se decide la grande. Mantener pulsada una la enseña en grande.
function strip(c, p) {
  const fam = family(p, all);
  if (fam.length < 2) return;
  const s = el('div', 'strip'), big = c.querySelector('.tile');
  c.style.gridTemplateRows = 'minmax(0,1fr) auto';
  s.append(el('span', '', `Parecidas ${fam.indexOf(p) + 1} de ${fam.length}`));
  const row = el('div'); s.append(row);
  for (const q of fam) {
    const b = el('button', q === p ? 'now' : marked.has(q.id) ? 'gone' : kept.has(q.id) ? 'stay' : ''), im = el('img');
    b.ariaLabel = q === p ? 'La que estás decidiendo' : marked.has(q.id) ? 'Parecida, para borrar' : kept.has(q.id) ? 'Parecida, guardada' : 'Parecida, sin decidir';
    im.alt = ''; src.url(q, 160).then(u => { im.src = u; }, () => {}); b.append(im); row.append(b);
    if (q === p) continue;
    let peek;
    const end = () => { peek?.remove(); peek = null; };
    b.onpointerdown = e => {
      e.stopPropagation(); end();
      peek = el('div', 'peek'); const g = el('img'); g.alt = ''; peek.append(g, el('div', 'tag', 'Comparando')); big.append(peek);
      src.url(q, 1080).then(u => { g.src = u; }, () => {});
      try { b.setPointerCapture(e.pointerId); } catch {}
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = end;
  }
  c.append(s);
  requestAnimationFrame(() => { const w = row.querySelector('.now'); if (w) row.scrollLeft = w.offsetLeft - row.clientWidth / 2; });
}

function pose(c, x, y) {
  c.x = x;
  c.style.transform = `translate(${x}px,${y}px) rotate(${x / 18}deg)`;
  const k = Math.min(Math.abs(x) / 90, 1);
  c.querySelector('.stamp.d').style.opacity = x < 0 ? k : 0;
  c.querySelector('.stamp.k').style.opacity = x > 0 ? k : 0;
}
function drag(c) {
  let s = null;
  c.onpointerdown = e => {
    if (c !== cardEl || busy || s) return;
    s = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, tile: e.target.closest('.tile') };
    paused = false; missed = 0; c.classList.add('holding');
    c.classList.remove('back');
    try { c.setPointerCapture(e.pointerId); } catch {}
  };
  c.onpointermove = e => { if (s?.id === e.pointerId) pose(c, e.clientX - s.x, (e.clientY - s.y) * .6); };
  c.onpointerup = e => {
    if (s?.id !== e.pointerId) return;
    c.classList.remove('holding');
    const dx = e.clientX - s.x, dy = e.clientY - s.y, dt = e.timeStamp - s.t, tile = s.tile; s = null;
    if (c !== cardEl) return;
    if (Math.hypot(dx, dy) < 9) { pose(c, 0, 0); if (tile) tap(c, tile); return; }
    const flick = Math.abs(dx) > 40 && Math.abs(dx) / Math.max(dt, 1) > .55 && Math.abs(dx) > Math.abs(dy);
    if (Math.abs(dx) > Math.min(110, c.offsetWidth * .3) || flick) return decide(dx < 0);
    c.classList.add('back'); pose(c, 0, 0);
  };
  c.onpointercancel = e => { if (s?.id === e.pointerId) { s = null; c.classList.remove('holding'); c.classList.add('back'); pose(c, 0, 0); } };
}
function tap(c, tile) {
  if (c.photos.length === 1) return tile.classList.toggle('fit');
  const p = c.photos[[...c.querySelectorAll('.tile')].indexOf(tile)];
  c.saved.has(p.id) ? c.saved.delete(p.id) : c.saved.add(p.id);
  tile.classList.toggle('saved'); buzz(8);
}

function decide(del) {
  if (screen !== 'game' || busy || !cur) return;
  const c = cardEl, gone = del ? cur.filter(p => !c.saved.has(p.id)) : [], stay = cur.filter(p => !gone.includes(p));
  const prey = E.canAmbush(run) && gone.find(p => preys.get(p.id));
  history.push({ run: JSON.stringify(run), photos: cur });
  const thrown = del ? c.querySelector('.tile img')?.src : null;
  gone.forEach(p => { marked.add(p.id); if (run.permanent) doom.add(p.id); }); stay.forEach(p => kept.add(p.id));
  const r = E.play(run, cur, gone, performance.now() - shownAt < E.quickFor(cur.length) * 1000, groove = music.onBeat() ? groove + 1 : 0), x = c.x || (del ? -40 : 40), b = $('deck').getBoundingClientRect(), hot = r.crit || r.echo, fought = run.boss;
  if (prey && !E.roundOver(run) && (next || pool.length)) return spring(c, prey);

  c.classList.add('fly');
  if (del && !calm) { shred(c, x, x / 18 * Math.PI / 180); c.remove(); if (gone.length > 1 || hot) again($('table'), 'shake'); }
  else { c.style.transform = `translate(${del ? -130 : 130}%,-8%) rotate(${del ? -24 : 24}deg)`; c.style.opacity = 0; setTimeout(() => c.remove(), 330); }
  sparks(b.left + b.width / 2 + x, b.top + b.height / 2, Math.min(10 + run.streak * 2 + (hot ? 40 : 0), 80), del ? ['#ffd23f', '#ff6a5a', '#fff6ec'] : ['#7be0c3', '#fff6ec', '#ffd23f'], hot ? 1.5 : 1);
  sfx[del ? 'del' : 'keep'](run.streak); if (r.crit) sfx.crit();
  buzz(hot ? 45 : 14);
  missed = 0; paused = false;
  hitEnemy(r, del, thrown);
  if (r.combo) { banner(`¡Golpe de racha ×${run.streak}!`); yumi.say(run.streak >= 10 ? 'grande' : 'combo'); }
  else if (r.quick) yumi.say('rapido');
  if (groove >= 2) { $('beat').dataset.n = `¡Al compás! ×${groove}`; again($('beat'), 'hit'); }
  again($('multText'), 'bump');

  cur = next; next = null; save();
  if (run.boss === 'foto' && (E.roundOver(run) || (!cur && !pool.length))) {
    hud(); busy = true;
    setTimeout(() => {
      busy = false; if (screen !== 'game') return;
      const w = E.foe(run).name, { beaten, prize } = E.endAmbush(run);
      history = []; save(); hud(); intro();
      toast(beaten ? `${w} se rinde y vuelve a su foto. +${num(prize)} puntos` : `${w} se escapa. Sigue la ronda`, 1900);
      if (beaten) sfx.win();
      if (E.roundOver(run) || (!cur && !pool.length)) finish(!E.roundOver(run)); else { deal(); heat += 1.9; }
    }, 1000);
  } else if (E.roundOver(run) || (!cur && !pool.length)) { hud(); busy = true; setTimeout(() => { busy = false; finish(!E.roundOver(run)); }, run.boss ? 1400 : 750); }
  else deal();
}

/* ---------- Rivales que salen de las fotos ---------- */
const preys = new Map(); // id de foto → su figura, o null si no tiene
let eye2, tries = 0;
function scout() { // mira en segundo plano la carta actual y la siguiente
  if (!E.canAmbush(run)) { if (eye2) { eye2.terminate(); eye2 = null; } return; } // libera la memoria del reconocedor
  if (tries < 0) return;
  if (!eye2) {
    // Si el móvil no puede con el reconocedor y la app se cae al cargarlo, a la tercera se deja de intentar.
    tries = +store.get('photoswipe.vista') || 0;
    if (tries >= 3) { tries = -1; return; }
    store.set('photoswipe.vista', String(tries + 1));
    try { eye2 = new Worker(new URL('creature-worker.js', import.meta.url), { type: 'module' }); } catch { tries = -1; return; }
    eye2.onerror = () => { eye2?.terminate(); eye2 = null; tries = -1; };
    eye2.onmessage = ({ data }) => {
      if (data.fail) { console.warn('Reconocedor:', data.fail); return eye2.onerror(); }
      if (data.ready) return;
      if (tries >= 0) store.set('photoswipe.vista', '0');
      preys.set(data.id, data.out && { ...data.out, cut: data.cut });
    };
  }
  for (const p of [...cur, ...(next || [])]) if (!preys.has(p.id)) {
    if (preys.size > 60) preys.delete(preys.keys().next().value);
    preys.set(p.id, null);
    look(eye2, p);
  }
}
async function look(w, p) {
  try {
    const hint = src.figure && await src.figure(p);
    if (src.figure && !hint) return;
    w.postMessage({ id: p.id, url: new URL(await src.url(p, 512), location.href).href, hint });
  } catch { /* sin figura */ }
}
// La foto se ilumina, se escanea, y la figura salta de ella a la zona de batalla.
async function spring(c, photo) {
  const prey = preys.get(photo.id), tile = c.querySelectorAll('.tile')[c.photos.indexOf(photo)], mine = run;
  E.ambush(run, { kind: prey.kind, colors: prey.colors });
  cur = next; next = null; busy = true; save();
  c.classList.add('back'); pose(c, 0, 0); buzz(20);
  await new Promise(r => setTimeout(r, 160));
  const ok = () => screen === 'game' && run === mine;
  const from = calm ? null : await reveal(tile, prey, ok);
  if (ok()) {
    shred(c, 0, 0); c.remove(); hud();
    const foe = $('foe'); foe.className = 'sprite dead'; paint(foe, 'enemy');
    $('foeName').textContent = E.foe(run).name;
    sfx.roar(); buzz(70);
    if (from) await leap(art(run).url, from, foe.getBoundingClientRect());
    foe.classList.remove('dead'); again(foe, 'strike');
  }
  busy = false; c.remove();
  if (!ok()) return;
  again($('table'), 'shake'); deal(); arm(); heat += 2.6;
  toast(`¡${E.foe(run).name}! ${E.foe(run).d}`, 2200); yumi.say('emboscada');
}

function undo() {
  if (screen !== 'game' || busy || !history.length) return;
  const h = history.pop();
  giveBack();
  const hp = run.hp;
  run = JSON.parse(h.run); cur = h.photos; run.hp = Math.min(run.hp, hp); // deshacer no devuelve corazones
  cur.forEach(p => { marked.delete(p.id); kept.delete(p.id); doom.delete(p.id); });
  save(); deal();
}
function bomb() {
  if (screen !== 'game' || busy || !E.bombReady(run)) return;
  giveBack(); run.charge = 0;
  cur = take(true); history = []; save();
  sfx.pick(); buzz(30); again($('table'), 'shake'); deal();
}

function hud() {
  const life = Math.max(run.target - run.score, 0), max = E.maxHearts(run);
  $('life').firstElementChild.style.transform = `scaleX(${life / run.target})`;
  $('foeText').textContent = `Vida ${num(life)} de ${num(run.target)}`;
  $('hearts').setAttribute('aria-label', `${run.hp} de ${max} corazones`);
  $('hearts').innerHTML = Array.from({ length: max }, (_, i) => `<span class="${i < run.hp ? '' : 'gone'}">${icon('heart')}</span>`).join('');
  const left = Math.max(run.cards - run.done, 0);
  $('cardsLeft').textContent = `${left === 1 ? 'Queda 1 carta' : `Quedan ${left} cartas`}`;
  $('marked').textContent = marked.size ? `${num(marked.size)} para borrar, ${mb([...marked].reduce((s, id) => s + byId.get(id).size, 0))}` : 'Nada para borrar';
  $('multText').textContent = '×' + E.mult(run).toLocaleString('es', { maximumFractionDigits: 2 });
  $('streakText').textContent = `Racha ${run.streak}`;
  $('undo').disabled = !history.length;
  const bm = $('bomb'), lvl = E.lv(run, 'bomb'); bm.hidden = !lvl;
  if (lvl) { const ok = E.bombReady(run); bm.disabled = !ok; bm.classList.toggle('ready', ok); bm.innerHTML = icon('bomb') + (ok ? '' : `<span>${E.bombEvery(run) - run.charge}</span>`); }
}

let last = 0;
function loop(t) {
  const dt = Math.min((t - last) / 1000, .1); last = t;
  if (screen === 'game' && cur && !busy && run?.hp > 0) {
    if (!paused) {
      heat -= dt;
      if (heat <= 0) strikeBack();
    }
    const f = Math.max(0, Math.min(1 - heat / heatMax, 1)); // se llena: viene el golpe
    $('heat').style.transform = `scaleX(${f})`; $('heat').classList.toggle('low', f > .7);
    if (f > .75 && !$('foe').classList.contains('windup')) yumi.say('lento');
    $('foe').classList.toggle('windup', f > .75);
  }
  // La música solo suena en combate; el compás se ve entre la foto y los botones.
  const fighting = screen === 'game' && run?.hp > 0;
  const style = sound !== 0 ? null : fighting ? (run.boss ? 'night' : 'rave') : screen === 'shop' ? 'shop' : null;
  music.play(style, { tense: fighting && (run.hp === 1 || run.score > run.target * .75), round: run?.round || 0 });
  const p = fighting ? music.phase() : null;
  $('beat').classList.toggle('off', p === null);
  if (p !== null) { // solo se mueve con transform y opacidad: no recoloca la pantalla en cada fotograma
    const [a, b, mid] = $('beat').children, x = p * $('beat').clientWidth / 2;
    a.style.transform = `translateX(${x}px)`; b.style.transform = `translateX(${-x}px)`;
    mid.style.opacity = .25 + .75 * Math.max(0, 1 - Math.min(p, 1 - p) * 5);
  }
  requestAnimationFrame(loop);
}

/* ---------- Fin de ronda ---------- */
function finish(empty) {
  giveBack(); history = [];
  stats.best = Math.max(stats.best, run.total); stats.round = Math.max(stats.round, run.round);
  if (empty || !E.won(run)) return over(empty);
  if (run.boss) revenge = null; // jefe vencido: ya no hay revancha
  sfx.win(); buzz(60); sparks(innerWidth / 2, innerHeight * .3, 90, ['#ffd23f', '#fff6ec', '#7be0c3'], 1.6);
  if (run.boss) run.rerolls++;
  if (!E.merchant(run)) return nextRound();
  run.phase = 'shop'; run.offer = E.offer(run); save(); shop();
}
function shop() {
  if (!run.offer.length) return nextRound();
  show('shop'); travel(landOf(run.round)); yumi.say('tienda');
  $('shopTitle').textContent = run.boss ? `${E.BOSSES[run.boss].name} ha caído` : `Ronda ${run.round} superada`;
  $('shopSub').textContent = `Te quedan ${run.hp} corazones. El mercader te ofrece una reliquia.`;
  $('offers').replaceChildren(...run.offer.map(id => {
    const u = E.UP[id], b = el('button', 'offer ' + u.r), i = el('div', 'ic'); i.innerHTML = icon(id);
    const l = E.lv(run, id);
    b.append(i, el('b', '', u.name), el('span', '', u.d), el('small', '', E.RARITY[u.r].name + (u.max > 1 ? `, nivel ${l + 1} de ${u.max}` : '')));
    b.onclick = () => { E.buy(run, id); sfx.pick(); buzz(25); nextRound(); };
    return b;
  }));
  $('reroll').textContent = `Cambiar las tres (${run.rerolls})`; $('reroll').disabled = !run.rerolls;
  $('owned').replaceChildren(...Object.entries(run.ups).map(([id, l]) => { const s = el('span'); s.innerHTML = icon(id); s.append(E.UP[id].name + (l > 1 ? ` ${l}` : '')); return s; }));
}
function nextRound() {
  const before = run.fury || 0;
  delete run.offer; E.startRound(run); save(); enter();
  if (run.fury > before) toast(`¡Los enemigos se enfurecen! Furia ${run.fury}`, 2000);
}

function over(empty) {
  const r = run; run = null; if (empty || !E.BOSSES[r.boss]) revenge = null; save(); show('over');
  if (empty) { sfx.win(); sparks(innerWidth / 2, innerHeight * .3, 120, ['#ffd23f', '#fff6ec', '#7be0c3'], 1.8); } else { sfx.lose(); buzz(80); }
  if (!empty) yumi.say('derrota');
  $('overTitle').textContent = empty ? (src.trash ? 'Papelera al día' : 'Galería al día') : E.BOSSES[r.boss] ? E.BOSSES[r.boss].win : `Hasta la ronda ${r.round}`;
  $('victor').hidden = empty || !E.BOSSES[r.boss]; if (!$('victor').hidden) paint($('victor'), r.boss);
  $('overSub').textContent = empty ? 'No queda ninguna foto por ver.' : `Ronda ${r.round}: ${E.dead(r) ? 'te has quedado sin corazones' : `al enemigo le quedaban ${num(r.target - r.score)} de vida`}. Pierdes las reliquias, pero la limpieza cuenta.`;
  $('overStats').replaceChildren(...[['Puntos', num(r.total) + (r.total >= stats.best && r.total ? ' ★' : '')], ['Mejor racha', r.bestStreak], ['Para borrar', num(r.deleted)], ['Ocupan', mb(r.bytes)]].map(([a, b]) => { const d = el('div'); d.append(el('dt', '', a), el('dd', '', b)); return d; }));
  $('overBtns').replaceChildren(...[
    pending() && btn(reviewText(), review),
    revenge && rematchButton(),
    fresh().length && btn('Otra partida', begin, !!pending() || !!revenge),
  ].filter(Boolean));
  const h = el('button', 'ghost', 'Inicio'); h.onclick = home; $('overBtns').append(h);
}

/* ---------- Revisión: nada se borra sin pasar por aquí ---------- */
let safe = new Set(), sure = false, eye;
function review() {
  show('review'); safe = new Set(); sure = false; eye?.disconnect();
  eye = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    eye.unobserve(e.target);
    src.url(e.target.p, 300).then(u => { e.target.firstChild.src = u; }, () => {});
  }), { root: $('review'), rootMargin: '300px' });
  $('grid').replaceChildren(...[...marked].map(id => {
    const p = byId.get(id), b = el('button'), im = el('img'); im.alt = p.name || ''; b.p = p; b.append(im);
    b.onclick = () => { safe.has(id) ? safe.delete(id) : safe.add(id); b.classList.toggle('safe', safe.has(id)); b.ariaPressed = safe.has(id); sure = false; dock(); };
    if (doom.has(id)) b.className = 'doom';
    eye.observe(b); return b;
  }));
  dock();
}
const back = () => kept.size + safe.size;
const doomed = () => [...marked].filter(id => !safe.has(id)).map(id => byId.get(id));
const forGood = d => src.forever ? d : d.filter(p => doom.has(p.id)); // lo que no se podrá recuperar
function dock() {
  const d = doomed();
  const gone = forGood(d).length;
  $('commit').disabled = false;
  $('commit').textContent = !d.length ? (src.trash ? `Recuperar ${fotos(back())}` : 'Salvarlas todas') : sure ? 'Sí, borrar para siempre' : `Borrar ${fotos(d.length)}${src.forever ? ' para siempre' : ''} (${mb(d.reduce((s, p) => s + p.size, 0))})`;
  $('reviewNote').textContent = (src.trash ? (d.length ? 'Lo que borres aquí no se puede recuperar. ' : '') + (back() ? `${fotos(back())} ${back() === 1 ? 'vuelve' : 'vuelven'} a la galería.` : '')
    : src.kind === 'carpeta' ? 'Se borran del disco para siempre, sin papelera.' : gone ? `${fotos(gone)} de la revancha (en rojo) se ${gone === 1 ? 'borra' : 'borran'} para siempre.${d.length > gone ? ' El resto va a la papelera.' : ''}` : 'Van a la papelera, donde puedes recuperarlas durante 30 días.') + (src.demo ? ' Son fotos de muestra.' : '');
}
$('commit').onclick = async () => {
  const d = doomed();
  const hard = forGood(d);
  if (hard.length && !sure) { sure = true; return dock(); }
  $('commit').disabled = true;
  // Android pide confirmación por separado para borrar del todo y para mandar a la papelera.
  let done = [];
  if (src.forever) done = d.length ? await src.remove(d) : [];
  else {
    const soft = d.filter(p => !doom.has(p.id));
    if (hard.length) done = await src.erase(hard);
    if (soft.length && (!hard.length || done.length)) done = done.concat(await src.remove(soft));
  }
  // Solo se salvan las rescatadas si se ha seguido adelante.
  if (d.length && !done.length) { toast('No se ha borrado nada', 2000); return dock(); }
  safe.forEach(id => { marked.delete(id); doom.delete(id); kept.add(id); });
  forget(done);
  const freed = done.reduce((s, p) => s + p.size, 0);
  if (!src.demo) stats.freed += forGood(done).reduce((s, p) => s + p.size, 0); // en la galería solo cambia de sitio
  stats.gone += done.length; save();
  let saved = [];
  if (src.trash && kept.size) { saved = await src.restore([...kept].map(id => byId.get(id))); forget(saved); keepInGallery(saved); save(); }
  if (done.length) { sfx.win(); buzz(90); sparks(innerWidth / 2, innerHeight * .4, 140, ['#ffd23f', '#fff6ec', '#ff6a5a'], 2); toast(src.forever || hard.length ? `${fotos(done.length)} fuera. ${mb(freed)} menos` : `${fotos(done.length)} a la papelera`, 2600); }
  else if (saved.length) { sfx.pick(); toast(`${fotos(saved.length)} de vuelta en la galería`, 2200); }
  pending() ? review() : home();
};
function forget(photos) {
  const ids = new Set(photos.map(p => p.id));
  ids.forEach(id => { marked.delete(id); kept.delete(id); doom.delete(id); byId.delete(id); });
  all = all.filter(p => !ids.has(p.id));
}
// Lo recuperado cuenta como guardado: la galería no vuelve a preguntar por ello.
function keepInGallery(photos) {
  const k = 'photoswipe.' + sources.gallery.kind;
  try { const s = JSON.parse(store.get(k)) || {}; s.kept = [...new Set([...(s.kept || []), ...photos.map(p => p.id)])]; store.set(k, JSON.stringify(s)); } catch {}
}

/* ---------- Controles ---------- */
$('undo').innerHTML = icon('undo'); $('del').innerHTML = icon('trash'); $('keep').innerHTML = icon('heart');
function paintMute() { const off = sound === 1; setMuted(off); yumi.setVoice(off); $('mute').innerHTML = icon(off ? 'mute' : 'sound'); $('mute').ariaPressed = off; }
$('mute').onclick = () => {
  sound = { 0: 2, 2: 1, 1: 0 }[sound]; store.set('photoswipe.mute', String(sound)); paintMute();
  toast(['Música, voz y efectos', 'Silencio', 'Sin música'][sound]);
};
$('del').onclick = () => decide(true); $('keep').onclick = () => decide(false);
$('undo').onclick = undo; $('bomb').onclick = bomb;
$('tabGallery').onclick = async () => { if (await open(sources.gallery)) home(); };
$('tabTrash').onclick = async () => { if (await open(sources.trash)) home(); };
$('reroll').onclick = () => { if (run.rerolls) { run.rerolls--; run.offer = E.offer(run); save(); sfx.pick(); shop(); } };
const leave = () => { if (busy) return; giveBack(); show('home'); save(); home(); };
$('menu').onclick = $('reviewBack').onclick = leave;
window.goBack = () => { if (screen === 'home') return false; leave(); return true; }; // botón Atrás de Android
addEventListener('keydown', e => {
  if (screen !== 'game' || e.ctrlKey || e.metaKey || e.altKey) return;
  const f = { ArrowLeft: () => decide(true), ArrowRight: () => decide(false), z: undo, b: bomb }[e.key];
  if (f && !e.repeat) { e.preventDefault(); f(); }
});
window.debug = { get run() { return run; }, get marked() { return marked; }, get kept() { return kept; } };

paint($('hero'), 'cronista'); paint($('menace'), 'dragon'); paint($('merchant'), 'mercader');
paintMute(); start(true); requestAnimationFrame(loop);
