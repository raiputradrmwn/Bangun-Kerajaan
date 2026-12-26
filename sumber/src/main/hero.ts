/* Hero: skill, XP, dan level. */
import { kini, nanti } from '../inti/kini';
import * as T from 'three';
import { fmt } from '../inti/dasar';
import { U, per } from '../data/unit';
import { HX, KIN, SKILL, XPR, asal } from '../data/hero';
import { ITEM } from '../data/item';
import { BAKAT, BLV } from '../data/malam';
import { XPK, ally, berkah, heroMax, isBot, owner, purse, topLv } from '../inti/kerajaan';
import { GEO } from '../gambar/model';
import { scene } from '../gambar/adegan';
import { puff } from '../gambar/partikel';
import { tell, tellTo } from './sumberdaya';
import { sfx } from '../suara/bunyi';
import { say } from '../antarmuka/pesan';
import { airX, bakat, canHit, flies, gear, highOf, hpOf, hurt, kit, kv, listing, maxHp, nameOf, powOf } from '../tempur/hp';
import { away, rivals } from '../tempur/serangan';

/* ===== HERO: SKILL, XP, LEVEL ===== */
const heroes = (f = 0) => kini.units.filter(u => U[u.type].hero && u.free !== 2 && (u.foe || 0) === f),
  heroQ = (f = 0) => kini.blds.flatMap(b => ((b.foe || 0) === f ? b.q : [])).filter(q => U[q.type].hero);
nanti.heroes = heroes;

/* S.roster = hero terpilih {jenis:{lv,xp,bag}}, permanen sejak heronya datang. lv, xp, dan bag (item) dicatat saat gugur dan dipakai lagi saat dibangkitkan. picked juga menghitung hero yang masih dipanggil */
const picked = (f?) => [...new Set([...Object.keys(purse(f).roster), ...heroQ(f).map(q => q.type)])];
/* status hero t: 'queue' = sedang dipanggil atau dibangkitkan, 'alive', 'fallen', '' = belum terpilih */
const heroSt = (t, f?) =>
  heroQ(f).some(q => q.type === t) ? 'queue' : heroes(f).some(u => u.type === t) ? 'alive' : purse(f).roster[t] ? 'fallen' : '';
/* harga dan waktu melatih t. Hero gugur: naik per level */
const priceOf = (t, f?) => {
  const o = U[t],
    l = (purse(f).roster[t]?.lv || 1) - 1;
  return { g: o.g + (o.gL || 0) * l, w: o.w, time: o.time + (o.timeL || 0) * l };
};
const costT = p =>
  [
    [p.g, 'emas'],
    [p.w, 'kayu']
  ]
    .filter(a => a[0])
    .map(([n, k]) => fmt(n) + ' ' + k)
    .join(', ') || 'gratis';
const heroDown = u => {
  puff(u.x, 1, u.z, 'gold', 18, 1.6, 0.08, 2);
  say(u.x, highOf(u) + 1, u.z, 'Gugur', '#ffb199');
  if (u.free === 2) {
    if (!u.duel) nanti.spill(u);
    for (const o of kini.units) if (o.lead === u) o.lead = null;
    tell(u, nameOf(u) + ' gugur.', 5);
    return;
  }
  const lost = nanti.shed(u);
  purse(u.foe).roster[u.type] = { lv: u.lv, xp: u.xp, bag: u.bag, pl: purse(u.foe).roster[u.type]?.pl };
  if (u.last && u.last.foe !== 1 && !owner(u.last, u)) tellTo(u.last.foe, nameOf(u) + ' gugur.', 5);
  const p = priceOf(u.type, u.foe);
  tell(
    u,
    kini.mlm
      ? `${nameOf(u)} gugur. Ia kembali saat fajar.`
      : `${nameOf(u)} gugur${lost.length ? ` dan menjatuhkan ${listing(lost.map(t => ITEM[t].n))}` : ''}. Bangkitkan di Altar Hero: ${costT(p)}, ${p.time} detik.`,
    6
  );
};
/* kekuatan skill hero t di level l, sejak SK_LV tetap (lihat per) */
const skv = (t, l, i = 0) => per(U[t], SKILL[t][i][3], l),
  skT = (t, l) => SKILL[t].map(([n, d], i) => `${n}: ${d(skv(t, l, i), U[t], l)}`).join(' ');
nanti.skv = skv;

/* rata-rata kerusakan per detik hero t level l ke satu sasaran, termasuk skill. on = bagian serangan yang terjadi saat efek berpeluang p sedang aktif; n = jumlah serangan tiap kali efeknya muncul */
const dps = (t0, l) => {
  const t = asal(t0),
    h = U[t0],
    d = per(h, 'dmg', l),
    pc = k => Math.min(1, per(h, k, l) / 100),
    on = (p, n) => 1 - (1 - p) ** n;
  if (t === 'sage') {
    const a = on(pc('pk'), Math.floor(per(h, 'pwT', l) / h.cd + 1e-6) + 1),
      b = skv(t0, l, 1) / 100;
    return (d * (1 + a * b) + ((1 - a) * pc('ck') + a * Math.min(1, pc('ck') + b)) * skv(t0, l)) / h.cd;
  }
  if (t === 'hunter')
    return (d * (1 + (skv(t0, l) / 100 - 1) / h.skE)) / (h.cd + (h.qkC - h.cd) * on(pc('qk'), Math.ceil(h.qkT / h.qkC - 1e-6)));
  return d / h.cd;
};
/* semua lawan penyerang u dalam r petak dari x, z, termasuk bangunan */
const foes = (x, z, r, u) => rivals(u, x, z, r + 0.3).filter(o => away(o, x, z) <= r + (o.s > 1 ? 0 : 0.3));
nanti.foes = foes;

/* petir ke o: dari langit, atau dari titik p = [x, y, z]. l = panjangnya */
const ZM = new T.MeshBasicMaterial({ vertexColors: true }),
  zaps = [],
  zap = (o, p?) => {
    if (!p) nanti.evt(2, o, o);
    const m = new T.Mesh(GEO.bolt, ZM);
    let l = 1;
    if (p) {
      const y = highOf(o),
        d = new T.Vector3(p[0] - o.x, p[1] - y, p[2] - o.z);
      l = d.length() / 4.95;
      m.position.set(o.x, y, o.z);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    } else {
      m.position.set(o.x, 0, o.z);
      m.rotation.y = Math.random() * 6;
    }
    scene.add(m);
    sfx('zap', o.x, o.z);
    zaps.push({ m, t: 0.4, l });
    puff(o.x, 0.4, o.z, 'magic', 8, 1.6, 0.08, 3);
  };
nanti.zap = zap;

const stepZaps = dt => {
  for (let i = zaps.length; i--;) {
    const s = zaps[i];
    s.t -= dt;
    if (s.t <= 0) {
      scene.remove(s.m);
      zaps.splice(i, 1);
    } else s.m.scale.set(0.3 + s.t * 2, s.l, 0.3 + s.t * 2);
  }
};
/* dipanggil tiap kali unit yang punya skill (kit K) menyerang e, hasilnya pengali kerusakan serangan itu */
const strike = (u, e, K) => {
  const h = K.h;
  if (K.t === 'hunter' && ++u.hits % h.skE === 0) return kv(K, 0) / 100;
  /* Sambaran Petir mengenai sasaran dan semua musuh di sekitarnya. nz = berapa kali keluar */ if (
    K.t === 'sage' &&
    Math.random() * 100 < per(h, 'ck', K.l) + powOf(u)
  ) {
    u.nz = (u.nz || 0) + 1;
    const z = foes(e.x, e.z, h.skR, u);
    for (const o of z) {
      if (u.type === 'pyro') puff(o.x, 0.5, o.z, 'fire', 10, 1.6, 0.12, 1);
      else zap(o);
      hurt(o, kv(K, 0) / (h.zs ? z.length : 1), u);
    }
  }
  return 1;
};
nanti.strike = strike;

const cleave = (u, e, dm, K) => {
  puff(e.x, 0.6, e.z, 'gold', 6, 1.7, 0.05, 3);
  for (const o of foes(e.x, e.z, K.h.skR, u)) if (o !== e && canHit(u.type, o)) hurt(o, (dm * airX(u.type, o) * kv(K, 0)) / 100, u);
};
nanti.cleave = cleave;

/* petarung jarak dekat melompat saat memukul monster udara, dan monsternya terbang rendah sebentar. Hanya gerakan, tidak mengubah jarak serangan */
const leap = (u, e) => {
  if (!flies(e)) return;
  u.jp = 1;
  e.low = 1.8;
};
nanti.leap = leap;

/* pemulihan otomatis unit u dari Cahaya Penyembuh, sudah termasuk Tongkat Suci: v = HP per unit, c = jeda, r = radius, n = jumlah unit. null kalau u tidak punya skill itu, atau skillnya belum terbuka */
const mendOf = u => {
  const K = kit(u);
  return K?.t === 'healer'
    ? { v: kv(K, 0) * (1 + bakat(u, 'obat') / 100), c: Math.max(0.2, K.h.skC - gear(u, 'cdr')), r: K.h.skR, n: K.h.skN + gear(u, 'plus') }
    : null;
};
/* waktu skill dan pemulihan otomatis, untuk hero dan pasukan */
const stepHero = (u, dt) => {
  u.sc = Math.max(0, u.sc - dt);
  if (u.dmg > 0 && U[u.type].hero) {
    const p = bakat(u, 'pul');
    if (p) u.dmg = Math.max(0, u.dmg - (maxHp(u) * p * dt) / 100);
  }
  if (u.qt > 0) {
    u.qt = Math.max(0, u.qt - dt);
    if (Math.random() < dt * 9) puff(u.x, 0.2, u.z, 'leaf', 1, 0.5, 0.06, -1);
  }
  if (u.pt > 0) {
    u.pt = Math.max(0, u.pt - dt);
    if (Math.random() < dt * 9) puff(u.x, 0.2, u.z, 'magic', 1, 0.5, 0.06, -1);
  }
  const m = u.sc <= 1e-6 && (KIN[u.type] || asal(u.type)) === 'healer' && mendOf(u);
  if (!m) return;
  const l = kini.units
    .filter(
      o =>
        ally(o, u) && !o.duel === !u.duel && !o.hid && !o.ship && !U[o.type].air && o.dmg > 1e-6 && Math.hypot(o.x - u.x, o.z - u.z) <= m.r
    )
    .sort((a, b) => hpOf(a) / maxHp(a) - hpOf(b) / maxHp(b))
    .slice(0, m.n);
  if (l.length) u.sc = m.c;
  for (const o of l) {
    const n = Math.min(o.dmg, m.v);
    o.dmg -= n;
    say(o.x, highOf(o) + 0.9, o.z, '+' + nanti.num(n), '#b8f58a');
    puff(o.x, 0.5, o.z, 'leaf', 3, 0.5, 0.05, -1);
  }
};
/* kemampuan yang bisa dipilih hero u sekarang: 0 = di level 5, 1 = di level 10, -1 = belum ada */
const bakatBaru = u => {
  if (!kini.mlm || !BAKAT[u.type]) return -1;
  const p = purse(u.foe).roster[u.type]?.pl || [];
  return BLV.findIndex((l, i) => u.lv >= l && !p[i]);
};
/* pihak f memilih kemampuan ke-n (1 atau 2) untuk hero t */
const pilihBakat = (f, t, n) => {
  const u = heroes(f).find(u => u.type === t),
    i = u ? bakatBaru(u) : -1;
  if (i < 0) return false;
  const R = (purse(f).roster[t] ??= { lv: u.lv, xp: u.xp });
  (R.pl ??= [0, 0])[i] = n;
  puff(u.x, 1, u.z, 'gold', 16, 1.5, 0.08, 3);
  say(u.x, highOf(u) + 1.9, u.z, BAKAT[t][i][n - 1][0], '#ffe07a');
  return true;
};
const lvUp = u => {
  const top = topLv(u.foe);
  while (u.lv < top && u.xp >= HX[u.lv + 1].xp) {
    u.lv++;
    say(u.x, highOf(u) + 1.9, u.z, 'Level ' + u.lv, '#ffe07a');
    puff(u.x, 1, u.z, 'gold', 20, 1.8, 0.09, 4);
    tell(
      u,
      `${U[u.type].n} naik ke level ${u.lv}.${nanti.slots(u) > HX[u.lv - 1].slot ? ` Sekarang bisa membawa ${nanti.slots(u)} item.` : ''}`,
      4
    );
  }
  if (u.lv >= top) u.xp = HX[top].xp;
  if (kini.mlm && isBot(u.foe)) pilihBakat(u.foe, u.type, 1 + (u.id.slice(1) % 2));
};
/* XP dibagi rata ke hero pihak f yang ada di dekat x, z. bounty = XP dari unit atau hero lawan yang kalah */
const bounty = u => {
  const o = U[u.type === 'folk' ? 'worker' : u.type];
  return Math.round(o.hero ? (u.xp * XPK.hero) / 100 : ((o.g + o.w) * XPK.unit) / 100);
};
const giveXp = (x, z, n, f = 0) => {
  const l = !n
    ? []
    : kini.units.filter(
        u => U[u.type].hero && (u.foe || 0) === f && !u.duel && !u.ship && u.lv < topLv(f) && Math.hypot(u.x - x, u.z - z) <= XPR
      );
  for (const u of l) {
    const v = Math.round((n / l.length) * (1 + berkah('guru', f) / 100));
    u.xp += v;
    say(u.x, highOf(u) + 1.4, u.z, `+${v} XP`, '#d9c8ff');
    lvUp(u);
  }
};
nanti.giveXp = giveXp;

/* tombol coba di menu Data: hero naik satu level tanpa berburu. Bisa sejak heronya dipanggil, tanpa syarat level Balai, dan skill bawaannya ikut naik */
const canLv = u => u.k === 'unit' && U[u.type].hero && !u.foe && !u.duel && u.lv < topLv(),
  lvNow = u => {
    u.xp = Math.max(u.xp, HX[u.lv + 1].xp);
    lvUp(u);
  };
const xpT = u => (!U[u.type].hero ? '' : u.lv < topLv(u.foe) ? `, XP ${fmt(u.xp)}/${fmt(HX[u.lv + 1].xp)}` : ', level maksimal');
const altarT = () => {
  const p = picked(),
    f = p.filter(t => heroSt(t) === 'fallen'),
    l = a => listing(a.map(t => U[t].n));
  return f.length
    ? `${l(f)} gugur. Bisa dibangkitkan dengan level yang sama`
    : p.length >= heroMax()
      ? `Hero terpilih: ${l(p)}. Tidak bisa diganti`
      : p.length
        ? `Masih bisa memilih ${heroMax() - p.length} hero lagi, setelah itu tidak bisa diganti`
        : 'Hero pertama gratis dan langsung datang, tetapi tetap memakan populasi';
};

export {
  altarT,
  bakatBaru,
  bounty,
  pilihBakat,
  canLv,
  cleave,
  dps,
  foes,
  giveXp,
  heroDown,
  heroQ,
  heroSt,
  heroes,
  leap,
  lvNow,
  lvUp,
  mendOf,
  picked,
  priceOf,
  skT,
  skv,
  stepHero,
  stepZaps,
  strike,
  xpT,
  zap,
  zaps
};
