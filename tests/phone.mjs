// A pretend phone for the browser tests. Every tap goes through the browser's own hit
// testing, so a button hidden under something else fails the test like it would a finger.
import { createRequire } from 'node:module';
import { serve } from '../tools/serve.mjs';

const { chromium, devices } = createRequire(process.env.PLAYWRIGHT_FROM ?? '/')('playwright');
const SHOTS = process.env.SHOTS; // a folder to leave screenshots in

const { server, port } = await serve(0);
const browser = await chromium.launch();

export async function shutDown() {
  await browser.close();
  server.close();
}

export async function phone(device, { save = null, ...more } = {}) {
  const context = await browser.newContext({ ...devices[device], ...more });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.stack ?? e.message));
  if (save) await page.addInitScript((s) => localStorage.getItem('kingdom-defense') ?? localStorage.setItem('kingdom-defense', JSON.stringify(s)), save);

  const nap = (ms) => page.waitForTimeout(ms);
  const until = (test, arg) => page.waitForFunction(test, arg);
  const load = async (how = () => page.goto(`http://localhost:${port}/`)) => {
    await how();
    await until(() => globalThis.ready === true);
    await nap(450); // the castle doors
  };
  const tap = async ({ x, y }) => page.touchscreen.tap(x, y);

  // From the stage, which may lie on its side, to the glass.
  const onStage = (p) => page.evaluate(({ x, y }) => {
    const v = globalThis.game.view;
    return v.turned ? { x: v.w - v.offY - y, y: x + v.offX } : { x: x + v.offX, y: y + v.offY };
  }, p);
  const inWorld = async (p) => onStage(await page.evaluate(({ x, y }) => globalThis.game.scene.toScreen(x, y), p));

  const find = (selector, text) => page.evaluate(([s, t]) => {
    const el = [...document.querySelectorAll(s)].find((e) => e.offsetParent && (!t || e.textContent.includes(t)));
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }, [selector, text]);
  // Waits, like people do, until the thing is there and has stopped flying about.
  const press = async (selector, text) => {
    const patience = Date.now() + 8000;
    let was = null;
    let spot = await find(selector, text);
    for (let still = 0; still < 2 && Date.now() < patience;) {
      await nap(50);
      was = spot;
      spot = await find(selector, text);
      still = spot && was && Math.hypot(spot.x - was.x, spot.y - was.y) < 1.5 ? still + 1 : 0;
    }
    if (!spot) throw new Error(`nothing to press: ${selector} ${text ?? ''}`);
    await tap(spot);
  };

  return {
    page, context, errors, nap, until, load, tap, find, press,
    tapStage: async (p) => tap(await onStage(p)),
    tapWorld: async (p) => tap(await inWorld(p)),
    // Through the doors and onto another screen.
    arrive: async (layer) => {
      await until((l) => !globalThis.game.moving && document.querySelector(`.layer.${l}`), layer);
      await nap(350);
    },
    // Lets the battle run ahead without waiting for the clock, one ordinary frame at a time.
    hurry: (seconds) => page.evaluate((s) => {
      for (let t = 0; t < s && !globalThis.game.screen.paused; t += 1 / 30) globalThis.game.screen.update(1 / 30);
    }, seconds),
    battle: () => page.evaluate(() => {
      const w = globalThis.game.screen.world;
      const { phase, wave, waves, gold, hearts, maxHearts } = w;
      return { phase, wave, waves, gold, hearts, maxHearts, canCall: w.canCall, foes: w.enemies.length, towers: w.towers.map((t) => ({ plot: t.plot, kind: t.kind, tier: t.tier, branch: t.branch, x: t.x, y: t.y })), plots: w.plots.map((p) => ({ id: p.id, x: p.x, y: p.y, taken: !!p.tower })) };
    }),
    saved: () => page.evaluate(() => JSON.parse(localStorage.getItem('kingdom-defense'))),
    shot: async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png` }),
    close: () => context.close(),
  };
}
