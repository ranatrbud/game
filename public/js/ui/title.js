import { installed, isIOS } from '../core/viewport.js';
import { LEVELS, levelById } from '../data/levels.js';
import { World } from '../sim/world.js';
import { almanac } from './almanac.js';
import { h } from './dom.js';
import { art } from './icons.js';
import { logo } from './logo.js';
import { button, round, settings } from './parts.js';

const CREW = ['archer', 'mage', 'cannon', 'barracks', 'frost', 'alchemy'];

export class Title {
  constructor(app) {
    this.app = app;
    const { save } = app;
    const { run } = save.data;
    this.el = app.layer('title');
    this.logo = h('div.logo');
    this.hint = h('div.hint.hide');
    const go = run ? () => app.toBattle(levelById(run.level), run) : () => (save.data.stars[1] ? app.toMap() : app.toBattle(LEVELS[0]));
    this.el.append(
      this.logo,
      h('div.corner.tr', {},
        round(app, '', 'book', 'Almanac', () => almanac(app)),
        round(app, '', 'gear', 'Settings', () => settings(app))),
      h('div.menu', {},
        run && button(app, '.blue', 'Map', () => app.toMap(), 'flag'),
        h('button.btn.large', { onclick: () => { app.sound.play('start'); app.fullscreen(); go(); } },
          h('span', {}, run ? 'Continue' : 'Play', h('span.sub', { text: run ? `Stage ${run.level}, wave ${Math.min(run.wave + 1, levelById(run.level).waves.length)}` : save.totalStars ? `${save.totalStars} of 30 stars` : '10 stages. 3 bosses. 1 gate.' })))),
      this.hint);
    this.advice();
    this.stage();
    app.sound.theme('map');
  }

  // Progress in Safari and in the installed app are two separate boxes, so the
  // time to install is before the first battle, not after the fifth.
  advice() {
    const { app, hint } = this;
    if (installed()) return;
    if (app.installer) {
      hint.classList.remove('hide');
      hint.replaceChildren(h('span', { text: 'Install for full screen and offline play.' }), button(app, '.gold', 'Install', () => app.install()));
    } else if (isIOS()) {
      hint.classList.remove('hide');
      hint.replaceChildren('Best on your home screen. Before you start: tap', art('share'), 'then "Add to Home Screen". Saves do not carry over.');
    }
  }

  // A battle that plays itself in the background.
  stage() {
    const { save, scene } = this.app;
    const run = save.data.run;
    const base = run ? levelById(run.level) : LEVELS[Math.floor(Math.random() * save.reached)];
    this.level = { ...base, maxTier: 4 };
    scene.load(this.level);
    this.again();
  }

  again() {
    const w = new World(this.level, { seed: Math.floor(Math.random() * 1e9) });
    w.gold = 1e6;
    w.hearts = w.maxHearts = 1e9;
    w.wave = Math.floor(w.waves * 0.3);
    const turn = Math.floor(Math.random() * 6);
    w.plots.forEach((p, i) => {
      if (i % 5 === 4) return;
      const t = w.build(p.id, CREW[(i + turn) % CREW.length]);
      const want = 1 + ((i * 7 + turn) % 4);
      while (t.tier < want) w.upgrade(t, i % 2 ? 'a' : 'b');
    });
    w.drain();
    for (const t of w.towers) t.builtT = -9;
    w.callWave();
    this.world = w;
    this.ui = {};
  }

  resize() {
    const { view } = this.app;
    this.logo.replaceChildren(logo(33 * 16 * view.u, view.ratio));
  }

  update(dt) {
    const { scene } = this.app;
    this.app.sound.hot = false;
    const w = this.world;
    w.step(dt);
    if (w.canCall && w.enemies.length < 6) w.callWave();
    else if (w.wave >= w.waves && !w.queue.length && !w.enemies.length) this.again();
    scene.fx.feed(this.world.drain().filter((e) => e.type !== 'leak' && e.type !== 'won'), w);
    scene.fx.slow = 0;
    scene.animate(w, dt);
    scene.draw(w, dt, this.ui);
  }

  leave() {}
}
