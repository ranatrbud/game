// Drawings are made of many small paths, far too slow to redraw sixty times a second.
// The brush paints each one once, at the exact size it has on screen, and from then
// on only copies pixels.
const NONE = {};
const ROW = 2048; // widest sheet, well inside what phones allow

export class Brush {
  constructor(c, k) {
    this.c = c;
    this.k = k; // device pixels per world unit
    this.ox = 0;
    this.oy = 0;
    this.alpha = 1;
    this.sheets = new Map();
  }

  make(key, box, draw, frames) {
    const { k } = this;
    const [l, t, r, b] = box;
    const w = Math.ceil((r - l) * k) + 4;
    const h = Math.ceil((b - t) * k) + 4;
    const cols = Math.max(1, Math.min(frames, Math.floor(ROW / w)));
    const canvas = document.createElement('canvas');
    canvas.width = w * cols;
    canvas.height = h * Math.ceil(frames / cols);
    const s = { canvas, c: canvas.getContext('2d'), w, h, cols, frames, draw, dx: l * k - 2, dy: t * k - 2, done: new Uint8Array(frames) };
    this.sheets.set(key, s);
    return s;
  }

  paint(s, i) {
    const { c, w, h, cols, dx, dy } = s;
    const x = (i % cols) * w;
    const y = Math.floor(i / cols) * h;
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.setTransform(this.k, 0, 0, this.k, x - dx, y - dy);
    s.draw(c, i);
    c.restore();
    s.done[i] = 1;
  }

  // Paints every frame ahead of time so nothing stutters in battle.
  warm(key, box, draw, frames = 1) {
    const s = this.sheets.get(key) ?? this.make(key, box, draw, frames);
    for (let i = 0; i < s.frames; i++) if (!s.done[i]) this.paint(s, i);
  }

  // o: frame, frames, scale, sx, sy, rot, flip, alpha, add (brighten)
  put(key, box, draw, x, y, o = NONE) {
    const s = this.sheets.get(key) ?? this.make(key, box, draw, o.frames ?? 1);
    const i = o.frame ?? 0;
    if (!s.done[i]) this.paint(s, i);
    const { c, k } = this;
    const m = o.scale ?? 1;
    const sx = m * (o.sx ?? 1) * (o.flip ? -1 : 1);
    const sy = m * (o.sy ?? 1);
    if (o.rot) {
      const cos = Math.cos(o.rot);
      const sin = Math.sin(o.rot);
      c.setTransform(cos * sx, sin * sx, -sin * sy, cos * sy, this.ox + x * k, this.oy + y * k);
    } else {
      c.setTransform(sx, 0, 0, sy, this.ox + x * k, this.oy + y * k);
    }
    c.globalAlpha = (o.alpha ?? 1) * this.alpha;
    if (o.add) c.globalCompositeOperation = 'lighter';
    c.drawImage(s.canvas, (i % s.cols) * s.w, Math.floor(i / s.cols) * s.h, s.w, s.h, s.dx, s.dy, s.w, s.h);
    if (o.add) c.globalCompositeOperation = 'source-over';
  }

  // For the few things drawn as plain shapes, in world units.
  world(alpha = 1) {
    const { c, k } = this;
    c.setTransform(k, 0, 0, k, this.ox, this.oy);
    c.globalAlpha = alpha * this.alpha;
    return c;
  }

  drop(test = () => true) {
    for (const [key, s] of this.sheets) {
      if (!test(key)) continue;
      s.canvas.width = 0; // hands the memory back at once on iOS
      this.sheets.delete(key);
    }
  }
}

// How much of its box a drawing really covers, in its own units.
const probe = { canvas: null, c: null };
export function bounds(box, draw, scale = 0.5) {
  const [l, t, r, b] = box;
  if (!probe.canvas) {
    probe.canvas = document.createElement('canvas');
    probe.c = probe.canvas.getContext('2d', { willReadFrequently: true });
  }
  const w = Math.ceil((r - l) * scale);
  const h = Math.ceil((b - t) * scale);
  probe.canvas.width = w;
  probe.canvas.height = h;
  const { c } = probe;
  c.setTransform(scale, 0, 0, scale, -l * scale, -t * scale);
  draw(c, 0);
  const { data } = c.getImageData(0, 0, w, h);
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] < 90) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < x0) return { l, t, r, b };
  return { l: l + x0 / scale, t: t + y0 / scale, r: l + (x1 + 1) / scale, b: t + (y1 + 1) / scale };
}
