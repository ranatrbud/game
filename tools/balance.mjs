// Plays every stage many times with pretend players and prints how it went:
//   npm run balance                      all stages, every kind of player
//   npm run balance -- 7 8 --runs 200    some stages, more runs
//   npm run balance -- 7 --waves 1       hearts lost and gold earned, wave by wave
//   npm run balance -- 9 --towers 1      which towers get bought and what they do for the money
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { Rng } from '../public/js/core/rng.js';
import { LEVELS } from '../public/js/data/levels.js';
import { computeMods } from '../public/js/data/upgrades.js';
import { World } from '../public/js/sim/world.js';
import { Novice, Planner, spendStars } from './bots.mjs';

const STEP = 1 / 30;

// Stars a player of this kind has collected before reaching the stage.
const PURSE = { novice: 1.8, casual: 2.1, planner: 2.4, expert: 3 };
const MIND = {
  casual: { noise: 0.9, sight: 0.5, brave: Infinity, react: 1.6, aim: 0.6 },
  planner: {},
  expert: { noise: 0.1 },
};

export function play(level, who, seed, over = {}) {
  const rng = new Rng(seed * 7919 + level.id);
  const stars = Math.round((over.stars ?? PURSE[who]) * (level.id - 1));
  const owned = spendStars(stars, rng);
  const w = new World(level, { mods: computeMods(owned), seed, unlocked: level.id, quiet: true });
  const lost = {};
  w.lostTo = lost;
  const holes = new Array(level.waves.length + 1).fill(0);
  const leak = w.leak.bind(w);
  w.leak = (e) => {
    const n = Math.min(w.hearts, e.hearts);
    lost[e.type] = (lost[e.type] ?? 0) + n;
    holes[w.wave] += n;
    leak(e);
  };
  const bot = who === 'novice' ? new Novice(w, rng) : new Planner(w, rng, { ...MIND[who], ...over.mind });
  const purse = [];
  const dt = over.dt ?? STEP;
  while (w.active && w.time < 2400) {
    bot.act(dt);
    if (w.wave !== purse.length) purse.push(w.stats.earned + level.gold);
    w.step(dt);
  }
  return {
    won: w.phase === 'won', stars: w.phase === 'won' ? w.stars : 0, hearts: w.hearts, wave: w.wave, time: w.time, lost, holes, purse,
    gold: w.gold, owned, team: w.towers.map((t) => ({ kind: t.kind, form: `${t.kind}${t.branch ?? t.tier}`, spent: t.spent, dealt: t.dealt })),
  };
}

export async function battery(jobs, hands = availableParallelism()) {
  const size = Math.min(hands, jobs.length);
  const out = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: size }, () => new Promise((done, fail) => {
    const worker = new Worker(fileURLToPath(import.meta.url));
    const feed = () => {
      if (next >= jobs.length) {
        worker.terminate();
        done();
        return;
      }
      const i = next++;
      worker.once('message', (r) => {
        out[i] = r;
        feed();
      });
      worker.postMessage(jobs[i]);
    };
    worker.on('error', fail);
    feed();
  })));
  return out;
}

export function sum(runs) {
  const n = runs.length;
  const wins = runs.filter((r) => r.won);
  const count = (list) => list.reduce((m, k) => ((m[k] = (m[k] ?? 0) + 1), m), {});
  const top = (m, k) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, k).map(([name, v]) => `${name} ${v}`).join(', ');
  const lost = {};
  for (const r of runs) for (const [t, v] of Object.entries(r.lost)) lost[t] = (lost[t] ?? 0) + v / n;
  return {
    win: wins.length / n, three: runs.filter((r) => r.stars === 3).length / n, two: runs.filter((r) => r.stars >= 2).length / n,
    hearts: wins.reduce((s, r) => s + r.hearts, 0) / Math.max(1, wins.length),
    minutes: runs.reduce((s, r) => s + r.time, 0) / n / 60,
    diedAt: top(count(runs.filter((r) => !r.won).map((r) => `w${r.wave}`)), 4),
    lost: Object.entries(lost).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t, v]) => `${t} ${v.toFixed(1)}`).join(', '),
  };
}

if (!isMainThread) {
  parentPort.on('message', ({ stage, who, seed, over, level }) => parentPort.postMessage(play(level ?? LEVELS[stage - 1], who, seed, over)));
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (name, or) => (args.includes(`--${name}`) ? args.splice(args.indexOf(`--${name}`), 2)[1] : or);
  const runs = Number(opt('runs', 60));
  const crowd = opt('who', 'novice,casual,planner').split(',');
  const waves = opt('waves', '');
  const towers = opt('towers', '');
  const stages = args.length ? args.map(Number) : LEVELS.map((l) => l.id);
  const jobs = stages.flatMap((stage) => crowd.flatMap((who) => Array.from({ length: runs }, (_, i) => ({ stage, who, seed: i + 1 }))));
  const out = await battery(jobs);
  const pct = (v) => `${Math.round(v * 100)}%`.padStart(4);
  const line = (list) => list.map((v) => v.toFixed(v < 10 ? 1 : 0).padStart(5)).join('');
  let i = 0;
  for (const stage of stages) {
    for (const who of crowd) {
      const mine = out.slice(i, (i += runs));
      const s = sum(mine);
      console.log(`${String(stage).padStart(2)} ${LEVELS[stage - 1].name.padEnd(19)} ${who.padEnd(8)} win ${pct(s.win)}  3 stars ${pct(s.three)}  2+ ${pct(s.two)}  hearts ${s.hearts.toFixed(1).padStart(4)}  ${s.minutes.toFixed(1).padStart(4)} min  ${s.diedAt ? `lost at ${s.diedAt}  ` : ''}leaks ${s.lost || 'none'}`);
      if (towers) {
        const kinds = {};
        for (const t of mine.flatMap((r) => r.team)) {
          const k = (kinds[t.kind] ??= { n: 0, spent: 0, dealt: 0 });
          k.n++;
          k.spent += t.spent;
          k.dealt += t.dealt;
        }
        console.log(`     ${Object.entries(kinds).map(([k, v]) => `${k} x${(v.n / runs).toFixed(1)} ${Math.round(v.spent / runs)}g ${(v.dealt / v.spent).toFixed(1)}/g`).join('   ')}`);
      }
      if (!waves) continue;
      const each = LEVELS[stage - 1].waves.map((_, k) => k + 1);
      const reached = each.map((k) => Math.max(1, mine.filter((r) => r.wave >= k).length));
      console.log(`     lost  ${line(each.map((k, j) => mine.reduce((t, r) => t + r.holes[k], 0) / reached[j]))}`);
      console.log(`     gold  ${line(each.map((k, j) => mine.reduce((t, r) => t + (r.purse[k - 1] ?? 0), 0) / reached[j]))}`);
    }
  }
}
