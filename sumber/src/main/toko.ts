/* Toko Item, upgrade, dan perbaikan. */
import { kini, nanti } from '../inti/kini';
import { calm, fmt } from '../inti/dasar';
import { B, HL, LINE, MW, PAIR, TW, UPS, hitT, kindOf, nextLv } from '../data/bangunan';
import { U, dec } from '../data/unit';
import { CLS, GOODS, ITEM, dasar, salinan } from '../data/item';
import { S, owner, purse, tune } from '../inti/kerajaan';
import { idx, seg } from '../peta/peta';
import { GEO, TOP, gerbangM, mesh, topOf } from '../gambar/model';
import { scene } from '../gambar/adegan';
import { tampil } from '../gambar/pasukan';
import { puff } from '../gambar/partikel';
import { freeNear, go } from '../peta/jalur';
import { tell } from './sumberdaya';
import { sfx } from '../suara/bunyi';
import { nope, pay, say, toast } from '../antarmuka/pesan';
import { resume } from './unit';
import { hallLv, highOf, listing, maxHp, nameOf, worth } from '../tempur/hp';
import { paint } from '../tempur/serangan';
import { priceOf } from './hero';
import { first, freeFor, gainOf, give, itemT, kembar, lay, lockS, names, shutIn, slots, suits } from './item';
import { moreK, mostK, offSc, putSc, setOcc, tallyK, workOf } from './bangunan';
import { muster } from './kamp';

/* ===== TOKO ITEM =====
   Stok tiap item = kolom stock di HL menurut Balai tertinggi, dikurangi yang sedang dibawa hero dan pasukan pihak itu, termasuk hero yang gugur. Jadi begitu itemnya jatuh, hilang, atau diletakkan, stoknya terisi lagi dengan sendirinya.
   bagsOf = semua tas yang dihitung. Tas di roster hanya berlaku selama heronya gugur. buyer = penerima barang: pembawa yang cocok dan masih punya tempat, hero dulu, lalu yang paling dekat dari Toko */
const lostBag = (t, f) =>
    kini.units.some(u => u.type === t && (u.foe || 0) === f && !u.duel && u.free !== 2) ? [] : purse(f).roster[t]?.bag || [],
  bagsOf = f => [
    ...kini.units.filter(u => (u.foe || 0) === f && !u.duel && u.bag.length).map(u => u.bag),
    ...Object.keys(purse(f).roster).map(t => lostBag(t, f))
  ],
  quota = (f = 0) => HL[Math.max(1, hallLv(f))].stock,
  /* item +1 terhitung sebanyak item asli yang sudah masuk */ stockOf = (t, f = 0) =>
    Math.max(0, quota(f) - bagsOf(f).reduce((a, l) => a + l.reduce((s, o) => s + (dasar(o) === t ? salinan(o) : 0), 0), 0)),
  fitsShop = (b, t) => kini.units.filter(u => owner(u, b) && !u.duel && !u.camp && suits(t, u.type)),
  buyer = (b, t) =>
    first(
      fitsShop(b, t).filter(u => !u.ship && !u.hid && freeFor(u, t) && gainOf(u, t) > 0),
      /* yang belum punya didahulukan, baru yang itemnya bisa menjadi +1 */ u => [
        +(kembar(u, t) >= 0),
        +!U[u.type].hero,
        Math.hypot(u.x - b.x, u.z - b.z)
      ]
    ),
  orT = l => names(l).replace(/ dan /, ' atau '),
  buyItem = (b, t) => {
    const o = ITEM[t],
      f = b?.foe || 0;
    if (b?.kind !== 'shop' || !b.done || !o?.shop) return;
    if (!stockOf(t, f)) {
      toast(`Stok ${o.n} habis. Terisi lagi kalau ada ${o.n} yang jatuh, hilang, atau tidak dipakai lagi.`, 6);
      return;
    }
    const r = buyer(b, t);
    if (!r) {
      const l = fitsShop(b, t);
      toast(
        !l.length
          ? `Belum ada ${orT(o.only)} yang bisa membawa ${o.n}.`
          : l.every(u => !slots(u))
            ? lockS
            : `${orT(o.only)} yang ada sudah membawa ${CLS[o.cls].toLowerCase()} lain, slotnya penuh, atau sedang di kapal.`,
        6
      );
      return;
    }
    if (!pay({ g: o.g, w: 0 }, b.foe)) return;
    sfx('coin');
    const k = kembar(r, t);
    give(r, t, r.x, r.z);
    const j = k >= 0 ? r.bag[k] : t;
    toast(`${o.n} dibeli dan ${k >= 0 ? `digabung menjadi ${ITEM[j].n} milik` : 'langsung dibawa'} ${nameOf(r)}. ${itemT(j, r.type)}`, 5);
  };
/* penjelasan singkat tiap pilihan Bangunan Serbaguna */
const healT = () =>
    `Memulihkan ${dec(tune.restP)}% HP per detik untuk hero dan pasukan dalam ${dec(tune.restR)} petak yang ${dec(tune.restT)} detik tidak diserang`,
  kindD = k =>
    k === 'shop'
      ? `Menjual ${GOODS.length} item khusus tier Normal yang tidak dijatuhkan monster, masing-masing ${ITEM[GOODS[0]].g} emas`
      : `${healT()}. Dijaga ${listing(PAIR.map(t => '1 ' + U[t].n))} tanpa memakan populasi, yang kembali sendiri setelah gugur`;
const gainT = (k, o) =>
  k === 'atk'
    ? `Serangan pasukan selain mesin naik ${dec(o.atk)}%.`
    : k === 'def'
      ? `Kerusakan yang diterima pasukan selain mesin berkurang ${dec(o.def)}%.`
      : k === 'mach'
        ? `Serangan mesin dan menara naik ${dec(o.ma)}, HP naik ${fmt(o.mh)}.`
        : `HP semua bangunan naik ${fmt(o.bh)}, dan ${dec(o.br)}% serangan unit atau hero dipantulkan.`;
const research = (b, k) => {
  const n = purse(b.foe).tech[k] + 1,
    d = UPS[k][n];
  if (!d || !b.done || b.res) return;
  if (kini.blds.some(o => o.res?.k === k && owner(o, b))) {
    toast(`Upgrade ${LINE[k].toLowerCase()} sedang dikerjakan di ${B[b.type].n} lain.`);
    return;
  }
  if (d.lv > hallLv(b.foe)) {
    toast(`Upgrade ${LINE[k].toLowerCase()} tingkat ${n} butuh Balai Utama level ${d.lv}.`);
    return;
  }
  if (pay(d, b.foe)) b.res = { k, t: 0 };
};
/* Menara Jaga: equip = mulai mengerjakan pilihan k, setKind = memasang bentuk dan serangannya */
const equip = (b, k) => {
  const d = b.type === 'tower' ? TW[k] : b.type === 'multi' ? MW[k] : null;
  if (!d || !b.done || b.kind || b.res) return;
  if (d.lv > hallLv(b.foe)) {
    toast(`${d.n} butuh Balai Utama level ${d.lv}.`);
    return;
  }
  const m = mostK(k, b.foe || 0),
    x = moreK(k, b.foe || 0);
  if (m && tallyK(k, b.foe || 0) >= m) {
    toast(
      `${d.n} hanya boleh ${m}${x ? ` di Balai level ${x - 1}. Naikkan Balai Utama ke level ${x} untuk menambah.` : '. Bisa dibuat lagi kalau ada yang hancur.'}`,
      x ? 6 : 3
    );
    return;
  }
  if (pay(d, b.foe)) {
    b.res = { k, t: 0 };
    putSc(b);
  }
};
const setKind = (b, k) => {
  b.kind = k;
  b.h = (TOP[k] || MW[k]).h;
  b.m.geometry = GEO[k];
  if (TOP[k]) {
    b.top = topOf(k);
    b.m.add(b.top);
  }
  paint(b);
};
const cancelRes = b => {
  if (!b.res) return;
  const d = workOf(b);
  S.gold += d.g;
  S.wood += d.w;
  b.res = null;
  offSc(b);
};
const stepRes = (b, x, z, dt) => {
  const { k } = b.res,
    { tech } = purse(b.foe),
    n = tech[k] + 1,
    o = workOf(b),
    sm = b.type === 'smith',
    tw = kindOf(k);
  b.res.t += dt;
  if (!calm && (b.puff -= dt) < 0) {
    b.puff = 0.3;
    if (tw) puff(x + (Math.random() - 0.5) * 1.6, 1.6 + Math.random() * 1.4, z + (Math.random() - 0.5) * 1.6, 'dust', 2, 0.6, 0.09, 2);
    else if (sm) {
      puff(x + 0.86, 3.2, z - 0.7, 'smoke', 1, 0.18, 0.13, -0.5);
      puff(x + 0.8, 0.85, z + 0.62, 'gold', 3, 1, 0.045, 6);
    } else puff(x - 1, 0.95, z + 1.1, 'chip', 3, 1, 0.05, 6);
  }
  if (b.res.t < o.time) return;
  b.res = null;
  if (tw) {
    offSc(b);
    setKind(b, k);
    puff(x, 2.7, z, 'dust', 22, 1.6, 0.15, 3);
    puff(x, 3.2, z, 'gold', 14, 1.8, 0.08, 4);
    say(x, b.h + 0.6, z, tw.n, '#ffe07a');
    if (k === 'camp') muster(b);
    toast(`${tw.n} siap. ${TW[k] ? hitT(k) : kindD(k) + '.'}`, 6);
    return;
  }
  tech[k] = n;
  puff(sm ? x + 0.8 : x, 0.9, z + 0.62, 'gold', 14, 1.8, 0.08, 4);
  say(x, b.h + 1, z, LINE[k] + ' ' + n, '#ffe07a');
  toast(`Upgrade ${LINE[k].toLowerCase()} tingkat ${n} selesai. ${gainT(k, o)}`, 6);
};
/* kemajuan pekerjaan bangunan (0 sampai 1), null kalau tidak sedang mengerjakan apa-apa */
const busy = b =>
  !b.done
    ? b.prog
    : b.up != null
      ? b.up / nextLv(b).time
      : b.res
        ? b.res.t / workOf(b).time
        : b.q.length
          ? b.q[0].t / priceOf(b.q[0].type, b.foe).time
          : null;
const repair = (b, x, z, dt) => {
  const l = kini.units.filter(u => u.task?.t === 'fix' && u.task.b === b && u.task.st === 'work');
  if (!l.length) return;
  const h = Math.min(b.dmg, tune.repHp * dt * (1 + 0.5 * (l.length - 1))),
    o = worth(b),
    r = ((h / maxHp(b)) * tune.repCost) / 100,
    cg = (b.cg || 0) + o.g * r,
    cw = (b.cw || 0) + o.w * r,
    g = Math.floor(cg),
    w = Math.floor(cw);
  /* yang membayar adalah pihak pekerjanya, jadi memperbaiki milik sekutu memakai emas dan kayu sendiri */ const P = purse(l[0].foe);
  if (P.gold < g || P.wood < w) {
    const k = P.gold < g ? 'gold' : 'wood';
    if (!owner(l[0], b)) tell(l[0], (k === 'gold' ? 'Emas' : 'Kayu') + ' habis, perbaikan berhenti.');
    else toast((k === 'gold' ? 'Emas' : 'Kayu') + ' habis, perbaikan berhenti.');
    nope(k);
    for (const u of l) resume(u, u.task.back);
    return;
  }
  P.gold -= g;
  P.wood -= w;
  b.cg = cg - g;
  b.cw = cw - w;
  b.dmg -= h;
  b.mt = 0.5;
  if (b.dmg <= 1e-6) {
    b.dmg = 0;
    say(x, b.k === 'unit' ? highOf(b) + 1 : b.h + 0.4, z, 'HP penuh', '#d8f5a2');
  }
};
nanti.repair = repair;

/* memindahkan unit yang terkurung ke tanah terbuka terdekat */
const pry = u => {
  if (!shutIn(Math.floor(u.x), Math.floor(u.z))) return;
  const used = new Set();
  let f,
    n = 0;
  while ((f = freeNear(u.x, u.z, used)) && shutIn(...f) && n++ < 200) used.add(idx(...f));
  if (f && n < 200) {
    u.x = f[0] + 0.5;
    u.z = f[1] + 0.5;
  }
};
const addBld: (...a: any[]) => any = (type, i, j, prog = 0) => {
  if (B[type].pg) kini.pagar = true;
  const d = B[type],
    b = {
      k: 'bld',
      id: 'b' + kini.uid++,
      type,
      i,
      j,
      s: d.s,
      h: d.h,
      prog,
      dmg: 0,
      done: prog >= 1,
      q: [],
      rally: null,
      lv: 1,
      up: null,
      res: null,
      kind: '',
      top: null,
      kick: 0,
      cg: 0,
      cw: 0,
      sm: 0,
      puff: Math.random(),
      x: i + d.s / 2,
      z: j + d.s / 2,
      cd: 0,
      aim: null,
      m: type === 'gate' ? gerbangM() : mesh(GEO[type]),
      sc: null,
      pg: d.pg,
      inj: d.inj,
      kc: d.kc
    };
  setOcc(b, b);
  b.m.position.set(i + d.s / 2, 0, j + d.s / 2);
  /* tembok digambar sekaligus seperti pasukan, supaya seratus petak tidak menjadi seratus perintah gambar */ d.pg
    ? tampil(b.m)
    : scene.add(b.m);
  if (!b.done && !d.pg && !d.kc) putSc(b);
  kini.blds.push(b);
  /* tembok yang belum jadi belum menghalangi siapa pun, jebakan tidak pernah */ if (d.inj || (d.pg && !b.done)) nanti.miniBase(i, j, d.s);
  else unpile(b);
  return paint(b);
};
/* unpile = mengosongkan tempat bangunan b yang baru ditaruh atau baru dipindahkan: unit dan item di bawahnya bergeser, dan jalur yang melewatinya dicari lagi */
const unpile = b => {
  const { i, j } = b,
    d = B[b.type];
  for (const u of kini.units) {
    const a = Math.floor(u.x),
      e = Math.floor(u.z);
    if (!u.hid && !U[u.type].air && a >= i && e >= j && a < i + d.s && e < j + d.s) {
      const f = freeNear(u.x, u.z);
      if (f) {
        u.x = f[0] + 0.5;
        u.z = f[1] + 0.5;
      }
    }
  }
  /* bangunan yang menempel bisa mengurung unit di celah sempit: unit di dekatnya yang terkurung dipindah ke tanah terbuka terdekat */
  for (const u of kini.units) {
    if (u.hid || U[u.type].air || Math.hypot(u.x - b.x, u.z - b.z) > 6) continue;
    pry(u);
  }
  for (const o of kini.drops) if (o.x >= i && o.z >= j && o.x < i + d.s && o.z < j + d.s) lay(o.type, o.x, o.z, { o });
  /* hanya yang jalurnya lewat di sini yang mencari jalan lagi */
  for (const u of kini.units)
    if (u.path && u.goal) {
      let x = u.x,
        z = u.z;
      for (const [p, q] of u.path) {
        if (seg(b.x, b.z, x, z, p, q) < d.s * 0.75 + 1) {
          go(u, ...u.goal);
          break;
        }
        x = p;
        z = q;
      }
    }
  nanti.miniBase(b.i, b.j, b.s);
};

export {
  addBld,
  bagsOf,
  busy,
  buyItem,
  buyer,
  cancelRes,
  equip,
  gainT,
  healT,
  kindD,
  lostBag,
  pry,
  quota,
  repair,
  research,
  setKind,
  stepRes,
  stockOf,
  unpile
};
