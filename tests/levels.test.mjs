import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ENEMIES } from '../public/js/data/enemies.js';
import { LEVELS } from '../public/js/data/levels.js';
import { SPELLS } from '../public/js/data/spells.js';
import { TOWERS } from '../public/js/data/towers.js';
import { roadsOf } from '../public/js/sim/world.js';

const ROAD = 31; // half the width of a road
const PLOT = { rx: 41, ry: 28 };

test('there are ten stages in order, each with its own number of hearts by design', () => {
  assert.deepEqual(LEVELS.map((l) => l.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(LEVELS.map((l) => l.hearts), [20, 20, 18, 18, 20, 16, 18, 15, 12, 25]);
  assert.deepEqual(LEVELS.map((l) => l.waves.length), [6, 8, 9, 10, 11, 12, 12, 13, 14, 15]);
});

test('roads start off screen and end at one shared gate', () => {
  for (const level of LEVELS) {
    const roads = roadsOf(level);
    const ends = roads.map((r) => r.at(r.length));
    for (const [i, r] of roads.entries()) {
      const s = r.at(0);
      assert.ok(s.x < -120 || s.x > 1400 || s.y < -120, `stage ${level.id} road ${i} starts in view`);
      assert.ok(Math.hypot(ends[i].x - ends[0].x, ends[i].y - ends[0].y) < 8);
    }
  }
});

test('plots sit clear of the road, the gate, the buttons and each other', () => {
  for (const level of LEVELS) {
    const roads = roadsOf(level);
    const gate = roads[0].at(roads[0].length);
    for (const [i, [x, y]] of level.plots.entries()) {
      const name = `stage ${level.id} plot ${i}`;
      for (const r of roads) {
        for (let d = 0; d < r.length; d += 6) {
          const p = r.at(d);
          const inside = ((p.x - x) / (PLOT.rx + ROAD - 4)) ** 2 + ((p.y - y) / (PLOT.ry + ROAD - 4)) ** 2;
          assert.ok(inside > 1, `${name} touches the road at ${Math.round(p.x)},${Math.round(p.y)}`);
        }
      }
      assert.ok(Math.abs(x - gate.x) > 88 || y > gate.y + 60 || y < gate.y - 130, `${name} is under the gate`);
      assert.ok(x > 60 && x < 1220 && y > 110 && y < 600, `${name} is too close to an edge`);
      assert.ok(!(x < 330 && y > 520), `${name} is under the spell buttons`);
      for (const [j, [u, v]] of level.plots.entries()) {
        if (j > i) assert.ok(Math.abs(u - x) > 84 || Math.abs(v - y) > 72, `${name} overlaps plot ${j}`);
      }
    }
  }
});

test('every plot can reach a good stretch of road', () => {
  for (const level of LEVELS) {
    for (const [i, [x, y]] of level.plots.entries()) {
      let cover = 0;
      for (const r of roadsOf(level)) {
        for (let d = 0; d < r.length; d += 6) {
          const p = r.at(d);
          if ((p.x - x) ** 2 + ((p.y - y) / 0.82) ** 2 < 160 ** 2) cover += 6;
        }
      }
      assert.ok(cover > 170, `stage ${level.id} plot ${i} only covers ${cover}`);
    }
  }
});

test('waves use real monsters, real roads and sane timing', () => {
  for (const level of LEVELS) {
    for (const [i, wave] of level.waves.entries()) {
      for (const [type, count, every = 1, wait = 0, road = 0] of wave) {
        const at = `stage ${level.id} wave ${i + 1}`;
        assert.ok(ENEMIES[type], `${at}: ${type}`);
        assert.ok(count > 0 && every > 0 && wait >= 0, at);
        assert.ok(road === -1 || road < level.paths.length, `${at}: road ${road}`);
      }
    }
    if (level.boss) assert.ok(level.waves.at(-1).some(([t]) => t === level.boss), `stage ${level.id} boss`);
  }
});

test('the first stage only sends monsters that cost one heart', () => {
  for (const wave of LEVELS[0].waves) for (const [type] of wave) assert.equal(ENEMIES[type].hearts, 1);
});

test('something new opens up on the way', () => {
  const opened = [...Object.values(TOWERS), ...Object.values(SPELLS)].map((x) => x.unlock);
  for (const s of [1, 2, 3, 4, 5, 6]) assert.ok(opened.includes(s), `nothing new at stage ${s}`);
});
