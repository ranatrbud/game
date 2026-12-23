// Permanent upgrades bought with stars on the map. A full line costs 8 stars and
// all six cost 48, while the whole game holds 30, so the player has to choose.
export const UPGRADE_COSTS = [1, 2, 2, 3];

export const UPGRADES = [
  {
    id: 'archery', name: 'พลธนู', icon: 'archer',
    steps: [
      { text: 'หอธนูยิงไกลขึ้น 8%', set: { archerRange: 1.08 } },
      { text: 'หอธนูแรงขึ้น 12%', set: { archerDmg: 1.12 } },
      { text: 'ลูกธนูทะลุเกราะ 25%', set: { archerPierce: 0.25 } },
      { text: 'หอธนูยิงเร็วขึ้น 12%', set: { archerRate: 0.88 } },
    ],
  },
  {
    id: 'army', name: 'กองทัพ', icon: 'barracks',
    steps: [
      { text: 'ทหารเลือดเพิ่ม 20%', set: { armyHp: 1.2 } },
      { text: 'ทหารเกิดใหม่เร็วขึ้น 25%', set: { armyRespawn: 0.75 } },
      { text: 'ทหารตีแรงขึ้น 25%', set: { armyDmg: 1.25 } },
      { text: 'ทหารได้เกราะเพิ่ม 15%', set: { armyArmor: 0.15 } },
    ],
  },
  {
    id: 'arcane', name: 'เวทและน้ำแข็ง', icon: 'mage',
    steps: [
      { text: 'หอเวทและหอน้ำแข็งแรงขึ้น 10%', set: { arcaneDmg: 1.1 } },
      { text: 'ศัตรูช้านานขึ้น 25%', set: { slowTime: 1.25 } },
      { text: 'หอเวทและหอน้ำแข็งยิงไกลขึ้น 8%', set: { arcaneRange: 1.08 } },
      { text: 'แรงขึ้นรวมเป็น 25%', set: { arcaneDmg: 1.25 } },
    ],
  },
  {
    id: 'powder', name: 'ดินปืนและยา', icon: 'cannon',
    steps: [
      { text: 'วงระเบิดและบ่อพิษกว้างขึ้น 12%', set: { powderRadius: 1.12 } },
      { text: 'บ่อพิษอยู่นานขึ้น 1 วินาที', set: { poolTime: 1 } },
      { text: 'ป้อมปืนใหญ่และหอปรุงยาถูกลง 10%', set: { powderCost: 0.9 } },
      { text: 'ป้อมปืนใหญ่และหอปรุงยาแรงขึ้น 18%', set: { powderDmg: 1.18 } },
    ],
  },
  {
    id: 'spells', name: 'คาถา', icon: 'meteor',
    steps: [
      { text: 'กำลังเสริมมาเพิ่มอีก 1 คน', set: { militiaExtra: 1 } },
      { text: 'ฝนดาวตกเพิ่มอีก 2 ลูก', set: { meteorExtra: 2 } },
      { text: 'เวททุกท่าพร้อมใช้เร็วขึ้น 20%', set: { spellCd: 0.8 } },
      { text: 'แช่แข็งสนามนานขึ้น 1.5 วินาที', set: { freezeExtra: 1.5 } },
    ],
  },
  {
    id: 'treasury', name: 'คลังหลวง', icon: 'coin',
    steps: [
      { text: 'เริ่มด่านด้วย gold เพิ่ม 40', set: { startGold: 40 } },
      { text: 'หัวใจเพิ่ม 2 ดวงทุกด่าน', set: { extraHearts: 2 } },
      { text: 'ขายหอได้คืน 90%', set: { sellRate: 0.9 } },
      { text: 'มอนสเตอร์ให้ gold เพิ่ม 10%', set: { goldMul: 1.1 } },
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
