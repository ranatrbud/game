// Every monster, drawn by hand in code. See figure.js for the pose format.
//   box    room the drawing needs around its feet: [left, top, right, bottom]
//   cast   true when it has a casting pose
//   air    true when the origin is the belly of a flyer rather than its feet
import { INK, TAU, at, blow, box, dark, dot, ell, ink, light, limb, line, stride } from './ink.js';
import { HELD, arm, bob, brow, eye, glow, lean, leg, legs, sway, tooth } from './figure.js';

const slimeBody = (r, k) => {
  const w = r * (1.12 + 0.1 * k);
  const h = r * (1.5 - 0.22 * k);
  return new Path2D(
    `M${-w},${-r * 0.16} C${-w * 1.02},${-h * 1.12} ${w * 1.02},${-h * 1.12} ${w},${-r * 0.16} Q${w * 0.96},${r * 0.2} 0,${r * 0.2} Q${-w * 0.96},${r * 0.2} ${-w},${-r * 0.16} Z`,
  );
};

// Jelly with a face. k swings between tall (-1) and flat (1) as it hops along.
function slime(c, p, r, o = {}) {
  const k = p.atk >= 0 ? -Math.sin(p.atk * Math.PI * 2) * 1.4 : p.walk === null ? 0 : Math.sin(p.walk * TAU);
  const h = r * (1.5 - 0.22 * k);
  const body = slimeBody(r, k);
  const g = c.createLinearGradient(0, -h, 0, r * 0.2);
  g.addColorStop(0, '#ff9ccb');
  g.addColorStop(0.55, '#f7609f');
  g.addColorStop(1, '#cf3a86');
  c.save();
  c.globalAlpha = 0.95;
  ink(c, body, g, { s: r * 0.16, l: r * 0.08, shade: 'rgba(150,22,96,.4)', lit: 'rgba(255,236,246,.75)', w: r > 30 ? 3.4 : 2.6 });
  c.restore();
  o.inside?.(h, k);
  // shine
  at(c, -r * 0.48, -h * 0.66, -0.5, () => dot(c, 0, 0, r * 0.2, 'rgba(255,255,255,.85)', r * 0.1));
  dot(c, -r * 0.68, -h * 0.42, r * 0.06, 'rgba(255,255,255,.8)');
  // face
  const y = -h * 0.42;
  const e = r > 30 ? r * 0.15 : Math.max(2.4, r * 0.17);
  eye(c, r * 0.12, y, e, { tall: 1.25 });
  eye(c, r * 0.62, y, e * 0.94, { tall: 1.25 });
  if (o.angry) {
    brow(c, -r * 0.08, y - e * 2.2, r * 0.28, y - e * 1.5, 3);
    brow(c, r * 0.5, y - e * 1.5, r * 0.84, y - e * 2.2, 3);
  }
  const m = p.atk >= 0 ? 1.5 : 1;
  ink(c, ell(r * 0.37, y + r * 0.34, r * 0.17, r * 0.1 * m), '#7a1550', { s: 0, l: 0, w: 1.8 });
  dot(c, r * 0.37, y + r * 0.38, r * 0.09, '#ff8fc0', r * 0.05 * m);
  return h;
}

// Four running legs for wolves: front and back pairs land half a cycle apart.
function paws(c, p, list, o) {
  for (const [x, shift, far] of list) {
    const s = p.walk === null ? { x: far ? 0.3 : -0.2, y: 0 } : stride(p.walk + shift);
    const fx = x + s.x * o.step;
    const fy = -s.y * o.lift - (far ? 1.5 : 0);
    limb(c, x, -o.hip, fx, fy - 1.6, o.w, far ? dark(o.color, 0.25) : o.color, { bx: (x + fx) / 2 - 2.5, by: -o.hip * 0.5 });
    ink(c, ell(fx + 1.6, fy - 1.8, 3.6, 2.2), far ? dark(o.color, 0.25) : o.color, { s: 0.8, l: 0, w: 2 });
  }
}

function spiderLeg(c, x, y, reach, height, p, shift, far, w, color) {
  const s = p.walk === null ? { x: 0, y: 0 } : stride(p.walk + shift);
  const dir = Math.sign(reach);
  const fx = x + reach + s.x * Math.abs(reach) * 0.22;
  const fy = -s.y * 5 - (far ? 4 : 0);
  const kx = x + reach * 0.62 + dir * 1;
  const ky = y - height - s.y * 3;
  const path = new Path2D(`M${x},${y}L${kx},${ky}L${fx},${fy}`);
  line(c, path, INK, w + 4);
  line(c, path, far ? dark(color, 0.3) : color, w);
}

const wing = (dir, f, w, h) => new Path2D(
  `M${5 * dir},${-h * 0.55} Q${w * 0.5 * dir},${-h * 0.95 - 10 * f} ${w * dir},${-h * 0.62 - 17 * f}`
  + ` Q${w * 0.92 * dir},${-h * 0.36 - 8 * f} ${w * 0.8 * dir},${-h * 0.28 - 7 * f}`
  + ` Q${w * 0.64 * dir},${-h * 0.42 - 6 * f} ${w * 0.53 * dir},${-h * 0.2 - 4 * f}`
  + ` Q${w * 0.38 * dir},${-h * 0.34 - 2 * f} ${w * 0.22 * dir},${-h * 0.22} Z`,
);

export const MONSTERS = {
  goblin: {
    box: [-36, -58, 42, 8],
    draw(c, p) {
      const skin = '#93d143';
      legs(c, p, { gap: 3.6, hip: 11, step: 6.5, lift: 5, w: 5, foot: 5, color: skin, shoe: '#7a4b2a' });
      at(c, 0, bob(p, 1.8), lean(p), () => {
        arm(c, 5, -20, 1 - sway(p, 0.5), 8, 4.4, dark(skin, 0.16));
        ink(c, 'M-8,-23 Q0,-27 8,-23 L10,-7 L5,-10 L0,-6 L-5,-10 L-10,-6 Z', '#b0683c');
        line(c, 'M-8.6,-14 Q0,-11 8.8,-14', '#4e2e1a', 2.6);
        dot(c, 1.5, -12.4, 1.9, '#ffd24a');
        at(c, 2, -32, sway(p, 0.05), () => {
          ink(c, 'M5,-5 Q12,-16 21,-16 Q19,-5 9,2 Z', dark(skin, 0.14), { s: 2 });
          ink(c, 'M-10,-3 Q-10,-12 1,-12 Q13,-12 13,-1 Q13,9 3,9.5 Q-9,9.5 -10,-3 Z', skin);
          ink(c, 'M-4,-3 Q-15,-16 -27,-14 Q-21,-1 -8,4 Z', skin, { s: 2.2 });
          line(c, 'M-9,-2 Q-15,-9 -21,-10', '#5f8f2a', 1.8);
          ink(c, 'M1,4.4 Q7,8.6 12.4,4.2 L11,8 Q6,10 2,7.4 Z', '#5a1f28', { s: 0, l: 0, w: 1.6 });
          tooth(c, 4, 6.6, -2.4, 1.3);
          tooth(c, 9, 7, 3, 1.4);
          eye(c, 2.4, -3, 3.3, { color: '#ffe45c' });
          eye(c, 9.6, -3, 2.9, { color: '#ffe45c' });
          brow(c, -1.6, -8.4, 5, -6.6);
          brow(c, 8, -6.6, 13, -8.2);
          ink(c, ell(12.6, 1.2, 4.2, 3.2), light(skin, 0.1), { s: 1.4, l: 1, w: 2 });
        });
        arm(c, -4, -20, blow(p.atk, 0.6 + sway(p, 0.35)), 9, 4.8, skin, HELD.club);
      });
    },
  },

  orc: {
    box: [-40, -70, 54, 9],
    draw(c, p) {
      const skin = '#5f9a57';
      legs(c, p, { gap: 5, hip: 15, step: 7.5, lift: 5, w: 7.4, foot: 6.4, color: '#7b5434', shoe: '#40291d' });
      at(c, 0, bob(p, 2), lean(p), () => {
        arm(c, 9, -30, 0.95 - sway(p, 0.45), 12, 6.6, dark(skin, 0.18));
        ink(c, 'M-14,-34 Q0,-42 14,-34 L13,-12 Q0,-7 -13,-12 Z', skin, { s: 4 });
        ink(c, 'M-14,-21 L13.4,-21 L13,-11 Q0,-6 -13,-11 Z', '#7d4a2c', { s: 2 });
        line(c, 'M-10,-35 L9,-18', INK, 6.6);
        line(c, 'M-10,-35 L9,-18', '#a06a3e', 3.6);
        ink(c, box(-3, -20, 7, 7, 1.5), '#cfd6df', { s: 1.4, l: 0.6, w: 2 });
        at(c, 5, -43, sway(p, 0.04), () => {
          ink(c, 'M-4,-11 Q-14,-20 -9,-26 Q-3,-21 3,-24 Q3,-17 4,-11 Z', '#2f2430', { s: 1.6 });
          ink(c, 'M-6,-3 Q-15,-9 -18,-5 Q-15,1 -7,2 Z', skin, { s: 1.4 });
          ink(c, 'M-10,-3 Q-10,-13 1,-13 Q12,-13 12.4,-3 Q16,8 5,10 Q-9,10 -10,-3 Z', skin);
          line(c, 'M-1,6 Q6,3 13,5', INK, 1.8);
          tooth(c, 1.6, 6.2, 5.4, 1.9);
          tooth(c, 11, 6, 5, 1.8);
          eye(c, 3, -3.4, 2.6, { color: '#ffdf5e' });
          eye(c, 9.6, -3.4, 2.3, { color: '#ffdf5e' });
          brow(c, -2, -8, 6, -5.6, 3);
          brow(c, 8, -5.6, 13, -7.6, 3);
        });
        arm(c, -9, -31, blow(p.atk, 0.62 + sway(p, 0.32)), 13, 7.4, skin, HELD.axe);
        ink(c, 'M-19,-29 Q-20,-42 -7,-41 Q-1,-37 -3,-29 Q-11,-25 -19,-29 Z', '#9aa4b5', { s: 2.6 });
        tooth(c, -15, -38, 6, 2.4);
        tooth(c, -8, -40, 6, 2.4);
      });
    },
  },

  skeleton: {
    box: [-38, -60, 44, 8],
    draw(c, p) {
      const bone = '#f4ecd4';
      legs(c, p, { gap: 3.6, hip: 14, step: 6.5, lift: 5, w: 3.4, foot: 4.4, color: bone });
      at(c, 0, bob(p, 1.6), lean(p), () => {
        at(c, 11, -21, 0, () => {
          limb(c, -6, -5, 0, 0, 3.2, dark(bone, 0.18));
          ink(c, ell(3, 1, 8.4, 9.6), '#a8703f', { s: 2.4 });
          line(c, 'M-4,1L10,1M3,-7L3,9', '#6e4526', 1.8);
          ink(c, ell(3, 1, 2.8), '#c3ccd8', { s: 1, l: 0.6, w: 1.8 });
        });
        line(c, 'M0,-14L0,-26', INK, 6.4);
        line(c, 'M0,-14L0,-26', bone, 2.8);
        ink(c, 'M-6,-15 Q0,-19 6,-15 Q4,-10 0,-11.5 Q-4,-10 -6,-15 Z', bone, { s: 1.6 });
        ink(c, 'M-8,-27 Q0,-31 8,-27 Q9,-20 5,-18 Q0,-17 -5,-18 Q-9,-20 -8,-27 Z', '#4a3a4c', { s: 0, l: 0 });
        line(c, 'M-6.4,-26 Q0,-28.6 6.4,-26M-6.4,-22.6 Q0,-25 6.4,-22.6M-4.6,-19.6 Q0,-21.4 4.6,-19.6', bone, 2.2);
        at(c, 2, -37, sway(p, 0.07), () => {
          ink(c, 'M-4,4 L9,4 L8,10 Q2,12 -3,9.6 Z', bone, { s: 1.4, w: 2.2 });
          ink(c, 'M-10.5,-2 Q-11,-13 1,-13 Q13,-13 12.6,-1 Q12,5 8,5.6 L-5,5.6 Q-10,4 -10.5,-2 Z', bone);
          line(c, 'M-1,5L-1,9M2.6,5L2.6,10M6,5L6,9.6', INK, 1.3);
          dot(c, 1.6, -2, 3.8, INK, 4.2);
          dot(c, 9, -2, 3, INK, 3.8);
          dot(c, 2.2, -1.6, 1.4, '#6ff2ff');
          dot(c, 9.4, -1.6, 1.3, '#6ff2ff');
          dot(c, 6, 2.6, 1, INK, 1.4);
        });
        arm(c, -6, -25, blow(p.atk, 0.55 + sway(p, 0.35)), 10, 3.2, bone, HELD.sword);
      });
    },
  },

  // What is left of a skeleton while it thinks about getting up again.
  bones: {
    box: [-28, -30, 28, 8],
    still: true,
    draw(c) {
      const bone = '#f4ecd4';
      const stick = (x1, y1, x2, y2) => {
        limb(c, x1, y1, x2, y2, 3.2, bone);
        dot(c, x1, y1, 2.4, bone);
        dot(c, x2, y2, 2.4, bone);
      };
      ink(c, ell(12, -5, 8.4, 5.6), '#a8703f', { s: 1.6 });
      stick(-17, -3, 2, -5);
      stick(-8, -8, 14, -2);
      ink(c, 'M-12,-8 Q-13,-20 -2,-20 Q9,-20 8.6,-9 Q8,-4 4,-3.4 L-7,-3.4 Q-11.6,-4 -12,-8 Z', bone);
      dot(c, -4, -10, 3.4, INK, 3.8);
      dot(c, 3.6, -10, 2.8, INK, 3.4);
      dot(c, 0.4, -5.8, 0.9, INK, 1.3);
    },
  },

  wolf: {
    box: [-42, -48, 46, 8],
    draw(c, p) {
      const fur = '#7f8ea8';
      const run = p.walk === null ? 0 : Math.sin(p.walk * TAU);
      paws(c, p, [[-11, 0.52, true], [13, 0.12, true]], { hip: 13, step: 10, lift: 6, w: 4.8, color: fur });
      at(c, 0, -Math.abs(run) * 2.4, run * 0.07 + lean(p, 0.18), () => {
        ink(c, 'M-15,-21 Q-26,-31 -37,-24 Q-31,-16 -15,-14 Z', fur, { s: 2.4 });
        ink(c, 'M-37,-24 Q-31,-29 -27,-27 Q-30,-22 -31,-19 Z', '#e9eef7', { s: 0, l: 0, w: 1.8 });
        ink(c, 'M-18,-18 Q-17,-28 -4,-26 Q10,-30 19,-24 Q22,-14 14,-10 Q2,-9 -8,-10 Q-18,-10 -18,-18 Z', fur, { s: 4 });
        ink(c, 'M8,-27 Q20,-32 23,-22 Q22,-12 14,-9 Q14,-14 10,-14 Q12,-19 7,-20 Q11,-23 8,-27 Z', '#dbe3f0', { s: 2 });
        const bite = p.atk >= 0 ? Math.sin(p.atk * Math.PI) * 0.5 : 0.08;
        at(c, 22, -28, -run * 0.05, () => {
          ink(c, 'M2,-7 L6,-18 L10,-6 Z', dark(fur, 0.2), { s: 1.2 });
          at(c, 5, 3, bite, () => ink(c, 'M-5,-1 L13,0 Q14,3 11,4 L-3,5 Z', dark(fur, 0.12), { s: 1, l: 0, w: 2 }));
          ink(c, 'M-9,-2 Q-8,-12 2,-11 Q9,-10 12,-4 L20,-2 Q22,2 18,4 L4,5 Q-8,7 -9,-2 Z', fur);
          ink(c, 'M-6,-8 L-6,-20 L3,-10 Z', fur, { s: 1.6 });
          tooth(c, 13, 3.6, -3.6, 1.4);
          tooth(c, 9, 4, -3, 1.2);
          dot(c, 19.4, -1, 2.2, INK, 1.8);
          eye(c, 5, -4, 2.3, { color: '#ffd23e' });
          brow(c, 1, -8, 8.4, -5.8, 2.2);
        });
      });
      paws(c, p, [[-14, 0.4, false], [9, 0, false]], { hip: 13, step: 10, lift: 6, w: 5.2, color: fur });
    },
  },

  // Runs with a lit bomb over its head, so the player can see the bang coming.
  imp: {
    box: [-36, -78, 36, 8],
    draw(c, p) {
      const skin = '#f0563a';
      legs(c, p, { gap: 3.4, hip: 12, step: 8, lift: 6, w: 4.6, foot: 4.6, color: skin, shoe: '#7c1f22' });
      at(c, 0, bob(p, 2.4), lean(p, 0.25) + (p.walk === null ? 0 : 0.08), () => {
        line(c, 'M-6,-13 Q-18,-8 -21,-20 Q-22,-27 -28,-26', INK, 6);
        line(c, 'M-6,-13 Q-18,-8 -21,-20 Q-22,-27 -28,-26', skin, 2.8);
        ink(c, 'M-26,-32 L-35,-25 L-26,-21 Z', '#7c1f22', { s: 1, l: 0.6, w: 2 });
        ink(c, 'M-5,-22 Q-15,-36 -25,-32 Q-20,-27 -21,-21 Q-15,-23 -12,-17 Z', '#a52b2b', { s: 1.6 });
        limb(c, 6, -22, 9, -42 - sway(p, 1.5), 4, dark(skin, 0.16));
        ink(c, 'M-8,-23 Q0,-27 8,-23 Q10,-12 0,-9 Q-10,-12 -8,-23 Z', skin, { s: 3 });
        ink(c, 'M-4,-20 Q1,-22 6,-20 Q7,-13 1,-11.6 Q-4,-13 -4,-20 Z', '#ffb35c', { s: 0, l: 0, w: 0 });
        at(c, 2, -31, sway(p, 0.05), () => {
          ink(c, 'M-7,-7 Q-15,-13 -13,-22 Q-6,-18 -1,-9 Z', '#fff0c9', { s: 1.4, w: 2.2 });
          ink(c, 'M5,-9 Q9,-18 17,-19 Q17,-10 11,-5 Z', '#fff0c9', { s: 1.4, w: 2.2 });
          ink(c, 'M-11,-1 Q-12,-11 1,-11 Q13,-11 13,-1 Q13,8 2,9 Q-10,9 -11,-1 Z', skin);
          ink(c, 'M-2,3 Q6,6 12,2 Q11,8 5,8.6 Q-1,8 -2,3 Z', '#5e0f1c', { s: 0, l: 0, w: 1.6 });
          line(c, 'M0,4 L2.4,6 L4.6,4.6 L7,6.4 L9.4,4', '#fffbe8', 1.5);
          eye(c, 1.6, -3, 3.2, { color: '#fff27a', size: 0.36 });
          eye(c, 9, -3, 2.8, { color: '#fff27a', size: 0.36 });
          brow(c, -3, -8, 4, -6, 2.4);
          brow(c, 7, -6, 12.6, -8, 2.4);
        });
        at(c, 2, -56 - sway(p, 1.5), sway(p, 0.12), () => {
          ink(c, 'M2,-10 L8,-12 L10,-8 L4,-6 Z', '#6c7690', { s: 0.8, l: 0, w: 2 });
          ink(c, ell(0, 0, 11), '#39384c', { s: 3.4, l: 2.4 });
          dot(c, -4, -5, 2.6, 'rgba(255,255,255,.75)', 1.8);
          line(c, 'M8,-11 Q13,-17 18,-14', '#e9d2a0', 2.4);
          glow(c, 18, -14, 9, '#ffcf4a');
          dot(c, 18, -14, 2.6, '#fff7c4');
        });
        limb(c, -5, -22, -7, -44 - sway(p, 1.5), 4.4, skin);
        ink(c, ell(-7, -46 - sway(p, 1.5), 3.2), skin, { s: 1, l: 0.6, w: 2 });
      });
    },
  },

  ogre: {
    box: [-62, -104, 78, 10],
    draw(c, p) {
      const skin = '#eaa55e';
      legs(c, p, { gap: 10, hip: 22, step: 9, lift: 6, w: 12.5, foot: 10, color: skin });
      at(c, 0, bob(p, 2.6), lean(p, 0.12), () => {
        arm(c, 20, -54, 1.05 - sway(p, 0.3), 22, 11, dark(skin, 0.16));
        ink(c, 'M-24,-56 Q-4,-74 20,-57 Q34,-42 29,-24 Q14,-10 -8,-12 Q-30,-14 -31,-32 Q-32,-46 -24,-56 Z', skin, { s: 6, l: 2.6, w: 3 });
        ink(c, 'M-30,-26 Q0,-14 29.6,-26 L31,-14 L22,-16 L16,-6 L7,-13 L0,-3 L-8,-13 L-17,-6 L-22,-16 L-30,-12 Z', '#8a5a38', { s: 3 });
        dot(c, -16, -17, 2.4, '#5f3b22', 1.8);
        dot(c, 2, -12, 2.4, '#5f3b22', 1.8);
        dot(c, 18, -16, 2.4, '#5f3b22', 1.8);
        dot(c, 8, -31, 1.8, '#a4632f');
        line(c, 'M-22,-56 Q0,-52 22,-24', INK, 8);
        line(c, 'M-22,-56 Q0,-52 22,-24', '#6b4027', 4.8);
        at(c, 13, -70, sway(p, 0.04), () => {
          line(c, 'M-2,-12Q-6,-20 -12,-20M0,-13Q0,-21 -3,-25M2,-12Q6,-19 5,-23', INK, 2.6);
          ink(c, 'M-10,-2 Q-19,-7 -20,0 Q-17,6 -9,5 Z', skin, { s: 1.6 });
          ink(c, 'M-12,-2 Q-12,-14 2,-14 Q15,-14 15,-3 Q20,11 6,14 Q-12,14 -12,-2 Z', skin, { s: 4 });
          line(c, 'M-4,7 Q6,3 17,6', INK, 2.4);
          tooth(c, 1, 7, 6.6, 2.6);
          tooth(c, 12, 6.6, 6, 2.4);
          eye(c, 3.4, -4, 2.8);
          eye(c, 10.8, -4, 2.6);
          brow(c, -2, -9, 13.6, -8, 3.6);
          ink(c, ell(8.6, 1.4, 4.4, 3.4), light(skin, 0.12), { s: 1.4, l: 1, w: 2 });
        });
        arm(c, -20, -52, blow(p.atk, 1.3 + sway(p, 0.18), -2.2, 0.85), 23, 13, skin, HELD.trunk, -1.05);
      });
    },
  },

  knight: {
    box: [-46, -78, 66, 9],
    draw(c, p) {
      const steel = '#4e5777';
      ink(c, new Path2D(`M-6,-38 Q-24,-24 ${-25 + sway(p, 3)},-4 Q-14,${-7 + sway(p, 2)} -2,-6 L6,-36 Z`), '#a3283d', { s: 3 });
      legs(c, p, { gap: 5, hip: 17, step: 7, lift: 4.5, w: 7.6, foot: 6.6, color: steel, shoe: '#363d57' });
      at(c, 0, bob(p, 1.6), lean(p), () => {
        arm(c, 9, -33, 0.9 - sway(p, 0.3), 12, 6.6, dark(steel, 0.2));
        ink(c, 'M-13,-38 Q0,-43 13,-38 L11,-17 L-11,-17 Z', steel, { s: 4 });
        ink(c, 'M-12,-19 L12,-19 L13,-10 L5,-12 L0,-8 L-5,-12 L-13,-9 Z', '#3b4260', { s: 2 });
        line(c, 'M0,-40L0,-20M-11,-33Q0,-28 11,-33', '#e0a93a', 1.8);
        at(c, 3, -48, sway(p, 0.03), () => {
          ink(c, 'M-2,-13 Q-8,-28 -26,-21 Q-31,-10 -25,-3 Q-20,-14 -8,-9 Z', '#e8413a', { s: 2.6 });
          ink(c, 'M-11,3 L-11,-5 Q-10,-16 1,-16 Q12,-16 13,-5 L14,3 L7,11 L-6,10 Z', steel, { s: 3.4 });
          ink(c, 'M-3,-5 L14,-6 L14,0 L-3,0 Z', '#1b1420', { s: 0, l: 0, w: 1.6 });
          dot(c, 3, -2.6, 2.4, '#ff5a3c', 1.6);
          dot(c, 10, -2.8, 2.2, '#ff5a3c', 1.5);
          line(c, 'M4,3L4,8M8,3L8,7.6', INK, 1.4);
          line(c, 'M1,-15L3,-7', '#e0a93a', 2);
        });
        arm(c, -9, -33, blow(p.atk, 0.85 + sway(p, 0.15), -2.3, 0.8), 13, 7.4, steel, HELD.greatsword, -1.15);
        ink(c, 'M-20,-31 Q-20,-44 -8,-43 Q-1,-40 -2,-31 Q-11,-27 -20,-31 Z', '#5f698c', { s: 3 });
        tooth(c, -16, -40, 8, 2.6);
        line(c, 'M-18,-32 Q-11,-29 -3,-32', '#e0a93a', 1.8);
      });
    },
  },

  troll: {
    box: [-52, -86, 62, 10],
    draw(c, p) {
      const fur = '#eef6fc';
      const skin = '#62a9dc';
      legs(c, p, { gap: 8, hip: 18, step: 8, lift: 6, w: 11, foot: 9, color: fur, shoe: skin });
      at(c, 0, bob(p, 2.4), lean(p, 0.16), () => {
        arm(c, 16, -46, 1.15 - sway(p, 0.4), 27, 9.5, dark(skin, 0.18));
        ink(c, 'M-20,-58 L-14,-66 L-8,-62 L0,-69 L8,-63 L16,-63 Q28,-50 24,-32 L20,-28 L21,-20 L14,-18 L11,-11 L3,-14 L-4,-9 L-10,-14 L-18,-12 L-19,-20 L-26,-24 L-23,-32 L-29,-40 L-23,-46 Z', fur, { s: 6, l: 0, shade: '#a9c9e2', w: 3 });
        line(c, 'M-10,-34L-6,-28M4,-26L8,-20M-14,-24L-11,-19', '#a9c9e2', 2.4);
        at(c, 14, -56, sway(p, 0.05), () => {
          ink(c, 'M-8,-8 L-16,-20 L-6,-16 L-2,-27 L4,-16 L12,-22 L10,-8 Z', '#2f78c4', { s: 2.4 });
          ink(c, 'M-10,-1 Q-21,-6 -23,2 Q-17,8 -9,6 Z', skin, { s: 1.6 });
          ink(c, 'M-12,-1 Q-12,-13 2,-13 Q15,-13 15,-2 Q17,11 4,13 Q-12,12 -12,-1 Z', skin, { s: 4 });
          line(c, 'M-3,8 Q6,5 13,8', INK, 2);
          tooth(c, 0, 8, 7.4, 2.4);
          tooth(c, 11, 8, 7, 2.2);
          eye(c, 2.4, -3.4, 3);
          eye(c, 10.8, -3.4, 2.7);
          brow(c, -3, -8.6, 6, -6.6, 3);
          brow(c, 9, -6.6, 15, -8.6, 3);
          ink(c, 'M5,-2 Q16,-3 17,4 Q14,9 9,6 Q5,4 5,-2 Z', light(skin, 0.18), { s: 1.6, l: 1, w: 2.2 });
        });
        arm(c, -17, -46, blow(p.atk, 1.2 + sway(p, 0.35), -2.1, 0.5), 27, 10.5, skin);
        ink(c, 'M-28,-38 L-26,-50 L-20,-58 L-10,-56 L-6,-46 L-10,-37 L-15,-40 L-19,-35 L-23,-40 Z', fur, { s: 3, l: 0, shade: '#a9c9e2' });
      });
    },
  },

  slime: {
    box: [-40, -52, 40, 9],
    draw: (c, p) => slime(c, p, 25, {
      inside(h, k) {
        dot(c, -5, -8 + k, 2.6, 'rgba(255,255,255,.35)');
        dot(c, -14, -14, 1.8, 'rgba(255,255,255,.35)');
        dot(c, 9, -7, 1.6, 'rgba(255,255,255,.3)');
      },
    }),
  },
  slimeMid: { box: [-30, -40, 30, 8], draw: (c, p) => slime(c, p, 18) },
  slimeSmall: { box: [-24, -32, 24, 7], draw: (c, p) => slime(c, p, 13) },

  spider: {
    box: [-54, -56, 52, 9],
    draw(c, p) {
      const body = '#6d48a6';
      const l = '#4a2f78';
      [[8, 24, 0.1], [2, 15, 0.6], [-6, -20, 0.35], [-10, -30, 0.85]].forEach(([x, r, s]) => spiderLeg(c, x, -20, r, 14, p, s, true, 3.4, l));
      [[10, 32, 0.55], [6, 22, 0.05], [-8, -28, 0.8], [-12, -38, 0.3]].forEach(([x, r, s]) => spiderLeg(c, x, -17, r, 15, p, s, false, 4, l));
      at(c, 0, bob(p, 1.4), lean(p, 0.2), () => {
        ink(c, ell(-15, -23, 19, 16), body, { s: 5, l: 2.4, w: 3 });
        ink(c, 'M-18,-20 Q-27,-27 -20,-32 Q-16,-32 -15,-28 Q-13,-32 -9,-31 Q-3,-26 -15,-16 Z', '#ff7fb4', { s: 1.4, l: 1, w: 2 });
        dot(c, -27, -28, 2, '#8f6bd0');
        dot(c, -25, -17, 1.6, '#8f6bd0');
        at(c, 11, -20, 0, () => {
          ink(c, 'M4,6 Q3,13 8,14 Q9,10 9,6 Z', '#fff0c9', { s: 0.8, l: 0, w: 2 });
          ink(c, 'M10,5 Q12,12 16,11 Q15,7 14,3 Z', '#fff0c9', { s: 0.8, l: 0, w: 2 });
          ink(c, ell(3, -1, 13, 11), body, { s: 3.6 });
          eye(c, 3, -2, 3.8, { color: '#ffe45c', size: 0.44 });
          eye(c, 11, -2, 3.4, { color: '#ffe45c', size: 0.44 });
          dot(c, 5, -8.4, 1.5, '#ffe45c');
          dot(c, 10.4, -7.8, 1.3, '#ffe45c');
          // mother of the year deserves a bow
          ink(c, 'M-3,-12 L-13,-18 L-12,-7 Z', '#ff5c72', { s: 1.4, l: 1, w: 2.2 });
          ink(c, 'M-3,-12 L6,-20 L6,-9 Z', '#ff5c72', { s: 1.4, l: 1, w: 2.2 });
          ink(c, ell(-3, -12.4, 2.8), '#ff8d9c', { s: 0.8, l: 0, w: 2 });
        });
      });
    },
  },

  spiderling: {
    box: [-26, -28, 26, 7],
    draw(c, p) {
      const l = '#4a2f78';
      [[4, 9, 0.1], [-3, -9, 0.6], [4, 15, 0.5], [2, 12, 0], [-3, -13, 0.3], [-6, -17, 0.8]].forEach(([x, r, s], i) => spiderLeg(c, x, -9, r, 8, p, s, i < 2, 2.2, l));
      at(c, 0, bob(p, 1), lean(p, 0.2), () => {
        ink(c, ell(-6, -10, 8, 7), '#7d56ba', { s: 2.2, l: 1.4, w: 2.2 });
        ink(c, ell(5, -9, 6.4, 5.8), '#7d56ba', { s: 1.8, l: 1.2, w: 2.2 });
        eye(c, 5, -9.6, 2.1, { color: '#ffe45c' });
        eye(c, 9.6, -9.6, 1.8, { color: '#ffe45c' });
      });
    },
  },

  bat: {
    box: [-42, -48, 42, 14], air: true,
    draw(c, p) {
      const body = '#8a5bc7';
      const f = Math.cos((p.walk ?? 0) * TAU);
      at(c, 0, f * 3, 0, () => {
        for (const d of [-1, 1]) {
          ink(c, wing(d, f, 33, 26), d > 0 ? '#5a3592' : '#6a3fa8', { s: 2.4 });
          line(c, new Path2D(`M${6 * d},-14 L${27 * d},${-15 - 13 * f}M${6 * d},-13 L${17 * d},${-7 - 4 * f}`), 'rgba(43,26,28,.45)', 1.6);
        }
        ink(c, 'M-9,-22 L-10,-35 L-1,-25 Z', body, { s: 1.4 });
        ink(c, 'M9,-22 L11,-35 L2,-25 Z', body, { s: 1.4 });
        ink(c, ell(0, -14, 12, 12), body, { s: 3.6 });
        eye(c, -1.4, -16, 3.3, { color: '#ffe45c' });
        eye(c, 6.6, -16, 3, { color: '#ffe45c' });
        ink(c, 'M-2,-9 Q3,-6 8.4,-9 Q7,-4.4 3,-4.4 Q-1,-4.4 -2,-9 Z', '#4b0f2c', { s: 0, l: 0, w: 1.6 });
        tooth(c, 0.4, -8.6, -3.4, 1.2);
        tooth(c, 6, -8.6, -3.4, 1.2);
        dot(c, -4, -1.6, 1.8, INK);
        dot(c, 4, -1.6, 1.8, INK);
      });
    },
  },

  gargoyle: {
    box: [-54, -62, 54, 16], air: true,
    draw(c, p) {
      const stone = '#9aa5bd';
      const f = Math.cos((p.walk ?? 0) * TAU);
      at(c, 0, f * 3.4, 0, () => {
        for (const d of [-1, 1]) {
          ink(c, wing(d, f * 0.9, 43, 38), d > 0 ? '#66708a' : '#77829d', { s: 3 });
          line(c, new Path2D(`M${7 * d},-20 L${35 * d},${-22 - 15 * f}M${7 * d},-19 L${23 * d},${-9 - 5 * f}`), 'rgba(43,26,28,.45)', 1.8);
        }
        limb(c, 5, -4, 9, 6, 5.4, dark(stone, 0.2));
        limb(c, -5, -4, -3, 8, 6, stone);
        line(c, 'M-6,8L-7,12M-3,9L-3,13M0,8L1,12M7,7L6,11M10,7L11,11', INK, 2.2);
        ink(c, 'M-11,-22 Q0,-28 11,-22 Q13,-6 0,-1 Q-13,-6 -11,-22 Z', stone, { s: 4 });
        line(c, 'M-5,-12L-2,-9L-4,-5M6,-16L4,-13', '#5b647c', 1.6);
        arm(c, 9, -19, 1.1, 10, 5, dark(stone, 0.16));
        at(c, 3, -31, 0, () => {
          ink(c, 'M-7,-6 Q-14,-12 -11,-22 Q-4,-17 -1,-9 Z', '#66708a', { s: 1.4 });
          ink(c, 'M5,-9 Q8,-18 16,-19 Q16,-10 11,-5 Z', '#66708a', { s: 1.4 });
          ink(c, 'M-11,-2 Q-11,-12 1,-12 Q13,-12 14,-2 Q16,8 5,10 Q-10,10 -11,-2 Z', stone);
          glow(c, 2.6, -2.6, 7, '#ff9d3c');
          glow(c, 10, -2.6, 6, '#ff9d3c');
          dot(c, 2.6, -2.6, 2.8, '#fff0a8', 2.2);
          dot(c, 10, -2.6, 2.5, '#fff0a8', 2);
          brow(c, -2, -7.4, 5.4, -5, 2.8);
          brow(c, 8, -5, 13.4, -7.4, 2.8);
          line(c, 'M-1,5 Q6,2.6 12.6,5', INK, 2);
          tooth(c, 1.6, 5, 4.4, 1.6);
          tooth(c, 10.4, 4.8, 4.2, 1.5);
        });
        arm(c, -8, -19, 1 + f * 0.12, 11, 5.6, stone);
      });
    },
  },

  shaman: {
    box: [-40, -82, 46, 9], cast: true,
    draw(c, p) {
      const skin = '#58b89a';
      const up = p.cast >= 0 ? Math.sin(p.cast * Math.PI) : 0;
      legs(c, p, { gap: 3.6, hip: 11, step: 6, lift: 4.4, w: 5, foot: 5, color: skin, shoe: '#6d4528' });
      at(c, 0, bob(p, 1.6), lean(p), () => {
        const hit = blow(p.atk, 0, -0.5, 1.25);
        at(c, 20 + hit * 5, -20 - up * 9, hit + sway(p, 0.06), () => {
          ink(c, 'M-1.7,19 L1.7,19 L1.7,-24 L-1.7,-24 Z', '#7b4f2e', { s: 0.9, l: 0, w: 2.2 });
          glow(c, 0, -31, 13 + up * 14, '#7dffb0');
          line(c, 'M-5,-23 Q-8,-29 -6,-33M5,-23 Q8,-29 6,-33', INK, 2.6);
          ink(c, ell(0, -31, 5.6 + up * 2), '#5fe38f', { s: 1.8, l: 1.6, w: 2.2 });
          dot(c, -2, -33, 1.6, '#eafff0');
        });
        limb(c, 6, -27, 19 + hit * 5, -20 - up * 9, 4.8, dark(skin, 0.14));
        ink(c, 'M-10,-30 Q0,-35 10,-30 L14,-7 L8,-10 L4,-5 L-1,-9 L-6,-4 L-10,-9 L-14,-5 Z', '#c98a4b', { s: 3.4 });
        line(c, 'M-11,-19 Q0,-15 11.6,-19', '#2f8f86', 3);
        ink(c, ell(1, -26, 2.6), '#fffbe8', { s: 0.6, l: 0, w: 1.6 });
        ink(c, ell(-5, -27, 2.2), '#fffbe8', { s: 0.6, l: 0, w: 1.6 });
        ink(c, ell(7, -27, 2.2), '#fffbe8', { s: 0.6, l: 0, w: 1.6 });
        at(c, 2, -40, sway(p, 0.05), () => {
          [['#e8413a', -1.15], ['#ffb938', -0.72], ['#39b8c9', -0.28], ['#ffb938', 0.16], ['#e8413a', 0.6]].forEach(([col, a]) => {
            at(c, 0, -6, a, () => ink(c, 'M-3,-2 Q-6,-16 0,-25 Q6,-16 3,-2 Z', col, { s: 1.4, l: 1, w: 2.2 }));
          });
          ink(c, 'M-11,-7 Q1,-13 13,-7 L10,8 Q2,14 -7,8 Z', '#f6ecd0', { s: 3.2 });
          line(c, 'M-8,-6 L-3,-3M12,-6 L7,-3', '#e8413a', 2.4);
          line(c, 'M2,-10 L2,-6', '#39b8c9', 2.6);
          dot(c, -2, 0, 3.2, INK, 3);
          dot(c, 7, 0, 3, INK, 3);
          dot(c, -1.4, 0.2, 1.4, '#8dffb0');
          dot(c, 7.4, 0.2, 1.4, '#8dffb0');
          line(c, 'M-3,7L7,7M-0.4,5.6L-0.4,8.6M2.4,5.6L2.4,8.6M5,5.6L5,8.6', INK, 1.4);
        });
        arm(c, -8, -26, 1.5 + sway(p, 0.4) - up * 3.4, 11, 5, skin);
      });
    },
  },

  necro: {
    box: [-44, -92, 50, 9], cast: true,
    draw(c, p) {
      const robe = '#4b3672';
      const up = p.cast >= 0 ? Math.sin(p.cast * Math.PI) : 0;
      const s = sway(p, 2.4);
      at(c, 0, bob(p, 1.2), lean(p, 0.1), () => {
        const hit = blow(p.atk, 0, -0.5, 1.2);
        at(c, 20 + hit * 5, -26 - up * 9, hit + sway(p, 0.05), () => {
          ink(c, 'M-1.8,25 L1.8,25 L1.8,-26 L-1.8,-26 Z', '#5d4632', { s: 0.9, l: 0, w: 2.2 });
          glow(c, 0, -35, 15 + up * 15, '#9dff5c');
          ink(c, 'M-5.5,-25 Q-12,-35 -2,-49 Q-2,-41 4,-44 Q12,-34 5.5,-25 Z', '#9dff5c', { s: 1.6, l: 2, w: 2.2, shade: '#3fb04a' });
          dot(c, 0, -32, 3, '#f2ffe0');
        });
        limb(c, 9, -35, 19 + hit * 5, -26 - up * 9, 5.8, dark(robe, 0.2));
        ink(c, new Path2D(`M-12,-40 Q0,-46 12,-40 L${17 + s},-2 L${10 + s},-6 L${4 + s},0 L${-3 + s},-5 L${-10 + s},1 L${-18 + s},-3 Z`), robe, { s: 5, l: 2 });
        line(c, new Path2D(`M2,-40 L${3 + s * 0.6},-6`), '#2f2150', 2.2);
        line(c, 'M-12,-24 Q0,-20 13,-24', '#9dff5c', 2.4);
        ink(c, 'M-15,-34 Q-15,-44 0,-45 Q15,-44 15,-34 Q6,-30 0,-32 Q-7,-30 -15,-34 Z', dark(robe, 0.2), { s: 2 });
        at(c, 2, -50, sway(p, 0.04), () => {
          ink(c, 'M-13,8 Q-18,-10 -6,-18 Q-4,-26 -16,-27 Q3,-31 10,-17 Q17,-8 13,8 Q2,13 -13,8 Z', robe, { s: 3.6 });
          ink(c, 'M-7,4 Q-9,-10 3,-11 Q13,-10 12,3 Q3,8 -7,4 Z', '#1c1230', { s: 0, l: 0, w: 1.6 });
          ink(c, 'M-4,-3 Q-4,-9 3,-9 Q10,-9 10.4,-2 Q10,3 7.6,3.6 L7,7 L0,7 L-0.6,3.6 Q-4,2 -4,-3 Z', '#efe6cd', { s: 1.8, l: 1, w: 1.8 });
          dot(c, 0.6, -2.4, 2.4, '#1c1230', 2.6);
          dot(c, 7, -2.4, 2.1, '#1c1230', 2.5);
          dot(c, 0.8, -2.2, 1.2, '#b7ff6a');
          dot(c, 7.2, -2.2, 1.1, '#b7ff6a');
          line(c, 'M2,4.6L2,7M4.8,4.6L4.8,7', INK, 1.1);
        });
        arm(c, -10, -34, 1.3 + sway(p, 0.18) - up * 3.2, 13, 6.2, robe, () => {
          if (up > 0.1) {
            glow(c, 5, 0, 8 + up * 9, '#9dff5c');
            dot(c, 5, 0, 2 + up * 3, '#d9ffb0');
          }
        }, 0);
      });
    },
  },

  ghost: {
    box: [-40, -68, 44, 9],
    draw(c, p) {
      const t = (p.walk ?? 0) * TAU;
      const w1 = Math.sin(t) * 2.4;
      const w2 = Math.sin(t + 2) * 2.4;
      at(c, 0, -5 + Math.sin(t) * 2, 0, () => {
        glow(c, 0, -28, 34, '#9fd8ff');
        at(c, 17, -24 + w2 * 0.5, w1 * 0.05, () => {
          limb(c, -7, -4, 0, 0, 6, '#c3def5');
          glow(c, 3, 13, 17, '#ffd97a');
          line(c, 'M3,1L3,6', INK, 2.4);
          ink(c, box(-2.4, 6, 11, 13, 2.5), '#ffe08a', { s: 2, l: 1.4, w: 2.4 });
          line(c, 'M-2.4,10L8.6,10M3,6L3,19', '#7a5a2a', 1.6);
        });
        const g = c.createLinearGradient(0, -56, 0, 0);
        g.addColorStop(0, '#f4fbff');
        g.addColorStop(0.6, '#cfe8fb');
        g.addColorStop(1, '#9fc6ea');
        ink(c, new Path2D(`M-15,-26 Q-16,-55 2,-55 Q19,-55 17,-26 Q17,-14 ${12 + w1},-2 Q${8 + w2},-10 ${4 + w1},-4 Q${0 + w2},4 ${-4 + w1},-4 Q${-9 + w2},-10 ${-14 + w1},0 Q-17,-12 -15,-26 Z`), g, { s: 5, l: 2.6, shade: 'rgba(70,110,170,.4)', lit: '#ffffff', w: 2.8 });
        dot(c, 1.6, -37, 3.8, '#25304e', 5.4);
        dot(c, 10.4, -37, 3.4, '#25304e', 5);
        dot(c, 0.6, -39, 1.2, '#ffffff');
        dot(c, 9.6, -39, 1.1, '#ffffff');
        dot(c, 6, -27.6, 3, '#25304e', 3.8 + w2 * 0.4);
        dot(c, -4, -30, 2.6, 'rgba(255,140,170,.5)', 1.6);
        limb(c, -9, -28, -16, -22 + w1, 6.4, '#dceefb');
      });
    },
  },

  goblinKing: {
    box: [-72, -126, 92, 12], cast: true,
    draw(c, p) {
      const skin = '#86c63e';
      const up = p.cast >= 0 ? Math.sin(p.cast * Math.PI) : 0;
      const s = sway(p, 4);
      ink(c, new Path2D(`M-18,-80 Q${-52 + s},-44 ${-50 + s},-6 Q${-34 + s},-14 ${-20 + s},-6 Q-6,-14 6,-8 L22,-78 Z`), '#d8364a', { s: 6, l: 2.4, w: 3 });
      legs(c, p, { gap: 13, hip: 22, step: 9, lift: 6, w: 14, foot: 12, color: '#7446ad', shoe: '#5a3520' });
      at(c, 0, bob(p, 2.6), lean(p, 0.1), () => {
        arm(c, 26, -62, 0.7 - up * 2.1 - sway(p, 0.2), 20, 10, dark(skin, 0.15), () => {
          ink(c, 'M-4,-3 Q10,-5 24,-15 Q30,-4 26,8 Q12,3 -4,3 Z', '#fff0c9', { s: 2.6, l: 1.4, w: 2.8 });
          line(c, 'M6,-3.6L7,3.4M15,-8L17,5', '#e0a93a', 3);
          dot(c, 26, -3, 3.4, '#5a3520', 9);
        }, -0.5 + up * 0.7);
        ink(c, ell(2, -44, 35, 33), skin, { s: 8, l: 3, w: 3.4 });
        ink(c, 'M-32,-36 Q2,-22 36.4,-37 Q34,-12 2,-10.6 Q-30,-12 -32,-36 Z', '#7446ad', { s: 5, l: 0, w: 3 });
        line(c, 'M-32,-36 Q2,-22 36.4,-37', INK, 8.4);
        line(c, 'M-32,-36 Q2,-22 36.4,-37', '#ffc93c', 4.6);
        ink(c, box(1, -36, 13, 12, 3), '#ffdc5e', { s: 2.4, l: 1.4, w: 2.6 });
        dot(c, 7.6, -30, 3, '#e8413a');
        dot(c, 12, -48, 2.2, '#5f8f2a');
        ink(c, 'M-30,-66 Q-34,-76 -22,-78 Q-10,-88 4,-82 Q20,-88 28,-78 Q38,-74 32,-65 Q24,-58 14,-64 Q2,-58 -8,-64 Q-20,-58 -30,-66 Z', '#fff6e4', { s: 4, l: 0, w: 3 });
        dot(c, -20, -69, 1.9, INK, 2.8);
        dot(c, -4, -74, 1.9, INK, 2.8);
        dot(c, 22, -72, 1.9, INK, 2.8);
        at(c, 8, -88, sway(p, 0.04), () => {
          ink(c, 'M14,-3 Q30,-20 42,-15 Q36,2 18,8 Z', dark(skin, 0.14), { s: 3 });
          ink(c, 'M-21,0 Q-21,-17 2,-17 Q25,-17 25,0 Q26,17 3,18 Q-22,17 -21,0 Z', skin, { s: 5, l: 2.4, w: 3 });
          ink(c, 'M-14,-3 Q-34,-22 -52,-15 Q-42,4 -18,9 Z', skin, { s: 3, l: 2, w: 3 });
          line(c, 'M-20,-1 Q-31,-10 -41,-11', '#5f8f2a', 2.6);
          ink(c, ell(-40, -4, 4.4, 5), 'rgba(0,0,0,0)', { s: 0, l: 0, w: 2.6, ink: '#ffc93c' });
          ink(c, 'M-4,6 Q10,15 23,5 Q21,15 9,16 Q-2,15 -4,6 Z', '#5e1020', { s: 0, l: 0, w: 2.2 });
          tooth(c, 1, 9.6, -4.4, 2);
          tooth(c, 8, 14.6, 4.4, 2);
          ink(c, 'M14,10 L16,5.6 L18.4,9.6 Z', '#ffc93c', { s: 0, l: 0, w: 1.4 });
          eye(c, 3, -4, 4.4, { color: '#ffe45c' });
          eye(c, 16.4, -4, 4, { color: '#ffe45c' });
          brow(c, -5, -11, 7, -8, 4);
          brow(c, 13, -8, 23, -11, 4);
          ink(c, ell(13, 3, 7.4, 5.6), light(skin, 0.12), { s: 2.4, l: 1.6, w: 2.6 });
          at(c, 0, -15, -0.12, () => {
            ink(c, 'M-15,2 L-20,-18 L-9,-8 L0,-23 L9,-8 L20,-18 L16,2 Q0,7 -15,2 Z', '#ffd24a', { s: 4, l: 2, w: 3 });
            dot(c, 0, -5, 3, '#e8413a');
            dot(c, -9, -3.6, 2.2, '#39b8c9');
            dot(c, 9, -3.6, 2.2, '#39b8c9');
            dot(c, -20, -18, 2.6, '#fff2a8');
            dot(c, 0, -23, 2.8, '#fff2a8');
            dot(c, 20, -18, 2.6, '#fff2a8');
          });
        });
        arm(c, -26, -60, blow(p.atk, 1.2 + sway(p, 0.18), -2.2, 0.8), 21, 12, skin, HELD.mace, -1.1);
      });
    },
  },

  slimeKing: {
    box: [-68, -116, 68, 14],
    draw(c, p) {
      const h = slime(c, p, 46, {
        angry: true,
        // swallowed courtiers
        inside(top, k) {
          c.save();
          c.globalAlpha = 0.5;
          at(c, -27, -22 + k * 2, -0.5, () => {
            ink(c, 'M-8,-1 Q-8,-10 1,-10 Q10,-10 10,-1 Q9,4 6,4.4 L-4,4.4 Q-8,3 -8,-1 Z', '#fff6e4', { s: 0, l: 0, w: 2 });
            dot(c, -1, -2, 2.6, INK, 3);
            dot(c, 5.6, -2, 2.2, INK, 2.8);
          });
          at(c, -6, -8 - k * 2, 0.35, () => HELD.sword(c));
          at(c, 32, -14 + k * 1.6, 0.4, () => ink(c, 'M-8,5 L-8,-2 Q-7,-10 1,-10 Q9,-10 9,-2 L9,5 Z', '#8d97ad', { s: 0, l: 0, w: 2 }));
          c.restore();
          dot(c, -38, -34, 3.4, 'rgba(255,255,255,.35)');
          dot(c, 10, -10, 3, 'rgba(255,255,255,.3)');
          dot(c, -14, -40, 2.6, 'rgba(255,255,255,.3)');
        },
      });
      at(c, 2, -h * 0.93, 0.1, () => {
        ink(c, 'M-20,4 L-26,-20 L-12,-9 L0,-28 L12,-9 L26,-20 L21,4 Q0,11 -20,4 Z', '#ffd24a', { s: 5, l: 2.4, w: 3.2 });
        dot(c, 0, -4, 4, '#39b8c9');
        dot(c, -12, -2.4, 2.8, '#e8413a');
        dot(c, 12, -2.4, 2.8, '#e8413a');
        for (const [x, y] of [[-26, -20], [0, -28], [26, -20]]) dot(c, x, y, 3.4, '#fff2a8');
      });
    },
  },

  dragon: {
    box: [-158, -196, 134, 16], cast: true,
    draw(c, p) {
      const red = '#e24a2e';
      const deep = '#a92a26';
      const t = (p.walk ?? 0) * TAU;
      const f = Math.sin(t);
      const roar = p.cast >= 0 ? Math.sin(Math.min(1, p.cast * 1.25) * Math.PI) : 0;
      const wingShape = 'M0,4 L-6,-42 L-24,-98 Q-40,-84 -62,-80 Q-60,-60 -84,-48 Q-70,-34 -80,-14 Q-56,-22 -36,-4 Q-20,-8 -8,14 Z';
      const wingBones = 'M-2,0 L-6,-42 L-24,-98M-6,-42 L-62,-80M-6,-40 L-84,-48M-5,-34 L-80,-14';
      const flap = f * 0.16 - roar * 0.2;
      // far wing
      at(c, 14, -84, 0.62 + flap, () => {
        ink(c, wingShape, '#d9702c', { s: 5, w: 3.2 });
        line(c, wingBones, INK, 7);
        line(c, wingBones, dark(deep, 0.2), 3.6);
      }, 0.9);
      // tail
      const w = Math.sin(t + 1) * 5;
      ink(c, new Path2D(`M-30,-74 Q-72,-72 -94,${-42 + w} Q-110,${-20 + w} -132,${-36 + w} Q-118,${-4 + w} -90,${-12 + w} Q-62,-20 -32,-30 Z`), red, { s: 8, l: 2.6, w: 3.4 });
      at(c, -128, -34 + w, 0.75, () => ink(c, 'M8,-5 L-1,-17 L-30,-1 L0,15 L8,5 Q3,0 8,-5 Z', deep, { s: 3, w: 3 }));
      const paw = (x, side, gap) => {
        const s = p.walk === null ? { x: 0, y: 0 } : stride(p.walk + gap);
        const far = side < 0;
        const fx = x + s.x * 10;
        const fy = -s.y * 8 - (far ? 4 : 0);
        limb(c, x, -36, fx, fy - 7, 19, far ? dark(red, 0.25) : red, { bx: x - 8, by: -20, ow: 3 });
        ink(c, ell(fx + 5, fy - 6, 14, 7.6), far ? dark(red, 0.25) : red, { s: 3, l: 1.4, w: 3 });
        for (const k of [-3, 5, 13]) ink(c, new Path2D(`M${fx + k},${fy - 5}L${fx + k + 7},${fy - 1}L${fx + k},${fy + 1}Z`), '#fff0c9', { s: 0, l: 0, w: 1.8 });
      };
      paw(-22, -1, 0.5);
      paw(30, -1, 0);
      at(c, 0, bob(p, 2.6), 0, () => {
        // spine
        for (const [x, y, r] of [[-36, -78, -0.5], [-20, -88, -0.25], [-2, -91, 0]]) at(c, x, y, r, () => ink(c, 'M-8,4 L0,-16 L9,5 Z', '#ffb938', { s: 2, w: 2.8 }));
        ink(c, 'M-52,-50 Q-50,-90 -6,-90 Q36,-90 46,-56 Q46,-22 8,-18 Q-46,-16 -52,-50 Z', red, { s: 10, l: 3, w: 3.6 });
        ink(c, 'M10,-20 Q44,-24 45,-56 Q42,-70 32,-78 Q34,-50 6,-34 Q-14,-26 -34,-26 Q-16,-17 10,-20 Z', '#ffcf6a', { s: 5, l: 0, w: 2.8 });
        line(c, 'M33,-64L45,-60M29,-50L45,-46M19,-38L38,-33M4,-31L20,-22M-14,-26L-6,-18', '#d98a34', 2.4);
        for (const [x, y] of [[-30, -62], [-14, -72], [-20, -50], [-38, -44], [2, -60]]) line(c, new Path2D(`M${x},${y}q5,5 10,0`), deep, 2.6);
        // neck and head dip forward when it breathes
        const dip = roar * 0.42 + Math.sin(t + 0.8) * 0.03;
        at(c, 26, -70, dip, () => {
          for (const [x, y, r] of [[-6, -20, -0.5], [2, -38, -0.35], [10, -54, -0.2]]) at(c, x, y, r - 0.6, () => ink(c, 'M-7,4 L0,-13 L8,5 Z', '#ffb938', { s: 1.6, w: 2.6 }));
          ink(c, 'M-18,-8 Q2,-26 10,-58 L40,-50 Q36,-18 18,16 Z', red, { s: 7, l: 2.4, w: 3.4 });
          ink(c, 'M18,16 Q36,-16 40,-50 L27,-53 Q24,-22 4,4 Z', '#ffcf6a', { s: 3, l: 0, w: 2.6 });
          line(c, 'M25,-22L36,-19M28,-37L39,-34', '#d98a34', 2.2);
          // hides the seam between neck and shoulders
          c.fillStyle = red;
          c.fill(ell(-4, 3, 17, 15));
          c.fillStyle = '#ffcf6a';
          c.fill(ell(13, 9, 7, 13, 0.35));
          at(c, 28, -60, -dip * 0.6, () => {
            ink(c, 'M-8,-14 Q-30,-32 -54,-26 Q-40,-14 -20,0 Z', '#fff0c9', { s: 3, w: 3 });
            at(c, -2, 6, roar * 0.62 + 0.04, () => {
              ink(c, 'M-10,-2 L40,-1 Q44,5 36,9 L2,12 Q-10,10 -10,-2 Z', deep, { s: 3, l: 1.4, w: 3 });
              if (roar > 0.05) ink(c, 'M0,0 L36,0 L30,4 L4,5 Z', '#ff9d3c', { s: 0, l: 0, w: 0 });
              for (const x of [10, 20, 30]) tooth(c, x, 0, 6, 2.4);
            });
            ink(c, 'M-22,-2 Q-22,-22 0,-22 Q12,-21 20,-12 L42,-8 Q50,-3 45,6 L8,9 Q-20,12 -22,-2 Z', red, { s: 5, l: 2.4, w: 3.4 });
            for (const x of [16, 27, 37]) tooth(c, x, 6.6, -6.4, 2.4);
            dot(c, 41, -3, 2, INK, 1.6);
            ink(c, 'M-4,-18 Q-12,-38 -34,-42 Q-26,-26 -16,-10 Z', '#fff0c9', { s: 3, w: 3 });
            eye(c, 7, -8, 5.2, { color: '#ffe45c', size: 0.36, look: 0.3 });
            line(c, 'M-4,-17 L16,-11', INK, 5);
            ink(c, 'M-20,-4 L-34,2 L-22,8 L-30,16 L-12,10 Z', deep, { s: 2, w: 2.8 });
          });
        });
      });
      paw(-34, 1, 0.05);
      paw(20, 1, 0.55);
      // near wing
      at(c, -8, -82, 0.12 + flap * 1.2, () => {
        ink(c, wingShape, '#ff9340', { s: 7, l: 2.4, w: 3.4 });
        line(c, wingBones, INK, 8);
        line(c, wingBones, deep, 4.4);
        ink(c, ell(-2, 0, 10), red, { s: 3, w: 3 });
      });
    },
  },

  chicken: {
    box: [-28, -44, 30, 7],
    draw(c, p) {
      legs(c, p, { gap: 2.6, hip: 9, step: 7, lift: 6, w: 2.4, foot: 3.8, color: '#ff9d2e' });
      at(c, 0, bob(p, 3), sway(p, 0.09), () => {
        ink(c, 'M-10,-16 L-21,-26 L-17,-15 L-23,-12 L-11,-9 Z', '#f4efe2', { s: 1.6 });
        ink(c, 'M-13,-14 Q-13,-24 0,-22 Q3,-34 10,-34 Q17,-33 15,-22 Q14,-7 0,-6 Q-12,-6 -13,-14 Z', '#ffffff', { s: 4, l: 0, shade: '#cfd6e6' });
        ink(c, 'M5,-33 Q4,-40 8,-38 Q9,-43 12,-38 Q16,-40 14,-33 Z', '#f0413c', { s: 1, l: 0.6, w: 2 });
        ink(c, 'M14,-29 L22,-26 L14,-23 Z', '#ffb02e', { s: 1, l: 0, w: 2 });
        ink(c, 'M13,-23 Q17,-20 14,-17 Q11,-19 13,-23 Z', '#f0413c', { s: 0, l: 0, w: 1.6 });
        dot(c, 11, -28.4, 3, '#ffffff');
        dot(c, 11, -28.4, 3, 'rgba(0,0,0,0)');
        eye(c, 10.6, -28.4, 2.5, { size: 0.4 });
        const flap = p.walk === null ? 0 : Math.abs(Math.sin(p.walk * TAU)) * 0.7;
        at(c, -4, -17, -flap, () => ink(c, 'M3,-3 Q-6,-6 -12,1 Q-6,2 -7,5 Q0,7 4,3 Z', '#eef0f8', { s: 1.6 }));
      });
    },
  },
};

// Frame layout shared by every strip.
export const WALK = 10;
export const HIT = 8;
export const CAST = 8;
export const layout = (type) => {
  const m = MONSTERS[type];
  if (m.still) return { frames: 1, poses: [{ walk: null, atk: -1, cast: -1 }] };
  const poses = [];
  for (let i = 0; i < WALK; i++) poses.push({ walk: i / WALK, atk: -1, cast: -1 });
  if (!m.air) for (let i = 0; i < HIT; i++) poses.push({ walk: null, atk: i / (HIT - 1), cast: -1 });
  if (m.cast) for (let i = 0; i < CAST; i++) poses.push({ walk: null, atk: -1, cast: i / (CAST - 1) });
  return { frames: poses.length, poses };
};
