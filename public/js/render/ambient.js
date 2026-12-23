// Weather and small life, so an empty field still breathes.
import { PROPS } from './props.js';

const R = (a, b) => a + Math.random() * (b - a);
const KINDS = {
  meadow: [['cloudShade', 3], ['butterfly', 4]],
  forest: [['cloudShade', 2], ['leaf', 12], ['firefly', 7]],
  snow: [['flake', 58]],
  grave: [['mist', 6], ['firefly', 12]],
  lava: [['ember', 34]],
};

export class Ambient {
  constructor(biome, view, pools = []) {
    this.view = view;
    this.pools = pools;
    this.list = [];
    this.t = 0;
    for (const [name, n] of KINDS[biome]) {
      for (let i = 0; i < n; i++) this.list.push(this.make(name, R(view.x0, view.x1), R(view.y0, view.y1)));
    }
    this.o = { frame: 0, frames: 1, scale: 1, sx: 1, sy: 1, flip: false, rot: 0, alpha: 1, add: false };
  }

  make(name, x, y) {
    const p = { name, x, y, a: R(0, 6.28), s: 1, vx: 0, vy: 0, alpha: 1 };
    if (name === 'flake') Object.assign(p, { vx: R(-26, -8), vy: R(26, 62), s: R(0.5, 1.25), alpha: R(0.55, 1) });
    if (name === 'ember') Object.assign(p, { vx: R(-4, 14), vy: R(-46, -16), s: R(0.7, 1.7) });
    if (name === 'leaf') Object.assign(p, { vx: R(8, 24), vy: R(14, 30), s: R(0.7, 1.1) });
    if (name === 'cloudShade') Object.assign(p, { vx: R(7, 13), s: R(1, 1.8) });
    if (name === 'mist') Object.assign(p, { vx: R(4, 13), s: R(1.2, 2.2) });
    if (name === 'butterfly') Object.assign(p, { hx: x, hy: y, s: R(0.8, 1.1) });
    if (name === 'firefly') Object.assign(p, { hx: x, hy: y, s: R(0.8, 1.2) });
    return p;
  }

  step(dt) {
    this.t += dt;
    const { x0, x1, y0, y1 } = this.view;
    for (const p of this.list) {
      if (p.name === 'butterfly' || p.name === 'firefly') {
        const k = p.name === 'butterfly' ? 0.5 : 0.28;
        p.hx += Math.sin(this.t * 0.13 + p.a) * 9 * dt;
        p.x = p.hx + Math.sin(this.t * k + p.a) * 70 + Math.sin(this.t * k * 3.1 + p.a) * 16;
        p.y = p.hy + Math.cos(this.t * k * 1.3 + p.a) * 34 + Math.sin(this.t * 5 + p.a) * (p.name === 'butterfly' ? 4 : 1);
        continue;
      }
      p.x += (p.vx + Math.sin(this.t * 0.9 + p.a) * 9) * dt;
      p.y += p.vy * dt;
      const m = p.name === 'cloudShade' ? 330 : p.name === 'mist' ? 280 : 10;
      if (p.x < x0 - m) p.x = x1 + m;
      if (p.x > x1 + m) p.x = x0 - m;
      if (p.y > y1 + 10) p.y = y0 - 10;
      if (p.y < y0 - 10) {
        const from = this.pools.length && Math.random() < 0.5 ? this.pools[Math.floor(Math.random() * this.pools.length)] : null;
        p.x = from ? from[0] + R(-20, 20) : R(x0, x1);
        p.y = from ? from[1] : y1 + 10;
      }
    }
  }

  draw(b) {
    const { o } = this;
    for (const p of this.list) {
      const art = PROPS[p.name];
      o.frames = art.frames ?? 1;
      o.frame = art.frames ? Math.floor(this.t * 14 + p.a) % art.frames : 0;
      o.scale = p.s;
      o.rot = p.name === 'leaf' ? this.t * 1.4 + p.a : 0;
      o.alpha = p.name === 'firefly' ? 0.45 + Math.sin(this.t * 2.2 + p.a * 3) * 0.45 : p.alpha;
      if (o.alpha > 0.02) b.put(p.name, art.box, art.draw, p.x, p.y, o);
    }
  }
}
