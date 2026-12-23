// What the player has met so far, and what every tower can become.
import { ENEMIES, ENEMY_ORDER } from '../data/enemies.js';
import { SPELLS, SPELL_ORDER } from '../data/spells.js';
import { TOWERS, TOWER_ORDER, towerStats } from '../data/towers.js';
import { BASE_MODS } from '../data/upgrades.js';
import { clear, h } from './dom.js';
import { art } from './icons.js';
import { pic, popup } from './parts.js';
import { guardWord, speedWord, statLines } from './text.js';

const fact = (icon, text) => h('span', {}, art(icon), text);

export function monsterPage(type) {
  const e = ENEMIES[type];
  return h('div.page', {},
    h('div.top', {}, pic(`monster:${type}`), h('div', {}, h('h3', { text: e.name }), h('p.small.soft', { text: e.group }), h('p.quote', { text: e.text }))),
    h('div.facts', {},
      fact('heart', `Costs ${e.hearts} ${e.hearts === 1 ? 'heart' : 'hearts'}`),
      fact('sword', `${e.hp.toLocaleString('en')} health`),
      fact('boot', speedWord(e.speed)),
      fact('coin', e.gold ? `${e.gold} gold` : 'Glory only'),
      fact('shield', `Armor: ${guardWord(e.armor)}`),
      fact('resist', `Magic resist: ${guardWord(e.resist)}`),
      e.flying && fact('wing', 'Flies over soldiers')),
    h('p.tip', { text: e.tip }));
}

function towerPage(kind, reached) {
  const t = TOWERS[kind];
  const form = (branch) => h('div', {}, art(`tower:${kind}:${branch}`), h('span', {}, h('b', { text: t[branch].name }), t[branch].text));
  const line = (tier) => h('div.facts', { style: { display: 'flex', gap: '.2em .9em' } }, h('b', { text: `Tier ${tier}` }),
    statLines(towerStats(kind, tier, null, BASE_MODS)).map(([icon, text]) => fact(icon, text)));
  return h('div.page', {},
    h('div.top', {}, pic(`tower:${kind}:1`), h('div', {}, h('h3', { text: t.name }), h('p.small.soft', { text: t.role }), h('p.quote', { text: t.text }))),
    t.unlock > reached && h('p.tip', { text: `Unlocks at stage ${t.unlock}.` }),
    line(1), line(2), line(3),
    h('div.forms', {}, form('a'), form('b')));
}

function spellPage(id, reached) {
  const s = SPELLS[id];
  return h('div.page', {},
    h('div.top', {}, h('div.spell', { 'data-id': id, style: { width: '5em', height: '5em', padding: '.8em', flex: 'none' } }, art(id)),
      h('div', {}, h('h3', { text: s.name }), h('p.quote', { text: s.text }))),
    h('div.facts', {}, fact('clock', `Ready again in ${s.cd}s`)),
    h('p.tip', { text: s.unlock > reached ? `Unlocks at stage ${s.unlock}.` : 'Costs nothing. Use it often, not only when the gate is on fire.' }));
}

const TABS = {
  Monsters: {
    icon: 'skull',
    cells: (app) => ENEMY_ORDER.map((type) => {
      const seen = app.save.data.met.includes(type);
      return { cls: ENEMIES[type].boss ? '.boss' : '', unseen: !seen, icon: `monster:${type}`, page: () => (seen ? monsterPage(type) : h('div.page', {}, h('h3', { text: '???' }), h('p.quote', { text: 'Nobody has met this one yet. Well, nobody who came back.' }))) };
    }),
  },
  Towers: {
    icon: 'hammer',
    cells: (app) => TOWER_ORDER.map((kind) => ({ unseen: TOWERS[kind].unlock > app.save.reached, icon: `tower:${kind}:3`, page: () => towerPage(kind, app.save.reached) })),
  },
  Spells: {
    icon: 'meteor',
    cells: (app) => SPELL_ORDER.map((id) => ({ unseen: SPELLS[id].unlock > app.save.reached, icon: id, page: () => spellPage(id, app.save.reached) })),
  },
};

export function almanac(app, close = () => {}) {
  const grid = h('div.grid');
  const page = h('div');
  const book = h('div.book', {}, grid, page);
  const tabs = h('div.tabs');
  const open = (name, quiet) => {
    if (!quiet) app.sound.play('click');
    const cells = TABS[name].cells(app);
    book.classList.toggle('few', cells.length < 8);
    const pick = (i, silent) => {
      if (!silent) app.sound.play('page');
      [...grid.children].forEach((el, k) => el.classList.toggle('pick', k === i));
      clear(page, cells[i].page());
    };
    clear(grid, cells.map((cell, i) => h(`button.cell${cell.cls ?? ''}`, { onclick: () => pick(i) }, art(cell.icon, cell.unseen ? 'unseen' : ''))));
    clear(tabs, Object.keys(TABS).map((k) => h(`button.btn.wood${k === name ? '.on' : ''}`, { onclick: () => open(k) }, art(TABS[k].icon), h('span', { text: k }))));
    pick(0, true);
  };
  open('Monsters', true);
  popup(app, { cls: '.wide', title: 'Almanac', tone: '.blue', close }, tabs, book);
}
