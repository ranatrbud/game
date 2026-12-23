// The whole game on pretend phones, played by tapping: npm run e2e
// Needs Playwright with Chromium. SHOTS=folder keeps screenshots of every step.
import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { LEVELS } from '../public/js/data/levels.js';
import { phone, shutDown } from './phone.mjs';

after(shutDown);

const everything = (over = {}) => ({
  v: 1, stars: Object.fromEntries(LEVELS.map((l) => [l.id, 3])), hearts: {}, upgrades: {}, met: [],
  tips: ['build', 'second', 'wave', 'spell', 'upgrade', 'early', 'rally', 'fire'],
  settings: { sound: true, music: true, shake: true, fast: false }, run: null, kills: 0, ...over,
});

// Two taps on a sign: one to read about the tower, one to build it.
async function build(p, plot, kind) {
  await p.tapWorld(plot);
  await p.nap(260);
  await p.press(`.option[data-id=${kind}]`);
  await p.press(`.option[data-id=${kind}]`);
}

async function startWave(p) {
  await p.press('.wavebtn');
  await p.press('.wavebtn');
}

// Spends whatever there is on new towers first and upgrades second.
async function spend(p, kinds) {
  const b = await p.battle();
  const free = b.plots.filter((q) => !q.taken);
  if (free.length && b.gold >= 75) return build(p, free[0], kinds[b.towers.length % kinds.length]);
  const old = b.towers.find((t) => t.tier < 2);
  if (!old || b.gold < 105) return null;
  await p.tapWorld({ x: old.x, y: old.y - 10 });
  await p.nap(260);
  await p.press('.option[data-id=up]');
  return p.press('.option[data-id=up]');
}

describe('Kingdom Defense', { concurrency: 3 }, () => {
  it('teaches a new player who only follows the pointing finger, up to the first victory', async () => {
    const p = await phone('iPhone 13 landscape');
    await p.load();
    await p.shot('a1-title');
    await p.press('.btn', 'Play');
    await p.arrive('hud');
    await p.nap(900);
    await p.shot('a2-first-hint');
    const seen = new Set();
    for (let i = 0; i < 90; i++) {
      const spot = await p.page.evaluate(() => {
        const { coach } = globalThis.game.screen;
        const f = coach.finger;
        return { tip: coach.tip?.id, at: f.classList.contains('hide') ? null : { x: parseFloat(f.style.left), y: parseFloat(f.style.top) } };
      });
      if (spot.tip) seen.add(spot.tip);
      if (spot.at) await p.tapStage(spot.at);
      if (['build', 'second', 'wave', 'spell', 'upgrade'].every((t) => seen.has(t)) && !spot.tip) break;
      await (spot.at ? p.nap(380) : p.hurry(1.5));
    }
    assert.deepEqual([...seen].sort(), ['build', 'second', 'spell', 'upgrade', 'wave']);
    const early = await p.battle();
    assert.ok(early.towers.length >= 2 && early.towers.some((t) => t.tier === 2), JSON.stringify(early.towers));
    await p.shot('a3-taught');
    for (let i = 0; i < 200; i++) {
      const b = await p.battle();
      if (b.phase === 'won' || b.phase === 'lost') break;
      await spend(p, ['archer', 'barracks']);
      if (b.canCall) await startWave(p);
      await p.hurry(5);
    }
    assert.equal((await p.battle()).phase, 'won');
    await p.hurry(3);
    await p.nap(1900);
    await p.shot('a4-victory');
    const { stars, run } = await p.saved();
    assert.ok(stars[1] >= 1);
    assert.equal(run, null);
    await p.press('.btn', 'Next stage');
    await p.arrive('map');
    await p.shot('a5-next-stage');
    assert.ok(await p.find('.ribbon', '2. Toll Bridge'));
    await p.load(() => p.page.reload());
    assert.deepEqual((await p.saved()).stars, stars);
    await p.shot('a6-title-again');
    await p.press('.btn', 'Play');
    await p.arrive('map');
    assert.equal(await p.page.locator('.node.done').count(), 1);
    assert.equal(await p.page.locator('.node.now').getAttribute('data-stage'), '2');
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  it('picks a battle up again after the page is closed in the middle of a wave, upright phone', async () => {
    const p = await phone('Pixel 7', { save: everything({ stars: { 1: 3, 2: 2, 3: 2 } }) });
    await p.load();
    await p.press('.btn', 'Play');
    await p.arrive('map');
    await p.press('.node[data-stage="4"]');
    await p.shot('b1-brief');
    await p.press('.btn', 'Battle!');
    await p.arrive('hud');
    const start = await p.battle();
    await build(p, start.plots[0], 'archer');
    await build(p, start.plots[2], 'frost');
    const ready = await p.battle();
    assert.equal(ready.towers.length, 2);
    assert.ok(ready.gold < start.gold);
    await startWave(p);
    await p.hurry(6);
    const fight = await p.battle();
    assert.equal(fight.wave, 1);
    assert.ok(fight.foes > 0);
    await p.shot('b2-fight-upright');
    await p.load(() => p.page.reload());
    await p.shot('b3-continue');
    await p.press('.btn', 'Continue');
    await p.arrive('hud');
    const back = await p.battle();
    assert.deepEqual([back.wave, back.gold, back.hearts, back.towers.map((t) => [t.plot, t.kind])], [0, ready.gold, ready.hearts, [[0, 'archer'], [2, 'frost']]]);
    // and once more by the front door
    await startWave(p);
    await p.hurry(2);
    await p.press('.round[aria-label=Pause]');
    await p.shot('b4-paused');
    await p.press('.btn', 'Save and leave');
    await p.arrive('map');
    await p.press('.node[data-stage="4"]');
    assert.ok(await p.find('.btn', 'Continue at wave 1'));
    await p.press('.btn', 'Start over');
    await p.arrive('hud');
    assert.equal((await p.battle()).towers.length, 0);
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  it('keeps lost hearts lost, tells why the battle was lost and offers another try', async () => {
    const p = await phone('Pixel 5 landscape', { save: everything() });
    await p.load();
    await p.press('.btn', 'Play');
    await p.arrive('map');
    await p.press('.node[data-stage="9"]');
    await p.press('.btn', 'Battle!');
    await p.arrive('hud');
    await startWave(p);
    for (let i = 0; i < 90 && (await p.battle()).hearts === 12; i++) await p.hurry(1);
    const hurt = (await p.battle()).hearts;
    assert.ok(hurt < 12);
    assert.equal((await p.saved()).run.hearts, hurt);
    for (let i = 0; i < 60 && (await p.battle()).phase !== 'lost'; i++) await p.hurry(5);
    await p.hurry(2);
    await p.nap(700);
    await p.shot('c1-defeat');
    assert.ok(await p.find('.gift', 'Most hearts lost to'));
    assert.equal((await p.saved()).run, null);
    await p.press('.btn', 'Try again');
    await p.arrive('hud');
    assert.deepEqual([(await p.battle()).hearts, (await p.battle()).phase], [12, 'prep']);
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  it('starts and plays without a network once it has been opened', async () => {
    const p = await phone('iPad Mini landscape');
    await p.load();
    // the game itself only does this on https
    await p.page.evaluate(async () => {
      await navigator.serviceWorker.register('sw.js');
      await navigator.serviceWorker.ready;
    });
    await p.until(() => navigator.serviceWorker.controller !== null || navigator.serviceWorker.getRegistration().then((r) => r.active?.state === 'activated'));
    await p.context.setOffline(true);
    await p.load(() => p.page.reload());
    await p.shot('d1-offline');
    await p.press('.btn', 'Play');
    await p.arrive('hud');
    const { plots } = await p.battle();
    await build(p, plots[2], 'archer');
    await startWave(p);
    await p.hurry(8);
    assert.equal((await p.battle()).wave, 1);
    await p.until(() => globalThis.game.sound.ready?.size !== 0);
    assert.deepEqual(p.errors, []);
    await p.close();
  });

  for (const half of [LEVELS.slice(0, 5), LEVELS.slice(5)]) {
    it(`opens stages ${half[0].id} to ${half.at(-1).id}, builds one of everything and survives the first minute`, async () => {
      const p = await phone('iPhone 13 landscape', { save: everything() });
      await p.load();
      for (const level of half) {
        await p.page.evaluate(() => globalThis.game.toMap());
        await p.arrive('map');
        await p.press(`.node[data-stage="${level.id}"]`);
        await p.press('.btn', 'Battle!');
        await p.arrive('hud');
        await p.page.evaluate(() => { globalThis.game.screen.world.gold = 5000; });
        const { plots } = await p.battle();
        const kinds = ['archer', 'barracks', 'mage', 'cannon', 'frost', 'alchemy'];
        for (const [i, kind] of kinds.entries()) await build(p, plots[i % plots.length], kind);
        assert.deepEqual((await p.battle()).towers.map((t) => t.kind), kinds);
        await startWave(p);
        await p.hurry(12);
        await p.press('.spell[data-id=meteor]');
        await p.tapWorld({ x: 640, y: 320 });
        await p.hurry(2);
        await p.shot(`e-stage-${level.id}`);
        await p.hurry(40);
      }
      assert.deepEqual(p.errors, []);
      await p.close();
    });
  }
});
