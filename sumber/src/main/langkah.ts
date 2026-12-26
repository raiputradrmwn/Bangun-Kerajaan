/* Satu langkah permainan. */
import { kini, nanti } from '../inti/kini';
import { S, isBot } from '../inti/kerajaan';
import { eye } from '../gambar/adegan';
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

/* ===== KOTA BOT YANG JAUH ===== di mode Bertahan Malam ada 12 kota yang diserang sekaligus. Yang jauh dari layar dan bukan milik pemain dihitung bergiliran: sekali tiap BAGI langkah, dengan waktu BAGI kali lebih panjang.
   Satu kota dan penyerangnya selalu mendapat giliran yang sama, jadi pertempurannya tetap adil. Kota pemain dan teman selalu dihitung penuh */
const BAGI = 3;
let giliran = 0;
const jauh = e => {
    const r = 26 + eye.d;
    return Math.abs(e.x - eye.x) > r || Math.abs(e.z - eye.z) > r;
  },
  /* kota yang diikuti e: yang diserangnya, sarangnya, atau miliknya sendiri. -1 = selalu dihitung penuh */ kota = e =>
    e.foe === 1 ? (e.raid != null ? (isBot(e.raid) ? e.raid : -1) : (e.den ?? -1)) : isBot(e.foe) ? e.foe : -1,
  /* pengali waktu untuk e di langkah ini, 0 = belum gilirannya */ laju = e => {
    if (!kini.mlm || !jauh(e)) return 1;
    const k = kota(e);
    return k < 0 ? 1 : k % BAGI === giliran ? BAGI : 0;
  };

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
    giliran = (giliran + 1) % BAGI;
    const aktif = [],
      jarang = [];
    riot.clear();
    hitungSerbu();
    for (const u of kini.units) if (u.den != null && u.task?.t === 'atk' && !u.task.e.dead && !riot.has(u.den)) riot.set(u.den, u);
    for (const u of [...kini.units])
      if (!asleep(u)) {
        const n = laju(u);
        if (!n) continue;
        (n > 1 ? jarang : aktif).push(u);
        turn(u.foe);
        stepUnit(u, dt * n);
      }
    for (const b of [...kini.blds]) {
      const n = laju(b);
      if (!n) continue;
      turn(b.foe);
      stepBld(b, dt * n);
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
    if (kini.mlm) {
      const hidup = u => !u.dead;
      renggang(aktif.filter(hidup), dt);
      if (jarang.length) renggang(jarang.filter(hidup), dt * BAGI);
    } else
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
