import { canBlock, hurt, hurtSoldier, leave } from './combat.js';
import { gap, within } from './geo.js';

const SPEED = 92;
const ENGAGE = 84; // how far from its post a soldier will step out
const LEASH = 118;
const MAX_ON_ONE = 4;
const SLOTS = [[0, -15], [-17, 9], [17, 9], [0, 24]];

export function postOf(rally, slot) {
  const s = SLOTS[slot % SLOTS.length];
  return { x: rally.x + s[0], y: rally.y + s[1] };
}

export function makeSoldier(w, { x, y, rally, slot, unit, tower = null, life = null, look }) {
  const post = postOf(rally, slot);
  const s = {
    id: w.nextId++, x, y, post, slot, tower, look, life,
    hp: unit.hp, maxHp: unit.hp, dmg: unit.dmg, rate: unit.rate, armor: unit.armor,
    heal: unit.heal ?? null, spin: unit.spin ?? null, healCd: 0, hits: 0,
    target: null, atk: 0, swingT: -9, hurtT: -9, spinT: -9, prayT: -9,
    dir: 1, walk: w.rng.next(), moving: false, dead: false, respawn: 0, gone: false,
  };
  w.soldiers.push(s);
  return s;
}

function acquire(w, s) {
  let best = null;
  let score = Infinity;
  for (const e of w.enemies) {
    if (!canBlock(e) || e.dist < 40) continue;
    if (!within(e, s.post, ENGAGE + e.r * 0.4)) continue;
    const n = e.blockers.length;
    if (n >= MAX_ON_ONE) continue;
    const q = gap(e, s) + (n ? 240 + n * 40 : 0);
    if (q < score) {
      score = q;
      best = e;
    }
  }
  return best;
}

// First blocker stands in front of the monster, the rest gather at its sides.
const RING = [0, 1.05, -1.05, 2.2];
function slotAt(e, i) {
  const a = Math.atan2(e.ty, e.tx) + RING[i % RING.length];
  const d = e.r + 13;
  return { x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d * 0.8 };
}

function walkTo(s, x, y, dt) {
  const dx = x - s.x;
  const dy = y - s.y;
  const d = Math.hypot(dx, dy);
  const step = SPEED * dt;
  s.moving = d > 2;
  if (d <= step || d < 1) {
    s.x = x;
    s.y = y;
    return true;
  }
  s.x += (dx / d) * step;
  s.y += (dy / d) * step;
  s.walk += dt * 2.2;
  if (Math.abs(dx) > 3) s.dir = dx > 0 ? 1 : -1;
  return d < 6;
}

export function stepSoldiers(w, dt) {
  for (const s of w.soldiers) {
    if (s.gone) continue;
    if (s.dead) {
      s.respawn -= dt;
      if (s.respawn <= 0 && !(s.tower.burnT > 0)) {
        s.dead = false;
        s.hp = s.maxHp;
        s.x = s.tower.x;
        s.y = s.tower.y + 14;
        w.emit('soldierSpawn', { x: s.x, y: s.y });
      }
      continue;
    }
    if (s.life !== null) {
      s.life -= dt;
      if (s.life <= 0) {
        leave(w, s);
        s.gone = true;
        w.emit('poof', { x: s.x, y: s.y });
        continue;
      }
    }
    if (s.healCd > 0) s.healCd -= dt;
    if (s.heal && s.healCd <= 0 && s.hp < s.maxHp * s.heal.below) {
      s.hp = Math.min(s.maxHp, s.hp + s.heal.amount);
      s.healCd = s.heal.every;
      s.prayT = w.time;
      w.emit('heal', { x: s.x, y: s.y, r: 20 });
    }

    let e = s.target !== null ? w.enemyById(s.target) : null;
    if (e && (!canBlock(e) || !within(e, s.post, LEASH + e.r))) {
      leave(w, s);
      e = null;
    }
    // A soldier who is only helping goes to stop anyone walking past.
    if (e && e.blockers[0] !== s.id) {
      const other = acquire(w, s);
      if (other && other.blockers.length === 0) {
        leave(w, s);
        e = null;
      }
    }
    if (!e) {
      const found = acquire(w, s);
      if (found) {
        s.target = found.id;
        found.blockers.push(s.id);
        e = found;
      }
    }

    if (s.atk > 0) s.atk -= dt;
    if (e) {
      const spot = slotAt(e, Math.max(0, e.blockers.indexOf(s.id)));
      const there = walkTo(s, spot.x, spot.y, dt);
      if (there) {
        s.moving = false;
        s.dir = e.x >= s.x ? 1 : -1;
        if (s.atk <= 0) {
          s.atk = s.rate;
          s.swingT = w.time;
          s.hits++;
          const d = w.rng.range(s.dmg[0], s.dmg[1]);
          if (s.spin && s.hits % s.spin.every === 0) {
            s.spinT = w.time;
            w.emit('spin', { x: s.x, y: s.y });
            for (const o of w.enemies) {
              if (canBlock(o) && within(o, s, s.spin.r + o.r * 0.5)) hurt(w, o, d * s.spin.mul, 'phys', { tower: s.tower });
            }
          } else {
            hurt(w, e, d, 'phys', { tower: s.tower });
            w.emit('clang', { x: (s.x + e.x) / 2, y: (s.y + e.y) / 2 - 14 });
          }
        }
      }
    } else {
      walkTo(s, s.post.x, s.post.y, dt);
      if (w.time - s.hurtT > 2.5 && s.hp < s.maxHp) s.hp = Math.min(s.maxHp, s.hp + s.maxHp * 0.09 * dt);
    }
  }
}

// Monsters stop for a soldier once one is close enough to be in the way.
export function updateHeld(w, e) {
  e.held = false;
  for (const id of e.blockers) {
    const s = w.soldierById(id);
    if (s && gap(s, e) < e.r + 44) {
      e.held = true;
      return;
    }
  }
}

export function enemyAttack(w, e, dt) {
  e.atk -= dt;
  if (e.atk > 0 || e.chicken || e.def.dmg[1] <= 0) return;
  let foe = null;
  for (const id of e.blockers) {
    const s = w.soldierById(id);
    if (s && gap(s, e) < e.r + 24) {
      foe = s;
      break;
    }
  }
  if (!foe) return;
  e.atk = e.def.rate;
  e.swingT = w.time;
  e.dir = foe.x >= e.x ? 1 : -1;
  const d = w.rng.range(e.def.dmg[0], e.def.dmg[1]);
  if (e.def.sweep) {
    for (const s of w.soldiers) if (!s.dead && !s.gone && within(s, e, e.def.sweep)) hurtSoldier(w, s, d);
    w.emit('thud', { x: foe.x, y: foe.y, big: e.boss });
  } else {
    hurtSoldier(w, foe, d);
  }
}
