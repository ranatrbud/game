import { Path } from '../core/path.js';
import { Rng } from '../core/rng.js';
import { SPELLS, SPELL_ORDER } from '../data/spells.js';
import { MAX_TIER, TOWERS, towerCost } from '../data/towers.js';
import { BASE_MODS } from '../data/upgrades.js';
import { release, spawnEnemy } from './combat.js';
import { stepEnemies } from './enemies.js';
import { stepShots, stepZones } from './shots.js';
import { stepSoldiers } from './soldiers.js';
import { castSpell } from './spells.js';
import { buildTower, disband, nextCost, raise, refresh, setRally, stepTowers } from './towers.js';

const roads = new Map();
export function roadsOf(level) {
  if (!roads.has(level.id)) roads.set(level.id, level.paths.map((p) => new Path(p)));
  return roads.get(level.id);
}

// Stars depend on the hearts the stage is designed around, so the "+2 hearts"
// upgrade is a cushion rather than a moving goalpost.
export function starLimits(level) {
  return { three: Math.ceil(level.hearts * 0.85), two: Math.ceil(level.hearts * 0.5) };
}

export function starsFor(level, hearts) {
  if (hearts <= 0) return 0;
  const { three, two } = starLimits(level);
  return hearts >= three ? 3 : hearts >= two ? 2 : 1;
}

export const EARLY_GOLD = 1; // gold per second saved by calling a wave early

export class World {
  constructor(level, { mods = BASE_MODS, seed = 1, unlocked = 10, quiet = false } = {}) {
    this.level = level;
    this.stage = level.id;
    this.mods = mods;
    this.unlocked = Math.max(unlocked, level.id);
    this.quiet = quiet;
    this.rng = new Rng(seed);
    this.paths = roadsOf(level);
    this.plots = level.plots.map(([x, y], id) => ({ id, x, y, tower: null }));

    this.time = 0;
    this.nextId = 1;
    this.phase = 'prep'; // prep -> play -> won | lost
    this.maxHearts = level.hearts + mods.extraHearts;
    this.hearts = this.maxHearts;
    this.gold = level.gold + mods.startGold;
    this.spareGold = 0;
    this.wave = 0; // waves started so far
    this.timer = null; // seconds until the next wave comes by itself
    this.queue = [];
    this.endT = 0;

    this.enemies = [];
    this.towers = [];
    this.soldiers = [];
    this.shots = [];
    this.zones = [];
    this.events = [];
    this.seen = new Set();
    this.cooldowns = Object.fromEntries(SPELL_ORDER.map((id) => [id, 0]));
    this.stats = { kills: 0, killed: {}, leaked: 0, earned: 0, spent: 0, built: 0, spells: 0, early: 0 };
    this.checkpoint = null;
  }

  emit(type, data) {
    if (!this.quiet) this.events.push({ type, ...data });
  }

  drain() {
    const list = this.events;
    this.events = [];
    return list;
  }

  enemyById(id) {
    for (const e of this.enemies) if (e.id === id) return e.gone ? null : e;
    return null;
  }

  soldierById(id) {
    for (const s of this.soldiers) if (s.id === id) return s.gone || s.dead ? null : s;
    return null;
  }

  // ---- time -------------------------------------------------------------

  step(dt) {
    this.time += dt;
    if (this.phase === 'won' || this.phase === 'lost') {
      stepSoldiers(this, dt);
      stepEnemies(this, dt);
      stepShots(this, dt);
      this.sweep();
      return;
    }
    for (const id of SPELL_ORDER) if (this.cooldowns[id] > 0) this.cooldowns[id] = Math.max(0, this.cooldowns[id] - dt);
    if (this.phase === 'play') this.stepWaves(dt);
    stepTowers(this, dt);
    stepSoldiers(this, dt);
    stepEnemies(this, dt);
    stepShots(this, dt);
    stepZones(this, dt);
    this.sweep();
    this.checkWin(dt);
  }

  sweep() {
    const keep = (o) => !o.gone;
    if (this.enemies.some((o) => o.gone)) this.enemies = this.enemies.filter(keep);
    if (this.soldiers.some((o) => o.gone)) this.soldiers = this.soldiers.filter(keep);
    if (this.shots.some((o) => o.gone)) this.shots = this.shots.filter(keep);
    if (this.zones.some((z) => z.t <= 0)) this.zones = this.zones.filter((z) => z.t > 0);
  }

  // ---- waves ------------------------------------------------------------

  get waves() {
    return this.level.waves.length;
  }

  get canCall() {
    return this.wave < this.waves && this.queue.length === 0 && (this.phase === 'prep' || this.phase === 'play');
  }

  // Which roads the next wave uses, and what is in it.
  preview() {
    const groups = this.level.waves[this.wave];
    if (!groups) return null;
    const roadsUsed = new Set();
    const mix = new Map();
    for (const [type, count, , , path = 0] of groups) {
      for (const p of path === -1 ? this.paths.keys() : [path]) roadsUsed.add(p);
      mix.set(type, (mix.get(type) ?? 0) + count);
    }
    return { roads: [...roadsUsed], mix: [...mix] };
  }

  callWave() {
    if (!this.canCall) return false;
    this.saveCheckpoint();
    if (this.timer > 0) {
      const saved = this.timer;
      const bonus = Math.floor(saved * EARLY_GOLD);
      if (bonus > 0) {
        this.gold += bonus;
        this.stats.earned += bonus;
        this.stats.early++;
        this.emit('early', { gold: bonus });
      }
      for (const id of SPELL_ORDER) this.cooldowns[id] = Math.max(0, this.cooldowns[id] - saved);
    }
    this.startWave();
    return true;
  }

  startWave() {
    this.phase = 'play';
    const groups = this.level.waves[this.wave];
    for (const [type, count, every = 1, wait = 0, path = 0] of groups) {
      for (let i = 0; i < count; i++) {
        const road = path === -1 ? i % this.paths.length : path;
        this.queue.push({ at: this.time + wait + i * every, type, road });
      }
    }
    this.queue.sort((a, b) => a.at - b.at);
    this.wave++;
    this.timer = null;
    this.emit('wave', { index: this.wave, last: this.wave === this.waves });
  }

  stepWaves(dt) {
    while (this.queue.length && this.queue[0].at <= this.time) {
      const s = this.queue.shift();
      spawnEnemy(this, s.type, s.road);
    }
    if (this.queue.length || this.wave >= this.waves) return;
    if (this.timer === null) {
      this.timer = this.level.rest;
      this.emit('waveReady', { index: this.wave });
    }
    this.timer -= dt;
    if (this.timer <= 0) {
      this.saveCheckpoint();
      this.startWave();
    }
  }

  checkWin(dt) {
    if (this.phase !== 'play' || this.wave < this.waves || this.queue.length || this.enemies.length) return;
    this.endT += dt;
    if (this.endT < 0.9) return;
    this.phase = 'won';
    this.checkpoint = null;
    this.emit('won', { stars: this.stars });
  }

  get stars() {
    return starsFor(this.level, this.hearts);
  }

  leak(e) {
    e.gone = true;
    e.leaked = true;
    release(this, e);
    if (e.owner !== null) {
      const boss = this.enemies.find((o) => o.id === e.owner);
      if (boss) boss.minions--;
    }
    this.stats.leaked++;
    const lost = Math.min(this.hearts, e.hearts);
    this.hearts -= lost;
    // Written into the checkpoint straight away: closing the game does not undo a leak.
    if (this.checkpoint) this.checkpoint.hearts = this.hearts;
    this.emit('leak', { hearts: lost, enemy: e.type, x: e.x, y: e.y });
    if (this.hearts <= 0 && this.phase === 'play') {
      this.phase = 'lost';
      this.checkpoint = null;
      this.emit('lost', {});
    }
  }

  // ---- money ------------------------------------------------------------

  earn(gold, x, y) {
    const total = gold * this.mods.goldMul + this.spareGold;
    const whole = Math.floor(total + 1e-6);
    this.spareGold = total - whole;
    if (whole <= 0) return;
    this.gold += whole;
    this.stats.earned += whole;
    this.emit('gold', { gold: whole, x, y });
  }

  pay(cost) {
    this.gold -= cost;
    this.stats.spent += cost;
  }

  // ---- the player's hands ----------------------------------------------

  get tierCap() {
    return this.level.maxTier;
  }

  towerUnlocked(kind) {
    return TOWERS[kind].unlock <= this.unlocked;
  }

  spellUnlocked(id) {
    return SPELLS[id].unlock <= this.unlocked;
  }

  get active() {
    return this.phase === 'prep' || this.phase === 'play';
  }

  buildCost(kind) {
    return towerCost(kind, 1, null, this.mods);
  }

  build(plotId, kind) {
    const plot = this.plots[plotId];
    const cost = this.buildCost(kind);
    if (!this.active || !plot || plot.tower || !this.towerUnlocked(kind) || this.gold < cost) return null;
    this.pay(cost);
    const t = buildTower(this, plot, kind);
    this.stats.built++;
    this.emit('build', { x: t.x, y: t.y, tower: t.id });
    return t;
  }

  upgradeCost(t, branch = null) {
    if (t.tier >= this.tierCap || t.tier >= MAX_TIER) return null;
    return nextCost(this, t, branch);
  }

  upgrade(t, branch = null) {
    const cost = this.upgradeCost(t, branch);
    if (!this.active || cost === null || this.gold < cost || t.burnT > 0) return false;
    this.pay(cost);
    t.spent += cost;
    raise(this, t, branch);
    this.emit('upgrade', { x: t.x, y: t.y, tower: t.id, tier: t.tier });
    return true;
  }

  sellValue(t) {
    return Math.floor(t.spent * this.mods.sellRate);
  }

  sell(t) {
    if (!this.active || t.burnT > 0) return 0;
    const value = this.sellValue(t);
    disband(this, t);
    this.towers.splice(this.towers.indexOf(t), 1);
    this.plots[t.plot].tower = null;
    this.gold += value;
    this.emit('sell', { x: t.x, y: t.y, gold: value });
    return value;
  }

  rally(t, x, y) {
    const ok = setRally(this, t, x, y);
    if (ok) this.emit('rally', { x: t.rally.x, y: t.rally.y });
    return ok;
  }

  // One tap on a burning tower. Enough taps put the fire out.
  douse(t) {
    if (!(t.burnT > 0)) return false;
    t.taps--;
    this.emit('splashWater', { x: t.x, y: t.y });
    if (t.taps <= 0) {
      t.burnT = 0;
      this.emit('doused', { x: t.x, y: t.y, tower: t.id });
    }
    return true;
  }

  spellReady(id) {
    return this.active && this.spellUnlocked(id) && this.cooldowns[id] <= 0;
  }

  cast(id, x, y) {
    return this.spellReady(id) && castSpell(this, id, x, y);
  }

  // ---- leaving and coming back ------------------------------------------

  saveCheckpoint() {
    this.checkpoint = {
      level: this.level.id,
      wave: this.wave,
      gold: this.gold,
      hearts: this.hearts,
      cooldowns: { ...this.cooldowns },
      stats: { ...this.stats, killed: { ...this.stats.killed } },
      towers: this.towers.map((t) => ({
        plot: t.plot, kind: t.kind, tier: t.tier, branch: t.branch, spent: t.spent,
        rally: t.rally ? [Math.round(t.rally.x), Math.round(t.rally.y)] : null,
      })),
    };
  }

  // Back to the moment before the saved wave, waiting for the player to start it.
  restore(c) {
    this.wave = c.wave;
    this.gold = c.gold;
    this.hearts = Math.min(c.hearts, this.maxHearts);
    Object.assign(this.cooldowns, c.cooldowns);
    this.stats = { ...this.stats, ...c.stats };
    for (const saved of c.towers) {
      const plot = this.plots[saved.plot];
      if (!plot || !TOWERS[saved.kind]) continue;
      const t = buildTower(this, plot, saved.kind);
      while (t.tier < Math.min(saved.tier, MAX_TIER)) raise(this, t, saved.branch ?? 'a');
      t.spent = saved.spent;
      refresh(this, t);
      if (saved.rally) setRally(this, t, saved.rally[0], saved.rally[1]);
    }
    this.sweep();
    this.saveCheckpoint();
    this.events.length = 0;
    return this;
  }
}
