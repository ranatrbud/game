import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ENEMIES } from '../public/js/data/enemies.js';
import { computeMods } from '../public/js/data/upgrades.js';
import { hurt, kill, spawnEnemy, splash } from '../public/js/sim/combat.js';
import { curse } from '../public/js/sim/enemies.js';
import { starLimits, starsFor } from '../public/js/sim/world.js';
import { of, run, types, world } from './helpers.mjs';

test('each monster takes its own number of hearts when it gets through', () => {
  for (const type of types) {
    const w = world({ hearts: 50 });
    w.phase = 'play';
    const e = spawnEnemy(w, type, 0, w.paths[0].length - 6);
    w.leak(e);
    assert.equal(w.hearts, 50 - ENEMIES[type].hearts, type);
  }
});

test('hearts never go below zero and running out loses the stage', () => {
  const w = world({ hearts: 3 });
  w.callWave();
  w.leak(spawnEnemy(w, 'dragon', 0, 500));
  assert.equal(w.hearts, 0);
  assert.equal(w.phase, 'lost');
});

test('a slime splits in two, twice, and always costs the same hearts in total', () => {
  const w = world();
  w.phase = 'play';
  const total = () => w.enemies.filter((e) => !e.gone).reduce((s, e) => s + e.hearts, 0);
  kill(w, spawnEnemy(w, 'slime', 0, 500));
  w.sweep();
  assert.equal(of(w, 'slimeMid').length, 2);
  assert.equal(total(), ENEMIES.slime.hearts);
  for (const e of of(w, 'slimeMid')) kill(w, e);
  w.sweep();
  assert.equal(of(w, 'slimeSmall').length, 4);
  assert.equal(total(), ENEMIES.slime.hearts);
  for (const e of of(w, 'slimeSmall')) kill(w, e);
  w.sweep();
  assert.equal(w.enemies.length, 0);
});

test('the slime king gives back three big slimes worth his own hearts', () => {
  const w = world();
  w.phase = 'play';
  kill(w, spawnEnemy(w, 'slimeKing', 0, 500));
  w.sweep();
  assert.equal(of(w, 'slime').length, 3);
  assert.equal(3 * ENEMIES.slime.hearts, ENEMIES.slimeKing.hearts);
});

test('children are not caught by the blast that killed the parent', () => {
  const w = world();
  w.phase = 'play';
  const e = spawnEnemy(w, 'slime', 0, 500, { lane: 0 });
  splash(w, e.x, e.y, 200, 99999, 'true');
  w.sweep();
  const kids = of(w, 'slimeMid');
  assert.equal(kids.length, 2);
  for (const k of kids) assert.equal(k.hp, k.maxHp);
});

test('a skeleton gets up once, then stays down', () => {
  const w = world();
  w.phase = 'play';
  const e = spawnEnemy(w, 'skeleton', 0, 500);
  kill(w, e);
  assert.equal(e.gone, false);
  assert.equal(w.stats.kills, 0);
  run(w, ENEMIES.skeleton.revive.time + 0.1);
  assert.equal(e.hp, e.maxHp * ENEMIES.skeleton.revive.hp);
  kill(w, e);
  assert.equal(e.gone, true);
  assert.equal(w.stats.kills, 1);
});

test('armor stops arrows, magic resistance stops magic, true damage ignores both', () => {
  const w = world();
  w.phase = 'play';
  const knight = spawnEnemy(w, 'knight', 0, 500);
  assert.equal(hurt(w, knight, 100, 'phys'), 100 * (1 - ENEMIES.knight.armor));
  assert.equal(hurt(w, knight, 100, 'magic'), 100);
  const spider = spawnEnemy(w, 'spider', 0, 500);
  assert.equal(hurt(w, spider, 100, 'magic'), 100 * (1 - ENEMIES.spider.resist));
  assert.equal(hurt(w, spider, 100, 'true'), 100);
});

test('acid makes arrows bite through heavy armor', () => {
  const w = world();
  w.phase = 'play';
  const e = spawnEnemy(w, 'knight', 0, 500);
  const before = hurt(w, e, 40, 'phys');
  e.acidT = 1;
  e.acidShred = 0.6;
  assert.ok(hurt(w, e, 40, 'phys') > before * 1.5);
});

test('kills pay gold, and gold can be spent on building and upgrading', () => {
  const w = world({ gold: 200 });
  w.phase = 'play';
  kill(w, spawnEnemy(w, 'ogre', 0, 500));
  assert.equal(w.gold, 200 + ENEMIES.ogre.gold);
  const t = w.build(0, 'archer');
  assert.equal(w.gold, 240 - 70);
  assert.ok(w.upgrade(t));
  assert.equal(t.tier, 2);
  assert.equal(w.gold, 240 - 70 - 100);
  assert.equal(w.upgrade(t), false, 'cannot afford the next tier');
  assert.equal(w.sell(t), Math.floor(170 * 0.7));
  assert.equal(w.plots[0].tower, null);
});

test('a tower needs a choice of form for its last tier, and stops there', () => {
  const w = world();
  const t = w.build(0, 'mage');
  w.upgrade(t);
  w.upgrade(t);
  assert.equal(w.upgradeCost(t), null);
  assert.equal(w.upgrade(t), false);
  assert.ok(w.upgrade(t, 'b'));
  assert.equal(t.branch, 'b');
  assert.equal(w.upgradeCost(t, 'a'), null);
});

test('the stage caps how far towers can go', () => {
  const w = world({ maxTier: 2 });
  const t = w.build(0, 'archer');
  assert.ok(w.upgrade(t));
  assert.equal(w.upgradeCost(t), null);
});

test('soldiers hold walkers but not flyers or ghosts', () => {
  for (const [type, held] of [['orc', true], ['bat', false], ['ghost', false], ['dragon', false]]) {
    const w = world();
    w.build(1, 'barracks');
    w.phase = 'play';
    const e = spawnEnemy(w, type, 0, 560);
    let stopped = false;
    run(w, 14, () => {
      stopped ||= e.held;
      return e.gone || stopped;
    });
    assert.equal(stopped, held, type);
  }
});

test('cannons and poison leave flyers alone, archers do not', () => {
  for (const [kind, hits] of [['cannon', false], ['alchemy', false], ['archer', true], ['mage', true], ['frost', true]]) {
    const w = world();
    w.build(1, kind);
    w.phase = 'play';
    const e = spawnEnemy(w, 'gargoyle', 0, 600);
    run(w, 9, () => e.gone);
    assert.equal(e.hp < e.maxHp, hits, kind);
  }
});

test('frost slows, freezing stops, and bosses shrug most of it off', () => {
  const w = world();
  w.phase = 'play';
  const orc = spawnEnemy(w, 'orc', 0, 300);
  const boss = spawnEnemy(w, 'goblinKing', 0, 300);
  w.cast('freeze', 0, 0);
  assert.ok(orc.freezeT > 3 && boss.freezeT < 1.5);
  const at = orc.dist;
  run(w, 2);
  assert.equal(orc.dist, at);
});

test('shamans heal, trolls recover when left alone, necromancers raise help', () => {
  const w = world();
  w.phase = 'play';
  spawnEnemy(w, 'shaman', 0, 200);
  const orc = spawnEnemy(w, 'orc', 0, 210);
  orc.hp = 10;
  const troll = spawnEnemy(w, 'troll', 0, 100);
  troll.hp = 100;
  spawnEnemy(w, 'necro', 0, 200);
  run(w, 6);
  assert.ok(orc.hp > 40);
  assert.ok(troll.hp > 150);
  assert.ok(of(w, 'skeleton').length >= 1);
});

test('the dragon sets a tower on fire and taps put it out', () => {
  const w = world();
  const t = w.build(1, 'archer');
  w.phase = 'play';
  spawnEnemy(w, 'dragon', 0, 600);
  run(w, 10, () => t.burnT > 0);
  assert.ok(t.burnT > 0);
  assert.equal(w.upgrade(t), false, 'no upgrades while burning');
  while (t.burnT > 0) w.douse(t);
  assert.ok(w.upgrade(t));
});

test('a cursed monster becomes a harmless chicken that costs one heart and no longer splits', () => {
  const w = world();
  w.phase = 'play';
  const e = spawnEnemy(w, 'slime', 0, 500);
  curse(w, e, 0.45);
  assert.equal(e.hearts, 1);
  kill(w, e);
  w.sweep();
  assert.equal(w.enemies.length, 0);
});

test('monsters killed in a golden pool pay more', () => {
  const w = world({ gold: 0 });
  w.phase = 'play';
  const e = spawnEnemy(w, 'orc', 0, 500);
  e.gildT = 1;
  e.gild = 0.5;
  kill(w, e);
  assert.ok(w.gold > ENEMIES.orc.gold);
});

test('stars follow the hearts that are left', () => {
  const level = { hearts: 20 };
  assert.deepEqual(starLimits(level), { three: 17, two: 10 });
  assert.deepEqual([20, 17, 16, 10, 9, 1, 0].map((h) => starsFor(level, h)), [3, 3, 2, 2, 1, 1, 0]);
});

test('clearing every wave wins; calling a wave early pays gold and speeds up spells', () => {
  const w = world({ waves: [[['goblin', 1]], [['goblin', 1]]] });
  w.build(1, 'archer');
  w.callWave();
  assert.equal(w.canCall, false, 'not while monsters are still marching in');
  run(w, 5, () => w.canCall);
  w.cooldowns.meteor = 30;
  const [gold, timer] = [w.gold, w.timer];
  run(w, 1);
  assert.ok(w.callWave());
  assert.ok(w.gold >= gold + Math.floor(timer - 1.1));
  assert.ok(w.cooldowns.meteor < 30 - timer + 1);
  run(w, 60, () => w.phase !== 'play');
  assert.equal(w.phase, 'won');
  assert.equal(w.stars, 3);
});

test('the next wave comes by itself when the timer runs out', () => {
  const w = world({ rest: 5 });
  w.callWave();
  run(w, 8);
  assert.equal(w.wave, 2);
});

test('militia only land on the road and leave after a while', () => {
  const w = world();
  assert.equal(w.cast('militia', 600, 40), false);
  assert.ok(w.cast('militia', 600, 310));
  assert.equal(w.soldiers.length, 2);
  assert.equal(w.cast('militia', 600, 310), false, 'on cooldown');
  run(w, 19);
  assert.equal(w.soldiers.length, 0);
});

test('meteors hurt flyers and walkers', () => {
  const w = world();
  w.phase = 'play';
  const bat = spawnEnemy(w, 'gargoyle', 0, 700);
  const orc = spawnEnemy(w, 'orc', 0, 700);
  bat.freezeT = orc.freezeT = 5;
  w.cast('meteor', orc.x, orc.y);
  run(w, 3);
  assert.ok(bat.hp < bat.maxHp && orc.hp < orc.maxHp);
});

test('a squad can be sent to another stretch of road within reach', () => {
  const w = world();
  const t = w.build(1, 'barracks');
  assert.ok(w.rally(t, 700, 300));
  assert.equal(w.rally(t, 1000, 300), false, 'too far');
  assert.equal(w.rally(t, 640, 120), false, 'not on the road');
  run(w, 4);
  for (const s of w.soldiers) assert.ok(Math.abs(s.x - 700) < 30);
});

test('star upgrades change the numbers they promise', () => {
  const mods = computeMods({ archery: 2, treasury: 2, army: 1 });
  const w = world({ gold: 100 }, { mods });
  assert.equal(w.gold, 140);
  assert.equal(w.hearts, 22);
  const plain = world({ gold: 100 });
  const [a, b] = [w.build(0, 'archer'), plain.build(0, 'archer')];
  assert.ok(a.stats.range > b.stats.range && a.stats.dmg[0] > b.stats.dmg[0]);
});

test('the same seed plays out the same way', () => {
  const play = () => {
    const w = world({ id: 77, waves: [[['orc', 6, 1], ['bat', 4, 1]]] }, { seed: 9 });
    w.build(0, 'archer');
    w.build(1, 'mage');
    w.callWave();
    run(w, 30);
    return [w.gold, w.hearts, w.stats.kills, w.enemies.map((e) => e.hp)];
  };
  assert.deepEqual(play(), play());
});
