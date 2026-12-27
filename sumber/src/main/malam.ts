/* Mode Bertahan Malam: siang dan malam, wave, tempat berlindung, Penjaga, peti, hero yang ditawan, berkah pagi, menang, dan kalah.
   kini.mlm = keadaan yang ikut disimpan: n = malam yang sudah datang, f = 's' siang atau 'm' malam, t = detik gantinya, sd = angka acak permainan ini, x = hero yang sudah diselamatkan, kl = monster yang dikalahkan,
   A = {pihak: [[x, z, arah], ...]} tempat datangnya wave berikutnya, q = antrean monster yang belum keluar [detik, jenis, pihak, nomor arah, kekuatan, boss], peti = [[x, z], ...], tw = [[jenis hero, x, z, sarang, 1 kalau sudah bebas, pihak yang mencarinya], ...]
   Milik tiap pihak ada di purse: coal, makan (makanan untuk memulihkan yang terluka), berkah, pilih (tiga pilihan pagi ini), kapak, tb (level Tembok), api (1 = Api Balai menyala), lindung (0 = pekerja tetap bekerja di malam hari) */
import { DASAR } from '../data/hero';
import { kini, nanti } from '../inti/kini';
import { U, dec } from '../data/unit';
import { ITEM } from '../data/item';
import { BERKAH, JENIS, MLM, SULIT, UANG, susun } from '../data/malam';
import { S, SIDES, berkah, guest, isBot, mates, purse } from '../inti/kerajaan';
import { LAIRS } from '../peta/peta';
import { FLY, highOf, hpOf, listing, maxHp, raze, wound } from '../tempur/hp';
import { GEO, mesh, unitModel } from '../gambar/model';
import { scene } from '../gambar/adegan';
import { hilang, tampil } from '../gambar/pasukan';
import { puff } from '../gambar/partikel';
import { box, freeNear, go, mid, tersambung } from '../peta/jalur';
import { nearest, tellTo, turn } from './sumberdaya';
import { depan } from './bangunan';
import { sfx } from '../suara/bunyi';
import { say } from '../antarmuka/pesan';
import { addUnit, idle, jobOf, leave, resume } from './unit';
import { away, enlist } from '../tempur/serangan';
import { heroes } from './hero';
import { lay } from './item';
import { ARAH, cariTitik, habiskan, homeOf, raidSpot, vanish } from './raid';
import { TANDA, majuMisi, pagiSiang, soreSiang, stepSiang } from './siang';

const M = () => kini.mlm,
  /* pihak yang dimainkan orang dan belum kalah */
  pihak = () =>
    Object.keys(SIDES)
      .filter(f => !SIDES[f].out && (f === '0' || SIDES[f].human))
      .map(Number),
  /* semua kerajaan yang masih berdiri, termasuk bot. Tiap kerajaan didatangi wave-nya sendiri */ semua = () =>
    Object.keys(SIDES)
      .filter(f => !SIDES[f].out)
      .map(Number),
  balai = (f = 0) => kini.blds.filter(b => b.type === 'hall' && b.done && !b.duel && (b.foe || 0) === f),
  milik =
    (f = 0) =>
    u =>
      (u.foe || 0) === f && !u.duel && !u.dead,
  tentara = u => 'dmg' in U[u.type] && !U[u.type].crew;
/* baru = keadaan awal mode ini */
const baru = (o: any = {}) => ({
  n: 0,
  f: 's',
  t: MLM.pertama,
  sd: o.sd ?? Math.floor(Math.random() * 1e6),
  x: 0,
  kl: 0,
  A: null,
  q: [],
  peti: [],
  tw: [],
  menang: 0,
  hero: o.hero || 'knight',
  /* tingkat kesulitan, dan nomor tantangan mingguannya (0 = main bebas) */ sl: SULIT[o.sl] ? o.sl : 2,
  mg: o.mg || 0,
  td: []
});
/* makanan dari Sawah, peti, dan berburu: tiap detik memulihkan pulih bagian HP yang terluka di mana pun, dengan harga biaya makanan per orang */
const MAKAN = { awal: 60, pulih: 0.02, biaya: 0.25 };
/* isi pihak P di awal permainan. h = simpanannya */
const HARTA = ['coal', 'berkah', 'pilih', 'kapak', 'tb', 'api', 'lindung', 'kerja', 'oto', 'mau', 'tak', 'kl', 'makan', 'tbn', 'dg', 'ms', 'bg', 'kp', 'pj', 'rgu'],
  isiPihak = (P, h?) => {
    Object.assign(
      P,
      {
        coal: 0,
        berkah: {},
        pilih: null,
        kapak: 0,
        tb: 1,
        api: 1,
        lindung: 1,
        kerja: null,
        oto: 1,
        mau: 14,
        tak: 0,
        kl: 0,
        makan: MAKAN.awal,
        tbn: 0,
        dg: 0,
        ms: 0,
        bg: 0,
        kp: 0,
        pj: 0,
        rgu: 0
      },
      h || {}
    );
    P.berkah = { ...P.berkah };
  },
  simpanPihak = P => Object.fromEntries(HARTA.map(k => [k, P[k] ?? 0]));
/* tambang batu bara: tambang jauh nomor ganjil. isi = [jenis, isinya] tambang ke-n dari daftar L */
const isiTambang = (L, n, besar) => {
  if (L[n][2] === besar) return ['gold', MLM.emas];
  const k = L.slice(0, n).filter(m => m[2] !== besar).length;
  return k % 2 ? ['coal', MLM.batu] : ['gold', MLM.jauh];
};

/* rencana wave berikutnya (atau yang sedang datang) untuk pihak f. Hasilnya diingat sampai malam atau jumlah heronya berubah */
let ingat: any = {};
const rencana = (f = 0) => {
  const m = M(),
    n = m.f === 'm' ? m.n : m.n + 1,
    k = [m.sd, m.sl, n, f, m.f === 'm' ? m.xs : m.x, pihak().length].join();
  if (ingat[f]?.k !== k) {
    const bot = isBot(f);
    ingat[f] = {
      k,
      n,
      ...susun(
        n,
        m.sd + (f || kini.SLOT + 2) * 31,
        /* di permainan bersama heronya lebih banyak, jadi yang dihitung rata-rata tiap pemain */ bot
          ? MLM.bot(n) - 1
          : (1 + MLM.bebas((m.f === 'm' ? (m.xs ?? m.x) : m.x) / Math.max(1, pihak().length))) * (1 + (SULIT[m.sl]?.v || 0)) - 1,
        bot ? MLM.botMaks : MLM.maks
      )
    };
    if (bot) ingat[f].b = [];
  }
  return ingat[f];
};
const arahT = f => {
  const l = M().A?.[f];
  return l?.length ? listing([...new Set(l.map(a => ARAH[a[2]]))]) : '';
};
const isiT = L => {
  const c: Record<string, number> = {};
  for (const t of L) c[t] = (c[t] || 0) + 1;
  return listing(Object.entries(c).map(([t, n]) => `${n} ${U[t].n}`));
};
/* 30 detik sebelum malam: tempat datangnya dipilih, jadi arah yang diumumkan selalu benar. Berhenti (yield) sesudah tiap pencarian jalan, karena menghitung semua kerajaan sekaligus membuat gambarnya tersendat */
function* siapkan() {
  const m = M();
  for (const f of semua()) {
    if (m.A?.[f]) continue;
    const w = rencana(f),
      h = homeOf(f),
      l = [];
    if (!h) {
      (m.A ??= {})[f] = l;
      continue;
    }
    const [x, z] = mid(h);
    for (const a of w.d) {
      let C = null;
      for (const b of [a, (a + 1) % 8, (a + 7) % 8, (a + 2) % 8, (a + 6) % 8]) {
          C = yield* cariTitik(x, z, 9, b);
          yield;
          if (C) break;
        }
      C ??= yield* cariTitik(x, z, 9);
      if (!C) continue;
      const [i, j] = C[0],
        q = Math.round((Math.atan2(j - z, i - x) / Math.PI) * 4 + 8) % 8;
      l.push([i, j, q]);
    }
    (m.A ??= {})[f] = l;
    const j = JENIS[w.k];
    tellTo(
      f,
      `Malam ${m.n + 1} datang ${Math.max(1, Math.ceil(m.t - S.time))} detik lagi${l.length ? ' dari ' + arahT(f) : ''}.${j.d ? ` ${j.n}: ${j.d[0].toLowerCase() + j.d.slice(1)}.` : ''}`,
      8
    );
    yield;
  }
}
/* siap = siapkan yang sedang berjalan untuk siang siapM. Satu bagian dikerjakan tiap langkah. Save di tengahnya aman: yang belum ada di m.A dihitung sesudah dimuat */
let jalanSiap = null,
  siapM = null,
  siapN = -1;
const cicilSiap = () => {
  const m = M();
  if (m.f !== 's' || m.t - S.time > MLM.siap) return;
  if (siapM !== m || siapN !== m.n || !jalanSiap) {
    if (m.A && semua().every(f => m.A[f])) return;
    siapM = m;
    siapN = m.n;
    jalanSiap = siapkan();
  }
  if (jalanSiap.next().done) jalanSiap = null;
};
const KELUAR = 24;
const senja = () => {
  const m = M();
  jalanSiap = null;
  if (!m.A || !semua().every(f => m.A[f])) habiskan(siapkan());
  m.A ??= {};
  soreSiang();
  m.xs = m.x;
  m.n++;
  m.f = 'm';
  m.t = S.time + MLM.malam;
  m.t0 = S.time;
  m.q = [];
  const badai = rencana().k === 'badai';
  for (const f of semua()) {
    const w = rencana(f),
      A = m.A[f] || [],
      P = purse(f),
      bayar = Math.round((MLM.api(m.n) * (badai ? 2 : 1)) / (P.berkah?.bara ? 2 : 1));
    w.L.forEach((t, i) => m.q.push([S.time + 0.5 + (i / w.L.length) * KELUAR, t, f, i % (A.length || 1), w.wk, 0]));
    w.b.forEach((t, i) => m.q.push([S.time + 8 + i * 6, t, f, i % (A.length || 1), Math.max(0.7, w.wk), 1]));
    P.api = isBot(f) || P.wood >= bayar ? 1 : 0;
    if (P.api && !isBot(f)) P.wood -= bayar;
    tellTo(
      f,
      `Malam ${m.n}${JENIS[w.k].n ? `, ${JENIS[w.k].n.toLowerCase()}` : ''}: ${isiT([...w.b, ...w.L])}${arahT(f) ? ' dari ' + arahT(f) : ''}. ${P.api ? 'Pekerja berlindung.' : `Kayu kurang dari ${bayar}, jadi Api Balai padam dan pasukanmu melemah.`}`,
      8
    );
  }
  kini.jenisMalam = rencana().k;
  m.q.sort((a, b) => a[0] - b[0]);
  rt.jaga = true;
  for (const f of semua()) panggilJaga(f);
};
/* satu monster wave keluar di tempat datangnya */
const keluar = ([, t, f, a, wk, bos]) => {
  const h = homeOf(f);
  let s = M().A?.[f]?.[a];
  if (!h || purse(f).out) return;
  const [x, z] = mid(h);
  if (!s) {
    const C = raidSpot(x, z, 6);
    s = C ? C[0] : [LAIRS[0][1], LAIRS[0][2]];
  }
  /* petaknya harus tersambung ke tempat datangnya: celah tertutup di tengah hutan membuat monsternya terkurung dan diam sampai pagi */
  let q = null;
  for (let k = 0; k < 8 && !q; k++) {
    const o = freeNear(s[0] + (Math.random() - 0.5) * 7, s[1] + (Math.random() - 0.5) * 7);
    if (o && tersambung(o[0] + 0.5, o[1] + 0.5, [s[0], s[1], s[0], s[1]], 1, -1)) q = o;
  }
  q ??= s;
  const u = enlist(addUnit(t, q[0] + 0.5, q[1] + 0.5)),
    r = Math.random();
  Object.assign(u, { raid: f, rp: Math.max(0.75, U[t].mv), face: Math.atan2(x - q[0], z - q[1]), sk: Math.random() * 0.4 });
  if (U[t].air) u.alt = FLY;
  if (wk !== 1) u.wk = wk;
  if (bos) u.bos = 1;
  /* sebagian mengincar bangunan tertentu, jadi menjaga satu titik saja tidak cukup */
  if (rencana(f).k === 'perampok' && !bos) u.inc = ['mill', 'pos', 'sawah', 'dermaga'];
  else if (!bos && r < 0.2) u.inc = ['pos'];
  puff(u.x, 0.5, u.z, 'dust', 6, 1, 0.12, 3);
};
/* emas dan catatan untuk monster wave yang kalah. by = pihak yang mengalahkannya kalau bukan pemain ini */
const upah = (u, by, got) => {
  const m = M(),
    f = u.raid,
    n = Math.round((UANG[U[u.type].rk] || 0) * (rencana(f).k === 'merah' ? 2 : 1));
  m.kl++;
  purse(f).kl = (purse(f).kl || 0) + 1;
  purse(f).gold += n;
  if (n) say(u.x, highOf(u) + 0.6, u.z, `+${n}`, '#ffe07a');
  if (u.bos) tellTo(f, `${U[u.type].n} tumbang! +${n} emas${got.length ? ` dan menjatuhkan ${listing(got.map(t => ITEM[t].n))}` : ''}.`, 7);
};
nanti.upah = upah;

/* ===== PENJAGA ===== muncul gratis di tiap Barak dan Pos Tambang saat malam, hilang saat fajar. jg = penanda, tidak ikut disimpan */
const rt: any = { jaga: false };
const panggilJaga = f => {
  const l = Math.max(1, nanti.hallLv(f)),
    wk = 1 + 0.3 * (l - 1) + 0.03 * M().n;
  for (const b of kini.blds) {
    if (!b.done || b.duel || (b.foe || 0) !== f || (b.type !== 'rax' && b.type !== 'pos')) continue;
    const n = b.type === 'pos' || isBot(f) ? 2 : 4 + berkah('penjaga', f);
    for (let i = 0; i < n; i++) {
      const [px, pz] = depan(b, 1.2, (i - (n - 1) / 2) * 1.1),
        p = freeNear(px, pz);
      if (!p) continue;
      const u = addUnit(i % 3 === 2 ? 'archer' : 'soldier', p[0] + 0.5, p[1] + 0.5);
      Object.assign(u, { camp: b, hm: [p[0] + 0.5, p[1] + 0.5], face: 0, jg: 1, wk });
      if (f) enlist(u, f);
      puff(u.x, 0.6, u.z, 'gold', 8, 1.2, 0.07, 3);
    }
  }
};

/* ===== BERLINDUNG ===== muat = pekerja yang muat di satu bangunan */
const MUAT = { hall: 30, house: 4, pos: 8 },
  isi = b => kini.units.reduce((a, u) => (u.task?.t === 'sembunyi' && u.task.b === b ? a + 1 : a), 0);
const sembunyi = u => {
  const l = kini.blds.filter(b => b.done && !b.duel && (b.foe || 0) === (u.foe || 0) && MUAT[b.type]);
  u.sm = M().n;
  const b = nearest(
    u,
    l.filter(b => isi(b) < MUAT[b.type])
  );
  if (!b) return;
  const k = jobOf(u);
  u.rh = 0;
  if (k?.t !== 'sembunyi') u.was = /^(gold|wood|tani|build|fix)$/.test(k?.t) ? k : null;
  leave(u);
  u.task = { t: 'sembunyi', b, st: 'go' };
  go(u, box(b), 1, true);
};
const bangun = u => {
  if (u.task?.t !== 'sembunyi') return;
  const k = u.was || null;
  u.was = null;
  idle(u);
  resume(u, k);
};

/* ===== HERO ===== */
const datangHero = (f, t, x, z) => {
  const P = purse(f),
    o = P.roster[t],
    q = freeNear(x, z) || [Math.floor(x), Math.floor(z)],
    u = addUnit(t, q[0] + 0.5, q[1] + 0.5);
  if (o) Object.assign(u, { lv: o.lv, xp: o.xp, bag: o.bag || [] });
  else P.roster[t] = { lv: 1, xp: 0 };
  if (f) enlist(u, f);
  puff(u.x, 1, u.z, 'gold', 18, 1.5, 0.08, 4);
  say(u.x, 2.6, u.z, U[t].n, '#ffe07a');
  return u;
};
/* tanda yang boleh dilihat pemain di layar ini. tdl = yang sudah pernah diumumkan */
const lihat = m => (m.td || []).filter(a => mates(a[0], 0)),
  tdl = new Set();
/* gambar sangkar dan peti di peta, dibuat ulang begitu daftarnya berubah */
let gambar: any[] = [],
  gk = '';
const tandaPeta = () => {
  const m = M(),
    k = m ? JSON.stringify([m.peti, m.tw, m.rn, S.dg && [S.dg.x, S.dg.z], S.ms && S.ms.slice(2), lihat(m), S.out]) : '';
  if (k === gk) return;
  gk = k;
  for (const [o, u] of gambar) u ? hilang(o) : scene.remove(o);
  gambar = [];
  if (!m) return;
  for (const [x, z] of m.peti) {
    const o = mesh(GEO.petiH);
    o.position.set(x, 0, z);
    o.rotation.y = (x * 7 + z * 3) % 6;
    scene.add(o);
    gambar.push([o]);
  }
  for (const [t, x, z, , st] of m.tw) {
    if (st) continue;
    const o = mesh(GEO.sangkar),
      u = unitModel(t);
    o.position.set(x, 0, z);
    scene.add(o);
    u.position.set(x, 0.05, z);
    tampil(u);
    gambar.push([o], [u, 1]);
  }
  const taruh = (g, x, z, r = 0) => {
    const o = mesh(g);
    o.position.set(x, 0, z);
    o.rotation.y = r;
    scene.add(o);
    gambar.push([o]);
  };
  for (const [, x, z, buka] of m.rn || []) {
    taruh(GEO.runtuh, x + 0.5, z + 0.5, x % 6);
    if (!buka) taruh(GEO.petiH, x + 0.5, z - 0.9);
  }
  if (S.dg) taruh(GEO.gerobak, S.dg.x, S.dg.z, 0.5);
  if (S.ms?.[0] === 'antar') taruh(GEO.kemah, S.ms[3], S.ms[4], 0.4);
  for (const a of lihat(m)) {
    taruh(GEO['tanda' + a[1]], a[2], a[3]);
    const k = a.join();
    if (tdl.has(k)) continue;
    tdl.add(k);
    say(a[2], 3.4, a[3], TANDA[a[1]].n, TANDA[a[1]].w);
    puff(a[2], 0.4, a[3], 'gold', 14, 1.6, 0.08, 3);
    if (a[0]) sfx('good');
  }
};
/* TAWANAN = urutan hero yang ditawan. Yang sudah dipunyai dilewati */
const TAWANAN = ['hunter', 'healer', 'sage', 'knight', ...Object.keys(DASAR)];
/* tempat hero untuk pihak f ditawan: di samping sarang yang makin jauh dan makin kuat. Tiap pemain mendapat tujuh hero sendiri, dan tempatnya dijauhkan dari tawanan lain supaya pencariannya menyebar */
const tawan = (f = 0) => {
  const m = M(),
    h = homeOf(f);
  if (!h) return;
  const D = ([, x, z]) => Math.hypot(x - h.x, z - h.z),
    pakai = new Set(m.tw.map(a => a[3])),
    /* yang dekat dengan kota pemain lain tidak dipakai dua kali */ L = LAIRS.map((a, i) => ({ i, a, d: D(a) })).filter(
      (o: any) => o.a[3] == null && !o.a[4] && o.d > 18 && !U[o.a[0]].air
    ),
    ada = [...Object.keys(purse(f).roster), ...m.tw.filter(a => !a[4] && (a[5] || 0) === f).map(a => a[0])],
    renggang = o => !m.tw.some(a => Math.hypot(a[1] - o.a[1], a[2] - o.a[2]) < 22);
  const T = TAWANAN.filter(t => !ada.includes(t));
  /* tiga hero biasa di sarang yang makin kuat, hero khusus Bertahan Malam mulai dari sarang rank E */
  for (const [k, t] of T.entries()) {
    const rk = U[t].mlm
      ? [
          ['E', 'D'],
          ['D', 'C'],
          ['D', 'C'],
          ['C', 'B']
        ][Object.keys(DASAR).indexOf(t)]
      : [
          ['F', 'E'],
          ['E', 'D'],
          ['D', 'C']
        ][Math.min(k, 2)];
    const C = L.filter(o => !pakai.has(o.i)).sort((a, b) => a.d - b.d),
      cocok = o => rk.includes(U[o.a[0]].rk),
      /* sarang yang tertutup hutan tidak dipakai */ bisa = o =>
        (o.ok ??= tersambung(h.x, h.z + 3, [o.a[1], o.a[2], o.a[1], o.a[2]], 0, 0)),
      o =
        C.find(o => cocok(o) && renggang(o) && bisa(o)) || C.find(o => cocok(o) && bisa(o)) || C.find(o => renggang(o) && bisa(o)) || C[0];
    if (!o) return;
    pakai.add(o.i);
    const q = freeNear(o.a[1] + 2.5, o.a[2] + 0.5) || [o.a[1], o.a[2]];
    m.tw.push([t, q[0] + 0.5, q[1] + 0.5, o.i, 0, f]);
  }
};
const bebaskan = () => {
  const m = M(),
    F = pihak();
  /* tawanan adalah milik pemain, jadi pasukan bot tidak bisa membebaskan lalu mengambilnya */
  for (const a of m.tw) {
    if (a[4] || kini.units.some(u => u.den === a[3])) continue;
    const u = kini.units.find(
      u => F.includes(u.foe || 0) && !u.duel && !u.camp && tentara(u) && !U[u.type].air && Math.hypot(u.x - a[1], u.z - a[2]) <= 5
    );
    if (!u) continue;
    const f = u.foe || 0;
    /* di permainan bersama, hero yang sudah dipunyai diberikan ke yang mencarinya, lalu ke teman lain yang belum punya */
    const g = [f, a[5] || 0, ...pihak()].find(q => mates(f, q) && !purse(q).roster[a[0]]);
    a[4] = 1;
    if (g == null) continue;
    m.x++;
    datangHero(g, a[0], a[1], a[2]);
    for (const q of pihak())
      if (mates(f, q))
        tellTo(
          q,
          `${U[a[0]].n} diselamatkan dan bergabung${q === g ? ' denganmu' : ''}. Mulai malam berikutnya monsternya ${dec((MLM.bebas(m.x / pihak().length) - MLM.bebas((m.x - 1) / pihak().length)) * 100)}% lebih banyak.`,
          7
        );
  }
};

/* ===== PETI ===== */
const taruhPeti = () => {
  const m = M(),
    F = pihak();
  let n = 4 * F.length - m.peti.length;
  for (let c = 0; n > 0 && c < 120; c++) {
    const h = homeOf(F[c % F.length]);
    if (!h) continue;
    const a = Math.random() * 6.283,
      d = 18 + Math.random() * Math.min(40, 26 + 2 * m.n),
      q = freeNear(h.x + Math.cos(a) * d, h.z + Math.sin(a) * d);
    if (!q || Math.hypot(q[0] - h.x, q[1] - h.z) < 14 || m.peti.some(p => Math.hypot(p[0] - q[0], p[1] - q[1]) < 14)) continue;
    /* petaknya sendiri harus bisa diinjak, bukan hanya sebelahnya */ if (!tersambung(h.x, h.z + 3, [q[0], q[1], q[0], q[1]], 0, 0))
      continue;
    m.peti.push([q[0] + 0.5, q[1] + 0.5]);
    n--;
  }
};
/* satu item acak dari tier di T, dijatuhkan di x, z */
const barang = (T, x, z) => {
  const l = Object.keys(ITEM).filter(t => T.includes(ITEM[t].tr) && !ITEM[t].shop && !ITEM[t].tp),
    t = l[Math.floor(Math.random() * l.length)];
  lay(t, x, z);
  return t;
};
const bukaPeti = () => {
  const m = M();
  for (let i = m.peti.length; i--;) {
    const [x, z] = m.peti[i],
      u = kini.units.find(
        u => u.foe !== 1 && !u.duel && !u.jg && !u.ship && !U[u.type].air && Math.abs(u.x - x) < 1.8 && Math.abs(u.z - z) < 1.8
      );
    if (!u) continue;
    m.peti.splice(i, 1);
    const f = u.foe || 0,
      P = purse(f),
      r = Math.random(),
      n = m.n;
    const dapat = (k, v, t) => {
      P[k] += v;
      return `${v} ${t}`;
    };
    const s =
      r < 0.28
        ? dapat('gold', 70 + 12 * n, 'emas')
        : r < 0.5
          ? dapat('makan', 40 + 5 * n, 'makanan')
          : r < 0.67
            ? dapat('wood', 60 + 10 * n, 'kayu')
            : r < 0.8
              ? dapat('coal', 15 + 2 * n, 'batu bara')
              : ITEM[barang(n > 5 ? ['elite', 'epic'] : ['normal', 'elite'], x, z)].n;
    puff(x, 0.5, z, 'gold', 16, 1.4, 0.08, 4);
    say(x, 1.4, z, s, '#ffe07a');
    tellTo(f, `Peti berisi ${s}.`, 4);
    if (!f) sfx('coin', x, z);
    if (!isBot(f)) majuMisi(f, 'peti');
  }
};

/* ===== FAJAR ===== bersih = semua monster sudah kalah sebelum pagi */
const fajar = bersih => {
  const m = M(),
    w = rencana(),
    merah = w.k === 'merah';
  m.f = 's';
  m.t = S.time + MLM.siang;
  m.A = null;
  m.q = [];
  rt.jaga = false;
  for (const u of [...kini.units]) if (u.jg) (puff(u.x, 0.5, u.z, 'gold', 6, 1, 0.07, 3), vanish(u));
  for (const f of pihak()) {
    const P = purse(f),
      h = balai(f)[0],
      n = Math.round(MLM.hadiah(m.n) * (merah ? 2 : 1) * (bersih ? 1.25 : 1));
    turn(f);
    P.gold += n;
    for (const u of kini.units.filter(milik(f))) {
      if (u.type === 'worker') bangun(u);
      if (tentara(u)) u.dmg = Math.max(0, u.dmg - maxHp(u) * 0.4);
    }
    /* hero yang gugur bangkit di depan Balai */
    if (h) for (const t in P.roster) if (!heroes(f).some(u => u.type === t)) datangHero(f, t, h.x, h.z + 3);
    /* teman yang kotanya hancur mendapat modal untuk membangun lagi */
    const kawan = !h && pihak().find(g => mates(f, g) && balai(g).length);
    if (!h && kawan != null) {
      const o = balai(kawan)[0];
      P.gold = Math.max(P.gold, 500);
      P.wood = Math.max(P.wood, 300);
      if (!kini.units.some(u => milik(f)(u) && u.type === 'worker'))
        for (let i = 0; i < 3; i++) {
          const q = freeNear(o.x + i, o.z + 3);
          if (q) f ? enlist(addUnit('worker', q[0] + 0.5, q[1] + 0.5), f) : addUnit('worker', q[0] + 0.5, q[1] + 0.5);
        }
      tellTo(f, 'Fajar tiba. Kamu mendapat modal untuk membangun Balai Utama lagi.', 8);
    } else tellTo(f, `Fajar tiba. Malam ${m.n} terlewati${bersih ? ' tanpa sisa' : ''}. +${n} emas.`, 6);
    P.pilih = kartu(P);
  }
  for (const b of kini.bots)
    if (!b.out && !b.human) {
      b.gold += MLM.hadiah(m.n);
      for (const u of kini.units.filter(milik(b.foe))) if (tentara(u)) u.dmg = Math.max(0, u.dmg - maxHp(u) * 0.4);
      nanti.heroBot(b, m.n);
    }
  turn(0);
  /* pihak yang belum punya hero untuk dicari, misalnya teman yang baru bergabung, dan simpanan lama yang tawanannya baru tiga */ for (const f of pihak())
    tawan(f);
  taruhPeti();
  pagiSiang();
  nanti.fajarSekutu();
  nanti.keep?.(true);
  if (m.n >= MLM.tamat && !m.menang) {
    /* juara = kerajaan sendirian atau aliansi yang rata-rata mengalahkan monster paling banyak */
    m.menang = 1;
    m.jr = kelompok().sort((a, b) => rata(b) - rata(a))[0];
    nanti.hasilMalam(true);
  }
};
/* kerajaan yang masih berdiri, dikelompokkan menurut aliansinya */
const kelompok = () => {
    const l = semua();
    return l.filter(f => !l.some(g => g < f && mates(f, g))).map(f => l.filter(g => mates(f, g)));
  },
  rata = l => l.reduce((a, f) => a + (purse(f).kl || 0), 0) / l.length;
const kartu = P => {
  const l = Object.keys(BERKAH).filter(k => (P.berkah[k] || 0) < BERKAH[k].m),
    o = [];
  while (o.length < 3 && l.length) {
    const i = Math.floor(Math.random() * l.length),
      k = l.splice(i, 1)[0];
    /* paling banyak satu kartu yang langsung habis */
    if (BERKAH[k].kini && o.some(q => BERKAH[q].kini)) continue;
    o.push(k);
  }
  return o;
};
/* pihak f memilih berkah k */
const pilihBerkah = (f, k) => {
  const P = purse(f);
  if (!P.pilih?.includes(k)) return false;
  P.pilih = null;
  if (k === 'emas') P.gold += BERKAH.emas.v;
  else if (k === 'papan') P.wood += BERKAH.papan.v;
  else if (k === 'harta') {
    const h = balai(f)[0] || homeOf(f);
    if (h) tellTo(f, `${ITEM[barang(['elite', 'epic'], h.x, h.z + 3)].n} muncul di depan Balai.`, 6);
  } else P.berkah[k] = (P.berkah[k] || 0) + 1;
  return true;
};

/* ===== TERANG ===== tambahan serangan (%) untuk e milik pemain: di dekat Obor saat malam, dan berkurang di mana pun kalau Api Balai padam */
const OBOR = { r: 6, v: 15, gelap: -20 };
kini.terang = e => {
  const m = kini.mlm;
  if (m?.f !== 'm') return 0;
  let v = purse(e.foe).api === 0 ? OBOR.gelap : 0;
  for (const o of kini.oborL)
    if (Math.abs(o.x - e.x) <= OBOR.r && Math.abs(o.z - e.z) <= OBOR.r && mates(o.foe, e.foe)) {
      v += OBOR.v;
      break;
    }
  return v;
};
/* jebakan melukai musuh di darat yang berdiri di petaknya, tiap 0,8 detik */
const DURI = { dm: 40, cd: 0.8, rusak: 6 };
let duri: any[] = [];
const stepDuri = dt => {
  if (!duri.length) return;
  for (const b of duri) {
    if ((b.cd -= dt) > 0 || b.dead) continue;
    b.cd = 0.15;
    let n = 0;
    for (const u of kini.units)
      if (u.foe === 1 && !u.dead && !U[u.type].air && Math.abs(u.x - b.x) < 0.8 && Math.abs(u.z - b.z) < 0.8 && !u.duel) {
        u.last = b;
        u.lastT = S.time;
        wound(u, DURI.dm * (1 + berkah('duri', b.foe) / 100));
        n++;
      }
    if (!n) continue;
    b.cd = DURI.cd;
    b.kick = 1;
    puff(b.x, 0.3, b.z, 'chip', 5, 1.2, 0.06, 3);
    wound(b, DURI.rusak * n);
  }
};

/* ===== LANGKAH ===== */
let jam = 0,
  dtk = 0;
const stepMalam = dt => {
  const m = M();
  if (!m || kini.demo || guest()) return;
  stepDuri(dt);
  while (m.q.length && m.q[0][0] <= S.time) keluar(m.q.shift());
  cicilSiap();
  if ((jam -= dt) > 0) return;
  jam = 0.25;
  const badai = m.f === 'm' && rencana().k === 'badai';
  kini.oborL = badai ? [] : kini.blds.filter(b => b.type === 'obor' && b.done);
  duri = kini.blds.filter(b => b.type === 'duri' && b.done);
  const F = pihak();
  if (m.f === 's') {
    if (S.time >= m.t) senja();
    /* matahari membakar monster yang tersisa */
    for (const u of kini.units.filter(u => u.raid != null)) {
      u.dmg += maxHp(u) * (u.bos ? 0.02 : 0.05) * 0.25;
      if (Math.random() < 0.4) puff(u.x, highOf(u), u.z, 'fire', 1, 0.6, 0.08, -0.5);
      if (hpOf(u) <= 0) {
        puff(u.x, 0.6, u.z, 'soot', 10, 1.2, 0.12, 2);
        vanish(u);
      }
    }
  } else {
    if (!rt.jaga) {
      /* permainan dimuat di tengah malam */ rt.jaga = true;
      kini.jenisMalam = rencana().k;
      for (const f of semua()) panggilJaga(f);
    }
    if (!m.q.length && S.time > m.t0 + 5 && !kini.units.some(u => u.raid != null)) fajar(true);
    else if (S.time >= m.t) fajar(false);
  }
  bukaPeti();
  bebaskan();
  tandaPeta();
  if ((dtk += 0.25) < 1) return;
  dtk = 0;
  stepSiang();
  for (const f of F) {
    turn(f);
    const h = balai(f);
    /* 5 detik setelah pertempuran terakhir yang terluka pulih: gratis di dekat Balai yang apinya menyala, dan dengan makanan di mana pun */
    const P = purse(f),
      punyaku = milik(f);
    for (const u of kini.units) {
      if (!(u.dmg > 0) || !punyaku(u) || U[u.type].mach || S.time - (u.lastT ?? -9) < 5) continue;
      let v = P.api !== 0 && h.some(b => away(b, u.x, u.z) <= 9) ? 0.015 : 0;
      if (P.makan >= MAKAN.biaya) {
        v += MAKAN.pulih;
        P.makan -= MAKAN.biaya;
      }
      if (v) u.dmg = Math.max(0, u.dmg - maxHp(u) * v);
    }
    if (m.f === 'm' && purse(f).lindung)
      for (const u of kini.units.filter(milik(f))) if (u.type === 'worker' && !u.ship && u.sm !== m.n) sembunyi(u);
    istirahat(f, m, punyaku);
    nanti.stepRegu(f, m);
    nanti.stepKerja(f, m);
  }
  turn(0);
  for (const b of kini.bots) if (!b.out && !b.human && !balai(b.foe).length) tumbang(b.foe);
  nanti.stepSekutu();
  /* pemain kalah kalau Balainya habis dan tidak ada sekutu yang Balainya masih berdiri. Yang lain tetap bermain */
  const kalah = F.filter(f => !semua().some(g => mates(f, g) && balai(g).length));
  for (const f of kalah) tumbang(f);
  if (!pihak().length) m.usai = 1;
  if (kalah.includes(0)) nanti.hasilMalam(false);
  /* tidak ada lawan lagi: yang berdiri tinggal satu kerajaan atau satu aliansi, dan ada kerajaan di luar aliansi itu yang sudah tumbang */
  const sisa = semua();
  if (!m.menang && sisa.length && sisa.every(f => mates(f, sisa[0])) && Object.keys(SIDES).some(f => SIDES[f].out && !mates(+f, sisa[0]))) {
    m.menang = 2;
    m.jr = sisa;
    if (sisa.includes(0)) nanti.hasilMalam(true);
  }
};
/* pekerja yang sudah lama bekerja beristirahat sebentar di bangunan terdekat, bergantian, hanya di siang hari. Sesudahnya HP-nya penuh dan jalannya lebih cepat.
   lel = detik bekerja sejak istirahat terakhir, rh = detik selesai istirahat, sg = sampai detik ini jalannya lebih cepat */
const REHAT = { kerja: 150, lama: 9, segar: 60, jauh: 30 };
const istirahat = (f, m, punyaku) => {
  const l = kini.units.filter(u => u.type === 'worker' && punyaku(u));
  let n = 0;
  for (const u of l) {
    if (!u.rh) continue;
    if (u.task?.t !== 'sembunyi' || m.f === 'm') u.rh = 0;
    else if (u.task.st === 'go' && S.time < u.rh + 20) n++;
    else if (S.time < u.rh) n++;
    else {
      u.rh = u.lel = u.dmg = 0;
      u.sg = S.time + REHAT.segar;
      bangun(u);
    }
  }
  if (m.f === 'm' || !purse(f).lindung) return;
  const maks = Math.ceil(l.length / 8);
  for (const u of l) {
    if (u.rh || u.pin || !/^(gold|wood|tani)$/.test(u.task?.t)) continue;
    u.lel = (u.lel || 0) + 1;
    if (n >= maks || u.carry.n || u.lel < REHAT.kerja + (+u.id.slice(1) % 7) * 12) continue;
    if (!kini.blds.some(b => MUAT[b.type] && b.done && !b.duel && (b.foe || 0) === f && away(b, u.x, u.z) < REHAT.jauh)) continue;
    const s = u.sm;
    sembunyi(u);
    u.sm = s;
    if (u.task?.t !== 'sembunyi') continue;
    u.rh = S.time + REHAT.lama;
    n++;
  }
};
/* kerajaan f yang Balainya habis: kalah, sisa kotanya runtuh, dan monsternya pergi. pd = malam jatuhnya tiap kerajaan, untuk peringkat pulau */
const tumbang = f => {
  const m = M(),
    P = SIDES[f];
  P.out = true;
  P.end = S.time;
  (m.pd ??= {})[f] = m.n;
  for (const u of kini.units.filter(u => !u.duel && ((u.foe || 0) === f || u.raid === f))) {
    puff(u.x, 0.5, u.z, 'dust', 4, 1, 0.1, 2);
    vanish(u);
  }
  m.q = m.q.filter(a => a[2] !== f);
  for (const b of kini.blds.filter(b => !b.duel && (b.foe || 0) === f)) raze(b);
  for (const q of pihak()) tellTo(q, `${P.name || 'Kamu'} tumbang di malam ke-${m.n}. Tinggal ${semua().length} kerajaan di pulau ini.`, 6);
};
/* peringkat semua kerajaan di pulau: [pihak, malam yang dilewati, monster yang dikalahkan, masih berdiri] */
const peringkat = () => {
  const m = M(),
    lewat = m.f === 'm' ? m.n - 1 : m.n;
  return Object.keys(SIDES)
    .map(f => [+f, m.pd?.[f] != null ? Math.max(0, m.pd[f] - 1) : lewat, SIDES[f].kl || 0, SIDES[f].out ? 0 : 1])
    .sort((a, b) => b[3] - a[3] || b[1] - a[1] || b[2] - a[2]);
};
/* memulai mode ini di peta yang baru dimuat: hero pertama, hero yang ditawan, dan peti */
const mulaiMalam = () => {
  const m = M();
  gk = '';
  rt.jaga = false;
  jam = dtk = 0;
  for (const [k, f] of pihak().entries()) {
    const h = balai(f)[0],
      T = ['knight', 'hunter', 'sage', 'healer'];
    if (h) datangHero(f, f ? T[(T.indexOf(m.hero) + k) % 4] : m.hero, h.x - 1, h.z + 5);
  }
  for (const b of kini.bots) if (!b.out && !b.human) nanti.heroBot(b, 0);
  for (const f of pihak()) tawan(f);
  taruhPeti();
  pagiSiang();
};
/* membersihkan sisa permainan sebelumnya */
const ulangMalam = () => {
  rt.jaga = false;
  jam = dtk = 0;
  duri = [];
  kini.oborL = [];
  ingat = {};
  tdl.clear();
  gk = 'x';
  tandaPeta();
};
nanti.mulaiMalam = mulaiMalam;
nanti.ulangMalam = ulangMalam;
nanti.malamBaru = baru;
nanti.rencana = rencana;

export {
  peringkat,
  DURI,
  HARTA,
  MAKAN,
  MUAT,
  OBOR,
  arahT,
  balai,
  barang,
  baru,
  datangHero,
  fajar,
  isiPihak,
  isiT,
  isiTambang,
  milik,
  mulaiMalam,
  pihak,
  pilihBerkah,
  rencana,
  sembunyi,
  semua,
  senja,
  simpanPihak,
  stepMalam,
  tandaPeta,
  tentara,
  ulangMalam
};
