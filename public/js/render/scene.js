// Draws the battlefield. Reads the world, never changes it.
import { ENEMIES } from '../data/enemies.js';
import { SQUASH, clamp, near2 } from '../sim/geo.js';
import { Ambient } from './ambient.js';
import { Fx } from './fx.js';
import { INK, TAU } from './ink.js';
import { CAST, HIT, MONSTERS, WALK, layout } from './monsters.js';
import { PROPS } from './props.js';
import { sign } from './scenery.js';
import { SOLDIERS, SOLDIER_BOX, soldierPoses } from './soldiers.js';
import { Brush, bounds } from './sprites.js';
import { paintTerrain } from './terrain.js';
import { lookOf, placeTower } from './towers.js';

export const WORLD_W = 1280;
export const WORLD_H = 640;
const PAD = 18; // spare picture around the edges for the camera to shake in
const WALKERS = soldierPoses();
const SIGN_BOX = [-24, -44, 24, 8];

// Everything that can show up in a stage, including what bosses call in.
export function castOf(level) {
  const out = new Set();
  const add = (type) => {
    if (out.has(type)) return;
    out.add(type);
    const d = ENEMIES[type];
    for (const next of [d.split?.type, d.summon?.type, d.horn?.type, d.roar?.type]) if (next) add(next);
  };
  for (const wave of level.waves) for (const [type] of wave) add(type);
  return out;
}

const figures = new Map();
// Sheet layout and body size of a monster, worked out once.
function figure(type) {
  let f = figures.get(type);
  if (!f) {
    const m = MONSTERS[type];
    const { frames, poses } = layout(type);
    const draw = (c, i) => m.draw(c, poses[i]);
    const b = bounds(m.box, draw, 0.4);
    f = { key: `m:${type}`, box: m.box, draw, frames, air: !!m.air, cast: m.cast ? WALK + (m.air ? 0 : HIT) : 0, head: -b.t };
    figures.set(type, f);
  }
  return f;
}

const drawSoldier = {};
for (const look of Object.keys(SOLDIERS)) drawSoldier[look] = (c, i) => SOLDIERS[look](c, WALKERS[i]);

// Where a blow is in its swing: the weapon comes down at 0.55, when the damage lands.
function swing(since, wait, ready) {
  if (since < 0.26) return 0.55 + (since / 0.26) * 0.45;
  if (ready && wait > 0 && wait < 0.28) return ((0.28 - wait) / 0.28) * 0.55;
  return -1;
}

export class Scene {
  constructor(canvas) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d', { alpha: false });
    this.fx = new Fx();
    this.level = null;
    this.time = 0;
    this.quality = 1;
    this.items = [];
    this.pool = [];
    this.hens = [];
    this.o = {};
    this.base = { x: 0, y: 0, sx: 1, sy: 1, alpha: 1 };
    this.stamp = (key, size, draw, x, y, o = {}) => {
      const { base } = this;
      o.sx = (o.sx ?? 1) * base.sx;
      o.sy = (o.sy ?? 1) * base.sy;
      o.alpha = (o.alpha ?? 1) * base.alpha;
      this.brush.put(key, size, draw, base.x + x * base.sx, base.y + y * base.sy, o);
    };
  }

  // W and H are the stage in CSS pixels, already turned to landscape.
  resize(W, H, ratio) {
    this.W = W;
    this.H = H;
    this.ratio = ratio;
    this.s = Math.min(W / WORLD_W, H / WORLD_H);
    this.left = (W - WORLD_W * this.s) / 2;
    this.top = (H - WORLD_H * this.s) / 2;
    const dpr = Math.min(ratio, 2.5, Math.sqrt(4.4e6 / (W * H))) * this.quality;
    this.dpr = dpr;
    this.k = this.s * dpr;
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    this.x0 = Math.round(this.left * dpr);
    this.y0 = Math.round(this.top * dpr);
    this.brush?.drop();
    this.brush = new Brush(this.c, this.k);
    if (this.level) this.load(this.level, false);
  }

  load(level, reset = true) {
    const { k } = this;
    const same = this.level === level;
    this.level = level;
    // The picture starts on a whole pixel, so it stays sharp when copied.
    this.pad = Math.ceil(PAD * k);
    const view = {
      x0: -(this.x0 + this.pad) / k, y0: -(this.y0 + this.pad) / k,
      x1: (this.canvas.width - this.x0 + this.pad) / k, y1: (this.canvas.height - this.y0 + this.pad) / k,
    };
    if (this.terrain) this.terrain.canvas.width = 0;
    this.terrain = paintTerrain(level, view, k);
    this.view = view;
    this.ambient = new Ambient(level.biome, view, this.terrain.pools);
    if (reset || !same) {
      this.fx.clear();
      this.hens = this.terrain.hens.map(([x, y]) => ({ x, y, hx: x, hy: y, tx: x, ty: y, dir: 1, walk: 0, wait: Math.random() * 3, jump: 0, taps: 0 }));
    }
    this.brush.drop();
    for (const type of castOf(level)) {
      const f = figure(type);
      this.brush.warm(f.key, f.box, f.draw, f.frames);
    }
    for (const [name, p] of Object.entries(PROPS)) this.brush.warm(name, p.box, p.draw, p.frames);
    this.warmSoldiers('militia');
  }

  warmSoldiers(look) {
    this.brush.warm(`s:${look}`, SOLDIER_BOX, drawSoldier[look], WALKERS.length);
  }

  toWorld(px, py) {
    return { x: (px - this.left) / this.s, y: (py - this.top) / this.s };
  }

  toScreen(x, y) {
    return { x: this.left + x * this.s, y: this.top + y * this.s };
  }

  // Asks for less detail when the device cannot keep up. False at the floor.
  ease() {
    if (this.quality <= 0.55) return false;
    this.quality *= 0.8;
    this.resize(this.W, this.H, this.ratio);
    return true;
  }

  opt(frame = 0, scale = 1, flip = false, alpha = 1, rot = 0) {
    const { o } = this;
    o.frame = frame;
    o.frames = 1;
    o.scale = scale;
    o.sx = 1;
    o.sy = 1;
    o.flip = flip;
    o.alpha = alpha;
    o.rot = rot;
    o.add = false;
    return o;
  }

  prop(name, x, y, o) {
    const p = PROPS[name];
    o.frames = p.frames ?? 1;
    this.brush.put(name, p.box, p.draw, x, y, o);
  }

  // ---- one frame ------------------------------------------------------------

  draw(w, dt, ui) {
    this.time += dt;
    const { brush: b, c, k, fx, terrain } = this;
    const sh = fx.shake;
    const jx = sh ? Math.round(Math.sin(this.time * 83) * sh * 0.6 * k) : 0;
    const jy = sh ? Math.round(Math.cos(this.time * 71) * sh * 0.6 * k) : 0;
    b.ox = this.x0 + clamp(jx, -this.pad, this.pad);
    b.oy = this.y0 + clamp(jy, -this.pad, this.pad);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.drawImage(terrain.canvas, b.ox - this.x0 - this.pad, b.oy - this.y0 - this.pad);

    fx.drawGround(b);
    for (const z of w.zones) this.zone(z);
    this.auras(w);
    this.guides(w, ui);
    this.shadows(w);

    const items = this.gather(w, ui);
    for (const it of items) this[it.f](w, it.a, ui);
    fx.drawBodies(b, this.body);
    for (const e of w.enemies) if (e.flying) this.enemy(w, e);
    this.beams(w);
    for (const s of w.shots) if (!(s.delay > 0)) this.shot(s);
    fx.draw(b);
    this.bars(w);
    this.ambient.draw(b, this);
    this.markers(w, ui);
    fx.drawTop(b);
    this.veil();
  }

  gather(w, ui) {
    const { items, pool } = this;
    let n = 0;
    const push = (y, f, a) => {
      const it = (pool[n] ??= { y: 0, f: '', a: null });
      it.y = y;
      it.f = f;
      it.a = a;
      items[n++] = it;
    };
    for (const l of this.terrain.live) push(l.y, 'decor', l);
    for (const p of w.plots) p.tower ? push(p.y + 5, 'tower', p.tower) : push(p.y + 2, 'plot', p);
    for (const s of w.soldiers) if (!s.dead) push(s.y, 'soldier', s);
    for (const e of w.enemies) if (!e.flying) push(e.y, 'enemy', e);
    for (const h of this.hens) push(h.y, 'hen', h);
    items.length = n;
    return items.sort((p, q) => p.y - q.y);
  }

  shadows(w) {
    for (const e of w.enemies) {
      if (e.down > 0) continue;
      const far = e.flying || e.z > 4;
      this.prop(far ? 'farShadow' : 'shadow', e.x, e.y + 1, this.opt(0, (e.r / 17) * (far ? 0.85 : 1), false, this.fading(w, e)));
    }
    for (const s of w.soldiers) if (!s.dead) this.prop('shadow', s.x, s.y + 1, this.opt(0, 0.72));
    for (const s of w.shots) {
      if (s.delay > 0) continue;
      if (s.kind === 'meteor') this.prop('ringFire', s.tx, s.ty, this.opt(0, (1.5 - s.t) * 0.8, false, Math.min(1, s.t * 2)));
      else if (s.kind === 'ball' || s.kind === 'flask' || s.kind === 'bomblet') this.prop('shadow', s.x, s.y, this.opt(0, 0.4));
    }
    for (const h of this.hens) this.prop('shadow', h.x, h.y + 1, this.opt(0, 0.6));
  }

  // Monsters melt into the dark of the gate instead of blinking out.
  fading(w, e) {
    const left = w.paths[e.path].length - e.dist;
    return left < 34 ? clamp((left - 4) / 26, 0.05, 1) : 1;
  }

  decor(w, l) {
    if (l.spin) {
      this.brush.put(l.key, l.box, l.draw, l.x, l.y + (l.dy ?? 0), this.opt(0, 1, false, 1, this.time * l.spin));
    } else {
      const o = this.opt(l.frames ? Math.floor(this.time * 10) % l.frames : 0);
      o.frames = l.frames ?? 1;
      this.brush.put(l.key, l.box, l.draw, l.x, l.y + (l.dy ?? 0), o);
    }
  }

  plot(w, p, ui) {
    if (ui.plot === p.id) return;
    const hop = ui.callout ? Math.abs(Math.sin(this.time * 3 + p.id)) * 5 : 0;
    this.brush.put('sign', SIGN_BOX, sign, p.x, p.y + 4 - hop, this.opt());
  }

  // ---- monsters and soldiers --------------------------------------------------

  enemy(w, e) {
    let { x, y, z } = e;
    if (e.hopT !== undefined) {
      const k = (w.time - e.hopT) / 0.34;
      if (k < 1) {
        x = e.hopX + (e.x - e.hopX) * k;
        y = e.hopY + (e.y - e.hopY) * k;
        z += Math.sin(k * Math.PI) * 40;
      }
    }
    if (e.flying) z += 46 + Math.sin(this.time * 3 + e.id) * 3;
    const alpha = this.fading(w, e) * (e.ghost ? 0.86 : 1);
    const { brush: b } = this;

    if (e.down > 0) {
      const f = figure('bones');
      const shake = e.down < 0.5 ? Math.sin(this.time * 50) * 1.6 : 0;
      b.put(f.key, f.box, f.draw, x + shake, y, this.opt(0, 1, e.dir < 0));
      return;
    }
    if (e.slowT > 0 && !e.flying) this.prop('frostRing', x, y + 2, this.opt(0, e.r / 19, false, 0.9 * alpha));
    if (e.hasteT > 0) this.prop('haste', x - e.dir * (e.r + 10 + (this.time * 30) % 8), y - z - 8, this.opt(0, 0.7, e.dir < 0, 0.85));

    const f = figure(e.chicken ? 'chicken' : e.type);
    let frame = Math.floor((((e.walk % 1) + 1) % 1) * WALK) % WALK;
    let sx = 1;
    let sy = 1;
    if (f.cast && !e.chicken && w.time - e.castT < 0.85) {
      frame = f.cast + Math.min(CAST - 1, Math.floor(((w.time - e.castT) / 0.85) * CAST));
    } else if (e.held && !f.air && !e.chicken) {
      const a = swing(w.time - e.swingT, e.atk, true);
      frame = WALK + (a < 0 ? 0 : Math.min(HIT - 1, Math.round(a * (HIT - 1))));
    }
    if (f.air && !e.chicken) frame = Math.floor(((this.time * (e.type === 'bat' ? 2.6 : 1.7) + e.id * 0.37) % 1) * WALK);
    if (e.jumpT > 0) {
      const k = 1 - e.jumpT / e.def.jump.time;
      sy = 1 + Math.sin(k * Math.PI) * 0.16;
      sx = 1 - Math.sin(k * Math.PI) * 0.12;
    }
    const born = w.time - e.born;
    if (e.boss && born < 0) sy = 1;
    const o = this.opt(frame, 1, e.dir < 0, alpha);
    o.frames = f.frames;
    o.sx = sx;
    o.sy = sy;
    b.put(f.key, f.box, f.draw, x, y - z, o);
    const hot = 1 - (w.time - e.flashT) / 0.13;
    if (hot > 0) {
      o.alpha = 0.62 * hot * alpha;
      o.add = true;
      b.put(f.key, f.box, f.draw, x, y - z, o);
      o.add = false;
    }
    if (e.freezeT > 0) this.prop('ice', x, y - z + (e.flying ? e.r * 0.9 : 3), this.opt(0, Math.max(0.62, e.r / 21), false, 1));
    if (e.burnT > 0) {
      const s = 0.4 + e.r / 50;
      const fr = Math.floor(this.time * 13 + e.id) % 6;
      this.prop('fire', x - e.r * 0.45, y - z - e.r * 0.3, this.opt(fr, s));
      this.prop('fire', x + e.r * 0.5, y - z - e.r * 0.7, this.opt((fr + 3) % 6, s * 0.8));
    }
  }

  // Fallen fighters tumble with the sheet they walked with.
  body = (b, f, x, y, o) => {
    if (f.look) {
      o.frame = 8;
      o.frames = WALKERS.length;
      b.put(`s:${f.look}`, SOLDIER_BOX, drawSoldier[f.look], x, y, o);
      return;
    }
    const m = figure(f.type);
    o.frame = f.boss && !m.air ? WALK : 0;
    o.frames = m.frames;
    b.put(m.key, m.box, m.draw, x, y, o);
  };

  soldier(w, s) {
    let frame = 8;
    let flip = s.dir < 0;
    if (s.moving) frame = Math.floor((s.walk % 1) * 8);
    else {
      const a = swing(w.time - s.swingT, s.atk, s.target !== null);
      if (a >= 0) frame = 8 + Math.min(7, Math.round(a * 7));
    }
    if (w.time - s.spinT < 0.3) flip = Math.floor(this.time * 22) % 2 === 0;
    const leaving = s.life !== null && s.life < 3;
    const o = this.opt(frame, 1, flip, leaving && Math.sin(this.time * 18) > 0.2 ? 0.5 : 1);
    o.frames = WALKERS.length;
    const y = s.y - (w.time - s.prayT < 0.7 ? 3 : 0);
    if (w.time - s.prayT < 0.7) this.prop('ringGold', s.x, s.y, this.opt(0, 0.45, false, 0.9));
    this.brush.put(`s:${s.look}`, SOLDIER_BOX, drawSoldier[s.look], s.x, y, Object.assign(o, { frame, frames: WALKERS.length, scale: 1, flip }));
    if (w.time - s.hurtT < 0.1) {
      o.add = true;
      o.alpha = 0.5;
      this.brush.put(`s:${s.look}`, SOLDIER_BOX, drawSoldier[s.look], s.x, y, o);
      o.add = false;
    }
  }

  hen(w, h) {
    const f = figure('chicken');
    const o = this.opt(h.moving ? Math.floor((h.walk % 1) * WALK) : 0, 0.72, h.dir < 0);
    o.frames = f.frames;
    this.brush.put(f.key, f.box, f.draw, h.x, h.y - h.jump, o);
  }

  stepHens(dt, paths, plots) {
    for (const h of this.hens) {
      if (h.vz !== undefined) {
        h.jump += h.vz * dt;
        h.vz -= 700 * dt;
        if (h.jump <= 0) {
          h.jump = 0;
          h.vz = undefined;
        }
      }
      if ((h.wait -= dt) > 0) {
        h.moving = false;
        continue;
      }
      const dx = h.tx - h.x;
      const dy = h.ty - h.y;
      const d = Math.hypot(dx, dy);
      if (d < 3) {
        h.wait = 0.8 + Math.random() * 4;
        for (let i = 0; i < 6; i++) {
          const x = h.hx + (Math.random() - 0.5) * 110;
          const y = h.hy + (Math.random() - 0.5) * 60;
          if (paths.some((p) => p.nearest(x, y).dist < 42) || plots.some((p) => Math.hypot(p.x - x, p.y - y) < 50)) continue;
          if (this.terrain.solid.some((q) => Math.abs(q.x - x) < q.r + 6 && y > q.y - q.top - 8 && y < q.y + 14)) continue;
          h.tx = x;
          h.ty = y;
          break;
        }
        continue;
      }
      h.moving = true;
      const v = Math.min(d, 34 * dt);
      h.x += (dx / d) * v;
      h.y += (dy / d) * v;
      h.walk += dt * 1.9;
      if (Math.abs(dx) > 2) h.dir = dx > 0 ? 1 : -1;
    }
  }

  // ---- towers -----------------------------------------------------------------

  tower(w, t, ui) {
    const { base } = this;
    const age = w.time - t.builtT;
    base.x = t.x;
    base.y = t.y;
    base.alpha = 1;
    base.sx = 1;
    base.sy = 1;
    if (age < 0.4 && age >= 0) {
      const k = age / 0.4;
      const s = Math.sin(k * Math.PI * 2.2) * (1 - k);
      base.sy = 1 + s * 0.3;
      base.sx = 1 - s * 0.16;
    }
    if (ui.tower === t.id) this.glowRing(t.x, t.y + 4, 46);
    const s = t.stats;
    const rate = s.rate || 0;
    const since = w.time - t.shotT;
    placeTower(this.stamp, t.kind, lookOf(t.tier, t.branch), {
      t: this.time + t.id * 1.7,
      shot: rate ? clamp(since / rate, 0, 1) : 1,
      shots: t.shots,
      aim: t.aim,
      flip: Math.cos(t.aim) < -0.05,
      beam: s.beam ? clamp(t.beamT / s.beam.ramp, 0, 1) : 0,
    });
    if (t.burnT > 0) {
      const n = Math.ceil(clamp(t.taps / 5, 0.2, 1) * 5);
      for (let i = 0; i < n; i++) {
        const fr = Math.floor(this.time * 12 + i * 2.3) % 6;
        this.prop('fire', t.x + [-20, 18, 0, -12, 14][i], t.y + [2, 0, 8, -36, -44][i], this.opt(fr, [1.15, 1.05, 1.3, 1, 0.9][i]));
      }
    }
  }

  auras(w) {
    for (const t of w.towers) {
      if (!t.stats.aura || t.burnT > 0) continue;
      const busy = clamp(1 - (w.time - t.shotT - 0.4) / 0.8, 0.22, 1);
      const r = t.stats.range;
      const c = this.brush.world(1);
      const g = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
      g.addColorStop(0, `rgba(214,244,255,${0.3 * busy})`);
      g.addColorStop(0.8, `rgba(190,232,255,${0.2 * busy})`);
      g.addColorStop(1, 'rgba(190,232,255,0)');
      c.save();
      c.translate(t.x, t.y);
      c.scale(1, SQUASH);
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.fill();
      c.restore();
    }
  }

  blizzards(w) {
    for (const t of w.towers) {
      if (!t.stats.aura || t.burnT > 0) continue;
      const busy = clamp(1 - (w.time - t.shotT - 0.4) / 0.8, 0, 1);
      if (busy <= 0) continue;
      const r = t.stats.range;
      for (let i = 0; i < 22; i++) {
        const q = (i * 0.618) % 1;
        const a = this.time * (1.5 + q) + i * 1.7;
        const d = r * (0.22 + 0.72 * q);
        this.prop('flake', t.x + Math.cos(a) * d, t.y + Math.sin(a) * d * SQUASH - 16 - ((i * 7) % 26), this.opt(0, 0.8 + q * 0.9, false, busy * 0.95));
      }
    }
  }

  beams(w) {
    this.blizzards(w);
    for (const t of w.towers) {
      const s = t.stats;
      if (s.beam && t.target !== null && t.beamT > 0 && !(t.burnT > 0)) {
        const e = w.enemyById(t.target);
        if (e) this.beam(t, e, clamp(t.beamT / s.beam.ramp, 0, 1));
      }
      if (s.flame && w.time - t.flameT < 0.12) this.jet(t, s);
    }
  }

  beam(t, e, heat) {
    const x0 = t.x;
    const y0 = t.y - 100;
    const x1 = e.x;
    const y1 = e.y - (e.flying ? 46 : 0) - e.r * 0.9 - e.z;
    const c = this.brush.world(1);
    const w = 3 + heat * 7 + Math.sin(this.time * 50) * 0.8;
    c.lineCap = 'round';
    const wave = (off) => {
      c.beginPath();
      c.moveTo(x0, y0);
      const nx = -(y1 - y0);
      const ny = x1 - x0;
      const len = Math.hypot(nx, ny) || 1;
      for (let i = 1; i <= 8; i++) {
        const q = i / 8;
        const j = i === 8 ? 0 : Math.sin(this.time * 34 + i * 2 + off) * (1 + heat * 2.4);
        c.lineTo(x0 + (x1 - x0) * q + (nx / len) * j, y0 + (y1 - y0) * q + (ny / len) * j);
      }
      c.stroke();
    };
    for (const [mul, col, off] of [[3.4, `rgba(255,90,210,${0.18 + heat * 0.14})`, 0], [1.7, heat > 0.75 ? '#ff4fc0' : '#ff7fd8', 0], [0.75, '#ffffff', 1]]) {
      c.lineWidth = w * mul;
      c.strokeStyle = col;
      wave(off);
    }
    this.prop('burst', x1, y1, this.opt(0, 0.35 + heat * 0.5 + Math.random() * 0.12, false, 0.95, this.time * 9));
    if (Math.random() < 0.3 + heat * 0.4) {
      this.fx.spray('star', 1, x1, y1, 0, { v0: 40, v1: 120, up0: 20, up1: 100, s0: 0.7, s1: 0.2, life: 0.35 });
    }
  }

  jet(t, s) {
    const cos = Math.cos(t.aim);
    const sin = Math.sin(t.aim) * SQUASH;
    this.jetDebt = (this.jetDebt ?? 0) + 1.7;
    while (this.jetDebt >= 1) {
      this.jetDebt--;
      const life = 0.3 + Math.random() * 0.12;
      const v = (s.range - 34) / life;
      const a = t.aim + (Math.random() - 0.5) * s.flame.cone * 1.5;
      this.fx.add(Math.random() < 0.78 ? 'flameBit' : 'firePuff', t.x + 8 + cos * 42, t.y + sin * 42, 32, {
        vx: Math.cos(a) * v, vy: Math.sin(a) * v * SQUASH, vz: -40 + Math.random() * 50, life, s0: 0.45, s1: 1.9, fade: 0.5, vr: 4,
      });
    }
  }

  // ---- shots and pools ----------------------------------------------------------

  shot(s) {
    const x = s.x;
    const y = s.y - s.z;
    const rot = Math.atan2(s.y - s.z - (s.py - s.pz), s.x - s.px);
    const { fx } = this;
    if (s.kind === 'arrow') {
      this.prop(s.crit ? 'arrowCrit' : s.poison ? 'arrowPoison' : 'arrow', x, y, this.opt(0, s.branch === 'a' ? 1.35 : 1, false, 1, rot || 0.001));
    } else if (s.kind === 'bolt') {
      this.prop(s.branch === 'b' ? 'boltb' : s.tier >= 3 ? 'bolt3' : 'bolt1', x, y, this.opt(0, 0.7 + s.tier * 0.1, false, 1, rot || 0.001));
      if (Math.random() < 0.5) fx.add('star', x, s.y, s.z, { vz: 10, life: 0.3, s0: 0.6, s1: 0.1, vr: 5 });
    } else if (s.kind === 'ball') {
      this.prop('ball', x, y, this.opt(0, s.branch === 'a' ? 1.5 : 0.85 + s.tier * 0.1));
      if (Math.random() < 0.45) fx.add('smoke', x, s.y, s.z, { vz: 8, life: 0.35, s0: 0.42, s1: 0.1, alpha: 0.55 });
    } else if (s.kind === 'bomblet') {
      this.prop('ball', x, y, this.opt(0, 0.62));
    } else if (s.kind === 'shard') {
      this.prop('shard', x, y, this.opt(0, 0.8 + s.tier * 0.1, false, 1, rot || 0.001));
    } else if (s.kind === 'flask') {
      this.prop(s.branch ? `flask${s.branch}` : 'flask1', x, y, this.opt(0, 0.85 + s.tier * 0.06, false, 1, s.t * 11 + 0.001));
    } else if (s.kind === 'meteor') {
      this.prop('meteor', x, y, this.opt(0, 1.15, false, 1, 0));
      fx.add('flameBit', x + 6, s.y, s.z + 12, { vx: 20, vz: 60, life: 0.32, s0: 1.1, s1: 0.1 });
      if (Math.random() < 0.5) fx.add('smoke', x + 10, s.y, s.z + 24, { vz: 30, life: 0.5, s0: 0.7, s1: 1.1, alpha: 0.5 });
    }
  }

  zone(z) {
    const age = z.life - z.t;
    const grow = age < 0.18 ? 0.4 + (age / 0.18) * 0.6 : 1;
    const name = z.shred ? 'poola' : z.gild ? 'poolb' : 'pool1';
    const o = this.opt(Math.floor(this.time * 7 + z.seed * 8) % 8, (z.r / 50) * grow, z.seed > 0.5, Math.min(1, z.t / 0.6));
    this.prop(name, z.x, z.y, o);
  }

  // ---- numbers over heads ----------------------------------------------------------

  bars(w) {
    const c = this.brush.world(1);
    const bar = (x, y, wide, tall, part, color) => {
      c.fillStyle = INK;
      c.fillRect(x - wide / 2 - 1.6, y - 1.6, wide + 3.2, tall + 3.2);
      c.fillStyle = '#6b2f3a';
      c.fillRect(x - wide / 2, y, wide, tall);
      c.fillStyle = color;
      c.fillRect(x - wide / 2, y, wide * clamp(part, 0, 1), tall);
      c.fillStyle = 'rgba(255,255,255,.35)';
      c.fillRect(x - wide / 2, y, wide * clamp(part, 0, 1), tall * 0.35);
    };
    let icons = null;
    for (const e of w.enemies) {
      if (e.down > 0 || (e.hp >= e.maxHp && e.acidT <= 0)) continue;
      const f = figure(e.chicken ? 'chicken' : e.type);
      const lift = e.z + (e.flying ? 46 : 0);
      const y = e.y - lift - f.head * (f.air && !e.chicken ? 1 : 1) - (e.boss ? 14 : 9);
      const part = e.hp / e.maxHp;
      bar(e.x, y, clamp(e.r * 1.75, 22, 74), e.boss ? 7 : 4, part, part > 0.55 ? '#7be04a' : part > 0.27 ? '#ffc93c' : '#ff5a4a');
      if (e.acidT > 0) (icons ??= []).push(e.x - clamp(e.r * 0.875, 11, 37) - 10, y + 2);
    }
    for (const s of w.soldiers) {
      if (s.dead || s.hp >= s.maxHp) continue;
      const y = s.y - 54;
      const part = s.hp / s.maxHp;
      bar(s.x, y, 22, 3.4, part, part > 0.35 ? '#5fc8ff' : '#ff8a4a');
    }
    if (icons) for (let i = 0; i < icons.length; i += 2) this.prop('melted', icons[i], icons[i + 1], this.opt(0, 0.8));
  }

  // Little signs of what is going on with a monster.
  sprinkle(w, dt) {
    const { fx } = this;
    for (const e of w.enemies) {
      if (e.down > 0) continue;
      const lift = (e.flying ? 46 : 0) + e.z;
      const at = (name, rate, o) => {
        if (Math.random() < rate * dt) fx.add(name, e.x + (Math.random() - 0.5) * e.r * 1.4, e.y, lift + Math.random() * e.r * 1.6, o);
      };
      if (e.poisonT > 0 || (e.poolT > 0 && !e.gildT)) at('toxic', 5, { vz: 34, life: 0.6, s0: 0.34, s1: 0.1 });
      if (e.gildT > 0) at('goldPuff', 6, { vz: 40, life: 0.6, s0: 0.34, s1: 0.1 });
      if (w.time - (e.regenT ?? -9) < 0.1) at('plus', 4, { vz: 36, life: 0.8, s0: 0.9, s1: 0.5 });
      if (e.freezeT > 0) at('iceBit', 2, { vz: 14, life: 0.6, s0: 0.5, s1: 0.1 });
      if (e.type === 'dragon') at('ember', 9, { vz: 60, vx: 10, life: 1.1, s0: 1.8, s1: 0.4 });
      if (e.type === 'imp') at('smoke', 6, { vz: 50, life: 0.5, s0: 0.3, s1: 0.5, alpha: 0.5 });
    }
    for (const t of w.towers) {
      if (t.burnT > 0 && Math.random() < 9 * dt) fx.add('soot', t.x + (Math.random() - 0.5) * 40, t.y, 40 + Math.random() * 40, { vz: 60, vx: 10, life: 1, s0: 0.5, s1: 1.3, alpha: 0.6, fade: 0.8 });
    }
  }

  // ---- what the player is pointing at -------------------------------------------------

  glowRing(x, y, r) {
    const c = this.brush.world(1);
    c.lineWidth = 5;
    c.strokeStyle = `rgba(255,236,150,${0.65 + Math.sin(this.time * 6) * 0.25})`;
    c.beginPath();
    c.ellipse(x, y, r, r * 0.66, 0, 0, TAU);
    c.stroke();
  }

  reach(x, y, r, color, fill, dash = true) {
    const c = this.brush.world(1);
    c.beginPath();
    c.ellipse(x, y, r, r * SQUASH, 0, 0, TAU);
    c.fillStyle = fill;
    c.fill();
    c.lineWidth = 5.5;
    c.strokeStyle = 'rgba(43,26,28,.55)';
    c.stroke();
    if (dash) {
      c.setLineDash([16, 11]);
      c.lineDashOffset = -this.time * 26;
    }
    c.lineWidth = 3;
    c.strokeStyle = color;
    c.stroke();
    c.setLineDash([]);
  }

  guides(w, ui) {
    if (ui.callout) for (const p of w.plots) if (!p.tower && (ui.callout === true || ui.callout === p.id + 1)) this.glowRing(p.x, p.y + 4, 44 + Math.sin(this.time * 5) * 3);
    if (ui.plot !== undefined && ui.plot !== null) this.glowRing(w.plots[ui.plot].x, w.plots[ui.plot].y + 4, 46);
    if (ui.next) this.reach(ui.next.x, ui.next.y, ui.next.r, '#9dff7a', 'rgba(157,255,122,.12)');
    if (ui.range) this.reach(ui.range.x, ui.range.y, ui.range.r, '#ffffff', 'rgba(255,255,255,.13)');
    if (ui.rally) {
      const t = ui.rally;
      this.reach(t.x, t.y, t.stats.range, '#8fd0ff', 'rgba(143,208,255,.16)');
    }
  }

  markers(w, ui) {
    const t = ui.rally ?? (ui.tower ? w.towers.find((q) => q.id === ui.tower) : null);
    if (t?.rally) {
      this.prop('rallyRing', t.rally.x, t.rally.y, this.opt(0, 1, false, 0.9));
      this.prop('rally', t.rally.x, t.rally.y, this.opt(Math.floor(this.time * 9) % 8, 0.9));
    }
    if (this.flagT > this.time) {
      const k = this.flagT - this.time;
      this.prop('rally', this.flagX, this.flagY - Math.max(0, k - 1.1) * 160, this.opt(Math.floor(this.time * 9) % 8, 1, false, Math.min(1, k * 2)));
    }
    if (ui.aim) {
      const { x, y, r, ok } = ui.aim;
      const c = ok ? '#ffd24a' : '#ff6a5a';
      this.reach(x, y, r, c, ok ? 'rgba(255,190,60,.2)' : 'rgba(255,80,70,.2)');
    }
    if (ui.enemy) {
      const e = w.enemyById(ui.enemy);
      if (e) this.glowRing(e.x, e.y - (e.flying ? 0 : 2), e.r * 1.35);
    }
  }

  plant(x, y) {
    this.flagX = x;
    this.flagY = y;
    this.flagT = this.time + 1.4;
  }

  // Washes over the whole picture: cold for the freeze spell, red when hearts are lost.
  veil() {
    const { c, fx, canvas } = this;
    const wash = (rgb, a) => {
      if (a <= 0.01) return;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      const g = c.createRadialGradient(canvas.width / 2, canvas.height / 2, canvas.height * 0.3, canvas.width / 2, canvas.height / 2, canvas.width * 0.62);
      g.addColorStop(0, `rgba(${rgb},${a * 0.12})`);
      g.addColorStop(1, `rgba(${rgb},${a * 0.72})`);
      c.fillStyle = g;
      c.fillRect(0, 0, canvas.width, canvas.height);
    };
    wash('150,220,255', fx.cold);
    wash('255,40,50', fx.pain * 0.8);
  }

  // ---- picking --------------------------------------------------------------------------

  // What is under a finger, in world units. Generous, because fingers are wide.
  pick(w, x, y) {
    for (const t of w.towers) if (t.burnT > 0 && Math.abs(t.x - x) < 52 && y > t.y - 110 && y < t.y + 36) return { tower: t, fire: true };
    let best = null;
    let score = 1;
    for (const e of w.enemies) {
      if (e.down > 0) continue;
      const cy = e.y - (e.flying ? 46 : 0) - e.r * 0.8 - e.z;
      const q = Math.hypot(e.x - x, cy - y) / (e.r + 14);
      if (q < score) {
        score = q;
        best = { enemy: e };
      }
    }
    let near = null;
    let gap = 1;
    for (const p of w.plots) {
      const foot = Math.sqrt(near2(p.x, p.y + 2, x, y)) / 46;
      const tall = p.tower ? 62 : 26;
      const body = Math.abs(p.x - x) < 32 && y < p.y && y > p.y - tall ? 0.7 : 9;
      const q = Math.min(foot, body);
      if (q < gap) {
        gap = q;
        near = p.tower ? { tower: p.tower } : { plot: p };
      }
    }
    if (near && (!best || gap < 0.75)) return near;
    if (best) return best;
    for (const h of this.hens) if (Math.hypot(h.x - x, h.y - 12 - y) < 30) return { hen: h };
    return null;
  }

  // One more frame of everything that moves by itself.
  animate(w, dt) {
    this.fx.step(dt);
    this.ambient.step(dt);
    this.sprinkle(w, dt);
    this.stepHens(dt, w.paths, w.plots);
  }
}
