// Every sound in the game is arithmetic. A Tape is a strip of samples that tones and
// noise are laid onto; the recipes below draw one tape for each effect and instrument.
export const RATE = 32000;

const TAU = Math.PI * 2;
const WAVES = {
  sin: (p) => Math.sin(p * TAU),
  tri: (p) => 1 - 4 * Math.abs(((p + 0.25) % 1) - 0.5),
  saw: (p) => 2 * (p % 1) - 1,
  sqr: (p) => (p % 1 < 0.5 ? 0.7 : -0.7),
};
const note = (midi) => 440 * 2 ** ((midi - 69) / 12);

export class Tape {
  constructor(seconds) {
    this.data = new Float32Array(Math.ceil(seconds * RATE));
    this.seed = 12345;
  }

  // Same noise every time, so a recipe always gives the same sound.
  rnd() {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
    return this.seed / 0x7fffffff;
  }

  // at, len seconds   f -> to pitch glide   a attack   k how fast it dies away
  tone({ at = 0, len = 0.2, f, to = f, wave = 'sin', vol = 0.5, a = 0.003, k = 5, vib = 0, vibf = 6, bend = 1, tail = 0.01 }) {
    const { data } = this;
    const osc = WAVES[wave];
    const from = Math.floor(at * RATE);
    const n = Math.min(Math.floor(len * RATE), data.length - from);
    const ratio = to / f;
    const glide = ratio ** (1 / (len * RATE));
    const fade = Math.exp(-k / (len * RATE));
    let hz = f / RATE;
    let env = vol;
    let p = 0;
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      if (bend !== 1) hz = (f * ratio ** ((t / len) ** bend)) / RATE;
      else if (ratio !== 1) hz *= glide;
      p += vib ? hz * (1 + vib * Math.sin(t * vibf * TAU)) : hz;
      if (t > a) env *= fade;
      data[from + i] += osc(p) * env * Math.min(1, t / a, (len - t) / tail);
    }
    return this;
  }

  // Noise through a filter whose cutoff glides from f to `to`.
  hiss({ at = 0, len = 0.2, f, to = f, q = 0.9, mode = 'lp', vol = 0.5, a = 0.002, k = 5, mid = null }) {
    const { data } = this;
    const from = Math.floor(at * RATE);
    const n = Math.min(Math.floor(len * RATE), data.length - from);
    let low = 0;
    let band = 0;
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      const x = t / len;
      const cut = mid === null ? f * (to / f) ** x : x < 0.5 ? f * (mid / f) ** (x * 2) : mid * (to / mid) ** (x * 2 - 1);
      const g = 2 * Math.sin(Math.min(0.24, cut / (RATE * 2)) * Math.PI);
      const w = this.rnd() * 2 - 1;
      let high = 0;
      for (let j = 0; j < 2; j++) {
        low += g * band;
        high = w - low - q * band;
        band += g * high;
      }
      const env = Math.min(1, t / a) * Math.exp(-k * Math.max(0, x - a / len)) * Math.min(1, (len - t) / 0.01);
      data[from + i] += (mode === 'lp' ? low : mode === 'hp' ? high : band) * env * vol;
    }
    return this;
  }

  // A plucked string (Karplus-Strong): a burst of noise that keeps averaging itself.
  pluck({ at = 0, len = 1, f, vol = 0.6, bright = 0.5, damp = 0.996 }) {
    const { data } = this;
    const from = Math.floor(at * RATE);
    const n = Math.min(Math.floor(len * RATE), data.length - from);
    const period = RATE / f - 0.5;
    const size = Math.floor(period);
    const frac = period - size;
    const ring = new Float32Array(size + 1);
    let prev = 0;
    for (let i = 0; i <= size; i++) ring[i] = prev = prev * (1 - bright) + (this.rnd() * 2 - 1) * bright;
    let mean = 0;
    for (const v of ring) mean += v / ring.length;
    for (let i = 0; i <= size; i++) ring[i] -= mean;
    let at0 = 0;
    let last = 0;
    for (let i = 0; i < n; i++) {
      // The delay is a whole number of samples plus a fraction, or the string is out of tune.
      const near = ring[(at0 + 1) % (size + 1)];
      const v = near + (ring[at0] - near) * frac;
      data[from + i] += v * vol * Math.min(1, (n - i) / 400);
      ring[at0] = (v + last) * 0.5 * damp;
      last = v;
      at0 = (at0 + 1) % (size + 1);
    }
    return this;
  }

  // Struck metal or glass: partials that do not line up.
  bell({ at = 0, len = 0.8, f, vol = 0.4, parts = [[1, 1], [2.76, 0.5], [5.4, 0.25]], k = 6 }) {
    for (const [r, v] of parts) if (f * r < RATE * 0.45) this.tone({ at, len: len / (0.7 + r * 0.3), f: f * r, vol: vol * v, a: 0.001, k });
    return this;
  }

  brass({ at = 0, len = 0.3, f, to = f, vol = 0.4, vib = 0.004, a = 0.03, k = 1.2, bright = 5, bend = 1 }) {
    for (let h = 1; h <= bright; h++) this.tone({ at, len, f: f * h, to: to * h, vol: (vol / h ** 1.05), a: a * (1 + h * 0.25), k: k + h * 0.12, vib, vibf: 5.5, tail: 0.04, bend });
    return this;
  }

  drive(k) {
    const { data } = this;
    const top = Math.tanh(k);
    for (let i = 0; i < data.length; i++) data[i] = Math.tanh(data[i] * k) / top;
    return this;
  }

  // Sets the loudness an ear would notice: the loudest stretch of 40 ms, with deep
  // rumble counted less, brought to the same level for every sound.
  level(want) {
    const { data } = this;
    const win = Math.floor(RATE * 0.04);
    let low = 0;
    let sum = 0;
    let loud = 1e-9;
    let peak = 1e-9;
    const sq = new Float32Array(win);
    for (let i = 0; i < data.length; i++) {
      low += (data[i] - low) * 0.07;
      const v = data[i] - low * 0.75;
      const j = i % win;
      sum += v * v - sq[j];
      sq[j] = v * v;
      loud = Math.max(loud, sum);
      peak = Math.max(peak, Math.abs(data[i]));
    }
    const gain = Math.min(want / Math.sqrt(loud / Math.min(win, data.length)), 0.98 / peak);
    for (let i = 0; i < data.length; i++) data[i] *= gain;
    return this;
  }
}

const tape = (s) => new Tape(s);
const seq = (list, fn) => list.forEach(fn);

// name: [loudness 0..1, shortest gap between two of them, how much the pitch varies, recipe]
export const SOUNDS = {
  // ---- interface
  click: [0.16, 0.03, 0.04, () => tape(0.07).tone({ len: 0.06, f: 880, to: 520, wave: 'tri', k: 7 }).hiss({ len: 0.02, f: 2600, mode: 'bp', vol: 0.3 })],
  back: [0.15, 0.03, 0.03, () => tape(0.1).tone({ len: 0.09, f: 620, to: 330, wave: 'tri', k: 6 })],
  open: [0.14, 0.1, 0.03, () => tape(0.2).hiss({ len: 0.18, f: 700, to: 2600, mode: 'bp', a: 0.06, k: 4 }).tone({ at: 0.03, len: 0.12, f: 330, to: 495, wave: 'tri', vol: 0.3 })],
  page: [0.12, 0.05, 0.08, () => tape(0.14).hiss({ len: 0.13, f: 1500, to: 3800, mode: 'bp', a: 0.03, k: 5 })],
  menu: [0.15, 0.05, 0.03, () => tape(0.16).tone({ len: 0.06, f: 440, to: 660, wave: 'tri' }).tone({ at: 0.05, len: 0.09, f: 620, to: 930, wave: 'tri' })],
  arm: [0.16, 0.05, 0.02, () => tape(0.2).tone({ len: 0.18, f: 520, to: 1040, wave: 'tri', k: 3 }).tone({ len: 0.18, f: 780, to: 1560, vol: 0.25, k: 3 })],
  ready: [0.12, 0.2, 0.01, () => tape(0.6).bell({ f: 1318, len: 0.55 }).bell({ at: 0.09, f: 1760, len: 0.5, vol: 0.3 })],
  nope: [0.17, 0.12, 0.02, () => tape(0.26).tone({ len: 0.09, f: 196, to: 160, wave: 'sqr', k: 2 }).tone({ at: 0.11, len: 0.13, f: 156, to: 120, wave: 'sqr', k: 2 })],
  hint: [0.12, 0.2, 0, () => tape(0.5).tone({ len: 0.16, f: note(76), wave: 'tri' }).tone({ at: 0.12, len: 0.34, f: note(81), wave: 'tri' })],
  meet: [0.17, 0.3, 0, () => tape(0.7).brass({ len: 0.12, f: note(57) }).brass({ at: 0.14, len: 0.12, f: note(57) }).brass({ at: 0.28, len: 0.4, f: note(63), vib: 0.012 })],
  start: [0.2, 0.3, 0, () => { const t = tape(0.8); seq([[0, 67, 0.1], [0.11, 72, 0.1], [0.22, 76, 0.1], [0.33, 79, 0.42]], ([at, m, len]) => t.brass({ at, len, f: note(m) })); return t.tone({ at: 0.33, len: 0.3, f: 130, to: 70, vol: 0.6 }); }],
  buy: [0.17, 0.1, 0, () => { const t = tape(0.7); seq([84, 88, 91, 96], (m, i) => t.bell({ at: i * 0.06, f: note(m), len: 0.45, vol: 0.35 })); return t; }],
  door: [0.2, 0.2, 0.03, () => tape(0.4).hiss({ len: 0.22, f: 380, to: 900, mode: 'bp', a: 0.1, vol: 0.4, k: 2 }).tone({ at: 0.22, len: 0.16, f: 110, to: 52, vol: 0.9 }).hiss({ at: 0.22, len: 0.09, f: 1200, to: 300, vol: 0.7 })],
  star: [0.2, 0.05, 0, () => tape(1.1).bell({ f: note(84), len: 1 }).bell({ at: 0.02, f: note(91), len: 0.7, vol: 0.2 }).hiss({ len: 0.05, f: 5200, mode: 'hp', vol: 0.2 }).tone({ len: 0.14, f: 180, to: 70, vol: 0.5 })],

  // ---- the player's work
  build: [0.2, 0.05, 0.05, () => { const t = tape(0.42); seq([0, 0.12], (at) => t.hiss({ at, len: 0.03, f: 1900, mode: 'bp', vol: 0.8 }).tone({ at, len: 0.07, f: 300, to: 190, wave: 'tri', vol: 0.6 })); return t.tone({ at: 0.24, len: 0.17, f: 150, to: 62, vol: 0.9 }).hiss({ at: 0.24, len: 0.12, f: 900, to: 250, vol: 0.6 }); }],
  upgrade: [0.2, 0.05, 0.01, () => { const t = tape(0.75); seq([74, 78, 81, 86], (m, i) => t.brass({ at: i * 0.065, len: i === 3 ? 0.4 : 0.09, f: note(m), vol: 0.3, bright: 3, a: 0.012 }).bell({ at: i * 0.065, f: note(m + 12), len: 0.4, vol: 0.16 })); return t; }],
  ultimate: [0.24, 0.05, 0, () => { const t = tape(1.4); seq([62, 69, 74, 78, 81, 86], (m, i) => t.brass({ at: i * 0.07, len: 1.2 - i * 0.07, f: note(m), vol: 0.2, bright: 4 }).bell({ at: 0.3 + i * 0.07, f: note(m + 24), len: 0.6, vol: 0.12 })); return t.tone({ at: 0.42, len: 0.5, f: 110, to: 45, vol: 0.7 }); }],
  coins: [0.17, 0.08, 0.05, () => { const t = tape(0.5); for (let i = 0; i < 6; i++) t.bell({ at: i * 0.05 + t.rnd() * 0.02, f: 1900 + t.rnd() * 1300, len: 0.16, vol: 0.4, parts: [[1, 1], [2.4, 0.4]] }); return t; }],
  coin: [0.075, 0.05, 0.06, () => tape(0.2).tone({ len: 0.05, f: 1568, wave: 'tri', k: 3 }).tone({ at: 0.045, len: 0.15, f: 2093, wave: 'tri', k: 5 })],
  rally: [0.15, 0.1, 0.02, () => tape(0.35).brass({ len: 0.09, f: note(67) }).brass({ at: 0.1, len: 0.24, f: note(72) })],
  bells: [0.1, 0.5, 0, () => tape(1).bell({ f: note(81), len: 0.8 }).bell({ at: 0.16, f: note(86), len: 0.8 })],
  warhorn: [0.24, 0.5, 0.01, () => { const t = tape(1.25); seq([0, 0.17, 0.34], (at) => t.tone({ at, len: 0.2, f: 130, to: 55, vol: 0.8 }).hiss({ at, len: 0.05, f: 900, vol: 0.4 })); return t.brass({ at: 0.34, len: 0.85, f: note(50), vol: 0.36, bright: 7 }).brass({ at: 0.36, len: 0.83, f: note(57), vol: 0.26, bright: 6 }); }],
  gong: [0.3, 1, 0, () => { const t = tape(2.4); seq([[98, 1], [147, 0.7], [207, 0.5], [311, 0.4], [466, 0.25], [830, 0.12]], ([f, v]) => t.tone({ len: 2.3, f, to: f * 0.985, vol: v * 0.4, k: 4, a: 0.006 })); return t.tone({ len: 0.4, f: 120, to: 40, vol: 0.8 }).hiss({ len: 0.5, f: 2400, to: 500, vol: 0.2, k: 6 }); }],

  // ---- shots
  arrow: [0.075, 0.05, 0.14, () => tape(0.18).pluck({ len: 0.12, f: 230, bright: 0.8, damp: 0.93, vol: 0.8 }).hiss({ at: 0.01, len: 0.14, f: 3000, to: 1000, mode: 'bp', vol: 0.4, a: 0.02 })],
  sniper: [0.14, 0.05, 0.06, () => tape(0.35).pluck({ len: 0.3, f: 120, bright: 0.9, damp: 0.95, vol: 0.9 }).hiss({ len: 0.16, f: 4200, to: 900, mode: 'bp', vol: 0.6 }).tone({ len: 0.1, f: 210, to: 80, vol: 0.5 })],
  bolt: [0.095, 0.05, 0.1, () => tape(0.26).tone({ len: 0.22, f: 980, to: 310, wave: 'tri', vib: 0.05, vibf: 34, k: 4 }).tone({ len: 0.2, f: 1470, to: 465, vol: 0.22, k: 4 })],
  cannon: [0.2, 0.06, 0.08, () => tape(0.45).tone({ len: 0.36, f: 150, to: 42, vol: 1 }).hiss({ len: 0.26, f: 2200, to: 220, vol: 0.9, k: 6 }).drive(1.6)],
  mortar: [0.25, 0.08, 0.05, () => tape(0.6).tone({ len: 0.5, f: 120, to: 34, vol: 1 }).hiss({ len: 0.36, f: 1500, to: 160, vol: 0.9, k: 5 }).drive(1.8)],
  shard: [0.08, 0.05, 0.12, () => tape(0.2).bell({ f: 2093, len: 0.16, parts: [[1, 1], [1.31, 0.7], [1.72, 0.5]], k: 6 }).hiss({ len: 0.05, f: 6000, mode: 'hp', vol: 0.18 })],
  lance: [0.17, 0.08, 0.05, () => tape(0.5).hiss({ len: 0.26, f: 6500, to: 1500, mode: 'bp', vol: 0.8, k: 4 }).tone({ len: 0.24, f: 2600, to: 700, vol: 0.35 }).bell({ at: 0.05, f: 2637, len: 0.4, vol: 0.2, parts: [[1, 1], [1.5, 0.6]] })],
  flask: [0.09, 0.06, 0.1, () => tape(0.2).tone({ len: 0.13, f: 300, to: 560, k: 4 }).hiss({ len: 0.14, f: 700, to: 1700, mode: 'bp', vol: 0.4, a: 0.03 })],
  zap: [0.13, 0.2, 0.06, () => tape(0.42).tone({ len: 0.4, f: 180, to: 760, wave: 'saw', vol: 0.3, vib: 0.03, vibf: 40, k: 2.4 }).tone({ len: 0.4, f: 360, to: 1520, vol: 0.4, k: 2.4 })],
  fire: [0.085, 0.3, 0.1, () => { const t = tape(0.56).hiss({ len: 0.55, f: 500, mid: 1300, to: 600, mode: 'bp', vol: 0.8, a: 0.12, k: 1.4 }); for (let i = 0; i < 9; i++) t.hiss({ at: t.rnd() * 0.45, len: 0.012, f: 2600, mode: 'bp', vol: 1 }); return t; }],

  // ---- hits
  hitArrow: [0.06, 0.05, 0.2, () => tape(0.08).tone({ len: 0.06, f: 380, to: 170, wave: 'tri' }).hiss({ len: 0.03, f: 1500, mode: 'bp', vol: 0.6 })],
  crit: [0.17, 0.08, 0.05, () => tape(0.3).tone({ len: 0.1, f: 520, to: 140, wave: 'tri', vol: 0.8 }).hiss({ len: 0.08, f: 3200, to: 900, mode: 'bp', vol: 0.8 }).bell({ at: 0.01, f: 1568, len: 0.26, vol: 0.3 })],
  hitBolt: [0.07, 0.05, 0.12, () => tape(0.16).hiss({ len: 0.13, f: 3400, to: 800, mode: 'bp', vol: 0.6 }).tone({ len: 0.12, f: 740, to: 240, vol: 0.4 })],
  hitShard: [0.065, 0.06, 0.15, () => { const t = tape(0.24); for (let i = 0; i < 4; i++) t.bell({ at: i * 0.022, f: 2300 + t.rnd() * 2200, len: 0.13, vol: 0.4, parts: [[1, 1], [1.6, 0.4]] }); return t; }],
  boom: [0.23, 0.06, 0.12, () => tape(0.7).hiss({ len: 0.6, f: 3000, to: 160, vol: 1, k: 6 }).tone({ len: 0.4, f: 130, to: 36, vol: 0.9 }).drive(1.7)],
  bigboom: [0.3, 0.1, 0.08, () => { const t = tape(1.15).hiss({ len: 1.05, f: 2600, to: 90, vol: 1, k: 5 }).tone({ len: 0.7, f: 105, to: 28, vol: 1 }); for (let i = 0; i < 8; i++) t.hiss({ at: 0.2 + t.rnd() * 0.6, len: 0.03, f: 1100, mode: 'bp', vol: 0.5 }); return t.drive(1.9); }],
  crack: [0.09, 0.05, 0.2, () => tape(0.26).hiss({ len: 0.22, f: 2600, to: 260, vol: 0.9, k: 6 }).tone({ len: 0.18, f: 190, to: 60, vol: 0.6 })],
  smash: [0.11, 0.06, 0.1, () => { const t = tape(0.55); for (let i = 0; i < 8; i++) t.bell({ at: t.rnd() * 0.09, f: 2200 + t.rnd() * 3200, len: 0.12, vol: 0.35, parts: [[1, 1], [1.5, 0.5]] }); for (let i = 0; i < 5; i++) t.tone({ at: 0.1 + i * 0.075 + t.rnd() * 0.03, len: 0.07, f: 260 + t.rnd() * 220, to: 620 + t.rnd() * 300, vol: 0.3 }); return t; }],

  // ---- goodbyes
  splat: [0.095, 0.05, 0.2, () => tape(0.2).hiss({ len: 0.12, f: 1300, to: 260, vol: 0.8 }).tone({ len: 0.13, f: 540, to: 230, wave: 'tri', vol: 0.5, vib: 0.06, vibf: 28 })],
  squish: [0.14, 0.06, 0.18, () => tape(0.32).hiss({ len: 0.22, f: 420, mid: 1700, to: 380, mode: 'bp', vol: 0.8, k: 3 }).tone({ at: 0.02, len: 0.14, f: 170, to: 430, vol: 0.7 }).tone({ at: 0.14, len: 0.13, f: 230, to: 520, vol: 0.4 })],
  bones: [0.11, 0.06, 0.14, () => { const t = tape(0.36); for (let i = 0; i < 7; i++) t.tone({ at: i * 0.042 + t.rnd() * 0.015, len: 0.04, f: 720 + t.rnd() * 900, wave: 'tri', vol: 0.6 - i * 0.05, k: 7 }); return t; }],
  stone: [0.15, 0.08, 0.1, () => { const t = tape(0.45); for (let i = 0; i < 6; i++) t.hiss({ at: i * 0.05 + t.rnd() * 0.02, len: 0.06, f: 700 + t.rnd() * 600, mode: 'bp', vol: 0.9 - i * 0.1 }); return t.tone({ len: 0.2, f: 150, to: 60, vol: 0.7 }); }],
  ghost: [0.1, 0.1, 0.1, () => tape(0.6).tone({ len: 0.55, f: 480, to: 1250, vib: 0.03, vibf: 9, a: 0.08, k: 2.2, vol: 0.6 }).tone({ len: 0.55, f: 486, to: 1262, vib: 0.03, vibf: 8, a: 0.08, k: 2.2, vol: 0.4 })],
  heavy: [0.2, 0.08, 0.08, () => tape(0.55).tone({ len: 0.24, f: 190, to: 90, wave: 'saw', vol: 0.35, vib: 0.05, vibf: 22, k: 2.5 }).tone({ at: 0.18, len: 0.34, f: 100, to: 36, vol: 1 }).hiss({ at: 0.18, len: 0.22, f: 600, to: 140, vol: 0.8 }).drive(1.4)],
  squeak: [0.085, 0.06, 0.12, () => tape(0.18).tone({ len: 0.15, f: 1500, to: 2500, wave: 'tri', vib: 0.05, vibf: 38, k: 3 })],
  bawk: [0.17, 0.08, 0.1, () => tape(0.42).tone({ len: 0.07, f: 540, to: 700, wave: 'saw', vol: 0.4, k: 2 }).tone({ at: 0.1, len: 0.06, f: 580, to: 760, wave: 'saw', vol: 0.4, k: 2 }).tone({ at: 0.19, len: 0.21, f: 700, to: 1180, wave: 'saw', vol: 0.5, vib: 0.04, vibf: 30, k: 2.4, bend: 0.4 })],
  cluck: [0.15, 0.08, 0.14, () => tape(0.2).tone({ len: 0.06, f: 560, to: 760, wave: 'saw', vol: 0.5, k: 3 }).tone({ at: 0.09, len: 0.09, f: 620, to: 900, wave: 'saw', vol: 0.5, k: 3, bend: 0.5 })],
  oof: [0.11, 0.15, 0.14, () => tape(0.26).tone({ len: 0.17, f: 260, to: 130, wave: 'saw', vol: 0.35, a: 0.02 }).tone({ len: 0.17, f: 520, to: 260, vol: 0.3, a: 0.02 }).tone({ at: 0.13, len: 0.11, f: 120, to: 60, vol: 0.7 })],

  // ---- melee, monsters, magic
  clang: [0.055, 0.09, 0.18, () => tape(0.16).bell({ f: 1760, len: 0.14, parts: [[1, 1], [1.48, 0.8], [2.09, 0.6], [2.56, 0.4]], k: 6 }).hiss({ len: 0.02, f: 5000, mode: 'hp', vol: 0.3 })],
  thud: [0.19, 0.1, 0.08, () => tape(0.35).tone({ len: 0.3, f: 125, to: 42, vol: 1 }).hiss({ len: 0.1, f: 900, to: 260, vol: 0.8 }).drive(1.4)],
  boing: [0.18, 0.2, 0.04, () => tape(0.55).tone({ len: 0.5, f: 150, to: 520, wave: 'tri', vib: 0.22, vibf: 17, k: 3 }).tone({ len: 0.5, f: 300, to: 1040, vib: 0.22, vibf: 17, vol: 0.2, k: 3 })],
  land: [0.28, 0.2, 0.04, () => tape(0.7).hiss({ len: 0.5, f: 1100, to: 130, vol: 1, k: 5 }).tone({ len: 0.45, f: 110, to: 34, vol: 1 }).tone({ at: 0.08, len: 0.18, f: 160, to: 480, vol: 0.5 }).tone({ at: 0.24, len: 0.16, f: 220, to: 560, vol: 0.35 }).drive(1.4)],
  horn: [0.24, 0.3, 0.02, () => tape(1.05).brass({ len: 0.2, f: note(53), vib: 0.02, bright: 8 }).brass({ at: 0.22, len: 0.78, f: note(58), to: note(56.4), vib: 0.025, bright: 8, bend: 3 }).drive(1.5)],
  roar: [0.32, 0.5, 0.04, () => { const t = tape(1.6); t.tone({ len: 1.5, f: 74, to: 58, wave: 'saw', vol: 0.6, vib: 0.16, vibf: 23, a: 0.12, k: 1.6 }).tone({ len: 1.5, f: 151, to: 112, wave: 'saw', vol: 0.4, vib: 0.13, vibf: 31, a: 0.12, k: 1.8 }); return t.hiss({ len: 1.5, f: 500, mid: 1500, to: 300, mode: 'bp', vol: 0.8, a: 0.15, k: 1.6 }).drive(2.2); }],
  breath: [0.26, 0.3, 0.05, () => { const t = tape(1.2).hiss({ len: 1.15, f: 350, mid: 2000, to: 320, mode: 'bp', vol: 1, a: 0.16, k: 1.4 }).hiss({ len: 1.15, f: 160, mid: 500, to: 120, vol: 0.9, a: 0.16, k: 1.4 }); for (let i = 0; i < 16; i++) t.hiss({ at: 0.15 + t.rnd() * 0.85, len: 0.015, f: 2400, mode: 'bp', vol: 1 }); return t; }],
  freeze: [0.25, 0.3, 0, () => { const t = tape(1.5).hiss({ len: 1, f: 2500, to: 8000, mode: 'bp', vol: 0.5, a: 0.2, k: 3 }).tone({ len: 0.5, f: 95, to: 36, vol: 0.9 }); seq([96, 91, 88, 84, 79, 76], (m, i) => t.bell({ at: 0.05 + i * 0.07, f: note(m), len: 0.7, vol: 0.3, parts: [[1, 1], [1.5, 0.4], [2.76, 0.3]] })); return t; }],
  chill: [0.12, 0.3, 0.05, () => { const t = tape(0.7).hiss({ len: 0.5, f: 3000, to: 7000, mode: 'bp', vol: 0.4, a: 0.1, k: 4 }); seq([91, 88, 84], (m, i) => t.bell({ at: i * 0.06, f: note(m), len: 0.45, vol: 0.3 })); return t; }],
  charge: [0.2, 0.3, 0.02, () => { const t = tape(0.95); seq([[0, 67, 0.08], [0.1, 67, 0.08], [0.2, 67, 0.08], [0.3, 72, 0.4]], ([at, m, len]) => t.brass({ at, len, f: note(m) })); return t.hiss({ at: 0.36, len: 0.55, f: 700, mid: 1100, to: 650, mode: 'bp', q: 0.35, vol: 0.5, a: 0.1, k: 2 }); }],
  whistle: [0.13, 0.3, 0.03, () => tape(0.75).tone({ len: 0.7, f: 2200, to: 420, vol: 0.5, a: 0.1, k: 1.4 }).hiss({ len: 0.7, f: 3200, to: 700, mode: 'bp', vol: 0.4, a: 0.1, k: 1.4 })],
  leak: [0.27, 0.12, 0.02, () => tape(0.75).tone({ len: 0.26, f: 145, to: 50, vol: 1 }).hiss({ len: 0.14, f: 1500, to: 400, vol: 0.9 }).brass({ at: 0.1, len: 0.17, f: note(64), vol: 0.35 }).brass({ at: 0.28, len: 0.42, f: note(58), to: note(57), vol: 0.35, vib: 0.02 })],
  poof: [0.12, 0.08, 0.12, () => tape(0.24).hiss({ len: 0.22, f: 600, mid: 2200, to: 900, mode: 'bp', vol: 0.8, a: 0.03, k: 4 })],
  splash: [0.12, 0.05, 0.15, () => tape(0.24).hiss({ len: 0.2, f: 2200, to: 700, mode: 'bp', vol: 0.8, a: 0.008 }).tone({ at: 0.03, len: 0.08, f: 480, to: 1150, vol: 0.4 })],
  steam: [0.13, 0.2, 0.08, () => tape(0.75).hiss({ len: 0.7, f: 5200, to: 2600, mode: 'hp', vol: 0.7, a: 0.03, k: 4 })],
  pop: [0.05, 0.1, 0.16, () => tape(0.07).tone({ len: 0.06, f: 420, to: 760 })],
  heal: [0.09, 0.1, 0.04, () => { const t = tape(0.45); seq([84, 88, 91], (m, i) => t.tone({ at: i * 0.055, len: 0.26, f: note(m), wave: 'tri' })); return t; }],
  chant: [0.11, 0.2, 0.05, () => { const t = tape(0.75); seq([60, 67, 72, 76], (m, i) => t.tone({ at: i * 0.05, len: 0.6, f: note(m), wave: 'tri', a: 0.08, k: 3, vib: 0.012, vol: 0.4 })); return t; }],
  spin: [0.12, 0.08, 0.1, () => tape(0.28).hiss({ len: 0.26, f: 500, mid: 2100, to: 500, mode: 'bp', vol: 0.9, a: 0.06, k: 2 })],
  dig: [0.08, 0.1, 0.12, () => { const t = tape(0.32); for (let i = 0; i < 6; i++) t.hiss({ at: i * 0.045, len: 0.05, f: 500 + t.rnd() * 500, mode: 'bp', vol: 0.8 }); return t; }],
  // Paced like the picture: nine quick blasts, then the big one.
  finale: [0.34, 1, 0, () => { const t = tape(2.9); for (let i = 0; i < 9; i++) t.hiss({ at: i * 0.13, len: 0.3, f: 2300, to: 200, vol: 0.4, k: 6 }).tone({ at: i * 0.13, len: 0.22, f: 130 + (i % 3) * 14, to: 48, vol: 0.4 }); return t.hiss({ at: 1.2, len: 1.6, f: 2800, to: 80, vol: 1, k: 5 }).tone({ at: 1.2, len: 1, f: 100, to: 27, vol: 1 }).drive(1.7); }],

  // ---- the end of a stage
  win: [0.24, 1, 0, () => { const t = tape(3.2); const play = (at, len, ...ms) => ms.forEach((m, i) => t.brass({ at, len, f: note(m), vol: i ? 0.2 : 0.34, bright: 6 })); play(0, 0.13, 67, 60); play(0.15, 0.13, 67, 60); play(0.3, 0.13, 67, 60); play(0.45, 0.36, 72, 64); play(0.83, 0.2, 69, 60); play(1.05, 0.2, 71, 62); play(1.27, 1.7, 76, 72, 67, 60); seq([84, 88, 91, 96, 100], (m, i) => t.bell({ at: 1.3 + i * 0.09, f: note(m), len: 0.9, vol: 0.14 })); seq([0, 0.15, 0.3, 0.45, 1.27], (at) => t.tone({ at, len: 0.24, f: 130, to: 52, vol: 0.55 })); return t; }],
  lose: [0.22, 1, 0, () => tape(2.6).brass({ len: 0.34, f: note(58), vib: 0.012 }).brass({ at: 0.38, len: 0.34, f: note(57), vib: 0.012 }).brass({ at: 0.76, len: 0.34, f: note(56), vib: 0.012 }).brass({ at: 1.14, len: 1.35, f: note(55), to: note(53.4), vib: 0.05, k: 1.6, bend: 2 })],
};

// name: [loudness, midi pitch it was recorded at, recipe]
export const INSTRUMENTS = {
  lute45: [0.2, 45, () => tape(1.5).pluck({ len: 1.5, f: note(45), bright: 0.45, damp: 0.9985 })],
  lute57: [0.2, 57, () => tape(1.4).pluck({ len: 1.4, f: note(57), bright: 0.5, damp: 0.998 })],
  lute69: [0.2, 69, () => tape(1.2).pluck({ len: 1.2, f: note(69), bright: 0.55, damp: 0.997 })],
  lute81: [0.2, 81, () => tape(0.9).pluck({ len: 0.9, f: note(81), bright: 0.6, damp: 0.996 })],
  flute69: [0.17, 69, () => tape(2.6).tone({ len: 2.6, f: 440, vol: 0.6, a: 0.05, k: 0.5, vib: 0.006, vibf: 5 }).tone({ len: 2.6, f: 880, vol: 0.14, a: 0.06, k: 0.6, vib: 0.006, vibf: 5 }).tone({ len: 2.6, f: 1320, vol: 0.05, a: 0.05, k: 1 }).hiss({ len: 2.6, f: 1700, mode: 'bp', vol: 0.03, a: 0.03, k: 1 })],
  flute81: [0.16, 81, () => tape(2.6).tone({ len: 2.6, f: 880, vol: 0.6, a: 0.04, k: 0.5, vib: 0.006, vibf: 5 }).tone({ len: 2.6, f: 1760, vol: 0.09, a: 0.05, k: 0.6, vib: 0.006, vibf: 5 }).hiss({ len: 2.6, f: 2600, mode: 'bp', vol: 0.03, a: 0.03, k: 1 })],
  bell81: [0.16, 81, () => tape(1.8).bell({ f: 880, len: 1.8, parts: [[1, 1], [2, 0.35], [3.01, 0.3], [4.2, 0.12]], k: 5 })],
  brass57: [0.2, 57, () => tape(1.8).brass({ len: 1.8, f: 220, a: 0.025, k: 1, bright: 7 })],
  brass69: [0.2, 69, () => tape(1.8).brass({ len: 1.8, f: 440, a: 0.02, k: 1, bright: 6 })],
  dum: [0.22, 0, () => tape(0.4).tone({ len: 0.38, f: 118, to: 62, vol: 1, k: 6 }).hiss({ len: 0.03, f: 700, vol: 0.4 })],
  tak: [0.13, 0, () => tape(0.14).tone({ len: 0.1, f: 330, to: 230, wave: 'tri', vol: 0.5, k: 7 }).hiss({ len: 0.06, f: 1900, mode: 'bp', vol: 0.7 })],
  shake: [0.06, 0, () => tape(0.08).hiss({ len: 0.07, f: 5200, mode: 'hp', vol: 0.5, a: 0.012 })],
  war: [0.3, 0, () => tape(0.7).tone({ len: 0.66, f: 92, to: 40, vol: 1, k: 5 }).hiss({ len: 0.1, f: 500, vol: 0.5 }).drive(1.5)],
};

export function render(name) {
  const made = SOUNDS[name] ?? INSTRUMENTS[name];
  return made.at(-1)().level(made[0]).data;
}
