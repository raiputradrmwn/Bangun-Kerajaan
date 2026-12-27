/* Sarang monster. */
import { kini, nanti } from '../inti/kini';
import { fmt } from '../inti/dasar';
import { BEAT, RK, ROAM, U, brood } from '../data/unit';
import { XPR } from '../data/hero';
import { ITEM, haul } from '../data/item';
import { S, isBot, sideN, tune } from '../inti/kerajaan';
import { HALL, LAIRS, free, idx, inn } from '../peta/peta';
import { PI } from '../gambar/model';
import { eye } from '../gambar/adegan';
import { puff } from '../gambar/partikel';
import { freeNear } from '../peta/jalur';
import { tellTo } from './sumberdaya';
import { say } from '../antarmuka/pesan';
import { addUnit, move } from './unit';
import { FLY, highOf, listing, maxHp } from '../tempur/hp';
import { avenge, axN, ballN, crAt, crN, hwN, ramN } from '../tempur/jurus';
import { attack, away, enlist, eyes, nest, seek } from '../tempur/serangan';
import { giveXp } from './hero';
import { lay } from './item';

/* ===== MONSTER ===== lairs = keadaan tiap sarang di LAIRS: on = masih ada isinya, t = detik sampai terisi lagi (-1 = tidak pernah). den = nomor sarang monster u, hm = tempatnya di sarang itu */
kini.lairs = LAIRS.map(() => ({ t: 0, on: false }));
kini.lq = 0;
/* tempat ekor ke-k dari n di sekeliling tengah sarang */
const spot = (i, k, n) => {
  const [t, x, z] = LAIRS[i],
    a = (k * 2 * PI) / n + 0.5,
    r = n > 1 ? 1 + U[t].r * 0.5 + Math.max(0, n - 4) * 0.15 : 0;
  return [x + 0.5 + Math.cos(a) * r, z + 0.5 + Math.sin(a) * r];
};
/* crowd = isi satu sarang t dengan jumlah acak */
const crowd = t => brood(t, U[t].pack + Math.floor(Math.random() * (Math.max(0, (U[t].packX || 0) - U[t].pack) + 1)));
const hatch = i => {
  const L = crowd(LAIRS[i][0]);
  for (const [k, t] of L.entries()) {
    const d = U[t];
    let [x, z] = spot(i, k, L.length);
    if (!d.air && !free(Math.floor(x), Math.floor(z))) {
      const f = freeNear(x, z);
      if (!f) continue;
      x = f[0] + 0.5;
      z = f[1] + 0.5;
    }
    const u = enlist(addUnit(t, x, z));
    Object.assign(u, { den: i, hm: [x, z], face: Math.atan2(HALL[0] + 2 - x, HALL[1] + 2 - z), alt: d.air ? FLY : 0 });
    puff(x, 0.5, z, 'dust', 6, 1, 0.12, 3);
  }
  Object.assign(kini.lairs[i], { t: 0, on: true });
};
/* detik sampai sarang i terisi lagi setelah isinya habis. -1 = tidak pernah, berlaku untuk semua penjaga tambang */
const again = i => (LAIRS[i][3] != null || /* reruntuhan */ LAIRS[i][4] ? -1 : U[LAIRS[i][0]].back || -1);
/* sarang tidak terisi lagi selama ada bangunan pemain di dekatnya, atau pasukan pemain di depannya */
const settled = i => {
  const [t, x, z, g] = LAIRS[i],
    m = kini.mines[g];
  return (
    kini.blds.some(
      b =>
        b.foe !== 1 &&
        !b.duel &&
        !b.pg &&
        (away(b, x + 0.5, z + 0.5) <= ROAM ||
          /* penjaga juga tidak dipasang di tambang yang sudah dipakai Balai pemain */ (m &&
            b.type === 'hall' &&
            nanti.gapTo(m, b.i, b.j, b.s) <= nanti.hallR()))
    ) || kini.units.some(u => u.foe !== 1 && !u.duel && !u.hid && Math.hypot(u.x - x, u.z - z) <= Math.max(4, U[t].see) + 3)
  );
};
/* patroli: isi sarang bersama-sama memutari sarangnya. w = titik berikutnya, a = arahnya dari tengah sarang, pw = detik istirahat di tiap titik. Titiknya selalu tersambung dengan sarang lewat tanah lapang dalam BEAT petak */
const beat = (l, i) => {
  const [t, x, z] = LAIRS[i],
    d = U[t],
    air = d.air,
    ok = (a, b) => (air ? inn(a, b) && kini.land(a, b) : free(a, b)),
    L = [],
    S = new Set(),
    Q = [[x, z]];
  while (Q.length) {
    const [a, b] = Q.pop(),
      k = a + b * kini.N;
    if (S.has(k) || Math.hypot(a - x, b - z) > BEAT || (!ok(a, b) && (a !== x || b !== z))) continue;
    S.add(k);
    const e = Math.hypot(a - x, b - z);
    if (e >= 2 && (air || (ok(a + 1, b) && ok(a - 1, b) && ok(a, b + 1) && ok(a, b - 1)))) L.push([a, b, e]);
    Q.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
  }
  l.d ??= Math.random() < 0.5 ? 1 : -1;
  l.a = (l.a ?? Math.random() * 2 * PI) + l.d * (0.8 + Math.random() * 0.8);
  l.pw = 1.5 + Math.random() * 2.5;
  let m = null,
    s = -9;
  for (const [a, b, e] of L) {
    const v = Math.cos(Math.atan2(b - z, a - x) - l.a) * 3 + e * 0.25 + Math.random() * 0.4;
    if (v > s) {
      s = v;
      m = [a + 0.5, b + 0.5];
    }
  }
  l.w = m;
};
/* jenis monster yang masih menjaga tambang m */
const guards = m => listing([...new Set(kini.units.filter(u => u.den != null && LAIRS[u.den]?.[3] === m.n).map(u => U[u.type].n))]);
let genap = false;
const stepLairs = dt => {
  if ((kini.lq -= dt) > 1e-6) return;
  kini.lq += 0.5;
  /* dengan 12 kota, tidurnya sarang cukup diperiksa tiap detik */ if (!kini.mlm || (genap = !genap)) doze();
  /* on = sarang yang masih ada isinya, sibuk = yang isinya ada yang sedang mengerjakan sesuatu */ const on = new Set(),
    sibuk = new Set();
  for (const u of kini.units)
    if (u.den != null) {
      on.add(u.den);
      if (u.task) sibuk.add(u.den);
    }
  kini.lairs.forEach((l, i) => {
    if (on.has(i)) {
      l.on = true;
      if (l.zz) return;
      if (!sibuk.has(i) && (l.pw = (l.pw ?? Math.random() * 3) - 0.5) <= 0) beat(l, i);
    } else if (l.on) {
      l.on = false;
      l.t = again(i);
    } else if (l.t >= 0 && (l.t -= 0.5) <= 0) {
      if (settled(i)) l.t = 15;
      else hatch(i);
    }
  });
};
/* monster yang tidak sedang bertempur: pulih setelah 3 detik tidak diserang (ch). Yang diam atau berpatroli (task.pt) menyerang yang terdekat: dalam jarak pandangnya, atau sejauh lawan teman sesarangnya yang sedang bertempur (q). Selain itu ikut patroli */
/* riot = satu monster yang sedang bertempur di tiap sarang, dicatat di awal tiap langkah */
const riot = new Map(),
  stepWild = (u, dt) => {
    if (u.raid != null) {
      nanti.roamRaid(u, dt);
      return;
    }
    u.ch = (u.ch || 0) + dt;
    if (u.dmg > 0 && u.ch > 3) {
      u.dmg = Math.max(0, u.dmg - maxHp(u) * 0.1 * dt);
      if (u.crk) u.crk = Math.min(u.crk, crN(u));
      if (u.axk) u.axk = Math.min(u.axk, axN(u));
      if (u.fbk) u.fbk = Math.min(u.fbk, ballN(u));
      if (u.rmk) u.rmk = Math.min(u.rmk, ramN(u));
      if (u.hwk) u.hwk = Math.min(u.hwk, hwN(u));
      if (Math.random() < dt * 7) puff(u.x + (Math.random() - 0.5) * U[u.type].r * 2, 0.4, u.z, 'leaf', 1, 0.6, 0.07, -1);
    }
    if ((u.task && !u.task.pt) || (u.sk = (u.sk || 0) - dt) > 0) return;
    u.sk = 0.3;
    const h = u.hm || [u.x, u.z],
      m = riot.get(u.den),
      q = m?.task?.t === 'atk' && !m.task.e.dead ? m.task.e : null,
      r = Math.max(eyes(u), q ? away(q, u.x, u.z) + 0.01 : 0),
      e = r ? seek(u, r) : null;
    if (e) {
      attack(u, e, h);
      return;
    }
    if (u.task) return;
    const w = kini.lairs[u.den]?.w,
      n = nest(u);
    let p = w && u.hm ? [w[0] + h[0] - n[0], w[1] + h[1] - n[1]] : h;
    if (w && !U[u.type].air && !free(Math.floor(p[0]), Math.floor(p[1]))) p = w;
    if (Math.hypot(p[0] - u.x, p[1] - u.z) > 1) {
      kini.reach1 = 500;
      move(u, Math.floor(p[0]), Math.floor(p[1]), p);
      kini.reach1 = 1e9;
      if (u.task) u.task.pt = 1;
    }
  };
/* sarang yang jauh dari pemain dan dari layar tidur (l.zz): isinya diam di tempat sampai ada yang mendekat dalam NAP petak. Yang terluka atau sedang bertempur tidak ikut tidur. nap = false mematikannya, untuk pengujian. Untuk bot jaraknya cukup NAPB, karena tidak ada yang melihatnya */
const NAP = 45,
  NAPB = 22;
kini.nap = true;
const PX: number[] = [],
  PZ: number[] = [],
  PR: number[] = [];
const doze = () => {
    /* PX, PZ, PR = letak semua unit dan bangunan selain monster, dan jarak yang membangunkan sarang di sekitarnya */
    let n = 0;
    const busy = new Set();
    for (const l of [kini.units, kini.blds])
      for (const u of l) {
        if (u.foe === 1 || u.hid) continue;
        PX[n] = u.x;
        PZ[n] = u.z;
        PR[n++] = isBot(u.foe) ? NAPB : NAP;
      }
    PX.length = PZ.length = PR.length = n;
    for (const u of kini.units) if (u.den != null && (u.dmg > 0 || (u.task && !u.task.pt))) busy.add(u.den);
    const adaDekat = (x, z) => {
      for (let i = 0; i < n; i++) if (Math.abs(PX[i] - x) < PR[i] && Math.abs(PZ[i] - z) < PR[i]) return true;
      return false;
    };
    kini.lairs.forEach((l, i) => {
      const [, x, z] = LAIRS[i];
      l.zz =
        kini.nap &&
        !busy.has(i) &&
        (Math.abs(x - eye.x) > nanti.SEEN || Math.abs(z - eye.z) > nanti.SEEN) &&
        !adaDekat(x, z);
    });
  },
  asleep = u => u.den != null && kini.lairs[u.den]?.zz;
/* ===== TANGISAN RAJA GOBLIN ===== u baru saja kalah dan memanggil goblin (cry di U) di tempatnya. wk = kekuatan yang dipanggil dibanding aslinya: HP, serangan, XP, dan peluang itemnya. Mereka ikut menghuni sarangnya, jadi sarang itu baru habis setelah mereka juga kalah, dan langsung menyerang lawan terdekat. Monster raid tidak memakai skill ini */
const cries = u => !!U[u.type].cry && U[u.type].cryN > 0 && u.raid == null && !u.wk,
  cryL = d => listing(d.cry.map(k => `${d.cryN} ${U[k].n}`)),
  cryT = d =>
    d.cry && d.cryN > 0
      ? `Tangisan Raja Goblin: saat kalah, langsung memanggil ${cryL(d)} dengan HP, serangan, XP, dan peluang item ${nanti.num(d.cryP)}% dari aslinya. Tidak berlaku saat raid.`
      : '';
nanti.cryT = cryT;

const wail = u => {
  if (!cries(u)) return;
  const d = U[u.type],
    used = new Set(),
    h = u.hm || [u.x, u.z];
  let a = null;
  for (const [k, t] of d.cry.flatMap(t => Array(d.cryN).fill(t)).entries()) {
    const q = k % 2 ? -0.8 : 0.8,
      f = freeNear(u.x + q, u.z + 0.3, used, 8);
    if (!f) continue;
    used.add(idx(...f));
    const v = enlist(addUnit(t, f[0] + 0.5, f[1] + 0.5));
    Object.assign(v, { wk: d.cryP / 100, den: u.den, hm: [h[0] + q, h[1]], face: u.face, cd: 0.5 });
    puff(v.x, 0.5, v.z, 'dust', 10, 1.2, 0.13, 3);
    a ??= v;
    const e = seek(v, ROAM);
    if (e) attack(v, e, v.hm);
  }
  if (a) sob(a);
};
/* tulisannya, juga di layar teman (kejadian 5) */
const sob = a => {
  nanti.evt(5, a);
  say(a.x, highOf(a) + 1.8, a.z, 'Tangisan Raja Goblin!', '#b9ea8c');
  puff(a.x, 0.6, a.z, 'leaf', 12, 1.6, 0.08, 2);
};
const slain = u => {
  if (u.scald && !u.last) {
    puff(u.x, highOf(u), u.z, 'fire', 14, 1.6, 0.1, 4);
    wail(u);
    avenge(u);
    return;
  }
  const d = U[u.type],
    XP = Math.round(d.xp * (u.wk || 1)),
    n = Math.round(10 + d.r * 24),
    got = (
      d.nil || (u.raid != null && Math.random() >= (kini.mlm ? (u.bos ? 1 : 0.1) : nanti.RAID.drop)) || (u.wk && Math.random() >= u.wk)
        ? []
        : haul(d.rk)
    ).filter(t => lay(t, u.x, u.z)),
    by = u.last?.foe > 1 ? u.last.foe : 0,
    drop = got.length ? ` dan menjatuhkan ${listing(got.map(t => ITEM[t].n))}` : '',
    /* penjaga terakhir sebuah tambang */ g = u.den != null ? LAIRS[u.den][3] : null,
    bebas = g != null && !kini.units.some(o => o !== u && !o.dead && o.den != null && LAIRS[o.den][3] === g);
  if (!by) S.hunt++;
  puff(u.x, highOf(u), u.z, 'gold', n, 1 + d.r, 0.09, 4);
  puff(
    u.x,
    0.5,
    u.z,
    'dust',
    n,
    1.4 + d.r,
    0.16,
    4
  ); /* yang dikalahkan pihak lain hanya diberitahukan kalau ada pasukan pemain di dekatnya */
  if (by && (RK[d.rk].t || got.length) && kini.units.some(o => !o.foe && !o.duel && Math.hypot(o.x - u.x, o.z - u.z) <= 20))
    tellTo(0, `${d.n} rank ${d.rk} dikalahkan ${sideN(by)}${drop}.`, 5);
  if (kini.mlm && u.raid == null) nanti.majuMisi(by, 'buru');
  if (u.raid != null && kini.mlm) nanti.upah(u, by, got);
  else if (RK[d.rk].t || d.pack < 2 || got.length || bebas)
    tellTo(
      by,
      `${d.n} rank ${d.rk} tumbang${drop}. ${cries(u) ? `Tangisannya memanggil ${cryL(d)}. ` : ''}` +
        (kini.units.some(o => U[o.type].hero && (o.foe || 0) === by && !o.duel && !o.ship && Math.hypot(o.x - u.x, o.z - u.z) <= XPR)
          ? `${fmt(XP)} XP untuk hero di dekatnya.`
          : `Tidak ada hero dalam ${XPR} petak, jadi XP-nya hilang.`) +
        (bebas
          ? ' Tambangnya sekarang bebas: pilih tambangnya, lalu tekan ' + (kini.mlm ? 'Bangun Pos Tambang' : 'Bangun Balai di sini') + '.'
          : ''),
      bebas ? 7 : 5
    );
  giveXp(u.x, u.z, XP, by);
  wail(u);
  avenge(u);
};
/* perkiraan jumlah Prajurit (Pemanah untuk monster terbang) yang cukup untuk satu sarang jenis t, tanpa hero, upgrade, dan item. Angka .85 dan 3.5 dicocokkan dengan pertempuran di permainan. 0 = lebih dari yang muat dalam populasi */
const needOf = t => {
    const a = needBy(t),
      q = U[a],
      top = Math.floor(tune.maxPop / q.pop);
    for (let n = 1; n <= top; n++) {
      /* pasukan mengeroyok satu per satu, dari pemimpin sarangnya */ const L = brood(t).map(k => U[k]),
        H = L.map(m => m.hp);
      let A = n * q.hp,
        z = 0,
        y = 0,
        v = 0,
        o = 0,
        w = 0,
        W = 0;
      while (A > 0 && L.length) {
        const x = Math.ceil(A / q.hp);
        let D = ((x * 0.85 * q.dmg) / q.cd) * 0.25;
        /* Kemarahan Jendral: semua orc di sarangnya menahan sebagian tiap serangan dan memukul lebih keras */ const F =
          L[0].raH && H[0] <= L[0].raH ? L[0] : null;
        /* Kulit Kuat */ const G = L[0].hdH && H[0] <= L[0].hdH ? L[0].hdA : 0;
        if (F || G) D *= 1 - Math.min(0.9, ((F ? F.aArm : 0) + G) / q.dmg);
        while (L.length && D >= H[0]) {
          D -= H[0];
          const m = L.shift();
          H.shift();
          /* yang dipanggil saat kalah */ if (m.cry)
            for (const k of m.cry)
              for (let i = m.cryN; i-- > 0;) {
                const o = U[k],
                  f = m.cryP / 100;
                L.push({ ...o, dmg: o.dmg * f });
                H.push(o.hp * f);
              }
        }
        H[0] -= D;
        /* Pukulan Retakan: lebih dari separuh pasukan berdiri di atas tiap retakan. .75 juga dicocokkan dengan pertempuran di permainan */ if (
          L[0]
        ) {
          const m = L[0],
            c = crAt(m, H[0]);
          if (c > z) {
            A -= (c - z) * x * 0.75 * m.dmg * (m.crM - 1 + Math.floor(m.crT / m.crC));
            z = c;
          }
        }
        /* Bola Api: pasukan yang berkumpul hampir semuanya terkena */ {
          const m = L[0];
          if (m?.baS) {
            const c = Math.floor((m.hp - H[0]) / m.baS);
            if (c > y) {
              A -= (c - y) * x * 0.8 * m.baD;
              y = c;
            }
          }
          /* Hawa Panas: semua pasukan terkena, juga yang tidak ikut memukul */ if (m?.hwH) {
            const c = H[0] > m.hwH ? 0 : 1 + Math.floor((m.hwH - H[0]) / m.hwS);
            if (c > w) {
              W += (c - w) * m.hwT;
              w = c;
            }
            if (W > 0) {
              A -= x * m.hwD * 0.25;
              W -= 0.25;
            }
          }
          /* Serudukan, lalu yang dipanggilnya */ if (m?.rmS) {
            const c = Math.floor((m.hp - H[0]) / m.rmS);
            if (c > v) {
              A -= (c - v) * m.rmD;
              v = c;
            }
          }
          if (m?.clH && !o && H[0] <= m.clH) {
            o = 1;
            for (let i = m.clN; i-- > 0;) {
              L.push(U[m.clT]);
              H.push(U[m.clT].hp);
            }
          }
        }
        for (const [i, m] of L.entries())
          A -= ((Math.min(1 + (m.area || 0) * 2.5, x) * (m.dmg + (F ? F.aPow : 0))) / (m.swH && H[i] <= m.swH ? m.swC : m.cd)) * 0.25;
      }
      if (A > 0) return n;
    }
    return 0;
  },
  needBy = t => (U[t].air ? 'archer' : 'soldier'),
  needT = t => {
    const n = needOf(t),
      q = U[needBy(t)].n;
    return n ? `sekitar ${n} ${q}` : `lebih dari ${Math.floor(tune.maxPop / U[needBy(t)].pop)} ${q}`;
  };

export { again, asleep, cries, crowd, cryL, cryT, guards, hatch, needOf, needT, riot, settled, slain, sob, spot, stepLairs, stepWild };
