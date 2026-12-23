// Paints a stage once into a still picture: ground, water, roads, building plots,
// scenery and the castle gate. Whatever has to move or overlap walkers is returned
// in `live` instead, to be drawn with them in order of depth.
import { Path } from '../core/path.js';
import { roadsOf } from '../sim/world.js';
import { INK, TAU, alpha, at, box, dark, dice, dot, ell, ink, light, line, mix, poly } from './ink.js';
import { glow } from './figure.js';
import { LANDMARKS, SCENERY, campfire, mill, millSails } from './scenery.js';

export const BIOMES = {
  meadow: { ground: '#97cc52', deep: '#83bb43', pale: '#acd967', road: '#e4c891', bank: '#a97d4a', dust: '#f2dcae', rut: '#c9a56b', sky: '#cfeeff' },
  forest: { ground: '#6aae4c', deep: '#579a42', pale: '#7fbf5b', road: '#d3b27e', bank: '#7f5c37', dust: '#e3c897', rut: '#b48f5a', sky: '#c4e8d0' },
  snow: { ground: '#e6f0fa', deep: '#cfe0f1', pale: '#f8fcff', road: '#cdbfb4', bank: '#8ea6c4', dust: '#ddd2c9', rut: '#a89a94', sky: '#dff0ff' },
  grave: { ground: '#7f9170', deep: '#6d7f63', pale: '#92a37e', road: '#b8a994', bank: '#5b5350', dust: '#c9bca8', rut: '#94866f', sky: '#a9a0c4' },
  lava: { ground: '#6d4a54', deep: '#5b3c47', pale: '#805a60', road: '#b79480', bank: '#33202a', dust: '#c8a792', rut: '#94705f', sky: '#ffb08a' },
};

export const ROAD = 31; // half the width of a road
// Widest picture any screen shape can show around the 1280 x 640 stage.
export const FIELD = { x0: -200, y0: -200, x1: 1480, y1: 840 };

const trace = (points, close = false) => {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  if (close) p.closePath();
  return p;
};

function smooth(points) {
  const p = new Path2D();
  p.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const [nx, ny] = points[i + 1];
    p.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  }
  p.lineTo(...points[points.length - 1]);
  return p;
}

// Closed and rounded.
function loop(points) {
  const p = new Path2D();
  const mid = (i) => [0, 1].map((k) => (points[i % points.length][k] + points[(i + 1) % points.length][k]) / 2);
  p.moveTo(...mid(0));
  for (let i = 1; i <= points.length; i++) p.quadraticCurveTo(...points[i % points.length], ...mid(i));
  p.closePath();
  return p;
}

function stroke(c, p, w, color, dy = 0, dash = null) {
  c.save();
  if (dy) c.translate(0, dy);
  c.lineWidth = w;
  c.strokeStyle = color;
  c.lineJoin = 'round';
  c.lineCap = dash ? 'butt' : 'round';
  if (dash) c.setLineDash(dash);
  c.stroke(p);
  c.restore();
}

function ground(c, pal, d) {
  c.fillStyle = pal.ground;
  c.fillRect(FIELD.x0, FIELD.y0, FIELD.x1 - FIELD.x0, FIELD.y1 - FIELD.y0);
  for (let i = 0; i < 130; i++) {
    const x = d.range(FIELD.x0, FIELD.x1);
    const y = d.range(FIELD.y0, FIELD.y1);
    const r = d.range(34, 120);
    c.fillStyle = alpha(d() < 0.5 ? pal.deep : pal.pale, 0.38);
    c.beginPath();
    c.ellipse(x, y, r, r * d.range(0.34, 0.6), d.range(-0.3, 0.3), 0, TAU);
    c.fill();
  }
  c.lineCap = 'round';
  c.lineWidth = 1.7;
  for (let i = 0; i < 520; i++) {
    const x = d.range(FIELD.x0, FIELD.x1);
    const y = d.range(FIELD.y0, FIELD.y1);
    c.strokeStyle = alpha(d() < 0.55 ? dark(pal.deep, 0.12) : pal.pale, 0.7);
    c.beginPath();
    c.moveTo(x - 4, y);
    c.quadraticCurveTo(x, y + d.range(1.5, 4), x + 4, y - 0.5);
    c.stroke();
  }
}

// Road surface plus the uneven edge where ground spills over it.
function roads(c, level, pal, d) {
  const paths = roadsOf(level);
  const lines = paths.map((p) => trace(p.points(2)));
  for (const l of lines) stroke(c, l, ROAD * 2 + 15, alpha(pal.bank, 0.3), 2);
  for (const l of lines) stroke(c, l, ROAD * 2 + 8, pal.bank, -0.5);
  for (const l of lines) stroke(c, l, ROAD * 2 + 1, pal.road, 2.4);
  for (const l of lines) stroke(c, l, ROAD * 1.45, alpha(pal.dust, 0.6), 3);
  const P = {};
  const far = (x, y, own, limit) => paths.every((p, i) => i === own || p.nearest(x, y).dist > limit);
  paths.forEach((path, own) => {
    for (let s = 0; s < path.length; s += 26) {
      path.at(s, P);
      for (const side of [-11, 11]) {
        if (d() < 0.35) continue;
        const q = path.at(s + 17, {});
        line(c, trace([[P.x - P.ty * side, P.y + P.tx * side + 2], [q.x - q.ty * side, q.y + q.tx * side + 2]]), alpha(pal.rut, 0.4), d.range(2, 4));
      }
      const off = d.range(-24, 24);
      const x = P.x - P.ty * off;
      const y = P.y + P.tx * off + 2;
      if (d() < 0.55) {
        dot(c, x, y + 1, d.range(2, 3.6), alpha(dark(pal.rut, 0.2), 0.8), d.range(1.4, 2.4));
        dot(c, x - 0.6, y - 0.2, 2, pal.dust, 1.4);
      }
    }
    for (let s = 0; s < path.length; s += 8.5) {
      path.at(s + d.range(-3, 3), P);
      for (const side of [-1, 1]) {
        const off = side * (ROAD + d.range(1.5, 5));
        const x = P.x - P.ty * off;
        const y = P.y + P.tx * off + 1;
        if (!far(x, y, own, ROAD + 1)) continue;
        c.fillStyle = d() < 0.7 ? pal.ground : pal.pale;
        c.beginPath();
        c.ellipse(x, y, d.range(4, 8), d.range(2.6, 4.6), Math.atan2(P.ty, P.tx), 0, TAU);
        c.fill();
      }
    }
  });
}

function river(c, points, d) {
  const p = smooth(points);
  stroke(c, p, 74, 'rgba(60,90,50,.35)', 2);
  stroke(c, p, 66, '#7a5b3a');
  stroke(c, p, 60, '#2f8fd0', 3);
  stroke(c, p, 50, '#45aee6', 4);
  stroke(c, p, 22, '#6cc8f2', 5);
  for (let i = 0; i < 46; i++) {
    const k = d.range(0, points.length - 1.01);
    const [a, b] = [points[Math.floor(k)], points[Math.floor(k) + 1]];
    const f = k % 1;
    const x = a[0] + (b[0] - a[0]) * f;
    const y = a[1] + (b[1] - a[1]) * f + d.range(-17, 21);
    line(c, new Path2D(`M${x - 8},${y}q4,-4 8,0t8,0`), 'rgba(255,255,255,.65)', 1.9);
  }
}

// Planks laid across the road wherever it meets the river.
function bridge(c, path, s0, s1) {
  const P = {};
  const rail = [[], []];
  for (let s = s0; s <= s1; s += 9) {
    path.at(s, P);
    at(c, P.x, P.y, Math.atan2(P.ty, P.tx), () => {
      ink(c, box(-5, -ROAD - 5, 10, ROAD * 2 + 10, 1.6), (Math.round(s / 9) & 1) ? '#c58c54' : '#b87e4a', { s: 1.6, l: 1, w: 2 });
      dot(c, 0, -ROAD, 1.2, INK);
      dot(c, 0, ROAD, 1.2, INK);
    });
    for (const k of [0, 1]) {
      const off = (k ? 1 : -1) * (ROAD + 4);
      rail[k].push([P.x - P.ty * off, P.y + P.tx * off - 9]);
    }
  }
  for (const r of rail) {
    r.forEach(([x, y], i) => i % 3 === 0 && ink(c, box(x - 2.6, y - 4, 5.2, 15, 1.4), '#94603a', { s: 1.4, l: 1, w: 2 }));
    stroke(c, trace(r), 7, INK);
    stroke(c, trace(r), 3.4, '#d9a266');
  }
}

function lake(c, { x, y, rx, ry }, d) {
  const edge = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU;
    const k = 1 + Math.sin(a * 3 + 1) * 0.045 + d.range(-0.02, 0.03);
    edge.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
  }
  const p = loop(edge);
  stroke(c, p, 14, '#b9cfe6', 2);
  ink(c, p, '#8fcdec', { s: 0, l: 0, w: 2.6 });
  c.save();
  c.clip(p);
  c.translate(0, 7);
  c.fillStyle = '#a9ddf5';
  c.fill(p);
  // the landlord, waiting
  c.globalAlpha = 0.34;
  dot(c, x + 24, y + 12, 58, '#e0559a', 34);
  dot(c, x + 24, y - 8, 40, '#e0559a', 26);
  c.globalAlpha = 0.6;
  for (const k of [-1, 1]) {
    dot(c, x + 26 + k * 13, y - 4, 6, '#fff8d6', 7);
    dot(c, x + 28 + k * 13, y - 3, 2.8, '#5a2a4a', 3.4);
  }
  c.globalAlpha = 1;
  c.translate(0, -7);
  for (const [a, b, w] of [[-0.8, 0.5, 9], [-0.5, 0.66, 5], [0.42, -0.5, 7]]) {
    line(c, trace([[x + rx * a - 40, y + ry * b + 26], [x + rx * a + 40, y + ry * b - 26]]), 'rgba(255,255,255,.55)', w);
  }
  line(c, new Path2D(`M${x - 92},${y - 24}l26,12l-8,16l30,10M${x - 66},${y - 12}l24,-14l14,6M${x + 74},${y + 30}l16,-14l24,4M${x + 90},${y + 16}l-4,-18`), '#ffffff', 2.2);
  c.restore();
}

// Drawn as overlapping blobs so the banks wander and the flow can end in a pool.
function lavaFlow(c, points, d) {
  const path = new Path(points);
  const P = {};
  const turn = d.range(0, 9);
  const blobs = [];
  for (let s = 0; s <= path.length; s += 5) {
    path.at(s, P);
    const wave = Math.sin(s * 0.041 + turn) * 4 + Math.sin(s * 0.097 + turn * 2) * 3;
    blobs.push([P.x, P.y, 21 + wave + 20 * Math.exp(-(((path.length - 26 - s) / 34) ** 2))]);
  }
  const layer = (grow, color, dy = 0, squash = 0.9) => {
    c.fillStyle = color;
    for (const [x, y, r] of blobs) {
      c.beginPath();
      c.ellipse(x, y + dy, r + grow, (r + grow) * squash, 0, 0, TAU);
      c.fill();
    }
  };
  for (const g of [26, 19, 13]) stroke(c, trace(blobs), 42 + g * 2, 'rgba(255,90,30,.1)');
  layer(6, '#33202a', 1);
  layer(1.5, '#c93a1a', 1);
  layer(-3, '#f2622a', 3);
  layer(-9, '#ff9a34', 4);
  c.lineCap = 'round';
  for (let s = 12; s < path.length - 20; s += d.range(16, 30)) {
    const off = d.range(-9, 9);
    const streak = [];
    for (let k = 0; k <= d.range(18, 52); k += 5) {
      path.at(Math.min(path.length, s + k), P);
      const o = off + Math.sin((s + k) * 0.13 + turn) * 3.4;
      streak.push([P.x - P.ty * o, P.y + P.tx * o + 3]);
    }
    if (streak.length > 2) stroke(c, smooth(streak), d.range(1.6, 4.4), d() < 0.7 ? '#ffd24a' : '#fff2a8');
  }
  for (let s = 30; s < path.length; s += d.range(34, 90)) {
    path.at(s, P);
    const o = d.range(-10, 10);
    at(c, P.x - P.ty * o, P.y + P.tx * o + 2, d.range(-0.5, 0.5), () => {
      const w = d.range(5, 10);
      ink(c, poly([-w, 0], [-w * 0.5, -w * 0.5], [w * 0.6, -w * 0.44], [w, 0.4], [w * 0.4, w * 0.5], [-w * 0.6, w * 0.44]), '#5a2a26', { s: 1.4, l: 0.8, w: 1.4, ink: '#c93a1a' });
    });
  }
}

const LAVA_FLOWS = {
  9: [
    [[330, -240], [372, -80], [430, 40], [505, 130], [470, 230], [398, 300]],
    [[950, -240], [908, -80], [850, 40], [775, 130], [810, 230], [882, 300]],
    [[-260, 640], [-60, 590], [120, 620], [300, 600], [480, 640], [640, 600], [800, 640], [980, 600], [1160, 620], [1340, 590], [1540, 640]],
  ],
  10: [
    [[-260, 330], [-80, 345], [60, 350], [170, 340], [260, 352], [330, 392]],
    [[1540, 60], [1380, 90], [1260, 70], [1150, 110], [1090, 60], [1010, 90], [900, 60], [820, -40], [840, -240]],
  ],
};

function plot(c, x, y, pal) {
  const stone = mix('#c3bfb8', pal.ground, 0.16);
  dot(c, x + 3, y + 11, 42, 'rgba(30,20,40,.2)', 27);
  ink(c, ell(x, y + 6, 39, 25.5), dark(stone, 0.22), { s: 0, l: 0, w: 2.8 });
  ink(c, ell(x, y + 2, 39, 25.5), stone, { s: 0, l: 2.2, w: 2.6 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.12;
    line(c, trace([[x + Math.cos(a) * 30, y + 2 + Math.sin(a) * 19], [x + Math.cos(a) * 38, y + 2 + Math.sin(a) * 25]]), alpha(INK, 0.45), 1.8);
  }
  ink(c, ell(x, y + 2, 30, 19), mix(pal.road, pal.bank, 0.12), { s: 0, l: 0, w: 2 });
  dot(c, x - 3, y, 24, alpha(pal.dust, 0.6), 14);
}

// The castle gate every road leads to. Origin is the doorstep.
export function gate(c, biome) {
  const wall = { meadow: '#cfd3de', forest: '#c3c8d0', snow: '#c7d3e6', grave: '#a8a9bb', lava: '#8d828f' }[biome];
  const roof = { meadow: '#3f86e8', forest: '#3f86e8', snow: '#3f86e8', grave: '#5a6fc0', lava: '#3a66c4' }[biome];
  const mortar = dark(wall, 0.28);
  dot(c, 5, 2, 74, 'rgba(30,20,40,.22)', 19);
  // side walls
  for (const d of [-1, 1]) {
    ink(c, poly([d * 40, 0], [d * 79, 3], [d * 79, -38], [d * 40, -42]), dark(wall, 0.1), { s: 5, w: 3 });
    ink(c, box(d * 73 - 5, -48, 10, 11, 1.4), dark(wall, 0.1), { s: 2, w: 2.4 });
    line(c, new Path2D(`M${d * 68},-9l${d * 7},0M${d * 67},-24l${d * 8},0`), mortar, 1.8);
  }
  // arch
  ink(c, 'M-34,2 L-34,-78 L34,-78 L34,2 Z', wall, { s: 6, w: 3 });
  ink(c, 'M-24,3 L-24,-32 Q-24,-58 0,-58 Q24,-58 24,-32 L24,3 Q0,7 -24,3 Z', '#241a26', { s: 0, l: 0, w: 3.4 });
  glow(c, 0, -14, 30, '#ffb45a');
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i + 0.5) * (Math.PI / 7);
    at(c, Math.cos(a) * 28, -31 + Math.sin(a) * 30, a + Math.PI / 2, () => ink(c, box(-6, -4.6, 12, 9.2, 1.4), light(wall, 0.2), { s: 2, l: 1, w: 2 }));
  }
  // raised portcullis
  for (const x of [-15, -5, 5, 15]) ink(c, new Path2D(`M${x - 2},${-55 + Math.abs(x) * 0.36} L${x - 2},-37 L${x},-32 L${x + 2},-37 L${x + 2},${-55 + Math.abs(x) * 0.36} Z`), '#7d8498', { s: 0, l: 0, w: 1.6 });
  line(c, 'M-20,-42L20,-42', '#7d8498', 2.6);
  for (const x of [-27, -9, 9, 27]) ink(c, box(x - 6.4, -92, 12.8, 16, 1.6), light(wall, 0.12), { s: 2.4, w: 2.6 });
  // heart shield: this is what the player is defending
  ink(c, 'M-15,-88 L15,-88 L15,-70 Q14,-58 0,-51 Q-14,-58 -15,-70 Z', roof, { s: 3, l: 1.8, w: 2.8 });
  ink(c, 'M0,-59 Q-12,-68 -9.6,-76 Q-6,-82 0,-76 Q6,-82 9.6,-76 Q12,-68 0,-59 Z', '#ff5262', { s: 1.8, l: 1.4, w: 2.2 });
  // twin towers
  for (const d of [-1, 1]) {
    at(c, d * 46, 0, 0, () => {
      ink(c, 'M-19,3 L-17,-80 L17,-80 L19,3 Q0,11 -19,3 Z', wall, { s: 7, l: 2.4, w: 3 });
      line(c, 'M-12,-10l8,0l0,-4M3,-20l8,0l0,-4M-11,-36l8,0l0,-4M4,-48l8,0l0,-4M-12,-64l7,0l0,-4', mortar, 1.8);
      ink(c, 'M-4,-22 L-4,-34 Q0,-41 4,-34 L4,-22 Z', '#ffd97a', { s: 0, l: 0, w: 2.2 });
      ink(c, 'M-23,-78 Q0,-70 23,-78 L23,-90 Q0,-82 -23,-90 Z', light(wall, 0.14), { s: 3, w: 2.8 });
      ink(c, 'M-27,-88 L0,-138 L27,-88 Q0,-77 -27,-88 Z', roof, { s: 7, l: 2.6, w: 3 });
      line(c, 'M-17,-103 Q0,-96 17,-103M-9,-119 Q0,-115 9,-119', dark(roof, 0.32), 1.9);
      if (biome === 'snow') ink(c, 'M0,-138 L15,-111 Q9,-106 5,-113 Q0,-103 -5,-111 Q-10,-104 -14,-112 Z', '#ffffff', { s: 2, l: 0, w: 2, shade: '#bcd6ee' });
    });
  }
}

function inView(v, x, y, pad) {
  return x > v.x0 - pad && x < v.x1 + pad && y > v.y0 - pad && y < v.y1 + pad;
}

// Decides where scenery goes. The same stage always gets the same layout.
function scatter(level, d) {
  const paths = roadsOf(level);
  const road = [];
  for (const p of paths) for (const q of p.points(2)) road.push(q);
  const end = level.paths[0][level.paths[0].length - 1];
  const water = [];
  if (level.river) for (let i = 0; i < level.river.length - 1; i++) {
    for (let k = 0; k < 12; k++) water.push([0, 1].map((j) => level.river[i][j] + (level.river[i + 1][j] - level.river[i][j]) * (k / 12)));
  }
  const flows = (LAVA_FLOWS[level.id] ?? []).flatMap((f) => f.slice(1).flatMap((b, i) => {
    const a = f[i];
    return [0, 0.2, 0.4, 0.6, 0.8].map((k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
  }));
  const near = (list, x, y) => {
    let best = 1e9;
    for (const [a, b] of list) {
      const q = (a - x) ** 2 + (b - y) ** 2;
      if (q < best) best = q;
    }
    return Math.sqrt(best);
  };
  const placed = [];
  const fits = (kind, x, y, extra = 0) => {
    const { r, top, cr } = kind;
    const base = near(road, x, y);
    if (base < ROAD + r * 0.8 + 5 + extra) return null;
    const crown = kind.top > 12 ? near(road, x, y - top) : 1e9;
    if (crown < cr + 16) return null; // would hide people walking behind it
    for (const [px, py] of level.plots) {
      if (Math.hypot(px - x, (py + 4 - y) * 1.3) < 41 + r + extra * 3) return null;
      if (top > 12 && Math.hypot(px - x, (py - (y - top)) * 1.1) < 34 + cr) return null;
    }
    if (Math.abs(x - end[0]) < 100 + r && y > end[1] - 60 - r * 0.5 && y < end[1] + 34 + r) return null;
    if (top > 12 && Math.abs(x - end[0]) < 80 + cr && y - top > end[1] - 150 && y > end[1] - 20 && y - top < end[1] + 30) return null;
    if (water.length && near(water, x, y) < 38 + r) return null;
    if (flows.length && near(flows, x, y) < 26 + r) return null;
    if (level.lake && Math.hypot((x - level.lake.x) / (level.lake.rx + r + 8), (y - level.lake.y) / (level.lake.ry + r * 0.7 + 8)) < 1) return null;
    for (const p of placed) {
      if (Math.hypot(p.x - x, (p.y - y) * 1.35) < (p.kind.r + r) * (kind.tiny || p.kind.tiny ? 0.8 : 0.94)) return null;
      if (p.landmark && top > 6 && y > p.y && y - top - cr < p.y - 6 && Math.abs(p.x - x) < p.kind.r * 0.85 + cr) return null;
    }
    return { x, y, kind, overlap: crown < cr + ROAD + 4 };
  };
  const seedOf = () => Math.floor(d() * 1e9);

  for (const [kind, count] of LANDMARKS[level.id] ?? []) {
    for (let i = 0; i < count; i++) {
      // The roomiest of many random spots inside the part everyone can see.
      let best = null;
      for (let t = 0; t < 260; t++) {
        const x = d.range(40, 1240);
        const y = d.range(90, 610);
        if (y < (kind.tall ?? 0) || (y < 110 && (x < 430 || x > 1040))) continue;
        if (y > 510 && x < 360) continue;
        const spot = fits(kind, x, y);
        if (!spot) continue;
        const room = Math.min(near(road, x, y), 170) - Math.hypot(x - 640, y - 320) * 0.05 + d.range(0, 26);
        if (!best || room > best.room) best = { ...spot, room };
      }
      if (best) placed.push({ ...best, seed: seedOf(), landmark: true });
    }
  }
  const { big, mid, small } = SCENERY[level.biome];
  for (const [group, tries] of [[big, 26], [mid, 14], [small, 5]]) {
    for (const [kind, count] of group) {
      for (let i = 0; i < count; i++) {
        for (let t = 0; t < tries; t++) {
          const spot = fits(kind, d.range(FIELD.x0, FIELD.x1), d.range(FIELD.y0, FIELD.y1), group === big ? 3 : 0);
          if (!spot) continue;
          placed.push({ ...spot, seed: seedOf() });
          break;
        }
      }
    }
  }
  return placed.sort((a, b) => (a.kind.flat ? -1e4 : a.y) - (b.kind.flat ? -1e4 : b.y));
}

export function paintTerrain(level, view, scale) {
  const { biome } = level;
  const pal = BIOMES[biome];
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((view.x1 - view.x0) * scale);
  canvas.height = Math.ceil((view.y1 - view.y0) * scale);
  const c = canvas.getContext('2d', { alpha: false });
  c.setTransform(scale, 0, 0, scale, -view.x0 * scale, -view.y0 * scale);
  const d = dice(level.id * 7919 + 17);
  const live = [];

  ground(c, pal, d);
  if (level.river) river(c, level.river, d);
  for (const f of LAVA_FLOWS[level.id] ?? []) lavaFlow(c, f, d);
  if (level.lake) lake(c, level.lake, d);
  const spots = scatter(level, dice(level.id * 104729 + 5));
  roads(c, level, pal, d);
  const paths = roadsOf(level);
  if (level.river) {
    const samples = level.river.slice(0, -1).flatMap((a, i) => Array.from({ length: 24 }, (_, k) => [0, 1].map((j) => a[j] + (level.river[i + 1][j] - a[j]) * (k / 24))));
    for (const p of paths) crossings(p, samples).forEach(([a, b]) => bridge(c, p, a, b));
  }
  for (const [x, y] of level.plots) plot(c, x, y, pal);

  const end = level.paths[0][level.paths[0].length - 1];
  let gateDone = false;
  const paintGate = () => {
    if (!gateDone) at(c, end[0], end[1], 0, () => gate(c, biome));
    gateDone = true;
  };
  for (const s of spots) {
    if (s.y > end[1] - 6 && !s.kind.flat) paintGate();
    if (!inView(view, s.x, s.y, 80)) continue;
    const draw = (q) => s.kind.draw(q, dice(s.seed));
    if (s.overlap) {
      const r = Math.max(s.kind.r, s.kind.cr) + 22;
      live.push({ x: s.x, y: s.y, key: `decor${s.seed}`, box: [-r, -s.kind.top - s.kind.cr - 26, r, 16], draw });
    } else {
      at(c, s.x, s.y, 0, draw);
    }
    if (s.kind === mill) live.push({ x: s.x, y: s.y + 1, dy: -78, key: 'sails', box: [-64, -64, 64, 64], draw: millSails, spin: 0.7 });
  }
  paintGate();
  if (level.id === 5) {
    const spot = campSpot(level, spots);
    if (spot) live.push({ x: spot[0], y: spot[1], key: 'fire', box: [-36, -46, 36, 20], draw: campfire, frames: 6 });
  }

  // soft light from the upper left, darker corners
  const w = view.x1 - view.x0;
  const h = view.y1 - view.y0;
  const sun = c.createRadialGradient(view.x0 + w * 0.3, view.y0 + h * 0.2, 0, view.x0 + w * 0.3, view.y0 + h * 0.2, w * 0.7);
  sun.addColorStop(0, alpha(pal.sky, 0.2));
  sun.addColorStop(1, alpha(pal.sky, 0));
  c.fillStyle = sun;
  c.fillRect(view.x0, view.y0, w, h);
  const edge = c.createRadialGradient(view.x0 + w / 2, view.y0 + h / 2, h * 0.52, view.x0 + w / 2, view.y0 + h / 2, w * 0.62);
  edge.addColorStop(0, 'rgba(24,12,40,0)');
  edge.addColorStop(1, `rgba(24,12,40,${biome === 'grave' || biome === 'lava' ? 0.46 : 0.26})`);
  c.fillStyle = edge;
  c.fillRect(view.x0, view.y0, w, h);
  return {
    canvas, live, end,
    pools: spots.filter((s) => s.kind.flat).map((s) => [s.x, s.y]),
    hens: nests(level, spots, dice(level.id * 31 + 7)),
    // what a chicken should not walk through or stand behind
    solid: spots.filter((s) => !s.kind.tiny).map((s) => ({ x: s.x, y: s.y, r: s.kind.r + 10, top: s.kind.top + s.kind.cr })),
  };
}

// Two quiet corners for the chickens to live in.
function nests(level, spots, d) {
  const paths = roadsOf(level);
  const out = [];
  for (let t = 0; t < 400 && out.length < 2; t++) {
    const x = d.range(70, 1210);
    const y = d.range(110, 610);
    if ((y < 120 && (x < 440 || x > 1040)) || (y > 500 && x < 360)) continue;
    if (paths.some((p) => p.nearest(x, y).dist < 62)) continue;
    if (level.plots.some(([a, b]) => Math.hypot(a - x, b - y) < 76)) continue;
    if (level.lake && Math.hypot((x - level.lake.x) / (level.lake.rx + 24), (y - level.lake.y) / (level.lake.ry + 24)) < 1) continue;
    if (spots.some((s) => !s.kind.tiny && Math.hypot(s.x - x, s.y - y) < s.kind.r + 20)) continue;
    if (out.some(([a, b]) => Math.hypot(a - x, b - y) < 300)) continue;
    out.push([x, y]);
  }
  return out;
}

// Stretches of a road that run over water, as [from, to] distances.
function crossings(path, water, reach = 31) {
  const out = [];
  const P = {};
  let from = null;
  for (let s = 0; s <= path.length; s += 4) {
    path.at(s, P);
    const wet = water.some(([x, y]) => (x - P.x) ** 2 + (y - P.y) ** 2 < reach * reach);
    if (wet && from === null) from = s;
    if (!wet && from !== null) {
      out.push([from - 12, s + 12]);
      from = null;
    }
  }
  return out;
}

function campSpot(level, spots) {
  const tents = spots.filter((s) => s.kind.top === 24 && s.kind.r === 30);
  if (!tents.length) return null;
  const paths = roadsOf(level);
  for (const t of tents) {
    for (const [dx, dy] of [[-46, 18], [46, 18], [0, 36], [-56, -4], [56, -4]]) {
      const x = t.x + dx;
      const y = t.y + dy;
      if (paths.some((p) => p.nearest(x, y).dist < ROAD + 20)) continue;
      if (level.plots.some(([a, b]) => Math.hypot(a - x, b - y) < 58)) continue;
      if (spots.some((s) => s !== t && s.kind.r > 8 && Math.hypot(s.x - x, s.y - y) < s.kind.r + 14)) continue;
      return [x, y];
    }
  }
  return null;
}
