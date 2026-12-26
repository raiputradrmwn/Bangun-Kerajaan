/* Tugas pasukan di mode Bertahan Malam, dan jurus besar hero.
   u.tg: 'j' = Jaga (berkeliling di kota dan mendatangi bangunan yang diserang), 'k' = Keliling (siang berburu monster dan mengambil peti, senja pulang dan ikut menjaga), kosong = menunggu perintah */
import { kini, nanti } from '../inti/kini';
import { U } from '../data/unit';
import { S, ally, berkah, purse } from '../inti/kerajaan';
import { LAIRS } from '../peta/peta';
import { puff } from '../gambar/partikel';
import { freeNear } from '../peta/jalur';
import { sfx } from '../suara/bunyi';
import { say } from '../antarmuka/pesan';
import { addUnit, move } from './unit';
import { canHit, dmgOf, highOf, hpOf, hurt, maxHp } from '../tempur/hp';
import { attack, away, enlist } from '../tempur/serangan';
import { foes, heroes, zap } from './hero';
import { berjalan } from './barisan';
import { balai, milik, tentara } from './malam';

const JAUH = 55;
/* tempat berjaga ke-i dari n: menghadap arah datangnya wave kalau sudah diumumkan */
const pos = (h, A, i) => {
  if (A?.length) {
    const a = A[i % A.length],
      d = Math.hypot(a[0] - h.x, a[1] - h.z) || 1;
    return [h.x + ((a[0] - h.x) / d) * 8, h.z + ((a[1] - h.z) / d) * 8];
  }
  const a = i * 2.4;
  return [h.x + Math.cos(a) * 7, h.z + Math.sin(a) * 7];
};
const pulang = (l, h, A) => {
  const G = {};
  for (const [i, u] of l.entries()) {
    const n = A?.length ? i % A.length : 0;
    (G[n] ??= []).push(u);
  }
  for (const n in G) {
    const p = pos(h, A, +n),
      q = freeNear(p[0], p[1]);
    if (q) berjalan(G[n], q[0] + 0.5, q[1] + 0.5, true);
  }
};
const stepRegu = (f, m) => {
  const h = balai(f)[0];
  for (const u of heroes(f)) if (!u.duel && !u.ship && siap(u) <= 0) otomatis(u);
  if (!h) return;
  /* pasukan baru mengikuti pilihan pemain: semua jaga, separuh keliling, atau semua keliling */
  for (const u of kini.units)
    if (u.tg === undefined && milik(f)(u) && !u.camp && tentara(u))
      u.tg = u.type !== 'airship' && (T => (T === 2 || (T === 1 && (U[u.type].hero || +u.id.slice(1) % 2)) ? 'k' : 'j'))(purse(f).tak || 0);
  const L = kini.units.filter(u => milik(f)(u) && u.tg && !u.camp && !u.ship && !u.lead && tentara(u)),
    A = m.A?.[f],
    malam = m.f === 'm' || m.t - S.time < 40,
    nganggur = u => !u.task || u.task.pt,
    K = malam ? [] : L.filter(u => u.tg === 'k'),
    J = malam ? L : L.filter(u => u.tg === 'j');
  /* bangunan yang baru saja diserang didatangi penjaga yang menganggur */
  const B = kini.blds.filter(b => (b.foe || 0) === f && !b.duel && !b.inj && S.time - (b.lastT ?? -99) < 4 && b.last && !b.last.dead);
  const jauh = [];
  for (const u of J) {
    if (!nganggur(u)) {
      if (u.task.reg) u.task.reg = 0;
      continue;
    }
    const b = B.length ? B.reduce((a, o) => (away(o, u.x, u.z) < away(a, u.x, u.z) ? o : a)) : null;
    if (b && away(b, u.x, u.z) < 45 && canHit(u.type, b.last)) {
      attack(u, b.last, [u.x, u.z]);
      u.task.man = 1;
      continue;
    }
    if (away(h, u.x, u.z) > 13) {
      jauh.push(u);
      continue;
    }
    /* berjalan santai di sekitar tempatnya */
    if (u.task || (u.jt = (u.jt ?? Math.random() * 6) - 1) > 0) continue;
    u.jt = 4 + Math.random() * 6;
    const p = pos(h, A, +u.id.slice(1)),
      q = freeNear(p[0] + (Math.random() - 0.5) * 8, p[1] + (Math.random() - 0.5) * 8);
    if (!q || !m || U[u.type].air) continue;
    kini.reach1 = 600;
    move(u, q[0], q[1], [q[0] + 0.5, q[1] + 0.5]);
    kini.reach1 = 1e9;
    if (u.task) u.task.pt = 1;
  }
  if (jauh.length) pulang(jauh, h, A);
  if (!K.length) {
    if (m.rg) m.rg[f] = null;
    return;
  }
  /* regu keliling */
  const R = ((m.rg ??= {})[f] ??= { t: 0, rehat: 0 }),
    hp = K.reduce((a, u) => a + hpOf(u), 0) / K.reduce((a, u) => a + maxHp(u), 0);
  if (hp < 0.45) R.rehat = 1;
  else if (hp > 0.85) R.rehat = 0;
  if (R.rehat) {
    const l = K.filter(u => away(h, u.x, u.z) > 11 && !(u.task?.t === 'move' && !u.task.pt));
    if (l.length && !K.some(u => S.time - (u.lastT ?? -9) < 1.5 && u.task?.t === 'atk' && hp > 0.3)) pulang(l, h, null);
    return;
  }
  if (K.some(u => u.task?.t === 'atk')) return;
  const cx = K.reduce((a, u) => a + u.x, 0) / K.length,
    cz = K.reduce((a, u) => a + u.z, 0) / K.length,
    diam = K.filter(nganggur);
  if (R.s && R.s.i != null) {
    const D = kini.units.filter(u => u.den === R.s.i);
    if (!D.length) R.s = null;
    else if (Math.hypot(cx - R.s.x, cz - R.s.z) < 9) {
      for (const u of K) if (canHit(u.type, D[0])) attack(u, D[0]);
      return;
    }
  } else if (R.s && !m.peti.some(p => p[0] === R.s.x && p[1] === R.s.z) && !m.tw.some(a => !a[4] && a[1] === R.s.x)) R.s = null;
  if (!R.s) {
    const P = nanti.might(K),
      l = [];
    for (const [x, z] of m.peti) l.push({ x, z, v: Math.hypot(x - cx, z - cz) * 0.8 });
    for (const a of m.tw)
      if (!a[4] && !kini.units.some(u => u.den === a[3])) l.push({ x: a[1], z: a[2], v: Math.hypot(a[1] - cx, a[2] - cz) * 0.5 });
    LAIRS.forEach(([t, x, z], i) => {
      if (
        !kini.lairs[i].on ||
        Math.hypot(x - h.x, z - h.z) > JAUH + 25 ||
        (U[t].air && !K.some(u => canHit(u.type, kini.units.find(o => o.den === i) || {})))
      )
        return;
      const D = kini.units.filter(u => u.den === i);
      if (!D.length || nanti.might(D) * 1.5 > P) return;
      /* sarang yang menjaga hero tertawan didahulukan */
      l.push({ x, z, i, v: Math.hypot(x - cx, z - cz) * (m.tw.some(a => !a[4] && a[3] === i) ? 0.5 : 1) });
    });
    R.s =
      l
        .filter(
          o =>
            (Math.hypot(o.x - h.x, o.z - h.z) + Math.hypot(o.x - cx, o.z - cz)) / 3 + 25 < m.t - S.time && !(R.x === o.x && S.time < R.xt)
        )
        .sort((a, b) => a.v - b.v)[0] || null;
    R.n = 0;
  }
  if (!R.s) {
    const l = diam.filter(u => away(h, u.x, u.z) > 13);
    if (l.length) pulang(l, h, null);
    return;
  }
  if (diam.length >= K.length * 0.6) {
    /* tidak bisa sampai: coba tujuan lain */ if (++R.n > 4) {
      R.x = R.s.x;
      R.xt = S.time + 90;
      R.s = null;
      return;
    }
    const q = freeNear(R.s.x, R.s.z);
    if (q) berjalan(K, R.s.i != null ? q[0] + 0.5 : R.s.x, R.s.i != null ? q[1] + 0.5 : R.s.z, true);
  }
};
nanti.stepRegu = stepRegu;

/* ===== JURUS BESAR ===== satu untuk tiap hero. cd = detik sampai siap lagi, r = jaraknya */
const JURUS: Record<string, any> = {
  knight: {
    n: 'Teriakan Perang',
    cd: 45,
    r: 9,
    d: 'Semua musuh dalam 9 petak menyerang Kesatria. Selama 7 detik ia menerima separuh kerusakan, dan pasukan di dekatnya menyerang 30% lebih kuat'
  },
  hunter: { n: 'Hujan Panah', cd: 40, r: 9, d: 'Menghujani kerumunan musuh terpadat dalam 9 petak, 6 kali serangannya' },
  sage: { n: 'Badai Petir', cd: 45, r: 9, d: 'Menyambar sampai 10 musuh dalam 9 petak, 6 kali serangannya' },
  healer: {
    n: 'Cahaya Fajar',
    cd: 55,
    r: 10,
    d: 'Memulihkan 50% HP semua pasukan dalam 10 petak, dan membangkitkan sampai 3 pasukan yang gugur malam ini'
  }
};
const siap = u => Math.max(0, (u.jb || 0) - S.time);
/* pasukan yang gugur sejak senja, untuk Cahaya Fajar */
const gugur: Record<number, any[]> = {};
const catatGugur = u => {
  if (kini.mlm && u.foe !== 1 && !u.camp && !U[u.type].hero && !U[u.type].mach && tentara(u) && !u.duel)
    (gugur[u.foe || 0] ??= []).push([u.type, S.time]);
};
nanti.catatGugur = catatGugur;
const jurus = u => {
  const J = JURUS[u.type];
  if (!J || !kini.mlm || u.dead || u.ship || siap(u) > 0) return false;
  const L = foes(u.x, u.z, J.r, u).filter(e => e.k === 'unit' && !e.dead),
    dm = dmgOf(u) * 6;
  if (u.type !== 'healer' && !L.length) return false;
  if (u.type === 'knight') {
    for (const e of L) if (canHit(e.type, u)) attack(e, u, e.hm || [e.x, e.z]);
    u.tahT = 7;
    for (const o of kini.units) if (ally(o, u) && !o.duel && Math.hypot(o.x - u.x, o.z - u.z) <= J.r) o.semT = 7;
    puff(u.x, 0.6, u.z, 'gold', 40, 4, 0.12, 4);
    sfx('slam', u.x, u.z);
  } else if (u.type === 'hunter') {
    let b = L[0],
      n = 0;
    for (const e of L) {
      const c = L.filter(o => Math.hypot(o.x - e.x, o.z - e.z) <= 3.5).length;
      if (c > n) {
        n = c;
        b = e;
      }
    }
    const [x, z] = [b.x, b.z];
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * 6.283,
        r = Math.random() * 3.5;
      puff(x + Math.cos(a) * r, 2.6 + Math.random() * 2, z + Math.sin(a) * r, 'chip', 2, 0.4, 0.08, -2);
    }
    puff(x, 0.4, z, 'dust', 24, 3, 0.16, 4);
    sfx('blast', x, z);
    for (const e of foes(x, z, 3.5, u)) if (e.k === 'unit' && canHit(u.type, e)) hurt(e, dm, u);
  } else if (u.type === 'sage') {
    for (const e of L.sort((a, b) => hpOf(b) - hpOf(a)).slice(0, 10)) {
      zap(e);
      hurt(e, dm, u);
    }
  } else {
    let n = 0;
    for (const o of kini.units) {
      if (!ally(o, u) || o.duel || o.ship || U[o.type].mach || Math.hypot(o.x - u.x, o.z - u.z) > J.r) continue;
      if (o.dmg > 0) n++;
      o.dmg = Math.max(0, o.dmg - maxHp(o) * 0.5);
      puff(o.x, 0.5, o.z, 'leaf', 5, 0.7, 0.07, -1);
    }
    const f = u.foe || 0,
      G = (gugur[f] || []).filter(a => S.time - a[1] < 90);
    for (const [t] of G.splice(-3)) {
      const q = freeNear(u.x + (Math.random() - 0.5) * 3, u.z + 1);
      if (!q) continue;
      const o = addUnit(t, q[0] + 0.5, q[1] + 0.5);
      o.tg = 'j';
      if (f) enlist(o, f);
      puff(o.x, 0.6, o.z, 'gold', 12, 1.3, 0.08, 3);
      n++;
    }
    gugur[f] = G;
    if (!n) return false;
    sfx('ward', u.x, u.z);
  }
  u.jb = S.time + J.cd * (1 - berkah('jurus', u.foe) / 100);
  say(u.x, highOf(u) + 2.2, u.z, J.n + '!', '#ffe07a');
  return true;
};
/* dipakai sendiri kalau musuhnya ramai atau ada boss. Pemain bisa menekan tombolnya lebih dulu */
const otomatis = u => {
  const J = JURUS[u.type];
  if (!J) return;
  if (u.type === 'healer') {
    const l = kini.units.filter(o => ally(o, u) && !o.duel && !o.ship && !U[o.type].mach && Math.hypot(o.x - u.x, o.z - u.z) <= J.r);
    if (l.filter(o => hpOf(o) < maxHp(o) * 0.55).length >= 3) jurus(u);
    return;
  }
  const L = foes(u.x, u.z, J.r, u).filter(e => e.k === 'unit');
  if (L.length >= 5 || L.some(e => e.bos || maxHp(e) >= 2000)) jurus(u);
};
nanti.jurus = jurus;
/* memberi tugas t ('j', 'k', atau kosong) ke us */
const tugaskan = (us, t) => {
  for (const u of us)
    if (tentara(u) && !u.camp) {
      u.tg = t;
      u.lead = null;
      u.jt = 0;
    }
};

export { JURUS, jurus, siap, stepRegu, tugaskan };
