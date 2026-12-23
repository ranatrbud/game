// Everything the player keeps, in one localStorage key. If storage is missing or
// blocked (private mode, some in-app browsers) the game runs on memory instead.
import { UPGRADES, UPGRADE_COSTS } from '../data/upgrades.js';

export const KEY = 'dan-nee-ham-phan';
export const VERSION = 1;
const STAGES = 10;

const fresh = () => ({
  v: VERSION,
  stars: {}, // stage -> best stars
  hearts: {}, // stage -> best hearts left
  upgrades: {}, // line -> steps owned
  met: [], // monsters seen, for the almanac
  tips: [], // one-time hints already shown
  settings: { sound: true, music: true, shake: true, fast: false },
  run: null, // checkpoint of a stage in progress
  kills: 0,
});

const int = (v, lo, hi, or) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : or);
const list = (v) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string'))] : []);

// Accepts whatever was stored and returns something the game can trust.
export function clean(raw) {
  const d = fresh();
  if (!raw || typeof raw !== 'object') return d;
  for (let s = 1; s <= STAGES; s++) {
    const stars = int(raw.stars?.[s], 0, 3, 0);
    if (stars) d.stars[s] = stars;
    const hearts = int(raw.hearts?.[s], 0, 99, 0);
    if (hearts) d.hearts[s] = hearts;
  }
  for (const line of UPGRADES) {
    const n = int(raw.upgrades?.[line.id], 0, line.steps.length, 0);
    if (n) d.upgrades[line.id] = n;
  }
  if (spent(d.upgrades) > total(d.stars)) d.upgrades = {};
  d.met = list(raw.met);
  d.tips = list(raw.tips);
  for (const k of Object.keys(d.settings)) {
    if (typeof raw.settings?.[k] === 'boolean') d.settings[k] = raw.settings[k];
  }
  d.kills = int(raw.kills, 0, 1e9, 0);
  const run = raw.run;
  if (run && int(run.level, 1, STAGES, 0) === run.level && Array.isArray(run.towers) && run.hearts > 0 && Number.isFinite(run.gold)) {
    d.run = run;
  }
  return d;
}

const total = (stars) => Object.values(stars).reduce((a, b) => a + b, 0);
const spent = (owned) =>
  UPGRADES.reduce((sum, l) => sum + UPGRADE_COSTS.slice(0, owned[l.id] ?? 0).reduce((a, b) => a + b, 0), 0);

export class Save {
  constructor(storage) {
    this.storage = storage === undefined ? findStorage() : storage;
    this.data = fresh();
    this.load();
  }

  get persistent() {
    return !!this.storage;
  }

  load() {
    try {
      const text = this.storage?.getItem(KEY);
      this.data = clean(text ? JSON.parse(text) : null);
    } catch {
      this.data = fresh();
    }
  }

  write() {
    try {
      this.storage?.setItem(KEY, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }

  get totalStars() {
    return total(this.data.stars);
  }

  get freeStars() {
    return this.totalStars - spent(this.data.upgrades);
  }

  // The furthest stage the player may enter.
  get reached() {
    let s = 1;
    while (s < STAGES && this.data.stars[s]) s++;
    return s;
  }

  record(stage, stars, hearts, kills = 0) {
    const d = this.data;
    const better = stars > (d.stars[stage] ?? 0);
    d.stars[stage] = Math.max(stars, d.stars[stage] ?? 0);
    d.hearts[stage] = Math.max(hearts, d.hearts[stage] ?? 0);
    d.kills += kills;
    d.run = null;
    this.write();
    return better;
  }

  keepRun(checkpoint) {
    this.data.run = checkpoint;
    this.write();
  }

  buy(lineId) {
    const line = UPGRADES.find((l) => l.id === lineId);
    const have = this.data.upgrades[lineId] ?? 0;
    if (!line || have >= line.steps.length || this.freeStars < UPGRADE_COSTS[have]) return false;
    this.data.upgrades[lineId] = have + 1;
    this.write();
    return true;
  }

  resetUpgrades() {
    this.data.upgrades = {};
    this.write();
  }

  meet(type) {
    if (this.data.met.includes(type)) return false;
    this.data.met.push(type);
    this.write();
    return true;
  }

  // True the first time a hint is asked for.
  firstTime(tip) {
    if (this.data.tips.includes(tip)) return false;
    this.data.tips.push(tip);
    this.write();
    return true;
  }

  set(key, value) {
    this.data.settings[key] = value;
    this.write();
  }

  wipe() {
    const { settings } = this.data;
    this.data = { ...fresh(), settings };
    this.write();
  }
}

function findStorage() {
  try {
    const s = globalThis.localStorage;
    const probe = `${KEY}.probe`;
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}
