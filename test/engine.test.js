import { statSync, readFileSync } from 'node:fs';
import { CLIPS } from '../web/announcer.js';
import { TRACKS } from '../web/pistas.js';
import { poses, draw, HERO_ACTIONS } from '../web/hero.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../web/engine.js';
import { KINDS, findSubject, palette } from '../web/creature.js';
import { DRAWN, FRAMES, grids } from '../web/beasts.js';
import { alike, distance, family, fingerprint, link } from '../web/similar.js';

const photos = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, size: 1e6 + i, date: i * 60000, shot: i % 5 === 0 }));

// Un jugador normal: tarda unos 3 s por carta y a veces se queda mirando.
function sim(seed, mode, { pace = 3, smart = true } = {}) {
  const dice = { rs: seed * 7919 }, roll = () => E.rand(dice); // el jugador también es reproducible
  const run = E.newRun(seed, mode), pool = E.shuffle(run, photos(6000));
  while (run.round < 60) {
    while (!E.roundOver(run)) {
      const c = E.draw(run, pool, E.bombReady(run) && !!(run.charge = 0, 1));
      const t = pace * (1 + 0.35 * (c.length - 1)) * Math.exp((roll() + roll() + roll() - 1.5) * 1.3);
      if (run.foeRound !== run.round) { run.foeRound = run.round; run.clock = 0; } // el contador del enemigo corre seguido
      for (run.clock += t; run.clock > E.windowFor(run) && run.hp > 0; run.clock -= E.windowFor(run)) E.attack(run);
      if (!E.dead(run)) E.play(run, c, c.slice(0, 1), t < E.quickFor(c.length));
    }
    if (!E.won(run)) break;
    const o = E.offer(run);
    if (o.length && E.merchant(run)) E.buy(run, smart ? o[Math.floor(roll() * o.length)] : o[0]);
    E.startRound(run);
  }
  return run;
}

test('misma semilla, misma partida', () => {
  const a = E.newRun(7), b = E.newRun(7);
  assert.deepEqual(E.shuffle(a, photos(30)), E.shuffle(b, photos(30)));
  assert.deepEqual(E.offer(a), E.offer(b));
});
test('guardar y borrar puntúan igual', () => {
  const a = E.newRun(1), b = E.newRun(1), c = photos(3);
  assert.equal(E.play(a, c, c).pts, E.play(b, c, []).pts);
});
test('las cartas no pierden ni duplican fotos', () => {
  const run = E.newRun(3, 'papelera'), pool = photos(200), seen = [];
  Object.assign(run.ups, { pack: 2, burst: 1, shots: 1, big: 1 });
  let c;
  while ((c = E.draw(run, pool, seen.length % 2 === 0))) { assert.ok(c.length <= 9); seen.push(...c); }
  assert.equal(new Set(seen.map(p => p.id)).size, 200);
  assert.equal(seen.length, 200);
});
test('la mejora de grupo junta las parecidas', () => {
  const run = E.newRun(3, 'papelera'); run.ups.burst = 1;
  const pool = ['a', 'b', 'a', 'a', 'c'].map((fam, id) => ({ id, fam, date: 0, size: 1 }));
  assert.deepEqual(E.draw(run, pool).map(p => p.id), [0, 2, 3]);
});
test('el enemigo quita corazones, el escudo lo para y sin corazones se acaba', () => {
  const run = E.newRun(1); run.streak = 8; run.shields = 1;
  assert.equal(E.attack(run), 'shield'); assert.equal(run.streak, 8); assert.equal(run.hp, 4);
  assert.equal(E.attack(run), 'hit'); assert.equal(run.streak, 4); assert.equal(run.hp, 3);
  E.attack(run); E.attack(run); E.attack(run);
  assert.ok(E.dead(run) && E.roundOver(run) && !E.won(run));
});
test('los corazones se recuperan entre rondas y la poción cura del todo', () => {
  const run = E.newRun(1); run.hp = 1; E.startRound(run); assert.equal(run.hp, 2);
  E.buy(run, 'vital'); assert.equal(run.hp, 5); assert.equal(E.maxHearts(run), 5);
  run.hp = 1; run.boss = 'trol'; E.startRound(run); assert.equal(run.hp, 5);
});
test('una emboscada nunca acaba la partida', () => {
  const run = E.newRun(1); run.hp = 1; run.done = 1; E.ambush(run, { kind: 'gato', colors: {} });
  E.attack(run); assert.equal(run.hp, 1);
});
test('la revancha deja de borrar sin papelera al llegar el siguiente jefe', () => {
  const run = E.newRun(1); run.round = 4; E.startRound(run); run.permanent = true;
  while (run.round < 9) { E.startRound(run); assert.equal(run.permanent, true, `ronda ${run.round}`); }
  E.startRound(run); assert.ok(run.boss); assert.equal(run.permanent, undefined);
});
test('el mercader sale tras la primera ronda y tras cada jefe', () => {
  assert.deepEqual(Array.from({ length: 12 }, (_, i) => i + 1).filter(round => E.merchant({ round })), [1, 3, 5, 10]);
});
test('ofertas sin repetir y hasta agotar mejoras', () => {
  const run = E.newRun(9);
  for (let i = 0; i < 100; i++) {
    const o = E.offer(run); assert.equal(new Set(o).size, o.length);
    if (!o.length) return;
    o.forEach(id => assert.ok(E.lv(run, id) < E.UP[id].max));
    E.buy(run, o[0]);
  }
  assert.fail('nunca se agotan');
});
test('en la galería cada carta es una sola foto', () => {
  const run = E.newRun(5), pool = photos(50);
  Object.assign(run.ups, { pack: 3, burst: 1, shots: 1, bomb: 3 });
  for (let i = 0; i < 50; i++) assert.equal(E.draw(run, pool, true).length, 1);
  const r2 = E.newRun(6);
  for (let i = 0; i < 300; i++) for (const id of E.offer(r2)) assert.notEqual(E.UP[id].only, 'papelera');
});
test('en la galería las parecidas salen seguidas, de una en una', () => {
  const run = E.newRun(3), pool = ['a', undefined, 'a', undefined, 'a'].map((fam, id) => ({ id, fam, date: 0, size: 1 }));
  assert.deepEqual([1, 2, 3, 4, 5].map(() => E.draw(run, pool).map(p => p.id)), [[0], [2], [4], [1], [3]]);
});
test('parecidas: copias exactas, misma escena y copias lejanas', () => {
  const h = [1, 2, 3, 4], near = [1, 2, 3, 0x0fff0004 | 0], far = [~1, ~2, 3, 4];
  const p = (o) => ({ size: Math.random() * 1e6 + 1e6, date: 0, hash: h, ...o });
  assert.equal(distance(h, h), 0);
  assert.ok(alike(p({ size: 5e5, hash: null }), p({ size: 5e5, date: 9e9, hash: null })), 'mismo tamaño exacto');
  assert.ok(alike(p(), p({ date: 60000, hash: near })), 'misma escena');
  assert.ok(!alike(p(), p({ date: 9e9, hash: near })), 'algo distinta y de otro día');
  assert.ok(alike(p(), p({ date: 9e9 })), 'misma imagen reenviada otro día');
  assert.ok(!alike(p(), p({ date: 1000, hash: far })), 'seguidas pero distintas');
  assert.ok(alike(p({ hash: undefined }), p({ date: 1000 })), 'sin huella aún: ráfaga');
  assert.equal(fingerprint(new Float32Array(81).fill(90)), null, 'una imagen lisa no se compara');
  const all = [p({ id: 'x', date: 5 }), p({ id: 'y' }), p({ id: 'z', hash: far })];
  link(all[0], all); assert.deepEqual(family(all[0], all).map(q => q.id), ['y', 'x']); assert.equal(all[2].fam, undefined);
});
test('jefes: cada 5 rondas, sin repetir en la partida, y el Dragón cada 15', () => {
  for (let k = 1; k < 200; k++) {
    const run = E.newRun(k); const met = [];
    while (run.round < 45) {
      E.startRound(run);
      assert.equal(!!run.boss, run.round % 5 === 0);
      if (run.boss) { assert.equal(run.boss === 'dragon', run.round % 15 === 0); if (run.boss !== 'dragon') { assert.ok(!met.includes(run.boss)); met.push(run.boss); } }
    }
  }
});
test('el escudo del Caballero para los 3 primeros golpes y matar al jefe acaba la ronda', () => {
  const run = E.newRun(1); run.boss = 'caballero'; run.target = 200;
  const hits = [1, 2, 3, 4].map(() => { run.streak = 0; return E.play(run, photos(1), []).pts; });
  assert.deepEqual(hits, [6, 6, 6, 11]);
  assert.equal(E.roundOver(run), false);
  run.score = 200; assert.equal(E.roundOver(run), true);
});
for (const mode of ['galeria', 'papelera']) test('equilibrio ' + mode, t => {
  const r = Array.from({ length: 500 }, (_, i) => sim(i + 1, mode, { pace: i % 2 ? 4 : 2.5 })).sort((a, b) => a.round - b.round);
  const q = p => r[Math.floor(p * 499)];
  t.diagnostic('ronda final p10/p50/p90: ' + [.1, .5, .9].map(p => q(p).round) + ' · fotos p50: ' + (q(.5).deleted + q(.5).kept));
  const early = r.filter(x => x.round > 2).length / r.length;
  t.diagnostic(`pasan la ronda 2: ${Math.round(early * 100)} % · caen sin corazones: ${Math.round(r.filter(E.dead).length / 5)} %`);
  assert.ok(early >= 0.75, 'el principio no puede ser un muro'); assert.ok(q(.5).round >= 3 && q(.5).round <= 8); assert.ok(q(1).round < 30);
});

const fight = (boss, target) => { const run = E.newRun(4); run.boss = boss; run.target = target; run.streak = 0; return run; };
const one = photos(1);
test('hay 20 jefes con nombre, truco y despedida', () => {
  assert.equal(Object.keys(E.BOSSES).length, 20);
  for (const b of Object.values(E.BOSSES)) assert.ok(b.name && b.d && b.win);
});
test('trucos de los jefes', () => {
  let r = fight('esqueleto', 11);
  assert.equal(E.play(r, one, []).revived, true); assert.equal(E.won(r), false);
  E.play(r, one, []); assert.equal(E.won(r), true);
  r = fight('gargola', 999); assert.deepEqual([1, 2, 3, 4].map(() => E.play(r, one, []).miss), [false, false, false, true]);
  r = fight('vampiro', 200); const h = [1, 2, 3].map(() => E.play(r, one, []).healed); assert.deepEqual(h, [0, 0, 16]);
  r = fight('minotauro', 999); r.streak = 9; E.attack(r); assert.equal(r.streak, 0);
  r = fight('hidra', 100); r.streak = 4; r.score = 50; assert.equal(E.attack(r), 'heal'); assert.equal(r.score, 38);
  r = fight('bruja', 999); r.streak = 10; assert.equal(E.mult(r), 1.5);
  r = fight('lobo', 999); const a = E.windowFor(r, 1); r.done = 5; assert.ok(E.windowFor(r, 1) < a);
  r = fight('rey', 999); assert.equal(E.play(r, one, []).pts, 6); r.streak = 5; assert.equal(E.play(r, one, []).pts, 16);
});
// Todos parten de la misma situación (ronda 6, 5 mejoras): ninguno debe ser imposible ni un regalo.
test('equilibrio entre jefes', t => {
  const rate = {};
  for (const b of Object.keys(E.BOSSES)) if (b !== 'dragon') {
    let w = 0;
    for (let i = 0; i < 600; i++) {
      const run = E.newRun(i + 1);
      for (let k = 0; k < 2; k++) { const o = E.offer(run); E.buy(run, o[Math.floor(E.rand(run) * o.length)]); }
      run.streak = 12; run.round = 4;
      // fuerza al jefe elegido dejándolo como único disponible
      run.met = Object.keys(E.BOSSES).filter(x => x !== b && x !== 'dragon');
      const need = E.BOSSES[b].needs; if (need && !E.lv(run, need)) E.buy(run, need);
      E.startRound(run); assert.equal(run.boss, b);
      const pool = photos(60);
      for (let clock = 0; !E.roundOver(run);) {
        for (clock += 1.5 + 2 * E.rand(run); clock > E.windowFor(run) && !E.dead(run); clock -= E.windowFor(run)) E.attack(run);
        if (!E.dead(run)) E.play(run, E.draw(run, pool), [], E.rand(run) < 0.3);
      }
      w += E.won(run);
    }
    rate[b] = Math.round(w / 6);
  }
  t.diagnostic('victorias %: ' + JSON.stringify(rate));
  for (const [b, v] of Object.entries(rate)) assert.ok(v >= 15 && v <= 92, `${b}: ${v} %`);
});

test('emboscada: pausa la ronda, no la pierde y como mucho una por ronda', () => {
  const p = [{ id: 1, size: 1 }];
  for (const kind of Object.keys(E.BEASTS)) {
    let wins = 0;
    for (let seed = 0; seed < 200; seed++) {
      const run = E.newRun(seed); for (let i = 0; i < 3; i++) E.play(run, p, p);
      const before = { cards: run.cards, done: run.done, score: run.score, target: run.target };
      assert.ok(E.canAmbush(run)); E.ambush(run, { kind, colors: {} });
      assert.equal(E.foe(run).name, E.BEASTS[kind].name);
      while (!E.roundOver(run)) { if (seed % 3 === 0 && run.done === 2) E.attack(run); E.play(run, p, p); }
      const { beaten, prize } = E.endAmbush(run); wins += beaten;
      assert.deepEqual({ cards: run.cards, done: run.done, score: run.score, target: run.target }, { ...before, score: before.score + prize });
      assert.equal(run.boss, null); assert.ok(!E.canAmbush(run));
    }
    assert.ok(wins >= 80, `${kind}: ${wins}/200`); 
  }
});
test('cada rival tiene nombre y 9 posturas distintas que caben enteras', () => {
  const c = { a: '#c8843c', b: '#f0e6d8', leaf: '#5a9a3c', top: '#2f6fa0', b2: '#e8e0d0', skin: '#c98a5c', hair: '#3a241c', legs: '#4a4a60' };
  assert.deepEqual([...DRAWN].sort(), Object.keys(E.BEASTS).sort());
  for (const k of DRAWN) {
    assert.ok(KINDS.includes(k), k);
    const g = grids(k, c); assert.equal(g.length, FRAMES);
    assert.equal(new Set(g.map(f => JSON.stringify(f))).size, FRAMES, `${k}: posturas repetidas`);
    for (const f of g) assert.ok(f.flat().filter(Boolean).length > 200, k);
  }
});
test('silueta y colores de una figura', () => {
  const w = 100, h = 80, cat = new Uint8Array(w * h), rgba = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let y = 20; y < 70; y++) for (let x = 30; x < 70; x++) { cat[y * w + x] = 12; rgba[(y * w + x) * 4 + 2] = x * 3; }
  cat[0] = 15; // una mota suelta no cuenta
  const s = findSubject(cat, w, h); assert.equal(s.kind, 'perro'); assert.deepEqual(s.box, [30, 20, 70, 70]);
  assert.match(palette(rgba, w, s).a, /^#[0-9a-f]{6}$/);
  assert.equal(findSubject(new Uint8Array(w * h), w, h), null); assert.equal(findSubject(new Uint8Array(w * h).fill(15), w, h), null, 'si llena la foto no hay silueta');
});
test('el caballero: cada acción tiene varios fotogramas y todos caben', () => {
  for (const a of HERO_ACTIONS) {
    const list = poses(a); assert.ok(list.length >= 6, `${a}: ${list.length}`);
    const frames = list.map(draw);
    assert.ok(new Set(frames.map(f => JSON.stringify(f))).size >= 5, `${a}: sin movimiento`);
    for (const f of frames) assert.ok(f.flat().filter(Boolean).length > 500, a);
  }
});
test('la anunciadora: cada frase tiene su audio y todos los momentos que usa el juego existen', () => {
  for (const [event, list] of Object.entries(CLIPS)) for (const [file, text] of list) {
    assert.ok(statSync(new URL(`../web/voz/${file}.mp3`, import.meta.url)).size > 1000, file);
    assert.ok(text, event);
  }
  const used = readFileSync(new URL('../web/main.js', import.meta.url), 'utf8').match(/yumi\.say\([^)]*\)/g).join().match(/'(\w+)'/g);
  for (const e of used) assert.ok(CLIPS[e.slice(1, -1)], e);
});
test('la música: cada pista tiene su audio y sus pulsos en orden', () => {
  for (const list of Object.values(TRACKS)) for (const t of list) {
    assert.ok(statSync(new URL(`../web/musica/${t.file}.mp3`, import.meta.url)).size > 1e6, t.file);
    assert.ok(t.beats.length > 300 && t.beats.every((x, i, b) => !i || (x - b[i - 1] > 250 && x - b[i - 1] < 700)), t.file);
  }
});
test('la furia sube si ganas sobrado y baja si sufres', () => {
  const run = E.newRun(5);
  Object.assign(run, { done: 4, score: run.target }); E.startRound(run);
  assert.equal(run.fury, 2); assert.ok(run.target > E.goal(run.round, run.boss, run.mode));
  const calm = E.windowFor({ ...run, fury: 0 }); assert.ok(E.windowFor(run) < calm);
  Object.assign(run, { done: run.cards, hp: 1 }); E.startRound(run);
  assert.equal(run.fury, 1);
});
