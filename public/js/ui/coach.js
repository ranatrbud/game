// Teaches by pointing. Every hint shows up when it becomes useful, once.
import { clear, h } from './dom.js';
import { art } from './icons.js';

const upgradable = (w) => w.towers.find((t) => {
  const cost = w.upgradeCost(t, 'a');
  return cost !== null && cost <= w.gold;
});
// Soldiers belong where the first tower can shoot.
const beside = (w) => {
  const [t] = w.towers;
  return w.plots.filter((p) => !p.tower).reduce((a, p) => (!a || Math.hypot(p.x - t.x, p.y - t.y) < Math.hypot(a.x - t.x, a.y - t.y) ? p : a), null);
};
const leader = (w) => w.enemies.reduce((a, e) => (!e.flying && e.x > 60 && (!a || e.dist > a.dist) ? e : a), null);

const TIPS = [
  {
    id: 'build', stage: 1, face: 'soldier:soldier-1', plot: 3,
    when: (w) => w.wave === 0 && !w.towers.length,
    text: (b) => (b.ring.open ? 'Archers are cheap and quick. Tap once to read, tap again to build.' : 'Monsters follow the road. Tap a sign to build a tower beside it.'),
    at: (b) => (b.ring.open ? b.ring.spot('archer') : b.on(b.world.plots[2])),
  },
  {
    id: 'second', stage: 1, face: 'soldier:soldier-1', plot: true,
    when: (w) => w.wave === 0 && w.towers.length === 1 && w.gold >= 70,
    text: () => 'Still rich! Barracks put three soldiers on the road, so archers get more time to shoot.',
    at: (b) => (b.ring.plot ? b.ring.spot('barracks') : b.on(beside(b.world))),
  },
  {
    id: 'wave', stage: 1, face: 'monster:goblin',
    when: (w) => w.wave === 0 && w.towers.length > 0,
    text: () => 'Ready? Tap the flag to see who is coming. Tap it again to let them in.',
    at: (b) => b.flagSpot(),
  },
  {
    id: 'spell', stage: 1, face: 'soldier:militia', life: 16,
    when: (w) => w.wave >= 1 && w.stats.spells === 0 && w.spellReady('militia') && !!leader(w),
    text: (b) => (b.spell === 'militia' ? 'Now tap the road, right in front of them.' : 'Spells are free. Tap the pitchforks to call the militia.'),
    at: (b) => {
      if (b.spell !== 'militia') return b.spellSpot('militia');
      const e = leader(b.world);
      return e && b.on(b.world.paths[e.path].at(e.dist + 60));
    },
  },
  {
    id: 'upgrade', stage: 1, face: 'coin', life: 16,
    when: (w) => w.wave >= 2 && w.towers.every((t) => t.tier === 1) && !!upgradable(w),
    text: () => 'You can afford an upgrade. Tap a tower, then the green arrow.',
    at: (b) => (b.ring.tower ? b.ring.spot('up') : b.on(upgradable(b.world) ?? b.world.towers[0])),
  },
  {
    id: 'early', stage: 2, face: 'coin', life: 9,
    when: (w) => w.wave >= 2 && w.timer > 3 && w.enemies.length < 3,
    text: () => 'Feeling brave? Call the next wave early for bonus gold and faster spells.',
    at: (b) => b.flagSpot(),
  },
  {
    id: 'rally', stage: 2, face: 'soldier:soldier-2', life: 9,
    when: (w) => w.wave >= 1 && w.towers.some((t) => t.rally),
    text: () => 'Soldiers in the wrong spot? Tap their barracks, then the blue flag, then the road.',
    at: () => null,
  },
  {
    id: 'fire', stage: 1, face: 'monster:dragon', often: true,
    when: (w) => w.towers.some((t) => t.burnT > 0),
    text: () => 'Your tower is on fire! Tap it fast to put it out!',
    at: (b) => b.on(b.world.towers.find((t) => t.burnT > 0)),
  },
];

export class Coach {
  constructor(battle) {
    this.b = battle;
    this.box = h('div.coach.hide');
    this.finger = h('div.finger.hide', {}, art('finger'));
    this.tip = null;
    this.rest = 0.6;
    this.shown = {};
  }

  finish() {
    const { tip } = this;
    if (!tip) return;
    if (!tip.often) this.b.app.save.firstTime(tip.id);
    this.tip = null;
    this.rest = 1.2;
    this.b.ui.callout = false;
    this.box.classList.add('hide');
    this.finger.classList.add('hide');
  }

  update(dt) {
    const { b } = this;
    const w = b.world;
    if (this.tip) {
      this.age += dt;
      if (!w.active || !this.tip.when(w) || this.age > (this.tip.life ?? 1e9)) this.finish();
    }
    if (!this.tip) {
      if ((this.rest -= dt) > 0 || !w.active) return;
      const seen = b.app.save.data.tips;
      const tip = TIPS.find((t) => t.stage <= w.stage && !seen.includes(t.id) && (this.shown[t.id] ?? 0) < 4 && t.when(w));
      if (!tip) return;
      this.tip = tip;
      this.age = 0;
      this.said = '';
      this.shown[tip.id] = (this.shown[tip.id] ?? 0) + 1;
      b.app.sound.play('hint');
    }
    const { tip } = this;
    const text = tip.text(b);
    if (text !== this.said) {
      this.said = text;
      clear(this.box, h('div.pic', {}, art(tip.face)), h('span', { text }));
      this.box.classList.remove('hide');
    }
    b.ui.callout = b.ring.open ? false : tip.plot ?? false;
    const p = tip.at(b);
    this.finger.classList.toggle('hide', !p);
    if (p) {
      const low = p.y > b.app.view.H - 5.4 * 16 * b.app.view.u;
      this.finger.classList.toggle('down', low);
      this.finger.style.left = `${p.x}px`;
      this.finger.style.top = `${p.y}px`;
    }
  }
}
