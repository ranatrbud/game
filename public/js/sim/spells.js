import { SPELLS, spellPower } from '../data/spells.js';
import { alive, freeze } from './combat.js';
import { launch } from './shots.js';
import { makeSoldier } from './soldiers.js';

export function castSpell(w, id, x, y) {
  const s = SPELLS[id];
  const power = spellPower(w.stage);
  if (id === 'militia') {
    let best = null;
    for (const p of w.paths) {
      const n = p.nearest(x, y);
      if (!best || n.dist < best.dist) best = n;
    }
    if (!best || best.dist > 60 || best.x < 0 || best.x > 1280) return false;
    const count = s.count + w.mods.militiaExtra;
    const unit = { ...s.unit, hp: s.unit.hp * power, dmg: s.unit.dmg.map((d) => d * power) };
    for (let i = 0; i < count; i++) {
      makeSoldier(w, { x: best.x + (i - (count - 1) / 2) * 24, y: best.y, rally: best, slot: i + 1, unit, life: s.life, look: 'militia' });
    }
    w.emit('militia', { x: best.x, y: best.y });
  } else if (id === 'meteor') {
    const count = s.count + w.mods.meteorExtra;
    for (let i = 0; i < count; i++) {
      const a = w.rng.range(0, Math.PI * 2);
      const d = i === 0 ? 0 : s.spread * Math.sqrt(w.rng.range(0.15, 1));
      const to = { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.8 };
      launch(w, {
        kind: 'meteor', from: { x: to.x - 150, y: to.y - 20, z: 520 }, to, speed: 1, arc: 0, dur: 0.55, delay: 0.1 + i * 0.16,
        dmg: w.rng.range(s.dmg[0], s.dmg[1]) * power, type: 'true', splash: s.r, air: true,
      });
    }
    w.emit('meteor', { x, y });
  } else if (id === 'freeze') {
    const extra = w.mods.freezeExtra;
    for (const e of w.enemies) if (alive(e)) freeze(e, s.time + extra, s.boss + extra * 0.4);
    w.emit('freezeAll', {});
  }
  w.cooldowns[id] = s.cd * w.mods.spellCd;
  w.stats.spells++;
  return true;
}
