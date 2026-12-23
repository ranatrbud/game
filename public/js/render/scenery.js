// Things that stand around on the map. Each one draws at its own feet.
//   r     room it needs on the ground
//   top   height of the part that could hide something behind it, cr its radius
import { INK, TAU, at, box, dark, dot, ell, ink, light, line, poly } from './ink.js';
import { glow } from './figure.js';

const o = (extra = {}) => ({ w: 2.4, ...extra });

// Several circles that read as one leafy mass.
export function cloud(c, list, fill, { s = 5, w = 2.6, lit = 0.22 } = {}) {
  const p = new Path2D();
  for (const [x, y, r, ry = r] of list) {
    p.moveTo(x + r, y);
    p.ellipse(x, y, r, ry, 0, 0, TAU);
  }
  c.strokeStyle = INK;
  c.lineWidth = w * 2;
  c.lineJoin = 'round';
  c.stroke(p);
  c.save();
  c.clip(p);
  c.fillStyle = dark(fill, 0.3);
  c.fill(p);
  c.translate(-s * 0.8, -s);
  c.fillStyle = fill;
  c.fill(p);
  c.fillStyle = light(fill, lit);
  for (const [x, y, r, ry = r] of list) {
    c.beginPath();
    c.ellipse(x - r * 0.12, y - ry * 0.3, r * 0.56, ry * 0.42, -0.4, 0, TAU);
    c.fill();
  }
  c.restore();
}

const shadow = (c, r, ry = r * 0.42, a = 0.2) => dot(c, r * 0.16, 1, r, `rgba(30,20,40,${a})`, ry);

const trunk = (c, w, h, fill) => ink(c, new Path2D(`M${-w * 1.5},2 Q${-w * 0.7},${-h * 0.3} ${-w * 0.7},${-h} L${w * 0.7},${-h} Q${w * 0.7},${-h * 0.3} ${w * 1.5},2 Q0,5 ${-w * 1.5},2 Z`), fill, o({ s: w * 0.7 }));

const roundTree = (leaf) => ({
  r: 17, top: 46, cr: 27,
  draw(c, d) {
    const k = d.range(0.9, 1.16);
    c.scale(k * (d() < 0.5 ? -1 : 1), k);
    shadow(c, 25, 10);
    trunk(c, 5, 26, '#94603a');
    cloud(c, [[-14, -36, 14], [13, -34, 14], [-6, -52, 15], [9, -50, 14], [0, -38, 15]], d.pick(leaf));
  },
});

const pine = (leaf, snow) => ({
  r: 15, top: 50, cr: 23,
  draw(c, d) {
    const k = d.range(0.86, 1.2);
    c.scale(k, k);
    const fill = d.pick(leaf);
    shadow(c, 21, 9);
    trunk(c, 4, 16, '#7b4f31');
    for (const [y, w, h] of [[-10, 22, 28], [-27, 18, 26], [-43, 13, 26]]) {
      ink(c, new Path2D(`M0,${y - h} Q${w * 0.35},${y - h * 0.5} ${w},${y} Q${w * 0.66},${y + 4} ${w * 0.5},${y - 1} Q${w * 0.2},${y + 6} 0,${y + 1} Q${-w * 0.26},${y + 6} ${-w * 0.5},${y - 1} Q${-w * 0.7},${y + 4} ${-w},${y} Q${-w * 0.35},${y - h * 0.5} 0,${y - h} Z`), fill, o({ s: 5, l: 1.4 }));
      if (snow) ink(c, new Path2D(`M0,${y - h} Q${w * 0.3},${y - h * 0.56} ${w * 0.62},${y - h * 0.3} Q${w * 0.3},${y - h * 0.36} ${w * 0.16},${y - h * 0.2} Q${-w * 0.1},${y - h * 0.42} ${-w * 0.34},${y - h * 0.16} Q${-w * 0.46},${y - h * 0.34} ${-w * 0.72},${y - h * 0.18} Q${-w * 0.3},${y - h * 0.56} 0,${y - h} Z`), '#ffffff', { s: 1.6, l: 0, w: 0, shade: '#c4daee' });
    }
  },
});

const bush = (leaf, berry) => ({
  r: 13, top: 8, cr: 13,
  draw(c, d) {
    shadow(c, 16, 6);
    cloud(c, [[-9, -6, 8], [8, -6, 8.4], [-1, -11, 9.4]], d.pick(leaf), { s: 3, w: 2.2 });
    if (berry && d() < 0.6) for (const [x, y] of [[-8, -7], [0, -13], [6, -5], [10, -9]]) dot(c, x, y, 1.9, berry);
  },
});

const rock = (fill, cap) => ({
  r: 13, top: 8, cr: 12,
  draw(c, d) {
    const k = d.range(0.75, 1.25);
    c.scale(k * (d() < 0.5 ? -1 : 1), k);
    shadow(c, 16, 6);
    ink(c, 'M-14,0 L-12,-10 L-4,-17 L6,-14 L13,-7 L14,0 Q0,5 -14,0 Z', fill, o({ s: 5, l: 2 }));
    line(c, 'M-4,-17L-1,-9L6,-6M-1,-9L-6,-3', dark(fill, 0.3), 1.6);
    if (cap) ink(c, 'M-13,-9 L-4,-17 L6,-14 L12,-8 Q8,-6 5,-9 Q1,-5 -3,-9 Q-8,-5 -13,-9 Z', cap, { s: 1.4, l: 0, w: 1.8 });
  },
});

const stones = (fill) => ({
  r: 7, top: 2, cr: 6,
  draw(c, d) {
    ink(c, ell(-3, -2, 5, 3.6), fill, { s: 1.6, l: 1, w: 1.8 });
    ink(c, ell(4, 0, 3.6, 2.6), light(fill, 0.15), { s: 1.2, l: 0.8, w: 1.8 });
    if (d() < 0.4) ink(c, ell(8, -3, 2.4, 1.8), fill, { s: 0.8, l: 0, w: 1.6 });
  },
});

const flowers = (colors) => ({
  r: 9, top: 2, cr: 6,
  draw(c, d) {
    const col = d.pick(colors);
    for (let i = 0; i < 4; i++) {
      const x = d.range(-9, 9);
      const y = d.range(-6, 4);
      line(c, new Path2D(`M${x},${y + 5}L${x},${y}`), '#4f8a35', 1.5);
      for (let k = 0; k < 5; k++) dot(c, x + Math.cos((k / 5) * TAU) * 2.3, y + Math.sin((k / 5) * TAU) * 2, 1.7, col);
      dot(c, x, y, 1.4, '#ffe45c');
    }
  },
});

const mushrooms = (cap) => ({
  r: 9, top: 4, cr: 7,
  draw(c, d) {
    for (const [x, y, k] of [[-4, 0, 1], [6, 2, 0.7]]) {
      at(c, x, y, d.range(-0.1, 0.1), () => {
        ink(c, 'M-2.6,0 L-2,-7 L2,-7 L2.6,0 Q0,1.4 -2.6,0 Z', '#fff0d8', { s: 0.8, l: 0, w: 1.8 });
        ink(c, 'M-8,-6 Q-7,-15 0,-15 Q7,-15 8,-6 Q0,-3 -8,-6 Z', cap, { s: 2, l: 1.2, w: 2 });
        dot(c, -3, -10, 1.5, '#fff6e4');
        dot(c, 3, -11, 1.2, '#fff6e4');
      }, k);
    }
  },
});

const grass = (a, b) => ({
  r: 5, top: 1, cr: 4, tiny: true,
  draw(c, d) {
    c.strokeStyle = d() < 0.6 ? a : b;
    c.lineWidth = 1.9;
    c.lineCap = 'round';
    c.beginPath();
    for (const x of [-4, 0, 4]) {
      c.moveTo(x * 0.5, 2);
      c.quadraticCurveTo(x * 0.7, -2, x * 1.1, -5 - d.range(0, 3));
    }
    c.stroke();
  },
});

const stump = {
  r: 11, top: 4, cr: 9,
  draw(c) {
    shadow(c, 13, 5);
    ink(c, 'M-13,2 Q-8,-1 -8,-9 L8,-9 Q8,-1 13,2 Q0,7 -13,2 Z', '#94603a', o({ s: 3 }));
    ink(c, ell(0, -9.6, 8.6, 4.2), '#e0b67c', { s: 0, l: 0, w: 2.2 });
    ink(c, ell(0, -9.6, 4, 1.8), 'rgba(0,0,0,0)', { s: 0, l: 0, w: 1.2, ink: '#a8703f' });
  },
};

const log = {
  r: 16, top: 5, cr: 13,
  draw(c, d) {
    c.scale(d() < 0.5 ? -1 : 1, 1);
    shadow(c, 20, 6);
    ink(c, 'M-18,-10 L14,-12 Q20,-6 14,0 L-18,1 Z', '#8a5a38', o({ s: 4 }));
    ink(c, ell(-18, -4.4, 4.4, 6), '#e0b67c', { s: 0, l: 0, w: 2.2 });
    cloud(c, [[-2, -12, 5, 3], [5, -12, 4, 2.6]], '#7cc04f', { s: 1.4, w: 1.8 });
  },
};

const hay = {
  r: 15, top: 10, cr: 14,
  draw(c) {
    shadow(c, 18, 7);
    ink(c, 'M-15,0 Q-17,-22 0,-23 Q17,-22 15,0 Q0,6 -15,0 Z', '#f0c95a', o({ s: 5 }));
    line(c, 'M-9,-16L-11,-3M-2,-20L-3,1M6,-19L7,0M12,-12L12,-2', '#c99a35', 1.6);
    line(c, 'M-15,-8 Q0,-2 15,-8', '#a8703f', 2.6);
  },
};

const fence = {
  r: 22, top: 6, cr: 14,
  draw(c, d) {
    c.rotate(d.range(-0.12, 0.12));
    for (const y of [-11, -5]) ink(c, box(-24, y, 48, 3.6, 1), '#c58c54', { s: 1, l: 0.6, w: 1.9 });
    for (const x of [-20, -7, 7, 20]) ink(c, new Path2D(`M${x - 2.6},1 L${x - 2.6},-14 L${x},-18 L${x + 2.6},-14 L${x + 2.6},1 Z`), '#d9a266', { s: 1.4, l: 0.8, w: 2 });
  },
};

const sheep = {
  r: 14, top: 10, cr: 12,
  draw(c, d) {
    c.scale(d() < 0.5 ? -1 : 1, 1);
    shadow(c, 15, 5);
    line(c, 'M-6,-6L-6,1M6,-6L6,1M-2,-6L-2,2M10,-6L10,0', INK, 3.4);
    cloud(c, [[-8, -11, 7], [7, -11, 7], [-3, -16, 7], [4, -16, 6.4], [0, -9, 7]], '#fffaf0', { s: 2.6, w: 2.2, lit: 0 });
    ink(c, ell(14, -14, 5, 5.6), '#4a3a4c', { s: 1.4, l: 0, w: 2 });
    dot(c, 15.6, -15, 1.3, '#ffffff');
    ink(c, 'M10,-17 L5,-19 L9,-13 Z', '#4a3a4c', { s: 0, l: 0, w: 1.6 });
  },
};

const tent = (color) => ({
  r: 30, top: 24, cr: 27,
  draw(c) {
    shadow(c, 34, 12);
    ink(c, 'M-32,3 L-4,-48 L4,-48 L32,3 Q0,12 -32,3 Z', color, o({ s: 7, l: 2.4 }));
    ink(c, 'M-11,8 L0,-28 L11,8 Z', '#3a2418', { s: 0, l: 0, w: 2.4 });
    ink(c, 'M-11,8 L0,-28 L-15,-4 Z', light(color, 0.2), { s: 0, l: 0, w: 2.2 });
    line(c, 'M-18,-18 L-27,1M18,-18 L25,2', dark(color, 0.3), 2);
    line(c, 'M-6,-56L4,-44M6,-56L-4,-44', INK, 5);
    line(c, 'M-6,-56L4,-44M6,-56L-4,-44', '#c58c54', 2.2);
  },
});

const totem = {
  r: 12, top: 30, cr: 13,
  draw(c) {
    shadow(c, 15, 6);
    ink(c, box(-8, -48, 16, 50, 3), '#a8703f', o({ s: 4 }));
    ink(c, 'M-8,-44 L-22,-54 L-14,-38 Z', '#93d143', { s: 1.4, w: 2.2 });
    ink(c, 'M8,-44 L22,-54 L14,-38 Z', '#93d143', { s: 1.4, w: 2.2 });
    for (const y of [-38, -15]) {
      dot(c, -3.6, y, 2.8, '#ffe45c', 3);
      dot(c, 3.6, y, 2.8, '#ffe45c', 3);
      dot(c, -3.2, y, 1.2, INK);
      dot(c, 4, y, 1.2, INK);
      ink(c, box(-5, y + 6, 10, 4.4, 1.4), '#5a1f28', { s: 0, l: 0, w: 1.6 });
      line(c, new Path2D(`M-2,${y + 6}L-2,${y + 10}M2,${y + 6}L2,${y + 10}`), '#fffbe8', 1.4);
    }
    line(c, 'M-8,-24L8,-24', '#e8413a', 3);
  },
};

const snowman = {
  r: 15, top: 24, cr: 14,
  draw(c) {
    shadow(c, 17, 6);
    line(c, 'M-9,-24L-21,-31M-17,-29L-18,-35M9,-24L21,-30', INK, 3.4);
    ink(c, ell(0, -8, 14, 11), '#ffffff', o({ s: 4, l: 0, shade: '#c4daee' }));
    ink(c, ell(0, -24, 10, 9), '#ffffff', o({ s: 3, l: 0, shade: '#c4daee' }));
    ink(c, ell(0, -38, 8.4, 8), '#ffffff', o({ s: 2.6, l: 0, shade: '#c4daee' }));
    ink(c, 'M-9,-31 Q0,-27 9,-31 L9,-28 Q0,-24 -9,-28 Z', '#e8413a', { s: 1, l: 0, w: 2 });
    dot(c, -2.6, -40, 1.4, INK);
    dot(c, 4, -40, 1.4, INK);
    ink(c, 'M1,-38 L12,-36 L1,-35 Z', '#ff9d2e', { s: 0, l: 0, w: 1.6 });
    ink(c, 'M-10,-44 L10,-44 L10,-42 L-10,-42 Z', '#39384c', { s: 0, l: 0, w: 2.2 });
    ink(c, box(-6.4, -55, 12.8, 11, 1.4), '#39384c', { s: 2, l: 1, w: 2.2 });
  },
};

const iceSpikes = {
  r: 13, top: 12, cr: 12,
  draw(c, d) {
    c.scale(d() < 0.5 ? -1 : 1, 1);
    shadow(c, 16, 6);
    for (const [x, w, h, a] of [[-8, 5, 20, -0.3], [8, 4.6, 17, 0.3], [0, 6.4, 32, 0.04]]) {
      at(c, x, 0, a, () => ink(c, poly([0, -h], [w, -h * 0.6], [w * 0.7, 1], [-w * 0.7, 1], [-w, -h * 0.55]), '#a8e4ff', o({ s: 3, l: 1.6, shade: '#63b4e4', lit: '#ffffff' })));
    }
  },
};

const cabin = {
  r: 38, top: 34, cr: 34,
  draw(c) {
    shadow(c, 42, 14);
    ink(c, 'M-30,-26 L30,-26 L30,5 Q0,12 -30,5 Z', '#a8703f', o({ s: 5 }));
    line(c, 'M-30,-16 Q0,-10 30,-16M-30,-6 Q0,0 30,-6', '#6d4528', 1.8);
    ink(c, new Path2D('M-8,9 L-8,-12 Q0,-20 8,-12 L8,9 Z'), '#6d4528', { s: 0, l: 0, w: 2.4 });
    for (const x of [-20, 20]) {
      ink(c, box(x - 5, -15, 10, 10, 1.4), '#ffe08a', { s: 0, l: 0, w: 2.2 });
      line(c, new Path2D(`M${x},-15L${x},-5M${x - 5},-10L${x + 5},-10`), INK, 1.4);
    }
    ink(c, box(14, -66, 10, 22, 1.4), '#93a3c4', { s: 2.4, w: 2.4 });
    ink(c, 'M-40,-20 L-16,-56 L16,-56 L40,-20 Q0,-12 -40,-20 Z', '#ffffff', o({ s: 7, l: 0, shade: '#bcd6ee' }));
    ink(c, 'M-40,-20 Q-34,-12 -28,-18 Q-22,-9 -14,-17 Q-6,-8 2,-16 Q10,-8 17,-17 Q25,-10 30,-18 Q36,-12 40,-20 Q0,-12 -40,-20 Z', '#ffffff', { s: 1.6, l: 0, w: 2, shade: '#bcd6ee' });
  },
};

const grave = {
  r: 12, top: 14, cr: 11,
  draw(c, d) {
    c.rotate(d.range(-0.14, 0.14));
    shadow(c, 14, 6, 0.26);
    const kind = Math.floor(d.range(0, 3));
    const stone = d.pick(['#a7adbd', '#959caf', '#b5b3bd']);
    if (kind === 0) ink(c, 'M-9,2 L-9,-16 Q-9,-27 0,-27 Q9,-27 9,-16 L9,2 Q0,5 -9,2 Z', stone, o({ s: 4 }));
    else if (kind === 1) ink(c, 'M-10,2 L-10,-19 L-6,-24 L6,-24 L10,-19 L10,2 Q0,5 -10,2 Z', stone, o({ s: 4 }));
    else ink(c, 'M-3.6,2 L-3.6,-13 L-11,-13 L-11,-20 L-3.6,-20 L-3.6,-29 L3.6,-29 L3.6,-20 L11,-20 L11,-13 L3.6,-13 L3.6,2 Q0,4 -3.6,2 Z', stone, o({ s: 3 }));
    if (kind < 2) line(c, 'M-4,-17L4,-17M-4,-12L3,-12M-4,-7L4,-7', dark(stone, 0.35), 1.7);
    line(c, 'M-12,3L-10,-2M-9,4L-9,0M10,4L12,-1', '#8fa070', 1.8);
  },
};

const deadTree = (fill, eyes) => ({
  r: 13, top: 40, cr: 22,
  draw(c, d) {
    c.scale(d() < 0.5 ? -1 : 1, 1);
    shadow(c, 18, 7, 0.26);
    const arms = 'M0,-24 Q-4,-40 -20,-48M-10,-43 Q-14,-54 -12,-62M0,-26 Q6,-42 20,-46M11,-42 Q16,-52 26,-56M2,-30 Q2,-50 -2,-66M1,-48 Q8,-56 8,-66';
    line(c, arms, INK, 8.4);
    ink(c, 'M-13,3 Q-6,-6 -6,-30 L6,-30 Q6,-6 13,3 Q0,7 -13,3 Z', fill, o({ s: 4 }));
    line(c, arms, fill, 4);
    if (eyes && d() < 0.4) {
      dot(c, -2, -17, 3.4, INK, 4.4);
      dot(c, -2.6, -17, 1.3, '#ffe45c');
      dot(c, -0.6, -17, 1.1, '#ffe45c');
    }
  },
});

const pumpkin = {
  r: 12, top: 8, cr: 11,
  draw(c) {
    shadow(c, 14, 5, 0.26);
    glow(c, 0, -8, 24, '#ffb03a');
    for (const [x, w] of [[-7, 7], [7, 7], [0, 8]]) ink(c, ell(x, -8, w, 9), '#ff9130', o({ s: 2.6, l: 1.4, w: 2.2 }));
    ink(c, 'M-2,-16 Q-3,-22 3,-22 L3,-16 Z', '#5f8f2a', { s: 0.8, l: 0, w: 1.8 });
    ink(c, 'M-7,-10 L-3,-14 L-1.4,-9.6 Z', '#fff2a8', { s: 0, l: 0, w: 1.4 });
    ink(c, 'M7,-10 L3,-14 L1.4,-9.6 Z', '#fff2a8', { s: 0, l: 0, w: 1.4 });
    ink(c, 'M-8,-6 L-4,-4.4 L-2,-6 L1,-4 L4,-6 L8,-6 Q4,0 0,0 Q-5,0 -8,-6 Z', '#fff2a8', { s: 0, l: 0, w: 1.4 });
  },
};

const crypt = {
  r: 38, top: 36, cr: 34,
  draw(c) {
    shadow(c, 42, 14, 0.28);
    ink(c, 'M-36,4 L-36,-2 L36,-2 L36,4 Q0,13 -36,4 Z', '#7d8296', o({ s: 2 }));
    ink(c, 'M-28,-36 L28,-36 L28,0 Q0,8 -28,0 Z', '#a7adbd', o({ s: 6 }));
    ink(c, 'M-36,-34 L0,-60 L36,-34 Q0,-27 -36,-34 Z', '#8b91a5', o({ s: 5 }));
    for (const x of [-22, 22]) ink(c, box(x - 4, -34, 8, 36, 2), '#bcc1ce', { s: 2.4, w: 2.2 });
    ink(c, 'M-11,4 L-11,-16 Q-11,-27 0,-27 Q11,-27 11,-16 L11,4 Q0,7 -11,4 Z', '#231a30', { s: 0, l: 0, w: 2.4 });
    dot(c, -3.4, -14, 1.9, '#b7ff6a', 2.4);
    dot(c, 4, -14, 1.9, '#b7ff6a', 2.4);
    ink(c, 'M-7,-41 Q-8,-51 0,-51 Q8,-51 7,-41 Q6,-38 4,-37 L-4,-37 Q-6,-38 -7,-41 Z', '#f4ecd4', { s: 1.4, l: 0, w: 2 });
    dot(c, -2.6, -43, 2, INK);
    dot(c, 2.8, -43, 2, INK);
  },
};

const lamp = {
  r: 8, top: 34, cr: 9,
  draw(c) {
    shadow(c, 9, 4, 0.26);
    line(c, 'M0,1L0,-38Q0,-46 9,-45', INK, 6);
    line(c, 'M0,1L0,-38Q0,-46 9,-45', '#6d7288', 2.6);
    glow(c, 10, -32, 26, '#ffce6a');
    line(c, 'M9,-45L9,-39', INK, 2);
    ink(c, 'M5,-39 L14,-39 L16,-27 L3,-27 Z', '#ffe08a', { s: 0, l: 0, w: 2.2 });
    line(c, 'M9.6,-39L9.6,-27', INK, 1.3);
  },
};

const bones = {
  r: 15, top: 6, cr: 12,
  draw(c, d) {
    c.scale(d() < 0.5 ? -1 : 1, 1);
    const b = '#efe4cb';
    for (const x of [-10, -3, 4]) {
      const p = new Path2D(`M${x},2 Q${x - 4},-14 ${x + 6},-18`);
      line(c, p, INK, 5.6);
      line(c, p, b, 2.8);
    }
    ink(c, 'M9,1 Q7,-9 15,-10 Q24,-9 23,0 Q22,4 19,4 L12,4 Q9,4 9,1 Z', b, { s: 2, l: 1, w: 2 });
    dot(c, 13.6, -2.4, 2.2, INK, 2.8);
    dot(c, 19, -2.4, 2, INK, 2.6);
  },
};

const spikes = (fill) => ({
  r: 15, top: 14, cr: 14,
  draw(c, d) {
    c.scale(d() < 0.5 ? -1 : 1, d.range(0.85, 1.2));
    shadow(c, 18, 7, 0.3);
    for (const [x, w, h] of [[-9, 7, 20], [9, 7, 17], [0, 9, 34]]) {
      ink(c, poly([x - w, 1], [x - w * 0.3, -h], [x + w * 0.24, -h * 0.7], [x + w, 1]), fill, o({ s: 4, l: 2 }));
    }
    line(c, 'M-2,-18L1,-9L-2,-2', '#ff8a3a', 1.8);
  },
});

const lavaPool = {
  r: 30, top: 0, cr: 20, flat: true,
  draw(c, d) {
    c.scale(d() < 0.5 ? -1 : 1, d.range(0.85, 1.05));
    glow(c, 0, 0, 52, '#ff6a2a');
    const p = new Path2D('M-30,0 Q-32,-12 -16,-14 Q-6,-20 8,-15 Q26,-17 30,-4 Q34,8 18,12 Q4,18 -10,13 Q-28,13 -30,0 Z');
    ink(c, p, '#e2481f', { s: 0, l: 0, w: 6, ink: '#2a171c' });
    c.save();
    c.clip(p);
    c.translate(0, 3);
    c.scale(0.84, 0.8);
    c.fillStyle = '#ff8a2a';
    c.fill(p);
    c.scale(0.74, 0.7);
    c.fillStyle = '#ffd24a';
    c.fill(p);
    c.restore();
    dot(c, -8, -4, 3, '#fff2a8', 2.2);
    dot(c, 10, 4, 2.2, '#fff2a8', 1.7);
  },
};

const goldPile = {
  r: 24, top: 10, cr: 18,
  draw(c, d) {
    shadow(c, 28, 10, 0.3);
    ink(c, 'M-28,3 Q-18,-10 -8,-12 Q0,-22 9,-13 Q20,-9 28,3 Q0,12 -28,3 Z', '#ffcf4a', o({ s: 5, l: 2 }));
    for (let i = 0; i < 12; i++) ink(c, ell(d.range(-20, 20), d.range(-6, 5), 3.8, 2.6), d() < 0.7 ? '#ffe27a' : '#f0b429', { s: 0, l: 0, w: 1.5 });
    ink(c, 'M-4,-14 L-7,-25 L-1,-20 L3,-28 L7,-20 L13,-25 L10,-14 Z', '#ffe27a', { s: 1.4, l: 0, w: 2 });
    ink(c, poly([15, -9], [19, -14], [23, -9], [19, -4]), '#ff5c72', { s: 1, l: 0.8, w: 1.8 });
    ink(c, poly([-17, -6], [-13, -11], [-9, -6], [-13, -1]), '#5fd0ff', { s: 1, l: 0.8, w: 1.8 });
  },
};

const skullRock = {
  r: 40, top: 26, cr: 34,
  draw(c) {
    shadow(c, 44, 14, 0.3);
    ink(c, 'M-20,-44 Q-40,-62 -56,-52 Q-42,-42 -34,-24 Z', '#e8dcc0', o({ s: 4 }));
    ink(c, 'M-36,-4 Q-42,-44 -8,-50 Q18,-52 26,-34 L46,-22 Q52,-10 44,0 L12,6 Q-20,12 -36,-4 Z', '#efe4cb', o({ s: 8, l: 2.6, w: 3 }));
    ink(c, ell(2, -28, 8.6, 9.6), '#2a171c', { s: 0, l: 0, w: 2.4 });
    glow(c, 2, -28, 9, '#ff8a3a');
    ink(c, ell(38, -16, 3.4, 2.6), '#2a171c', { s: 0, l: 0, w: 1.8 });
    for (const x of [16, 25, 34, 42]) ink(c, new Path2D(`M${x - 4},-3 L${x},8 L${x + 4},-4 Z`), '#fff8e6', { s: 1, l: 0, w: 2 });
    line(c, 'M-18,-38L-10,-30L-14,-22', '#b8a888', 2);
  },
};

export const mill = {
  r: 40, top: 62, cr: 30, tall: 142,
  draw(c) {
    shadow(c, 44, 15);
    ink(c, 'M-28,4 L-19,-72 L19,-72 L28,4 Q0,15 -28,4 Z', '#fbf3df', o({ s: 8, l: 2, w: 3, shade: '#cdbfa6' }));
    for (const [x, y] of [[-14, -14], [10, -30], [-8, -44], [12, -56]]) line(c, new Path2D(`M${x},${y}l8,1l0,-4`), '#cdbfa6', 1.8);
    ink(c, 'M-9,12 L-9,-10 Q-9,-20 0,-20 Q9,-20 9,-10 L9,12 Q0,14 -9,12 Z', '#8a5a38', { s: 0, l: 1.4, w: 2.4 });
    ink(c, ell(0, -40, 6, 6.6), '#ffe08a', { s: 0, l: 0, w: 2.2 });
    line(c, 'M0,-46L0,-34M-6,-40L6,-40', INK, 1.5);
    ink(c, 'M-26,-68 Q-18,-100 0,-104 Q18,-100 26,-68 Q0,-58 -26,-68 Z', '#d8564a', o({ s: 7, l: 2.6, w: 3 }));
    for (const [x, y] of [[-34, 0], [-25, 7], [35, 3]]) {
      ink(c, ell(x, y - 6, 8, 9), '#f2e3bd', { s: 2.6, l: 1.4, w: 2.2 });
      line(c, new Path2D(`M${x - 4},${y - 13}L${x + 4},${y - 13}`), '#a8703f', 2);
    }
  },
};

export const millSails = (c) => {
  for (let i = 0; i < 4; i++) {
    at(c, 0, 0, (i / 4) * TAU, () => {
      ink(c, box(-2, -58, 4, 58, 1), '#a8703f', { s: 1, l: 0, w: 2.2 });
      ink(c, box(2, -56, 15, 40, 2), '#fff6e4', { s: 3, l: 0, w: 2.4, shade: '#d9cbb0' });
      line(c, 'M2,-46L17,-46M2,-36L17,-36M2,-26L17,-26M9.5,-56L9.5,-16', '#c9b48a', 1.4);
    });
  }
  ink(c, ell(0, 0, 6.4), '#8a5a38', { s: 1.8, w: 2.4 });
};

export const campfire = (c, i) => {
  const k = Math.sin((i / 6) * TAU);
  glow(c, 0, -10, 34, '#ffb03a');
  for (const a of [-0.5, 0.5]) at(c, 0, 0, a, () => ink(c, box(-14, -3, 28, 6, 2), '#7b4f31', { s: 1.6, w: 2.2 }));
  ink(c, new Path2D(`M-9,-3 Q-12,-15 ${-3 + k * 2},-21 Q${k * 3},-28 ${3 + k * 3},-33 Q4,-22 9,-17 Q13,-9 9,-3 Q0,1 -9,-3 Z`), '#ff7b2e', { s: 2, l: 0, w: 2.4 });
  ink(c, new Path2D(`M-5,-3 Q-6,-11 ${k},-16 Q6,-10 5,-3 Q0,-1 -5,-3 Z`), '#ffe27a', { s: 0, l: 0, w: 0 });
};

// Marks a plot where a tower can go.
export const sign = (c) => {
  ink(c, box(-2.4, -20, 4.8, 22, 1), '#8a5a38', { s: 1.2, l: 0, w: 2 });
  ink(c, box(-15, -36, 30, 19, 3.4), '#e0ab6c', { s: 2.6, l: 1.6, w: 2.4 });
  at(c, 0.6, -25.6, 0.72, () => {
    ink(c, box(-1.7, -3, 3.4, 11, 1), '#8a5a38', { s: 0, l: 0, w: 1.7 });
    ink(c, box(-6, -8, 12, 6.4, 1.4), '#dfe4ee', { s: 1.4, l: 0, w: 1.8 });
  });
};

// Rows: big things first, then middling, then ground cover. [kind, how many to try]
const LEAF = ['#6fb944', '#7cc64a', '#62ab3e'];
const WOODS = ['#4f9a4a', '#5aa84e', '#468c46'];
const SNOWY = ['#4f8f84', '#5a9c8c', '#468478'];
export const SCENERY = {
  meadow: {
    big: [[roundTree(LEAF), 34], [pine(['#58a552', '#4c9850']), 8]],
    mid: [[bush(LEAF, '#ff5c72'), 16], [rock('#b3b7c4'), 9], [stump, 4], [hay, 4], [fence, 4], [sheep, 4]],
    small: [[flowers(['#ffffff', '#ff8fc0', '#ffd24a', '#c9a0ff']), 34], [stones('#c2c5cf'), 12], [mushrooms('#e8574a'), 4], [grass('#6aa836', '#b5e06a'), 150]],
  },
  forest: {
    big: [[pine(WOODS), 34], [roundTree(['#5aa24a', '#4f9644', '#6aae4a']), 22]],
    mid: [[bush(WOODS, '#b06bff'), 18], [rock('#9aa39a'), 9], [log, 6], [stump, 6]],
    small: [[mushrooms('#e8574a'), 14], [mushrooms('#c98bff'), 6], [flowers(['#ffffff', '#8fd0ff']), 14], [stones('#a3aba3'), 10], [grass('#437f35', '#86c45a'), 170]],
  },
  snow: {
    big: [[pine(SNOWY, true), 40]],
    mid: [[rock('#a9b8d0', '#ffffff'), 14], [iceSpikes, 8], [snowman, 2], [bush(['#e6f1fa', '#f4f9fd']), 12], [stump, 3]],
    small: [[stones('#b9c7da'), 16], [grass('#a9c4dd', '#ffffff'), 90]],
  },
  grave: {
    big: [[deadTree('#6a5a5e', true), 22], [pine(['#4a6a5c', '#54745e']), 14]],
    mid: [[grave, 44], [pumpkin, 6], [lamp, 7], [rock('#8b8f9e'), 8], [bones, 5]],
    small: [[mushrooms('#8f6bd0'), 8], [stones('#8f93a3'), 12], [grass('#56664a', '#8fa070'), 120]],
  },
  lava: {
    big: [[spikes('#6b4c58'), 26], [deadTree('#4a3238'), 14], [lavaPool, 12]],
    mid: [[rock('#7a5a62'), 16], [bones, 7], [spikes('#594049'), 14]],
    small: [[stones('#8a6a70'), 26], [grass('#3f2a32', '#8a5f5a'), 60]],
  },
};

// One-off set pieces per stage, placed in the roomiest spots.
export const LANDMARKS = {
  2: [[fence, 2]],
  3: [[mill, 1], [hay, 5]],
  5: [[tent('#a8563a'), 2], [tent('#7d9a3a'), 1], [totem, 3]],
  6: [[cabin, 1]],
  7: [[snowman, 1]],
  8: [[crypt, 2]],
  9: [[skullRock, 1]],
  10: [[skullRock, 1], [goldPile, 5]],
};
