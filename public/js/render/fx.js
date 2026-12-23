// Everything that flies, bursts, splats or shouts. It listens to events from the
// simulation and never changes them, so a battle plays out the same without it.
import { INK, TAU, light } from './ink.js';
import { PROPS, puffOf, splatOf } from './props.js';

export const GOO = {
  goblin: '#84c441', orc: '#5f9e4b', skeleton: '#efe6d0', wolf: '#8d93a8', imp: '#e8573a', ogre: '#c98f5a',
  knight: '#4e5470', troll: '#7fb6dc', slime: '#f7609f', slimeMid: '#f7609f', slimeSmall: '#f7609f',
  spider: '#7d4fae', spiderling: '#7d4fae', bat: '#7a5ab0', gargoyle: '#9aa2b4', shaman: '#4faf8f',
  necro: '#6b4fa0', ghost: '#cfeef2', goblinKing: '#84c441', slimeKing: '#f7609f', dragon: '#e2481f',
};

const WORDS = {
  bang: { fill: '#ff4a2e', star: '#ffd83c' },
  ice: { fill: '#2f8fd8', star: '#dff8ff' },
  goo: { fill: '#e0398a', star: '#ffd3e8' },
  gold: { fill: '#ffd24a' },
  bad: { fill: '#ff5262' },
  good: { fill: '#8ff06a' },
  plain: { fill: '#fff6e0' },
  crit: { fill: '#ff8a2a' },
};
const FONT = '700 30px Skranji, "Arial Black", sans-serif';

function wordArt(text, style) {
  const w = text.length * 11 + 30;
  return {
    box: [-w - 16, -40, w + 16, 40],
    draw(c) {
      const s = WORDS[style];
      c.font = FONT;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      if (s.star) {
        const half = c.measureText(text).width / 2;
        c.beginPath();
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * TAU;
          const k = i & 1 ? 0.98 : 1.32 + 0.12 * Math.sin(i * 2.3);
          c.lineTo(Math.cos(a) * (half + 9) * k, Math.sin(a) * 23 * k);
        }
        c.closePath();
        c.fillStyle = s.star;
        c.fill();
        c.lineWidth = 3;
        c.strokeStyle = INK;
        c.stroke();
      }
      c.lineWidth = 8;
      c.strokeStyle = INK;
      c.strokeText(text, 0, 1);
      c.fillStyle = s.fill;
      c.fillText(text, 0, 1);
      c.save();
      c.beginPath();
      c.rect(-300, -40, 600, 39);
      c.clip();
      c.fillStyle = light(s.fill, 0.35);
      c.fillText(text, 0, 1);
      c.restore();
    },
  };
}

const arts = new Map();
const art = (key, make) => {
  let a = arts.get(key);
  if (!a) arts.set(key, (a = make()));
  return a;
};
const R = (a, b) => a + Math.random() * (b - a);
const O = {}; // reused options, the brush reads them at once
const opts = (frame, frames, scale, sx, sy, rot, flip, alpha, add) => {
  O.frame = frame;
  O.frames = frames;
  O.scale = scale;
  O.sx = sx;
  O.sy = sy;
  O.rot = rot;
  O.flip = flip;
  O.alpha = alpha;
  O.add = add;
  return O;
};

export class Fx {
  constructor() {
    this.shakeOn = true;
    this.purse = { x: 330, y: 24 }; // where coins fly to, in world units
    this.clear();
  }

  clear() {
    this.t = 0;
    this.parts = [];
    this.marks = [];
    this.words = [];
    this.bodies = [];
    this.coins = [];
    this.lines = [];
    this.later = [];
    this.said = {};
    this.shake = 0;
    this.slow = 0;
    this.cold = 0;
    this.pain = 0;
    this.coinHits = 0;
    this.rain = 0;
  }

  // ---- building blocks ----------------------------------------------------

  add(name, x, y, z, o) {
    if (this.parts.length > 320) this.parts.splice(0, 40);
    this.parts.push({
      name, x, y, z, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, life: 0.5, t: 0, s0: 1, s1: 1, rot: 0, vr: 0,
      fade: 0.4, floor: false, add: false, fps: 0, frame: 0, sy: 1, alpha: 1, ground: false, ...o,
    });
  }

  spray(name, n, x, y, z, o) {
    for (let i = 0; i < n; i++) {
      const a = o.aim === undefined ? R(0, TAU) : o.aim + R(-1, 1) * (o.cone ?? 0.4);
      const v = R(o.v0 ?? 30, o.v1 ?? 90);
      this.add(name, x + Math.cos(a) * (o.from ?? 0), y + Math.sin(a) * (o.from ?? 0) * 0.8, z, {
        vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: R(o.up0 ?? 0, o.up1 ?? 0), g: o.g ?? 0, drag: o.drag ?? 2,
        life: R(0.7, 1.15) * (o.life ?? 0.5), s0: (o.s0 ?? 1) * R(0.75, 1.2), s1: o.s1 ?? 0.3, rot: R(0, TAU), vr: R(-1, 1) * (o.vr ?? 4),
        floor: o.floor ?? false, fade: o.fade ?? 0.4, fps: o.fps ?? 0, alpha: o.alpha ?? 1, frame: o.frames ? Math.floor(R(0, o.frames)) : 0,
      });
    }
  }

  ring(name, x, y, from, to, life = 0.45) {
    this.add(name, x, y, 0, { s0: from / 47, s1: to / 47, life, fade: 0.7, ground: true });
  }

  mark(name, x, y, scale, life = 9, rot = 0, make = null) {
    if (this.marks.length > 36) this.marks.shift();
    this.marks.push({ name, x, y, scale, t: 0, life, rot, make });
  }

  // gap: seconds before the same kind of shout may come again
  say(text, style, x, y, { gap = 0.5, size = 1, life = 0.8, group = style, rise = 16 } = {}) {
    if (this.t - (this.said[group] ?? -9) < gap || this.words.length > 7) return;
    this.said[group] = this.t;
    this.words.push({ text, style, x, y, size, life, t: 0, rot: R(-0.13, 0.13), rise });
  }

  bump(power) {
    if (this.shakeOn) this.shake = Math.min(16, Math.max(this.shake, power));
  }

  splat(type, x, y, scale) {
    const color = GOO[type] ?? '#999999';
    this.mark(`splat${color}`, x, y, scale, 8, 0, () => splatOf(color));
  }

  gibs(type, n, x, y, z, power = 1) {
    const color = GOO[type] ?? '#999999';
    for (let i = 0; i < n; i++) {
      const a = R(0, TAU);
      const v = R(40, 130) * power;
      this.add(`gib${color}`, x, y, z, {
        make: () => puffOf(color), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5, vz: R(60, 190) * power, g: 520,
        life: R(0.45, 0.8), s0: R(0.5, 1.1), s1: 0.3, floor: true,
      });
    }
  }

  boom(x, y, r, { smoke = 'smoke', fire = true } = {}) {
    const k = r / 60;
    this.mark('scorch', x, y, k, 7, R(0, 3));
    this.ring('ringFire', x, y, r * 0.3, r * 1.05, 0.32);
    this.add('burst', x, y, 10, { s0: 0.5 * k, s1: 1.9 * k, life: 0.2, rot: R(0, 1), fade: 0.5 });
    if (fire) this.spray('flameBit', Math.round(7 * k) + 2, x, y, 8, { v0: 60 * k, v1: 170 * k, up0: 20, up1: 120, s0: 0.9 * k, s1: 0.1, life: 0.38, drag: 4 });
    this.spray(smoke, Math.round(7 * k) + 2, x, y, 8, { v0: 20 * k, v1: 95 * k, up0: 20, up1: 70, s0: 0.7 * k, s1: 1.5 * k, life: 0.75, drag: 3, fade: 0.8, alpha: 0.75 });
    this.spray('rubble', 4, x, y, 6, { v0: 60, v1: 150, up0: 100, up1: 230, g: 640, s0: 0.7, s1: 0.5, life: 0.7, floor: true, drag: 0.5 });
  }

  // ---- events ---------------------------------------------------------------

  feed(events, world) {
    for (const e of events) this[`on_${e.type}`]?.(e, world);
  }

  on_shoot({ kind, branch, x, y, z, aim }) {
    if (kind === 'cannon') {
      const len = branch === 'a' ? 8 : 42;
      const mx = x + Math.cos(aim) * len;
      const my = y + Math.sin(aim) * len * 0.82;
      const up = branch === 'a' ? 70 : z;
      this.add('burst', mx, my, up, { s0: 0.3, s1: 0.75, life: 0.11, rot: R(0, 1) });
      this.spray('steam', 6, mx, my, up, { aim: branch === 'a' ? undefined : aim, cone: 0.5, v0: 30, v1: 110, up0: 0, up1: 40, s0: 0.5, s1: 1.1, life: 0.55, drag: 3.4, fade: 0.8, alpha: 0.85 });
      this.bump(branch === 'a' ? 2.4 : 1.2);
    } else if (kind === 'mage') {
      this.spray('star', 3, x, y, z + 6, { v0: 20, v1: 60, up0: 10, up1: 50, s0: 0.6, s1: 0.1, life: 0.35 });
    }
  }

  on_hit({ kind, x, y, z, crit }) {
    if (kind === 'arrow') {
      this.spray('spark', crit ? 6 : 2, x, y, z, { v0: 50, v1: 130, up0: 10, up1: 70, s0: 0.7, s1: 0.2, life: 0.22, vr: 0 });
      if (crit) {
        this.add('burst', x, y, z, { s0: 0.4, s1: 1, life: 0.16 });
        this.say('CRIT!', 'crit', x, y - z - 20, { gap: 0.4 });
      }
    } else if (kind === 'bolt') {
      this.add('burst', x, y, z, { s0: 0.3, s1: 0.7, life: 0.12, rot: R(0, 1) });
      this.spray('magic', 4, x, y, z, { v0: 30, v1: 90, up0: 0, up1: 50, s0: 0.45, s1: 0.1, life: 0.35 });
      this.spray('star', 2, x, y, z, { v0: 40, v1: 90, up0: 20, up1: 80, s0: 0.7, s1: 0.2, life: 0.4 });
    } else if (kind === 'shard') {
      this.add('iceBurst', x, y, z, { s0: 0.4, s1: 1, life: 0.14, rot: R(0, 1) });
      this.spray('iceBit', 4, x, y, z, { v0: 40, v1: 110, up0: 40, up1: 120, g: 420, s0: 0.8, s1: 0.4, life: 0.45, floor: true });
    }
  }

  on_miss({ x, y }) {
    this.spray('dust', 2, x, y, 2, { v0: 10, v1: 30, up0: 10, up1: 30, s0: 0.3, s1: 0.6, life: 0.3, alpha: 0.7 });
  }

  on_boom({ x, y, r, kind, n }) {
    if (kind === 'imp') {
      this.boom(x, y, r * 0.9);
      this.say('POP!', 'bang', x, y - 44, { gap: 0.7, size: 0.8 });
      this.bump(2);
      return;
    }
    this.boom(x, y, r);
    if (kind === 'meteor') {
      this.bump(6);
      this.say('BOOM!', 'bang', x, y - 50, { gap: 0.9, size: 1.1 });
    } else if (kind === 'ball') {
      this.bump(r > 78 ? 4 : 2);
      if (r > 78 || n >= 3) this.say(r > 78 ? 'KABOOM!' : 'BOOM!', 'bang', x, y - 46, { gap: 2.2, size: r > 78 ? 1.05 : 0.85 });
    }
  }

  on_smash({ x, y, branch }) {
    const goo = branch === 'b' ? 'goldPuff' : 'toxic';
    this.spray(goo, 8, x, y, 6, { v0: 40, v1: 130, up0: 30, up1: 120, g: 320, s0: 0.5, s1: 0.2, life: 0.5, floor: true });
    this.spray('iceBit', 4, x, y, 6, { v0: 50, v1: 120, up0: 80, up1: 160, g: 520, s0: 0.6, s1: 0.4, life: 0.5, floor: true });
  }

  on_gold({ gold, x, y }) {
    this.words.push({ text: `+${gold}`, style: 'gold', x, y: y - 22, size: gold >= 30 ? 0.95 : 0.58, life: 0.8, t: 0, rot: 0, rise: 26 });
    if (this.words.length > 14) this.words.shift();
    const n = gold >= 100 ? 14 : gold >= 20 ? 5 : gold >= 8 ? 2 : 1;
    for (let i = 0; i < n; i++) this.coin(x, y, i * 0.03);
  }

  coin(x, y, wait = 0) {
    if (this.coins.length > 40) return;
    this.coins.push({ x, y, z: 16, vx: R(-60, 60), vz: R(120, 220), t: -wait, spin: R(0, 8), fly: R(0.42, 0.62), fx: 0, fy: 0 });
  }

  on_die({ x, y, z, enemy, chicken, boss, r, gild, dir }) {
    const k = r / 18;
    if (chicken) {
      this.spray('feather', 12, x, y, 16, { v0: 30, v1: 110, up0: 40, up1: 130, g: 130, drag: 2.4, s0: 1, s1: 0.7, life: 0.9, vr: 6 });
      this.say('BAWK!', 'plain', x, y - 46, { gap: 0.8, size: 0.8 });
      return;
    }
    if (boss) return this.finale(x, y, enemy, r);
    if (gild) this.spray('goldPuff', 6, x, y, 14, { v0: 20, v1: 80, up0: 20, up1: 90, s0: 0.5, s1: 0.1, life: 0.5 });
    this.splat(enemy, x, y, 0.55 * k + 0.25);
    this.gibs(enemy, Math.round(3 + 3 * k), x, y, z * 0.6, 0.8 + k * 0.2);
    if (enemy.startsWith('slime')) {
      this.say('SPLAT!', 'goo', x, y - r * 2, { gap: 1.4, size: 0.85 });
      return;
    }
    if (enemy === 'ghost') {
      this.spray('snowPuff', 7, x, y, 20, { v0: 10, v1: 60, up0: 20, up1: 90, s0: 0.6, s1: 0.1, life: 0.6, alpha: 0.7 });
    } else if (enemy === 'skeleton') {
      this.spray('bone', 5, x, y, 18, { v0: 40, v1: 130, up0: 90, up1: 210, g: 620, s0: 0.9, s1: 0.8, life: 0.8, floor: true, vr: 12 });
      return;
    } else if (enemy === 'gargoyle') {
      this.spray('rubble', 7, x, y, z, { v0: 40, v1: 130, up0: 30, up1: 160, g: 620, s0: 1.1, s1: 0.8, life: 0.8, floor: true });
      return;
    }
    this.bodies.push({ type: enemy, x, y, z: enemy === 'bat' ? 46 : 2, vx: -dir * R(30, 80), vz: R(150, 230) / Math.max(1, k * 0.8), rot: 0, vr: -dir * R(4, 9) / Math.max(1, k), t: 0, life: 0.6, flip: dir < 0 });
    if (this.bodies.length > 24) this.bodies.shift();
    if (r > 26) {
      this.say('THUD!', 'bang', x, y - 60, { gap: 1.2 });
      this.bump(3);
    }
  }

  // Bosses leave in style: slow motion, a chain of blasts and a fountain of coins.
  finale(x, y, enemy, r) {
    this.slow = 1.1;
    this.bump(12);
    for (let i = 0; i < 9; i++) {
      this.later.push({ t: i * 0.13, run: () => {
        const a = R(0, TAU);
        this.boom(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.5 - R(0, r), R(34, 56));
        this.gibs(enemy, 5, x, y, r, 1.2);
        this.bump(7);
      } });
    }
    this.later.push({ t: 1.2, run: () => {
      this.boom(x, y, 118);
      this.splat(enemy, x, y, 2.6);
      this.gibs(enemy, 26, x, y, r, 1.7);
      this.ring('ringWhite', x, y, 30, 260, 0.6);
      this.say(enemy === 'slimeKing' ? 'SPLOOSH!' : 'KABOOM!', enemy === 'slimeKing' ? 'goo' : 'bang', x, y - r * 1.8, { gap: 0, size: 1.8, life: 1.5, group: 'boss' });
      for (let i = 0; i < 16; i++) this.coin(x + R(-20, 20), y - r * 0.6, i * 0.02);
      this.bump(16);
    } });
    this.bodies.push({ type: enemy, x, y, z: 0, vx: 0, vz: 0, rot: 0, vr: 0, t: 0, life: 1.25, boss: true, flip: false });
  }

  on_fall({ x, y }) {
    this.spray('bone', 3, x, y, 14, { v0: 20, v1: 70, up0: 60, up1: 130, g: 560, s0: 0.8, s1: 0.8, life: 0.6, floor: true, vr: 10 });
    this.spray('dust', 4, x, y, 3, { v0: 15, v1: 50, up0: 5, up1: 30, s0: 0.4, s1: 0.8, life: 0.4, alpha: 0.8 });
  }

  on_rise({ x, y, dug }) {
    this.spray('dust', 5, x, y, 3, { v0: 15, v1: 55, up0: 10, up1: 50, s0: 0.4, s1: 0.9, life: 0.45, alpha: 0.85 });
    if (dug) this.spray('rubble', 4, x, y, 4, { v0: 30, v1: 80, up0: 90, up1: 170, g: 560, s0: 0.6, s1: 0.5, life: 0.6, floor: true });
  }

  on_split({ x, y, enemy }) {
    if (enemy !== 'spider') return;
    this.say('SURPRISE!', 'plain', x, y - 54, { gap: 3, size: 0.75, life: 1 });
  }

  on_soldierDie({ x, y, look }) {
    this.bodies.push({ look, x, y, z: 2, vx: R(-70, 70), vz: 190, rot: 0, vr: R(-9, 9), t: 0, life: 0.6, flip: false });
    this.say('OUCH!', 'plain', x, y - 48, { gap: 1.8, size: 0.7 });
    this.spray('star', 3, x, y, 20, { v0: 30, v1: 80, up0: 30, up1: 90, s0: 0.7, s1: 0.2, life: 0.45 });
  }

  on_soldierSpawn({ x, y }) {
    this.spray('dust', 4, x, y, 2, { v0: 10, v1: 40, up0: 5, up1: 25, s0: 0.35, s1: 0.7, life: 0.35, alpha: 0.8 });
  }

  on_poof({ x, y }) {
    this.spray('snowPuff', 6, x, y, 14, { v0: 15, v1: 60, up0: 10, up1: 60, s0: 0.55, s1: 0.15, life: 0.45 });
  }

  on_heal({ x, y }) {
    for (let i = 0; i < 4; i++) this.add('plus', x + R(-14, 14), y, R(8, 24), { vz: R(30, 60), life: R(0.6, 0.9), s0: 1, s1: 0.6 });
  }

  on_healWave({ x, y, r }) {
    this.ring('ringGreen', x, y, 12, r, 0.6);
    for (let i = 0; i < 8; i++) {
      const a = R(0, TAU);
      const d = r * Math.sqrt(Math.random()) * 0.9;
      this.add('plus', x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, R(6, 20), { vz: R(24, 50), life: R(0.6, 1), s0: 0.9, s1: 0.5 });
    }
  }

  on_spin({ x, y }) {
    this.add('whirl', x, y, 16, { s0: 0.7, s1: 1, life: 0.3, vr: 16, fade: 0.4, sy: 1 });
  }

  on_clang({ x, y }) {
    if (Math.random() < 0.6) this.spray('spark', 2, x, y, 4, { v0: 40, v1: 90, up0: 20, up1: 70, s0: 0.5, s1: 0.2, life: 0.18, vr: 0 });
  }

  on_thud({ x, y, big }) {
    this.ring('ringWhite', x, y, 8, big ? 62 : 44, 0.3);
    this.spray('dust', big ? 9 : 5, x, y, 3, { v0: 30, v1: 100, up0: 10, up1: 50, s0: 0.5, s1: 1, life: 0.5, alpha: 0.85 });
    if (big) this.mark('crack', x, y, 0.8, 5, R(0, 3));
    this.bump(big ? 6 : 3);
    this.say(big ? 'WHAM!' : 'BONK!', 'bang', x, y - 48, { gap: 2, size: big ? 1.05 : 0.8 });
  }

  on_horn({ x, y, r }) {
    this.ring('ringGold', x, y, 20, r, 0.7);
    this.say('TOOOT!', 'gold', x, y - 104, { gap: 1, size: 1.1, life: 1.1 });
    for (let i = 0; i < 7; i++) this.add('note', x + R(-20, 20), y, R(70, 96), { vx: R(-60, 60), vz: R(20, 60), life: R(0.8, 1.3), s0: 1.2, s1: 0.8, vr: R(-2, 2) });
    this.bump(3);
  }

  on_jump({ x, y }) {
    this.spray('dust', 8, x, y, 3, { v0: 40, v1: 110, up0: 5, up1: 40, s0: 0.6, s1: 1.1, life: 0.5, alpha: 0.85 });
    this.say('BOING!', 'goo', x, y - 90, { gap: 1, size: 1 });
  }

  on_land({ x, y, r }) {
    this.mark('crack', x, y, 1.3, 7, R(0, 3));
    this.ring('ringWhite', x, y, 24, r * 1.3, 0.4);
    this.gibs('slimeKing', 12, x, y, 10, 1);
    this.spray('dust', 10, x, y, 3, { v0: 60, v1: 160, up0: 10, up1: 50, s0: 0.7, s1: 1.3, life: 0.55, alpha: 0.85 });
    this.say('SQUISH!', 'goo', x, y - 92, { gap: 0, size: 1.3, life: 1 });
    this.bump(10);
  }

  on_breath({ x, y, z, tx, ty }) {
    const mx = x + (tx >= x ? 1 : -1) * 66;
    const my = y;
    const up = z + 48;
    for (let i = 0; i < 34; i++) {
      this.later.push({ t: i * 0.016, run: () => {
        const life = R(0.32, 0.44);
        this.add('flameBit', mx, my, up, {
          vx: (tx - mx) / life + R(-50, 50), vy: (ty - my) / life + R(-40, 40), vz: (24 - up) / life + R(-20, 50),
          life, s0: 0.5, s1: 1.9, fade: 0.25,
        });
      } });
    }
    this.later.push({ t: 0.4, run: () => this.boom(tx, ty, 58) });
    this.say('FWOOSH!', 'bang', (mx + tx) / 2, (my + ty) / 2 - 60, { gap: 0, size: 1.3, life: 1 });
    this.bump(6);
  }

  on_roar({ x, y }) {
    for (let i = 0; i < 3; i++) this.later.push({ t: i * 0.14, run: () => this.ring('ringRed', x, y - 60, 30, 240, 0.6) });
    this.say('ROAAAR!', 'bang', x, y - 150, { gap: 0, size: 1.7, life: 1.4 });
    this.bump(12);
  }

  on_chicken({ x, y }) {
    this.spray('magic', 10, x, y, 16, { v0: 30, v1: 110, up0: 10, up1: 90, s0: 0.8, s1: 0.2, life: 0.5 });
    this.spray('feather', 6, x, y, 18, { v0: 20, v1: 70, up0: 30, up1: 100, g: 120, s0: 0.9, s1: 0.7, life: 0.8, vr: 6 });
    this.say('POOF!', 'goo', x, y - 52, { gap: 0.4, size: 0.95 });
  }

  on_lance({ x, y, z, aim, length }) {
    const cos = Math.cos(aim);
    const sin = Math.sin(aim);
    this.lines.push({ x: x + cos * 34, y: y + sin * 28 - z * 0.5, tx: x + cos * length, ty: y + sin * length, z: 14, t: 0, life: 0.26 });
    for (let i = 1; i < 9; i++) {
      const d = (i / 9) * length;
      this.add('iceBit', x + cos * d, y + sin * d, R(8, 24), { vx: R(-30, 30), vz: R(20, 90), g: 260, life: R(0.3, 0.55), s0: R(0.6, 1), s1: 0.3, vr: 8, rot: R(0, 6) });
    }
  }

  on_chill({ x, y, r }) {
    this.ring('ringIce', x, y, 20, r, 0.5);
    this.say('BRRR!', 'ice', x, y - 96, { gap: 3, size: 0.95 });
  }

  on_freezeAll() {
    this.cold = 1;
    this.bump(3);
    this.words.push({ text: 'FREEZE!', style: 'ice', x: 640, y: 270, size: 2.2, life: 1.2, t: 0, rot: -0.06, rise: 0 });
  }

  on_militia({ x, y }) {
    this.spray('dust', 8, x, y, 3, { v0: 20, v1: 80, up0: 10, up1: 50, s0: 0.5, s1: 1, life: 0.5, alpha: 0.85 });
    this.say('CHARGE!', 'good', x, y - 58, { gap: 0, size: 0.95 });
  }

  on_build({ x, y }) {
    this.spray('dust', 12, x, y + 6, 3, { v0: 50, v1: 130, up0: 10, up1: 50, s0: 0.6, s1: 1.2, life: 0.5, alpha: 0.9 });
    this.spray('star', 5, x, y, 34, { v0: 40, v1: 100, up0: 30, up1: 110, s0: 0.8, s1: 0.2, life: 0.5 });
    this.bump(1.6);
  }

  on_upgrade({ x, y, tier }) {
    this.ring('ringGold', x, y, 16, 70, 0.45);
    this.spray('star', tier >= 4 ? 16 : 9, x, y, 40, { v0: 50, v1: 150, up0: 30, up1: 160, g: 160, s0: 1, s1: 0.2, life: 0.75 });
    this.spray('goldPuff', 6, x, y, 10, { v0: 40, v1: 100, up0: 20, up1: 80, s0: 0.5, s1: 0.1, life: 0.5 });
    if (tier >= 4) {
      this.say('ULTIMATE!', 'gold', x, y - 118, { gap: 0, size: 1.15, life: 1.3, group: 'ult' });
      this.bump(4);
    }
  }

  on_sell({ x, y, gold }) {
    this.spray('dust', 9, x, y, 4, { v0: 30, v1: 110, up0: 10, up1: 60, s0: 0.6, s1: 1.1, life: 0.5, alpha: 0.9 });
    this.words.push({ text: `+${gold}`, style: 'gold', x, y: y - 40, size: 0.8, life: 0.9, t: 0, rot: 0, rise: 26 });
    for (let i = 0; i < Math.min(9, 3 + gold / 40); i++) this.coin(x, y, i * 0.03);
  }

  on_splashWater({ x, y }) {
    this.spray('drop', 7, x, y, 44, { v0: 30, v1: 100, up0: 40, up1: 130, g: 520, s0: 0.9, s1: 0.6, life: 0.5, vr: 0 });
    this.spray('steam', 3, x, y, 40, { v0: 10, v1: 40, up0: 40, up1: 90, s0: 0.5, s1: 1.1, life: 0.6, fade: 0.8, alpha: 0.8 });
  }

  on_doused({ x, y }) {
    this.spray('steam', 9, x, y, 30, { v0: 10, v1: 60, up0: 40, up1: 110, s0: 0.6, s1: 1.4, life: 0.9, fade: 0.8, alpha: 0.85 });
    this.say('TSSSS!', 'ice', x, y - 100, { gap: 0.3, size: 0.85 });
  }

  on_leak({ hearts, x, y }) {
    this.pain = 1;
    this.bump(4 + Math.min(8, hearts));
    this.words.push({ text: `-${hearts}`, style: 'bad', x, y: y - 130, size: 1.1 + Math.min(1, hearts * 0.08), life: 1.2, t: 0, rot: 0, rise: 30 });
    for (const d of [-1, 1]) this.add('halfHeart', x, y, 96, { vx: d * 60, vz: 120, g: 380, life: 0.9, s0: 1.2, s1: 1, vr: d * 4, sx: d });
  }

  on_won() {
    this.rain = 3.4;
  }

  // ---- time -----------------------------------------------------------------

  step(dt) {
    this.t += dt;
    this.shake = this.shake < 0.2 ? 0 : this.shake * Math.exp(-dt * 7);
    this.slow = Math.max(0, this.slow - dt);
    this.cold = Math.max(0, this.cold - dt * 0.8);
    this.pain = Math.max(0, this.pain - dt * 1.7);
    if (this.rain > 0) {
      this.rain -= dt;
      for (let i = 0; i < 2; i++) this.add('confetti', R(-60, 1340), 640, R(660, 720), { vx: R(-30, 30), vz: R(-210, -130), life: R(2.6, 4), s0: 1.5, s1: 1.4, rot: R(0, 6), vr: R(-9, 9), frame: Math.floor(R(0, 5)), frames: 5, fade: 0.2 });
    }
    if (this.later.length) {
      const due = [];
      for (const l of this.later) if ((l.t -= dt) <= 0) due.push(l);
      if (due.length) {
        this.later = this.later.filter((l) => l.t > 0);
        for (const l of due) l.run();
      }
    }
    const P = this.parts;
    let n = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      p.t += dt;
      if (p.t >= p.life) continue;
      const d = 1 - Math.min(1, p.drag * dt);
      p.vx *= d;
      p.vy *= d;
      p.vz -= p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rot += p.vr * dt;
      if (p.floor && p.z < 0) {
        p.z = 0;
        p.vz *= -0.35;
        p.vx *= 0.5;
        p.vy *= 0.5;
        p.vr *= 0.4;
      }
      P[n++] = p;
    }
    P.length = n;
    for (const b of this.bodies) {
      b.t += dt;
      b.x += b.vx * dt;
      b.z = Math.max(0, b.z + b.vz * dt);
      if (!b.boss) b.vz -= 620 * dt;
      b.rot += b.vr * dt;
    }
    this.bodies = this.bodies.filter((b) => b.t < b.life);
    for (const m of this.marks) m.t += dt;
    this.marks = this.marks.filter((m) => m.t < m.life);
    for (const w of this.words) w.t += dt;
    this.words = this.words.filter((w) => w.t < w.life);
    for (const l of this.lines) l.t += dt;
    this.lines = this.lines.filter((l) => l.t < l.life);
    for (const c of this.coins) this.stepCoin(c, dt);
    this.coins = this.coins.filter((c) => !c.done);
  }

  stepCoin(c, dt) {
    c.t += dt;
    if (c.t < 0) return;
    if (c.t < c.fly) {
      c.vz -= 560 * dt;
      c.x += c.vx * dt;
      c.z = Math.max(0, c.z + c.vz * dt);
      c.fx = c.x;
      c.fy = c.y - c.z;
      return;
    }
    const k = Math.min(1, (c.t - c.fly) / 0.5);
    const e = k * k * (3 - 2 * k) * k;
    c.x = c.fx + (this.purse.x - c.fx) * e;
    c.y = c.fy + (this.purse.y - c.fy) * e - Math.sin(k * Math.PI) * 26;
    c.z = 0;
    if (k >= 1) {
      c.done = true;
      this.coinHits++;
    }
  }

  // ---- drawing ----------------------------------------------------------------

  prop(b, name, x, y, o, make) {
    const a = PROPS[name] ?? art(name, make);
    if (a.frames) o.frames = a.frames;
    b.put(name, a.box, a.draw, x, y, o);
  }

  drawGround(b) {
    for (const m of this.marks) {
      const left = m.life - m.t;
      const grow = Math.min(1, m.t / 0.09);
      this.prop(b, m.name, m.x, m.y, opts(0, 1, m.scale * (0.5 + 0.5 * grow), 1, 1, 0, m.rot > 1.5, Math.min(1, left / 2)), m.make);
    }
    for (const p of this.parts) if (p.ground) this.part(b, p);
  }

  part(b, p) {
    const k = p.t / p.life;
    const s = p.s0 + (p.s1 - p.s0) * (p.ground ? 1 - (1 - k) ** 2.4 : k);
    const alpha = p.alpha * Math.min(1, (1 - k) / p.fade);
    const frame = p.fps ? Math.floor(p.t * p.fps) % (PROPS[p.name].frames ?? 1) : p.frame;
    this.prop(b, p.name, p.x, p.y - p.z, opts(frame, p.frames ?? 1, Math.max(0.02, s), p.sx ?? 1, p.sy, p.rot, false, alpha, p.add), p.make);
  }

  // figure(b, body, x, y, options) is supplied by the scene, which owns the sprites.
  drawBodies(b, figure) {
    for (const f of this.bodies) {
      const k = f.t / f.life;
      if (f.boss) {
        const wob = Math.sin(f.t * 60) * 4;
        figure(b, f, f.x + wob, f.y, opts(0, 1, 1 + k * 0.16, 1, 1, 0, false, 1, false));
        figure(b, f, f.x + wob, f.y, opts(0, 1, 1 + k * 0.16, 1, 1, 0, false, Math.min(0.9, k * 1.1), true));
        continue;
      }
      const s = 1 + 0.12 * Math.sin(k * 3);
      figure(b, f, f.x, f.y - f.z, opts(0, 1, s, 1, 1, f.rot, f.flip, Math.min(1, (1 - k) * 2.6), false));
    }
  }

  draw(b) {
    for (const l of this.lines) {
      const k = l.t / l.life;
      const c = b.world(1 - k * k);
      c.lineCap = 'round';
      const x = l.x + (l.tx - l.x) * Math.max(0, k * 1.5 - 0.6);
      const y = l.y + (l.ty - l.y) * Math.max(0, k * 1.5 - 0.6);
      const f = Math.min(1, k * 3.4);
      const ex = l.x + (l.tx - l.x) * f;
      const ey = l.y + (l.ty - l.y) * f;
      for (const [w, col] of [[20, 'rgba(143,230,255,.35)'], [12, '#3f9fd8'], [8, '#bff2ff'], [3, '#ffffff']]) {
        c.strokeStyle = col;
        c.lineWidth = w * (1 - k * 0.6);
        c.beginPath();
        c.moveTo(x, y - l.z);
        c.lineTo(ex, ey - l.z);
        c.stroke();
      }
    }
    for (const p of this.parts) if (!p.ground) this.part(b, p);
  }

  drawTop(b) {
    for (const c of this.coins) {
      if (c.t < 0) continue;
      this.prop(b, 'coin', c.x, c.y - c.z, opts(Math.floor(c.spin + this.t * 16) % 8, 8, c.t < c.fly ? 1 : 1.1, 1, 1, 0, false, 1, false));
    }
    for (const w of this.words) {
      const k = w.t / w.life;
      const pop = k < 0.14 ? 0.4 + (k / 0.14) * 0.85 : k < 0.26 ? 1.25 - ((k - 0.14) / 0.12) * 0.25 : 1;
      const key = `word:${w.style}:${w.text}`;
      const a = art(key, () => wordArt(w.text, w.style));
      b.put(key, a.box, a.draw, w.x, w.y - w.rise * k, opts(0, 1, w.size * pop, 1, 1, w.rot, false, Math.min(1, (1 - k) * 3.4), false));
    }
  }
}
