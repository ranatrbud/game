import { alive, bodyZ, hurt, slow, splash } from './combat.js';
import { lerp, within } from './geo.js';

export function launch(w, o) {
  const to = o.target ? { x: o.target.x, y: o.target.y, z: bodyZ(o.target) } : { x: o.to.x, y: o.to.y, z: 0 };
  const far = Math.hypot(to.x - o.from.x, to.y - o.from.y);
  const s = {
    kind: o.kind, sx: o.from.x, sy: o.from.y, sz: o.from.z, tx: to.x, ty: to.y, tz: to.z,
    x: o.from.x, y: o.from.y, z: o.from.z, px: o.from.x, py: o.from.y, pz: o.from.z,
    t: 0, dur: o.dur ?? Math.max(o.arc > 40 ? 0.35 : 0.08, far / o.speed), arc: o.arc, delay: o.delay ?? 0,
    target: o.target ?? null, dmg: o.dmg, type: o.type, tower: o.tower ?? null, air: o.air ?? false,
    pierce: o.pierce ?? 0, crit: o.crit ?? false, poison: o.poison ?? null, slow: o.slow ?? null,
    splash: o.splash ?? 0, pool: o.pool ?? null, cluster: o.cluster ?? null, tier: o.tier ?? 1, branch: o.branch ?? null,
    gone: false,
  };
  w.shots.push(s);
  return s;
}

export function stepShots(w, dt) {
  // Shells that burst add bomblets while we loop, which is fine: they start next tick.
  const count = w.shots.length;
  for (let i = 0; i < count; i++) {
    const s = w.shots[i];
    if (s.delay > 0) {
      s.delay -= dt;
      continue;
    }
    const e = s.target;
    if (e && !e.gone) {
      s.tx = e.x;
      s.ty = e.y;
      s.tz = bodyZ(e);
    }
    s.px = s.x;
    s.py = s.y;
    s.pz = s.z;
    s.t += dt / s.dur;
    const k = Math.min(1, s.t);
    s.x = lerp(s.sx, s.tx, k);
    s.y = lerp(s.sy, s.ty, k);
    s.z = lerp(s.sz, s.tz, k) + s.arc * 4 * k * (1 - k);
    if (s.t >= 1) {
      s.gone = true;
      land(w, s);
    }
  }
}

function land(w, s) {
  if (s.pool) {
    splash(w, s.tx, s.ty, s.splash, s.dmg, 'true', { tower: s.tower });
    w.zones.push({ x: s.tx, y: s.ty, r: s.pool.r, t: s.pool.time, life: s.pool.time, ...s.pool, time: undefined, tower: s.tower, seed: w.rng.next() });
    w.emit('smash', { x: s.tx, y: s.ty, r: s.pool.r, branch: s.branch });
    return;
  }
  if (s.splash > 0) {
    const n = splash(w, s.tx, s.ty, s.splash, s.dmg, s.type, { air: s.air, slow: s.slow, tower: s.tower });
    if (s.kind === 'shard') w.emit('hit', { kind: 'shard', x: s.tx, y: s.ty, z: s.tz });
    else w.emit('boom', { x: s.tx, y: s.ty, r: s.splash, kind: s.kind, n });
    if (s.cluster) burst(w, s);
    return;
  }
  const e = s.target;
  if (e && alive(e)) {
    hurt(w, e, s.dmg, s.type, { pierce: s.pierce, tower: s.tower });
    if (s.poison && !e.gone) {
      e.poisonT = s.poison.time;
      e.poisonDps = Math.max(e.poisonDps, s.poison.dps);
    }
    if (s.slow && !e.gone) slow(e, s.slow.mul, s.slow.time);
    w.emit('hit', { kind: s.kind, x: s.x, y: s.y, z: s.z, crit: s.crit });
  } else {
    w.emit('miss', { kind: s.kind, x: s.tx, y: s.ty, z: 0 });
  }
}

function burst(w, s) {
  const c = s.cluster;
  const turn = w.rng.range(0, Math.PI * 2);
  for (let i = 0; i < c.count; i++) {
    const a = turn + (i / c.count) * Math.PI * 2;
    const d = c.spread * w.rng.range(0.7, 1.1);
    launch(w, {
      kind: 'bomblet', from: { x: s.tx, y: s.ty, z: 4 }, to: { x: s.tx + Math.cos(a) * d, y: s.ty + Math.sin(a) * d * 0.8 },
      speed: 160, arc: 60, dur: 0.45 + i * 0.05, dmg: w.rng.range(c.dmg[0], c.dmg[1]), type: 'blast', splash: c.r, tower: s.tower,
    });
  }
}

export function stepZones(w, dt) {
  // Overlapping pools do not add up: a monster only feels the strongest one.
  for (const e of w.enemies) {
    if (!alive(e) || e.flying) continue;
    let best = null;
    for (const z of w.zones) if ((!best || z.dps > best.dps) && within(e, z, z.r + e.r * 0.4)) best = z;
    if (!best) continue;
    e.poolT = 0.35;
    for (const z of w.zones) {
      if (!z.shred && !z.gild) continue;
      if (!within(e, z, z.r + e.r * 0.4)) continue;
      if (z.shred) {
        e.acidT = 3;
        e.acidShred = z.shred;
      }
      if (z.gild) {
        e.gildT = 0.6;
        e.gild = z.gild;
      }
    }
    hurt(w, e, best.dps * dt, 'true', { dot: true, tower: best.tower });
  }
  for (const z of w.zones) z.t -= dt;
}
