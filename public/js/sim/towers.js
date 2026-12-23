import { towerCost, towerStats, MAX_TIER, TOWERS } from '../data/towers.js';
import { alive, bodyZ, freeze, hurt, leave, remaining, slow } from './combat.js';
import { curse } from './enemies.js';
import { clamp, near2, within } from './geo.js';
import { launch } from './shots.js';
import { makeSoldier, postOf } from './soldiers.js';

const SQUAD = 3;

export function buildTower(w, plot, kind) {
  const cost = towerCost(kind, 1, null, w.mods);
  const t = {
    id: w.nextId++, plot: plot.id, x: plot.x, y: plot.y,
    kind, tier: 1, branch: null, stats: null, spent: cost,
    cd: 0.3, shotT: -9, shots: 0, aim: 0, target: null, beamT: 0, flameT: -9, curseCd: 3, freezeCd: 4,
    burnT: 0, taps: 0, builtT: w.time, dealt: 0, rally: null,
  };
  plot.tower = t;
  w.towers.push(t);
  refresh(w, t);
  if (kind === 'barracks') {
    t.rally = defaultRally(w, t);
    muster(w, t);
  }
  return t;
}

export function refresh(w, t) {
  t.stats = towerStats(t.kind, t.tier, t.branch, w.mods);
}

export function nextCost(w, t, branch) {
  if (t.tier >= MAX_TIER) return null;
  if (t.tier === MAX_TIER - 1) return branch ? towerCost(t.kind, MAX_TIER, branch, w.mods) : null;
  return towerCost(t.kind, t.tier + 1, null, w.mods);
}

export function raise(w, t, branch) {
  t.tier++;
  if (t.tier === MAX_TIER) t.branch = branch;
  t.builtT = w.time;
  t.target = null;
  t.beamT = 0;
  refresh(w, t);
  if (t.kind === 'barracks') {
    const rally = t.rally;
    disband(w, t);
    t.rally = rally;
    muster(w, t);
  }
}

export function disband(w, t) {
  for (const s of w.soldiers) {
    if (s.tower === t && !s.gone) {
      leave(w, s);
      s.gone = true;
    }
  }
}

function muster(w, t) {
  for (let i = 0; i < SQUAD; i++) {
    makeSoldier(w, {
      x: t.x + (i - 1) * 9, y: t.y + 14, rally: t.rally, slot: i, unit: t.stats.unit, tower: t,
      look: t.branch ? `soldier-${t.branch}` : `soldier-${t.tier}`,
    });
  }
}

// The closest bit of road, so a new squad is useful without any orders.
function defaultRally(w, t) {
  let best = null;
  for (const p of w.paths) {
    const n = p.nearest(t.x, t.y);
    if (!best || n.dist < best.dist) best = n;
  }
  return { x: best.x, y: best.y };
}

export function setRally(w, t, x, y) {
  if (t.kind !== 'barracks') return false;
  let best = null;
  for (const p of w.paths) {
    const n = p.nearest(x, y);
    if (!best || n.dist < best.dist) best = n;
  }
  if (!best || best.dist > 62 || !within(best, t, t.stats.range)) return false;
  t.rally = { x: best.x, y: best.y };
  for (const s of w.soldiers) {
    if (s.tower !== t || s.gone) continue;
    leave(w, s);
    s.post = postOf(t.rally, s.slot);
  }
  return true;
}

// Furthest along the road wins, with a nudge towards targets the tower is good at.
function pick(w, t, range, score) {
  let best = null;
  let low = Infinity;
  const r2 = range * range;
  for (const e of w.enemies) {
    if (!alive(e) || (e.flying && !t.stats.air)) continue;
    if (near2(e.x, e.y, t.x, t.y) > r2) continue;
    if (e.x < -40 || e.x > 1320) continue;
    const q = remaining(w, e) + (score ? score(e) : 0);
    if (q < low) {
      low = q;
      best = e;
    }
  }
  return best;
}

const spread = {
  frost: (e) => (e.slowT > 0.5 ? 500 : 0) + (e.freezeT > 0 ? 300 : 0),
  alchemy: (e) => (e.poolT > 0 ? 420 : 0),
};

const KIND_SHOT = {
  archer: { kind: 'arrow', speed: 640, arc: 26 },
  mage: { kind: 'bolt', speed: 430, arc: 0 },
  cannon: { kind: 'ball', speed: 310, arc: 90 },
  frost: { kind: 'shard', speed: 480, arc: 10 },
  alchemy: { kind: 'flask', speed: 300, arc: 80 },
};

export const muzzle = (t) => ({
  archer: 62 + t.tier * 5, mage: 74 + t.tier * 6, cannon: 34 + t.tier * 3,
  frost: 66 + t.tier * 5, alchemy: 60 + t.tier * 4, barracks: 30,
}[t.kind]);

export function stepTowers(w, dt) {
  for (const t of w.towers) {
    if (t.burnT > 0) {
      t.burnT -= dt;
      t.target = null;
      t.beamT = 0;
      if (t.burnT <= 0) w.emit('doused', { x: t.x, y: t.y, tower: t.id });
      continue;
    }
    if (t.kind === 'barracks') continue;
    const s = t.stats;
    if (s.beam) stepBeam(w, t, s, dt);
    else if (s.flame) stepFlame(w, t, s, dt);
    else if (s.aura) stepAura(w, t, s, dt);
    else stepGun(w, t, s, dt);
    if (s.curse) stepCurse(w, t, s, dt);
  }
}

function stepGun(w, t, s, dt) {
  if (t.cd > 0) t.cd -= dt;
  if (t.cd > 0) return;
  const e = pick(w, t, s.range, spread[t.kind]);
  if (!e) return;
  t.cd = s.rate;
  t.shotT = w.time;
  t.shots++;
  t.aim = Math.atan2(e.y - t.y, e.x - t.x);
  if (s.lance) return throwLance(w, t, s, e);

  const look = KIND_SHOT[t.kind];
  const from = { x: t.x, y: t.y, z: muzzle(t) };
  const targets = [e];
  if (s.multi) {
    const others = w.enemies
      .filter((o) => o !== e && alive(o) && within(o, t, s.range) && o.x > -40)
      .sort((a, b) => remaining(w, a) - remaining(w, b));
    targets.push(...others.slice(0, s.multi - 1));
    while (targets.length < s.multi) targets.push(targets[targets.length % Math.max(1, others.length + 1)]);
  }
  targets.forEach((o, i) => {
    const crit = s.crit && t.shots % s.crit.every === 0;
    let dmg = w.rng.range(s.dmg[0], s.dmg[1]);
    if (crit) dmg *= s.crit.mul;
    const shot = {
      ...look, from, target: o, dmg, type: TOWERS[t.kind].type, tower: t, air: s.air,
      pierce: crit ? 1 : s.pierce, crit, poison: s.poison ?? null, slow: s.slow ?? null,
      splash: s.splash ?? 0, pool: s.pool ?? null, cluster: s.cluster ?? null, tier: t.tier, branch: t.branch,
      delay: i * 0.05,
    };
    if (t.kind === 'cannon' || t.kind === 'alchemy') {
      const spot = lead(w, t, o, look.speed);
      shot.target = null;
      shot.to = spot;
    }
    launch(w, shot);
  });
  w.emit('shoot', { kind: t.kind, branch: t.branch, tier: t.tier, x: t.x, y: t.y, z: from.z, aim: t.aim });
}

// Lobbed shots aim at where the target will be when they land.
function lead(w, t, e, speed) {
  const time = Math.max(0.35, Math.hypot(e.x - t.x, e.y - t.y) / speed);
  let v = e.held || e.freezeT > 0 ? 0 : e.chicken ? 50 : e.def.speed;
  if (e.slowT > 0) v *= e.slowMul;
  const p = w.paths[e.path].at(e.dist + v * time);
  return { x: p.x - p.ty * e.lane, y: p.y + p.tx * e.lane };
}

function throwLance(w, t, s, e) {
  const dx = Math.cos(t.aim);
  const dy = Math.sin(t.aim);
  const hit = [];
  for (const o of w.enemies) {
    if (!alive(o) || (o.flying && !s.air)) continue;
    const px = o.x - t.x;
    const py = o.y - t.y;
    const along = px * dx + py * dy;
    if (along < 0 || along > s.lance.length) continue;
    if (Math.abs(px * dy - py * dx) < s.lance.width + o.r * 0.5) hit.push(o);
  }
  w.emit('lance', {
    x: t.x, y: t.y, z: muzzle(t), aim: t.aim, length: s.lance.length, tz: bodyZ(e),
  });
  for (const o of hit) {
    const bonus = o.slowT > 0 || o.freezeT > 0 ? s.lance.bonus : 1;
    hurt(w, o, w.rng.range(s.dmg[0], s.dmg[1]) * bonus, 'magic', { tower: t });
    if (!o.gone) slow(o, s.slow.mul, s.slow.time);
    w.emit('hit', { kind: 'shard', x: o.x, y: o.y, z: bodyZ(o) });
  }
}

function stepBeam(w, t, s, dt) {
  let e = t.target !== null ? w.enemyById(t.target) : null;
  if (!e || !alive(e) || !within(e, t, s.range * 1.06)) {
    e = pick(w, t, s.range, (o) => (o.hp > 250 ? -160 : 0));
    t.target = e ? e.id : null;
    t.beamT = 0;
    if (e) w.emit('beam', { x: t.x, y: t.y });
  }
  if (!e) return;
  t.beamT += dt;
  t.shotT = w.time;
  t.aim = Math.atan2(e.y - t.y, e.x - t.x);
  const k = clamp(t.beamT / s.beam.ramp, 0, 1);
  hurt(w, e, (s.beam.from + (s.beam.to - s.beam.from) * k) * dt, 'magic', { dot: true, tower: t });
}

function stepFlame(w, t, s, dt) {
  const e = pick(w, t, s.range);
  if (!e) return;
  const want = Math.atan2(e.y - t.y, e.x - t.x);
  let turn = want - t.aim;
  while (turn > Math.PI) turn -= Math.PI * 2;
  while (turn < -Math.PI) turn += Math.PI * 2;
  t.aim += clamp(turn, -5 * dt, 5 * dt);
  if (w.time - t.flameT > 0.4) w.emit('flame', { x: t.x, y: t.y });
  t.flameT = w.time;
  t.shotT = w.time;
  for (const o of w.enemies) {
    if (!alive(o) || !within(o, t, s.range + o.r * 0.5)) continue;
    let off = Math.atan2(o.y - t.y, o.x - t.x) - t.aim;
    while (off > Math.PI) off -= Math.PI * 2;
    while (off < -Math.PI) off += Math.PI * 2;
    if (Math.abs(off) > s.flame.cone) continue;
    hurt(w, o, s.flame.dps * dt, 'blast', { dot: true, tower: t });
    o.burnT = Math.max(o.burnT, s.flame.burn.time);
    o.burnDps = Math.max(o.burnDps, s.flame.burn.dps);
  }
}

function stepAura(w, t, s, dt) {
  let any = false;
  t.freezeCd -= dt;
  const chill = t.freezeCd <= 0;
  for (const e of w.enemies) {
    if (!alive(e) || !within(e, t, s.range)) continue;
    any = true;
    slow(e, s.aura.slow, 0.25);
    if (chill) freeze(e, s.aura.freezeTime);
    hurt(w, e, s.aura.dps * dt, 'magic', { dot: true, tower: t });
  }
  if (any) t.shotT = w.time;
  if (chill) {
    if (any) {
      t.freezeCd = s.aura.freezeEvery;
      w.emit('chill', { x: t.x, y: t.y, r: s.range });
    } else {
      t.freezeCd = 0;
    }
  }
}

function stepCurse(w, t, s, dt) {
  t.curseCd -= dt;
  if (t.curseCd > 0) return;
  let best = null;
  for (const e of w.enemies) {
    if (!alive(e) || e.boss || e.chicken || e.hp < 60 || !within(e, t, s.range)) continue;
    if (!best || e.hp > best.hp) best = e;
  }
  if (!best) return;
  t.curseCd = s.curse.every;
  t.shotT = w.time;
  curse(w, best, s.curse.hp);
}
