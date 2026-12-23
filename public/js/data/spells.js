// Spells the player casts by hand. They grow a little with each stage so they
// stay useful late in the game.
export const SPELLS = {
  militia: {
    name: 'Militia', unlock: 1, cd: 17, aim: 'road',
    text: 'Villagers with pitchforks block the road for a while.',
    count: 2, life: 18, unit: { hp: 60, dmg: [3, 6], rate: 1.0, armor: 0 },
  },
  meteor: {
    name: 'Meteor Shower', unlock: 2, cd: 55, aim: 'point',
    text: 'Rains meteors on the spot you pick. Hits walkers and flyers.',
    count: 5, dmg: [50, 80], r: 62, spread: 56,
  },
  freeze: {
    name: 'Deep Freeze', unlock: 6, cd: 75, aim: 'all',
    text: 'Freezes every monster for a moment. Bosses shake it off sooner.',
    time: 3.5, boss: 1.2,
  },
};

export const SPELL_ORDER = ['militia', 'meteor', 'freeze'];

export const spellPower = (stage) => 1 + 0.16 * (stage - 1);
