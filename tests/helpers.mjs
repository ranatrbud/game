import { ENEMIES } from '../public/js/data/enemies.js';
import { World } from '../public/js/sim/world.js';

export const DT = 1 / 60;

// A straight 1200-unit road with one gate, so tests are easy to reason about.
export const flat = (over = {}) => ({
  id: 1, name: 'ทดสอบ', hearts: 20, gold: 5000, rest: 10, maxTier: 4,
  paths: [[[-160, 300], [200, 300], [600, 300], [1040, 300]]],
  plots: [[400, 220], [600, 220], [800, 220]],
  waves: [[['goblin', 1]], [['goblin', 1]]],
  ...over,
});

let n = 0;
export function world(over = {}, opt = {}) {
  // roadsOf() caches by id, so every test level gets its own.
  return new World({ ...flat(over), id: over.id ?? 1000 + n++ }, { unlocked: 10, ...opt });
}

export function run(w, seconds, until = () => false) {
  const end = w.time + seconds;
  while (w.time < end && !until(w)) w.step(DT);
  return w;
}

export const of = (w, type) => w.enemies.filter((e) => e.type === type);
export const types = Object.keys(ENEMIES);

export class FakeStorage {
  constructor() {
    this.map = new Map();
  }

  getItem(k) {
    return this.map.has(k) ? this.map.get(k) : null;
  }

  setItem(k, v) {
    this.map.set(k, String(v));
  }

  removeItem(k) {
    this.map.delete(k);
  }
}
