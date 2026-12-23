// Permanent upgrades bought with stars on the map. A full line costs 8 stars and
// all six cost 48, while the whole game holds 30, so the player has to choose.
export const UPGRADE_COSTS = [1, 2, 2, 3];

export const UPGRADES = [
  {
    id: 'archery', name: 'Archery', icon: 'archer',
    steps: [
      { text: 'Archer towers reach 8% further', set: { archerRange: 1.08 } },
      { text: 'Archer towers deal 12% more damage', set: { archerDmg: 1.12 } },
      { text: 'Arrows ignore 25% of armor', set: { archerPierce: 0.25 } },
      { text: 'Archer towers shoot 12% faster', set: { archerRate: 0.88 } },
    ],
  },
  {
    id: 'army', name: 'Army', icon: 'barracks',
    steps: [
      { text: 'Soldiers have 20% more health', set: { armyHp: 1.2 } },
      { text: 'Soldiers return 25% sooner', set: { armyRespawn: 0.75 } },
      { text: 'Soldiers deal 25% more damage', set: { armyDmg: 1.25 } },
      { text: 'Soldiers gain 15% armor', set: { armyArmor: 0.15 } },
    ],
  },
  {
    id: 'arcane', name: 'Arcane', icon: 'mage',
    steps: [
      { text: 'Mage and frost towers deal 10% more damage', set: { arcaneDmg: 1.1 } },
      { text: 'Slows last 25% longer', set: { slowTime: 1.25 } },
      { text: 'Mage and frost towers reach 8% further', set: { arcaneRange: 1.08 } },
      { text: 'Mage and frost damage bonus grows to 25%', set: { arcaneDmg: 1.25 } },
    ],
  },
  {
    id: 'powder', name: 'Powder', icon: 'cannon',
    steps: [
      { text: 'Blasts and pools are 12% wider', set: { powderRadius: 1.12 } },
      { text: 'Pools last 1 second longer', set: { poolTime: 1 } },
      { text: 'Cannons and alchemists cost 10% less', set: { powderCost: 0.9 } },
      { text: 'Cannons and alchemists deal 18% more damage', set: { powderDmg: 1.18 } },
    ],
  },
  {
    id: 'spells', name: 'Spellcraft', icon: 'meteor',
    steps: [
      { text: 'Militia brings 1 more villager', set: { militiaExtra: 1 } },
      { text: 'Meteor Shower drops 2 more meteors', set: { meteorExtra: 2 } },
      { text: 'All spells recharge 20% faster', set: { spellCd: 0.8 } },
      { text: 'Deep Freeze lasts 1.5 seconds longer', set: { freezeExtra: 1.5 } },
    ],
  },
  {
    id: 'treasury', name: 'Treasury', icon: 'coin',
    steps: [
      { text: 'Start each stage with 40 more gold', set: { startGold: 40 } },
      { text: '2 extra hearts on every stage', set: { extraHearts: 2 } },
      { text: 'Selling a tower returns 90%', set: { sellRate: 0.9 } },
      { text: 'Monsters pay 10% more gold', set: { goldMul: 1.1 } },
    ],
  },
];

export const BASE_MODS = {
  archerRange: 1, archerDmg: 1, archerPierce: 0, archerRate: 1,
  armyHp: 1, armyRespawn: 1, armyDmg: 1, armyArmor: 0,
  arcaneDmg: 1, slowTime: 1, arcaneRange: 1,
  powderRadius: 1, poolTime: 0, powderCost: 1, powderDmg: 1,
  militiaExtra: 0, meteorExtra: 0, spellCd: 1, freezeExtra: 0,
  startGold: 0, extraHearts: 0, sellRate: 0.7, goldMul: 1,
};

// owned: { archery: 2, ... } = how many steps are bought in each line.
export function computeMods(owned = {}) {
  const mods = { ...BASE_MODS };
  for (const line of UPGRADES) {
    const n = Math.min(owned[line.id] ?? 0, line.steps.length);
    for (let i = 0; i < n; i++) Object.assign(mods, line.steps[i].set);
  }
  return mods;
}

export function starsSpent(owned = {}) {
  let sum = 0;
  for (const line of UPGRADES) {
    const n = Math.min(owned[line.id] ?? 0, line.steps.length);
    for (let i = 0; i < n; i++) sum += UPGRADE_COSTS[i];
  }
  return sum;
}
