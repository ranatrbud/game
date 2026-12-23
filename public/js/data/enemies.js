// Every monster in the game. `hearts` is what the player loses when it gets through.
//
// speed   world units per second      armor   share of physical damage ignored
// dmg     min/max per hit on soldiers  resist  share of magic damage ignored
// rate    seconds between hits         r       body radius, for taps and splash
export const ENEMIES = {
  goblin: {
    name: 'Goblin', group: 'Normal', hp: 30, speed: 46, hearts: 1, gold: 4,
    dmg: [2, 4], rate: 1.0, r: 15,
    text: 'Small body, big heart, no brain. Travels in packs because it is afraid of the dark.',
    tip: 'Any tower will do.',
  },
  orc: {
    name: 'Orc', group: 'Normal', hp: 100, speed: 38, hearts: 2, gold: 9,
    armor: 0.3, dmg: [6, 10], rate: 1.2, r: 18,
    text: 'Never skips a workout. Always skips leg day.',
    tip: 'Light armor. Mage towers hit it at full strength.',
  },
  skeleton: {
    name: 'Skeleton', group: 'Normal', hp: 70, speed: 42, hearts: 1, gold: 5,
    dmg: [6, 10], rate: 1.1, r: 15, revive: { time: 1.7, hp: 0.5 },
    text: 'Falls down, gets back up. Very motivated for a dead guy.',
    tip: 'It only gets up once. Save a shot for the encore.',
  },
  wolf: {
    name: 'Wolf', group: 'Fast', hp: 45, speed: 86, hearts: 1, gold: 6,
    dmg: [4, 7], rate: 0.8, r: 16,
    text: 'Runs so fast it forgot why it was running.',
    tip: 'Block it with soldiers or slow it with frost first.',
  },
  imp: {
    name: 'Imp', group: 'Fast', hp: 90, speed: 70, hearts: 1, gold: 8,
    resist: 0.3, dmg: [8, 14], rate: 0.9, r: 15, blast: { dmg: 70, r: 52 },
    text: 'Short temper, shorter fuse.',
    tip: 'Explodes when it dies and hurts soldiers. Shoot it before it reaches them.',
  },
  ogre: {
    name: 'Ogre', group: 'Tank', hp: 800, speed: 25, hearts: 5, gold: 40,
    dmg: [34, 50], rate: 2.2, r: 28, sweep: 48,
    text: 'Always hungry, and your town smells delicious.',
    tip: 'Tons of health, but slow. Beams and poison eat right through it.',
  },
  knight: {
    name: 'Dark Knight', group: 'Tank', hp: 320, speed: 32, hearts: 3, gold: 22,
    armor: 0.75, dmg: [16, 24], rate: 1.3, r: 19,
    text: 'Very thick armor. Pyjamas underneath.',
    tip: 'Arrows barely scratch it. Use magic or acid.',
  },
  troll: {
    name: 'Snow Troll', group: 'Tank', hp: 500, speed: 34, hearts: 3, gold: 30,
    dmg: [18, 28], rate: 1.4, r: 23, regen: { rate: 28, wait: 2 },
    text: 'Heals faster than your feelings.',
    tip: 'Regenerates after 2 seconds without a hit. Focus fire and finish it in one go.',
  },
  slime: {
    name: 'Big Slime', group: 'Splitter', hp: 180, speed: 32, hearts: 4, gold: 10,
    dmg: [10, 16], rate: 1.6, r: 25, split: { type: 'slimeMid', count: 2 },
    text: 'Hit one, get two. Hit two, get four. Do the math first.',
    tip: 'Splits in two when it dies. Cannons mop up the whole family.',
  },
  slimeMid: {
    name: 'Slime', group: 'Splitter', hp: 80, speed: 38, hearts: 2, gold: 5,
    dmg: [5, 9], rate: 1.4, r: 18, split: { type: 'slimeSmall', count: 2 }, part: 'slime',
    text: 'The middle child. Nobody notices it until it splits again.',
    tip: 'Splits into two slimelets.',
  },
  slimeSmall: {
    name: 'Slimelet', group: 'Splitter', hp: 35, speed: 48, hearts: 1, gold: 2,
    dmg: [2, 4], rate: 1.2, r: 13, part: 'slime',
    text: 'This is as small as it gets. Promise.',
    tip: 'Does not split any further.',
  },
  spider: {
    name: 'Spider Mother', group: 'Splitter', hp: 260, speed: 36, hearts: 3, gold: 16,
    resist: 0.6, dmg: [12, 20], rate: 1.2, r: 24, split: { type: 'spiderling', count: 4 },
    text: 'Mother of the year, eight years running. Never leaves the kids at home.',
    tip: 'Resists magic. Use arrows and cannons, and brace for four little ones.',
  },
  spiderling: {
    name: 'Spiderling', group: 'Splitter', hp: 26, speed: 66, hearts: 1, gold: 1,
    resist: 0.3, dmg: [3, 5], rate: 0.8, r: 11, part: 'spider',
    text: 'Not old enough to bite. Bites anyway.',
    tip: 'Fast but fragile.',
  },
  bat: {
    name: 'Bat', group: 'Flying', hp: 40, speed: 58, hearts: 1, gold: 6,
    flying: true, dmg: [0, 0], rate: 1, r: 15,
    text: 'Flies over your soldiers without even saying sorry.',
    tip: 'Soldiers, cannons and poison pools cannot touch it. Use arrows, magic or frost.',
  },
  gargoyle: {
    name: 'Gargoyle', group: 'Flying', hp: 130, speed: 46, hearts: 2, gold: 14,
    flying: true, armor: 0.4, dmg: [0, 0], rate: 1, r: 19,
    text: 'A statue that quit its sitting job.',
    tip: 'Flies and wears armor. Mage towers work best.',
  },
  shaman: {
    name: 'Shaman', group: 'Support', hp: 120, speed: 36, hearts: 2, gold: 14,
    resist: 0.5, dmg: [4, 8], rate: 1.2, r: 17, heal: { every: 4.5, amount: 45, r: 115 },
    text: 'Cures everything. No appointment, no insurance.',
    tip: 'Heals everyone around it. Take it out first.',
  },
  necro: {
    name: 'Necromancer', group: 'Support', hp: 260, speed: 30, hearts: 3, gold: 28,
    resist: 0.4, dmg: [10, 16], rate: 1.4, r: 18,
    summon: { type: 'skeleton', every: 5.5, count: 1, max: 6 },
    text: 'Works the night shift. Digs up his own coworkers.',
    tip: 'Keeps raising skeletons. The longer it lives, the more you fight.',
  },
  ghost: {
    name: 'Graveyard Ghost', group: 'Special', hp: 140, speed: 40, hearts: 2, gold: 14,
    armor: 0.8, ghost: true, dmg: [0, 0], rate: 1, r: 17,
    text: 'Walks through soldiers. Still has not figured out doors.',
    tip: 'Soldiers cannot stop it and arrows pass through. Use magic, frost or poison.',
  },
  goblinKing: {
    name: 'Goblin King', group: 'Boss', boss: true, hp: 2800, speed: 24, hearts: 10, gold: 150,
    armor: 0.2, dmg: [55, 80], rate: 2.0, r: 36, sweep: 56,
    horn: { every: 9, count: 3, type: 'goblin', r: 190, haste: 1.35, time: 4 },
    text: 'Rules by loud horn and large belly.',
    tip: 'His horn calls goblins and speeds up everyone near him. Bring splash damage.',
  },
  slimeKing: {
    name: 'Slime King', group: 'Boss', boss: true, hp: 3200, speed: 18, hearts: 12, gold: 200,
    dmg: [45, 70], rate: 2.2, r: 44, sweep: 60,
    jump: { every: 10, dist: 85, time: 0.85, dmg: 90, r: 78 },
    split: { type: 'slime', count: 3 },
    text: 'Ate most of his army. Will give them back shortly.',
    tip: 'Jumps onto soldiers, then bursts into three big slimes. Do not pop him next to your gate.',
  },
  dragon: {
    name: 'Fire Dragon', group: 'Boss', boss: true, hp: 16000, speed: 17, hearts: 20, gold: 0,
    armor: 0.3, resist: 0.2, dmg: [0, 0], rate: 1, r: 52, unstoppable: true,
    breath: { every: 8, r: 300, burn: 7, taps: 5, dmg: 140, splash: 70 },
    roar: { at: [0.66, 0.33], type: 'imp', count: 4, haste: 1.4, time: 5 },
    text: 'Owns the throne, the fire, and the tower that is currently burning.',
    tip: 'Sets towers on fire. Tap a burning tower fast to put it out. Soldiers cannot hold it.',
  },
};

// Order used by the almanac. Bodies that only appear from a split sit under their parent.
export const ENEMY_ORDER = [
  'goblin', 'wolf', 'orc', 'slime', 'slimeMid', 'slimeSmall', 'bat', 'shaman', 'ogre',
  'goblinKing', 'troll', 'spider', 'spiderling', 'slimeKing', 'skeleton', 'knight',
  'ghost', 'necro', 'imp', 'gargoyle', 'dragon',
];

for (const [id, e] of Object.entries(ENEMIES)) {
  e.id = id;
  e.armor ??= 0;
  e.resist ??= 0;
}
