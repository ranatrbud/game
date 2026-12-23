// All thirty towers: six families, three tiers and two final forms each.
//
// Every look has a still body, an optional front that covers the crew's feet, and
// parts() for whatever moves. parts() never paints directly: it asks `stamp` to place
// a named drawing, so the game can use cached sprites and menus can paint fresh ones.
import { INK, TAU, at, box, dark, dot, ell, ink, light, line, poly } from './ink.js';
import { glow } from './figure.js';
import { archer } from './soldiers.js';

const WOOD = '#a8703f';
const STONE = '#b9bfcc';
const BLUE = '#3f86e8';
const GOLD = '#ffcf4a';
const FLAT = 0.34; // how round things look from this camera

// A round wall from y0 (ground) up to y1, seen slightly from above.
const drum = (r0, y0, r1, y1) => {
  const p = new Path2D();
  p.moveTo(-r1, y1);
  p.lineTo(-r0, y0);
  p.ellipse(0, y0, r0, r0 * FLAT, 0, Math.PI, 0, true);
  p.lineTo(r1, y1);
  p.ellipse(0, y1, r1, r1 * FLAT, 0, 0, Math.PI, true);
  p.closePath();
  return p;
};
const lid = (c, r, y, fill) => ink(c, ell(0, y, r, r * FLAT), fill, { s: 0, l: 0 });

function bricks(c, list, color) {
  c.strokeStyle = color;
  c.lineWidth = 1.7;
  c.lineCap = 'round';
  c.beginPath();
  for (const [x, y, w = 7] of list) {
    c.moveTo(x, y);
    c.lineTo(x + w, y + x * 0.008);
    c.moveTo(x + w, y);
    c.lineTo(x + w, y - 4);
  }
  c.stroke();
}

function slit(c, x, y, lit = '#ffd97a', h = 11) {
  ink(c, new Path2D(`M${x - 3.4},${y} L${x - 3.4},${y - h * 0.6} Q${x},${y - h * 1.25} ${x + 3.4},${y - h * 0.6} L${x + 3.4},${y} Z`), lit, { s: 0, l: 0, w: 2.2 });
}

function door(c, x, y, w, h, fill = '#6d4528') {
  ink(c, new Path2D(`M${x - w},${y} L${x - w},${y - h * 0.6} Q${x - w},${y - h} ${x},${y - h} Q${x + w},${y - h} ${x + w},${y - h * 0.6} L${x + w},${y} Q${x},${y + 2.4} ${x - w},${y} Z`), fill, { s: 0, l: 1.4 });
  line(c, new Path2D(`M${x},${y - h + 1}L${x},${y}`), INK, 1.5);
  dot(c, x + w * 0.45, y - h * 0.42, 1.4, GOLD);
}

function crenels(c, r, y, h, fill, n = 5) {
  // back ones first so the front row overlaps them
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i + 0.5) * (Math.PI / n);
    ink(c, box(Math.cos(a) * r * 0.94 - 4, y + Math.sin(a) * r * FLAT - h, 8, h, 1.4), dark(fill, 0.14), { s: 1.2, l: 1, w: 2.2 });
  }
}
function crenelsFront(c, r, y, h, fill, n = 5) {
  for (let i = 0; i < n; i++) {
    const a = Math.PI - (i + 0.5) * (Math.PI / n);
    ink(c, box(Math.cos(a) * r * 0.96 - 4.4, y + Math.sin(a) * r * FLAT - h, 8.8, h + 2, 1.4), fill, { s: 1.8, l: 1.4, w: 2.4 });
  }
}

const crystal = (c, x, y, w, h, fill = '#8fe6ff', tilt = 0) =>
  at(c, x, y, tilt, () => {
    ink(c, poly([0, -h], [w, -h * 0.68], [w * 0.72, 0], [-w * 0.72, 0], [-w, -h * 0.62]), fill, { s: w * 0.5, l: w * 0.22, shade: '#4aa9e0', lit: '#f2fdff', w: 2.4 });
    line(c, new Path2D(`M0,${-h + 2}L${-w * 0.2},${-h * 0.6}L${-w * 0.14},-2`), 'rgba(255,255,255,.75)', 1.6);
  });

function flask(c, y, r, liquid, level = 0.1) {
  ink(c, box(-r * 0.34, y - r * 1.75, r * 0.68, r * 0.9, 2), '#d9f2ee', { s: 1.4, l: 1, w: 2.4 });
  const ball = ell(0, y, r, r);
  ink(c, ball, '#d9f2ee', { s: 0, l: 0, w: 0 });
  c.save();
  c.clip(ball);
  c.fillStyle = liquid;
  c.fillRect(-r, y - r * level, r * 2, r * 2);
  c.fillStyle = light(liquid, 0.4);
  c.fillRect(-r, y - r * level, r * 2, r * 0.16);
  c.fillStyle = dark(liquid, 0.22);
  c.beginPath();
  c.ellipse(r * 0.5, y + r * 0.8, r, r * 0.6, -0.5, 0, TAU);
  c.fill();
  c.restore();
  ink(c, ball, 'rgba(0,0,0,0)', { s: 0, l: 0, w: 2.8 });
  dot(c, -r * 0.42, y - r * 0.42, r * 0.2, 'rgba(255,255,255,.9)', r * 0.3);
  ink(c, box(-r * 0.46, y - r * 1.95, r * 0.92, r * 0.36, 2), WOOD, { s: 1, l: 0.8, w: 2.2 });
}

// ---- moving parts ------------------------------------------------------------

const flagArt = (color) => (c, i) => {
  const w = (i / 8) * TAU;
  const a = Math.sin(w) * 3;
  const b = Math.sin(w + 1.6) * 3.4;
  line(c, 'M0,2L0,-24', INK, 4.4);
  line(c, 'M0,2L0,-24', '#d9a24a', 1.8);
  dot(c, 0, -25, 2.6, INK);
  dot(c, 0, -25, 1.5, '#ffe9a0');
  ink(c, new Path2D(`M1,-23 Q8,${-26 + a} 14,${-21 + a} Q19,${-18 + b} 23,${-20 + b} L18,${-14 + b} L22,${-8 + b} Q14,${-6 + b} 11,${-9 + a} Q6,${-13 + a} 1,-10 Z`), color, { s: 1.8, l: 1.2, w: 2.2 });
};
const flag = (s, x, y, color = BLUE, size = 1, left = false) =>
  s.stamp(`flag${color}`, [-6, -34, 30, 6], flagArt(color), x, y, { frames: 8, frame: Math.floor(s.t * 9) % 8, scale: size, flip: left });

// Drawing the bow takes most of the reload, then it snaps back.
const bowFrame = (s) => (s.shot < 0.18 ? 0 : Math.min(6, Math.floor(((s.shot - 0.18) / 0.62) * 7)));
const crew = (s, look, x, y, lead) =>
  s.stamp(`archer${look}`, [-22, -50, 30, 4], (c, i) => archer(c, look, i / 6), x, y, {
    frames: 7, frame: lead ? bowFrame(s) : 6, flip: s.flip,
  });

function orb(s, x, y, r, color, core = '#ffffff') {
  const hover = Math.sin(s.t * 2.4) * 2;
  const kick = s.shot < 0.35 ? 1 - s.shot / 0.35 : 0;
  s.stamp(`orbglow${color}`, [-34, -34, 34, 34], (c) => glow(c, 0, 0, 34, color), x, y + hover, {
    scale: (r / 11) * (1 + kick * 0.7 + Math.sin(s.t * 5) * 0.05), alpha: 0.6,
  });
  s.stamp(`orb${color}`, [-16, -16, 16, 16], (c) => {
    ink(c, ell(0, 0, 12), color, { s: 4, l: 2.4 });
    dot(c, -3.6, -4.2, 3.4, core, 2.6);
  }, x, y + hover, { scale: (r / 12) * (1 + kick * 0.25) });
}

const aimed = (s) => {
  const x = Math.cos(s.aim);
  const y = Math.sin(s.aim) * 0.82;
  return { rot: Math.atan2(y, x), len: Math.hypot(x, y) };
};

function gun(s, name, size, draw, x, y, kick) {
  const { rot, len } = aimed(s);
  const back = s.shot < 0.3 ? Math.sin((1 - s.shot / 0.3) * Math.PI * 0.5) * kick : 0;
  // Mirrored when aiming left, so the shading stays on the underside.
  const left = Math.cos(rot) < 0;
  s.stamp(name, size, draw, x - Math.cos(rot) * back, y - Math.sin(rot) * back, { rot, sx: len * 0.35 + 0.65, sy: left ? -1 : 1 });
}

const barrel = (l, r, metal, band) => (c) => {
  ink(c, new Path2D(`M${-r * 1.1},${-r} L${l - 6},${-r * 0.78} L${l - 5},${-r} L${l},${-r} L${l},${r} L${l - 5},${r} L${l - 6},${r * 0.78} L${-r * 1.1},${r} Q${-r * 1.9},0 ${-r * 1.1},${-r} Z`), metal, { s: r * 0.6, l: r * 0.26, w: 2.8 });
  ink(c, box(l * 0.34, -r * 0.98, 5, r * 1.96, 1), band, { s: r * 0.5, l: 1, w: 2.2 });
  ink(c, ell(l, 0, r * 0.36, r * 0.86), '#1c1420', { s: 0, l: 0, w: 2 });
  ink(c, ell(-r * 1.6, 0, r * 0.34), band, { s: 0.8, l: 0.6, w: 2 });
};

const smoke = (s, x, y, color, n = 3, h = 26) => {
  for (let i = 0; i < n; i++) {
    const k = (s.t * 0.45 + i / n) % 1;
    s.stamp(`puff${color}`, [-10, -10, 10, 10], (c) => dot(c, 0, 0, 8, color), x + Math.sin(k * 5 + i * 2) * 5, y - k * h, {
      scale: 0.35 + k * 0.75, alpha: (1 - k) * 0.65,
    });
  }
};

// ---- the families --------------------------------------------------------------

const ARCHER = {
  1: {
    body(c) {
      line(c, 'M-10,-6L-9,-40M10,-6L9,-40', INK, 8);
      line(c, 'M-10,-6L-9,-40M10,-6L9,-40', dark(WOOD, 0.4), 4);
      line(c, 'M-20,-2 L16,-32M20,-2 L-16,-32', INK, 6.4);
      line(c, 'M-20,-2 L16,-32M20,-2 L-16,-32', dark(WOOD, 0.2), 3);
      for (const d of [-1, 1]) ink(c, poly([d * 24, 7], [d * 17, 8], [d * 13, -40], [d * 19, -40]), WOOD, { s: 2.4 });
      ink(c, drum(25, -39, 25, -45), WOOD, { s: 3 });
      lid(c, 25, -45, '#c58c54');
      line(c, 'M-16,-50L-14,-39M-5,-53L-5,-37M6,-53L6,-37M16,-50L15,-39', dark(WOOD, 0.3), 1.6);
    },
    front(c) {
      for (const x of [-22, -11, 0, 11, 22]) ink(c, box(x - 2.6, -54 + Math.sqrt(1 - (x / 26) ** 2) * 7.5, 5.2, 12, 1.4), WOOD, { s: 1.2, l: 0.8, w: 2.2 });
      line(c, 'M-24,-49 Q0,-39 24,-49', INK, 6.4);
      line(c, 'M-24,-49 Q0,-39 24,-49', '#c58c54', 3.2);
    },
    parts(s) { crew(s, 1, 0, -44, true); },
    over(s) { flag(s, -23, -46, BLUE, 0.85, true); },
  },
  2: {
    body(c) {
      ink(c, drum(27, 2, 23, -20), STONE, { s: 5 });
      bricks(c, [[-20, -2], [-6, 2], [9, 0], [-14, -10], [2, -8], [12, -12, 6]], dark(STONE, 0.3));
      for (const d of [-1, 1]) ink(c, poly([d * 22, -14], [d * 15, -12], [d * 14, -48], [d * 21, -48]), WOOD, { s: 2.4 });
      ink(c, poly([-15, -14], [15, -14], [14, -46], [-14, -46]), dark(WOOD, 0.3), { s: 0 });
      line(c, 'M-14,-16L14,-42M14,-16L-14,-42', WOOD, 3.6);
      ink(c, drum(28, -47, 28, -54), WOOD, { s: 3 });
      lid(c, 28, -54, '#c58c54');
      line(c, 'M-18,-60L-16,-47M-6,-63L-6,-45M6,-63L6,-45M18,-60L16,-47', dark(WOOD, 0.3), 1.6);
    },
    front(c) {
      ink(c, drum(28.5, -52, 28.5, -59), 'rgba(0,0,0,0)', { s: 0, l: 0, w: 0 });
      for (let i = -3; i <= 3; i++) ink(c, new Path2D(`M${i * 8.4 - 4},${-48 + 8 * Math.sqrt(1 - (i / 3.6) ** 2)} l0,-12 l4,-4 l4,4 l0,12 Z`), i % 2 ? WOOD : '#b87e4a', { s: 1.6, l: 1, w: 2.2 });
      ink(c, 'M-7,-50 L7,-50 L7,-36 L0,-31 L-7,-36 Z', BLUE, { s: 2, l: 1.2, w: 2.4 });
      dot(c, 0, -43, 2.8, GOLD);
    },
    parts(s) {
      const even = s.shots % 2 === 0;
      crew(s, 2, -11, -53, even);
      crew(s, 2, 11, -52, !even);
    },
    over(s) { flag(s, -27, -56, BLUE, 0.95, true); },
  },
  3: {
    body(c) {
      ink(c, drum(28, 2, 23, -48), '#cfd5e2', { s: 6 });
      bricks(c, [[-22, 0], [-8, 5], [9, 3], [-17, -12], [0, -9], [12, -14], [-20, -26, 6], [-6, -22], [9, -28], [-12, -38], [4, -36]], '#8e97ad');
      slit(c, 0, -14);
      ink(c, drum(29, -46, 30, -56), '#cfd5e2', { s: 4 });
      lid(c, 30, -56, '#a4adc2');
      crenels(c, 30, -56, 9, '#cfd5e2');
    },
    front(c) {
      crenelsFront(c, 30, -52, 10, '#dfe4ee');
      ink(c, 'M-9,-46 L9,-46 L9,-22 L0,-15 L-9,-22 Z', '#2f6fd0', { s: 2.4, l: 1.4 });
      ink(c, 'M0,-41 L2.4,-35 L8,-34.6 L3.6,-31 L5,-25 L0,-28.6 L-5,-25 L-3.6,-31 L-8,-34.6 L-2.4,-35 Z', GOLD, { s: 0, l: 0, w: 1.6 });
    },
    parts(s) {
      const even = s.shots % 2 === 0;
      crew(s, 3, -12, -55, even);
      crew(s, 3, 12, -54, !even);
    },
    over(s) {
      flag(s, -29, -58, '#2f6fd0', 1.05, true);
      flag(s, 29, -58, '#2f6fd0', 1.05);
    },
  },
  a: {
    body(c) {
      ink(c, drum(27, 2, 17, -30), '#8d97b0', { s: 6 });
      ink(c, drum(17, -28, 15, -66), '#a3adc4', { s: 5 });
      bricks(c, [[-20, 0], [-6, 5], [8, 3], [-15, -13], [0, -10], [8, -18, 5], [-11, -36, 6], [2, -40, 6], [-9, -52, 6], [3, -56, 5]], '#646d86');
      slit(c, 0, -34);
      for (const d of [-1, 1]) ink(c, poly([d * 14, -56], [d * 26, -68], [d * 14, -68]), WOOD, { s: 1.6, w: 2.4 });
      ink(c, drum(27, -67, 27, -74), WOOD, { s: 3 });
      lid(c, 27, -74, '#c58c54');
      ink(c, box(-24, -88, 13, 13, 2), '#b87e4a', { s: 2.4 });
      line(c, 'M-24,-88L-11,-75M-11,-88L-24,-75', dark(WOOD, 0.3), 1.8);
    },
    front(c) {
      line(c, 'M-26,-78 Q0,-67 26,-78', INK, 7);
      line(c, 'M-26,-78 Q0,-67 26,-78', '#c58c54', 3.6);
      ink(c, ell(0, -66, 7.6), '#5d6880', { s: 2 });
      line(c, 'M0,-74L0,-58M-8,-66L8,-66', '#ff5a4a', 2);
      dot(c, 0, -66, 2, '#ff5a4a');
    },
    parts(s) { crew(s, 'a', 4, -73, true); },
    over(s) { flag(s, -25, -76, '#ff5a4a', 1.05, true); },
  },
  b: {
    body(c) {
      for (const [x, y, r] of [[-26, -74, 17], [24, -78, 17], [0, -96, 20], [-14, -88, 17], [15, -92, 17]]) ink(c, ell(x, y, r), '#4f9e45', { s: 5, l: 2.4 });
      ink(c, 'M-30,6 Q-18,-2 -16,-22 Q-15,-40 -20,-54 L20,-54 Q15,-40 16,-22 Q18,-2 30,6 Q22,8 14,6 Q8,12 0,8 Q-8,12 -14,6 Q-22,8 -30,6 Z', '#94603a', { s: 6 });
      line(c, 'M-8,-2Q-10,-20 -8,-36M6,2Q7,-16 5,-28M1,-34L0,-46', '#5f3b22', 2.2);
      ink(c, ell(1, -20, 6.4, 7.4), '#3a2418', { s: 0, l: 0, w: 2.6 });
      dot(c, -1.4, -20.6, 1.7, '#ffe45c');
      dot(c, 3.6, -20.6, 1.7, '#ffe45c');
      ink(c, drum(31, -52, 31, -58), WOOD, { s: 3 });
      lid(c, 31, -58, '#c58c54');
    },
    front(c) {
      for (const [x, y, r] of [[-28, -53, 9], [28, -53, 9], [-15, -48, 8.5], [15, -48, 8.5], [0, -46, 9]]) ink(c, ell(x, y, r, r * 0.86), '#6fc04f', { s: 2.8, l: 2 });
      for (const [x, y] of [[-22, -50], [8, -46], [24, -54]]) dot(c, x, y, 2, '#ff7fb4');
    },
    parts(s) {
      crew(s, 'b', -18, -57, true);
      crew(s, 'b', 18, -57, true);
      crew(s, 'b', 0, -54, true);
    },
  },
};

const roof = (c, w0, y0, w1, y1, fill, rows = 3) => {
  ink(c, new Path2D(`M${-w0},${y0} L${-w1},${y1} L${w1},${y1} L${w0},${y0} Q0,${y0 + 9} ${-w0},${y0} Z`), fill, { s: 5, l: 2.4 });
  c.strokeStyle = dark(fill, 0.32);
  c.lineWidth = 1.8;
  c.beginPath();
  for (let i = 1; i < rows; i++) {
    const k = i / rows;
    const w = w1 + (w0 - w1) * k;
    const y = y1 + (y0 - y1) * k;
    c.moveTo(-w + 3, y);
    c.quadraticCurveTo(0, y + 7 * k, w - 3, y);
  }
  for (let i = -2; i <= 2; i++) {
    c.moveTo(i * w1 * 0.36, y1 + 3);
    c.lineTo(i * w0 * 0.36, y0 + 2);
  }
  c.stroke();
};

const BARRACKS = {
  1: {
    body(c) {
      ink(c, 'M-26,-22 L26,-22 L26,6 Q0,16 -26,6 Z', WOOD, { s: 4 });
      line(c, 'M-18,-14L-18,8M-10,-13L-10,10M10,-13L10,10M18,-14L18,8', dark(WOOD, 0.3), 1.8);
      door(c, 0, 11, 8, 23);
      roof(c, 34, -15, 18, -44, '#e0b152');
      ink(c, ell(-20, -5, 5.4), BLUE, { s: 1.6, l: 1, w: 2.2 });
      dot(c, -20, -5, 1.6, GOLD);
    },
    over(s) { flag(s, 0, -43, BLUE); },
  },
  2: {
    body(c) {
      ink(c, 'M-29,-24 L29,-24 L29,6 Q0,17 -29,6 Z', STONE, { s: 5 });
      bricks(c, [[-26, 0, 6], [-24, -9], [14, -8], [17, 2, 6]], dark(STONE, 0.3));
      door(c, 0, 12, 9, 26);
      slit(c, -19, -5, '#ffd97a', 9);
      slit(c, 19, -5, '#ffd97a', 9);
      roof(c, 37, -17, 20, -50, BLUE);
      ink(c, 'M-10,-30 L10,-30 L10,-18 L0,-12 L-10,-18 Z', '#f2ead2', { s: 2 });
      line(c, 'M-4,-27L5,-18M5,-27L-4,-18', '#c0533a', 2.4);
    },
    over(s) {
      flag(s, -20, -49, BLUE, 0.9, true);
      flag(s, 20, -49, BLUE, 0.9);
    },
  },
  3: {
    body(c) {
      ink(c, 'M-24,-30 L24,-30 L24,8 Q0,17 -24,8 Z', '#cfd5e2', { s: 5 });
      bricks(c, [[-20, -14, 5], [15, -10, 5], [-20, 2, 5], [14, 4, 5]], '#8e97ad');
      door(c, 0, 13, 11, 31, '#7b4a2b');
      line(c, 'M-11,12 L-11,-7 Q-11,-18 0,-18 Q11,-18 11,-7 L11,12', GOLD, 2.6);
      roof(c, 27, -26, 14, -54, '#2f6fd0');
      for (const d of [-1, 1]) {
        at(c, d * 28, 0, 0, () => {
          ink(c, drum(12, 3, 11, -34), '#dfe4ee', { s: 3.4 });
          slit(c, 0, -10, '#ffd97a', 10);
          ink(c, 'M-15,-32 L0,-62 L15,-32 Q0,-25 -15,-32 Z', '#2f6fd0', { s: 4, l: 2 });
          dot(c, 0, -62, 3.4, INK);
          dot(c, 0, -62, 2, GOLD);
        });
      }
    },
    over(s) { flag(s, 0, -53, '#ff5a4a', 1.1); },
  },
  a: {
    body(c) {
      ink(c, 'M-28,-32 L28,-32 L28,7 Q0,18 -28,7 Z', '#fbf6ea', { s: 5, shade: '#c8cbe0' });
      for (const x of [-25, 25]) ink(c, box(x - 4, -34, 8, 43, 2), '#ffffff', { s: 2, shade: '#c8cbe0' });
      door(c, 0, 13, 10, 27, '#c79a35');
      roof(c, 36, -28, 10, -66, '#3f86e8', 4);
      ink(c, 'M-15,-24 L0,-52 L15,-24 Z', '#fbf6ea', { s: 2.6, shade: '#c8cbe0' });
      ink(c, ell(0, -32, 6.4), '#ffe27a', { s: 0, l: 0, w: 2.4 });
      line(c, 'M0,-38L0,-26M-6,-32L6,-32M-4,-36L4,-28M4,-36L-4,-28', '#e0801e', 1.6);
      ink(c, box(-8, -82, 16, 18, 2), '#fbf6ea', { s: 2, shade: '#c8cbe0' });
      ink(c, 'M-12,-80 L0,-98 L12,-80 Z', GOLD, { s: 2.6 });
      ink(c, 'M-4,-68 Q-4,-77 0,-77 Q4,-77 4,-68 Z', '#e0a01e', { s: 0, l: 0, w: 1.8 });
    },
    parts(s) {
      s.stamp('sun', [-20, -20, 20, 20], (c) => {
        glow(c, 0, 0, 19, '#fff2a8');
        for (let i = 0; i < 8; i++) at(c, 0, 0, (i / 8) * TAU, () => ink(c, 'M-2,-7 L0,-14 L2,-7 Z', GOLD, { s: 0, l: 0, w: 1.6 }));
        ink(c, ell(0, 0, 6), '#fff2a8', { s: 1.6, l: 0, w: 2.2 });
      }, 0, -106 + Math.sin(s.t * 2) * 1.6, { rot: s.t * 0.5 });
    },
  },
  b: {
    body(c) {
      ink(c, 'M-28,-20 L28,-20 L30,6 Q0,17 -30,6 Z', '#7b4a2b', { s: 5 });
      line(c, 'M-20,-12L-21,8M-13,-12L-14,10M13,-12L14,10M20,-12L21,8', '#4e2e1a', 1.8);
      door(c, 0, 12, 9, 24, '#3a2418');
      ink(c, 'M-40,-10 Q-22,-30 -8,-62 L8,-62 Q22,-30 40,-10 Q0,0 -40,-10 Z', '#a3563a', { s: 6, l: 2.6 });
      line(c, 'M-28,-18Q0,-10 28,-18M-19,-31Q0,-25 19,-31M-12,-44Q0,-40 12,-44', '#6b2f20', 2);
      for (const d of [-1, 1]) {
        ink(c, new Path2D(`M${d * 2},-62 Q${d * 20},-60 ${d * 23},-82 Q${d * 34},-60 ${d * 19},-50 Q${d * 11},-46 ${d * 3},-52 Z`), '#e8cf9c', { s: 2.4, l: 1.4 });
        ink(c, ell(d * 24, 0, 7.6), d < 0 ? '#e8413a' : '#3f86e8', { s: 2.2 });
        ink(c, ell(d * 24, 0, 2.4), '#cfd6df', { s: 0, l: 0, w: 1.8 });
      }
      ink(c, 'M-9,-28 Q-10,-41 1,-41 Q11,-41 10,-28 Q9,-23 6,-23 L-5,-23 Q-9,-23 -9,-28 Z', '#f4ecd4', { s: 2 });
      dot(c, -3.6, -31, 3, INK, 3.4);
      dot(c, 4.6, -31, 3, INK, 3.4);
      line(c, 'M-2,-25L-2,-22M1,-25L1,-22M4,-25L4,-22', INK, 1.3);
    },
    parts(s) {
      for (const d of [-1, 1]) {
        s.stamp('torch', [-8, -26, 8, 6], (c, i) => {
          line(c, 'M0,5L0,-6', INK, 5);
          line(c, 'M0,5L0,-6', WOOD, 2.4);
          const k = Math.sin((i / 6) * TAU);
          ink(c, new Path2D(`M-5,-6 Q-6,-13 ${k * 2},-22 Q6,-13 5,-6 Q0,-3 -5,-6 Z`), '#ff9d2e', { s: 0, l: 0, w: 2 });
          ink(c, new Path2D(`M-2.4,-6 Q-3,-10 ${k},-15 Q3,-10 2.4,-6 Z`), '#fff2a8', { s: 0, l: 0, w: 0 });
        }, d * 13, 0, { frames: 6, frame: Math.floor(s.t * 12 + d) % 6 });
      }
    },
  },
};

const PURPLE = '#8d63d2';
const prongs = (c, y, w, fill) => {
  for (const d of [-1, 1]) ink(c, new Path2D(`M${d * w * 0.5},${y} Q${d * w * 1.5},${y - 10} ${d * w},${y - 27} Q${d * w * 0.8},${y - 12} ${d * w * 0.12},${y - 3} Z`), fill, { s: 1.6, l: 1.4, w: 2.4 });
};
const runes = (s, y, r, color, n = 3) => {
  for (let i = 0; i < n; i++) {
    const a = s.t * 1.3 + (i / n) * TAU;
    s.stamp(`rune${color}`, [-7, -9, 7, 9], (c) => ink(c, poly([0, -7], [5, 0], [0, 7], [-5, 0]), color, { s: 1.6, l: 1.2, w: 2 }), Math.cos(a) * r, y + Math.sin(a) * r * FLAT, {
      scale: 0.85 + Math.sin(a) * 0.15,
    });
  }
};

const MAGE = {
  1: {
    body(c) {
      ink(c, drum(25, 2, 17, -30), '#b3a7cf', { s: 5 });
      ink(c, drum(17, -28, 15, -44), '#b3a7cf', { s: 4 });
      bricks(c, [[-18, 0], [-4, 5], [9, 2, 6], [-13, -12, 6], [3, -10], [-10, -24, 6]], '#7b6ba3');
      slit(c, 2, -18, '#c9ffea');
      ink(c, drum(21, -42, 23, -50), PURPLE, { s: 3.4 });
      lid(c, 23, -50, light(PURPLE, 0.2));
      line(c, 'M-21,-46 Q0,-36 21,-46', GOLD, 2.4);
      prongs(c, -50, 13, GOLD);
    },
    parts(s) { orb(s, 0, -75, 9, '#7ee0ff'); },
  },
  2: {
    body(c) {
      ink(c, drum(27, 2, 18, -34), '#a897cd', { s: 6 });
      ink(c, drum(18, -32, 16, -52), '#a897cd', { s: 4 });
      bricks(c, [[-20, 0], [-5, 5], [9, 3], [-15, -13, 6], [2, -11], [-12, -26, 6], [4, -28, 6]], '#7160a0');
      slit(c, 0, -14, '#c9ffea', 12);
      line(c, 'M-20,-26 Q0,-16 20,-26', INK, 7);
      line(c, 'M-20,-26 Q0,-16 20,-26', GOLD, 3.6);
      for (const d of [-1, 1]) ink(c, poly([d * 21, 0], [d * 28, -18], [d * 32, -2]), '#7ee0ff', { s: 2, w: 2.2 });
      ink(c, drum(23, -50, 26, -60), PURPLE, { s: 4 });
      lid(c, 26, -60, light(PURPLE, 0.2));
      line(c, 'M-24,-55 Q0,-43 24,-55', GOLD, 2.6);
      prongs(c, -60, 15, GOLD);
    },
    parts(s) {
      orb(s, 0, -87, 11, '#7ee0ff');
      runes(s, -60, 27, '#7ee0ff', 2);
    },
  },
  3: {
    body(c) {
      ink(c, drum(29, 2, 19, -36), '#9c86cb', { s: 6 });
      ink(c, drum(19, -34, 17, -60), '#9c86cb', { s: 5 });
      bricks(c, [[-22, 0], [-6, 6], [9, 3], [-16, -14, 6], [3, -10], [-13, -44, 6], [4, -40, 6]], '#64509a');
      slit(c, 0, -10, '#ffd6ff', 14);
      ink(c, 'M-20,-32 Q0,-22 20,-32 L18,-24 L10,-14 L6,-22 L0,-8 L-6,-22 L-10,-14 L-18,-24 Z', '#6a3fb0', { s: 2.4 });
      line(c, 'M-20,-32 Q0,-22 20,-32', INK, 6.6);
      line(c, 'M-20,-32 Q0,-22 20,-32', GOLD, 3.4);
      ink(c, drum(25, -58, 29, -69), PURPLE, { s: 4.4 });
      lid(c, 29, -69, light(PURPLE, 0.2));
      line(c, 'M-27,-63 Q0,-50 27,-63', GOLD, 2.8);
      for (const x of [-18, 0, 18]) dot(c, x, -57 + (x ? -4 : 0), 2.6, '#ff9cf0');
      prongs(c, -69, 18, GOLD);
    },
    parts(s) {
      orb(s, 0, -99, 13, '#e58bff');
      runes(s, -72, 33, '#ff9cf0', 3);
    },
  },
  a: {
    body(c) {
      ink(c, drum(29, 2, 24, -12), '#8b93b5', { s: 4 });
      ink(c, poly([-19, -6], [-10, -76], [10, -76], [19, -6], [0, 1]), '#eceff9', { s: 7, shade: '#9aa3cc' });
      line(c, 'M0,-74L0,-2', '#aab2d4', 2);
      line(c, 'M-5,-20L5,-26M-5,-34L5,-40M-4,-48L4,-54', '#ff6fd0', 2.6);
      for (const d of [-1, 1]) ink(c, new Path2D(`M${d * 9},-74 Q${d * 27},-84 ${d * 19},-112 Q${d * 15},-94 ${d * 2},-84 Z`), GOLD, { s: 2.4, l: 1.8 });
      ink(c, box(-13, -80, 26, 8, 3), GOLD, { s: 2 });
    },
    parts(s) {
      const hot = s.beam ?? 0;
      s.stamp('orbglow#ff8fe0', [-34, -34, 34, 34], (c) => glow(c, 0, 0, 34, '#ff8fe0'), 0, -100, { scale: 0.75 + hot * 0.8 + Math.sin(s.t * 9) * 0.04, alpha: 0.8 });
      s.stamp('prism', [-16, -24, 16, 24], (c, i) => {
        const w = Math.cos((i / 8) * Math.PI) * 11;
        ink(c, poly([0, -21], [11, 0], [0, 21], [-11, 0]), '#ff9ee6', { s: 5, l: 2, shade: '#c44fb4' });
        c.fillStyle = 'rgba(255,255,255,.55)';
        c.fill(poly([0, -19], [w, 0], [0, 19], [w * 0.3, 0]));
      }, 0, -100 + Math.sin(s.t * 2.2) * 2, { frames: 8, frame: Math.floor(s.t * (5 + hot * 12)) % 8, scale: 1 + hot * 0.18 });
    },
  },
  b: {
    body(c) {
      ink(c, drum(26, 2, 21, -16), '#8f8aa8', { s: 4.4 });
      bricks(c, [[-19, 0], [-5, 4], [9, 1, 6], [-12, -9, 6], [4, -8, 6]], '#5f5a7c');
      ink(c, 'M-19,-12 Q-22,-34 -14,-52 L18,-54 Q22,-34 19,-12 Q0,-4 -19,-12 Z', '#c9a7e8', { s: 5 });
      ink(c, ell(1, -32, 8.4, 9.4), '#ffe98a', { s: 0, l: 0 });
      line(c, 'M1,-41L1,-23M-7,-32L9,-32', INK, 2);
      ink(c, 'M-34,-46 Q-6,-34 36,-50 Q30,-58 18,-58 Q14,-80 -8,-100 Q-16,-102 -20,-95 Q-14,-94 -14,-84 Q-15,-66 -17,-56 Q-30,-54 -34,-46 Z', '#6a3fb0', { s: 6, l: 2.6 });
      line(c, 'M-16,-59 Q2,-51 18,-60', INK, 9);
      line(c, 'M-16,-59 Q2,-51 18,-60', GOLD, 5);
      ink(c, box(-4, -62, 9, 9, 1.5), '#ffe9a0', { s: 1.4, l: 0, w: 2.2 });
      ink(c, 'M2,-74 l1.6,4 l4.2,.4 l-3.2,2.8 l1,4.2 l-3.6,-2.2 l-3.6,2.2 l1,-4.2 l-3.2,-2.8 l4.2,-.4 Z', '#ffe45c', { s: 0, l: 0, w: 1.4 });
    },
    parts(s) {
      const ready = Math.sin(s.t * 3) * 0.06;
      s.stamp('goldchicken', [-18, -32, 20, 6], (c) => {
        line(c, 'M-3,-4L-3,3M3,-4L3,3', INK, 4);
        ink(c, 'M-11,-9 L-17,-18 L-8,-15 Q-2,-13 1,-17 Q1,-27 7,-27 Q13,-26 12,-17 Q11,-3 0,-2.6 Q-10,-3 -11,-9 Z', GOLD, { s: 3, l: 1.6 });
        ink(c, 'M3,-26 Q3,-32 6,-30 Q7,-34 9,-30 Q12,-31 11,-26 Z', '#ff5a4a', { s: 0, l: 0, w: 1.8 });
        ink(c, 'M12,-23 L18,-20.6 L12,-18.6 Z', '#ff9d2e', { s: 0, l: 0, w: 1.8 });
        dot(c, 8.4, -22.6, 1.5, INK);
      }, -14, -99, { rot: ready, scale: s.shot < 0.3 ? 1.15 : 1, flip: s.flip });
      orb(s, 26, -72, 6.5, '#ffe45c');
    },
  },
};

const IRON = '#5b6079';
const CANNON = {
  1: {
    body(c) {
      ink(c, drum(30, 3, 27, -14), STONE, { s: 5 });
      bricks(c, [[-25, 0, 6], [-13, 7], [2, 8], [15, 4, 6], [-20, -7, 6], [-3, -2], [11, -5]], dark(STONE, 0.3));
      lid(c, 27, -14, dark(STONE, 0.24));
      ink(c, drum(15, -14, 13, -21), WOOD, { s: 2.4 });
      lid(c, 13, -21, '#c58c54');
    },
    parts(s) { gun(s, 'barrel1', [-26, -18, 44, 18], barrel(36, 10, IRON, '#e8863a'), 0, -30, 9); },
  },
  2: {
    body(c) {
      ink(c, drum(32, 3, 29, -18), '#a9afc0', { s: 5 });
      line(c, 'M-31,-2 Q0,19 31,-2M-30,-13 Q0,8 30,-13', INK, 6.4);
      line(c, 'M-31,-2 Q0,19 31,-2M-30,-13 Q0,8 30,-13', '#8b5a34', 3.2);
      for (const x of [-22, -8, 8, 22]) dot(c, x, 1 + 7 * Math.sqrt(1 - (x / 32) ** 2) - 1, 1.7, GOLD);
      lid(c, 29, -18, '#7d8498');
      ink(c, drum(17, -18, 15, -26), '#8b5a34', { s: 2.6 });
      lid(c, 15, -26, WOOD);
      for (const [x, y] of [[-26, -21], [-17, -26], [25, -21]]) ink(c, ell(x, y, 7, 5), '#d9bd8a', { s: 1.8, l: 1.2, w: 2.2 });
    },
    parts(s) { gun(s, 'barrel2', [-30, -20, 50, 20], barrel(41, 11.6, IRON, '#ffb938'), 0, -36, 10); },
  },
  3: {
    body(c) {
      ink(c, drum(34, 3, 30, -22), '#6f7690', { s: 6 });
      line(c, 'M-33,-2 Q0,21 33,-2M-31,-16 Q0,6 31,-16', INK, 7);
      line(c, 'M-33,-2 Q0,21 33,-2M-31,-16 Q0,6 31,-16', '#e8413a', 3.8);
      for (const x of [-24, -12, 0, 12, 24]) dot(c, x, 1 + 8.4 * Math.sqrt(1 - (x / 34) ** 2) - 1, 1.9, GOLD);
      lid(c, 30, -22, '#4e546c');
      crenels(c, 30, -22, 7, '#8b93ad', 6);
      ink(c, drum(19, -22, 17, -31), '#e8413a', { s: 3 });
      lid(c, 17, -31, '#ff7a5c');
    },
    parts(s) { gun(s, 'barrel3', [-34, -22, 56, 22], barrel(46, 13.4, '#4a4f66', GOLD), 0, -42, 11); },
  },
  a: {
    body(c) {
      ink(c, drum(35, 3, 32, -14), '#8b5a34', { s: 5 });
      line(c, 'M-34,-5 Q0,17 34,-5', INK, 6.6);
      line(c, 'M-34,-5 Q0,17 34,-5', IRON, 3.6);
      lid(c, 32, -14, WOOD);
      for (const d of [-1, 1]) ink(c, poly([d * 30, -10], [d * 23, -8], [d * 14, -40], [d * 21, -42]), '#6d4528', { s: 2.6 });
      for (const [x, y] of [[-27, 1], [-19, 6]]) {
        ink(c, ell(x, y, 6.4), '#39384c', { s: 2.2, l: 1.8, w: 2.4 });
        dot(c, x - 2, y - 2.6, 1.4, 'rgba(255,255,255,.7)');
      }
    },
    parts(s) {
      const back = s.shot < 0.35 ? Math.sin((1 - s.shot / 0.35) * Math.PI * 0.5) : 0;
      s.stamp('mortar', [-34, -72, 34, 14], (c) => {
        ink(c, 'M-22,8 Q-27,-20 -24,-46 L24,-46 Q27,-20 22,8 Q0,20 -22,8 Z', '#4a4f66', { s: 8, l: 3, w: 3 });
        ink(c, 'M-25,-14 Q0,0 25,-14 L25,-5 Q0,9 -25,-5 Z', GOLD, { s: 3 });
        ink(c, ell(0, -48, 28, 13), '#5f657e', { s: 3, l: 2, w: 3 });
        ink(c, ell(0, -48, 20, 8.4), '#1c1420', { s: 0, l: 0, w: 2.4 });
        ink(c, 'M-9,-28 Q0,-34 9,-28 Q10,-18 0,-14 Q-10,-18 -9,-28 Z', '#e8413a', { s: 1.4, l: 1, w: 2.2 });
        dot(c, -3.4, -24, 2, INK, 2.6);
        dot(c, 3.4, -24, 2, INK, 2.6);
      }, 0, -14 + back * 7, { rot: Math.cos(s.aim) * 0.16, sy: 1 - back * 0.13, sx: 1 + back * 0.07 });
    },
  },
  b: {
    body(c) {
      ink(c, drum(32, 3, 30, -11), '#6f7690', { s: 4.4 });
      lid(c, 30, -11, '#4e546c');
      at(c, -14, -12, 0, () => {
        ink(c, box(-14, -44, 26, 46, 11), '#e0643a', { s: 6, l: 3 });
        line(c, 'M-14,-32L12,-32M-14,-10L12,-10', INK, 5.4);
        line(c, 'M-14,-32L12,-32M-14,-10L12,-10', GOLD, 2.6);
        ink(c, ell(-1, -21, 6.4), '#fff6e4', { s: 0, l: 0, w: 2.2 });
        line(c, 'M-1,-21L2.6,-24.6', '#e8413a', 2);
        ink(c, box(-5, -54, 8, 12, 2), IRON, { s: 1.6, w: 2.4 });
      });
      line(c, 'M-4,-46 Q14,-56 12,-34', INK, 9);
      line(c, 'M-4,-46 Q14,-56 12,-34', '#c98a4b', 5);
      ink(c, drum(12, -12, 10, -26), IRON, { s: 2.4 });
    },
    parts(s) {
      smoke(s, -15, -70, '#7d7486', 2, 20);
      gun(s, 'nozzle', [-18, -16, 46, 16], (c) => {
        ink(c, 'M-10,-7 L20,-6 L34,-11 L34,11 L20,6 L-10,7 Q-15,0 -10,-7 Z', '#c98a4b', { s: 4, l: 2 });
        ink(c, box(6, -7.4, 5, 14.8, 1), IRON, { s: 2, l: 1, w: 2.2 });
        ink(c, ell(34, 0, 4, 10.4), '#3a1a10', { s: 0, l: 0, w: 2.4 });
        glow(c, 36, 0, 9, '#ffb03a');
      }, 8, -34, 0);
    },
  },
};

const ICE = '#8fe6ff';
const FROST = {
  1: {
    body(c) {
      ink(c, drum(26, 2, 20, -16), '#93a3c4', { s: 4.4 });
      bricks(c, [[-20, 0, 6], [-6, 4], [9, 1, 6], [-13, -8, 6]], '#5f6f96');
      ink(c, 'M-22,-17 Q-20,-25 -8,-24 Q0,-28 9,-24 Q21,-24 21.6,-16 Q18,-9 13,-13 Q9,-7 3,-11 Q-3,-5 -8,-11 Q-14,-7 -17,-12 Q-21,-11 -22,-17 Z', '#ffffff', { s: 2.8, l: 0, shade: '#bcd6ee' });
      crystal(c, -11, -19, 6, 26, ICE, -0.32);
      crystal(c, 12, -19, 5.6, 22, ICE, 0.36);
      crystal(c, 0, -17, 10, 52);
    },
    parts(s) { orb(s, 0, -76, 5.6, '#c9f6ff'); },
  },
  2: {
    body(c) {
      ink(c, drum(29, 2, 22, -20), '#7f92ba', { s: 5 });
      bricks(c, [[-23, 0, 6], [-8, 5], [8, 3], [-16, -9, 6], [2, -6]], '#526390');
      for (const x of [-15, 0, 15]) ink(c, new Path2D(`M${x - 4},-13 L${x},${x ? -1 : 1} L${x + 4},-13 Z`), '#d9f8ff', { s: 1, l: 0, w: 2 });
      ink(c, 'M-25,-20 Q-22,-29 -9,-28 Q0,-32 10,-28 Q24,-28 25,-19 Q20,-12 14,-15 Q8,-9 2,-14 Q-5,-9 -10,-14 Q-16,-10 -19,-15 Q-24,-14 -25,-20 Z', '#ffffff', { s: 2.8, l: 0, shade: '#bcd6ee' });
      crystal(c, -15, -21, 7, 34, ICE, -0.36);
      crystal(c, 16, -21, 6.6, 30, ICE, 0.4);
      crystal(c, -4, -21, 8, 48, '#b5efff', -0.1);
      crystal(c, 6, -19, 9.6, 56, ICE, 0.06);
    },
    parts(s) {
      orb(s, 4, -84, 6.6, '#c9f6ff');
      runes(s, -44, 27, '#c9f6ff', 2);
    },
  },
  3: {
    body(c) {
      ink(c, drum(31, 2, 24, -22), '#6a80b3', { s: 5 });
      line(c, 'M-28,-8 Q0,10 28,-8', INK, 6.6);
      line(c, 'M-28,-8 Q0,10 28,-8', '#c9f6ff', 3.2);
      ink(c, 'M-28,-22 Q-24,-31 -10,-30 Q0,-34 11,-30 Q26,-30 28,-21 Q22,-13 15,-17 Q8,-10 2,-15 Q-5,-10 -11,-15 Q-17,-11 -21,-16 Q-27,-15 -28,-22 Z', '#ffffff', { s: 3, l: 0, shade: '#bcd6ee' });
      crystal(c, -20, -21, 7.6, 40, '#74cdf2', -0.5);
      crystal(c, 21, -21, 7.2, 36, '#74cdf2', 0.54);
      crystal(c, -10, -22, 8.6, 56, ICE, -0.18);
      crystal(c, 12, -22, 8, 50, '#b5efff', 0.22);
      crystal(c, 0, -19, 11.6, 70);
    },
    parts(s) {
      orb(s, 0, -99, 7.6, '#c9f6ff');
      runes(s, -48, 33, '#e9fdff', 4);
    },
  },
  a: {
    body(c) {
      ink(c, drum(31, 2, 25, -20), '#6a80b3', { s: 5 });
      for (const x of [-20, -7, 7, 20]) ink(c, new Path2D(`M${x - 4.4},-12 L${x},${Math.abs(x) > 10 ? 0 : 4} L${x + 4.4},-12 Z`), '#d9f8ff', { s: 1, l: 0, w: 2 });
      ink(c, 'M-29,-19 Q-26,-32 -12,-30 Q-6,-40 5,-34 Q14,-38 17,-29 Q29,-29 29,-19 Q20,-9 10,-14 Q0,-7 -9,-13 Q-22,-9 -29,-19 Z', '#ffffff', { s: 3.4, l: 0, shade: '#bcd6ee' });
      crystal(c, -17, -24, 7, 34, '#74cdf2', -0.4);
      crystal(c, 18, -24, 7, 34, '#74cdf2', 0.4);
      crystal(c, 0, -22, 10, 46);
    },
    parts(s) {
      s.stamp('orbglow#c9f6ff', [-34, -34, 34, 34], (c) => glow(c, 0, 0, 34, '#c9f6ff'), 0, -88, { alpha: 0.8 });
      s.stamp('flake', [-24, -24, 24, 24], (c) => {
        const arms = new Path2D();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          const at2 = (d, off) => [Math.cos(a) * d - Math.sin(a) * off, Math.sin(a) * d + Math.cos(a) * off];
          const go = (p, q) => { arms.moveTo(...p); arms.lineTo(...q); };
          go([0, 0], at2(20, 0));
          go(at2(10, 0), at2(16, 6));
          go(at2(10, 0), at2(16, -6));
        }
        line(c, arms, INK, 7.4);
        line(c, arms, '#ffffff', 3.4);
      }, 0, -88 + Math.sin(s.t * 2) * 2, { rot: s.t * 1.1 });
    },
  },
  b: {
    body(c) {
      ink(c, drum(31, 2, 24, -24), '#5f74a8', { s: 5.4 });
      line(c, 'M-28,-8 Q0,10 28,-8', INK, 6.6);
      line(c, 'M-28,-8 Q0,10 28,-8', GOLD, 3.2);
      ink(c, 'M-27,-24 Q-24,-33 -10,-32 Q0,-36 11,-32 Q26,-32 27,-23 Q21,-15 14,-19 Q8,-12 2,-17 Q-5,-12 -11,-17 Q-17,-13 -20,-18 Q-26,-17 -27,-24 Z', '#ffffff', { s: 3, l: 0, shade: '#bcd6ee' });
      ink(c, drum(13, -28, 9, -50), '#8b5a34', { s: 3 });
      crystal(c, -22, -22, 6, 26, '#74cdf2', -0.5);
      crystal(c, 23, -22, 6, 24, '#74cdf2', 0.5);
    },
    parts(s) {
      const { rot, len } = aimed(s);
      const loaded = s.shot > 0.4;
      const left = Math.cos(rot) < 0;
      s.stamp(loaded ? 'lance1' : 'lance0', [-34, -32, 54, 32], (c) => {
        const k = loaded ? -14 : 4;
        line(c, new Path2D(`M4,-26 L${k},0 L4,26`), '#fff8e0', 1.8);
        line(c, 'M2,-27 Q20,-14 20,0 Q20,14 2,27', INK, 8.4);
        line(c, 'M2,-27 Q20,-14 20,0 Q20,14 2,27', '#7fd4f5', 4.6);
        ink(c, box(-26, -5, 46, 10, 3), WOOD, { s: 3, l: 1.6 });
        if (loaded) ink(c, 'M-14,-3 L30,-4 L34,-9 L50,0 L34,9 L30,4 L-14,3 Z', '#c9f6ff', { s: 2.6, l: 1.4, shade: '#5fbfe8' });
      }, 0, -56, { rot, sx: len * 0.35 + 0.65, sy: left ? -1 : 1 });
    },
  },
};

const bubbles = (s, y, r, color) => {
  for (let i = 0; i < 3; i++) {
    const k = (s.t * (0.55 + i * 0.13) + i * 0.37) % 1;
    s.stamp(`bub${color}`, [-5, -5, 5, 5], (c) => {
      dot(c, 0, 0, 3.4, color);
      dot(c, -1, -1.2, 1.1, 'rgba(255,255,255,.9)');
    }, Math.sin(i * 2.4 + k * 3) * r * 0.55, y + r * 0.6 - k * r * 0.75, { scale: 0.5 + k * 0.6, alpha: k < 0.85 ? 0.95 : (1 - k) * 6 });
  }
};
// The flask jumps each time one is thrown.
const jar = (s, name, y, r, liquid) => {
  const hop = s.shot < 0.22 ? Math.sin((s.shot / 0.22) * Math.PI) : 0;
  s.stamp(name, [-r - 4, -r * 2.1 - 4, r + 4, r + 4], (c) => flask(c, 0, r, liquid), 0, y - hop * 7, { sy: 1 + hop * 0.08, sx: 1 - hop * 0.05 });
  bubbles(s, y - hop * 7, r, light(liquid, 0.35));
};
const coil = (c, d, y) => {
  c.lineCap = 'round';
  const p = new Path2D(`M${d * 14},${y} Q${d * 34},${y - 4} ${d * 29},${y + 14} Q${d * 23},${y + 20} ${d * 27},${y + 30}`);
  line(c, p, INK, 7.6);
  line(c, p, '#e0904a', 4);
};

const ALCHEMY = {
  1: {
    body(c) {
      ink(c, drum(26, 3, 22, -20), WOOD, { s: 4.6 });
      line(c, 'M-16,-14L-18,8M-6,-12L-7,11M6,-12L7,11M16,-14L18,8', dark(WOOD, 0.3), 1.8);
      line(c, 'M-24,-7 Q0,8 24,-7', INK, 6);
      line(c, 'M-24,-7 Q0,8 24,-7', '#e0904a', 3);
      lid(c, 22, -20, '#c58c54');
      ink(c, ell(-13, -23, 4.4, 5), '#ff7fb4', { s: 1.4, w: 2.2 });
      ink(c, ell(14, -22, 4, 4.6), '#ffd24a', { s: 1.4, w: 2.2 });
      ink(c, box(-12, -28, 24, 7, 2.4), IRON, { s: 2 });
    },
    parts(s) { jar(s, 'jar1', -42, 15, '#74d94a'); },
  },
  2: {
    body(c) {
      ink(c, drum(28, 3, 24, -22), STONE, { s: 5 });
      bricks(c, [[-22, 1, 6], [-9, 6], [7, 5], [-16, -8, 6], [1, -4], [13, -8, 6]], dark(STONE, 0.3));
      door(c, 0, 11, 6, 15);
      lid(c, 24, -22, '#8b93a7');
      coil(c, -1, -44);
      ink(c, 'M-15,-24 L15,-24 L12,-33 L-12,-33 Z', '#e0904a', { s: 2.4 });
      ink(c, ell(20, -24, 5, 6), '#c98bff', { s: 1.6, w: 2.2 });
    },
    parts(s) {
      jar(s, 'jar2', -48, 17, '#74d94a');
      smoke(s, 0, -80, '#a8ef7a', 2, 18);
    },
  },
  3: {
    body(c) {
      ink(c, drum(30, 3, 26, -26), '#7fa38f', { s: 5 });
      bricks(c, [[-24, 1, 6], [-10, 6], [8, 5], [-18, -9, 6], [14, -9, 6]], '#4c705d');
      door(c, 0, 12, 7, 18);
      line(c, 'M-27,-20 Q0,-4 27,-20', INK, 6.6);
      line(c, 'M-27,-20 Q0,-4 27,-20', '#e0904a', 3.4);
      lid(c, 26, -26, '#5a8070');
      coil(c, -1, -50);
      coil(c, 1, -50);
      ink(c, 'M-18,-28 L18,-28 L14,-38 L-14,-38 Z', '#e0904a', { s: 2.6 });
      dot(c, 0, -33, 2.6, '#fff2a8');
    },
    parts(s) {
      jar(s, 'jar3', -55, 19, '#6fe03c');
      smoke(s, 0, -92, '#a8ef7a', 3, 22);
    },
  },
  a: {
    body(c) {
      ink(c, drum(31, 3, 27, -20), '#5d6880', { s: 5 });
      ink(c, 'M-28,-22 Q0,-8 28,-22 L26,-13 Q24,-2 20,-10 Q17,-15 13,-6 Q9,6 4,-4 Q0,-11 -5,-2 Q-9,8 -13,-4 Q-17,-13 -21,-6 Q-26,-2 -27,-14 Z', '#a4f03a', { s: 2.6, l: 1.6 });
      lid(c, 27, -20, '#a4f03a');
      coil(c, -1, -46);
      coil(c, 1, -46);
      ink(c, 'M-20,-22 L20,-22 L16,-32 L-16,-32 Z', IRON, { s: 2.6 });
    },
    parts(s) {
      jar(s, 'jara', -52, 21, '#a4f03a');
      s.stamp('skull', [-12, -14, 12, 12], (c) => {
        ink(c, 'M-8,-1 Q-9,-11 0,-11 Q9,-11 8,-1 Q8,3 5,3.6 L5,8 L-5,8 L-5,3.6 Q-8,3 -8,-1 Z', '#fbf6ea', { s: 1.6, l: 0, w: 2.2 });
        dot(c, -3, -2.4, 2.2, INK, 2.6);
        dot(c, 3, -2.4, 2.2, INK, 2.6);
        line(c, 'M-1.6,5L-1.6,8M1.6,5L1.6,8', INK, 1.3);
      }, 0, -48);
      smoke(s, 0, -92, '#c8ff6a', 3, 24);
    },
  },
  b: {
    body(c) {
      ink(c, drum(31, 3, 27, -18), '#c79a35', { s: 5 });
      line(c, 'M-30,-6 Q0,14 30,-6', INK, 6.6);
      line(c, 'M-30,-6 Q0,14 30,-6', '#fff2a8', 3);
      lid(c, 27, -18, '#a57b22');
      for (const [x, y] of [[-20, -20], [-14, -24], [-22, -26], [19, -20], [14, -24], [22, -26]]) ink(c, ell(x, y, 5.4, 3.8), GOLD, { s: 1.2, l: 1, w: 2 });
      ink(c, 'M-18,-20 L18,-20 L14,-31 L-14,-31 Z', '#7b4a2b', { s: 2.6 });
      for (const d of [-1, 1]) {
        at(c, d * 25, -42, 0, () => {
          for (let i = 0; i < 8; i++) at(c, 0, 0, (i / 8) * TAU, () => ink(c, box(-2.4, -12, 4.8, 6, 1), '#e0904a', { s: 0, l: 0, w: 2 }));
          ink(c, ell(0, 0, 8.4), '#e0904a', { s: 2.4 });
          ink(c, ell(0, 0, 2.8), '#7b4a2b', { s: 0, l: 0, w: 1.8 });
        });
      }
    },
    parts(s) {
      jar(s, 'jarb', -51, 21, '#ffc93c');
      s.stamp('coinmark', [-11, -11, 11, 11], (c) => {
        ink(c, ell(0, 0, 8), '#fff2a8', { s: 2, l: 0, w: 2.2 });
        line(c, 'M2.6,-3.4Q-3,-5 -2.4,-1.6Q-1,.6 1.4,.6Q3.6,2 1.4,3.6Q-1.4,4.4 -3,3M0,-5.6L0,5.6', '#c79a35', 1.7);
      }, 0, -47);
      smoke(s, 0, -92, '#ffe98a', 3, 24);
    },
  },
};

export const ART = { archer: ARCHER, barracks: BARRACKS, mage: MAGE, cannon: CANNON, frost: FROST, alchemy: ALCHEMY };
export const TOWER_BOX = [-46, -128, 46, 20];
export const lookOf = (tier, branch) => (tier >= 4 ? branch : tier);

// Draws a whole tower through `stamp`, in the order its layers need.
export function placeTower(stamp, kind, look, s) {
  const art = ART[kind][look];
  s.stamp = stamp;
  stamp(`body-${kind}-${look}`, TOWER_BOX, art.body, 0, 0, {});
  art.parts?.(s);
  if (art.front) stamp(`front-${kind}-${look}`, TOWER_BOX, art.front, 0, 0, {});
  art.over?.(s);
}

// Paints straight to a canvas, for icons and the almanac.
export const freshStamp = (c) => (key, size, draw, x, y, o = {}) => {
  c.save();
  c.translate(x, y);
  if (o.rot) c.rotate(o.rot);
  const k = o.scale ?? 1;
  c.scale(k * (o.sx ?? 1) * (o.flip ? -1 : 1), k * (o.sy ?? 1));
  if (o.alpha !== undefined) c.globalAlpha *= o.alpha;
  draw(c, o.frame ?? 0);
  c.restore();
};

export const paintTower = (c, kind, look, t = 0.6) =>
  placeTower(freshStamp(c), kind, look, { t, shot: 1, shots: 0, aim: kind === 'cannon' ? -0.35 : -0.2, flip: false, beam: 0.4 });
