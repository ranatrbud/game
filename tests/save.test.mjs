import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KEY, Save, clean } from '../public/js/core/save.js';
import { World } from '../public/js/sim/world.js';
import { FakeStorage, flat, run, world } from './helpers.mjs';

test('stars survive a reload and only ever go up', () => {
  const store = new FakeStorage();
  const a = new Save(store);
  a.record(1, 3, 20);
  a.record(1, 1, 4);
  a.record(2, 2, 12);
  const b = new Save(store);
  assert.deepEqual(b.data.stars, { 1: 3, 2: 2 });
  assert.equal(b.totalStars, 5);
  assert.equal(b.reached, 3);
});

test('stages open one at a time', () => {
  const s = new Save(new FakeStorage());
  assert.equal(s.reached, 1);
  s.record(1, 1, 1);
  assert.equal(s.reached, 2);
  for (let i = 2; i <= 10; i++) s.record(i, 1, 1);
  assert.equal(s.reached, 10);
});

test('upgrades cost stars and can be handed back', () => {
  const s = new Save(new FakeStorage());
  assert.equal(s.buy('archery'), false);
  s.record(1, 3, 20);
  assert.ok(s.buy('archery'));
  assert.ok(s.buy('archery'));
  assert.equal(s.freeStars, 0);
  assert.equal(s.buy('army'), false);
  s.resetUpgrades();
  assert.equal(s.freeStars, 3);
});

test('broken or tampered saves never crash the game', () => {
  for (const text of ['', 'nope', '[]', '{"stars":{"1":99,"44":3},"upgrades":{"archery":9},"run":{"level":3}}', 'null', '{"settings":null}']) {
    const store = new FakeStorage();
    store.setItem(KEY, text);
    const s = new Save(store);
    assert.ok(s.totalStars <= 30);
    assert.ok(s.freeStars >= 0);
    assert.equal(s.data.run, null);
  }
  assert.equal(clean({ stars: { 1: 99 } }).stars[1], 3);
});

test('without storage the game still remembers things until it closes', () => {
  const s = new Save(null);
  s.record(1, 2, 10);
  assert.equal(s.totalStars, 2);
  assert.equal(s.persistent, false);
});

test('a full disk does not stop play', () => {
  const store = new FakeStorage();
  const s = new Save(store);
  store.setItem = () => {
    throw new Error('QuotaExceededError');
  };
  s.record(1, 2, 10);
  assert.equal(s.totalStars, 2);
});

test('leaving mid-stage brings back towers, gold and hearts at the start of the wave', () => {
  const over = { id: 501, gold: 900, waves: [[['goblin', 2]], [['goblin', 2]], [['goblin', 2]]] };
  const w = world(over);
  const a = w.build(0, 'archer');
  w.upgrade(a);
  w.upgrade(a);
  w.upgrade(a, 'b');
  const b = w.build(1, 'barracks');
  w.rally(b, 700, 300);
  w.callWave();
  run(w, 14, () => w.wave === 2);
  const saved = JSON.parse(JSON.stringify(w.checkpoint));
  assert.equal(saved.wave, 1);

  const back = new World({ ...flat(over) }, {}).restore(saved);
  assert.equal(back.wave, 1);
  assert.equal(back.phase, 'prep');
  assert.equal(back.gold, saved.gold);
  assert.deepEqual(back.towers.map((t) => [t.kind, t.tier, t.branch]), [['archer', 4, 'b'], ['barracks', 1, null]]);
  assert.equal(back.sellValue(back.towers[0]), w.sellValue(a));
  assert.equal(Math.round(back.towers[1].rally.x), Math.round(b.rally.x));
  assert.equal(back.soldiers.length, 3);
  assert.ok(back.callWave());
  assert.equal(back.wave, 2);
});

test('hearts lost after the checkpoint stay lost', () => {
  const w = world({ id: 502, hearts: 9, waves: [[['wolf', 3, 0.3]], [['goblin', 1]]], rest: 60 });
  w.callWave();
  run(w, 25, () => w.stats.leaked === 3);
  assert.equal(w.hearts, 6);
  assert.equal(w.checkpoint.hearts, 6);
});
