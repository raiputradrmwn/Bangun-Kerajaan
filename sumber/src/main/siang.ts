/* Isi siang hari di mode Bertahan Malam: pedagang, misi, reruntuhan di antara kota, dan tanda di peta untuk sekutu.
   Milik tiap pihak ada di purse: dg = {x, z, s: [persediaan tiap barang]} selama pedagangnya di kota, ms = [jenis misi, sudah berapa, sampai berapa, x, z, nomor sarang].
   Di kini.mlm: rn = [[jenis penjaga, x, z, 1 kalau petinya sudah dibuka], ...], td = [[pihak, jenis, x, z, sampai detik], ...] */
import { kini, nanti } from '../inti/kini';
import { U } from '../data/unit';
import { ITEM } from '../data/item';
import { DAGANG, MISI, RUNTUH, acak } from '../data/malam';
import { S, SIDES, isBot, mates, purse } from '../inti/kerajaan';
import { HALL, LAIRS, MAPS, free } from '../peta/peta';
import { puff } from '../gambar/partikel';
import { freeNear, tersambung } from '../peta/jalur';
import { tellTo } from './sumberdaya';
import { penguasa } from './bangunan';
import { sfx } from '../suara/bunyi';
import { say, toast } from '../antarmuka/pesan';
import { listing } from '../tempur/hp';
import { balai, barang, milik, pihak } from './malam';

/* ===== PEDAGANG ===== */
const pedagang = f => {
  const h = balai(f)[0],
    q = h && freeNear(h.x + 6, h.z + 5);
  if (!q) return;
  purse(f).dg = { x: q[0] + 0.5, z: q[1] + 0.5, s: DAGANG.map(o => o.s(kini.mlm.n)) };
};
/* pemain di layar ini (atau teman lewat asSide) membeli barang ke-i */
const dagang = i => {
  const d = S.dg,
    o = DAGANG[i];
  if (!d || !o || !(d.s[i] > 0)) return toast('Pedagangnya sudah tidak punya itu.');
  if (S.wood < o.w) return toast(`Kayu kurang ${o.w - Math.floor(S.wood)}.`);
  S.wood -= o.w;
  /* objek baru, supaya layar teman tahu isinya berubah */ S.dg = { ...d, s: d.s.map((n, k) => (k === i ? n - 1 : n)) };
  if (o.k === 'item')
    toast(`${ITEM[barang(kini.mlm.n > 7 ? ['epic'] : ['elite', 'epic'], d.x, d.z + 1.5)].n} diletakkan di samping pedagang.`, 5);
  else {
    S[o.k] += o.v;
    say(d.x, 2.6, d.z, `+${o.v} ${o.n}`, '#ffe07a');
  }
  sfx('coin');
};

/* ===== MISI ===== */
const RANK = n => (n < 2 ? ['F', 'E'] : n < 5 ? ['F', 'E', 'D'] : ['E', 'D', 'C']);
const misiBaru = f => {
  const P = purse(f),
    n = kini.mlm.n,
    h = balai(f)[0];
  P.ms = 0;
  if (!h) return;
  const buat = {
    peti: () => ['peti', 0, n < 3 ? 2 : 3],
    buru: () => ['buru', 0, 6 + 2 * Math.min(6, n)],
    sarang: () => {
      const l = LAIRS.map((a, i) => [Math.hypot(a[1] - h.x, a[2] - h.z), i, a])
        .filter(
          ([d, i, a]) =>
            d < (MAPS[kini.MAPK].jauh || 55) + 15 &&
            a[3] == null &&
            !a[4] &&
            !U[a[0]].air &&
            kini.lairs[i]?.on &&
            RANK(n).includes(U[a[0]].rk) &&
            penguasa(a[1], a[2], f) < 0 &&
            tersambung(h.x, h.z + 3, [a[1], a[2], a[1], a[2]], 0, 0)
        )
        .sort((a, b) => a[0] - b[0])
        .slice(0, 3);
      if (!l.length) return 0;
      const [, i, a] = l[Math.floor(Math.random() * l.length)];
      return ['sarang', 0, 1, a[1] + 0.5, a[2] + 0.5, i];
    },
    antar: () => {
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * 6.283,
          d = 28 + Math.random() * 24,
          q = freeNear(h.x + Math.cos(a) * d, h.z + Math.sin(a) * d);
        if (!q || Math.hypot(q[0] - h.x, q[1] - h.z) < 24 || penguasa(q[0], q[1], f) >= 0) continue;
        if (LAIRS.some((l, i) => kini.lairs[i]?.on && Math.hypot(l[1] - q[0], l[2] - q[1]) < 14)) continue;
        if (tersambung(h.x, h.z + 3, [q[0], q[1], q[0], q[1]], 0, 0)) return ['antar', 0, MISI.antar(n), q[0] + 0.5, q[1] + 0.5];
      }
      return 0;
    }
  };
  /* hari pertama selalu yang paling mudah, dan tidak dua kali berturut-turut */
  const l = n ? ['sarang', 'antar', 'buru', 'peti'].filter(k => k !== P.mk) : ['peti'];
  while (l.length && !P.ms) P.ms = buat[l.splice(Math.floor(Math.random() * l.length), 1)[0]]();
  P.mk = P.ms?.[0];
};
const hadiahMisi = n => `${MISI.emas(n)} emas dan ${MISI.makan(n)} makanan`;
const tuntas = f => {
  const P = purse(f),
    n = kini.mlm.n,
    h = balai(f)[0],
    /* yang harus pergi jauh ditambah satu item */ x =
      h && /^(sarang|antar)$/.test(P.ms[0]) ? barang(n > 5 ? ['elite', 'epic'] : ['normal', 'elite'], h.x, h.z + 3) : null;
  P.ms = 0;
  P.gold += MISI.emas(n);
  P.makan += MISI.makan(n);
  tellTo(f, `Misi selesai. +${hadiahMisi(n)}${x ? `, dan ${ITEM[x].n} di depan Balai` : ''}.`, 6);
  if (!f) sfx('good');
};
/* kemajuan misi jenis k untuk pihak f */
const majuMisi = (f, k, v = 1) => {
  const P = purse(f);
  if (!kini.mlm || isBot(f) || P.ms?.[0] !== k) return;
  P.ms = P.ms.map((a, i) => (i === 1 ? a + v : a));
  if (P.ms[1] >= P.ms[2]) tuntas(f);
};
nanti.majuMisi = majuMisi;
/* kalimat misi untuk panel */
const misiT = o =>
  !o
    ? ''
    : o[0] === 'peti'
      ? `Buka ${o[2]} peti harta ${o[1]}/${o[2]}`
      : o[0] === 'buru'
        ? `Kalahkan ${o[2]} monster liar ${o[1]}/${o[2]}`
        : o[0] === 'sarang'
          ? `Bersihkan sarang ${U[LAIRS[o[5]]?.[0]]?.n || 'monster'}`
          : `Antar ${o[2]} kayu ke kemah pengungsi. Cukup kirim satu orang`;

/* ===== RERUNTUHAN ===== satu di antara tiap dua kota yang bersebelahan, lebih ke tengah pulau. Penjaganya sarang tambahan di ujung LAIRS (isi ke-5 = 1), jadi nomor sarang lama tidak bergeser */
const tempatRuntuh = () => {
  const s = MAPS[kini.MAPK].spawns.map(p => p.hall),
    C = kini.N / 2,
    L = [],
    /* letaknya berbeda tiap permainan, tetapi sama untuk angka acak yang sama */ r0 = acak(kini.mlm.sd * 31 + 7),
    urut = Math.floor(r0() * 9);
  if (s.length < 4) return L;
  for (let k = 0; k + 1 < s.length; k += 2) {
    const mx = (s[k][0] + s[k + 1][0]) / 2 + 2 - C,
      mz = (s[k][1] + s[k + 1][1]) / 2 + 2 - C,
      jauh = 0.5 + r0() * 0.32,
      putar = (r0() - 0.5) * 0.4,
      [cx, cz] = [(mx * Math.cos(putar) - mz * Math.sin(putar)) * jauh, (mx * Math.sin(putar) + mz * Math.cos(putar)) * jauh];
    cari: for (const r of [2, 1])
      for (let i = 0; i < 90; i++) {
        const d = i * 0.6,
          x = Math.round(C + cx + Math.cos(i * 2.4) * d),
          z = Math.round(C + cz + Math.sin(i * 2.4) * d);
        let ok = 1;
        for (let b = -r; b <= r && ok; b++) for (let a = -r; a <= r && ok; a++) if (!free(x + a, z + b)) ok = 0;
        if (
          !ok ||
          LAIRS.some(l => Math.hypot(l[1] - x, l[2] - z) < 16) ||
          kini.mines.some(m => Math.hypot(m.i + 2 - x, m.j + 2 - z) < 12) ||
          !tersambung(HALL[0] + 2, HALL[1] + 6, [x, z, x, z], 0, 0)
        )
          continue;
        L.push([RUNTUH.jaga[(L.length + urut) % RUNTUH.jaga.length], x, z, 0]);
        break cari;
      }
  }
  return L;
};
/* dipanggil saat peta dimuat, dan di layar teman begitu daftarnya datang */
const pasangRuntuh = (baru?) => {
  const m = kini.mlm;
  if (!m || LAIRS.some(l => l[4])) return;
  if (baru) m.rn ??= tempatRuntuh();
  for (const [t, x, z] of m.rn || []) LAIRS.push([t, x, z, null, 1]);
  while (kini.lairs.length < LAIRS.length) kini.lairs.push({ t: -1, on: false });
};
const bukaRuntuh = () => {
  const m = kini.mlm,
    a = LAIRS.findIndex(l => l[4]);
  if (a < 0) return;
  (m.rn || []).forEach((r, i) => {
    if (r[3] || kini.units.some(u => u.den === a + i)) return;
    const [, x, z] = r,
      u = kini.units.find(u => u.foe !== 1 && !u.duel && !u.ship && !u.hid && Math.hypot(u.x - x, u.z - z) <= 4.5);
    if (!u) return;
    r[3] = 1;
    const f = u.foe || 0,
      P = purse(f),
      T = [barang(['legend'], x, z + 1.5), barang(['epic'], x + 1, z + 1.5)];
    P.gold += RUNTUH.emas;
    P.coal = (P.coal || 0) + RUNTUH.coal;
    puff(x, 0.6, z, 'gold', 40, 2.5, 0.1, 5);
    for (const q of pihak())
      if (q === f) tellTo(q, `Reruntuhan terbuka: ${RUNTUH.emas} emas, ${RUNTUH.coal} batu bara, ${listing(T.map(t => ITEM[t].n))}.`, 8);
      else
        tellTo(
          q,
          `${P.name || 'Kerajaan lain'} membuka satu reruntuhan. Tinggal ${m.rn.filter(r => !r[3]).length} yang masih tertutup.`,
          6
        );
    if (!f) sfx('coin', x, z);
  });
};

/* ===== TANDA ===== ditaruh satu kerajaan, terlihat oleh sekutunya. Sekutu bot yang sedang di kota mendatanginya */
const TANDA: Record<string, any> = {
    s: { n: 'Serang sini', w: '#ff6a4d' },
    t: { n: 'Tolong', w: '#ffd23f' },
    k: { n: 'Kumpul', w: '#7fc4ff' }
  },
  UMUR = 20;
const tanda = (f, k, x, z) => {
  const m = kini.mlm,
    P = purse(f);
  if (!m || !TANDA[k] || P.out) return;
  /* paling cepat satu tanda tiap 1,5 detik */ if ((m.td || []).some(a => a[0] === f && a[4] - UMUR > S.time - 1.5)) return;
  m.td = [...(m.td || []).filter(a => a[0] !== f), [f, k, x, z, S.time + UMUR]];
  for (const q of Object.keys(SIDES).map(Number))
    if (q !== f && mates(q, f) && !SIDES[q].out)
      if (isBot(q)) SIDES[q].sg = [x, z, S.time + UMUR, f];
      else tellTo(q, `${P.name || 'Sekutumu'}: ${TANDA[k].n.toLowerCase()}. Tempatnya ditandai di peta.`, 5);
};

/* ===== LANGKAH ===== tiap detik */
const stepSiang = () => {
  const m = kini.mlm;
  bukaRuntuh();
  if (m.td?.some(a => a[4] <= S.time)) m.td = m.td.filter(a => a[4] > S.time);
  for (const f of pihak()) {
    const P = purse(f),
      o = P.ms;
    if (!o) continue;
    if (o[0] === 'sarang' && !kini.units.some(u => u.den === o[5])) tuntas(f);
    else if (o[0] === 'antar' && kini.units.some(u => milik(f)(u) && !u.jg && !u.hid && Math.hypot(u.x - o[3], u.z - o[4]) <= 3.5)) {
      if (P.wood >= o[2]) {
        P.wood -= o[2];
        tuntas(f);
      } else if (!(P.mt > S.time)) {
        P.mt = S.time + 20;
        tellTo(f, `Kayumu belum sampai ${o[2]}. Pengungsinya menunggu sampai senja.`, 5);
      }
    }
  }
};
/* pagi untuk semua pemain setelah malam ke-n: misi baru, dan pedagang tiap dua hari */
const pagiSiang = () => {
  for (const f of pihak()) {
    misiBaru(f);
    if (kini.mlm.n % 2) pedagang(f);
  }
};
const soreSiang = () => {
  for (const f of pihak()) purse(f).dg = purse(f).ms = 0;
};
nanti.pasangRuntuh = pasangRuntuh;
nanti.tanda = tanda;

export { TANDA, dagang, hadiahMisi, majuMisi, misiT, pagiSiang, pasangRuntuh, soreSiang, stepSiang, tanda };
