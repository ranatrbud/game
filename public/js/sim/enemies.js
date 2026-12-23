import { alive, bodyZ, freeze, hurt, hurtSoldier, place, release, remaining, spawnEnemy } from './combat.js';
import { clamp, lerp, within } from './geo.js';
import { enemyAttack, updateHeld } from './soldiers.js';

export function stepEnemies(w, dt) {
  // Monsters added during the loop (summons) take their first step next tick.
  const count = w.enemies.length;
  for (let i = 0; i < count; i++) {
    const e = w.enemies[i];
    if (e.gone) continue;
    if (e.down > 0) {
      e.down -= dt;
      if (e.down <= 0) {
        e.down = 0;
        e.hp = e.maxHp * e.def.revive.hp;
        w.emit('rise', { x: e.x, y: e.y });
      }
      continue;
    }

    tickStatus(w, e, dt);
    if (e.gone || e.down > 0) continue;

    if (e.freezeT > 0) {
      e.freezeT -= dt;
      continue;
    }
    if (!e.chicken) abilities(w, e, dt);
    if (e.jumpT > 0) {
      stepJump(w, e, dt);
      continue;
    }

    updateHeld(w, e);
    if (e.held) {
      enemyAttack(w, e, dt);
      continue;
    }
    if (w.time - e.castT < 0.9 && e.boss) continue;

    let v = e.def.speed;
    if (e.chicken) v = 50;
    if (e.hasteT > 0) v *= e.hasteMul;
    if (e.slowT > 0) v *= e.slowMul;
    e.dist += v * dt;
    e.walk += (v * dt) / (e.r * 2.6);
    place(w, e);
    if (remaining(w, e) <= 4) w.leak(e);
  }
}

function tickStatus(w, e, dt) {
  if (e.slowT > 0 && (e.slowT -= dt) <= 0) e.slowMul = 1;
  if (e.hasteT > 0) e.hasteT -= dt;
  if (e.acidT > 0) e.acidT -= dt;
  if (e.gildT > 0) e.gildT -= dt;
  if (e.poolT > 0) e.poolT -= dt;
  if (e.poisonT > 0) {
    e.poisonT -= dt;
    hurt(w, e, e.poisonDps * dt, 'true', { dot: true });
    if (!alive(e)) return;
  }
  if (e.burnT > 0) {
    e.burnT -= dt;
    hurt(w, e, e.burnDps * dt, 'true', { dot: true });
    if (!alive(e)) return;
  }
  const regen = e.def.regen;
  if (regen && !e.chicken && e.hp < e.maxHp && w.time - e.hitT > regen.wait) {
    e.hp = Math.min(e.maxHp, e.hp + regen.rate * dt);
    e.regenT = w.time;
  }
}

function abilities(w, e, dt) {
  const { heal, summon, horn, jump, breath, roar } = e.def;

  if (heal && (e.healCd -= dt) <= 0) {
    e.healCd = 0.4;
    const hurtOnes = w.enemies.filter((o) => alive(o) && o.hp < o.maxHp - 4 && within(o, e, heal.r));
    if (hurtOnes.length) {
      e.healCd = heal.every;
      e.castT = w.time;
      for (const o of hurtOnes) o.hp = Math.min(o.maxHp, o.hp + heal.amount * (o.boss ? 0.6 : 1));
      w.emit('healWave', { x: e.x, y: e.y, r: heal.r });
    }
  }

  if (summon && e.dist > 60 && (e.summonCd -= dt) <= 0) {
    e.summonCd = summon.every;
    if (e.minions < summon.max) {
      e.castT = w.time;
      for (let i = 0; i < summon.count; i++) {
        e.minions++;
        const m = spawnEnemy(w, summon.type, e.path, e.dist + 26 + i * 16, { summoned: true, owner: e.id, gold: 1 });
        w.emit('rise', { x: m.x, y: m.y, dug: true });
      }
    }
  }

  if (horn && e.dist > 60 && (e.hornCd -= dt) <= 0) {
    e.hornCd = horn.every;
    e.castT = w.time;
    for (let i = 0; i < horn.count; i++) {
      spawnEnemy(w, horn.type, e.path, Math.max(4, e.dist - 34 - i * 20), { gold: 2, summoned: true });
    }
    for (const o of w.enemies) {
      if (o !== e && alive(o) && within(o, e, horn.r)) {
        o.hasteMul = horn.haste;
        o.hasteT = horn.time;
      }
    }
    w.emit('horn', { x: e.x, y: e.y, r: horn.r });
  }

  if (jump && e.dist > 40 && (e.jumpCd -= dt) <= 0 && remaining(w, e) > jump.dist + 60) {
    e.jumpCd = jump.every;
    e.jumpT = jump.time;
    e.jumpFrom = e.dist;
    e.jumpTo = e.dist + jump.dist;
    release(w, e);
    w.emit('jump', { x: e.x, y: e.y });
  }

  if (breath && (e.breathCd -= dt) <= 0) {
    const tower = nearestTower(w, e, breath.r);
    if (tower) {
      e.breathCd = breath.every;
      e.castT = w.time;
      e.dir = tower.x >= e.x ? 1 : -1;
      tower.burnT = breath.burn;
      tower.taps = breath.taps;
      w.emit('breath', { x: e.x, y: e.y, z: bodyZ(e), dir: e.dir, tx: tower.x, ty: tower.y, tower: tower.id });
      const mid = { x: lerp(e.x, tower.x, 0.6), y: lerp(e.y, tower.y, 0.6) };
      for (const s of w.soldiers) {
        if (!s.dead && !s.gone && (within(s, mid, breath.splash) || within(s, e, breath.splash))) hurtSoldier(w, s, breath.dmg);
      }
    } else {
      e.breathCd = 0.5;
    }
  }

  if (e.unstoppable) {
    // Too big to stop: anyone in the way gets stepped on.
    for (const s of w.soldiers) if (!s.dead && !s.gone && within(s, e, e.r * 0.8)) hurtSoldier(w, s, 160 * dt);
  }

  if (roar && e.roars < roar.at.length && e.hp < e.maxHp * roar.at[e.roars]) {
    e.roars++;
    e.castT = w.time;
    e.hasteMul = roar.haste;
    e.hasteT = roar.time;
    const paths = w.paths.length;
    for (let i = 0; i < roar.count; i++) spawnEnemy(w, roar.type, i % paths, 10 + i * 14, { summoned: true, gold: 4 });
    w.emit('roar', { x: e.x, y: e.y });
  }
}

function stepJump(w, e, dt) {
  const jump = e.def.jump;
  e.jumpT -= dt;
  const k = clamp(1 - e.jumpT / jump.time, 0, 1);
  e.dist = lerp(e.jumpFrom, e.jumpTo, k);
  e.z = Math.sin(k * Math.PI) * 70;
  place(w, e);
  if (e.jumpT <= 0) {
    e.jumpT = 0;
    e.z = 0;
    w.emit('land', { x: e.x, y: e.y, r: jump.r });
    for (const s of w.soldiers) if (!s.dead && !s.gone && within(s, e, jump.r)) hurtSoldier(w, s, jump.dmg);
  }
}

function nearestTower(w, e, r) {
  let best = null;
  let score = Infinity;
  for (const t of w.towers) {
    if (t.burnT > 0) continue;
    const q = (t.x - e.x) ** 2 + (t.y - e.y) ** 2;
    if (q < score && within(t, e, r)) {
      score = q;
      best = t;
    }
  }
  return best;
}

export function curse(w, e, hpMul) {
  release(w, e);
  e.chicken = true;
  e.maxHp = Math.max(20, e.maxHp * hpMul);
  e.hp = Math.min(e.hp, e.maxHp);
  e.armor = 0;
  e.resist = 0;
  e.hearts = 1;
  e.ghost = false;
  if (e.flying) e.flying = false;
  e.r = 14;
  e.freezeT = 0;
  w.emit('chicken', { x: e.x, y: e.y });
}

export { freeze };
