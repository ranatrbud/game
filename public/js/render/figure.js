// Shared anatomy for everyone who walks: legs, arms, eyes and hand weapons.
// Figures face right, stand on y = 0 and grow upwards (negative y).
//
// A pose is { walk: 0..1 or null when standing, atk: 0..1 or -1, cast: 0..1 or -1 }
import { INK, TAU, at, blow, dark, dot, ell, ink, limb, line, stride } from './ink.js';

export const bob = (p, h) => (p.walk === null ? 0 : -Math.abs(Math.sin(p.walk * TAU)) * h);
export const sway = (p, k, shift = 0) => (p.walk === null ? 0 : Math.sin((p.walk + shift) * TAU) * k);
export const lean = (p, k = 0.14) => blow(p.atk, 0, -k * 0.6, k);

// side 1 is the near leg, -1 the far one.
export function leg(c, p, side, o) {
  const s = p.walk === null ? { x: 0.5 * side, y: 0 } : stride(side > 0 ? p.walk : p.walk + 0.5);
  const far = side < 0;
  const hx = (o.x ?? 0) - side * o.gap;
  const fx = hx + s.x * o.step;
  const fy = -s.y * o.lift - (far ? 1.5 : 0);
  limb(c, hx, -o.hip, fx, fy - o.foot * 0.6, o.w, far ? dark(o.color, 0.2) : o.color, {
    bx: (hx + fx) / 2 + 2 + s.y * 3, by: -o.hip * 0.5,
  });
  const shoe = o.shoe ?? o.color;
  ink(c, ell(fx + o.foot * 0.32, fy - o.foot * 0.45, o.foot, o.foot * 0.56), far ? dark(shoe, 0.2) : shoe, { s: 1.6, l: 1, w: 2.2 });
}

export function legs(c, p, o) {
  leg(c, p, -1, o);
  leg(c, p, 1, o);
}

// Angle 0 points forward, negative is up. `held` draws along +x from the fist.
export function arm(c, x, y, a, len, w, color, held, tilt = -1) {
  const hx = x + Math.cos(a) * len;
  const hy = y + Math.sin(a) * len;
  if (held) at(c, hx, hy, a + tilt, held);
  limb(c, x, y, hx, hy, w, color, { bx: (x + hx) / 2 - Math.sin(a) * 1.5, by: (y + hy) / 2 + 2 });
  ink(c, ell(hx, hy, w * 0.72), color, { s: 1.2, l: 0.8, w: 2.2 });
}

export function eye(c, x, y, r = 2.8, o = {}) {
  const ry = r * (o.tall ?? 1.12);
  dot(c, x, y, r + 1.1, INK, ry + 1.1);
  dot(c, x, y, r, o.color ?? '#fff7d2', ry);
  dot(c, x + r * (o.look ?? 0.32), y + r * 0.12, r * (o.size ?? 0.5), o.pupil ?? INK);
}

export function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, `${color}00`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

export function brow(c, x1, y1, x2, y2, w = 2.4) {
  c.strokeStyle = INK;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}

export const tooth = (c, x, y, h = 3.5, w = 1.6) =>
  ink(c, new Path2D(`M${x - w},${y}L${x},${y - h}L${x + w},${y}Z`), '#fffbe8', { s: 0, l: 0, w: 1.2 });

// ---- things to hold ---------------------------------------------------------

export const HELD = {
  club(c) {
    ink(c, 'M-3,-1.8 L10,-3.6 Q21,-6.5 22,0 Q21,6.5 10,3.6 L-3,1.8 Z', '#a87443', { s: 2 });
    dot(c, 13, -1.5, 1.2, '#e8e0cf');
    dot(c, 18, 1.5, 1.2, '#e8e0cf');
  },
  axe(c) {
    ink(c, 'M-6,-1.5 L24,-1.5 L24,1.5 L-6,1.5 Z', '#8a5a34', { s: 1, l: 0 });
    ink(c, 'M13,-1 Q12,-10 20,-14 Q29,-7 27,3 Q20,1 13,-1 Z', '#c9d1dc', { s: 2.4 });
  },
  sword(c) {
    ink(c, 'M3,-2 L22,-2 L27,0 L22,2 L3,2 Z', '#dfe6ee', { s: 1.4, l: 0.8, w: 2.2 });
    ink(c, 'M2,-5 L4.5,-5 L4.5,5 L2,5 Z', '#e0a93a', { s: 0.8, l: 0, w: 2 });
  },
  greatsword(c) {
    ink(c, 'M4,-3 L34,-3.4 L41,0 L34,3.4 L4,3 Z', '#b9c1d6', { s: 2.2, l: 1.2 });
    line(c, 'M8,0L32,0', '#7d869f', 1.4);
    ink(c, 'M1.5,-8 L5,-7 L5,7 L1.5,8 Z', '#c9973a', { s: 1, l: 0.8, w: 2.2 });
    dot(c, 3, 0, 1.8, '#e8413a');
  },
  trunk(c) {
    ink(c, 'M-6,-3 L16,-5.5 Q42,-12 46,-1 Q43,11 16,6 L-6,3 Z', '#8f5f38', { s: 3.4 });
    line(c, 'M10,-1Q22,-4 34,-2M16,3Q26,2 36,4', '#5f3b22', 1.8);
    ink(c, 'M26,-8 L30,-15 L33,-8.5 Z', '#ddd3bd', { s: 1, l: 0, w: 2 });
    ink(c, 'M36,7 L41,13 L41,5 Z', '#ddd3bd', { s: 1, l: 0, w: 2 });
  },
  mace(c) {
    ink(c, 'M-6,-2.2 L24,-2.2 L24,2.2 L-6,2.2 Z', '#7b4a2b', { s: 1.2, l: 0.6 });
    for (let i = 0; i < 7; i++) at(c, 31, 0, (i / 7) * TAU, () => ink(c, 'M7,-3.5 L14,0 L7,3.5 Z', '#f5c542', { s: 0.8, l: 0, w: 2 }));
    ink(c, ell(31, 0, 9), '#ffd24a', { s: 3 });
  },
  pitchfork(c) {
    ink(c, 'M-14,-1.4 L16,-1.4 L16,1.4 L-14,1.4 Z', '#9a6a3c', { s: 0.8, l: 0, w: 2 });
    line(c, 'M17,-5L17,5M17,-5L26,-5M17,0L27,0M17,5L26,5', INK, 4.2);
    line(c, 'M17,-5L17,5M17,-5L26,-5M17,0L27,0M17,5L26,5', '#cfd6df', 1.9);
  },
};
