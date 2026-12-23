// The drawing kit. Every shape gets the same treatment: flat colour, a shadow
// along its lower right edge, a light along its upper left, and a thick outline.
export const INK = '#2b1a1c';
export const TAU = Math.PI * 2;

const hex = (h) => {
  const n = parseInt(h.length === 4 ? h.slice(1).replace(/./g, '$&$&') : h.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const mixes = new Map();
export function mix(a, b, t) {
  const key = a + b + t;
  let out = mixes.get(key);
  if (!out) {
    const [p, q] = [hex(a), hex(b)];
    out = `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
    mixes.set(key, out);
  }
  return out;
}
export const dark = (c, t = 0.28) => mix(c, '#2a1238', t);
export const light = (c, t = 0.38) => mix(c, '#fff6cf', t);
export const alpha = (c, a) => {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
};

const paths = new Map();
export const P = (d) => {
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  return p;
};
export const ell = (x, y, rx, ry = rx, rot = 0) => {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, rot, 0, TAU);
  return p;
};
export const box = (x, y, w, h, r = 2) => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
};
export const poly = (...pts) => {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
};

function rim(c, p, color, dx, dy) {
  const q = new Path2D();
  q.rect(-600, -600, 1200, 1200);
  q.addPath(p, new DOMMatrix([1, 0, 0, 1, dx, dy]));
  c.fillStyle = color;
  c.fill(q, 'evenodd');
}

// o: w outline width (0 = none), s shadow size, l light size, shade/lit colours
export function ink(c, shape, fill, o = {}) {
  const p = typeof shape === 'string' ? P(shape) : shape;
  c.fillStyle = fill;
  c.fill(p);
  const s = o.s ?? 3;
  const l = o.l ?? 1.8;
  if (s || l) {
    c.save();
    c.clip(p);
    const solid = typeof fill === 'string' && fill[0] === '#';
    if (s) rim(c, p, o.shade ?? (solid ? dark(fill) : 'rgba(42,18,56,.25)'), -s * 0.8, -s);
    if (l) rim(c, p, o.lit ?? (solid ? light(fill) : 'rgba(255,246,207,.35)'), l * 0.8, l);
    c.restore();
  }
  if (o.w !== 0) {
    c.strokeStyle = o.ink ?? INK;
    c.lineWidth = o.w ?? 2.6;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.stroke(p);
  }
}

export function line(c, d, color = INK, w = 2, o = {}) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = o.cap ?? 'round';
  c.lineJoin = 'round';
  c.stroke(typeof d === 'string' ? P(d) : d);
}

export function dot(c, x, y, r, color, ry = r) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, TAU);
  c.fill();
}

// An arm or leg: a fat outlined stroke, with one optional bend.
export function limb(c, x1, y1, x2, y2, w, color, o = {}) {
  const bx = o.bx ?? (x1 + x2) / 2;
  const by = o.by ?? (y1 + y2) / 2;
  const trace = (dx, dy) => {
    c.beginPath();
    c.moveTo(x1 + dx, y1 + dy);
    c.quadraticCurveTo(bx + dx, by + dy, x2 + dx, y2 + dy);
    c.stroke();
  };
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = o.ink ?? INK;
  c.lineWidth = w + (o.ow ?? 2.4) * 2;
  trace(0, 0);
  c.strokeStyle = dark(color);
  c.lineWidth = w;
  trace(0, 0);
  c.strokeStyle = color;
  c.lineWidth = w * 0.68;
  trace(-w * 0.13, -w * 0.13);
}

// Draws in a turned, shifted frame.
export function at(c, x, y, rot, fn, sx = 1, sy = sx) {
  c.save();
  c.translate(x, y);
  if (rot) c.rotate(rot);
  if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  fn(c);
  c.restore();
}

// Foot position through one step: slides back on the ground, then lifts forward.
export function stride(p) {
  const q = ((p % 1) + 1) % 1;
  if (q < 0.5) return { x: 1 - 4 * q, y: 0 };
  const k = (q - 0.5) * 2;
  return { x: -1 + 2 * k, y: Math.sin(k * Math.PI) };
}

// Weapon arm angle over one blow, a from 0 to 1. Negative a means not attacking.
export function blow(a, rest = 0, up = -2.1, down = 0.75) {
  if (a < 0) return rest;
  if (a < 0.35) return rest + (up - rest) * Math.sin((a / 0.35) * (Math.PI / 2));
  if (a < 0.55) return up + (down - up) * ((a - 0.35) / 0.2) ** 2;
  return down + (rest - down) * ((a - 0.55) / 0.45);
}

// A small seeded generator for scenery and textures.
export function dice(seed) {
  let s = seed >>> 0 || 1;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (a, b) => a + (b - a) * next();
  next.pick = (l) => l[Math.floor(next() * l.length)];
  return next;
}
