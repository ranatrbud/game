// Permanent upgrades, bought with stars and free to take back.
import { UPGRADES, UPGRADE_COSTS } from '../data/upgrades.js';
import { clear, h, kick } from './dom.js';
import { art } from './icons.js';
import { button, popup } from './parts.js';

const PICTURE = { archer: 'tower:archer:3', barracks: 'tower:barracks:3', mage: 'tower:mage:3', cannon: 'tower:cannon:3', meteor: 'meteor', coin: 'sell' };

export function starShop(app, done) {
  const { save } = app;
  const lines = h('div.lines');
  const foot = h('div.foot');
  let chosen = null;

  const paint = () => {
    const free = save.freeStars;
    clear(lines, UPGRADES.map((line) => {
      const have = save.data.upgrades[line.id] ?? 0;
      return h('div.lineup', {}, h('div.pic', {}, art(PICTURE[line.icon])), h('h3', { text: line.name }),
        line.steps.map((step, i) => {
          const own = i < have;
          const open = i === have && free >= UPGRADE_COSTS[i];
          const lit = chosen?.line === line && chosen.i === i;
          const cls = `${own ? '.own' : open ? '.open' : i > have ? '.far' : ''}${lit ? '.pick' : ''}`;
          return h(`button.step${cls}`, { 'aria-label': step.text, onclick: () => tap(line, i) },
            own ? art('check') : h('span.price', {}, String(UPGRADE_COSTS[i]), art('star')));
        }));
    }));
    words();
  };

  const words = () => {
    const free = save.freeStars;
    let text = 'Tap an upgrade to read it, tap it again to buy it.';
    if (chosen) {
      const { line, i } = chosen;
      const have = save.data.upgrades[line.id] ?? 0;
      const need = UPGRADE_COSTS[i] - free;
      const more = i < have ? 'You own this.' : i > have ? 'Buy the one above it first.' : need > 0 ? `You need ${need} more ${need === 1 ? 'star' : 'stars'}.` : `Tap again to buy for ${UPGRADE_COSTS[i]}.`;
      text = `${line.steps[i].text}. ${more}`;
    }
    clear(foot, h('span.tag', { style: { fontSize: '1.15em' } }, art('star'), `${free} left`), h('p', { text }),
      save.totalStars > free && button(app, '.wood', 'Take all back', () => {
        save.resetUpgrades();
        chosen = null;
        paint();
      }, 'retry'));
  };

  const tap = (line, i) => {
    const same = chosen?.line === line && chosen.i === i;
    chosen = { line, i };
    if (same && i === (save.data.upgrades[line.id] ?? 0) && save.buy(line.id)) {
      app.sound.play('buy');
      if (i + 1 < line.steps.length) chosen = { line, i: i + 1 };
    } else {
      app.sound.play(same ? 'nope' : 'click');
      if (same) kick(foot, 'nope');
    }
    paint();
  };

  paint();
  popup(app, { cls: '.wide', title: 'Star upgrades', tone: '.gold', close: done }, h('div', { style: { height: '.35em' } }), lines, foot);
}
