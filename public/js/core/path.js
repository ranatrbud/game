// A road: control points smoothed with a centripetal Catmull-Rom spline and
// resampled at an even spacing, so "distance along the road" is a plain lookup.
const STEP = 6;

function spline(points) {
  if (points.length < 3) return points.map((p) => [p[0], p[1]]);
  const first = points[0];
  const last = points[points.length - 1];
  const p = [
    [2 * first[0] - points[1][0], 2 * first[1] - points[1][1]],
    ...points,
    [2 * last[0] - points[points.length - 2][0], 2 * last[1] - points[points.length - 2][1]],
  ];
  const out = [];
  const knot = (t, a, b) => t + Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
  for (let i = 1; i < p.length - 2; i++) {
    const [a, b, c, d] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    const t0 = 0;
    const t1 = knot(t0, a, b);
    const t2 = knot(t1, b, c);
    const t3 = knot(t2, c, d);
    const samples = Math.max(8, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4));
    for (let k = 0; k < samples; k++) {
      const t = t1 + ((t2 - t1) * k) / samples;
      const mix = (u, v, tu, tv, j) => ((tv - t) * u[j] + (t - tu) * v[j]) / (tv - tu);
      const at = (j) => {
        const A1 = mix(a, b, t0, t1, j);
        const A2 = mix(b, c, t1, t2, j);
        const A3 = mix(c, d, t2, t3, j);
        const B1 = ((t2 - t) * A1 + (t - t0) * A2) / (t2 - t0);
        const B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1);
        return ((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1);
      };
      out.push([at(0), at(1)]);
    }
  }
  out.push([last[0], last[1]]);
  return out;
}

export class Path {
  constructor(points) {
    const dense = spline(points);
    const xs = [dense[0][0]];
    const ys = [dense[0][1]];
    let carry = 0;
    for (let i = 1; i < dense.length; i++) {
      let [ax, ay] = dense[i - 1];
      const [bx, by] = dense[i];
      let seg = Math.hypot(bx - ax, by - ay);
      while (carry + seg >= STEP) {
        const f = (STEP - carry) / seg;
        ax += (bx - ax) * f;
        ay += (by - ay) * f;
        xs.push(ax);
        ys.push(ay);
        seg = Math.hypot(bx - ax, by - ay);
        carry = 0;
      }
      carry += seg;
    }
    this.xs = Float32Array.from(xs);
    this.ys = Float32Array.from(ys);
    this.length = (xs.length - 1) * STEP;
  }

  // Position and unit heading at distance d.
  at(d, out = {}) {
    const n = this.xs.length;
    const f = Math.min(Math.max(d / STEP, 0), n - 1.001);
    const i = Math.floor(f);
    const k = f - i;
    out.x = this.xs[i] + (this.xs[i + 1] - this.xs[i]) * k;
    out.y = this.ys[i] + (this.ys[i + 1] - this.ys[i]) * k;
    // A heading taken over a few samples keeps sprites from jittering in bends.
    const a = Math.max(0, i - 2);
    const b = Math.min(n - 1, i + 3);
    const dx = this.xs[b] - this.xs[a];
    const dy = this.ys[b] - this.ys[a];
    const len = Math.hypot(dx, dy) || 1;
    out.tx = dx / len;
    out.ty = dy / len;
    return out;
  }

  nearest(x, y) {
    let best = Infinity;
    let at = 0;
    for (let i = 0; i < this.xs.length; i++) {
      const dx = this.xs[i] - x;
      const dy = this.ys[i] - y;
      const q = dx * dx + dy * dy;
      if (q < best) {
        best = q;
        at = i;
      }
    }
    return { d: at * STEP, x: this.xs[at], y: this.ys[at], dist: Math.sqrt(best) };
  }

  // Evenly spaced points, for drawing.
  points(every = 1) {
    const out = [];
    for (let i = 0; i < this.xs.length; i += every) out.push([this.xs[i], this.ys[i]]);
    out.push([this.xs[this.xs.length - 1], this.ys[this.ys.length - 1]]);
    return out;
  }
}
