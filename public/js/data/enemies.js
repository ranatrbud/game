// Every monster in the game. `hearts` is what the player loses when it gets through.
//
// speed   world units per second      armor   share of physical damage ignored
// dmg     min/max per hit on soldiers  resist  share of magic damage ignored
// rate    seconds between hits         r       body radius, for taps and splash
export const ENEMIES = {
  goblin: {
    name: 'ก็อบลิน', group: 'ปกติ', hp: 30, speed: 46, hearts: 1, gold: 4,
    dmg: [2, 4], rate: 1.0, r: 15,
    text: 'ตัวเล็ก ใจใหญ่ สมองไม่มี มากันเป็นฝูงเพราะกลัวความมืด',
    tip: 'หอไหนก็จัดการได้',
  },
  orc: {
    name: 'ออร์ก', group: 'ปกติ', hp: 100, speed: 38, hearts: 2, gold: 9,
    armor: 0.25, dmg: [6, 10], rate: 1.2, r: 18,
    text: 'เล่นกล้ามทุกวัน ยกเว้นวันเล่นขา',
    tip: 'เกราะเบา หอเวทเจาะได้เต็มแรง',
  },
  skeleton: {
    name: 'โครงกระดูก', group: 'ปกติ', hp: 70, speed: 42, hearts: 1, gold: 5,
    dmg: [6, 10], rate: 1.1, r: 15, revive: { time: 1.7, hp: 0.5 },
    text: 'ล้มแล้วลุก สู้ชีวิต แม้จะไม่มีชีวิตแล้ว',
    tip: 'ลุกได้แค่ครั้งเดียว เผื่อกระสุนไว้ซ้ำ',
  },
  wolf: {
    name: 'หมาป่า', group: 'เร็ว', hp: 45, speed: 86, hearts: 1, gold: 6,
    dmg: [4, 7], rate: 0.8, r: 16,
    text: 'วิ่งเร็วจนลืมว่าวิ่งมาทำไม',
    tip: 'ใช้ทหารขวางหรือหอน้ำแข็งชะลอไว้ก่อน',
  },
  imp: {
    name: 'อิมป์', group: 'เร็ว', hp: 90, speed: 70, hearts: 1, gold: 8,
    resist: 0.3, dmg: [8, 14], rate: 0.9, r: 15, blast: { dmg: 70, r: 52 },
    text: 'อารมณ์ร้อน ระเบิดง่าย จริงทั้งสองความหมาย',
    tip: 'ตายแล้วระเบิดใส่ทหาร ยิงให้ตายก่อนถึงแนว',
  },
  ogre: {
    name: 'ยักษ์', group: 'อึด', hp: 800, speed: 25, hearts: 5, gold: 40,
    dmg: [34, 50], rate: 2.2, r: 28, sweep: 48,
    text: 'หิวตลอดเวลา และเมืองของคุณกลิ่นดี',
    tip: 'เลือดเยอะแต่ช้า หอลำแสงกับพิษกินได้เรื่อยๆ',
  },
  knight: {
    name: 'อัศวินดำ', group: 'อึด', hp: 320, speed: 32, hearts: 3, gold: 22,
    armor: 0.75, dmg: [16, 24], rate: 1.3, r: 19,
    text: 'เกราะหนามาก ข้างในใส่ชุดนอน',
    tip: 'ธนูแทบไม่เข้า ใช้หอเวทหรือกรด',
  },
  troll: {
    name: 'โทรลล์หิมะ', group: 'อึด', hp: 500, speed: 34, hearts: 3, gold: 26,
    dmg: [18, 28], rate: 1.4, r: 23, regen: { rate: 28, wait: 2 },
    text: 'แผลหายเร็วกว่าใจคุณ',
    tip: 'ฟื้นเลือดเมื่อไม่โดนตี 2 วินาที รุมยิงให้จบในรอบเดียว',
  },
  slime: {
    name: 'สไลม์ใหญ่', group: 'แยกร่าง', hp: 180, speed: 32, hearts: 4, gold: 8,
    dmg: [10, 16], rate: 1.6, r: 25, split: { type: 'slimeMid', count: 2 },
    text: 'ตีหนึ่งได้สอง ตีสองได้สี่ อย่าตีเพลิน',
    tip: 'ตายแล้วแตกเป็น 2 ปืนใหญ่กวาดได้ทั้งครอบครัว',
  },
  slimeMid: {
    name: 'สไลม์กลาง', group: 'แยกร่าง', hp: 80, speed: 38, hearts: 2, gold: 4,
    dmg: [5, 9], rate: 1.4, r: 18, split: { type: 'slimeSmall', count: 2 }, part: 'slime',
    text: 'ลูกคนกลาง ไม่มีใครสนใจ จนกว่าจะแตกอีกรอบ',
    tip: 'ตายแล้วแตกเป็นสไลม์เล็ก 2 ตัว',
  },
  slimeSmall: {
    name: 'สไลม์เล็ก', group: 'แยกร่าง', hp: 35, speed: 48, hearts: 1, gold: 2,
    dmg: [2, 4], rate: 1.2, r: 13, part: 'slime',
    text: 'ตัวเล็กสุดแล้ว สัญญา',
    tip: 'ไม่แตกอีกแล้ว',
  },
  spider: {
    name: 'แม่แมงมุม', group: 'แยกร่าง', hp: 260, speed: 36, hearts: 3, gold: 14,
    resist: 0.6, dmg: [12, 20], rate: 1.2, r: 24, split: { type: 'spiderling', count: 4 },
    text: 'แม่ดีเด่น 8 ปีซ้อน ไปไหนพาลูกไปด้วยเสมอ',
    tip: 'ต้านเวท ใช้ธนูกับปืนใหญ่ และเตรียมรับลูก 4 ตัว',
  },
  spiderling: {
    name: 'ลูกแมงมุม', group: 'แยกร่าง', hp: 26, speed: 66, hearts: 1, gold: 1,
    resist: 0.3, dmg: [3, 5], rate: 0.8, r: 11, part: 'spider',
    text: 'ยังไม่หย่านม แต่หย่าสติแล้ว',
    tip: 'เร็วแต่บอบบาง',
  },
  bat: {
    name: 'ค้างคาว', group: 'บิน', hp: 50, speed: 62, hearts: 1, gold: 6,
    flying: true, dmg: [0, 0], rate: 1, r: 15,
    text: 'บินข้ามหัวทหารโดยไม่ขอโทษสักคำ',
    tip: 'ทหาร ปืนใหญ่ และบ่อพิษตีไม่โดน ใช้ธนู เวท หรือน้ำแข็ง',
  },
  gargoyle: {
    name: 'การ์กอยล์', group: 'บิน', hp: 160, speed: 50, hearts: 2, gold: 14,
    flying: true, armor: 0.4, dmg: [0, 0], rate: 1, r: 19,
    text: 'รูปปั้นที่เบื่องานนั่งเฉยๆ',
    tip: 'บินและมีเกราะ หอเวทเหมาะที่สุด',
  },
  shaman: {
    name: 'หมอผี', group: 'ตัวช่วย', hp: 120, speed: 36, hearts: 2, gold: 14,
    resist: 0.5, dmg: [4, 8], rate: 1.2, r: 17, heal: { every: 4.5, amount: 45, r: 115 },
    text: 'รักษาทุกโรค ไม่ต้องจองคิว ไม่รับบัตร',
    tip: 'ฮีลเพื่อนรอบตัว ต้องเก็บก่อน',
  },
  necro: {
    name: 'เนโครแมนเซอร์', group: 'ตัวช่วย', hp: 260, speed: 30, hearts: 3, gold: 28,
    resist: 0.4, dmg: [10, 16], rate: 1.4, r: 18,
    summon: { type: 'skeleton', every: 5.5, count: 1, max: 6 },
    text: 'ทำงานกะดึก เพื่อนร่วมงานต้องขุดเอา',
    tip: 'เรียกโครงกระดูกเรื่อยๆ ยิ่งปล่อยไว้ยิ่งเยอะ',
  },
  ghost: {
    name: 'ผีเฝ้าสุสาน', group: 'พิเศษ', hp: 140, speed: 40, hearts: 2, gold: 14,
    armor: 0.8, ghost: true, dmg: [0, 0], rate: 1, r: 17,
    text: 'เดินทะลุทหารได้ แต่ยังเปิดประตูไม่เป็น',
    tip: 'ทหารขวางไม่ได้ ธนูแทบไม่เข้า ต้องใช้เวท น้ำแข็ง หรือพิษ',
  },
  goblinKing: {
    name: 'ราชาก็อบลิน', group: 'บอส', boss: true, hp: 2800, speed: 24, hearts: 10, gold: 150,
    armor: 0.2, dmg: [55, 80], rate: 2.0, r: 36, sweep: 56,
    horn: { every: 9, count: 3, type: 'goblin', r: 190, haste: 1.35, time: 4 },
    text: 'ครองราชย์ด้วยเสียงแตรและพุงนำ',
    tip: 'เป่าแตรเรียกลูกน้องและเร่งพวกให้เร็วขึ้น เตรียมหอยิงวงกว้าง',
  },
  slimeKing: {
    name: 'ราชาสไลม์', group: 'บอส', boss: true, hp: 4500, speed: 22, hearts: 12, gold: 200,
    dmg: [45, 70], rate: 2.2, r: 44, sweep: 60,
    jump: { every: 8, dist: 95, time: 0.85, dmg: 90, r: 78 },
    split: { type: 'slime', count: 3 },
    text: 'กินลูกน้องเข้าไปหลายตัว เดี๋ยวก็คืนให้',
    tip: 'กระโดดทับทหาร ตายแล้วแตกเป็นสไลม์ใหญ่ 3 ตัว อย่าให้ตายใกล้ประตู',
  },
  dragon: {
    name: 'มังกรเพลิง', group: 'บอส', boss: true, hp: 12000, speed: 17, hearts: 20, gold: 0,
    armor: 0.3, resist: 0.2, dmg: [0, 0], rate: 1, r: 52, unstoppable: true,
    breath: { every: 8, r: 300, burn: 7, taps: 5, dmg: 140, splash: 70 },
    roar: { at: [0.66, 0.33], type: 'imp', count: 4, haste: 1.4, time: 5 },
    text: 'เจ้าของบัลลังก์ เจ้าของไฟ เจ้าของหอที่เพิ่งไหม้ของคุณ',
    tip: 'พ่นไฟใส่หอ แตะหอรัวๆ เพื่อดับไฟ ทหารขวางไม่อยู่',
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
