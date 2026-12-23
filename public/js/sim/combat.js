import { ENEMIES } from '../data/enemies.js';
import { clamp, within } from './geo.js';

export function spawnEnemy(w, type, path, dist = 0, opt = {}) {
  const def = ENEMIES[type];
  const e = {
    id: w.nextId++, type, def,
    hp: def.hp, maxHp: def.hp, armor: def.armor, resist: def.resist,
    hearts: def.hearts, gold: opt.gold ?? def.gold, r: def.r,
    path, dist, lane: opt.lane ?? w.rng.range(-15, 15),
    x: 0, y: 0, z: 0, tx: 1, ty: 0, dir: 1,
    flying: !!def.flying, ghost: !!def.ghost, unstoppable: !!def.unstoppable, boss: !!def.boss,
    walk: w.rng.next(), born: w.time,
    blockers: [], held: false, atk: 0.35, swingT: -9, hitT: -9, flashT: -9,
    slowMul: 1, slowT: 0, freezeT: 0, hasteMul: 1, hasteT: 0,
    acidT: 0, acidShred: 0, gildT: 0, gild: 0,
    poisonT: 0, poisonDps: 0, burnT: 0, burnDps: 0, poolT: 0,
    down: 0, revived: false, summoned: !!opt.summoned, minions: 0, owner: opt.owner ?? null,
    chicken: false, castT: -9, jumpT: 0, jumpFrom: 0, jumpTo: 0,
    healCd: def.heal ? def.heal.every * 0.6 : 0,
    summonCd: def.summon ? def.summon.every * 0.6 : 0,
    hornCd: def.horn ? 5 : 0,
    jumpCd: def.jump ? 5 : 0,
    breathCd: def.breath ? 6 : 0,
    roars: 0, gone: false, leaked: false,
  };
  place(w, e);
  w.enemies.push(e);
  if (!w.seen.has(type)) {
    w.seen.add(type);
    w.emit('newEnemy', { enemy: type });
  }
  if (e.boss) w.emit('bossIn', { enemy: type, x: e.x, y: e.y });
  return e;
}

const P = {};
export function place(w, e) {
  const p = w.paths[e.path].at(e.dist, P);
  e.tx = p.tx;
  e.ty = p.ty;
  e.x = p.x - p.ty * e.lane;
  e.y = p.y + p.tx * e.lane;
  if (Math.abs(p.tx) > 0.22) e.dir = p.tx > 0 ? 1 : -1;
}

export const alive = (e) => !e.gone && !(e.down > 0);

export const remaining = (w, e) => w.paths[e.path].length - e.dist;

export function canBlock(e) {
  return alive(e) && !e.flying && !e.ghost && !e.unstoppable && !(e.jumpT > 0);
}

// Where a hit lands: chest height for walkers, higher up for flyers.
export const bodyZ = (e) => (e.flying ? 46 : 0) + e.r * 0.9 + e.z;

export function hurt(w, e, amount, type, opt = {}) {
  if (!alive(e) || amount <= 0) return 0;
  const shred = e.acidT > 0 ? 1 - e.acidShred : 1;
  const armor = e.armor * shred;
  const resist = e.resist * shred;
  let k = 1;
  if (type === 'phys') k = 1 - armor * (1 - (opt.pierce ?? 0));
  else if (type === 'blast') k = 1 - armor * 0.5;
  else if (type === 'magic') k = 1 - resist;
  const dealt = Math.min(e.hp, amount * k);
  e.hp -= amount * k;
  e.hitT = w.time;
  if (!opt.dot) e.flashT = w.time;
  if (opt.tower) opt.tower.dealt += dealt;
  if (e.hp <= 0) kill(w, e);
  return dealt;
}

export function release(w, e) {
  for (const id of e.blockers) {
    const s = w.soldierById(id);
    if (s && s.target === e.id) s.target = null;
  }
  e.blockers.length = 0;
  e.held = false;
}

export function kill(w, e) {
  if (e.gone) return;
  const def = e.def;
  release(w, e);
  if (def.revive && !e.revived && !e.summoned && !e.chicken) {
    e.revived = true;
    e.down = def.revive.time;
    e.hp = 0;
    e.freezeT = e.slowT = e.poisonT = e.burnT = 0;
    w.emit('fall', { x: e.x, y: e.y, enemy: e.type });
    return;
  }
  e.gone = true;
  w.stats.kills++;
  w.stats.killed[e.type] = (w.stats.killed[e.type] ?? 0) + 1;
  const boss = e.owner !== null ? w.enemies.find((o) => o.id === e.owner) : null;
  if (boss) boss.minions--;
  let gold = e.gold;
  if (e.gildT > 0 && gold > 0) gold = Math.max(gold + 1, gold * (1 + e.gild));
  w.emit('die', { x: e.x, y: e.y, z: bodyZ(e), enemy: e.type, chicken: e.chicken, boss: e.boss, r: e.r, gild: e.gildT > 0, dir: e.dir });
  if (gold > 0) w.earn(gold, e.x, e.y - e.r);
  if (def.split && !e.chicken) split(w, e, def.split);
  if (def.blast && !e.chicken) {
    w.emit('boom', { x: e.x, y: e.y, r: def.blast.r, kind: 'imp' });
    for (const s of w.soldiers) if (!s.dead && within(s, e, def.blast.r)) hurtSoldier(w, s, def.blast.dmg);
  }
}

// Children keep walking from where the parent fell, fanned out so the player can count them.
function split(w, e, { type, count }) {
  const len = w.paths[e.path].length;
  const step = type === 'slime' ? 34 : type === 'spiderling' ? 15 : 22;
  for (let i = 0; i < count; i++) {
    const k = i - (count - 1) / 2;
    const child = spawnEnemy(w, type, e.path, clamp(e.dist + k * step, 0, len - 6), {
      lane: clamp(e.lane * 0.4 + (i % 2 ? 11 : -11), -18, 18),
    });
    child.hopT = w.time;
    child.hopX = e.x;
    child.hopY = e.y;
  }
  w.emit('split', { x: e.x, y: e.y, enemy: type, count });
}

export function slow(e, mul, time) {
  const m = e.boss ? 1 - (1 - mul) * 0.5 : mul;
  if (e.slowT <= 0 || m <= e.slowMul) e.slowMul = m;
  e.slowT = Math.max(e.slowT, time);
}

export function freeze(e, time, bossTime = time * 0.3) {
  e.freezeT = Math.max(e.freezeT, e.boss ? bossTime : time);
}

export function hurtSoldier(w, s, amount) {
  if (s.dead || amount <= 0) return;
  s.hp -= amount * (1 - s.armor);
  s.hurtT = w.time;
  if (s.hp <= 0) {
    s.dead = true;
    s.hp = 0;
    leave(w, s);
    w.emit('soldierDie', { x: s.x, y: s.y, look: s.look });
    if (s.tower) s.respawn = s.tower.stats.respawn;
    else s.gone = true;
  }
}

export function leave(w, s) {
  if (s.target === null) return;
  const e = w.enemyById(s.target);
  if (e) {
    const i = e.blockers.indexOf(s.id);
    if (i >= 0) e.blockers.splice(i, 1);
  }
  s.target = null;
}

// Hits everything in a ring. Targets are collected first, so slimes that split
// because of this blast are not caught by the same blast.
export function splash(w, x, y, r, dmg, type, opt = {}) {
  const hit = [];
  const at = { x, y };
  for (const e of w.enemies) {
    if (!alive(e) || (e.flying && !opt.air)) continue;
    if (within(e, at, r + e.r * 0.5)) hit.push(e);
  }
  for (const e of hit) {
    const d = Math.min(1, Math.hypot(e.x - x, e.y - y) / (r + e.r * 0.5));
    hurt(w, e, dmg * (1 - 0.35 * d), type, opt);
    if (opt.slow && !e.gone) slow(e, opt.slow.mul, opt.slow.time);
  }
  return hit.length;
}
