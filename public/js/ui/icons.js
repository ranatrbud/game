// Pictures for the interface, painted with the same kit as the battlefield.
import { INK, TAU, at, box, dot, ell, ink, line } from '../render/ink.js';
import { MONSTERS, layout } from '../render/monsters.js';
import { PROPS } from '../render/props.js';
import { SOLDIERS } from '../render/soldiers.js';
import { bounds } from '../render/sprites.js';
import { TOWER_BOX, paintTower } from '../render/towers.js';

const B = [-26, -26, 26, 26];
const white = '#fff6e4';
const outline = (c, d, color, w) => {
  line(c, d, INK, w + 5);
  line(c, d, color, w);
};
const STAR = 'M0,-21 L6,-7.6 L20.6,-6.4 L9.6,3.4 L13,18 L0,10.4 L-13,18 L-9.6,3.4 L-20.6,-6.4 L-6,-7.6 Z';
const speaker = (c) => ink(c, 'M-19,-6 L-11,-6 L0,-16 L0,16 L-11,6 L-19,6 Z', white, { s: 3, l: 0, shade: '#c8bfae' });
const cross = (c, x) => outline(c, `M${x},-7L${x + 13},7M${x + 13},-7L${x},7`, '#ff5a4a', 4.4);
const notes = (c) => {
  outline(c, 'M-8,11L-8,-14L11,-18L11,7', white, 4.4);
  ink(c, ell(-13, 12, 6.6, 5.2, -0.3), white, { s: 1.6, l: 0, w: 2.6 });
  ink(c, ell(6, 8, 6.6, 5.2, -0.3), white, { s: 1.6, l: 0, w: 2.6 });
};

const UI = {
  heart(c) {
    ink(c, 'M0,20 Q-26,1 -20,-13 Q-12,-24 0,-11 Q12,-24 20,-13 Q26,1 0,20 Z', '#ff4a5e', { s: 5, l: 3.4, w: 4 });
    dot(c, -11, -10, 3.6, 'rgba(255,255,255,.85)', 2.8);
  },
  coin(c) {
    ink(c, ell(0, 0, 20), '#ffc93c', { s: 5, l: 3, w: 4 });
    ink(c, ell(0, 0, 12.6), '#ffe07a', { s: 0, l: 0, w: 2, ink: '#c98f1e' });
    ink(c, 'M-7,5 L-8,-5 L-3.4,0 L0,-8 L3.4,0 L8,-5 L7,5 Z', '#ffc93c', { s: 0, l: 0, w: 2, ink: '#b07a14' });
  },
  star(c) {
    ink(c, STAR, '#ffcf3c', { s: 5, l: 3, w: 4 });
  },
  starOff(c) {
    ink(c, STAR, '#5a4a5c', { s: 4, l: 0, w: 4 });
  },
  skull(c) {
    ink(c, 'M-17,-2 Q-18,-21 0,-21 Q18,-21 17,-2 Q16,6 10,8 L10,17 Q0,21 -10,17 L-10,8 Q-16,6 -17,-2 Z', white, { s: 4, l: 0, w: 4, shade: '#cfc4ae' });
    dot(c, -7, -3, 5, INK, 5.6);
    dot(c, 7, -3, 5, INK, 5.6);
    ink(c, 'M0,3 L-2.6,8 L2.6,8 Z', INK, { s: 0, l: 0, w: 0 });
    line(c, 'M-4,13L-4,18M4,13L4,18', INK, 2.4);
  },
  lock(c) {
    outline(c, 'M-9,-3 L-9,-10 Q-9,-19 0,-19 Q9,-19 9,-10 L9,-3', '#c9d1dc', 4.6);
    ink(c, box(-15, -4, 30, 23, 5), '#ffc93c', { s: 5, l: 2.6, w: 4 });
    dot(c, 0, 5, 3.6, INK);
    line(c, 'M0,6L0,12', INK, 3.6);
  },
  pause(c) {
    for (const x of [-13, 3]) ink(c, box(x, -15, 10, 30, 3), white, { s: 2.6, l: 0, shade: '#c8bfae', w: 3.6 });
  },
  play(c) {
    ink(c, 'M-11,-17 L17,0 L-11,17 Z', white, { s: 3, l: 0, shade: '#c8bfae', w: 4 });
  },
  fast(c) {
    ink(c, 'M-19,-14 L1,0 L-19,14 Z', white, { s: 2.6, l: 0, shade: '#c8bfae', w: 3.6 });
    ink(c, 'M-1,-14 L20,0 L-1,14 Z', white, { s: 2.6, l: 0, shade: '#c8bfae', w: 3.6 });
  },
  gear(c) {
    for (let i = 0; i < 8; i++) at(c, 0, 0, (i / 8) * TAU, () => ink(c, box(-4.6, -21, 9.2, 10, 2), '#c9d1dc', { s: 0, l: 0, w: 3.4 }));
    ink(c, ell(0, 0, 14), '#c9d1dc', { s: 4, l: 2, w: 3.4 });
    ink(c, ell(0, 0, 5.4), '#5b6079', { s: 0, l: 0, w: 3 });
  },
  sound(c) {
    speaker(c);
    outline(c, 'M7,-8Q12,0 7,8M13,-13Q21,0 13,13', white, 3.4);
  },
  mute(c) {
    speaker(c);
    cross(c, 6);
  },
  music: notes,
  nomusic(c) {
    c.save();
    c.globalAlpha = 0.6;
    notes(c);
    c.restore();
    outline(c, 'M-17,17L17,-17', '#ff5a4a', 4.4);
  },
  shake(c) {
    at(c, 0, 0, -0.24, () => {
      ink(c, box(-9, -16, 18, 32, 4), white, { s: 3, l: 0, shade: '#c8bfae', w: 3.6 });
      ink(c, box(-5.4, -11, 10.8, 19, 1), '#5fb8ea', { s: 0, l: 0, w: 0 });
    });
    outline(c, 'M-19,-8L-21,2M18,-6L22,4', white, 3);
  },
  book(c) {
    ink(c, 'M-20,-13 Q-10,-19 0,-12 Q10,-19 20,-13 L20,14 Q10,9 0,16 Q-10,9 -20,14 Z', '#e8574a', { s: 0, l: 0, w: 4 });
    ink(c, 'M-17,-14 Q-8,-18 0,-11 L0,12 Q-8,6 -17,10 Z', white, { s: 2, l: 0, w: 2.4, shade: '#d9cbb0' });
    ink(c, 'M17,-14 Q8,-18 0,-11 L0,12 Q8,6 17,10 Z', white, { s: 2, l: 0, w: 2.4, shade: '#d9cbb0' });
    line(c, 'M-13,-8Q-8,-10 -4,-7M-13,-1Q-8,-3 -4,0M13,-8Q8,-10 4,-7M13,-1Q8,-3 4,0', '#b39a74', 2);
  },
  sell(c) {
    ink(c, 'M-7,-10 Q-20,2 -16,14 Q-13,20 0,20 Q13,20 16,14 Q20,2 7,-10 Z', '#c98a4b', { s: 5, l: 2.4, w: 4 });
    ink(c, 'M-10,-20 Q-4,-15 0,-20 Q4,-15 10,-20 L7,-10 L-7,-10 Z', '#e0a868', { s: 1.6, l: 0, w: 3.4 });
    line(c, 'M-7,-10L7,-10', '#ffd24a', 3.4);
    ink(c, ell(0, 5, 7.4), '#ffcf3c', { s: 1.8, l: 0, w: 2.4 });
  },
  rally(c) {
    outline(c, 'M-10,20L-10,-20', '#d9a24a', 3.4);
    ink(c, 'M-8,-20 Q2,-24 9,-18 Q15,-14 20,-17 L15,-7 L20,2 Q12,5 6,0 Q0,-4 -8,-1 Z', '#3f86e8', { s: 3, l: 2, w: 3.6 });
  },
  check(c) {
    outline(c, 'M-14,1L-4,12L15,-12', '#8ff06a', 7);
  },
  close(c) {
    outline(c, 'M-12,-12L12,12M12,-12L-12,12', white, 7);
  },
  back(c) {
    ink(c, 'M-19,0 L0,-17 L0,-7 L19,-7 L19,7 L0,7 L0,17 Z', white, { s: 3, l: 0, shade: '#c8bfae', w: 4 });
  },
  home(c) {
    ink(c, 'M-19,19 L-19,-8 L-15,-8 L-15,-13 L-9,-13 L-9,-8 L-5,-8 L-5,-16 L5,-16 L5,-8 L9,-8 L9,-13 L15,-13 L15,-8 L19,-8 L19,19 Z', white, { s: 4, l: 0, shade: '#c8bfae', w: 3.8 });
    ink(c, 'M-6,19 L-6,8 Q-6,2 0,2 Q6,2 6,8 L6,19 Z', '#5a3a28', { s: 0, l: 0, w: 3 });
  },
  retry(c) {
    outline(c, 'M14,8 A16,16 0 1 1 13,-9', white, 6);
    ink(c, 'M19,-19 L20,-1 L3,-7 Z', white, { s: 0, l: 0, w: 3.4 });
  },
  trash(c) {
    ink(c, 'M-13,-9 L13,-9 L10,19 L-10,19 Z', '#c9d1dc', { s: 4, l: 0, w: 3.8 });
    ink(c, box(-17, -16, 34, 7.6, 2), '#c9d1dc', { s: 0, l: 0, w: 3.6 });
    line(c, 'M-5,-3L-4,13M5,-3L4,13', INK, 2.6);
    ink(c, box(-6, -21, 12, 6, 2), '#c9d1dc', { s: 0, l: 0, w: 3 });
  },
  share(c) {
    outline(c, 'M-8,-4L-14,-4L-14,18L14,18L14,-4L8,-4', white, 3.6);
    outline(c, 'M0,8L0,-18M-7,-12L0,-19L7,-12', '#8fd0ff', 3.8);
  },
  up(c) {
    ink(c, 'M0,-20 L18,0 L8,0 L8,18 L-8,18 L-8,0 L-18,0 Z', '#8fe04a', { s: 4, l: 2.6, w: 4 });
  },
  shield(c) {
    ink(c, 'M-16,-17 Q0,-13 16,-17 L16,-1 Q14,14 0,21 Q-14,14 -16,-1 Z', '#a9b4cc', { s: 5, l: 2.6, w: 4 });
    line(c, 'M0,-13L0,18M-14,-1L14,-1', '#6d7690', 2.6);
  },
  resist(c) {
    ink(c, 'M-16,-17 Q0,-13 16,-17 L16,-1 Q14,14 0,21 Q-14,14 -16,-1 Z', '#a878e8', { s: 5, l: 2.6, w: 4 });
    ink(c, 'M0,-10 L3,-2 L11,0 L3,2.6 L0,11 L-3,2.6 L-11,0 L-3,-2 Z', '#ffe9ff', { s: 0, l: 0, w: 0 });
  },
  sword(c) {
    at(c, 0, 0, -Math.PI / 4, () => {
      ink(c, 'M-6,-4 L18,-4 L25,0 L18,4 L-6,4 Z', '#dfe6ee', { s: 2.4, l: 0, w: 3.6 });
      ink(c, box(-11, -10, 6, 20, 2), '#ffc93c', { s: 1.6, l: 0, w: 3.4 });
      ink(c, box(-23, -3.4, 12, 6.8, 2), '#8a5632', { s: 1.4, l: 0, w: 3.4 });
    });
  },
  boot(c) {
    ink(c, 'M-9,-19 L6,-19 L6,1 Q17,4 19,12 L19,17 L-12,17 Q-13,6 -9,-4 Z', '#c98a4b', { s: 4.4, l: 2.4, w: 4 });
    line(c, 'M-12,12L19,12', '#5a3520', 3.4);
    outline(c, 'M-20,-10L-15,-10M-21,0L-16,0', white, 2.6);
  },
  clock(c) {
    ink(c, ell(0, 1, 18), white, { s: 3.6, l: 0, w: 4, shade: '#c8bfae' });
    line(c, 'M0,1L0,-10M0,1L8,5', INK, 3.6);
  },
  range(c) {
    ink(c, ell(0, 0, 20), white, { s: 0, l: 0, w: 4 });
    ink(c, ell(0, 0, 13), '#ff5a4a', { s: 0, l: 0, w: 2.6 });
    ink(c, ell(0, 0, 6), white, { s: 0, l: 0, w: 2.4 });
  },
  hammer(c) {
    at(c, 0, 0, 0.7, () => {
      ink(c, box(-3.6, -6, 7.2, 27, 2), '#a8703f', { s: 2, l: 0, w: 3.6 });
      ink(c, box(-14, -19, 28, 14, 3), '#c9d1dc', { s: 3.4, l: 2, w: 3.8 });
    });
  },
  flag(c) {
    outline(c, 'M-13,21L-13,-20', '#d9a24a', 3.4);
    ink(c, 'M-11,-21 Q4,-25 19,-18 L19,4 Q4,-3 -11,1 Z', '#d63a3a', { s: 4, l: 2.4, w: 3.8 });
    at(c, 4, -9, 0, () => {
      ink(c, 'M-7,0 Q-7,-8 0,-8 Q7,-8 7,0 Q7,3 4,3.6 L4,7 L-4,7 L-4,3.6 Q-7,3 -7,0 Z', white, { s: 0, l: 0, w: 2 });
      dot(c, -2.8, -0.6, 2, INK);
      dot(c, 2.8, -0.6, 2, INK);
    });
  },
  militia(c) {
    at(c, 0, 0, 0.62, () => {
      outline(c, 'M0,20L0,-6M-8,-6L8,-6M-8,-6L-8,-19M0,-6L0,-21M8,-6L8,-19', '#dfe6ee', 3.4);
      line(c, 'M0,20L0,-3', '#b98048', 3.4);
    });
    at(c, 0, 0, -0.62, () => {
      ink(c, box(-2.6, -10, 5.2, 31, 1.6), '#b98048', { s: 1.4, l: 0, w: 3.2 });
      ink(c, 'M-3,-18 Q12,-20 16,-8 Q8,-10 -3,-7 Z', '#dfe6ee', { s: 2.4, l: 0, w: 3.4 });
    });
  },
  meteor(c) {
    at(c, -13, -3, 0, () => PROPS.meteor.draw(c), 0.42);
    at(c, 4, 9, 0, () => PROPS.meteor.draw(c), 0.8);
  },
  freeze(c) {
    const arms = new Path2D();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + TAU / 12;
      const p = (d, o) => [Math.cos(a) * d - Math.sin(a) * o, Math.sin(a) * d + Math.cos(a) * o];
      const go = (q, r) => {
        arms.moveTo(...q);
        arms.lineTo(...r);
      };
      go([0, 0], p(20, 0));
      go(p(11, 0), p(17, 6.4));
      go(p(11, 0), p(17, -6.4));
    }
    line(c, arms, INK, 9);
    line(c, arms, '#ffffff', 4.2);
  },
  burst(c) {
    at(c, 0, 0, 0, () => PROPS.burst.draw(c), 0.68);
  },
  wing(c) {
    ink(c, 'M-20,-6 Q-4,-24 20,-16 Q17,-9 12,-7 Q12,-1 6,1 Q4,7 -3,8 Q-7,15 -15,14 Q-22,6 -20,-6 Z', '#bfe3ff', { s: 4, l: 2, w: 3.8 });
    line(c, 'M-11,2Q-2,-9 11,-10M-9,8Q-3,0 5,-2', '#6fa3cf', 2.6);
  },
  drop(c) {
    ink(c, 'M0,-21 Q16,-2 15,7 Q13,20 0,20 Q-13,20 -15,7 Q-16,-2 0,-21 Z', '#a6e04a', { s: 5, l: 2.6, w: 4 });
    dot(c, -6, 6, 3, 'rgba(255,255,255,.8)', 4.6);
  },
  finger(c) {
    ink(c, 'M-7,-19 Q-7,-24 -2,-24 Q3,-24 3,-19 L3,-5 Q8,-8 10,-4 Q15,-6 16,-1 Q21,-1 20,5 Q20,16 13,23 L-4,23 Q-11,16 -18,6 Q-20,1 -15,0 Q-11,0 -7,5 Z', '#ffffff', { s: 4, l: 0, w: 4, shade: '#c8bfae' });
  },
  gate(c) {
    ink(c, 'M-20,19 L-20,-12 L20,-12 L20,19 Z', '#b9bfcc', { s: 5, l: 2.4, w: 4 });
    for (const x of [-20, -5, 10]) ink(c, box(x, -20, 10, 10, 1.6), '#cfd5e2', { s: 2, l: 1, w: 3 });
    ink(c, 'M-10,19 L-10,4 Q-10,-6 0,-6 Q10,-6 10,4 L10,19 Z', '#3a2430', { s: 0, l: 0, w: 3 });
  },
};

const masters = new Map();

function master(key) {
  let m = masters.get(key);
  if (m) return m;
  const [kind, id, extra] = key.split(':');
  let size = 112;
  let area = B;
  let draw = UI[kind];
  if (kind === 'monster') {
    const { poses } = layout(id);
    const pose = MONSTERS[id].air || MONSTERS[id].still ? poses[0] : { walk: null, atk: -1, cast: -1 };
    area = MONSTERS[id].box;
    draw = (c) => MONSTERS[id].draw(c, pose);
    size = 176;
  } else if (kind === 'tower') {
    const look = /\d/.test(extra) ? Number(extra) : extra;
    area = TOWER_BOX;
    draw = (c) => paintTower(c, id, look);
    size = 160;
  } else if (kind === 'soldier') {
    area = [-40, -70, 48, 8];
    draw = (c) => SOLDIERS[id](c, { walk: null, atk: -1, cast: -1 });
    size = 160;
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d');
  const b = area === B ? { l: -26, t: -26, r: 26, b: 26 } : bounds(area, draw, 1);
  const w = b.r - b.l;
  const h = b.b - b.t;
  const k = (size - 4) / Math.max(w, h);
  c.setTransform(k, 0, 0, k, size / 2 - ((b.l + b.r) / 2) * k, size / 2 - ((b.t + b.b) / 2) * k);
  draw(c);
  m = canvas;
  masters.set(key, m);
  return m;
}

// A fresh <canvas> with the picture on it. Keys: 'heart', 'monster:orc', 'tower:mage:a'
export function art(key, cls = '') {
  const from = master(key);
  const el = document.createElement('canvas');
  el.width = from.width;
  el.height = from.height;
  el.className = `art ${cls}`;
  el.getContext('2d').drawImage(from, 0, 0);
  return el;
}

export const iconNames = Object.keys(UI);
