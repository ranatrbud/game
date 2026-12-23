import { ENEMIES } from '../data/enemies.js';
import { LEVELS, unlockedAt } from '../data/levels.js';
import { SPELLS } from '../data/spells.js';
import { TOWERS } from '../data/towers.js';
import { UPGRADE_COSTS, UPGRADES } from '../data/upgrades.js';
import { NODES, drawRoute, paintMap, stops } from '../render/worldmap.js';
import { castOf } from '../render/scene.js';
import { starLimits } from '../sim/world.js';
import { almanac } from './almanac.js';
import { h } from './dom.js';
import { art } from './icons.js';
import { button, popup, round, settings, stars, tag } from './parts.js';
import { starShop } from './stars.js';

// New towers, spells and tiers that come with a stage.
export function newsAt(stage) {
  const out = [
    ...unlockedAt(stage, TOWERS).map((t) => ({ icon: `tower:${t.id}:1`, head: `New tower: ${t.name}`, text: t.text })),
    ...unlockedAt(stage, Object.fromEntries(Object.entries(SPELLS).map(([id, s]) => [id, { ...s, id }]))).map((s) => ({ icon: s.id, head: `New spell: ${s.name}`, text: s.text })),
  ];
  if (stage === 3) out.push({ icon: 'up', head: 'Tier 3 towers', text: 'Every tower can now be upgraded once more.' });
  if (stage === 5) out.push({ icon: 'star', head: 'Ultimate forms', text: 'At tier 4 every tower picks one of two special forms.' });
  return out;
}

export class WorldMap {
  constructor(app, { open } = {}) {
    this.app = app;
    this.t = 0;
    this.el = app.layer('map');
    const { save } = app;
    this.shopBtn = round(app, '.on', 'star', 'Star upgrades', () => starShop(app, () => this.paintBar()));
    this.count = h('span.num');
    this.el.append(h('div.bar', {},
      round(app, '', 'home', 'Title screen', () => app.toTitle()),
      h('div.pill', {}, art('star'), this.count),
      h('div.gap'),
      this.shopBtn,
      round(app, '', 'book', 'Almanac', () => almanac(app)),
      round(app, '', 'gear', 'Settings', () => settings(app))));
    this.nodes = LEVELS.map((level, i) => this.node(level, i));
    this.el.append(...this.nodes);
    this.paintBar();
    app.sound.theme('map');
    if (open) queueMicrotask(() => this.brief(open));
    this.until = stops[save.reached - 1];
  }

  paintBar() {
    const { save } = this.app;
    this.count.textContent = `${save.totalStars}/30`;
    const next = UPGRADES.some((l) => UPGRADE_COSTS[save.data.upgrades[l.id] ?? 0] <= save.freeStars);
    this.shopBtn.classList.toggle('dotted', next);
  }

  node(level, i) {
    const { app } = this;
    const { save } = app;
    const won = save.data.stars[level.id] ?? 0;
    const shut = level.id > save.reached;
    const now = level.id === save.reached && !won;
    return h(`button.node${won ? '.done' : ''}${shut ? '.shut' : ''}${now ? '.now' : ''}`, {
      'aria-label': `Stage ${level.id}: ${level.name}`,
      'data-stage': i + 1,
      onclick: () => {
        if (shut) return app.sound.play('nope');
        app.sound.play('click');
        this.brief(level);
      },
    }, h('div.disc', {}, shut ? art('lock') : h('span.num', { text: level.id })),
    level.boss && h('div.boss', {}, art(`monster:${level.boss}`)),
    won > 0 && stars(won));
  }

  brief(level) {
    const { app } = this;
    const { save } = app;
    const { run } = save.data;
    const mine = run?.level === level.id;
    const seen = new Set(save.data.met);
    const cast = [...castOf(level)].filter((t) => !ENEMIES[t].part).sort((a, b) => !!ENEMIES[b].boss - !!ENEMIES[a].boss);
    const news = save.data.stars[level.id] ? [] : newsAt(level.id);
    popup(app, { cls: '.brief', title: `${level.id}. ${level.name}`, close() {} },
      h('p.story', { text: level.story }),
      h('div.row', { style: { flexWrap: 'wrap', gap: '.4em' } },
        tag('heart', `${level.hearts} hearts`), tag('coin', `${level.gold} gold`), tag('flag', `${level.waves.length} waves`),
        h('span.tag', {}, stars(3), `Keep ${starLimits(level).three} hearts`)),
      h('div.faces', { style: { margin: '.6em 0' } },
        cast.map((t) => h(`div.face${ENEMIES[t].boss ? '.boss' : ''}`, {}, art(`monster:${t}`, seen.has(t) || ENEMIES[t].boss ? '' : 'unseen')))),
      news.length > 0 && h('div.col', { style: { marginBottom: '.6em', gap: '.3em' } }, news.slice(0, 2).map((n) => h('div.news', {}, art(n.icon), h('span', {}, h('b', { text: `${n.head}. ` }), n.text)))),
      h('div.row.center', {},
        mine && button(app, '.wood', 'Start over', () => app.toBattle(level), 'retry'),
        button(app, `.gold${mine ? '' : '.large'}`, mine ? `Continue at wave ${Math.min(run.wave + 1, level.waves.length)}` : 'Battle!', () => app.toBattle(level, mine ? run : null), mine ? 'play' : 'sword')));
  }

  resize() {
    const s = this.app.scene;
    if (this.pic) this.pic.width = 0;
    this.pic = paintMap({ x0: -s.x0 / s.k, y0: -s.y0 / s.k, x1: (s.canvas.width - s.x0) / s.k, y1: (s.canvas.height - s.y0) / s.k }, s.k);
    this.nodes.forEach((el, i) => {
      const p = s.toScreen(...NODES[i]);
      el.style.left = `${p.x}px`;
      el.style.top = `${p.y}px`;
    });
  }

  update(dt) {
    this.t += dt;
    const { c, k, x0, y0 } = this.app.scene;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.drawImage(this.pic, 0, 0);
    c.setTransform(k, 0, 0, k, x0, y0);
    drawRoute(c, this.until, this.t);
    this.clouds(c);
  }

  clouds(c) {
    c.fillStyle = 'rgba(255,255,255,.72)';
    for (let i = 0; i < 4; i++) {
      const x = ((this.t * (9 + i * 3) + i * 430) % 1900) - 300;
      const y = [70, 590, 40, 540][i];
      c.beginPath();
      for (const [dx, dy, r] of [[0, 0, 24], [26, -10, 30], [58, 0, 24], [30, 8, 30]]) {
        c.moveTo(x + dx + r, y + dy);
        c.ellipse(x + dx, y + dy, r, r * 0.62, 0, 0, Math.PI * 2);
      }
      c.fill();
    }
  }

  leave() {
    this.pic.width = 0;
  }
}
