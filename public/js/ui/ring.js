// The round menu that opens on a plot or a tower. The first tap on a choice shows
// what it does and how far it reaches; the second tap, on the same spot, does it.
import { MAX_TIER, TOWERS, TOWER_ORDER, towerName, towerStats } from '../data/towers.js';
import { clear, h, kick } from './dom.js';
import { art } from './icons.js';
import { statLines } from './text.js';

const RADIUS = 4.9; // em

export class Ring {
  constructor(battle) {
    this.b = battle;
    this.el = h('div');
    this.items = [];
    this.tower = null;
    this.plot = null;
  }

  get open() {
    return this.tower !== null || this.plot !== null;
  }

  close() {
    if (!this.open) return;
    this.tower = null;
    this.plot = null;
    this.items = [];
    this.armed = null;
    this.el.replaceChildren();
    this.b.info.hide();
    Object.assign(this.b.ui, { plot: null, tower: null, range: null, next: null });
  }

  // ---- what is on offer ---------------------------------------------------

  openPlot(p) {
    const same = this.plot === p;
    this.b.clearHands();
    if (same) return;
    const { world: w, ui } = this.b;
    this.plot = p;
    ui.plot = p.id;
    const kinds = TOWER_ORDER.filter((k) => w.towerUnlocked(k));
    const from = kinds.length === 2 ? -150 : kinds.length === 4 ? -135 : -90;
    const step = kinds.length === 2 ? 120 : 360 / kinds.length;
    this.lay(p.x, p.y - 8, kinds.map((kind, i) => {
      const stats = towerStats(kind, 1, null, w.mods);
      return {
        id: kind, icon: `tower:${kind}:1`, angle: from + step * i, cost: w.buildCost(kind),
        range: { x: p.x, y: p.y, r: stats.range },
        say: () => [h('h3', { text: TOWERS[kind].name }), h('div.role', { text: TOWERS[kind].role }), h('p', { text: TOWERS[kind].text }), this.stats(stats)],
        verb: 'build',
        run: () => w.build(p.id, kind),
      };
    }));
    this.b.app.sound.play('menu');
  }

  openTower(t) {
    const same = this.tower === t;
    this.b.clearHands();
    if (same || t.burnT > 0) return;
    const { world: w, ui } = this.b;
    this.tower = t;
    ui.tower = t.id;
    ui.range = { x: t.x, y: t.y, r: t.stats.range };
    const items = [];
    const up = (branch, angle) => {
      const tier = t.tier + 1;
      const stats = towerStats(t.kind, tier, branch, w.mods);
      items.push({
        id: branch ?? 'up', icon: branch ? `tower:${t.kind}:${branch}` : 'up', cls: branch ? '' : '.up', angle, cost: w.upgradeCost(t, branch),
        next: { x: t.x, y: t.y, r: stats.range },
        say: () => [h('h3', { text: branch ? TOWERS[t.kind][branch].name : `${TOWERS[t.kind].name}, tier ${tier}` }),
          branch ? h('p', { text: TOWERS[t.kind][branch].text }) : null, this.stats(stats, branch ? null : t.stats)],
        verb: 'upgrade',
        run: () => w.upgrade(t, branch),
      });
    };
    if (t.tier < w.tierCap) {
      if (t.tier === MAX_TIER - 1) {
        up('a', -140);
        up('b', -40);
      } else up(null, -90);
    } else if (t.tier < MAX_TIER) {
      items.push({ id: 'shut', icon: 'lock', cls: '.small.shut', angle: -90, say: () => [h('h3', { text: `Tier ${t.tier + 1}` }), h('p', { text: `Opens at stage ${t.tier === 2 ? 3 : 5}. This stage stops at tier ${w.tierCap}.` })] });
    }
    if (t.rally) {
      items.push({ id: 'rally', icon: 'rally', cls: '.small.go', angle: 150, now: true, run: () => this.b.startRally(t) });
    }
    const value = () => w.sellValue(t);
    items.push({
      id: 'sell', icon: 'sell', cls: '.small.sell', angle: t.rally ? 30 : 90, gain: value(),
      say: () => [h('h3', { text: 'Sell' }), h('p', { text: `Get ${value()} gold back and free the plot.` })],
      verb: 'sell',
      run: () => w.sell(t) > 0,
    });
    this.lay(t.x, t.y - 26, items);
    this.about(t);
    this.b.app.sound.play('menu');
  }

  stats(now, before = null) {
    const old = before ? new Map(statLines(before)) : null;
    return h('div.stat', {}, statLines(now).map(([icon, text]) => h('span', {}, art(icon), old && old.get(icon) !== text ? h('em', { text }) : text)));
  }

  about(t) {
    this.b.info.show(this.center, this.gap, h('h3', { text: towerName(t.kind, t.tier, t.branch) }),
      h('div.role', { text: t.tier === MAX_TIER ? 'Ultimate form' : `Tier ${t.tier}` }), this.stats(t.stats),
      t.dealt >= 1 && h('p.soft', { text: `${Math.round(t.dealt).toLocaleString('en')} damage dealt` }));
  }

  // ---- layout ---------------------------------------------------------------

  lay(x, y, items) {
    const { view, scene } = this.b.app;
    const em = 16 * view.u;
    const safe = this.b.app.safeBox();
    const p = scene.toScreen(x, y);
    const reach = (RADIUS + 2.1) * em;
    const inside = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));
    const cx = inside(p.x, safe.l + reach, view.W - safe.r - reach);
    // Below the counters and buttons in the corners: gold has to stay readable.
    const corner = cx < safe.l + 24 * em || cx > view.W - safe.r - 15 * em;
    this.center = {
      x: cx,
      y: inside(p.y, safe.t + reach + (corner ? 2.5 : -0.3) * em, view.H - safe.b - reach - 0.4 * em),
    };
    this.gap = reach + 0.4 * em;
    this.items = items.map((it, i) => {
      const a = (it.angle * Math.PI) / 180;
      const dx = Math.cos(a) * RADIUS * em;
      const dy = Math.sin(a) * RADIUS * em;
      const el = h(`button.option${it.cls ?? ''}`, {
        'data-id': it.id,
        style: { left: `${this.center.x + dx}px`, top: `${this.center.y + dy}px`, animationDelay: `${i * 0.018}s` },
        vars: { dx: `${-dx}px`, dy: `${-dy}px` },
        // Not a click: the choices grow out from under the finger that opened the menu,
        // and that same touch must not land on one of them.
        onpointerdown: () => this.tap(it),
      }, art(it.icon), (it.cost || it.gain) && h('span.cost', { text: it.cost ?? `+${it.gain}` }), h('span.tick', {}, art('check')));
      return { ...it, el };
    });
    this.items.forEach((it) => (it.el.onanimationend = () => it.el.classList.remove('no')));
    clear(this.el, this.items.map((it) => it.el));
    this.refresh();
  }

  spot(id) {
    const it = this.items.find((q) => q.id === id);
    return it ? { x: it.el.offsetLeft + it.el.offsetWidth / 2, y: it.el.offsetTop + it.el.offsetHeight / 2 } : null;
  }

  // ---- taps -------------------------------------------------------------------

  tap(it0) {
    const it = this.items.find((q) => q.id === it0.id);
    if (!it) return;
    const { app, world: w, ui } = this.b;
    if (it.now) return it.run();
    const poor = it.cost > w.gold;
    if (this.armed === it.id && it.run) {
      if (poor || !it.run()) {
        app.sound.play('nope');
        kick(it.el, 'no');
        kick(this.b.goldPill, 'poor');
        return;
      }
      this.close();
      return;
    }
    app.sound.play('click');
    this.armed = it.id;
    ui.range = it.range ?? (this.tower ? { x: this.tower.x, y: this.tower.y, r: this.tower.stats.range } : null);
    ui.next = it.next ?? null;
    for (const q of this.items) q.el.classList.toggle('armed', q === it && !!it.run);
    this.line = it.run && h('p');
    this.b.info.show(this.center, this.gap, ...it.say(), this.line);
    this.refresh();
  }

  // Prices light up and dim while the menu is open.
  refresh() {
    if (!this.open) return;
    const { world: w } = this.b;
    if (this.tower && (this.tower.burnT > 0 || !w.towers.includes(this.tower))) return this.close();
    for (const it of this.items) if (it.cost) it.el.classList.toggle('poor', it.cost > w.gold);
    const it = this.armed && this.line && this.items.find((q) => q.id === this.armed);
    if (it) {
      const short = (it.cost ?? 0) - w.gold;
      this.line.className = short > 0 ? 'warn' : 'do';
      const text = short > 0 ? `${short} more gold needed` : `Tap again to ${it.verb}`;
      if (this.line.textContent !== text) this.line.textContent = text;
    }
  }
}

// The paper note beside the ring or a wave flag.
export class Info {
  constructor(app) {
    this.app = app;
    this.el = h('div.info.hide');
  }

  show(at, gap, ...kids) {
    const { view } = this.app;
    const safe = this.app.safeBox();
    const { el } = this;
    clear(el, kids);
    el.classList.remove('hide');
    const w = el.offsetWidth;
    const tall = el.offsetHeight;
    const right = at.x < view.W / 2;
    const x = right ? at.x + gap : at.x - gap - w;
    el.style.left = `${Math.min(Math.max(x, safe.l + 6), view.W - safe.r - w - 6)}px`;
    el.style.top = `${Math.min(Math.max(at.y - tall / 2, safe.t + 6), view.H - safe.b - tall - 6)}px`;
  }

  hide() {
    this.el.classList.add('hide');
  }
}
