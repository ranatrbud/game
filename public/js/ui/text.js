// Numbers and moods turned into words.
const r = Math.round;
const pct = (v) => `${r(v * 100)}%`;

// What a tower can do, as [icon, text] pairs.
export function statLines(s) {
  const out = [];
  if (s.unit) {
    out.push(['heart', `${s.unit.hp}`], ['sword', `${r(s.unit.dmg[0])}-${r(s.unit.dmg[1])}`]);
    if (s.unit.armor) out.push(['shield', pct(s.unit.armor)]);
    out.push(['clock', `${r(s.respawn)}s`]);
    return out;
  }
  if (s.beam) out.push(['sword', `${r(s.beam.from)}-${r(s.beam.to)}/s`]);
  else if (s.flame) out.push(['sword', `${r(s.flame.dps)}/s`]);
  else if (s.aura) out.push(['sword', `${r(s.aura.dps)}/s`], ['freeze', `-${pct(1 - s.aura.slow)}`]);
  else out.push(['sword', `${r(s.dmg[0])}-${r(s.dmg[1])}${s.multi ? ` x${s.multi}` : ''}`], ['clock', `${s.rate.toFixed(1)}s`]);
  if (s.pool) out.push(['drop', `${r(s.pool.dps)}/s`]);
  if (s.slow) out.push(['freeze', `-${pct(1 - s.slow.mul)}`]);
  out.push(['range', `${r(s.range)}`]);
  return out;
}

export const speedWord = (v) => (v < 28 ? 'Slow' : v < 45 ? 'Normal' : v < 64 ? 'Quick' : 'Very fast');
export const guardWord = (v) => (v <= 0 ? 'None' : v <= 0.3 ? 'Light' : v <= 0.6 ? 'Medium' : 'Heavy');
export const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

export const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

export const LOST = [
  'The town is fine. It is just somewhere else now.',
  'Your towers did their best. Their best was not great.',
  'The monsters rated their visit five stars.',
  'Somewhere, a chicken is very disappointed in you.',
  'The gate says it needs a minute.',
  'Good news: the monsters loved the tour.',
];

export const WON = {
  3: ['Flawless. Even the chickens are clapping.', 'The gate did not get a single scratch. Well, almost.', 'The monsters have asked for a refund.'],
  2: ['Solid work. The gate has a few new dents.', 'The town sleeps well tonight. Mostly.'],
  1: ['You survived. The gate would like a word.', 'A win is a win. Please do not look at the gate.'],
};
