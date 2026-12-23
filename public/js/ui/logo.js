// The title, painted: two heavy lines of letters with somebody hiding behind them.
import { INK, at, box, dot, ell, ink, light, line } from '../render/ink.js';
import { MONSTERS } from '../render/monsters.js';
import { SOLDIERS } from '../render/soldiers.js';

export const LOGO = { w: 660, h: 268 };

// Letters on a gentle arch, each one tilted to follow it.
function arch(c, text, y, size, bend, fills) {
  c.font = `700 ${size}px Skranji, "Arial Black", sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  const widths = [...text].map((ch) => c.measureText(ch).width + size * 0.03);
  const total = widths.reduce((a, b) => a + b, 0);
  const each = (fn) => {
    let x = -total / 2;
    [...text].forEach((ch, i) => {
      const mid = x + widths[i] / 2;
      const q = mid / (total / 2);
      at(c, mid, y + bend * q * q, q * bend * 0.0042, () => fn(ch, i));
      x += widths[i];
    });
  };
  const stroke = (w, color, dy) => each((ch) => {
    c.lineWidth = w;
    c.strokeStyle = color;
    c.strokeText(ch, 0, dy);
  });
  stroke(size * 0.42, INK, size * 0.1);
  stroke(size * 0.3, '#7a3b1e', size * 0.07);
  stroke(size * 0.3, '#a95a2a', 0);
  stroke(size * 0.17, INK, size * 0.035);
  each((ch, i) => {
    const g = c.createLinearGradient(0, -size * 0.75, 0, 0);
    g.addColorStop(0, fills[0]);
    g.addColorStop(0.48, fills[1]);
    g.addColorStop(0.5, fills[2]);
    g.addColorStop(1, fills[3]);
    c.fillStyle = g;
    c.fillText(ch, 0, i % 2 ? -1 : 1);
  });
}

function crest(c) {
  ink(c, 'M-92,-96 Q0,-122 92,-96 L92,0 Q80,86 0,124 Q-80,86 -92,0 Z', '#3a78d6', { s: 16, l: 6, w: 7 });
  ink(c, 'M-72,-78 Q0,-98 72,-78 L72,-2 Q62,66 0,98 Q-62,66 -72,-2 Z', '#5a9af0', { s: 0, l: 0, w: 3 });
}

export function paintLogo(c) {
  c.translate(LOGO.w / 2, 0);
  at(c, 0, 118, 0, () => crest(c), 1.06);
  const still = { walk: null, atk: -1, cast: -1 };
  at(c, -232, 128, -0.16, () => MONSTERS.goblin.draw(c, { ...still, walk: 0.2 }), 2.5);
  at(c, 226, 132, 0.12, () => SOLDIERS['soldier-3'](c, { ...still, atk: 0.35 }), 2.1, 2.1);
  at(c, 0, 26, 0, () => {
    ink(c, 'M-34,14 L-40,-20 L-20,-4 L0,-28 L20,-4 L40,-20 L34,14 Z', '#ffcf3c', { s: 7, l: 3, w: 5 });
    for (const [x, y] of [[-40, -20], [0, -28], [40, -20]]) ink(c, ell(x, y, 5.4), '#ff5a6e', { s: 2, l: 0, w: 3 });
    ink(c, box(-34, 8, 68, 10, 3), '#e8a52a', { s: 3, l: 0, w: 4 });
  });
  arch(c, 'KINGDOM', 138, 98, 26, ['#fff7c9', '#ffe27a', '#ffc93c', '#f0912a']);
  arch(c, 'DEFENSE', 226, 82, 18, ['#ffffff', '#ffe3d6', '#ff9d7a', '#e8483a']);
  for (const [x, y, r] of [[-172, 84, 5], [150, 74, 4], [-120, 190, 4], [186, 186, 5]]) {
    line(c, `M${x - r * 2},${y}L${x + r * 2},${y}M${x},${y - r * 2}L${x},${y + r * 2}`, '#ffffff', 2.6);
    dot(c, x, y, r * 0.5, light('#ffffff'));
  }
}

export function logo(width, ratio) {
  const el = document.createElement('canvas');
  const k = (width / LOGO.w) * Math.min(ratio, 3);
  el.width = Math.round(LOGO.w * k);
  el.height = Math.round(LOGO.h * k);
  el.className = 'art';
  const c = el.getContext('2d');
  c.scale(k, k);
  paintLogo(c);
  return el;
}
