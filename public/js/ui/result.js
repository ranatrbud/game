import { ENEMIES } from '../data/enemies.js';
import { LEVELS } from '../data/levels.js';
import { h } from './dom.js';
import { art } from './icons.js';
import { newsAt } from './map.js';
import { button, popup, tag } from './parts.js';
import { LOST, WON, many, pickOne } from './text.js';

export function victory(app, { level, world: w, first }) {
  const n = w.stars;
  const next = LEVELS.find((l) => l.id === level.id + 1);
  const news = first && next ? newsAt(next.id) : [];
  const slots = [0, 1, 2].map((i) => h('div.slot', {}, art('starOff'), i < n && h('div.won', { style: { animationDelay: `${0.35 + i * 0.4}s` } }, art('star'))));
  for (let i = 0; i < n; i++) setTimeout(() => app.sound.play('star', { step: i }), 400 + i * 400);
  app.sound.jingle('win');
  const last = level.id === LEVELS.length;
  popup(app, { cls: `.result${news.length ? '.rich' : ''}`, title: last ? 'The kingdom is saved!' : 'Victory!', tone: '.gold', clear: true },
    h('div.sides', {},
      h('div', {},
        h('div.trio', {}, slots),
        h('p', { text: last ? `The dragon has moved to a smaller cave. You hold ${app.save.totalStars} of 30 stars.` : pickOne(WON[n]) }),
        h('div.facts', {}, tag('heart', `${w.hearts} of ${w.maxHearts} left`), tag('skull', many(w.stats.kills, 'monster')), tag('coin', `${w.stats.earned} earned`))),
      news.length > 0 && h('div.gifts', {}, h('h3', { text: 'Unlocked' }), news.map((g) => h('div.gift', {}, art(g.icon), h('div', {}, h('b', { text: g.head }), h('span', { text: g.text })))))),
    h('div.buttons', {},
      button(app, '.wood', 'Map', () => app.toMap(), 'flag'),
      n < 3 && button(app, '.blue', 'Retry', () => app.toBattle(level), 'retry'),
      next && button(app, '.gold', 'Next stage', () => app.toMap(next), 'play')));
}

export function defeat(app, { level, world: w, lost }) {
  const [worst] = Object.entries(lost).sort((a, b) => b[1] - a[1])[0] ?? [];
  const spare = app.save.freeStars;
  app.sound.jingle('lose');
  popup(app, { cls: '.result', title: 'Defeat', clear: true },
    h('p', { style: { margin: '.9em 0 .5em' }, text: pickOne(LOST) }),
    h('div.facts', {}, tag('flag', `Wave ${w.wave} of ${w.waves}`), tag('skull', many(w.stats.kills, 'monster'))),
    worst && h('div.gift', { style: { background: '#ffe2d2', borderColor: '#d98a6a' } }, art(`monster:${worst}`),
      h('div', {}, h('b', { text: `Most hearts lost to: ${ENEMIES[worst].name}` }), h('span', { text: ENEMIES[worst].tip }))),
    spare > 0 && h('p.small.soft', { style: { marginTop: '.5em' }, text: `You have ${many(spare, 'star')} to spend on upgrades. The shop is on the map.` }),
    h('div.buttons', {},
      button(app, '.wood', 'Map', () => app.toMap(), 'flag'),
      button(app, '.gold', 'Try again', () => app.toBattle(level), 'retry')));
}
