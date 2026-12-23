// The camera looks down at an angle, so circles on the ground appear squashed.
// Every range, splash and pool uses this same metric, which is also what the
// renderer draws: if a ring covers a monster on screen, it covers it here.
export const SQUASH = 0.82;
const K = 1 / (SQUASH * SQUASH);

export const near2 = (ax, ay, bx, by) => {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy * K;
};

export const within = (a, b, r) => near2(a.x, a.y, b.x, b.y) <= r * r;

export const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const lerp = (a, b, t) => a + (b - a) * t;

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
