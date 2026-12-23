// The player's side: three ranks of guards, two elite squads and the villagers.
import { INK, at, blow, box, dark, dot, ink, limb, line } from './ink.js';
import { HELD, arm, bob, brow, eye, lean, legs, sway } from './figure.js';

const SKIN = '#ffd0a0';
const BLUE = '#3f86e8';

function face(c, x = 0) {
  dot(c, 3.4 + x, -0.6, 1.5, INK, 2.1);
  dot(c, 9 + x, -0.6, 1.4, INK, 2);
}

function shield(c, r, fill, mark) {
  ink(c, new Path2D(`M${-r},${-r} Q0,${-r * 1.4} ${r},${-r} L${r},${r * 0.2} Q${r * 0.8},${r * 1.2} 0,${r * 1.6} Q${-r * 0.8},${r * 1.2} ${-r},${r * 0.2} Z`), fill, { s: 2, l: 1.4 });
  mark?.();
}

function guard(c, p, o) {
  legs(c, p, { gap: 3.6, hip: 12, step: 6.5, lift: 4.6, w: 5.4, foot: 5, color: o.legs, shoe: o.boots });
  at(c, 0, bob(p, 1.6), lean(p), () => {
    o.back?.();
    at(c, 11, -19 + sway(p, 0.8), 0.05, () => shield(c, o.shieldSize, o.shield, o.mark));
    ink(c, 'M-9,-27 Q0,-31 9,-27 L10.5,-10 Q0,-6 -10.5,-10 Z', o.coat, { s: 3 });
    o.chest?.();
    line(c, 'M-9.6,-14 Q0,-11 9.8,-14', '#5a3520', 2.8);
    dot(c, 1, -12.6, 1.8, '#ffd24a');
    at(c, 1.5, -35, sway(p, 0.05), () => {
      ink(c, 'M-9,-1 Q-9,-11 1,-11 Q12,-11 12,-1 Q12,8 2,8.6 Q-8,8 -9,-1 Z', SKIN, { s: 2.4 });
      face(c);
      o.head();
    });
    arm(c, -7, -24, blow(p.atk, 0.55 + sway(p, 0.32)), 9, 5, o.sleeve, o.weapon ?? HELD.sword);
  });
}

export const SOLDIERS = {
  // villagers called by the militia spell
  militia(c, p) {
    legs(c, p, { gap: 3.4, hip: 11, step: 6.5, lift: 4.8, w: 5, foot: 4.8, color: '#7a6a4a', shoe: '#5a3520' });
    at(c, 0, bob(p, 1.8), lean(p), () => {
      ink(c, 'M-9,-25 Q0,-29 9,-25 L11,-8 Q0,-4 -11,-8 Z', '#d9b36a', { s: 3 });
      line(c, 'M-9.6,-14 Q0,-11 9.8,-14', '#7a4b2a', 2.8);
      at(c, 1.5, -33, sway(p, 0.06), () => {
        ink(c, 'M-9,-1 Q-9,-11 1,-11 Q12,-11 12,-1 Q12,8 2,8.6 Q-8,8 -9,-1 Z', SKIN, { s: 2.4 });
        face(c);
        line(c, 'M4,4Q6.4,6 9,3.6', INK, 1.5);
        ink(c, 'M-17,-6 Q0,-12 19,-6 Q9,-3 1,-3.4 Q-8,-3 -17,-6 Z', '#f0c95a', { s: 1.4 });
        ink(c, 'M-8,-7 Q-6,-19 3,-18 Q10,-17 11,-7 Q1,-10 -8,-7 Z', '#f0c95a', { s: 2 });
        line(c, 'M-7.4,-8.6 Q1,-11.6 10.6,-8.6', '#c0533a', 2.4);
      });
      arm(c, -7, -23, blow(p.atk, 0.35 + sway(p, 0.28), -0.6, 0.15), 9, 5, '#d9b36a', HELD.pitchfork, -0.6);
    });
  },

  'soldier-1'(c, p) {
    guard(c, p, {
      legs: '#6b5a48', boots: '#5a3520', coat: BLUE, sleeve: BLUE, shield: '#b87a45', shieldSize: 6.4,
      mark: () => dot(c, 0, 0.5, 2, '#cfd6df'),
      head() {
        ink(c, 'M-10,-2 Q-11,-14 1,-14 Q13,-14 13,-2 Q6,-5 1,-5 Q-5,-5 -10,-2 Z', '#a9b4c6', { s: 2.2 });
      },
    });
  },

  'soldier-2'(c, p) {
    guard(c, p, {
      legs: '#5d6880', boots: '#4a3428', coat: BLUE, sleeve: '#b4bfd2', shield: BLUE, shieldSize: 7,
      mark: () => line(c, 'M0,-6L0,8M-5,0L5,0', '#ffd24a', 2.4),
      chest: () => ink(c, 'M-9,-27 Q0,-31 9,-27 L9.8,-17 Q0,-13 -9.8,-17 Z', '#b4bfd2', { s: 2.4 }),
      head() {
        ink(c, 'M-10.6,3 L-10.6,-4 Q-10,-15 1,-15 Q13,-15 13,-3 Q6,-6 1,-5.6 Q-3,-5 -4,4 Z', '#b4bfd2', { s: 2.4 });
        ink(c, 'M-1,-14 Q-3,-22 -11,-21 Q-9,-15 -5,-13 Z', '#ff5a4a', { s: 1.4, l: 1, w: 2.2 });
      },
    });
  },

  'soldier-3'(c, p) {
    guard(c, p, {
      legs: '#8d99b3', boots: '#5d6880', coat: '#2f6fd0', sleeve: '#d5deec', shield: '#2f6fd0', shieldSize: 7.8,
      back: () => ink(c, new Path2D(`M-6,-27 Q-17,-16 ${-18 + sway(p, 2)},-4 Q-9,-7 -2,-5 L5,-26 Z`), '#ff5a4a', { s: 2 }),
      mark: () => ink(c, 'M0,-6 L2,-1.6 L6,-1 L3,2 L4,6.4 L0,4 L-4,6.4 L-3,2 L-6,-1 L-2,-1.6 Z', '#ffd24a', { s: 0, l: 0, w: 1.6 }),
      chest() {
        ink(c, 'M-9.6,-27 Q0,-31 9.6,-27 L10.4,-15 Q0,-11 -10.4,-15 Z', '#d5deec', { s: 2.6 });
        line(c, 'M0,-28L0,-15', '#ffd24a', 1.8);
      },
      head() {
        ink(c, 'M-11,4 L-11,-4 Q-10,-16 1,-16 Q13,-16 13.6,-3 L13,-1.4 L4,-3 L3,5 Q-5,8 -11,4 Z', '#d5deec', { s: 2.6 });
        line(c, 'M-9,-6 Q2,-10 13,-6', '#ffd24a', 2);
        ink(c, 'M0,-15 Q-5,-28 -18,-23 Q-21,-13 -16,-8 Q-13,-15 -6,-13 Z', '#ff5a4a', { s: 2, l: 1.2 });
      },
    });
  },

  // holy knight
  'soldier-a'(c, p) {
    guard(c, p, {
      legs: '#e6ecf5', boots: '#c79a35', coat: '#fff6e0', sleeve: '#fbfdff', shield: '#fff6e0', shieldSize: 9.2,
      weapon() {
        ink(c, 'M-4,-1.6 L22,-1.6 L22,1.6 L-4,1.6 Z', '#c79a35', { s: 0.8, l: 0, w: 2 });
        ink(c, box(15, -7.5, 11, 15, 2.5), '#ffd24a', { s: 2.4, l: 1.4 });
      },
      back: () => ink(c, new Path2D(`M-6,-28 Q-20,-16 ${-20 + sway(p, 2)},-3 Q-10,-7 -2,-4 L6,-27 Z`), '#5aa0ff', { s: 2.4 }),
      mark: () => line(c, 'M0,-8L0,11M-6,0L6,0', '#e0a01e', 3),
      chest() {
        ink(c, 'M-10,-27 Q0,-32 10,-27 L11,-14 Q0,-9 -11,-14 Z', '#fbfdff', { s: 2.8, shade: '#b8c6de' });
        line(c, 'M0,-28L0,-13M-7,-21.6 Q0,-19 7,-21.6', '#e0a01e', 2);
      },
      head() {
        ink(c, 'M-11.6,6 L-11.6,-4 Q-10,-17 1,-17 Q14,-17 14.4,-3 L13.4,6 Q8,10 2,9 Q-6,10 -11.6,6 Z', '#fbfdff', { s: 3, shade: '#b8c6de' });
        ink(c, 'M0,-4 L14,-5 L14,-1 L0,0 Z', '#22304e', { s: 0, l: 0, w: 1.4 });
        line(c, 'M7,1L7,8', INK, 1.4);
        for (const k of [0, 5]) ink(c, new Path2D(`M${-9 + k * 0.4},${-8 - k} Q${-17 + k * 0.5},${-15 - k} ${-23 + k},${-12 - k} Q${-18 + k * 0.4},${-6 - k} ${-10 + k * 0.4},${-3 - k} Z`), '#ffd24a', { s: 1, l: 1, w: 2 });
        line(c, 'M-10,-8 Q2,-12.6 14,-8', '#e0a01e', 2.2);
      },
    });
  },

  // berserker with two axes
  'soldier-b'(c, p) {
    legs(c, p, { gap: 4.2, hip: 12, step: 7, lift: 5, w: 6.6, foot: 5.6, color: '#7a5434', shoe: '#a98a64' });
    at(c, 0, bob(p, 1.8), lean(p, 0.2), () => {
      arm(c, 9, -25, blow(p.atk, 1 - sway(p, 0.3), -1.7, 1.1), 10, 5.4, dark(SKIN, 0.14), () => at(c, 0, 0, 0, HELD.axe, 0.82), -0.9);
      ink(c, 'M-11,-28 Q0,-33 11,-28 L10,-9 Q0,-5 -10,-9 Z', SKIN, { s: 3.4 });
      ink(c, 'M-10.6,-16 L10.6,-16 L11,-8 L5,-9 L0,-5 L-5,-9 L-11,-8 Z', '#8a5a34', { s: 2 });
      line(c, 'M-8,-27 L8,-16', INK, 5.4);
      line(c, 'M-8,-27 L8,-16', '#3f86e8', 2.8);
      ink(c, 'M-15,-25 L-13,-33 L-5,-32 L0,-34 L6,-32 L13,-33 L15,-25 L9,-27 L4,-24 L-3,-27 L-9,-23 Z', '#b98f63', { s: 2, l: 0 });
      at(c, 2, -37, sway(p, 0.05), () => {
        ink(c, 'M-10,-1 Q-10,-11 1,-11 Q13,-11 13,-1 Q13,8 2,9 Q-9,8 -10,-1 Z', SKIN, { s: 2 });
        eye(c, 3.6, -1.6, 2.4);
        eye(c, 10, -1.6, 2.2);
        brow(c, -1, -5.6, 6, -4);
        brow(c, 8, -4, 13.4, -5.6);
        ink(c, 'M-9.6,0 Q-4,4 0,2 Q6,-0.4 13,2 Q15,14 9,19 Q7,13 3,18 Q-1,13 -5,15 Q-10,9 -9.6,0 Z', '#e8742e', { s: 2.4 });
        ink(c, 'M4,4.6 Q7,7 11,4.4 Q8,9 4,4.6 Z', '#5e1020', { s: 0, l: 0, w: 1.2 });
        ink(c, 'M-12,-2 Q-12,-15 1,-15 Q15,-15 15,-2 Q8,-7 1,-6.6 Q-6,-7 -12,-2 Z', '#93a0b8', { s: 2.4 });
        ink(c, 'M-9,-9 Q-21,-10 -21,-22 Q-13,-19 -5,-13 Z', '#fff0c9', { s: 1.8, w: 2.4 });
        ink(c, 'M12,-9 Q23,-11 22,-22 Q15,-19 8,-13 Z', '#fff0c9', { s: 1.8, w: 2.4 });
      });
      arm(c, -10, -25, blow(p.atk, 0.55 + sway(p, 0.3)), 10, 6, SKIN, HELD.axe);
    });
  },
};

export const SOLDIER_BOX = [-40, -70, 48, 8];

export const soldierPoses = () => {
  const poses = [];
  for (let i = 0; i < 8; i++) poses.push({ walk: i / 8, atk: -1, cast: -1 });
  for (let i = 0; i < 8; i++) poses.push({ walk: null, atk: i / 7, cast: -1 });
  return poses;
};

// ---- crews that ride on top of the towers -------------------------------------

// draw: 0 relaxed, 1 bow fully drawn
export function archer(c, look, draw) {
  const hood = { 1: '#3f86e8', 2: '#3f86e8', 3: '#2f6fd0', a: '#5d6880', b: '#3f9a4a' }[look];
  const coat = { 1: '#b0683c', 2: '#b0683c', 3: '#d5deec', a: '#7a5434', b: '#7a5a34' }[look];
  limb(c, 4, -12, 15, -14, 3.8, dark(coat, 0.15));
  // bow and string
  const pull = draw * 8;
  line(c, 'M14,-26 Q23,-14 14,-2', INK, 5);
  line(c, 'M14,-26 Q23,-14 14,-2', look === 'b' ? '#8fd45a' : '#c98a4b', 2.6);
  line(c, new Path2D(`M14,-26 L${13 - pull},-14 L14,-2`), '#fff8e0', 1.2);
  if (draw > 0.12) {
    line(c, new Path2D(`M${12 - pull},-14 L${25 - pull * 0.6},-14`), INK, 3.4);
    line(c, new Path2D(`M${12 - pull},-14 L${25 - pull * 0.6},-14`), '#f0dca8', 1.5);
  }
  ink(c, 'M-7,-17 Q0,-21 7,-17 L8,0 L-8,0 Z', coat, { s: 2.6 });
  at(c, 1, -24, 0, () => {
    ink(c, 'M-8,0 Q-8,-9 1,-9 Q10,-9 10,0 Q10,7 2,7.6 Q-7,7 -8,0 Z', SKIN, { s: 2 });
    dot(c, 3, -0.4, 1.4, INK, 1.9);
    dot(c, 7.8, -0.4, 1.3, INK, 1.8);
    ink(c, 'M-10,5 Q-13,-13 1,-13 Q13,-13 12,-3 Q6,-6 1,-5 Q-4,-3 -4,6 Q-7,9 -10,5 Z', hood, { s: 2.2 });
    if (look === 'b' || look === 1 || look === 2) ink(c, 'M-4,-12 Q-12,-24 -18,-21 Q-14,-12 -8,-8 Z', look === 'b' ? '#ffd24a' : '#ff5a4a', { s: 1.2, l: 1, w: 2 });
    if (look === 3) line(c, 'M-8,-7 Q2,-11 11,-6', '#ffd24a', 2);
  });
  limb(c, -4, -13, 12 - pull, -14, 4, coat);
  dot(c, 12 - pull, -14, 2.4, SKIN);
}

