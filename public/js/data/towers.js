// Six tower families: three tiers, then a choice of two final forms.
//
// dmg    min/max per hit      rate   seconds between shots
// range  world units          type   phys (armor) | magic (resist) | blast (half armor) | true
export const MAX_TIER = 4;

export const TOWERS = {
  archer: {
    name: 'Archer Tower', role: 'Fast, hits flyers', unlock: 1, air: true, type: 'phys',
    text: 'Cheap and quick. Struggles against heavy armor.',
    tiers: [
      { cost: 70, range: 165, rate: 0.8, dmg: [5, 8] },
      { cost: 100, range: 176, rate: 0.7, dmg: [9, 14] },
      { cost: 150, range: 188, rate: 0.6, dmg: [16, 24] },
    ],
    a: {
      name: 'Sniper Nest', cost: 260, range: 290, rate: 1.6, dmg: [76, 114],
      crit: { every: 4, mul: 3 },
      text: 'Huge range. Every 4th shot deals triple damage and ignores armor.',
    },
    b: {
      name: 'Ranger Lodge', cost: 240, range: 195, rate: 0.75, dmg: [15, 22], multi: 3,
      poison: { dps: 8, time: 3 },
      text: 'Shoots 3 targets at once with poisoned arrows.',
    },
  },
  barracks: {
    name: 'Barracks', role: 'Blocks the road', unlock: 1, type: 'phys',
    text: 'Three soldiers hold the road. They return after falling, and you choose where they stand.',
    tiers: [
      { cost: 70, range: 175, respawn: 10, unit: { hp: 75, dmg: [3, 6], rate: 1.0, armor: 0 } },
      { cost: 100, range: 180, respawn: 10, unit: { hp: 140, dmg: [8, 13], rate: 1.0, armor: 0.1 } },
      { cost: 150, range: 185, respawn: 10, unit: { hp: 230, dmg: [17, 25], rate: 1.0, armor: 0.25 } },
    ],
    a: {
      name: 'Holy Knights', cost: 240, range: 190, respawn: 12,
      unit: { hp: 380, dmg: [24, 34], rate: 1.0, armor: 0.5, heal: { below: 0.45, amount: 130, every: 11 } },
      text: 'Heavy armor. When badly hurt they pray and heal themselves.',
    },
    b: {
      name: 'Berserkers', cost: 240, range: 190, respawn: 10,
      unit: { hp: 310, dmg: [38, 56], rate: 1.0, armor: 0.15, spin: { every: 3, r: 58, mul: 1.1 } },
      text: 'Twin axes, big hits. Every 3rd swing spins and strikes everyone around.',
    },
  },
  mage: {
    name: 'Mage Tower', role: 'Ignores armor', unlock: 2, air: true, type: 'magic',
    text: 'Magic does not care about armor. Slow but heavy. Weak against magic resistance.',
    tiers: [
      { cost: 100, range: 162, rate: 1.5, dmg: [17, 27] },
      { cost: 150, range: 172, rate: 1.5, dmg: [38, 57] },
      { cost: 220, range: 184, rate: 1.5, dmg: [70, 104] },
    ],
    a: {
      name: 'Beam Spire', cost: 320, range: 200, rate: 0, dmg: [0, 0],
      beam: { from: 70, to: 240, ramp: 4 },
      text: 'A constant beam that burns hotter the longer it stays on one target. Melts bosses.',
    },
    b: {
      name: 'Chicken Hex', cost: 300, range: 190, rate: 1.5, dmg: [115, 165],
      curse: { every: 8, hp: 0.45 },
      text: 'Turns the biggest monster in range into a chicken. Health gone, armor gone, dignity gone.',
    },
  },
  cannon: {
    name: 'Cannon', role: 'Splash damage', unlock: 3, type: 'blast',
    text: 'Blasts whole groups at once. Cannot hit flyers.',
    tiers: [
      { cost: 120, range: 168, rate: 2.6, dmg: [18, 28], splash: 58 },
      { cost: 180, range: 178, rate: 2.6, dmg: [36, 54], splash: 63 },
      { cost: 260, range: 188, rate: 2.5, dmg: [62, 92], splash: 69 },
    ],
    a: {
      name: 'Big Mortar', cost: 360, range: 250, rate: 3.0, dmg: [95, 140], splash: 82,
      cluster: { count: 4, dmg: [26, 40], r: 42, spread: 62 },
      text: 'Huge shells, long range. Each one bursts into 4 bomblets.',
    },
    b: {
      name: 'Flame Thrower', cost: 330, range: 142, rate: 0, dmg: [0, 0], air: true,
      flame: { dps: 58, cone: 0.5, burn: { dps: 14, time: 2 } },
      text: 'Sprays fire in a cone. Burns walkers and flyers alike.',
    },
  },
  frost: {
    name: 'Frost Tower', role: 'Slows enemies', unlock: 4, air: true, type: 'magic',
    text: 'Low damage, but everything it hits crawls. Pair it with something that hurts.',
    tiers: [
      { cost: 90, range: 155, rate: 1.2, dmg: [4, 7], slow: { mul: 0.64, time: 1.9 }, splash: 32 },
      { cost: 130, range: 165, rate: 1.1, dmg: [8, 13], slow: { mul: 0.58, time: 2.1 }, splash: 37 },
      { cost: 190, range: 175, rate: 1.0, dmg: [14, 21], slow: { mul: 0.52, time: 2.3 }, splash: 42 },
    ],
    a: {
      name: 'Blizzard', cost: 280, range: 165, rate: 0, dmg: [0, 0],
      aura: { slow: 0.48, dps: 10, freezeEvery: 8, freezeTime: 1.4 },
      text: 'A snowstorm that slows everything in range and freezes it now and then.',
    },
    b: {
      name: 'Ice Lance', cost: 300, range: 215, rate: 1.9, dmg: [74, 110],
      lance: { width: 26, length: 290, bonus: 1.6 }, slow: { mul: 0.6, time: 1.6 },
      text: 'A lance that pierces the whole line. 60% stronger on slowed targets.',
    },
  },
  alchemy: {
    name: 'Alchemist', role: 'Poison pools', unlock: 5, type: 'true',
    text: 'Leaves poison on the road. Ignores armor and resistance. Cannot hit flyers.',
    tiers: [
      { cost: 100, range: 160, rate: 3.2, dmg: [5, 9], splash: 42, pool: { r: 40, time: 4, dps: 9.5 } },
      { cost: 150, range: 170, rate: 3.2, dmg: [9, 14], splash: 46, pool: { r: 43, time: 4.2, dps: 16 } },
      { cost: 220, range: 180, rate: 3.2, dmg: [14, 22], splash: 50, pool: { r: 46, time: 4.4, dps: 23 } },
    ],
    a: {
      name: 'Acid Brewer', cost: 300, range: 190, rate: 3.2, dmg: [20, 30], splash: 58,
      pool: { r: 56, time: 5, dps: 36, shred: 0.6 },
      text: 'Acid melts 60% of armor and resistance, so every tower nearby hits harder.',
    },
    b: {
      name: 'Gold Brewer', cost: 300, range: 190, rate: 3.2, dmg: [18, 26], splash: 54,
      pool: { r: 52, time: 5, dps: 30, gild: 0.5 },
      text: 'Monsters that die in the pool turn to gold and pay 50% more.',
    },
  },
};

export const TOWER_ORDER = ['archer', 'barracks', 'mage', 'cannon', 'frost', 'alchemy'];

for (const [id, t] of Object.entries(TOWERS)) t.id = id;

export function towerForm(kind, tier, branch) {
  const t = TOWERS[kind];
  return tier >= MAX_TIER ? t[branch] : t.tiers[tier - 1];
}

export function towerName(kind, tier, branch) {
  return tier >= MAX_TIER ? TOWERS[kind][branch].name : TOWERS[kind].name;
}

const round = (x) => Math.round(x);
const scale = (pair, k) => [pair[0] * k, pair[1] * k];

// Final numbers for a tower after the player's permanent star upgrades.
export function towerStats(kind, tier, branch, mods) {
  const base = towerForm(kind, tier, branch);
  const s = { ...base, type: TOWERS[kind].type, air: base.air ?? TOWERS[kind].air ?? false, pierce: 0 };
  const m = mods;
  if (kind === 'archer') {
    s.range *= m.archerRange;
    s.dmg = scale(s.dmg, m.archerDmg);
    s.rate *= m.archerRate;
    s.pierce = m.archerPierce;
  } else if (kind === 'barracks') {
    s.respawn *= m.armyRespawn;
    s.unit = {
      ...s.unit,
      hp: round(s.unit.hp * m.armyHp),
      dmg: scale(s.unit.dmg, m.armyDmg),
      armor: Math.min(0.8, s.unit.armor + m.armyArmor),
    };
  } else if (kind === 'mage' || kind === 'frost') {
    s.range *= m.arcaneRange;
    s.dmg = scale(s.dmg, m.arcaneDmg);
    if (s.beam) s.beam = { ...s.beam, from: s.beam.from * m.arcaneDmg, to: s.beam.to * m.arcaneDmg };
    if (s.slow) s.slow = { mul: s.slow.mul, time: s.slow.time * m.slowTime };
    if (s.aura) s.aura = { ...s.aura, dps: s.aura.dps * m.arcaneDmg, freezeTime: s.aura.freezeTime * m.slowTime };
  } else {
    s.dmg = scale(s.dmg, m.powderDmg);
    if (s.splash) s.splash *= m.powderRadius;
    if (s.pool) {
      s.pool = {
        ...s.pool,
        r: s.pool.r * m.powderRadius,
        dps: s.pool.dps * m.powderDmg,
        time: s.pool.time + m.poolTime,
      };
    }
    if (s.flame) {
      s.flame = { ...s.flame, dps: s.flame.dps * m.powderDmg };
      s.range *= m.powderRadius;
    }
    if (s.cluster) s.cluster = { ...s.cluster, dmg: scale(s.cluster.dmg, m.powderDmg) };
  }
  s.cost = towerCost(kind, tier, branch, mods);
  return s;
}

export function towerCost(kind, tier, branch, mods) {
  const base = towerForm(kind, tier, branch).cost;
  const powder = kind === 'cannon' || kind === 'alchemy';
  return powder ? Math.round((base * mods.powderCost) / 5) * 5 : base;
}
