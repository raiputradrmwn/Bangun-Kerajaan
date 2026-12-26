/* HP, kekuatan, dan terluka. */
import { kini, nanti } from '../inti/kini';
import { B, LVL, MW, PGH, UP, UW, kindOf } from '../data/bangunan';
import { ROAM, U, per } from '../data/unit';
import { KIN, KINS, LEND, skLv, asal } from '../data/hero';
import { ITEM } from '../data/item';
import { DUMMY } from '../data/aturan';
import { BAKAT, TBH } from '../data/malam';
import { S, SIDES, ally, berkah, guest, mates, purse, sideN, tag, tune } from '../inti/kerajaan';
import { puff } from '../gambar/partikel';
import { tell, tellTo } from '../main/sumberdaya';
import { sfx } from '../suara/bunyi';
import { say, terlihat } from '../antarmuka/pesan';
import { flee, move } from '../main/unit';

/* ===== HP DAN SERANGAN ===== */
const FLY = 4.2;
/* nama bangunan b. Menara Jaga yang sudah di-upgrade memakai nama pilihannya */
const titleB = b => (kindOf(b.kind) || B[b.type]).n + tag(b),
  nameOf = e =>
    e.k === 'item'
      ? ITEM[e.type].n
      : e.k === 'dum'
        ? e.air
          ? 'Layang-layang latihan'
          : e.s > 1
            ? 'Gubuk latihan'
            : 'Boneka latihan'
        : e.k === 'bld'
          ? titleB(e) + (LVL[e.type] ? ' level ' + e.lv : '')
          : U[e.type].n +
            (e.camp ? ' Kamp' : '') +
            (e.foe && !e.duel && !U[e.type].rk ? tag(e) : '') +
            (U[e.type].hero ? ' level ' + e.lv : '');
/* tier = upgrade Gudang Kayu jalur k yang berlaku untuk e. tk = tingkat khusus untuk simulasi */
const NIL = { ma: 0, mh: 0, bh: 0, br: 0 },
  tier = (e, k) => (e.foe === 1 ? NIL : UW[e.tk ?? purse(e.foe).tech[k]] || NIL);
const maxHp = e => (kini.mlm && e.foe !== 1 && e.k !== 'dum' ? Math.round(hp0(e) * kuatHp(e)) : hp0(e));
/* kemampuan pilihan hero u di level 5 dan 10 (BAKAT). pl di roster = pilihannya, 1 atau 2 */
const bakat = (u, k) => {
  if (!kini.mlm || u.foe === 1) return 0;
  const p = purse(u.foe).roster?.[u.type]?.pl,
    B = p && BAKAT[u.type];
  return B ? (B[0][p[0] - 1]?.[1][k] || 0) + (B[1][p[1] - 1]?.[1][k] || 0) : 0;
};
/* tambahan HP dari berkah pagi, dan dari level Tembok (P.tb) */
const kuatHp = e =>
  e.k === 'bld'
    ? e.pg
      ? TBH[purse(e.foe).tb || 1] * (1 + berkah('dinding', e.foe) / 100)
      : 1
    : 1 + (U[e.type].hero ? berkah('hero', e.foe) + bakat(e, 'hp') : army(e.type) ? berkah('raga', e.foe) : 0) / 100;
const hp0 = e => {
  if (e.k === 'dum') return DUMMY.hp;
  const b = e.k === 'bld',
    d = (b ? B : U)[e.type];
  return (
    (b ? (LVL[e.type]?.[e.lv] || d).hp + tier(e, 'bld').bh * (d.pg ? PGH : 1) : d.hp * (e.wk || 1) + (d.hpL || 0) * (e.lv - 1)) +
    (d.mach ? tier(e, 'mach').mh : 0) +
    (e.bag?.length ? gear(e, 'hp') : 0)
  );
};
const hpOf = e => Math.max(0, Math.ceil(maxHp(e) * (e.k === 'bld' && !e.done && !e.rel ? 0.1 + 0.9 * e.prog : 1) - e.dmg - 1e-6));
/* nilai item: worn = jumlah kolom k dari semua item di bag untuk pembawa jenis t, gear = yang sedang dibawa unit u. plus hanya untuk pembawa yang cocok */
const worn = (t, bag, k) =>
    bag.reduce((a, i) => {
      const o = ITEM[i],
        d = asal(t),
        f = o.fit?.includes(d);
      return (
        a +
        ((k === 'plus' && !f) || (o.only && !o.only.includes(d)) || (o.to?.[k] && !o.to[k].includes(d))
          ? 0
          : (o[k] || 0) * ((f && o.mul) || 1) + ((k === 'arm' && f && o.xarm) || 0))
      );
    }, 0),
  gear = (u, k) => worn(u.type, u.bag, k) + (k === 'pow' ? worn(u.type, u.bag, 'powL') * skLv(u.lv || 0) : 0);
/* heroLv = level hero terpilih t, hidup ataupun gugur. lend = skill hero untuk pasukan jenis t: 2 = penuh, 1 = dipangkas karena heronya tidak ada, 0 = belum terbuka */
const heroLv = (t, f) => (nanti.heroes(f).find(u => u.type === t) || purse(f).roster[t])?.lv || 0,
  lend = (t, f) =>
    !KIN[t] || hallLv(f) < LEND.lv
      ? 0
      : purse(f).roster[KIN[t]]
        ? 2
        : Object.keys(purse(f).roster).some(k => heroLv(k, f) >= LEND.hero)
          ? 1
          : 0;
/* kit = skill yang dimiliki unit u: t = hero asalnya, h = datanya, l = level skillnya, i = nomor satu-satunya skill yang dibawa (hero membawa semuanya, tanpa i), cut = dipangkas. knows = kit K punya skill ke-i. kv = kekuatan skill ke-i. Kalau dipangkas, hanya satu angka yang berkurang: kekuatannya, atau peluangnya untuk Block */
/* auraOf = efek aura kolom k yang diterima u, dari hero sepihak yang terdekat maupun dirinya sendiri. Hanya untuk hero dan pasukan, dan beberapa aura tidak menumpuk. armOf = seluruh tahanan u */
const auraOf = (u, k) => {
    if (nanti.wild(u)) return nanti.furyOf(u, k);
    if (!U[u.type].hero && !army(u.type)) return 0;
    let v = 0;
    for (const h of kini.units)
      if (
        h.bag.length &&
        U[h.type].hero &&
        !h.dead &&
        !h.hid &&
        !h.ship &&
        ally(h, u) &&
        !h.duel === !u.duel &&
        gear(h, k) > v &&
        Math.hypot(h.x - u.x, h.z - u.z) <= gear(h, 'aura')
      )
        v = gear(h, k);
    return v;
  },
  armOf = u => gear(u, 'arm') + auraOf(u, 'aArm') + (u.hard ? U[u.type].hdA : 0);
/* boost = pengali kekuatan skill hero u dari item, di level l */
const boost = (u, l = u.lv) => 1 + (gear(u, 'amp') * skLv(l)) / 100;
const kit = u => {
    const d = U[u.type];
    if (d.hero) return { t: asal(u.type), n: u.type, h: d, l: u.lv, b: boost(u) };
    const f = u.camp || (u.duel && u.foe) ? 0 : lend(u.type, u.foe);
    return f ? kin(u.type, f < 2) : null;
  },
  kin = (t, cut) => ({ t: KIN[t], n: KIN[t], h: U[KIN[t]], l: 1, i: KINS[t], cut }),
  knows = (K, i) => K.i == null || K.i === i,
  kv = (K, i) => {
    const v = nanti.skv(K.n || K.t, K.l, i) * (K.b || 1);
    return !K.cut ? v : K.t === 'hunter' && !i ? Math.min(v, tune.partA) : (v * tune.part) / 100;
  };
/* upgrade Pandai Besi: pct = bonus jalur k saat ini (%), army = pasukan biasa yang mendapatkannya, dmgOf = serangan setelah upgrade, take = kerusakan yang benar-benar diterima. Hero menguat lewat level, mesin lewat upgrade Gudang Kayu */
/* powOf = kenaikan dari Daya Sihir selama aktif (%), 0 kalau tidak aktif */
const pct = (k, f?) => UP[purse(f).tech[k]]?.[k] || 0,
  army = t => 'dmg' in U[t] && !U[t].hero && !U[t].mach && t !== 'folk',
  powOf = u => (u.pt > 1e-6 ? u.pv : 0),
  dmgOf = u => {
    const d = U[u.type];
    return (
      (kini.mlm && u.foe !== 1
        ? (1 + ((d.hero ? berkah('hero', u.foe) + bakat(u, 'dmg') : army(u.type) ? berkah('pedang', u.foe) : 0) + kini.terang(u)) / 100) *
          (u.semT > 0 ? 1.3 : 1)
        : 1) *
      ((d.hero ? per(d, 'dmg', u.lv) : d.dmg * (u.wk || 1) + (d.dmgL ? d.dmgL * (u.lv - 1) : 0) + (d.mach ? tier(u, 'mach').ma : 0)) +
        gear(u, 'pow') +
        auraOf(u, 'aPow')) *
      (1 + (army(u.type) ? pct('atk', u.foe) : 0) / 100) *
      (1 + powOf(u) / 100)
    );
  },
  take = (e, n) =>
    (e.k === 'unit' && army(e.type)
      ? n * (1 - pct('def', e.foe) / 100) * (1 - berkah('perisai', e.foe) / 100)
      : U[e.type]?.hero
        ? n * (1 - bakat(e, 'tah') / 100)
        : n) * (e.tahT > 0 ? 0.5 : 1);
/* flies = sasaran e sedang di udara: unit terbang atau layang-layang latihan */
/* am di U = serangan ke monster udara dikali ini, untuk yang tidak punya aa. Kapal dan layang-layang tetap tidak bisa mereka kenai. airX = pengali serangan jenis t ke sasaran e */
const flies = e => !!(e.k === 'unit' ? U[e.type].air : e.air),
  airX = (t, e) => (!flies(e) || U[t].aa ? 1 : e.k === 'unit' && U[e.type].rk ? U[t].am || 0 : 0),
  canHit = (t, e) => 'dmg' in U[t] && airX(t, e) > 0;
/* harga total bangunan termasuk upgrade yang sudah dibayar (level Balai, pilihan Menara Jaga atau Bangunan Serbaguna), dasar biaya perbaikan */
const worth = b => {
  if (b.k === 'unit') return { g: U[b.type].g, w: U[b.type].w };
  const k = kindOf(b.kind),
    o = { g: B[b.type].g + (k ? k.g : 0), w: B[b.type].w + (k ? k.w : 0) };
  if (LVL[b.type])
    for (let l = 2; l <= b.lv; l++) {
      const n = LVL[b.type][l];
      o.g += n.g;
      o.w += n.w;
    }
  return o;
};
const hallLv = (f = 0) => kini.blds.reduce((a, b) => (b.type === 'hall' && b.done && (b.foe || 0) === f ? Math.max(a, b.lv) : a), 0),
  listing = l => new Intl.ListFormat('id', { type: 'conjunction' }).format(l),
  unitsAt = n =>
    Object.values(U)
      .filter(u => u.lv === n)
      .map(u => u.n),
  opens = n => listing(unitsAt(n)),
  opensT = n => {
    const o = opens(n);
    return (
      (o ? 'membuka ' + o : '') + (n === LEND.lv ? (o ? ', serta ' : '') + 'satu skill hero dan satu slot item untuk tiap pasukan' : '')
    );
  };
nanti.hallLv = hallLv;

const highOf = e =>
  e.k === 'dum' ? (e.air ? 3.2 : 0.8) : e.k === 'bld' ? e.h * 0.55 : e.alt + (U[e.type].tl || (U[e.type].hero ? 1.1 : 0.65));
/* Block: peluang (%) unit e menahan satu serangan sepenuhnya. nb = jumlah yang sudah tertahan, gd = gerakan menahan */
const blk = e => {
  const K = e.k === 'unit' && kit(e);
  return K && K.t === 'knight' && knows(K, 1) ? kv(K, 1) : 0;
};
/* Mata Elang: seperti Block, tetapi serangannya meleset. ne = jumlah yang sudah dihindari, ev = gerakan menghindar */
const slip = e => {
  e.ev = 0.4;
  e.ne = (e.ne || 0) + 1;
  say(e.x, highOf(e) + 2.2, e.z, 'Miss', '#ffe9a8');
  puff(e.x, 0.3, e.z, 'dust', 6, 1.3, 0.09, 3);
};
const parry = e => {
  e.gd = 0.4;
  e.nb = (e.nb || 0) + 1;
  say(e.x, highOf(e) + 2.2, e.z, 'Block', '#a8dcff');
  puff(e.x + Math.sin(e.face) * 0.5, 1, e.z + Math.cos(e.face) * 0.5, 'magic', 6, 1.3, 0.05, 4);
};
/* bangunan yang HP-nya habis */
const raze = b => {
  b.dead = true;
  /* penjaga ikut bubar bersama kamp, Barak, atau Pos Tambangnya */ if (b.kind === 'camp' || kini.mlm)
    for (const u of nanti.guardsOf(b)) {
      puff(u.x, 0.5, u.z, 'dust', 8, 1, 0.12, 3);
      nanti.vanish(u);
    }
  sfx('raze', b.x, b.z);
  puff(b.x, 0.6, b.z, 'dust', 34, 2.4, 0.22, 4);
  puff(b.x, 1.2, b.z, 'chip', 24, 2.2, 0.12);
  /* pemiliknya dan yang menghancurkannya diberi tahu */ const f = b.foe || 0,
    by = b.last?.foe || 0,
    m = titleB(b) + ' hancur.';
  if (!b.duel) {
    tell(b, m, 5);
    if (b.last && by !== f && by !== 1) tellTo(by, m, 5);
  }
  nanti.delBld(b);
  if (!b.duel && !b.pg && f !== 1 && !kini.blds.some(o => (o.foe || 0) === f && !o.duel && !o.pg)) {
    /* raid yang sedang menyerang pasti pergi, walaupun fondasi baru langsung diletakkan */ if (kini.raidN[f])
      kini.raidN[f][2] ||= S.time + nanti.RAID.away;
    tellTo(
      f,
      `Semua bangunanmu hancur. ${kini.units.some(u => (u.foe || 0) === f && nanti.crewed(u)) ? 'Bangun Balai Utama lagi dengan pekerja yang tersisa.' : 'Kamu bertahan selama pasukanmu masih ada.'}`,
      10
    );
  }
};
/* pemberitahuan saat bangunan pemain atau sekutunya diserang pihak lain, paling sering tiap 25 detik untuk tiap pemain */
const bell = (e, by) => {
  if (e.k !== 'bld') return;
  for (const k in SIDES) {
    const f = +k,
      P = SIDES[k];
    if ((f && !P.human) || (kini.mlm ? f !== (e.foe || 0) : !mates(f, e.foe)) || Math.abs(S.time - (P.bell ?? -99)) < 25) continue;
    P.bell = S.time;
    tellTo(f, `${titleB(e)} diserang ${by.foe === 1 ? 'monster raid' : sideN(by.foe)}!`, 5);
  }
};
/* wound = kerusakan yang benar-benar masuk setelah semua penahan, c = warna angkanya */
const wound = (e, n, c = '#ffb199') => {
  stir(e);
  e.dmg += n;
  e.shake = 0.35;
  const gx = (Math.random() - 0.5) * 0.5;
  /* angkanya hanya ditulis kalau kejadiannya di sekitar layar */ if (terlihat(e.x, e.z))
    say(e.x + gx, highOf(e) + 0.8, e.z, '-' + nanti.num(n), c);
  if (hpOf(e) > 0) {
    if (U[e.type]?.raH) nanti.wrath(e);
    if (U[e.type]?.swH) nanti.nimble(e);
    if (U[e.type]?.hdH) nanti.harden(e);
    if (U[e.type]?.clH) nanti.litter(e);
    if (U[e.type]?.hwH) nanti.sear(e);
    return;
  }
  if (e.k === 'unit') nanti.perish(e);
  else if (e.k === 'bld') raze(e);
  else {
    e.dead = true;
    e.back = DUMMY.back;
    S.kills++;
    if (e.xp) nanti.giveXp(e.x, e.z, e.xp);
    puff(e.x, highOf(e), e.z, 'chip', 18, 1.8, 0.1);
    kini.sel = kini.sel.filter(o => o !== e);
  }
};
/* pemulihan di dekat Kamp Pelatihan (heal:1 di MW), milik sendiri maupun sekutu.
   Unit atau hero (bukan mesin dan kapal) yang tetap di dalam areanya selama restT detik pulih restP persen dari HP maksimalnya tiap detik. Keluar dari area atau terkena serangan, juga yang tertahan Block atau perisai, mengulang hitungannya. Pindah ke area lain yang bersambung tidak mengulang, dan beberapa bangunan tidak menumpuk. rst = lama beristirahat (detik), rn = berapa kali sudah dipulihkan */
const RW: any = { t: -1, b: null, n: 0, l: [] };
const stir = e => {
    e.rst = e.rn = 0;
  },
  cosy = u => !U[u.type].mach && u.foe !== 1 && !u.duel && !u.ship,
  /* Kamp Pelatihan dan tempat memulihkan lainnya, dicari sekali tiap langkah */ rawatan = () => {
    if (RW.t !== S.time || RW.b !== kini.blds || RW.n !== kini.blds.length)
      Object.assign(RW, { t: S.time, b: kini.blds, n: kini.blds.length, l: kini.blds.filter(b => MW[b.kind]?.heal) });
    return RW.l;
  },
  homeAt: (...a: any[]) => any = (x, z, f = 0) =>
    rawatan().find(b => b.done && !b.duel && mates(b.foe, f) && Math.hypot(b.x - x, b.z - z) <= tune.restR);
const stepRest = (u, dt) => {
  if (!cosy(u) || !(u.dmg > 0) || !homeAt(u.x, u.z, u.foe || 0)) {
    stir(u);
    return;
  }
  u.rst += dt;
  if (u.rst < tune.restT + u.rn - 1e-6) return;
  u.rn++;
  const n = Math.min(u.dmg, (maxHp(u) * tune.restP) / 100);
  if (n < 1e-6) return;
  u.dmg -= n;
  if (u.hid) return;
  say(u.x, highOf(u) + 0.9, u.z, '+' + nanti.num(n), '#b8f58a');
  puff(u.x, 0.5, u.z, 'leaf', 5, 0.6, 0.06, -1);
};
const restT = u =>
  !(u.rst > 0 && u.dmg > 1e-6)
    ? ''
    : u.rn
      ? ', sedang dipulihkan'
      : `, pulih dalam ${Math.max(1, Math.ceil(tune.restT - u.rst - 1e-6))} detik`;
/* satu serangan sebesar n ke e, by = penyerangnya */
const hurt = (e, n, by) => {
  if (e.dead || e.ship || guest()) return;
  stir(e);
  /* last, lastT = penyerang terakhir dan waktunya, untuk membagi XP */ if (by) {
    e.last = by;
    e.lastT = S.time;
    if ((by.foe !== 1 || by.raid != null) && e.foe !== 1 && !ally(e, by)) bell(e, by);
  }
  /* unit yang diam membalas penyerangnya, walaupun penyerangnya di luar jarak pandang. Monster membalas yang terdekat, paling jauh sejauh penyerangnya, juga saat berjalan pulang di dalam wilayahnya */ if (
    by &&
    e.k === 'unit' &&
    !e.duel &&
    !by.dead
  ) {
    const n = nanti.wild(e),
      i = !e.task || e.task.pt,
      [X, Z] = nanti.nest(e);
    if (i || (n && e.task.t === 'move' && Math.hypot(e.x - X, e.z - Z) < ROAM - 2)) {
      const o = n
        ? nanti.seek(e, Math.max(nanti.eyes(e), nanti.away(by, e.x, e.z) + 0.01))
        : canHit(e.type, by) && nanti.inR(e, by) && !nanti.strays(e, by)
          ? by
          : null;
      if (o) nanti.attack(e, o, e.hm || [e.x, e.z]); /* tidak ada yang bisa dibalas di wilayahnya: mundur ke sarang */
      else if (i && (n || e.camp) && e.hm && ((e.wt = 6), Math.hypot(e.hm[0] - e.x, e.hm[1] - e.z) > 1.5))
        move(e, Math.floor(e.hm[0]), Math.floor(e.hm[1]), e.hm);
    }
  }
  /* juga saat serangannya tertahan */ if (by && (e.type === 'worker' || U[e.type]?.shy)) flee(e, by);
  e.ch = 0;
  if (Math.random() * 100 < blk(e)) {
    parry(e);
    return;
  }
  const v = e.k === 'unit' ? gear(e, 'eva') : 0;
  if (v && Math.random() * 100 < v) {
    slip(e);
    return;
  }
  const g = nanti.guard(e);
  if (g) {
    const q = Math.min(n, g.b);
    n -= q;
    g.u.nt = (g.u.nt || 0) + q;
    puff(e.x, 1, e.z, 'magic', 3, 1, 0.05, 3);
    if (n < 1e-6) {
      say(e.x, highOf(e) + 0.8, e.z, 'Terblokir', '#a8dcff');
      return;
    }
  }
  /* armor: setiap serangan tetap melukai minimal 1. na = jumlah yang tertahan */ const a =
    e.k === 'unit' ? armOf(e) + (by?.raid != null && U[e.type].arm ? per(U[e.type], 'arm', e.lv) : 0) : 0;
  if (a) {
    const q = Math.max(Math.min(n, 1), n - a);
    e.na = (e.na || 0) + n - q;
    n = q;
  }
  n = take(e, n);
  wound(e, n);
  /* pantulan: bangunan mengembalikan sebagian serangan unit atau hero, serangan mesin tidak. Armor dan Block tidak menahannya. nr = jumlah yang sudah dipantulkan */
  const r =
    by?.k !== 'unit' || by.dead
      ? 0
      : e.k === 'bld'
        ? U[by.type].mach
          ? 0
          : (n * tier(e, 'bld').br) / 100
        : /* Rakyat Bersatu: angkanya tetap */ by.raid != null && U[e.type]?.ref
          ? per(U[e.type], 'ref', e.lv)
          : 0;
  if (r) {
    e.nr = (e.nr || 0) + r;
    by.last = e;
    by.lastT = S.time;
    wound(by, r, '#d9b8ff');
    puff(by.x, 1, by.z, 'magic', 3, 1, 0.05, 3);
  }
};
/* melambat (Menara Es): e bergerak dan menyerang sl persen lebih lambat selama slT detik. Kalau kena lagi, waktunya diulang dan tidak menumpuk. lag = sisa kecepatannya (1 = normal), thaw = waktunya berjalan */
const lag = e => (e.slT > 1e-6 ? 1 - e.sl / 100 : 1),
  chill = (e, w) => {
    if (e.dead) return;
    if (lag(e) === 1) say(e.x, highOf(e) + 1.5, e.z, 'Melambat', '#cdf1ff');
    e.sl = w.sl;
    e.slT = w.slT;
  };
const thaw = (e, dt) => {
  if (!(e.slT > 0)) return;
  e.slT = Math.max(0, e.slT - dt);
  if (!e.dead && Math.random() < dt * 12)
    puff(e.x + (Math.random() - 0.5) * 0.6, highOf(e) - 0.3, e.z + (Math.random() - 0.5) * 0.6, 'ice', 1, 0.4, 0.07, -0.5);
};
/* satu serangan w sebesar dm dari by yang jatuh di x, z: kena e saja, atau semua musuh dalam radius ledakannya, yang terbang hanya kalau penyerangnya bisa mengenai udara. Bangunan (dan gubuk latihan) terkena bm kali lipat */
const burst = (w, dm, by, e, x, z) => {
  if (guest()) return;
  for (const o of w.area ? nanti.foes(x, z, w.area, by).filter(o => !flies(o) || w.aa) : [e]) {
    hurt(o, o.s > 1 ? dm * (w.bm || 1) : w.heroM && U[o.type]?.hero ? dm * w.heroM : dm, by);
    if (w.sl && w.slT) chill(o, w);
  }
};

export {
  FLY,
  NIL,
  airX,
  armOf,
  bakat,
  army,
  auraOf,
  blk,
  boost,
  burst,
  canHit,
  chill,
  dmgOf,
  flies,
  gear,
  hallLv,
  highOf,
  homeAt,
  hpOf,
  hurt,
  kin,
  kit,
  knows,
  kv,
  lag,
  lend,
  listing,
  maxHp,
  nameOf,
  opens,
  opensT,
  pct,
  powOf,
  raze,
  restT,
  stepRest,
  stir,
  thaw,
  tier,
  titleB,
  worn,
  worth,
  wound
};
