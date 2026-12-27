// Reglas del juego. Sin DOM: se puede probar y simular desde Node.
// `run` es JSON plano, así que se guarda, se restaura y se clona para deshacer.

export const RARITY = {
  comun: { name: 'Común', w: 60 },
  rara: { name: 'Rara', w: 28 },
  epica: { name: 'Épica', w: 10 },
  legendaria: { name: 'Legendaria', w: 3 },
};

// En la galería cada carta es UNA foto; las mejoras de grupo solo existen en la papelera (`only`).
// kind "limpieza" acelera el borrado; "puntos" sube la puntuación.
export const UPGRADES = [
  { id: 'pack', only: 'papelera', name: 'Hacha doble', max: 2, r: 'rara', kind: 'limpieza', d: 'Cada carta trae 1 foto más. Un gesto las decide todas.' },
  { id: 'burst', only: 'papelera', name: 'Flechas gemelas', max: 1, r: 'rara', kind: 'limpieza', d: 'Las fotos parecidas salen juntas, hasta 9.' },
  { id: 'shots', only: 'papelera', name: 'Red de pantallazos', max: 1, r: 'comun', kind: 'limpieza', d: 'Las capturas de pantalla salen de 6 en 6.' },
  { id: 'bomb', only: 'papelera', name: 'Catapulta', max: 3, r: 'epica', kind: 'limpieza', d: 'Botón que saca 9 fotos de golpe. Cada nivel lo recarga antes.' },
  { id: 'big', name: 'Caza mayor', max: 1, r: 'comun', kind: 'limpieza', d: 'Salen antes las fotos que más ocupan, y dan +8 puntos.' },
  { id: 'lens', name: 'Bola de cristal', max: 1, r: 'comun', kind: 'limpieza', d: 'Avisa de fotos borrosas, oscuras o repetidas.' },
  { id: 'base', name: 'Filo templado', max: 5, r: 'comun', kind: 'puntos', d: '+4 puntos por foto.' },
  { id: 'mult', name: 'Antorcha real', max: 5, r: 'comun', kind: 'puntos', d: '+0,5 al multiplicador.' },
  { id: 'step', name: 'Sangre caliente', max: 4, r: 'rara', kind: 'puntos', d: 'La racha sube el multiplicador más deprisa.' },
  { id: 'time', name: 'Reloj de arena', max: 3, r: 'comun', kind: 'puntos', d: 'El enemigo tarda 1,5 s más en atacar.' },
  { id: 'crit', name: 'Rayo divino', max: 4, r: 'rara', kind: 'puntos', d: '+15 % de probabilidad de puntuar triple.' },
  { id: 'shield', name: 'Escudo de roble', max: 2, r: 'comun', kind: 'puntos', d: 'Para un golpe enemigo en cada ronda.' },
  { id: 'extra', name: 'Estandarte', max: 3, r: 'rara', kind: 'puntos', d: '+2 cartas por ronda.' },
  { id: 'echo', name: 'Laúd del bardo', max: 2, r: 'epica', kind: 'puntos', d: 'Cada 5 cartas, una puntúa doble. A nivel 2, cada 3.' },
  { id: 'gold', name: 'Corona de oro', max: 2, r: 'legendaria', kind: 'puntos', d: 'Todos los puntos ×1,5.' },
  { id: 'calm', name: 'Santo Grial', max: 1, r: 'legendaria', kind: 'puntos', d: 'Los enemigos atacan mucho más despacio.' },
  { id: 'vital', name: 'Poción de vida', max: 3, r: 'rara', kind: 'puntos', d: '+1 corazón y te cura del todo.' },
];
export const UP = Object.fromEntries(UPGRADES.map(u => [u.id, u]));

// Jefes medievales. Su vida es la meta de la ronda: cada foto decidida, borrada o guardada, es un golpe.
export const BOSSES = {
  trol: { name: 'El Trol', d: 'Tiene un 30 % más de vida.', win: 'El Trol te ha aplastado', life: 1.3 },
  campanero: { name: 'Fray Campana', d: 'Su reloj enfría la racha casi el doble de rápido.', win: 'Fray Campana te ha dejado sin tiempo' },
  nigromante: { name: 'El Nigromante', d: 'Apaga tu Antorcha real.', win: 'El Nigromante te ha maldecido', needs: 'mult' },
  verdugo: { name: 'El Verdugo', d: 'Te corta dos cartas.', win: 'El Verdugo ha dictado sentencia' },
  caballero: { name: 'El Caballero Negro', d: 'Su escudo para la mitad de tus 3 primeros golpes.', win: 'El Caballero Negro sigue en pie' },
  esqueleto: { name: 'El Rey Esqueleto', d: 'La primera vez que cae, se levanta con un 25 % de vida.', win: 'El Rey Esqueleto suma otro a su corte' },
  bruja: { name: 'La Bruja', d: 'Su hechizo deja en la mitad lo que suma tu racha.', win: 'La Bruja te ha convertido en sapo' },
  vampiro: { name: 'El Vampiro', d: 'Cada 3 cartas recupera un 8 % de vida.', win: 'El Vampiro ha cenado bien' },
  golem: { name: 'El Gólem', d: 'Su piedra para un 30 % de cada golpe, pero tienes 2 cartas más.', win: 'El Gólem ni se ha inmutado' },
  arana: { name: 'La Araña', d: 'Sus redes atrapan tu Rayo divino.', win: 'La Araña te ha envuelto', needs: 'crit' },
  rata: { name: 'El Rey Rata', d: 'Te roba la racha antes de empezar.', win: 'El Rey Rata te ha desvalijado' },
  gargola: { name: 'La Gárgola', d: 'Se vuelve de piedra y para uno de cada 4 golpes.', win: 'La Gárgola vuelve a su cornisa' },
  minotauro: { name: 'El Minotauro', d: 'Si la racha se enfría, la pierdes entera.', win: 'El Minotauro te ha embestido' },
  hidra: { name: 'La Hidra', d: 'Si la racha se enfría, le crece otra cabeza: recupera un 12 % de vida.', win: 'La Hidra tenía más cabezas que tú' },
  lobo: { name: 'El Hombre Lobo', d: 'Con cada carta se vuelve más rápido y te deja menos tiempo.', win: 'El Hombre Lobo te ha dado caza' },
  alquimista: { name: 'El Alquimista', d: 'Sus pócimas alteran tus golpes: de la mitad a vez y media.', win: 'El Alquimista te ha hecho oro' },
  espectro: { name: 'El Espectro', d: 'Uno de cada 6 golpes lo atraviesa sin hacerle nada.', win: 'El Espectro te ha helado la sangre' },
  bufon: { name: 'El Bufón', d: 'Tus golpes impares hacen la mitad de daño; los pares, vez y media.', win: 'El Bufón ríe el último' },
  rey: { name: 'El Rey Loco', d: 'Con racha menor de 6, tus golpes hacen la mitad.', win: 'El Rey Loco te manda al calabozo' },
  dragon: { name: 'El Dragón', d: 'Tiene un 30 % más de vida, y la racha se enfría antes.', win: 'El Dragón te ha achicharrado', life: 1.3 },
};

// Rivales que salen de una foto al borrarla. No acaban la partida: si pierdes, escapan.
const FIERA = 'No espera: la racha se enfría antes.', COSA = 'Está hechizada: para la mitad de tus 2 primeros golpes.';
const MAQUINA = 'Es de hierro: para un 20 % de cada golpe.';
export const BEASTS = {
  persona: { name: 'Duelista', d: 'Con racha menor de 3, para la mitad de tus golpes.' },
  perro: { name: 'Sabueso', d: FIERA }, gato: { name: 'Gato Brujo', d: FIERA }, ave: { name: 'Ave Fiera', d: FIERA },
  caballo: { name: 'Corcel', d: FIERA }, vaca: { name: 'Gran Astada', d: FIERA }, oveja: { name: 'Oveja Negra', d: FIERA },
  planta: { name: 'Planta Viva', d: 'Rebrota: cada 2 cartas recupera un 6 % de vida.' },
  botella: { name: 'Pócima', d: COSA }, silla: { name: 'Silla Hechizada', d: COSA }, tele: { name: 'Espejo Mágico', d: COSA },
  coche: { name: 'Carro de Hierro', d: MAQUINA }, autobus: { name: 'Gran Carreta', d: MAQUINA }, tren: { name: 'Sierpe de Hierro', d: MAQUINA },
  moto: { name: 'Corcel de Hierro', d: MAQUINA }, bici: { name: 'Potro de Hierro', d: MAQUINA }, avion: { name: 'Grifo de Hierro', d: MAQUINA }, barco: { name: 'Navío Fantasma', d: MAQUINA },
};
// Cada ronda sin jefe la defiende un secuaz. No tiene truco: solo ataca.
export const MINIONS = {
  perro: 'Chucho Errante', gato: 'Michi Bandido', ave: 'Cuervo Ladrón', vaca: 'Toro Bravo', oveja: 'Carnero Terco',
  planta: 'Mala Hierba', botella: 'Frasco Maldito', silla: 'Trono Gruñón', tele: 'Espejo Envidioso', caballo: 'Potro Salvaje',
};
export const maxHearts = run => 4 + lv(run, 'vital');
const rule = run => run.boss === 'foto' ? BEASTS[run.wild.kind].d : '';
export const foe = run => run.boss === 'foto' ? BEASTS[run.wild?.kind] : run.boss ? BOSSES[run.boss] : { name: MINIONS[run.minion] };
/** ¿Puede salir un rival de la próxima foto? Uno por ronda como mucho, y nunca en una de jefe. */
export const canAmbush = run => !run.boss && run.wildRound !== run.round && run.done > 0 && run.done < run.cards;
export function ambush(run, wild) { // la ronda queda en pausa mientras dura
  run.back = { cards: run.cards, done: run.done, score: run.score, target: run.target };
  run.boss = 'foto'; run.wild = wild; run.wildRound = run.round;
  Object.assign(run, { cards: 5, done: 0, score: 0, target: Math.max(20, Math.round(run.target * .55 / 5) * 5) });
}
export function endAmbush(run) {
  const beaten = won(run), prize = beaten ? Math.round(run.back.target * .15) : 0;
  Object.assign(run, run.back, { boss: null, wild: null, back: null });
  if (beaten) { run.rerolls++; run.score += prize; run.total += prize; }
  return { beaten, prize };
}

export function rand(run) { // mulberry32 con el estado dentro de la partida
  let t = (run.rs = (run.rs + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (run, a) => a[Math.floor(rand(run) * a.length)];
export const lv = (run, id) => run.ups[id] || 0;

export function shuffle(run, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand(run) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function newRun(seed, mode = 'galeria') {
  const run = {
    mode, seed, rs: seed | 0, round: 0, ups: {}, total: 0, bestStreak: 0,
    deleted: 0, kept: 0, bytes: 0, charge: 0, rerolls: 1, streak: 0, phase: 'play',
  };
  startRound(run);
  return run;
}

export function startRound(run) {
  // Furia: el juego se adapta a ti. Ganar sobrado y sin rasguños enfurece a los enemigos; sufrir los calma.
  if (run.done) {
    const used = run.done / run.cards, lost = maxHearts(run) - (run.hp ?? maxHearts(run));
    const change = lost === 0 && used <= .4 ? 2 : lost === 0 && used <= .85 ? 1 : lost >= 2 ? -2 : used >= 1 ? -1 : 0;
    run.fury = Math.max(0, Math.min(MAX_FURY, (run.fury || 0) + change));
  }
  // Entre rondas recuperas un corazón; tras un jefe, todos.
  run.hp = run.hp === undefined || (run.boss && run.boss !== 'foto') ? maxHearts(run) : Math.min(maxHearts(run), run.hp + ((run.fury || 0) >= 3 ? 0 : 1)); // enfurecidos, no hay respiro
  run.round++;
  // Un jefe cada 5 rondas, sin repetir en toda la partida mientras queden; cada 15, el Dragón.
  const met = (run.met ||= []);
  const free = Object.keys(BOSSES).filter(b => b !== 'dragon' && !met.includes(b) && (!BOSSES[b].needs || lv(run, BOSSES[b].needs)));
  if (free.length < 2) met.splice(0, met.length - 1);
  run.boss = run.round % 15 === 0 ? 'dragon' : run.round % 5 === 0
    ? pick(run, free) : null;
  if (run.boss) delete run.permanent; // el riesgo de la revancha acaba al llegar el siguiente jefe
  if (run.boss && run.boss !== 'dragon') met.push(run.boss);
  const kinds = Object.keys(MINIONS).filter(k => k !== run.minion);
  run.minion = pick(run, kinds);
  run.revived = false;
  run.cards = 10 + 2 * lv(run, 'extra') + ({ verdugo: -2, golem: 2 }[run.boss] || 0);
  run.done = 0;
  run.score = 0;
  run.streak = run.boss === 'rata' ? 0 : Math.floor(run.streak / 2); // cada ronda arranca con media racha
  run.shields = lv(run, 'shield');
  run.target = goal(run.round, run.boss, run.mode, rage(run));
  run.phase = 'play';
}

export const MAX_FURY = 5;
// Contra un jefe la furia pesa la mitad: ya es bastante duro.
const rage = run => (run.fury || 0) * (run.boss && run.boss !== 'foto' ? .5 : 1);
export function goal(round, boss, mode, fury = 0) {
  const g = (mode === 'papelera' ? 195 * 1.28 ** (round - 1) : 98 * 1.22 ** (round - 1)) * (BOSSES[boss]?.life || 1) * (boss && boss !== 'foto' ? 1.1 : 1) * (1 + .16 * fury);
  const unit = g < 1000 ? 5 : g < 10000 ? 50 : 500;
  return Math.round(g / unit) * unit;
}

// Cada cuántos segundos ataca el enemigo. El contador no se reinicia al golpear: hay que ir deprisa.
export function windowFor(run) {
  const base = Math.max(9, 13 - 0.3 * (run.round - 1)) + 1.5 * lv(run, 'time');
  // Con furia atacan bastante antes: cada punto quita 1,6 s, sin bajar de 3,2.
  const s = Math.max(3.2, base - 1.6 * rage(run)) * (run.mode === 'papelera' ? 1.4 : 1) * (lv(run, 'calm') ? 1.5 : 1) * (run.boss && run.boss !== 'foto' ? 0.85 : 1);
  if (rule(run) === FIERA) return s * 0.7;
  return s * ({ campanero: 0.65, dragon: 0.8, lobo: Math.max(0.6, 1 - 0.04 * run.done) }[run.boss] || 1);
}
// Decidir antes de estos segundos pega más fuerte.
export const quickFor = photos => 2 * (1 + 0.35 * (photos - 1));
// El enemigo golpea: el escudo lo para; si no, pierdes un corazón y media racha.
export function attack(run) {
  if (run.shields > 0) { run.shields--; return 'shield'; }
  run.hp ??= maxHearts(run);
  run.hp = Math.max(run.boss === 'foto' ? 1 : 0, run.hp - 1); // una emboscada nunca acaba la partida
  run.streak = run.boss === 'minotauro' ? 0 : Math.floor(run.streak / 2);
  if (run.boss === 'hidra' && heal(run, 0.12)) return 'heal';
  return 'hit';
}

// Un jefe se cura quitándote puntos de la ronda (los del total de la partida no se tocan).
function heal(run, part) {
  const n = Math.min(run.score, Math.round(run.target * part));
  run.score -= n;
  return n;
}

// Cuánto daño deja pasar cada jefe a un golpe.
function guard(run) {
  const n = run.done, d = rule(run);
  if (d === COSA) return n <= 2 ? 0.5 : 1;
  if (d === MAQUINA) return 0.8;
  if (d === BEASTS.persona.d) return run.streak < 3 ? 0.5 : 1;
  switch (run.boss) {
    case 'caballero': return n <= 3 ? 0.5 : 1;
    case 'golem': return 0.7;
    case 'gargola': return n % 4 ? 1 : 0;
    case 'espectro': return rand(run) < 1 / 6 ? 0 : 1;
    case 'alquimista': return 0.5 + rand(run);
    case 'bufon': return n % 2 ? 0.5 : 1.5;
    case 'rey': return run.streak < 6 ? 0.5 : 1;
    default: return 1;
  }
}

export const mult = run =>
  1 + (run.boss === 'nigromante' ? 0 : 0.5 * lv(run, 'mult')) + run.streak * (0.1 + 0.05 * lv(run, 'step')) * (run.boss === 'bruja' ? 0.5 : 1);

const HEAVY = 4e6;
export const bombEvery = run => [0, 8, 6, 4][lv(run, 'bomb')];
export const bombReady = run => lv(run, 'bomb') > 0 && run.charge >= bombEvery(run);

// Saca la siguiente carta (una o varias fotos) del mazo, modificándolo.
export function draw(run, pool, sheet = false, link = () => {}) {
  if (!pool.length) return null;
  let i = 0;
  if (lv(run, 'big')) for (let k = 1; k < pool.length; k++) if (pool[k].size > pool[i].size) i = k;
  // Las parecidas a la anterior salen seguidas, para poder compararlas.
  if (run.fam) {
    const k = pool.findIndex(p => p.fam === run.fam);
    if (k >= 0) i = k;
  }
  const lead = pool.splice(i, 1)[0];
  link(lead);
  run.fam = lead.fam;
  const card = [lead];
  if (run.mode !== 'papelera') return card;
  const take = (max, ok) => {
    for (let k = 0; k < pool.length && card.length < max; k++) if (ok(pool[k])) card.push(...pool.splice(k--, 1));
  };
  if (lv(run, 'burst')) take(9, p => lead.fam && p.fam === lead.fam);
  if (lv(run, 'shots') && lead.shot) take(6, p => p.shot);
  take(sheet ? 9 : 2 + lv(run, 'pack'), p => lead.fam && p.fam === lead.fam);
  take(sheet ? 9 : 2 + lv(run, 'pack'), () => true);
  return card;
}

// Guardar y borrar puntúan lo mismo: el juego nunca premia tirar una foto buena.
export function play(run, photos, deletedPhotos, quick = false, groove = 0) {
  run.streak++;
  run.bestStreak = Math.max(run.bestStreak, run.streak);
  run.done++;
  let chips = 0;
  for (const p of photos) chips += 10 + 4 * lv(run, 'base') + (lv(run, 'big') && p.size > HEAVY ? 8 : 0);
  const m = mult(run);
  const crit = rand(run) < 0.15 * lv(run, 'crit') && run.boss !== 'arana';
  const every = [0, 5, 3][lv(run, 'echo')];
  const echo = every > 0 && run.done % every === 0;
  const pass = guard(run);
  const combo = run.streak % 5 === 0; // cada 5 seguidas, un golpe de racha
  const pts = Math.round(chips * m * pass * (quick ? 1.5 : 1) * (combo ? 2 : 1) * (crit ? 3 : 1) * (echo ? 2 : 1) * (1 + .05 * Math.min(groove, 6)) * 1.5 ** lv(run, 'gold')); // al compás: hasta +30 %
  run.score += pts;
  run.total += pts;
  let healed = 0, revived = false;
  if (run.boss === 'esqueleto' && won(run) && !run.revived) {
    run.revived = revived = true;
    run.score = Math.round(run.target * 0.75);
  } else if (run.boss === 'vampiro' && run.done % 3 === 0 && !won(run)) healed = heal(run, 0.08);
  else if (rule(run) === BEASTS.planta.d && run.done % 2 === 0 && !won(run)) healed = heal(run, 0.06);
  run.deleted += deletedPhotos.length;
  run.kept += photos.length - deletedPhotos.length;
  run.bytes += deletedPhotos.reduce((s, p) => s + p.size, 0);
  if (lv(run, 'bomb')) run.charge = Math.min(run.charge + 1, bombEvery(run));
  return { pts, crit, echo, combo, quick, block: pass < 1, miss: pass === 0, healed, revived, mult: m };
}

export const dead = run => run.hp <= 0;
// El mercader no sale siempre: tras las rondas 1 y 3, y al vencer a cada jefe.
export const merchant = run => run.round === 1 || run.round === 3 || run.round % 5 === 0;
export const roundOver = run => dead(run) || run.done >= run.cards || won(run); // un enemigo sin vida acaba la ronda
export const won = run => run.score >= run.target;

export function offer(run, n = 3) {
  const out = [];
  while (out.length < n) {
    const left = UPGRADES.filter(u => lv(run, u.id) < u.max && (!u.only || u.only === run.mode) && !out.includes(u.id));
    if (!left.length) break;
    // Cuanto más avanzas, más salen las raras. La primera siempre es de limpieza si queda alguna.
    const clean = left.filter(u => u.kind === 'limpieza');
    const from = out.length === 0 && clean.length ? clean : left;
    const w = u => RARITY[u.r].w * (u.r === 'comun' ? 1 : 1 + run.round * 0.12);
    let x = rand(run) * from.reduce((s, u) => s + w(u), 0);
    out.push((from.find(u => (x -= w(u)) < 0) || from[from.length - 1]).id);
  }
  return out;
}
export function buy(run, id) {
  run.ups[id] = Math.min(lv(run, id) + 1, UP[id].max);
  if (id === 'bomb') run.charge = bombEvery(run);
  if (id === 'vital') run.hp = maxHearts(run);
}
