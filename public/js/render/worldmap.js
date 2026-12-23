// The map between stages: one island, five kinds of land, a road through all of it.
import { Path } from '../core/path.js';
import { INK, TAU, alpha, at, dice, dot, ell, ink, line } from './ink.js';
import { glow } from './figure.js';
import { SCENERY } from './scenery.js';
import { BIOMES, gate } from './terrain.js';

export const NODES = [
  [196, 474], [300, 382], [424, 462], [548, 392], [672, 470],
  [706, 296], [842, 212], [936, 346], [1026, 466], [1124, 330],
];
const COAST = [
  [66, 420], [104, 336], [204, 292], [326, 300], [440, 306], [530, 262], [576, 178], [688, 118], [846, 96], [986, 116],
  [1094, 168], [1204, 206], [1250, 318], [1230, 436], [1156, 540], [1016, 580], [872, 548], [742, 580], [604, 570],
  [470, 588], [334, 566], [190, 588], [88, 528],
];
const LANDS = [
  ['forest', [[548, 440, 118], [676, 490, 130], [610, 372, 76]]],
  ['snow', [[690, 236, 118], [826, 168, 142], [742, 150, 110], [950, 146, 92]]],
  ['grave', [[934, 350, 92], [886, 418, 66], [968, 288, 62]]],
  ['lava', [[1046, 486, 122], [1136, 346, 122], [1190, 440, 110], [1092, 258, 74]]],
];

export const route = new Path(NODES);
// Distance along the route at which each stage sits.
export const stops = NODES.map(([x, y]) => route.nearest(x, y).d);

const round = (points) => {
  const p = new Path2D();
  const mid = (i) => [0, 1].map((k) => (points[i % points.length][k] + points[(i + 1) % points.length][k]) / 2);
  p.moveTo(...mid(0));
  for (let i = 1; i <= points.length; i++) p.quadraticCurveTo(...points[i % points.length], ...mid(i));
  p.closePath();
  return p;
};

const blob = (x, y, r, d) => {
  const pts = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    const k = r * d.range(0.88, 1.1);
    pts.push([x + Math.cos(a) * k, y + Math.sin(a) * k * 0.86]);
  }
  return round(pts);
};

export function landAt(x, y) {
  let found = 'meadow';
  for (const [name, spots] of LANDS) if (spots.some(([a, b, r]) => Math.hypot(x - a, (y - b) / 0.86) < r * 0.96)) found = name;
  return found;
}

const mountain = (c, k, snow) => at(c, 0, 0, 0, () => {
  dot(c, 8, 2, 50, 'rgba(30,20,40,.2)', 10);
  ink(c, 'M-48,4 L-20,-44 L-10,-34 L6,-66 L24,-34 L32,-42 L52,4 Q0,14 -48,4 Z', snow ? '#93a6c8' : '#7a5862', { s: 12, l: 3, w: 3.4 });
  if (snow) ink(c, 'M6,-66 L24,-34 L16,-38 L10,-28 L2,-40 L-8,-34 Z M-20,-44 L-10,-34 L-14,-26 L-22,-30 L-29,-28 Z', '#ffffff', { s: 3, l: 0, w: 2.4, shade: '#c4daee' });
}, k);

const volcano = (c) => {
  dot(c, 8, 4, 78, 'rgba(30,20,40,.26)', 14);
  ink(c, 'M-78,6 Q-40,-30 -24,-82 L26,-82 Q44,-30 82,6 Q0,22 -78,6 Z', '#6d4a54', { s: 16, l: 4, w: 4 });
  ink(c, 'M-24,-82 L26,-82 Q22,-66 27,-52 Q18,-46 15,-60 Q10,-34 3,-28 Q-4,-40 -5,-60 Q-12,-50 -15,-40 Q-22,-60 -24,-82 Z', '#ff8a2a', { s: 4, l: 0, w: 3, shade: '#e2481f' });
  ink(c, ell(1, -82, 25, 7), '#ffd24a', { s: 0, l: 0, w: 3.4 });
  glow(c, 1, -88, 46, '#ff9a3c');
};

const serpent = (c) => {
  const green = '#4fb58a';
  for (const [x, w] of [[44, 17], [84, 13]]) ink(c, new Path2D(`M${x - w},0 Q${x - w},-${w * 1.7} ${x},-${w * 1.7} Q${x + w},-${w * 1.7} ${x + w},0 Q${x + w * 0.5},-${w * 0.7} ${x},-${w * 0.7} Q${x - w * 0.5},-${w * 0.7} ${x - w},0 Z`), green, { s: 4, l: 2, w: 3 });
  ink(c, 'M-8,0 Q-14,-30 0,-44 Q12,-54 24,-46 Q30,-40 24,-34 L10,-30 Q10,-14 14,0 Q4,5 -8,0 Z', green, { s: 4, l: 2, w: 3 });
  dot(c, 11, -42, 4.6, INK);
  dot(c, 11, -42, 3.2, '#fff7d2');
  dot(c, 12, -42, 1.5, INK);
  ink(c, 'M-3,-42 L-12,-50 L-8,-34 Z', '#ff9d6a', { s: 0, l: 0, w: 2 });
  for (const x of [2, 44, 84]) line(c, new Path2D(`M${x - 24},3q6,-5 12,0t12,0t12,0t12,0`), 'rgba(255,255,255,.8)', 2.6);
};

const boat = (c) => {
  ink(c, 'M-24,-6 L24,-6 L17,7 L-17,7 Z', '#a8703f', { s: 4, l: 2, w: 3 });
  line(c, 'M0,-6L0,-44', INK, 5);
  line(c, 'M0,-6L0,-44', '#d9a24a', 2);
  ink(c, 'M3,-42 Q26,-26 22,-11 L3,-11 Z', '#fff6e4', { s: 4, l: 0, w: 2.8, shade: '#d9cbb0' });
  ink(c, 'M-3,-34 Q-18,-22 -16,-11 L-3,-11 Z', '#ff6a5a', { s: 3, l: 0, w: 2.8 });
  line(c, 'M-34,9q6,-5 12,0t12,0t12,0t12,0t12,0', 'rgba(255,255,255,.8)', 2.6);
};

export function paintMap(view, scale) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((view.x1 - view.x0) * scale);
  canvas.height = Math.ceil((view.y1 - view.y0) * scale);
  const c = canvas.getContext('2d', { alpha: false });
  c.setTransform(scale, 0, 0, scale, -view.x0 * scale, -view.y0 * scale);
  const d = dice(4021);
  const coast = round(COAST);

  c.fillStyle = '#3f9fd4';
  c.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
  c.lineJoin = 'round';
  for (const [w, col] of [[210, 'rgba(110,200,240,.28)'], [130, 'rgba(130,212,244,.4)'], [66, 'rgba(176,232,250,.55)']]) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke(coast);
  }
  for (let i = 0; i < 90; i++) {
    const x = d.range(view.x0, view.x1);
    const y = d.range(view.y0, view.y1);
    line(c, new Path2D(`M${x - 10},${y}q5,-5 10,0t10,0`), 'rgba(255,255,255,.4)', 2.2);
  }
  // cliff under the island, then the land itself
  c.save();
  c.translate(0, 15);
  ink(c, coast, '#8a6240', { s: 0, l: 0, w: 5 });
  c.restore();
  ink(c, coast, BIOMES.meadow.ground, { s: 0, l: 0, w: 5 });
  c.save();
  c.clip(coast);
  for (const [name, spots] of LANDS) {
    const pal = BIOMES[name];
    const p = new Path2D();
    for (const [x, y, r] of spots) p.addPath(blob(x, y, r, d));
    c.lineWidth = 12;
    c.strokeStyle = alpha(pal.deep, 0.8);
    c.stroke(p);
    c.fillStyle = pal.ground;
    c.fill(p);
  }
  for (let i = 0; i < 170; i++) {
    const x = d.range(60, 1250);
    const y = d.range(90, 590);
    const pal = BIOMES[landAt(x, y)];
    dot(c, x, y, d.range(8, 30), alpha(d() < 0.5 ? pal.deep : pal.pale, 0.4), d.range(4, 12));
  }
  c.strokeStyle = 'rgba(255,255,255,.3)';
  c.lineWidth = 12;
  c.stroke(coast);
  c.restore();

  // scenery in miniature
  const road = route.points(2);
  const things = [];
  const clear = (x, y, r) =>
    c.isPointInPath(coast, (x - view.x0) * scale, (y + 6 - view.y0) * scale) &&
    c.isPointInPath(coast, (x - view.x0) * scale, (y - 26 - view.y0) * scale) &&
    NODES.every(([a, b]) => Math.hypot(a - x, b - y) > 46 + r && !(Math.abs(a - x) < 30 + r && y > b && y - b < 74)) &&
    road.every(([a, b]) => Math.hypot(a - x, b - y) > 15 + r) &&
    things.every((q) => Math.hypot(q.x - x, (q.y - y) * 1.3) > (q.r + r) * 0.9);
  const place = (x, y, r, draw) => things.push({ x, y, r, draw });
  place(118, 452, 46, (q) => at(q, 0, 0, 0, () => gate(q, 'meadow'), 0.56));
  place(1176, 268, 58, (q) => volcano(q));
  for (const [x, y, k] of [[776, 158, 0.95], [900, 146, 0.8], [628, 246, 0.72], [958, 196, 0.62]]) if (clear(x, y, 14)) place(x, y, 34 * k, (q) => mountain(q, k, true));
  for (const [x, y, k] of [[1196, 400, 0.6], [1110, 540, 0.6]]) if (clear(x, y, 10)) place(x, y, 30 * k, (q) => mountain(q, k, false));
  for (let i = 0; i < 900 && things.length < 118; i++) {
    const x = d.range(70, 1240);
    const y = d.range(130, 580);
    const set = SCENERY[landAt(x, y)];
    const group = d() < 0.62 ? set.big : set.mid;
    const [kind] = group[Math.floor(d() * group.length)];
    if (kind.r > 24) continue;
    const r = kind.r * 0.56;
    if (!clear(x, y, r)) continue;
    const seed = Math.floor(d() * 1e9);
    place(x, y, r, (q) => at(q, 0, 0, 0, () => kind.draw(q, dice(seed)), 0.56));
  }
  things.sort((a, b) => a.y - b.y);
  for (const t of things) at(c, t.x, t.y, 0, () => t.draw(c));
  at(c, 470, 176, 0, serpent, 0.8);
  at(c, 330, 208, 0, boat, 0.8);
  at(c, 1236, 598, 0, boat, 0.7);

  const g = c.createRadialGradient(640, 320, 380, 640, 320, 880);
  g.addColorStop(0, 'rgba(20,20,60,0)');
  g.addColorStop(1, 'rgba(20,20,60,.42)');
  c.fillStyle = g;
  c.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
  return canvas;
}

// Stepping stones along the road: gold where the player has been.
export function drawRoute(c, until, t) {
  for (let s = 26; s < route.length - 20; s += 17) {
    if (stops.some((q) => Math.abs(q - s) < 32)) continue;
    const p = route.at(s, {});
    const done = s < until;
    const wave = done ? Math.max(0, Math.sin(t * 2.4 - s * 0.012)) ** 8 : 0;
    dot(c, p.x, p.y + 1.5, 6.6 + wave, INK, 5.2 + wave);
    dot(c, p.x, p.y, 4.8 + wave, done ? '#ffd24a' : '#d9cbb0', 3.6 + wave);
  }
}
