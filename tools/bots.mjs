// Pretend players for tuning the difficulty. The Novice buys whatever it can afford
// and puts it anywhere. The Planner looks at what is coming, works out which purchase
// covers the biggest hole in the defence, learns from what got through, and uses its
// spells with care. Blur its judgement and it turns into an ordinary player.
import { ENEMIES } from '../public/js/data/enemies.js';
import { SPELLS, spellPower } from '../public/js/data/spells.js';
import { MAX_TIER, TOWERS, towerStats } from '../public/js/data/towers.js';
import { UPGRADES, UPGRADE_COSTS } from '../public/js/data/upgrades.js';
import { alive, canBlock, remaining } from '../public/js/sim/combat.js';
import { near2 } from '../public/js/sim/geo.js';

const pickOne = (rng, list) => list[Math.floor(rng.next() * list.length)];
const mean = ([a, b]) => (a + b) / 2;

// Buys permanent upgrades with `stars`, in a random but legal order.
export function spendStars(stars, rng) {
  const owned = {};
  let left = stars;
  for (;;) {
    const open = UPGRADES.filter(({ id, steps }) => (owned[id] ?? 0) < steps.length && UPGRADE_COSTS[owned[id] ?? 0] <= left);
    if (!open.length) return owned;
    // People finish what they started more often than not.
    const begun = open.filter(({ id }) => owned[id]);
    const { id } = pickOne(rng, begun.length && rng.next() < 0.5 ? begun : open);
    left -= UPGRADE_COSTS[owned[id] ?? 0];
    owned[id] = (owned[id] ?? 0) + 1;
  }
}

const kindsOpen = (w) => Object.keys(TOWERS).filter((k) => w.towerUnlocked(k));

function* upgradesOf(w, t) {
  if (t.tier >= w.tierCap || t.tier >= MAX_TIER) return;
  for (const branch of t.tier === MAX_TIER - 1 ? ['a', 'b'] : [null]) yield { t, branch, cost: w.upgradeCost(t, branch) };
}

// ---- the beginner -----------------------------------------------------------------

export class Novice {
  constructor(w, rng) {
    this.w = w;
    this.rng = rng;
    this.shop = 0;
    this.casts = {};
    this.tap = 0;
  }

  act(dt) {
    const { w, rng } = this;
    if (w.phase === 'prep') {
      while (this.buy());
      w.callWave();
      return;
    }
    if ((this.shop -= dt) <= 0) {
      this.shop = rng.range(2, 5);
      this.buy();
    }
    for (const id of Object.keys(SPELLS)) {
      if (!w.spellReady(id)) continue;
      const seen = w.enemies.filter((e) => alive(e) && e.dist > 220 && (id !== 'militia' || canBlock(e)));
      if (seen.length < (id === 'freeze' ? 4 : 1)) continue;
      this.casts[id] = (this.casts[id] ?? rng.range(2, 9)) - dt;
      if (this.casts[id] > 0) continue;
      const e = pickOne(rng, seen);
      if (w.cast(id, e.x, e.y)) this.casts[id] = undefined;
    }
    if ((this.tap -= dt) <= 0) {
      const hot = w.towers.find((t) => t.burnT > 0 && t.burnT < 5.8);
      if (hot) w.douse(hot);
      this.tap = 0.3;
    }
  }

  buy() {
    const { w, rng } = this;
    const free = w.plots.filter((p) => !p.tower);
    const kinds = kindsOpen(w).filter((k) => w.buildCost(k) <= w.gold);
    const raises = w.towers.flatMap((t) => [...upgradesOf(w, t)]).filter((u) => u.cost <= w.gold);
    const canBuild = free.length && kinds.length;
    if (canBuild && (!raises.length || rng.next() < 0.6)) return !!w.build(pickOne(rng, free).id, pickOne(rng, kinds));
    if (!raises.length) return false;
    const u = pickOne(rng, raises);
    return w.upgrade(u.t, u.branch);
  }
}

// ---- the thinker ---------------------------------------------------------------------

const CELL = 12;
const reach = new Map();

// Which stretches of each road a tower on this plot can see.
function covered(w, plot, range) {
  const key = `${w.level.id}:${plot.x}:${plot.y}:${Math.round(range)}`;
  let c = reach.get(key);
  if (!c) {
    c = w.paths.map((path) => {
      const cells = [];
      for (let i = 0; i * CELL < path.length; i++) {
        const p = path.at(i * CELL);
        if (p.x > -30 && p.x < 1310 && near2(p.x, p.y, plot.x, plot.y) <= range * range) cells.push(i);
      }
      return cells;
    });
    reach.set(key, c);
  }
  return c;
}

// A monster and everything that falls out of it.
function family(type, n) {
  const d = ENEMIES[type];
  const list = [{ type, n: n * (d.revive ? 1 + d.revive.hp : 1) }];
  if (d.split) list.push(...family(d.split.type, n * d.split.count));
  if (d.summon) list.push({ type: d.summon.type, n: n * 4 });
  if (d.horn) list.push({ type: d.horn.type, n: n * 15 });
  return list;
}

export class Planner {
  // noise  how far off its opinions are        sight  how much later waves count
  // brave  how safe it must feel to call early   react  seconds before it does anything about fire
  // The rest corrects its arithmetic, and was found by letting many planners compete.
  constructor(w, rng, { noise = 0.2, brave = 2.4, react = 0.7, sight = 0.66, aim = 1, like = {}, hold = 0.17, enough = 1.2, thrift = 0.82 } = {}) {
    Object.assign(this, { w, rng, noise, brave, react, sight, aim, like, hold, enough, thrift });
    this.scars = { air: 1, ground: 1 };
    this.shop = 0;
    this.look = 0;
    this.tap = 0;
    this.saving = null;
    this.planned = -1;
    this.noises = new Map();
  }

  act(dt) {
    const { w } = this;
    if (this.planned !== w.wave) {
      this.planned = w.wave;
      this.learn();
      this.threat = this.forecast();
      this.noises.clear();
      this.saving = null;
      for (const t of w.towers) if (t.kind === 'barracks') this.station(t);
    }
    if ((this.shop -= dt) <= 0) {
      this.shop = 1.5;
      for (let i = 0; i < 12 && this.invest(); i++);
    }
    if (w.phase === 'prep') {
      w.callWave();
      return;
    }
    if (w.canCall && w.timer > 2 && !w.enemies.length && this.ready() >= this.brave) w.callWave();
    if ((this.look -= dt) <= 0) {
      this.look = 0.25;
      this.magic();
    }
    if ((this.tap -= dt) <= 0) {
      this.tap = 0.18;
      const hot = w.towers.filter((t) => t.burnT > 0 && t.burnT < 7 - this.react).sort((a, b) => b.spent - a.spent)[0];
      if (hot) w.douse(hot);
    }
  }

  // Whatever got through last time worries it more from now on.
  learn() {
    const { w } = this;
    const lost = w.lostTo ?? {};
    const air = Object.entries(lost).reduce((s, [t, n]) => s + (ENEMIES[t].flying ? n : 0), 0);
    const ground = Object.entries(lost).reduce((s, [t, n]) => s + (ENEMIES[t].flying ? 0 : n), 0);
    this.scars = { air: 1 + Math.min(2, air * 0.3), ground: 1 + Math.min(2, ground * 0.15) };
  }

  // ---- what is coming -------------------------------------------------------------

  forecast() {
    const { w } = this;
    const list = [];
    let weight = 1;
    for (let i = w.wave; i < w.waves; i++) {
      for (const [type, count, every = 1, , road = 0] of w.level.waves[i]) {
        const roads = road === -1 ? w.paths.map((_, r) => r) : [road];
        for (const r of roads) {
          const n = count / roads.length;
          const gap = every * roads.length;
          for (const f of family(type, n)) {
            const d = ENEMIES[f.type];
            list.push({
              wave: i, road: r, type: f.type, d, n: f.n, span: (n - 1) * gap, pool: f.n * d.hp,
              gap: f.type === type ? d.speed * gap : 22,
              weight: weight * f.n * d.hearts * (d.boss ? 1.5 : 1) * this.scars[d.flying ? 'air' : 'ground'],
            });
          }
        }
      }
      weight *= this.sight;
    }
    return list;
  }

  // ---- what a tower is worth --------------------------------------------------------

  // Damage per second against one kind of monster, everything it hits included.
  dps(kind, s, g) {
    const { d } = g;
    if (d.flying && !s.air) return 0;
    const near = (r) => 1 + Math.min(g.n - 1, (1.3 * r) / Math.max(12, g.gap)) * 0.8;
    const k = s.type === 'phys' ? 1 - d.armor * (1 - s.pierce) : s.type === 'blast' ? 1 - d.armor * 0.5 : s.type === 'magic' ? 1 - d.resist : 1;
    if (s.beam) {
      const long = Math.min(1, d.hp / 900);
      return (s.beam.from * 1.15 + (s.beam.to * 0.85 - s.beam.from) * long) * k;
    }
    if (s.flame) return (s.flame.dps * k + s.flame.burn.dps * 0.6) * Math.min(2.6, near(60));
    if (s.aura) return s.aura.dps * k * Math.min(6, near(s.range));
    if (s.unit) return 0;
    let hit = Math.min(mean(s.dmg) * k, d.hp);
    if (s.crit) hit = Math.min(mean(s.dmg) * (k * 0.75 + s.crit.mul * 0.25), d.hp);
    if (s.poison) hit += s.poison.dps * 2;
    if (s.pool) {
      const stay = Math.min(s.pool.time, (2 * s.pool.r) / d.speed);
      return ((hit + s.pool.dps * stay) * near(s.pool.r)) / s.rate;
    }
    let total = hit;
    if (s.lance) total = hit * Math.min(3.2, near(90)) * 1.2;
    else if (s.cluster) total = (hit + mean(s.cluster.dmg) * 1.4) * near(s.splash);
    else if (s.splash) total = hit * near(s.splash) * 0.85;
    if (s.multi) total *= Math.min(s.multi, 1 + (g.n - 1) * 0.6);
    let out = total / s.rate;
    if (s.curse && d.hp > 150 && !d.boss) out += (d.hp * 0.6) / s.curse.every;
    return out;
  }

  // The towers as they would be: a list of { kind, x, y, stats, cells }.
  plan(t, stats) {
    return { kind: t.kind, stats, x: t.x, y: t.y, cells: covered(this.w, t, stats.range), rally: t.rally ?? null };
  }

  // How well a team does against everything that is coming. Remembers the workings,
  // so that trying out one more gun does not mean starting over.
  survey(team) {
    const { w } = this;
    const guns = team.filter((t) => !t.stats.unit);
    const slows = guns.filter((t) => t.stats.slow || t.stats.aura);
    const squads = team.filter((t) => t.stats.unit);
    let total = 0;
    const groups = this.threat.map((g) => {
      const { d } = g;
      const plain = CELL / d.speed;
      const pace = new Float32Array(Math.ceil(w.paths[g.road].length / CELL)).fill(plain);
      for (const { stats: s, cells } of slows) {
        const raw = s.slow?.mul ?? s.aura.slow;
        const mul = d.boss ? 1 - (1 - raw) * 0.5 : raw;
        const crowd = Math.max(1, Math.min(g.n, (s.range * 1.6) / Math.max(20, g.gap)));
        const held = s.aura ? 1 : Math.min(1, ((s.slow.time / s.rate) * (1 + (s.splash ?? 40) / Math.max(20, g.gap))) / crowd);
        const slow = plain * (1 + (1 / mul - 1) * held);
        for (const i of cells[g.road]) if (slow > pace[i]) pace[i] = slow;
      }
      let power = 0;
      if (!d.flying && !d.ghost && !d.unstoppable) {
        for (const t of squads) {
          const at = this.cellAt(t.rally, g.road);
          if (at < 0) continue;
          const { unit } = t.stats;
          const last = Math.min(14, unit.hp / (1 - unit.armor) / Math.max(1, mean(d.dmg) / d.rate) / (d.sweep ? 2.2 : 1));
          const stop = Math.min(10, (3 * last * 1.5 * this.hold) / Math.max(1, g.n));
          pace[at] += stop;
          power += ((3 * mean(unit.dmg) * (1 - d.armor)) / unit.rate) * Math.min(3 * last, g.n * stop);
        }
      }
      const shares = new Map();
      for (const t of guns) {
        const p = this.work(t, g, pace);
        shares.set(t, p);
        power += p;
      }
      total += this.worth(g, power);
      return { pace, power, shares };
    });
    return { total, groups };
  }

  // Damage one gun does to a group while it walks by.
  work(t, g, pace) {
    const seen = t.cells[g.road];
    if (!seen.length) return 0;
    let time = g.span * 0.9;
    for (const i of seen) time += pace[i];
    return this.dps(t.kind, t.stats, g) * time;
  }

  // Towers waste shots on whatever is already dying, more so against small fry.
  worth(g, power) {
    const x = (power * (g.d.flying ? 0.55 : 0.75)) / g.pool;
    g.x = x;
    return g.weight * (1 - Math.exp(-this.enough * x));
  }

  // What changes if `now` takes the place of `before` (or joins, without one).
  gain(base, team, now, before) {
    const { stats } = now;
    if (stats.unit || stats.slow || stats.aura || before?.stats.slow) {
      const next = team.filter((t) => t !== before);
      next.push(now);
      return this.survey(next).total - base.total;
    }
    let sum = 0;
    this.threat.forEach((g, i) => {
      const b = base.groups[i];
      const power = b.power - (before ? b.shares.get(before) : 0) + this.work(now, g, b.pace);
      sum += this.worth(g, power);
    });
    return sum - base.total;
  }

  cellAt(rally, road) {
    if (!rally) return -1;
    const n = this.w.paths[road].nearest(rally.x, rally.y);
    return n.dist > 60 ? -1 : Math.floor(n.d / CELL);
  }

  team() {
    return this.w.towers.map((t) => this.plan(t, t.stats));
  }

  ready() {
    this.survey(this.team());
    return Math.min(...this.threat.filter((g) => g.wave === this.w.wave).map((g) => g.x));
  }

  // The best spot for a squad is where the most firepower overlaps.
  post(plot, range, team) {
    const { w } = this;
    let best = null;
    covered(w, plot, range * 0.97).forEach((cells, road) => {
      for (let j = 0; j < cells.length; j += 3) {
        const i = cells[j];
        let fire = 1;
        for (const t of team) if (!t.stats.unit && t.cells[road].includes(i)) fire += this.punch(t);
        const p = w.paths[road].at(i * CELL);
        const both = w.paths.filter((q) => q.nearest(p.x, p.y).dist < 40).length;
        const q = fire * (0.6 + 0.4 * both);
        if (!best || q > best.q) best = { q, x: p.x, y: p.y };
      }
    });
    return best;
  }

  punch(t) {
    return this.dps(t.kind, t.stats, { d: ENEMIES.orc, n: 6, gap: 50 });
  }

  station(t) {
    const at = this.post(t, t.stats.range, this.team().filter((o) => o.kind !== 'barracks'));
    if (at && Math.hypot(at.x - t.rally.x, at.y - t.rally.y) > 40) this.w.rally(t, at.x, at.y);
  }

  // ---- shopping ----------------------------------------------------------------------------

  // Opinions differ, but a player does not change theirs every second.
  taste(key) {
    if (!this.noises.has(key)) this.noises.set(key, Math.max(0.3, 1 + this.noise * (this.rng.next() + this.rng.next() + this.rng.next() - 1.5) * 1.6));
    return this.noises.get(key);
  }

  invest() {
    const { w } = this;
    if (w.gold < 70 || (this.saving && w.gold < this.saving)) return false;
    this.saving = null;
    const team = this.team();
    const base = this.survey(team);
    let best = null;
    let cheap = null;
    const weigh = (key, cost, now, before, act) => {
      const gain = (this.gain(base, team, now, before) / cost ** this.thrift) * this.taste(key) * (this.like[now.kind] ?? 1);
      if (!(gain > 0)) return;
      if (!best || gain > best.gain) best = { gain, cost, act };
      if (cost <= w.gold && (!cheap || gain > cheap.gain)) cheap = { gain, cost, act };
    };
    for (const p of w.plots) {
      if (p.tower) continue;
      for (const kind of kindsOpen(w)) {
        const cost = w.buildCost(kind);
        if (cost > w.gold + 90) continue;
        const stats = towerStats(kind, 1, null, w.mods);
        const t = this.plan({ kind, x: p.x, y: p.y }, stats);
        if (kind === 'barracks') t.rally = this.post(p, stats.range, team);
        weigh(`${p.id}${kind}`, cost, t, null, () => {
          const built = w.build(p.id, kind);
          if (built?.rally) this.station(built);
          return !!built;
        });
      }
    }
    w.towers.forEach((t, i) => {
      for (const { branch, cost } of upgradesOf(w, t)) {
        if (cost > w.gold + 140 || t.burnT > 0) continue;
        const next = this.plan(t, towerStats(t.kind, t.tier + 1, branch, w.mods));
        weigh(`${t.id}${t.tier}${branch}`, cost, next, team[i], () => w.upgrade(t, branch));
      }
    });
    if (!best) return false;
    if (best.cost <= w.gold) return best.act();
    if (cheap && cheap.gain > best.gain * 0.75) return cheap.act();
    this.saving = best.cost;
    return false;
  }

  // ---- spells ---------------------------------------------------------------------------------

  magic() {
    const { w } = this;
    const foes = w.enemies.filter((e) => alive(e) && e.x > 0 && e.x < 1280);
    if (!foes.length) return;
    const power = spellPower(w.stage);
    const lastLeg = (e) => remaining(w, e) < 330;
    if (w.spellReady('meteor')) {
      const each = mean(SPELLS.meteor.dmg) * power * 2.2;
      let best = null;
      for (const e of foes) {
        let sum = 0;
        for (const o of foes) if (near2(o.x, o.y, e.x, e.y) < 80 * 80) sum += Math.min(o.hp, each) * (lastLeg(o) ? 1.8 : 1);
        if (!best || sum > best.sum) best = { sum, e };
      }
      if (best.sum > each * 2.4 * this.aim || (lastLeg(best.e) && best.sum > each * 0.5)) {
        const e = best.e;
        const p = w.paths[e.path].at(e.dist + (e.held || e.freezeT > 0 ? 0 : e.def.speed * (e.slowT > 0 ? e.slowMul : 1) * 0.75));
        w.cast('meteor', p.x, p.y);
      }
    }
    if (w.spellReady('militia')) {
      const run = foes.filter((e) => canBlock(e) && !e.held).sort((a, b) => remaining(w, a) - remaining(w, b))[0];
      if (run && remaining(w, run) < 700) {
        const p = w.paths[run.path].at(run.dist + run.def.speed * 0.5 + 14);
        w.cast('militia', p.x, p.y);
      }
    }
    if (w.spellReady('freeze')) {
      const late = foes.filter(lastLeg).reduce((s, e) => s + e.hearts, 0);
      if (late >= 4 || foes.length >= 14) w.cast('freeze', 640, 320);
    }
  }
}
