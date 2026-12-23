// The battle screen: turns taps into orders and the state of the world into a HUD.
import { ENEMIES } from '../data/enemies.js';
import { SPELLS, SPELL_ORDER } from '../data/spells.js';
import { computeMods } from '../data/upgrades.js';
import { World } from '../sim/world.js';
import { monsterPage } from './almanac.js';
import { Coach } from './coach.js';
import { clear, h, kick, put } from './dom.js';
import { art } from './icons.js';
import { button, popup, round, toggles } from './parts.js';
import { defeat, victory } from './result.js';
import { Info, Ring } from './ring.js';
import { guardWord } from './text.js';

const STEP = 1 / 30;
const HEN_GOLD = 15;

export class Battle {
  constructor(app, level, run = null) {
    this.app = app;
    this.level = level;
    const { save, scene, sound } = app;
    this.world = this.begin(run);
    this.ui = { plot: null, tower: null, callout: false, range: null, next: null, rally: null, aim: null, enemy: null };
    this.fast = save.data.settings.fast;
    this.paused = false;
    this.spell = null;
    this.over = 0;
    this.lost = {}; // monster -> hearts it cost
    this.hens = 0;
    this.build();
    scene.load(level);
    sound.theme(level.biome);
    app.stayAwake(true);
  }

  begin(run) {
    const { save } = this.app;
    const make = () => new World(this.level, { mods: computeMods(save.data.upgrades), seed: Math.floor(Math.random() * 2 ** 31), unlocked: save.reached });
    if (run) {
      try {
        return make().restore(run);
      } catch {
        // A checkpoint that cannot be read is not worth losing the stage over.
      }
    }
    save.keepRun(null);
    return make();
  }

  // ---- the HUD ------------------------------------------------------------------

  build() {
    const { app, world: w } = this;
    this.el = app.layer('hud');
    this.info = new Info(app);
    this.ring = new Ring(this);
    this.coach = new Coach(this);
    this.hearts = h('span.num');
    this.gold = h('span.num');
    this.wave = h('span.num');
    this.heartPill = h('div.pill', {}, art('heart'), this.hearts);
    this.goldPill = h('div.pill', {}, art('coin'), this.gold);
    this.speedBtn = round(app, this.fast ? '.on' : '', this.fast ? 'fast' : 'play', 'Speed', () => this.setFast(!this.fast));
    this.spells = SPELL_ORDER.filter((id) => w.spellUnlocked(id)).map((id) => this.spellButton(id));
    this.flags = w.paths.map(() => {
      const el = h('button.wavebtn.hide', { 'aria-label': 'Next wave', onclick: () => this.tapFlag(el) }, art('flag'));
      return el;
    });
    this.foe = h('div.foe.hide');
    this.bossBar = h('div.bossbar.hide');
    this.meets = h('div');
    this.signs = h('div');
    this.el.append(
      ...this.flags,
      this.foe, this.coach.box,
      h('div.tl', {}, this.heartPill, this.goldPill, h('div.pill', {}, art('flag'), this.wave)),
      h('div.tr', {}, this.speedBtn, round(app, '', 'pause', 'Pause', () => this.pause())),
      h('div.spells', {}, this.spells.map((s) => s.el)),
      this.bossBar, this.meets, this.signs, this.ring.el, this.info.el, this.coach.finger);
  }

  resize() {
    const { scene, view } = this.app;
    const em = 16 * view.u;
    const safe = this.app.safeBox();
    this.clearHands();
    const purse = this.goldPill;
    const tl = purse.parentElement;
    scene.fx.purse = scene.toWorld(tl.offsetLeft + purse.offsetLeft + 1.1 * em, tl.offsetTop + purse.offsetHeight / 2);
    const bar = this.spells.at(-1)?.el;
    const spellsRight = bar ? bar.parentElement.offsetLeft + bar.offsetLeft + bar.offsetWidth : 0;
    const m = 2.15 * em;
    this.world.paths.forEach((path, i) => {
      let q = null;
      for (let d = 0; d < path.length; d += 8) {
        const p = path.at(d);
        q = scene.toScreen(p.x, p.y);
        if (q.x >= safe.l + m && q.x <= view.W - safe.r - m && q.y >= safe.t + m && q.y <= view.H - safe.b - m) break;
      }
      if (q.x < spellsRight + m) q.y = Math.min(q.y, view.H - safe.b - 6.3 * em);
      const el = this.flags[i];
      el.style.left = `${q.x}px`;
      el.style.top = `${q.y}px`;
      el.spot = q;
    });
  }

  setFast(on) {
    this.fast = on;
    this.app.save.set('fast', on);
    this.speedBtn.classList.toggle('on', on);
    this.speedBtn.replaceChildren(art(on ? 'fast' : 'play'));
  }

  // ---- one frame -------------------------------------------------------------------

  update(dt) {
    const { app, world: w } = this;
    const { scene, sound } = app;
    const { fx } = scene;
    let moved = 0;
    sound.hot = w.phase === 'play' && w.enemies.length > 0;
    if (!this.paused) {
      const pace = (this.fast && w.active ? 2 : 1) * (fx.slow > 0 ? 0.35 : 1);
      moved = dt * (pace > 1 ? 1.5 : 1);
      for (let left = dt * pace; left > 1e-6; left -= STEP) w.step(Math.min(left, STEP));
      const events = w.drain();
      if (events.length) {
        fx.feed(events, w);
        sound.feed(events, w);
        for (const e of events) this[`on_${e.type}`]?.(e);
      }
      if (this.over > 0 && (this.over -= dt) <= 0) this.finish();
    }
    scene.animate(w, moved);
    scene.draw(w, moved, this.ui);
    this.refresh(dt);
  }

  refresh(dt) {
    const { world: w, app } = this;
    const { fx } = app.scene;
    put(this.hearts, w.hearts);
    put(this.gold, w.gold);
    put(this.wave, `${w.wave}/${w.waves}`);
    if (fx.coinHits) {
      fx.coinHits = 0;
      kick(this.goldPill, 'bump');
      app.sound.play('coin');
    }
    for (const s of this.spells) {
      const left = w.cooldowns[s.id];
      const ready = left <= 0;
      if (ready !== s.ready) {
        s.ready = ready;
        s.el.classList.toggle('off', !ready);
        if (ready && w.phase === 'play') {
          kick(s.el, 'ready');
          app.sound.play('ready');
        }
      }
      put(s.left, ready ? '' : Math.ceil(left));
      const p = ready ? 0 : left / (SPELLS[s.id].cd * w.mods.spellCd);
      if (Math.abs(p - s.p) > 0.004 || (ready && s.p)) s.cool.style.setProperty('--p', (s.p = p));
    }
    this.refreshFlags();
    this.ring.refresh();
    this.refreshFoe();
    this.refreshBoss();
    if (!this.paused) this.coach.update(dt);
  }

  refreshFlags() {
    const { world: w } = this;
    const show = w.canCall;
    if (show !== this.flagsOn) {
      this.flagsOn = show;
      const roads = show ? w.preview().roads : [];
      this.flags.forEach((el, i) => el.classList.toggle('hide', !roads.includes(i)));
      this.disarmFlag();
    }
    if (!show) return;
    const p = w.timer === null ? 1 : Math.max(0, w.timer / this.level.rest);
    for (const el of this.flags) el.style.setProperty('--p', p.toFixed(3));
    if (this.bonusLine) put(this.bonusLine, this.bonusText());
  }

  refreshFoe() {
    const e = this.ui.enemy !== null && this.world.enemyById(this.ui.enemy);
    if (!e) {
      if (this.ui.enemy !== null) this.pickFoe(null);
      return;
    }
    if (e.chicken !== this.foeChicken) return this.pickFoe(e);
    this.foeLife.style.transform = `scaleX(${Math.max(0, e.hp / e.maxHp)})`;
    put(this.foeHp, `${Math.ceil(e.hp).toLocaleString('en')} / ${Math.round(e.maxHp).toLocaleString('en')}`);
  }

  refreshBoss() {
    const e = this.boss && this.world.enemyById(this.boss);
    this.bossBar.classList.toggle('hide', !e);
    if (e) this.bossLife.style.transform = `scaleX(${Math.max(0, e.hp / e.maxHp)})`;
  }

  // ---- fingers ------------------------------------------------------------------------

  down(p) {
    if (this.paused || !this.world.active) return;
    const { scene, sound } = this.app;
    const { world: w, ui } = this;
    const { x, y } = scene.toWorld(p.x, p.y);
    if (this.spell) {
      this.aiming = true;
      this.aim(x, y);
      return;
    }
    if (ui.rally) {
      const t = ui.rally;
      if (w.rally(t, x, y)) {
        scene.plant(t.rally.x, t.rally.y);
        this.clearHands();
      } else {
        sound.play('nope');
        kick(this.sign, 'no');
      }
      return;
    }
    const hit = scene.pick(w, x, y);
    if (hit?.fire) {
      this.clearHands();
      w.douse(hit.tower);
    } else if (hit?.tower) this.ring.openTower(hit.tower);
    else if (hit?.plot) this.ring.openPlot(hit.plot);
    else if (hit?.enemy) {
      this.clearHands();
      this.pickFoe(hit.enemy);
      sound.play('click');
    } else {
      this.clearHands();
      if (hit?.hen) this.pokeHen(hit.hen);
    }
  }

  move(p) {
    if (this.spell && this.aiming) {
      const { x, y } = this.app.scene.toWorld(p.x, p.y);
      this.aim(x, y);
    }
  }

  up(p) {
    if (!this.spell || !this.aiming) return;
    this.aiming = false;
    const { x, y } = this.app.scene.toWorld(p.x, p.y);
    this.castAt(x, y);
  }

  // Puts everything down: menus, spells, orders, selections.
  clearHands() {
    this.ring.close();
    this.disarm();
    this.disarmFlag();
    this.pickFoe(null);
    this.ui.rally = null;
    this.say(null);
  }

  // Screen position of something that stands in the world.
  on({ x, y }) {
    return this.app.scene.toScreen(x, y);
  }

  flagSpot() {
    const el = this.flags.find((f) => !f.classList.contains('hide'));
    return el ? el.spot : null;
  }

  spellSpot(id) {
    const s = this.spells.find((q) => q.id === id);
    if (!s) return null;
    const bar = s.el.parentElement;
    return { x: bar.offsetLeft + s.el.offsetLeft + s.el.offsetWidth / 2, y: bar.offsetTop + s.el.offsetTop + 4 };
  }

  pokeHen(hen) {
    const { scene, sound } = this.app;
    if (hen.vz !== undefined) return;
    hen.vz = 190;
    hen.taps++;
    sound.play('cluck');
    scene.fx.say(['BAWK!', 'BUK BUK!', 'HEY!', 'RUDE!'][Math.floor(Math.random() * 4)], 'plain', hen.x, hen.y - 44, { gap: 0, size: 0.72 });
    if (++this.hens === 7) {
      scene.fx.say('FINE. TAKE IT.', 'gold', hen.x, hen.y - 74, { gap: 0, size: 0.8, life: 1.6, group: 'hen' });
      this.world.earn(HEN_GOLD / this.world.mods.goldMul, hen.x, hen.y - 10);
    }
  }

  // ---- spells ---------------------------------------------------------------------------

  // Tap the button and then the field, or drag the spell straight onto the field.
  spellButton(id) {
    const s = { id, ready: null, p: 0, cool: h('div.cool'), left: h('span.left.num') };
    let from = null;
    const local = (e) => this.app.view.local(e);
    s.el = h('button.spell', {
      'data-id': id, 'aria-label': SPELLS[id].name,
      onpointerdown: (e) => {
        const { sound } = this.app;
        if (this.paused || !this.world.active) return;
        if (!this.world.spellReady(id)) {
          sound.play('nope');
          return;
        }
        if (this.spell === id) {
          if (SPELLS[id].aim === 'all') this.castAt(640, 320);
          else this.clearHands();
          return;
        }
        this.arm(id);
        from = local(e);
        s.el.setPointerCapture?.(e.pointerId);
      },
      onpointermove: (e) => {
        if (!from || this.spell !== id) return;
        const p = local(e);
        if (!this.aiming && Math.hypot(p.x - from.x, p.y - from.y) < 30 * this.app.view.u) return;
        this.aiming = true;
        this.move(p);
      },
      onpointerup: (e) => {
        if (from && this.aiming && this.spell === id) {
          const p = local(e);
          if (Math.hypot(p.x - from.x, p.y - from.y) < 40 * this.app.view.u) this.clearHands();
          else this.up(p);
        }
        from = null;
      },
      onpointercancel: () => {
        from = null;
        this.disarm();
      },
    }, art(id), s.cool, s.left);
    return s;
  }

  arm(id) {
    this.clearHands();
    this.spell = id;
    this.spells.find((s) => s.id === id).el.classList.add('armed');
    this.app.sound.play('arm');
    this.say({ road: 'Tap the road', point: 'Tap a target', all: 'Tap again to freeze everyone' }[SPELLS[id].aim]);
  }

  disarm() {
    if (!this.spell) return;
    this.spells.find((s) => s.id === this.spell)?.el.classList.remove('armed');
    this.spell = null;
    this.aiming = false;
    this.ui.aim = null;
  }

  aim(x, y) {
    const { aim } = SPELLS[this.spell];
    if (aim === 'point') this.ui.aim = { x, y, r: SPELLS.meteor.spread + SPELLS.meteor.r * 0.9, ok: true };
    else if (aim === 'road') {
      let best = null;
      for (const p of this.world.paths) {
        const n = p.nearest(x, y);
        if (!best || n.dist < best.dist) best = n;
      }
      const ok = best.dist <= 60 && best.x >= 0 && best.x <= 1280;
      this.ui.aim = ok ? { x: best.x, y: best.y, r: 48, ok } : { x, y, r: 48, ok };
    }
  }

  castAt(x, y) {
    const id = this.spell;
    if (this.world.cast(id, x, y)) {
      this.clearHands();
    } else {
      this.app.sound.play('nope');
      this.ui.aim = null;
      if (this.sign) kick(this.sign, 'no');
    }
  }

  // ---- orders ------------------------------------------------------------------------------

  startRally(t) {
    this.clearHands();
    this.ui.rally = t;
    this.app.sound.play('click');
    this.say('Tap the road inside the blue ring');
  }

  say(text) {
    this.sign?.remove();
    this.sign = null;
    if (!text) return;
    this.sign = h('div.notice', {}, text, button(this.app, '.red', 'Cancel', () => this.clearHands()));
    this.signs.append(this.sign);
  }

  pickFoe(e) {
    this.ui.enemy = e ? e.id : null;
    this.foe.classList.toggle('hide', !e);
    if (!e) return;
    const d = e.def;
    this.foeChicken = e.chicken;
    this.foeLife = h('i');
    this.foeHp = h('span');
    clear(this.foe, h('div.pic', {}, art(`monster:${e.chicken ? 'chicken' : e.type}`)), h('div', {},
      h('h3', { text: e.chicken ? `${d.name} (chicken)` : d.name }),
      h('div.life', {}, this.foeLife),
      h('div.stat', {}, h('span', {}, art('heart'), `-${e.hearts}`), h('span', {}, art('sword'), this.foeHp),
        e.armor > 0 && h('span', {}, art('shield'), guardWord(e.armor)), e.resist > 0 && h('span', {}, art('resist'), guardWord(e.resist)))));
  }

  // ---- waves ---------------------------------------------------------------------------------

  bonusText() {
    const { timer } = this.world;
    const gold = timer > 0 ? Math.floor(timer) : 0;
    return gold > 0 ? `Tap again to start now: +${gold} gold` : 'Tap again to start';
  }

  tapFlag(el) {
    const { world: w, app } = this;
    if (this.armedFlag === el) {
      this.clearHands();
      w.callWave();
      return;
    }
    this.clearHands();
    app.sound.play('click');
    this.armedFlag = el;
    el.classList.add('armed');
    this.bonusLine = h('p.do', { text: this.bonusText() });
    const { mix } = w.preview();
    this.info.show(el.spot, 2.3 * 16 * app.view.u, h('h3', { text: w.wave + 1 === w.waves ? 'Final wave' : `Wave ${w.wave + 1}` }),
      h('div.list', {}, mix.map(([type, n]) => h('span', {}, art(`monster:${type}`, app.save.data.met.includes(type) || ENEMIES[type].boss ? '' : 'unseen'), ` x${n}`))),
      this.bonusLine);
  }

  disarmFlag() {
    if (!this.armedFlag) return;
    this.armedFlag.classList.remove('armed');
    this.armedFlag = null;
    this.bonusLine = null;
    this.info.hide();
  }

  // ---- what happened ----------------------------------------------------------------------------

  banner(text, line, red) {
    this.shout?.remove();
    this.shout = h('div.banner', { onanimationend: (e) => e.currentTarget.remove() }, h(`div.big.lined${red ? '.red' : ''}`, { text }), line && h('div.line.lined', { text: line }));
    this.el.append(this.shout);
  }

  on_wave({ index, last }) {
    this.app.save.keepRun(this.world.checkpoint);
    this.banner(last ? 'FINAL WAVE!' : `WAVE ${index}`, null, last);
  }

  on_early({ gold }) {
    const p = this.app.scene.toWorld(...Object.values(this.flags.find((f) => f.spot)?.spot ?? { x: 0, y: 0 }));
    const { fx } = this.app.scene;
    fx.say(`+${gold} BONUS`, 'gold', Math.max(120, Math.min(1160, p.x)), p.y - 30, { gap: 0, size: 0.9, life: 1.3, group: 'early' });
    for (let i = 0; i < Math.min(6, gold); i++) fx.coin(p.x, p.y, i * 0.04);
  }

  on_newEnemy({ enemy }) {
    if (!this.app.save.meet(enemy) || ENEMIES[enemy].part || ENEMIES[enemy].boss) return;
    const drop = () => {
      clearTimeout(timer);
      card.remove();
    };
    const card = h('button.meet', { onclick: () => {
      drop();
      this.study(enemy);
    } }, h('div.pic', {}, art(`monster:${enemy}`)), h('div', {}, h('b', { text: ENEMIES[enemy].name }), h('span', { text: 'New monster! Tap to read' })));
    const timer = setTimeout(drop, 9000);
    this.meets.replaceChildren(card);
    this.app.sound.play('meet');
  }

  study(type) {
    this.hold();
    const { out } = popup(this.app, { cls: '.brief', title: 'New monster', tone: '.gold', clear: true, close: () => this.resume() },
      monsterPage(type), h('div.row.center', { style: { marginTop: '.6em' } }, button(this.app, '.gold', 'Got it', () => out(), 'check')));
  }

  on_bossIn({ enemy }) {
    const d = ENEMIES[enemy];
    this.boss = this.world.enemies.findLast((e) => e.type === enemy)?.id ?? null;
    this.app.save.meet(enemy);
    this.bossLife = h('i');
    clear(this.bossBar, h('div.num', { text: d.name }), h('div.life', {}, this.bossLife));
    this.banner(d.name.toUpperCase(), d.text, true);
    this.app.sound.theme('boss');
  }

  on_leak({ hearts, enemy }) {
    this.lost[enemy] = (this.lost[enemy] ?? 0) + hearts;
    this.app.save.keepRun(this.world.checkpoint);
    kick(this.heartPill, 'hurt');
    this.app.buzz(30 + hearts * 6);
  }

  on_won() {
    this.end(2);
  }

  on_lost() {
    this.end(1.5);
  }

  end(wait) {
    this.clearHands();
    this.coach.finish();
    this.meets.replaceChildren();
    this.over = wait;
    this.app.sound.theme(null);
  }

  finish() {
    const { app, world: w, level } = this;
    const { save } = app;
    if (w.phase === 'won') {
      const first = !save.data.stars[level.id];
      save.record(level.id, w.stars, w.hearts, w.stats.kills);
      victory(app, { level, world: w, first });
    } else {
      save.data.kills += w.stats.kills;
      save.keepRun(null);
      defeat(app, { level, world: w, lost: this.lost });
    }
  }

  // ---- stopping ------------------------------------------------------------------------------------

  hold() {
    this.paused = true;
    this.clearHands();
    this.app.sound.hush(true);
  }

  resume() {
    this.paused = false;
    this.app.sound.hush(false);
  }

  pause() {
    if (this.paused || !this.world.active) return;
    this.hold();
    this.keep();
    const { app } = this;
    let box = null;
    const go = (then) => () => {
      box.shut();
      then();
    };
    box = popup(app, { cls: '.pausebox.col', title: 'Paused', tone: '.blue' },
      h('div', { style: { height: '.4em' } }),
      button(app, '.gold', 'Resume', go(() => this.resume()), 'play'),
      button(app, '.wood', 'Restart stage', () => app.toBattle(this.level), 'retry'),
      button(app, '.wood', 'Save and leave', () => app.toMap(), 'home'),
      toggles(app));
  }

  // Between waves the exact state can be kept, otherwise the last wave starts over.
  keep() {
    const w = this.world;
    if (!w.active) return;
    if (!w.enemies.length && !w.queue.length && (w.wave > 0 || w.towers.length)) w.saveCheckpoint();
    if (w.checkpoint) this.app.save.keepRun(w.checkpoint);
  }

  hidden() {
    this.keep();
    this.pause();
  }

  key(k) {
    if (k === 'p' || k === 'Escape') return this.paused ? undefined : this.pause();
    if (this.paused || !this.world.active) return undefined;
    if (k === ' ') return this.world.canCall && (this.clearHands(), this.world.callWave());
    if (k === 'f') return this.setFast(!this.fast);
    const s = this.spells[Number(k) - 1];
    if (s && this.world.spellReady(s.id)) this.arm(s.id);
    return undefined;
  }

  leave() {
    this.keep();
    this.app.sound.hush(false);
    this.app.stayAwake(false);
  }
}
