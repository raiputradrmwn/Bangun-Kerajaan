/* Syarat membangun dan naik level. */
import { kini, nanti } from '../inti/kini';
import { B, HL, HLH, HOH, MW, UPS, kindOf, nextLv } from '../data/bangunan';
import { U } from '../data/unit';
import { BOT, S, isBot, mates, purse, sideN, tune } from '../inti/kerajaan';
import { free, idx, inn } from '../peta/peta';
import { GEO, bx, c, cy, mesh, mk, tembokG } from '../gambar/model';
import { scene } from '../gambar/adegan';
import { buka, tutup } from '../peta/jalur';
import { pay, toast } from '../antarmuka/pesan';
import { addUnit } from './unit';
import { guards } from './monster';
import { hallLv, titleB } from '../tempur/hp';
import { away, enlist, paint } from '../tempur/serangan';

/* ===== BANGUNAN ===== */
/* coba = hanya mencoba tempat sebentar, jadi wilayah jalannya tidak dihitung ulang */
const setOcc = (e, v, coba?) => {
  /* tembok yang belum jadi belum menutup jalan */ if (!coba && v && !v.inj && !(v.pg && !v.done)) tutup(v);
  for (let j = 0; j < e.s; j++)
    for (let i = 0; i < e.s; i++) {
      kini.occ[idx(e.i + i, e.j + j)] = v;
      if (!coba && !v) buka(e.i + i, e.j + j);
    }
  if (!coba && kini.pagar) sambungTembok(e);
};
/* bentuk tembok mengikuti tetangganya: bit 1 = ada bangunan di +x, 2 = +z, 4 = -x, 8 = -z. Di deretan lurus, tiap empat petak ada tiangnya. Gerbang berputar mengikuti arah temboknya. Dipanggil untuk semua tembok di sekitar bangunan e yang baru ditaruh, pindah, atau hilang */
const adaBld = (i, j) => inn(i, j) && kini.occ[idx(i, j)]?.k === 'bld',
  adaPg = (i, j) => (inn(i, j) && kini.occ[idx(i, j)]?.pg ? 1 : 0);
const arahGerbang = (i, j) => {
  const x = adaPg(i - 1, j) + adaPg(i - 1, j + 1) + adaPg(i + 2, j) + adaPg(i + 2, j + 1),
    z = adaPg(i, j - 1) + adaPg(i + 1, j - 1) + adaPg(i, j + 2) + adaPg(i + 1, j + 2);
  return z > x ? Math.PI / 2 : 0;
};
const bentukPg = b => {
  const { i, j } = b;
  if (b.type === 'gate') {
    b.m.rotation.y = arahGerbang(i, j);
    return;
  }
  let m = +adaBld(i + 1, j) + 2 * +adaBld(i, j + 1) + 4 * +adaBld(i - 1, j) + 8 * +adaBld(i, j - 1);
  if ((m === 5 || m === 10) && (i + j) % 4 === 0) m += 16;
  if (b.bt === m) return;
  b.bt = m;
  b.m.geometry = tembokG(m);
  paint(b);
};
const sambungTembok = e => {
  const l = new Set<any>();
  for (let j = e.j - 1; j <= e.j + e.s; j++)
    for (let i = e.i - 1; i <= e.i + e.s; i++) {
      const o = inn(i, j) && kini.occ[idx(i, j)];
      if (o?.pg) l.add(o);
    }
  for (const b of l) bentukPg(b);
};
nanti.setOcc = setOcc;

/* ===== ARAH HADAP ===== b.rot = 0 sampai 3, seperempat putaran tiap angka. 0 = pintunya menghadap ke bawah layar (+z). Tembok dan Gerbang berputar sendiri mengikuti temboknya, Obor dan Jebakan sama dari semua sisi.
   depan(b, d, s) = titik d petak di depan pintu b, bergeser s petak ke samping */
const bisaPutar = t => !!B[t] && !B[t].pg && !B[t].inj && !B[t].kc,
  putar = (b, r) => {
    r = bisaPutar(b.type) ? (r | 0) & 3 : 0;
    if (r === (b.rot || 0)) return;
    b.rot = r;
    b.m.rotation.y = (r * Math.PI) / 2;
  },
  depan = (b, d, s = 0) => {
    const a = ((b.rot || 0) * Math.PI) / 2,
      n = b.s / 2 + d;
    return [b.x + Math.sin(a) * n + Math.cos(a) * s, b.z + Math.cos(a) * n - Math.sin(a) * s];
  };

/* jarak kosong (petak) antara tambang dan bangunan berukuran s di i,j */
const gapTo = (m, i, j, s) => Math.max(m.i - i - s, i - m.i - m.s, m.j - j - s, j - m.j - m.s),
  nearMine = (i, j) => kini.mines.some(m => m.gold > 0 && gapTo(m, i, j, B.hall.s) < tune.hallGap);
nanti.gapTo = gapTo;

/* Balai harus paling jauh hallR() petak dari tambang yang masih berisi emas, dan tambang dalam jarak itu dianggap milik Balainya. Kalau semua tambang di peta sudah habis (dugOut), Balai boleh di mana saja supaya kota yang hancur tetap bisa dibangun lagi */
/* jarak Pos Tambang ke tambangnya (petak) */
const POS = { dekat: 2, jauh: 4 };
const hallR = () => Math.max(tune.hallGap, Math.floor(tune.hallFar)),
  dugOut = () => !kini.mines.some(m => m.gold > 0),
  byMine = (i, j) => dugOut() || kini.mines.some(m => m.gold > 0 && gapTo(m, i, j, B.hall.s) <= hallR());
nanti.hallR = hallR;

/* Dermaga: paling jauh jauh petak dari Balai atau Pos sendiri, supaya nelayannya tidak menyeberangi pulau. arahAir = arah hadap (0 sampai 3) ke air terdekat dari petak berukuran s di i, j, -1 = airnya tidak di sebelahnya */
const AIR = { jauh: 45 };
const arahAir = (i, j, s = B.dermaga.s) => {
  let r = -1,
    m = 4;
  for (const [q, [x, z]] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0]
  ].entries()) {
    let n = 0;
    /* dua baris petak yang ditutupi titiannya, sesudah satu petak pantai */
    for (const d of [1, 2])
      for (let k = 0; k < s; k++) {
        const a = x ? (x > 0 ? i + s + d : i - 1 - d) : i + k,
          b = z ? (z > 0 ? j + s + d : j - 1 - d) : j + k;
        if (inn(a, b) && !kini.dry[idx(a, b)]) n++;
      }
    if (n > m) {
      m = n;
      r = q;
    }
  }
  return r;
};

/* ===== WILAYAH ===== tuan = pihak yang Balainya atau Pos Tambangnya berada di dekat tambang m, null = tambangnya bebas. halangan = alasan pihak f belum boleh membangun Balai di tambang m. Penjaganya harus kalah dulu, kecuali untuk pihak yang tidak punya Balai lagi, supaya kota yang rata selalu bisa mulai lagi */
const tuan = m => {
    let h = null;
    for (const b of kini.blds) {
      if (b.duel || (b.type !== 'hall' && b.type !== 'pos') || gapTo(m, b.i, b.j, b.s) > (b.type === 'hall' ? hallR() : POS.jauh)) continue;
      h = b;
      if (b.type === 'hall') break;
    }
    return h ? h.foe || 0 : null;
  },
  halangan = (m, f = 0) => {
    const t = tuan(m);
    if (t !== null && !mates(t, f))
      return `Tambang ini milik ${sideN(t) || 'kerajaan lain'}. Rebut dulu dengan menghancurkan ${kini.mlm ? 'Balai atau Pos-nya' : 'Balai Utamanya'}.`;
    const g = kini.blds.some(b => b.type === 'hall' && !b.duel && (b.foe || 0) === f) && guards(m);
    return g ? `Tambang ini masih dijaga ${g}. Kalahkan dulu penjaganya.` : '';
  },
  /* pihak lain yang menguasai titik x, z: titiknya masuk area bangunannya, dan bangunan itu lebih dekat daripada bangunan sendiri atau sekutu. -1 = tidak ada */
  penguasa = (x, z, f = 0, L = kini.blds) => {
    let d = 1e9,
      o = -1;
    for (const b of L) {
      if (!b.done || b.duel || b.pg || b.kc || b.foe === 1) continue;
      const g = b.foe || 0,
        r = away(b, x, z);
      if (r >= d || r > openR(b)) continue;
      d = r;
      o = mates(g, f) ? -1 : g;
    }
    return o;
  };

/* jarak kosong minimal (petak) antara bangunan baru jenis t dan bangunan o. Bangunan yang sudah berdiri tidak terpengaruh */
/* semua bangunan berjarak minimal gapB (antar Rumah gapH). Balai punya jarak sendiri: gapHall, dan Menara Jaga ke Balai gapTB (0 = boleh menempel). Menara Jaga harus berjauhan dari Menara Jaga lain. Tembok dan Gerbang (pg) boleh menempel ke apa saja */
const gapMin = (t, o) => {
  if (B[t].pg || o.pg || B[t].kc || o.kc || (t === 'sawah' && o.type === 'sawah')) return 0;
  const a = [t, o.type],
    k = x => a.filter(y => y === x).length;
  return k('tower') > 1 ? tune.gapT : k('house') > 1 ? tune.gapH : k('hall') ? (k('tower') ? tune.gapTB : tune.gapHall) : tune.gapB;
};
/* tally = jumlah bangunan jenis t milik pihak f, termasuk yang masih dibangun. most = jumlah maksimalnya, 0 = tidak dibatasi. Yang sudah telanjur lebih banyak di simpanan lama tetap berdiri */
const tally = (t, f = 0) => kini.blds.filter(b => b.type === t && !b.duel && (b.foe || 0) === f).length,
  towers = (f = 0) => tally('tower', f),
  most = (t, f?) =>
    t === 'tower' ? (isBot(f) ? BOT[purse(f).l].tower : tune.maxT) : t === 'multi' ? HL[Math.max(1, hallLv(f))].mult : B[t]?.max || 0,
  fullB = t =>
    `${B[t].n} hanya boleh ${most(t)}${t === 'multi' && HL[hallLv() + 1] ? ` di Balai level ${Math.max(1, hallLv())}. Naikkan Balai Utama untuk menambah satu lagi.` : '. Bisa dibangun lagi kalau ada yang hancur.'}`;
/* fleet = jumlah unit jenis t milik pihak f, termasuk yang masih di antrean. maxed = bangunan atau unit t sudah sebanyak batasnya */
const fleet = (t, f = 0) =>
    kini.units.filter(u => u.type === t && !u.duel && u.free !== 2 && (u.foe || 0) === f).length +
    kini.blds.reduce((a, b) => ((b.foe || 0) === f ? a + b.q.filter(q => q.type === t).length : a), 0),
  maxed = (t, f?) => (t === 'tower' || t === 'multi' || B[t]?.max ? tally(t, f) >= most(t, f) : !!U[t]?.max && fleet(t, f) >= U[t].max);
/* hadiah: tiap kerajaan mendapat satu GIFT.t gratis saat Balainya pertama kali mencapai level GIFT.lv. gift di S atau bots = sudah pernah menerimanya. Bot komputer tidak memakai Kapal Udara, jadi tidak diberi */
const GIFT = { lv: 2, t: 'airship' },
  giftT = n => (n === GIFT.lv && !S.gift ? `mendapat satu ${U[GIFT.t].n} gratis` : ''),
  giveGift = b => {
    const f = b.foe || 0,
      P = purse(f);
    if (b.lv !== GIFT.lv || P.gift || isBot(f) || maxed(GIFT.t, f)) return false;
    const r = b.rally;
    b.rally = null;
    if (!nanti.spawn(b, GIFT.t)) {
      const u = addUnit(GIFT.t, b.x, b.z);
      if (f) enlist(u, f);
    }
    b.rally = r;
    P.gift = true;
    return true;
  };
/* petak i,j termasuk area membangun: dalam openR petak dari tepi salah satu bangunan pihak f yang sudah jadi (widens), jadi areanya meluas seiring kotanya. Bangunan yang sudah berdiri tidak terpengaruh */
const openR = b => (b.type === 'hall' ? tune.areaB : tune.areaX),
  widens = (b, f = 0) => b.done && !b.duel && !b.pg && !b.kc && (b.foe || 0) === f,
  covered = (i, j, f = 0, me = null, D = kini.blds) => D.some(b => b !== me && widens(b, f) && away(b, i + 0.5, j + 0.5) <= openR(b) + 1e-6);
/* bangunan yang bisa memengaruhi whyNot di dalam R petak dari x, z. Tembok dan gerbang tidak pernah berpengaruh */
const sekitarnya = (x, z, R) => {
  const r = R + 8 + Math.max(tune.areaB, tune.areaX, tune.gapT, tune.gapH, tune.gapTB, tune.gapHall, tune.gapB);
  return kini.blds.filter(b => !b.pg && Math.abs(b.x - x) < r && Math.abs(b.z - z) < r);
};
/* alasan bangunan jenis t tidak bisa ditaruh di i,j. Kosong berarti bisa. me = bangunan yang sedang dipindahkan: petaknya sendiri dianggap kosong, dan areanya sendiri tidak dihitung supaya kotanya tidak bisa berjalan menjauh sedikit demi sedikit */
/* D = bangunan yang mungkin berpengaruh di situ (lihat sekitarnya), supaya bot yang mencoba ratusan petak tidak memeriksa semua bangunan di peta tiap kali */
const whyNot = (t, i, j, f?, me = null, D = kini.blds) => {
    const s = B[t].s;
    if (me && me.i === i && me.j === j) return 'Bangunannya sudah di sini. Pilih tempat lain.';
    for (let b = 0; b < s; b++)
      for (let a = 0; a < s; a++)
        if (!free(i + a, j + b)) {
          const o = inn(i + a, j + b) && kini.occ[idx(i + a, j + b)];
          /* gerbang boleh menggantikan tembok sendiri */
          if (!o || !(o === me || (t === 'gate' && o.type === 'wall' && (o.foe || 0) === (f || 0) && !o.duel)))
            return t === 'gate' ? 'Tidak bisa di sini. Pilih tanah kosong atau tembokmu.' : 'Tidak bisa di sini. Pilih tanah kosong.';
        }
    if (t === 'altar' && kini.mlm) return `${B[t].n} tidak ada di mode Bertahan Malam. Hero didapat dengan membebaskan yang ditawan.`;
    if (B[t].mlm && !kini.mlm) return `${B[t].n} hanya ada di mode Bertahan Malam.`;
    if (t === 'pos') {
      const l = kini.mines.filter(m => m.gold > 0 && gapTo(m, i, j, s) <= POS.jauh);
      if (!l.length) return `Terlalu jauh dari tambang. ${B.pos.n} harus paling jauh ${POS.jauh} petak dari tambang.`;
      if (l.some(m => gapTo(m, i, j, s) < POS.dekat)) return `Terlalu dekat tambang. Sisakan ${POS.dekat} petak untuk jalan pekerja.`;
      const g = l.map(m => halangan(m, f || 0));
      if (g.every(Boolean)) return g[0];
    }
    if (B[t].air) {
      if (arahAir(i, j, s) < 0) return `${B[t].n} harus di tepi air. Geser sampai titiannya menjorok ke air.`;
      if (!kini.blds.some(b => (b.type === 'hall' || b.type === 'pos') && widens(b, f || 0) && gapTo(b, i, j, s) <= AIR.jauh))
        return `Terlalu jauh dari kota. ${B[t].n} harus paling jauh ${AIR.jauh} petak dari Balai atau Pos Tambang.`;
    }
    if (t === 'hall' && nearMine(i, j)) return `Terlalu dekat tambang. Beri jarak minimal ${tune.hallGap} petak.`;
    if (t === 'hall' && !byMine(i, j))
      return `Terlalu jauh dari tambang. ${B.hall.n} harus di dalam garis kuning, paling jauh ${hallR()} petak dari tambang.`;
    if (t === 'hall' && !dugOut()) {
      const l = kini.mines.filter(m => m.gold > 0 && gapTo(m, i, j, s) <= hallR()).map(m => halangan(m, f || 0));
      if (l.every(Boolean)) return l[0];
    }
    if (!B[t].any)
      for (let b = 0; b < s; b++)
        for (let a = 0; a < s; a++)
          if (!covered(i + a, j + b, f, me, D))
            return kini.blds.some(b => b !== me && widens(b, f))
              ? `Di luar area membangun. ${B[t].n} harus di dalam garis kuning.`
              : `${B[t].n} butuh bangunan lain yang sudah jadi di dekatnya. Bangun Balai Utama dulu.`;
    const q = penguasa(i + s / 2, j + s / 2, f || 0, D);
    if (q >= 0) return `Ini wilayah ${sideN(q) || 'kerajaan lain'}. Rebut dulu dengan menghancurkan bangunannya.`;
    const far = Math.max(tune.gapT, tune.gapH, tune.gapTB, tune.gapHall, tune.gapB),
      o = D.find(o => {
        if (o.duel || o === me || o.pg) return false;
        const g = gapTo(o, i, j, s);
        return g < far && g < gapMin(t, o);
      });
    return o ? `Terlalu dekat ${titleB(o)}. Beri jarak minimal ${gapMin(t, o)} petak.` : '';
  },
  canPlace = (t, i, j, f?, me?) => !whyNot(t, i, j, f, me);
/* rangka bambu bangunan yang sedang dibuat. Bentuknya cukup dihitung sekali tiap ukuran */
const rangka: Record<number, any> = {};
const scaf = s => (rangka[s] ??= buatRangka(s));
const buatRangka = s => {
  const r = s / 2 - 0.08,
    p = [];
  for (const [x, z] of [
    [r, r],
    [-r, r],
    [r, -r],
    [-r, -r]
  ])
    p.push([cy(0.05, 0.06, 1.9, 5), c.log, [x, 0, z]]);
  for (const y of [0.8, 1.6])
    for (const q of [r, -r]) p.push([bx(2 * r, 0.07, 0.07), c.log, [0, y, q]], [bx(0.07, 0.07, 2 * r), c.log, [q, y, 0]]);
  p.push([bx(2 * r, 0.06, 2 * r), '#b99763', [0, 0, 0]]);
  return mk(p);
};
const putSc = b => {
    b.sc = mesh(scaf(b.s));
    b.sc.position.set(b.i + b.s / 2, 0, b.j + b.s / 2);
    scene.add(b.sc);
  },
  offSc = b => {
    if (b.sc) scene.remove(b.sc);
    b.sc = null;
  };
const setLv = (b, l) => {
  b.lv = l;
  b.h = (b.type === 'hall' ? HLH : HOH)[l];
  b.m.geometry = GEO[b.type + (l > 1 ? l : '')];
  paint(b);
};
/* menaikkan level Balai atau Rumah */
const upLv = b => {
    const n = nextLv(b);
    if (!n || !b.done || b.up != null) return;
    if (n.lv > hallLv(b.foe)) {
      toast(`${B[b.type].n} level ${b.lv + 1} butuh Balai Utama level ${n.lv}.`);
      return;
    }
    if (!pay(n, b.foe)) return;
    b.up = 0;
    putSc(b);
  },
  cancelUp = b => {
    if (b.up == null) return;
    const n = nextLv(b);
    S.gold += n.g;
    S.wood += n.w;
    b.up = null;
    offSc(b);
  };
/* Pandai Besi, Gudang Kayu, dan Menara Jaga: satu pengerjaan per bangunan, res = {k: jalur atau pilihan menara, t: detik berjalan}. workOf = data pengerjaan yang sedang berjalan. gainT = kalimat hasil upgrade jalur k dengan data o */
const workOf = b => kindOf(b.res.k) || UPS[b.res.k][purse(b.foe).tech[b.res.k] + 1];
/* jumlah Toko Item atau Kamp Pelatihan milik pihak f, termasuk yang sedang diubah */
const tallyK = (k, f = 0) => kini.blds.filter(b => !b.duel && (b.foe || 0) === f && (b.kind === k || b.res?.k === k)).length;
/* mostK = paling banyak pilihan k untuk pihak f sekarang, 0 = tanpa batas. moreK = level Balai berikutnya yang menambah batasnya, 0 = tidak ada */
const campsAt = l => Math.min(MW.camp.max, HL[l].camps),
  mostK = (k, f = 0) => (k === 'camp' ? campsAt(Math.max(1, hallLv(f))) : kindOf(k)?.max || 0),
  moreK = (k, f = 0) => {
    const l = Math.max(1, hallLv(f)) + 1;
    return k === 'camp' && HL[l] && campsAt(l) > campsAt(l - 1) ? l : 0;
  };

export {
  AIR,
  arahAir,
  bisaPutar,
  depan,
  putar,
  GIFT,
  POS,
  arahGerbang,
  campsAt,
  canPlace,
  cancelUp,
  covered,
  dugOut,
  fleet,
  fullB,
  gapMin,
  halangan,
  gapTo,
  giftT,
  giveGift,
  hallR,
  maxed,
  moreK,
  most,
  mostK,
  offSc,
  openR,
  penguasa,
  putSc,
  setLv,
  sekitarnya,
  setOcc,
  tally,
  tallyK,
  towers,
  tuan,
  upLv,
  whyNot,
  widens,
  workOf
};
