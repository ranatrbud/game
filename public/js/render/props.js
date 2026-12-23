// Small drawings: shots, particles, marks on the ground and signs over heads.
// Each entry is { box, draw(c, frame), frames }.
import { INK, TAU, alpha, at, box, dark, dot, ell, ink, light, line, poly } from './ink.js';
import { glow } from './figure.js';

const soft = (c, r, color, ry = r) => {
  c.save();
  c.scale(1, ry / r);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, color);
  g.addColorStop(0.55, color);
  g.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.restore();
};

const arrow = (shaft, head, feather) => ({
  box: [-24, -7, 14, 7],
  draw(c) {
    line(c, 'M-18,0L6,0', INK, 4.6);
    line(c, 'M-18,0L6,0', shaft, 2.2);
    ink(c, 'M4,-4 L12,0 L4,4 Z', head, { s: 1, l: 0, w: 1.8 });
    ink(c, 'M-22,-4.4 L-15,-3.4 L-11,0 L-15,3.4 L-22,4.4 L-18,0 Z', feather, { s: 0.8, l: 0, w: 1.6 });
  },
});

const bolt = (color, r = 8) => ({
  box: [-30, -22, 22, 22],
  draw(c) {
    glow(c, 0, 0, 21, color);
    ink(c, new Path2D(`M${r},0 A${r},${r} 0 1 0 0,${r} Q${r},${r} ${r},0 Z M-${r * 0.6},-${r * 0.7} L-26,0 L-${r * 0.6},${r * 0.7} Z`), color, { s: 0, l: 0, w: 0 });
    ink(c, ell(0, 0, r), color, { s: 2.4, l: 1.4, w: 2.4 });
    dot(c, -2, -2.4, r * 0.42, '#ffffff');
  },
});

const vial = (liquid) => ({
  box: [-13, -17, 13, 13],
  draw(c) {
    ink(c, box(-3, -13, 6, 8, 1), '#d9f2ee', { s: 0.8, l: 0, w: 2 });
    ink(c, ell(0, 1, 8.6), liquid, { s: 2.6, l: 1.4, w: 2.4 });
    dot(c, -3, -2, 2, 'rgba(255,255,255,.9)', 2.6);
    ink(c, box(-4, -15, 8, 4, 1), '#a8703f', { s: 0.8, l: 0, w: 1.8 });
  },
});

// Half a pool's width is 50 here; the scene scales it to the real radius.
const pool = (color, deep, spark) => ({
  box: [-60, -50, 60, 52], frames: 8,
  draw(c, i) {
    const edge = (r) => {
      const p = new Path2D();
      for (let k = 0; k <= 40; k++) {
        const a = (k / 40) * TAU;
        const w = r * (0.98 + 0.035 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7 + 2.4) + 0.02 * Math.sin(a * 11));
        p.lineTo(Math.cos(a) * w, Math.sin(a) * w * 0.82);
      }
      p.closePath();
      return p;
    };
    c.save();
    c.globalAlpha = 0.86;
    ink(c, edge(50), color, { s: 0, l: 0, w: 5, ink: deep });
    c.fillStyle = alpha(light(color, 0.4), 0.75);
    c.translate(-3, -4);
    c.fill(edge(37));
    c.restore();
    for (let k = 0; k < 7; k++) {
      const q = (i / 8 + k * 0.37) % 1;
      const a = k * 2.4;
      const d = 9 + ((k * 13) % 30);
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d * 0.8;
      if (q < 0.75) {
        dot(c, x, y - q * 5, 2 + q * 5, deep);
        dot(c, x, y - q * 5, 1 + q * 4.6, spark);
        dot(c, x - 1.4, y - q * 5 - 1.6, 0.8 + q, '#ffffff');
      } else {
        c.strokeStyle = spark;
        c.lineWidth = 1.6;
        c.beginPath();
        c.ellipse(x, y - 3, 6 + (q - 0.75) * 16, (6 + (q - 0.75) * 16) * 0.8, 0, 0, TAU);
        c.stroke();
      }
    }
  },
});

const puff = (color) => ({
  box: [-15, -15, 15, 15],
  draw(c) {
    ink(c, ell(0, 0, 12), color, { s: 4, l: 2, w: 0 });
  },
});

const ring = (color) => ({
  box: [-54, -46, 54, 46],
  draw(c) {
    c.lineWidth = 7;
    c.strokeStyle = alpha(color, 0.35);
    c.stroke(ell(0, 0, 47, 47 * 0.82));
    c.lineWidth = 3.4;
    c.strokeStyle = color;
    c.stroke(ell(0, 0, 47, 47 * 0.82));
  },
});

const splat = (color) => ({
  box: [-34, -26, 34, 26],
  draw(c) {
    c.fillStyle = alpha(dark(color, 0.2), 0.72);
    c.beginPath();
    for (const [x, y, r] of [[0, 0, 15], [-13, -4, 8], [12, 5, 9], [3, -10, 7], [-7, 9, 6.6], [23, -5, 4], [-24, 5, 4.4], [17, 14, 3], [-16, -14, 3]]) {
      c.moveTo(x + r, y);
      c.ellipse(x, y, r, r * 0.76, 0, 0, TAU);
    }
    c.fill();
    dot(c, -4, -3, 6, alpha(light(color, 0.3), 0.6), 3);
  },
});

const flameShape = (k, w = 9, h = 26) => new Path2D(`M${-w},-3 Q${-w * 1.25},${-h * 0.45} ${-w * 0.3 + k * 2},${-h * 0.66} Q${k * 3},${-h * 0.85} ${w * 0.3 + k * 3.4},${-h} Q${w * 0.5},${-h * 0.7} ${w},${-h * 0.52} Q${w * 1.4},${-h * 0.28} ${w},-3 Q0,2 ${-w},-3 Z`);

const banner = (color) => ({
  box: [-10, -46, 26, 8], frames: 8,
  draw(c, i) {
    const w = (i / 8) * TAU;
    const a = Math.sin(w) * 2.6;
    const b = Math.sin(w + 1.7) * 3;
    dot(c, 0, 1, 7, 'rgba(30,20,40,.3)', 3.4);
    line(c, 'M0,0L0,-38', INK, 5);
    line(c, 'M0,0L0,-38', '#d9a24a', 2.2);
    ink(c, ell(0, -40, 3), '#ffe9a0', { s: 0.8, l: 0, w: 1.8 });
    ink(c, new Path2D(`M1,-37 Q9,${-40 + a} 16,${-36 + a} L${22 + b * 0.3},${-34 + b} L${16},${-27 + b} L${21 + b * 0.3},${-20 + b} Q10,${-18 + a} 1,-21 Z`), color, { s: 2, l: 1.4, w: 2.4 });
  },
});

export const PROPS = {
  shadow: { box: [-24, -14, 24, 14], draw: (c) => soft(c, 21, 'rgba(24,14,34,0.32)', 9.4) },
  farShadow: { box: [-24, -14, 24, 14], draw: (c) => soft(c, 21, 'rgba(24,14,34,0.2)', 9.4) },

  // shots
  arrow: arrow('#f0dca8', '#dfe6ee', '#ff6a5a'),
  arrowCrit: arrow('#ffd24a', '#ff5a4a', '#ffffff'),
  arrowPoison: arrow('#f0dca8', '#8fe04a', '#ffd24a'),
  bolt1: bolt('#6fdcff'),
  bolt3: bolt('#e07bff', 9.4),
  boltb: bolt('#ffdf52', 9.4),
  ball: {
    box: [-12, -12, 12, 12],
    draw(c) {
      ink(c, ell(0, 0, 8.6), '#4a4a60', { s: 3.4, l: 1.8, w: 2.6 });
      dot(c, -3, -3.4, 2.2, 'rgba(255,255,255,.75)');
    },
  },
  meteor: {
    box: [-34, -44, 26, 22],
    draw(c) {
      at(c, 0, 0, 0.36, () => {
        ink(c, 'M-14,2 Q-18,-20 -4,-40 Q-2,-28 6,-36 Q18,-18 14,2 Z', '#ff7b2e', { s: 0, l: 0, w: 2.6 });
        ink(c, 'M-8,0 Q-10,-14 -1,-27 Q2,-18 6,-22 Q11,-12 8,0 Z', '#ffd24a', { s: 0, l: 0, w: 0 });
      });
      ink(c, 'M-12,-6 L-3,-13 L9,-10 L14,0 L9,11 L-4,13 L-14,5 Z', '#8a5a4c', { s: 5, l: 2.4, w: 2.8 });
      dot(c, -4, 1, 2.8, '#5a332c');
      dot(c, 5, 5, 2, '#5a332c');
      line(c, 'M2,-6L6,-2L4,2', '#ff9a3c', 2);
    },
  },
  shard: {
    box: [-20, -9, 20, 9],
    draw(c) {
      ink(c, 'M-16,0 L-6,-5 L16,0 L-6,5 Z', '#b9f0ff', { s: 2, l: 1.2, w: 2.2, shade: '#5fbfe8' });
    },
  },
  flask1: vial('#74d94a'),
  flaska: vial('#b4f43a'),
  flaskb: vial('#ffcf3c'),

  // on the ground
  pool1: pool('#5cc23c', '#2f7a2a', '#b9f58a'),
  poola: pool('#a4e82a', '#4f7f12', '#f0ffa0'),
  poolb: pool('#ffc93c', '#a8741a', '#fff6b8'),
  scorch: {
    box: [-46, -38, 46, 38],
    draw(c) {
      soft(c, 42, 'rgba(38,24,22,0.5)', 34);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.3;
        line(c, new Path2D(`M${Math.cos(a) * 14},${Math.sin(a) * 11}L${Math.cos(a) * 36},${Math.sin(a) * 28}`), 'rgba(38,24,22,.4)', 3.4);
      }
    },
  },
  crack: {
    box: [-54, -44, 54, 44],
    draw(c) {
      const d = 'M0,0L-16,-6L-26,-20L-44,-22M0,0L14,-10L18,-26L34,-34M0,0L22,4L34,14L50,12M0,0L6,16L-4,28L4,38M0,0L-18,10L-30,26M22,4L30,-6M-26,-20L-22,-34';
      line(c, d, 'rgba(38,24,30,.65)', 4.4);
      line(c, d, 'rgba(255,240,210,.25)', 1.2);
    },
  },
  frostRing: {
    box: [-30, -24, 30, 22],
    draw(c) {
      ink(c, ell(0, 0, 25, 13), 'rgba(170,232,255,.55)', { s: 0, l: 0, w: 2.2, ink: '#e9fbff' });
      for (const [x, y, h] of [[-21, 3, 9], [-12, 9, 11], [0, 12, 9], [12, 9, 11], [21, 3, 9]]) ink(c, poly([x - 3, y], [x, y - h], [x + 3, y]), '#d9f8ff', { s: 1, l: 0, w: 1.5, ink: '#4f9fd0' });
    },
  },

  // over a body, sized for a radius of 20
  ice: {
    box: [-36, -58, 36, 14],
    draw(c) {
      c.save();
      c.globalAlpha = 0.72;
      ink(c, 'M-28,8 L-32,-14 L-21,-22 L-17,-42 L-4,-34 L6,-52 L17,-32 L28,-26 L31,-6 L27,8 Q0,15 -28,8 Z', '#a8e8ff', { s: 7, l: 3.4, w: 2.8, shade: '#5fb8ea', lit: '#ffffff', ink: '#2f6f9f' });
      c.restore();
      line(c, 'M-17,-38L-11,-14M7,-44L4,-22L14,-8M-24,-8L-16,2', 'rgba(255,255,255,.9)', 2.2);
    },
  },
  fire: {
    box: [-16, -34, 18, 6], frames: 6,
    draw(c, i) {
      const k = Math.sin((i / 6) * TAU);
      ink(c, flameShape(k), '#ff7b2e', { s: 0, l: 0, w: 2.4 });
      ink(c, flameShape(-k * 0.7, 5, 15), '#ffe27a', { s: 0, l: 0, w: 0 });
    },
  },
  haste: {
    box: [-22, -10, 22, 10],
    draw(c) {
      for (const x of [-12, 0, 12]) {
        line(c, new Path2D(`M${x - 4},-6L${x + 3},0L${x - 4},6`), INK, 5.6);
        line(c, new Path2D(`M${x - 4},-6L${x + 3},0L${x - 4},6`), '#ff8a3c', 2.8);
      }
    },
  },
  melted: {
    box: [-11, -12, 11, 12],
    draw(c) {
      ink(c, 'M-7,-8 L7,-8 L7,1 Q6,8 0,10 Q-6,8 -7,1 Z', '#b6bccb', { s: 2, l: 1, w: 2.2 });
      line(c, 'M1,-8L-2,-2L3,2L0,9', INK, 2);
      ink(c, 'M-8,-9 L8,-9 L8,-5 Q5,-1 3,-5 Q0,2 -2,-4 Q-5,0 -8,-5 Z', '#a4f03a', { s: 0, l: 0, w: 1.6 });
    },
  },
  crown: {
    box: [-12, -12, 12, 9],
    draw(c) {
      ink(c, 'M-9,6 L-10,-6 L-4,0 L0,-9 L4,0 L10,-6 L9,6 Z', '#ffd24a', { s: 2, l: 1, w: 2.2 });
    },
  },

  // particles
  dust: puff('#e9d9b8'),
  snowPuff: puff('#ffffff'),
  smoke: puff('#8f8794'),
  soot: puff('#4f4754'),
  steam: puff('#eef6fb'),
  magic: puff('#c08bff'),
  toxic: puff('#9be25a'),
  goldPuff: puff('#ffe27a'),
  firePuff: puff('#ff9a3c'),
  flameBit: {
    box: [-13, -13, 13, 13],
    draw(c) {
      ink(c, ell(0, 0, 11), '#ff7b2e', { s: 3, l: 0, w: 0, shade: '#e2481f' });
      dot(c, -1, -1, 6.4, '#ffd24a');
      dot(c, -1, -1.4, 3, '#fff6c0');
    },
  },
  spark: {
    box: [-12, -4, 12, 4],
    draw(c) {
      ink(c, 'M-10,0 L0,-2.4 L10,0 L0,2.4 Z', '#fff2a8', { s: 0, l: 0, w: 1.4, ink: '#ff9d2e' });
    },
  },
  star: {
    box: [-10, -10, 10, 10],
    draw(c) {
      ink(c, 'M0,-8 L2.2,-2.6 L8,-2.4 L3.4,1.2 L5,7 L0,3.6 L-5,7 L-3.4,1.2 L-8,-2.4 L-2.2,-2.6 Z', '#ffe45c', { s: 0, l: 0, w: 1.8 });
    },
  },
  feather: {
    box: [-10, -6, 10, 6],
    draw(c) {
      ink(c, 'M-8,0 Q-3,-5 7,-1 Q0,5 -8,0 Z', '#ffffff', { s: 1.2, l: 0, w: 1.7 });
    },
  },
  goldFeather: {
    box: [-10, -6, 10, 6],
    draw(c) {
      ink(c, 'M-8,0 Q-3,-5 7,-1 Q0,5 -8,0 Z', '#ffd24a', { s: 1.2, l: 0, w: 1.7 });
    },
  },
  bone: {
    box: [-11, -7, 11, 7],
    draw(c) {
      line(c, 'M-6,0L6,0', INK, 5.4);
      for (const [x, y] of [[-7, -2.4], [-7, 2.4], [7, -2.4], [7, 2.4]]) dot(c, x, y, 3.6, INK);
      for (const [x, y] of [[-7, -2.4], [-7, 2.4], [7, -2.4], [7, 2.4]]) dot(c, x, y, 2.2, '#f7edd6');
      line(c, 'M-6,0L6,0', '#f7edd6', 2.8);
    },
  },
  rubble: {
    box: [-8, -8, 8, 8],
    draw(c) {
      ink(c, 'M-6,2 L-3,-5 L4,-5 L6,1 L1,6 Z', '#a7adbd', { s: 2, l: 1, w: 1.8 });
    },
  },
  iceBit: {
    box: [-7, -9, 7, 9],
    draw(c) {
      ink(c, 'M0,-7 L4,0 L0,7 L-4,0 Z', '#c9f6ff', { s: 1.4, l: 0.8, w: 1.7, shade: '#5fbfe8' });
    },
  },
  drop: {
    box: [-7, -9, 7, 8],
    draw(c) {
      ink(c, 'M0,-7 Q6,1 4,4 Q0,8 -4,4 Q-6,1 0,-7 Z', '#6fd0ff', { s: 1.4, l: 1, w: 1.7 });
    },
  },
  ember: {
    box: [-5, -5, 5, 5],
    draw(c) {
      glow(c, 0, 0, 5, '#ff9d3c');
      dot(c, 0, 0, 1.8, '#ffe27a');
    },
  },
  firefly: {
    box: [-9, -9, 9, 9],
    draw(c) {
      glow(c, 0, 0, 9, '#e8ff8a');
      dot(c, 0, 0, 1.9, '#fbffd8');
    },
  },
  flake: {
    box: [-5, -5, 5, 5],
    draw(c) {
      dot(c, 0, 0, 3.4, 'rgba(120,160,200,.35)');
      dot(c, 0, 0, 2.6, '#ffffff');
    },
  },
  leaf: {
    box: [-8, -6, 8, 6],
    draw(c) {
      ink(c, 'M-6,0 Q0,-5 6,0 Q0,5 -6,0 Z', '#9fd45a', { s: 1, l: 0, w: 1.4 });
    },
  },
  butterfly: {
    box: [-9, -9, 9, 7], frames: 4,
    draw(c, i) {
      const w = [1, 0.6, 0.2, 0.6][i];
      for (const d of [-1, 1]) {
        ink(c, ell(d * 4.4 * w, -2.6, 3.8 * w + 0.4, 3.6), '#ffffff', { s: 0, l: 0, w: 1.5 });
        ink(c, ell(d * 3.4 * w, 2.2, 2.8 * w + 0.4, 2.6), '#ffd24a', { s: 0, l: 0, w: 1.5 });
      }
      line(c, 'M0,-4L0,4', INK, 1.9);
    },
  },
  mist: { box: [-130, -40, 130, 40], draw: (c) => soft(c, 125, 'rgba(224,232,240,0.17)', 36) },
  cloudShade: { box: [-190, -80, 190, 80], draw: (c) => soft(c, 185, 'rgba(20,40,60,0.1)', 74) },
  coin: {
    box: [-9, -9, 9, 9], frames: 8,
    draw(c, i) {
      const w = Math.abs(Math.cos((i / 8) * Math.PI));
      ink(c, ell(0, 0, Math.max(1.6, 6.8 * w), 6.8), '#ffd24a', { s: 1.8, l: 1, w: 2 });
      if (w > 0.5) line(c, new Path2D(`M0,-3L0,3`), '#c98f1e', 2 * w);
    },
  },
  heart: {
    box: [-13, -13, 13, 13],
    draw(c) {
      ink(c, 'M0,10 Q-13,0 -10,-7 Q-6,-12 0,-6 Q6,-12 10,-7 Q13,0 0,10 Z', '#ff4a5e', { s: 2.6, l: 1.8, w: 2.6 });
    },
  },
  halfHeart: {
    box: [-13, -13, 6, 13],
    draw(c) {
      ink(c, 'M0,10 Q-13,0 -10,-7 Q-6,-12 0,-6 L-3,-1 L2,3 L-1,6 Z', '#ff4a5e', { s: 2, l: 1.6, w: 2.4 });
    },
  },
  plus: {
    box: [-8, -8, 8, 8],
    draw(c) {
      ink(c, 'M-2,-6 L2,-6 L2,-2 L6,-2 L6,2 L2,2 L2,6 L-2,6 L-2,2 L-6,2 L-6,-2 L-2,-2 Z', '#8ff06a', { s: 0, l: 0, w: 2 });
    },
  },
  note: {
    box: [-9, -13, 11, 9],
    draw(c) {
      line(c, 'M3,3L3,-9L9,-6', INK, 5.4);
      ink(c, ell(-0.6, 4, 4.4, 3.4, -0.3), '#ffd24a', { s: 0, l: 0, w: 2 });
      line(c, 'M3,3L3,-9L9,-6', '#ffd24a', 2.4);
    },
  },
  confetti: {
    box: [-5, -4, 5, 4], frames: 5,
    draw(c, i) {
      ink(c, box(-4, -2.4, 8, 4.8, 1), ['#ff5a6e', '#ffd24a', '#5fd0ff', '#8fe04a', '#c98bff'][i], { s: 0, l: 0, w: 1.3 });
    },
  },
  ringWhite: ring('#ffffff'),
  ringFire: ring('#ffb03a'),
  ringIce: ring('#bff2ff'),
  ringGreen: ring('#a8f06a'),
  ringRed: ring('#ff6a4a'),
  ringGold: ring('#ffe27a'),
  burst: {
    box: [-40, -40, 40, 40],
    draw(c) {
      const spikes = (r0, r1, n) => {
        const p = new Path2D();
        for (let i = 0; i < n * 2; i++) {
          const a = (i / (n * 2)) * TAU;
          const r = (i & 1 ? r0 : r1) * (i % 4 === 0 ? 1.12 : 1);
          p.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        p.closePath();
        return p;
      };
      ink(c, spikes(20, 33, 11), '#ff8a2a', { s: 0, l: 0, w: 3 });
      ink(c, spikes(13, 23, 11), '#ffd24a', { s: 0, l: 0, w: 0 });
      dot(c, 0, 0, 9.6, '#fffbe0');
    },
  },
  iceBurst: {
    box: [-30, -30, 30, 30],
    draw(c) {
      const p = new Path2D();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        const r = i & 1 ? 9 : 24;
        p.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      p.closePath();
      ink(c, p, '#b9f0ff', { s: 0, l: 0, w: 2.4, ink: '#3f8fc0' });
      dot(c, 0, 0, 7, '#ffffff');
    },
  },
  slash: {
    box: [-20, -20, 20, 20],
    draw(c) {
      ink(c, 'M-14,10 Q-2,-12 16,-14 Q4,-4 -14,10 Z', '#ffffff', { s: 0, l: 0, w: 1.6 });
    },
  },
  whirl: {
    box: [-66, -54, 66, 54],
    draw(c) {
      for (const a of [0, Math.PI]) {
        at(c, 0, 0, 0, () => {
          c.scale(1, 0.72);
          c.rotate(a);
          ink(c, 'M56,0 Q54,44 6,54 Q38,38 40,2 Z', 'rgba(255,255,255,.92)', { s: 0, l: 0, w: 2.2 });
          ink(c, 'M42,-6 Q34,-34 2,-42 Q26,-28 28,-4 Z', '#ffb03a', { s: 0, l: 0, w: 1.8 });
        });
      }
    },
  },

  // guidance
  rally: banner('#3f86e8'),
  rallyRing: {
    box: [-34, -28, 34, 28],
    draw(c) {
      c.setLineDash([9, 7]);
      line(c, ell(0, 0, 27, 22), INK, 5.4, { cap: 'butt' });
      line(c, ell(0, 0, 27, 22), '#8fd0ff', 2.8, { cap: 'butt' });
      c.setLineDash([]);
    },
  },
  hand: {
    box: [-14, -4, 26, 38],
    draw(c) {
      ink(c, 'M-3,0 Q0,-3 3.4,0 L6,12 L9,10 Q12,9 13,12 L16,12 Q19,12 19.4,15 Q23,14 23.4,18 L23,28 Q22,35 15,35 L8,35 Q3,34 0,29 L-9,19 Q-11,16 -8,15 Q-5,14 -2,17 Z', '#ffffff', { s: 3, l: 0, w: 2.8, shade: '#c8cbe0' });
      line(c, 'M9,16L9,11M15,17L14.6,12M20,19L19.4,15', INK, 1.6);
    },
  },
};

export const splatOf = (color) => splat(color);
export const puffOf = (color) => ({
  box: [-9, -9, 9, 9],
  draw: (c) => ink(c, ell(0, 0, 6.4), color, { s: 2.2, l: 1.4, w: 2 }),
});
