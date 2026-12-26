/* Satu langkah permainan. */
import { kini, nanti } from '../inti/kini';
import { S } from '../inti/kerajaan';
import { drawTree } from '../gambar/panggung';
import { puff } from '../gambar/partikel';
import { turn } from './sumberdaya';
import { sfx, stepDig } from '../suara/bunyi';
import { falling, shaking } from './unit';
import { highOf, thaw } from '../tempur/hp';
import { stepCracks } from '../tempur/jurus';
import { GR, gridUp, hitungSerbu, stepShots, stepWards } from '../tempur/serangan';
import { stepDrops } from './item';
import { renggang } from './barisan';
import { asleep, riot, stepLairs } from './monster';
import { stepRaid } from './raid';
import { stepMalam } from './malam';
import { stepCrash, stepUnit } from './langkahUnit';
import { stepBld } from './langkahBangunan';
import { stepBots, stepFate } from '../bot/bot';
import { stepArena } from './simulasi';

/* ===== LOOP ===== */
const step = dt => {
    gridUp();
    try {
      step0(dt);
    } finally {
      GR.on = false;
    }
  },
  step0 = dt => {
    S.time += dt;
    riot.clear();
    hitungSerbu();
    for (const u of kini.units) if (u.den != null && u.task?.t === 'atk' && !u.task.e.dead && !riot.has(u.den)) riot.set(u.den, u);
    for (const u of [...kini.units])
      if (!asleep(u)) {
        turn(u.foe);
        stepUnit(u, dt);
      }
    for (const b of [...kini.blds]) {
      turn(b.foe);
      stepBld(b, dt);
    }
    stepBots(dt);
    turn(0);
    stepFate(dt);
    stepShots(dt);
    stepCrash(dt);
    stepCracks(dt);
    stepWards(dt);
    stepArena(dt);
    stepLairs(dt);
    kini.mlm ? stepMalam(dt) : stepRaid(dt);
    stepDrops();
    for (const e of kini.dums) thaw(e, dt);
    for (const e of kini.dums)
      if (e.dead && (e.back -= dt) <= 0) {
        e.dead = false;
        e.dmg = 0;
        e.slT = 0;
        puff(e.x, highOf(e), e.z, 'dust', 8, 1, 0.12, 3);
      }
    renggang(
      kini.units.filter(u => !asleep(u)),
      dt
    );
    scenery(dt);
  };
/* pohon tumbang dan bergoyang, tambang yang sudah habis amblas */
const scenery = dt => {
  stepDig(dt);
  for (const t of falling) {
    t.fall += dt;
    if (t.fall <= dt * 1.001) sfx('tree', t.x, t.z);
    if (t.fall >= 0.8 && t.fall - dt < 0.8) puff(t.x + Math.sin(t.dir) * 1.4, 0.2, t.z + Math.cos(t.dir) * 1.4, 'dust', 8, 1, 0.13, 3);
    drawTree(t);
    if (t.fall >= 2) falling.delete(t);
  }
  for (const t of shaking) {
    t.shake = Math.max(0, t.shake - dt);
    if (!t.dead) drawTree(t);
    if (!t.shake) shaking.delete(t);
  }
  for (const m of kini.mines) if (m.gold <= 0 && m.m.position.y > -3) m.m.position.y -= dt * 1.2;
};
nanti.scenery = scenery;

export { scenery, step };
