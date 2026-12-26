/* Pembagian tugas pekerja di mode Bertahan Malam. Tiap pekerja punya satu tugas (u.pr): g = penambang emas, w = penebang, c = penambang batu bara, s = petani, b = tukang bangun.
   Jumlahnya dihitung sendiri (oto), atau diatur pemain lewat tombol kurang dan tambah (P.kerja). Yang menganggur selalu diberi pekerjaan.
   u.pin: 1 = diperintah langsung oleh pemain, jadi tidak dipindahkan sampai pekerjaannya habis. 2 = disuruh berhenti, jadi diam sampai diperintah lagi */
import { kini, nanti } from '../inti/kini';
import { U } from '../data/unit';
import { S, purse } from '../inti/kerajaan';
import { box, mid, tersambung } from '../peta/jalur';
import { crewCap, crewUsed, depot, nextTree, tellTo } from './sumberdaya';
import { build, fix, gold, hurtBy, jobOf, lahan, leave, tani, toDrop, wood } from './unit';
import { away } from '../tempur/serangan';
import { POS, gapTo, hallR } from './bangunan';

const TUGAS: Record<string, any> = {
    g: { n: 'Penambang emas', s: 'menambang emas', i: 'mine' },
    w: { n: 'Penebang kayu', s: 'menebang pohon', i: 'oak' },
    s: { n: 'Petani dan nelayan', s: 'menggarap Sawah dan memancing di Dermaga', i: 'sawah' },
    c: { n: 'Penambang batu bara', s: 'menambang batu bara', i: 'mineC' },
    b: { n: 'Tukang bangun', s: 'membangun dan memperbaiki, menebang selama tidak ada bangunan', i: 'smith' }
  },
  PR = Object.keys(TUGAS),
  /* pekerja di satu tambang. Yang keenam hanya mengantre di mulutnya */ PENUH = 5,
  /* petani di satu Sawah dan nelayan di satu Dermaga */ PANGAN = { sawah: 2, dermaga: 3 };
const punya = (f, t) => kini.blds.filter(b => b.type === t && b.done && !b.duel && (b.foe || 0) === f);
const pangan = f => [...punya(f, 'sawah'), ...punya(f, 'dermaga')];
/* tambang jenis j yang punya tempat setor milik pihak f di dekatnya */
const tambang = (f, j = 'gold') => {
  const H = punya(f, 'hall'),
    P = punya(f, 'pos');
  return kini.mines.filter(
    m =>
      m.gold > 0 &&
      (m.kind || 'gold') === j &&
      (P.some(b => gapTo(m, b.i, b.j, b.s) <= POS.jauh) || H.some(b => gapTo(m, b.i, b.j, b.s) <= hallR()))
  );
};
const kru = (f = 0) => kini.units.filter(u => u.type === 'worker' && (u.foe || 0) === f && !u.duel && !u.ship && !u.dead);
/* pembagian yang disarankan untuk N pekerja pihak f */
const saran = (f, N) => {
  const P = purse(f),
    G = tambang(f).length,
    C = tambang(f, 'coal').length,
    L = punya(f, 'sawah').length + PANGAN.dermaga * punya(f, 'dermaga').length,
    T: Record<string, number> = { g: 0, w: 0, s: 0, c: 0, b: 0 };
  /* kayu yang menumpuk membuat penebang pindah ke emas, dan kembali begitu kayunya menipis */
  if (P.wood > 700) P.kb = 1;
  else if (P.wood < 300) P.kb = 0;
  /* begitu juga batu bara */ if (P.coal > 220) P.kc = 1;
  else if (P.coal < 90) P.kc = 0;
  /* dan makanan */ if (P.makan > 400) P.km = 1;
  else if (P.makan < 150) P.km = 0;
  T.b = N < 5 ? 0 : N < 12 ? 1 : N < 24 ? 2 : 3;
  T.c = C && !P.kc ? (N < 10 ? 1 : N < 18 ? 2 : 3) : 0;
  /* banyaknya Sawah tidak boleh menghabiskan penambang: petani paling banyak seperlima pekerja, dan lebih sedikit lagi selama ada tambang yang belum penuh */
  T.s = P.km ? 0 : Math.min(L, Math.max(1, Math.round(N * (G > 1 ? 0.15 : 0.2))), Math.max(0, N - T.b - T.c - 2));
  const r = Math.max(0, N - T.b - T.c - T.s);
  /* tambang diisi sampai penuh, dengan sisa penebang secukupnya */
  T.g = G ? Math.min(PENUH * G, Math.max(1, r - (P.kb ? Math.max(1, Math.round(r * 0.1)) : Math.max(2, Math.round(r * 0.32))))) : 0;
  T.w = Math.max(0, r - T.g);
  if (T.g + T.w + T.s + T.c + T.b > N) T.c = Math.max(0, T.c - 1);
  return T;
};
/* penambang yang masih muat di semua tambang jenis tugas k ('g' atau 'c'). Tugas lain tidak dibatasi */
const muatT = (f, k) => (k === 'g' || k === 'c' ? PENUH * tambang(f, k === 'g' ? 'gold' : 'coal').length : 1e9);
/* angka yang diatur sendiri mengikuti tambangnya: tambang emas baru langsung mendapat sampai lima penambang dari tugas yang paling ramai, dan tambang yang habis melepas penambangnya ke hutan. P.tbn = jumlah tambang emas yang sudah dihitung */
const ikutTambang = f => {
  const P = purse(f),
    K = P.kerja,
    G = tambang(f).length;
  if (P.oto !== 0 || !K) return;
  P.tbn ||= Math.min(G, Math.max(1, Math.ceil((K.g || 0) / PENUH)));
  if (G === P.tbn) return;
  if (G < P.tbn) {
    const v = Math.max(0, K.g - PENUH * G);
    K.g -= v;
    K.w += v;
  } else {
    let n = Math.min(PENUH * G - K.g, PENUH * (G - P.tbn)),
      v = 0;
    while (n-- > 0) {
      const k = PR.filter(q => q !== 'g').reduce((a, b) => (K[b] > K[a] ? b : a), 'w');
      if (K[k] < 3) break;
      K[k]--;
      K.g++;
      v++;
    }
    if (v) tellTo(f, `Tambang emas baru: ${v} pekerja pindah ke sana.`, 5);
  }
  P.tbn = G;
};
/* angka yang dipilih pemain, disesuaikan dengan jumlah pekerja yang ada: kelebihannya menjadi penambang, kekurangannya diambil dari tugas terbanyak. Yang tidak muat di tambang menebang pohon */
const target = (f, N) => {
  const P = purse(f);
  if (P.oto !== 0 || !P.kerja) return saran(f, N);
  const T = { ...P.kerja };
  let n = PR.reduce((a, k) => a + (T[k] = Math.max(0, T[k] | 0)), 0);
  if (n < N) T[tambang(f).length ? 'g' : 'w'] += N - n;
  while (n > N) {
    T[PR.reduce((a, k) => (T[k] > T[a] ? k : a), 'g')]--;
    n--;
  }
  for (const k of ['g', 'c']) {
    const v = Math.max(0, T[k] - muatT(f, k));
    T[k] -= v;
    T.w += v;
  }
  return T;
};
const hitung = l => {
  const c: Record<string, number> = { g: 0, w: 0, s: 0, c: 0, b: 0 };
  for (const u of l) if (u.pr) c[u.pr]++;
  return c;
};
/* tugas yang sesuai dengan pekerjaan k */
const jenis = k =>
  k?.t === 'gold'
    ? k.mine.kind === 'coal'
      ? 'c'
      : 'g'
    : k?.t === 'wood'
      ? 'w'
      : k?.t === 'tani'
        ? 's'
        : k?.t === 'build' || k?.t === 'fix'
          ? 'b'
          : '';
/* dipanggil setelah pemain memerintah pekerja langsung */
const tandai = (us, henti?) => {
  if (!kini.mlm) return;
  for (const u of us) {
    if (u.type !== 'worker') {
      u.tg = null;
      continue;
    }
    const t = jenis(jobOf(u));
    u.pin = henti ? 2 : 1;
    if (t && t !== 'b') u.pr = t;
  }
};
nanti.tandai = tandai;

/* jumlah pekerja di tiap tambang, sawah, dan bangunan yang sedang dibangun, dihitung sekali jalan */
const isian = () => {
  const M = new Map<any, number>();
  for (const u of kini.units) {
    const k = u.rh ? u.was : jobOf(u),
      o = k?.t === 'gold' ? k.mine : k?.t === 'tani' || k?.t === 'build' ? k.b : null;
    if (o) M.set(o, (M.get(o) || 0) + 1);
  }
  return M;
};
const setor = (u, k) => {
  /* muatan jenis lain disetor dulu */ if (!u.carry.n || u.carry.k === k || !depot(u, u.carry.k)) return false;
  return true;
};
/* tambang jenis j yang paling sepi dan bisa dicapai u, lalu yang terdekat: [isinya, jaraknya, tambangnya] */
const tambangSepi = (u, f, j, M) =>
  tambang(f, j)
    .filter(m => tersambung(u.x, u.z, box(m), 1, f))
    .map(m => [M.get(m) || 0, Math.hypot(mid(m)[0] - u.x, mid(m)[1] - u.z), m] as [number, number, any])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])[0];
/* yang diperintah pemain tetap ke tambang walaupun semuanya penuh */
const keTambang = (u, f, j) => {
  const [n, , m] = tambangSepi(u, f, j, isian()) || [];
  if (!m || (n >= PENUH && u.pin !== 1)) return false;
  if (setor(u, j)) {
    leave(u);
    u.task = { t: 'gold', mine: m, st: 'go' };
    toDrop(u);
  } else gold(u, m);
  return true;
};
const keHutan = (u, f) => {
  const g = depot(u, 'wood'),
    /* yang jauh dari kota mulai dari pohon di dekat tempat setor */ d = g ? away(g, u.x, u.z) : 0,
    t = d > 25 ? nextTree(g.x, g.z + g.s / 2 + 1, f) : nextTree(u.x, u.z, f);
  if (!t) return false;
  if (setor(u, 'wood')) {
    leave(u);
    u.task = { t: 'wood', tree: t, st: 'go' };
    toDrop(u);
  } else wood(u, t);
  return true;
};
const keSawah = (u, f) => {
  const M = isian(),
    l = pangan(f)
      .map(b => [(M.get(b) || 0) / PANGAN[b.type], b] as [number, any])
      .filter(a => a[0] < 1)
      .sort((a, b) => a[0] - b[0] || away(a[1], u.x, u.z) - away(b[1], u.x, u.z));
  if (!l.length) return false;
  tani(u, l[0][1]);
  return true;
};
/* bangunan yang belum jadi, lalu yang rusak, lalu lahan yang sedang dibuka */
const keBangunan = (u, f) => {
  const M = isian();
  let o = null,
    m = 1e9;
  for (const b of kini.blds) {
    if (b.done || b.rel || b.duel || (b.foe || 0) !== f) continue;
    const n = M.get(b) || 0,
      d = away(b, u.x, u.z) + 30 * n;
    if (n < (b.pg || b.kc ? 1 : 3) && d < m) {
      m = d;
      o = b;
    }
  }
  if (o) {
    build(u, o);
    return true;
  }
  const r = hurtBy(u);
  if (!r) return false;
  fix(u, r);
  u.task.all = 1;
  return true;
};
const beri = (u, f) => {
  const k = u.pr;
  if (k === 'b') return keBangunan(u, f) || keHutan(u, f) || keTambang(u, f, 'gold');
  if (k === 's') return keSawah(u, f) || keHutan(u, f);
  if (k === 'c') return keTambang(u, f, 'coal') || keHutan(u, f);
  if (k === 'g') return keTambang(u, f, 'gold') || keHutan(u, f);
  return keHutan(u, f) || keTambang(u, f, 'gold');
};
/* satu penambang per detik pindah dari tambang yang ramai ke yang lebih sepi, jadi tambang yang baru dibuka langsung terisi rata.
   Yang disuruh pemain ke tambang tertentu dibiarkan di sana, kecuali tambangnya kelebihan orang. bagi = tugasnya dari pemain, tetapi tambangnya dipilihkan */
const ratakan = (f, l) => {
  const M = isian();
  for (const j of ['gold', 'coal']) {
    const T = tambang(f, j);
    if (T.length < 2) continue;
    for (const m of T.sort((a, b) => (M.get(b) || 0) - (M.get(a) || 0))) {
      const n = M.get(m) || 0;
      if (n < 2) break;
      const u = l.find(u => {
        const k = u.task;
        return k?.t === 'gold' && k.mine === m && !u.hid && k.st !== 'ret' && !u.carry.n && (!u.pin || k.bagi || n > PENUH);
      });
      if (!u) continue;
      const [q, , o] = tambangSepi(u, f, j, M) || [];
      if (!o || n - q < 2) continue;
      const { bagi } = u.task;
      gold(u, o);
      u.task.bagi = bagi;
      return;
    }
  }
};
/* sekali tiap detik untuk pihak f */
const stepKerja = (f, m) => {
  const P = purse(f);
  if (m.f === 'm' && P.lindung) return;
  ikutTambang(f);
  const l = kru(f),
    T = target(f, l.length);
  let c = hitung(l);
  for (const u of l) {
    if (u.pin === 1 && !u.task) u.pin = 0;
    if (!u.pr) {
      u.pr = PR.reduce((a, k) => (T[k] - c[k] > T[a] - c[a] ? k : a), 'g');
      c[u.pr]++;
    }
  }
  /* satu pekerja per detik pindah dari tugas yang kelebihan ke yang kekurangan */
  c = hitung(l);
  const lebih = PR.filter(k => c[k] > T[k]).sort((a, b) => c[b] - T[b] - c[a] + T[a]),
    kurang = PR.filter(k => c[k] < T[k]).sort((a, b) => T[b] - c[b] - T[a] + c[a])[0];
  if (kurang)
    for (const k of lebih) {
      const u = l
        .filter(u => u.pr === k && !u.pin && !/^(build|fix)$/.test(jobOf(u)?.t) && !u.task?.lh && !u.hid)
        .sort((a, b) => +!!a.task - +!!b.task || a.carry.n - b.carry.n)[0];
      if (!u) continue;
      u.pr = kurang;
      beri(u, f);
      break;
    }
  let n = 0;
  for (const u of l) {
    if (u.pin) continue;
    const t = jobOf(u)?.t;
    if (!u.task) {
      if (n++ < 6) beri(u, f);
    } else if (u.task.lh || u.task.st === 'in' || n >= 6) continue;
    else if (u.pr === 'b' && (t === 'wood' || t === 'gold')) (n++, keBangunan(u, f));
    /* tugasnya tadi penuh atau belum ada tempatnya, jadi ia menebang dulu. Begitu ada tempat, ia pindah */ else if (t === 'wood')
      u.pr === 'g' ? (n++, keTambang(u, f, 'gold')) : u.pr === 'c' ? (n++, keTambang(u, f, 'coal')) : u.pr === 's' && (n++, keSawah(u, f));
  }
  ratakan(f, l);
  /* bangunan yang ditinggal tukangnya, misalnya karena gugur, waktu tidak ada yang bertugas sebagai tukang: satu pekerja terdekat meneruskannya. tkT = kapan boleh menyuruh lagi */
  if (!l.some(u => u.pr === 'b' || jobOf(u)?.t === 'build')) {
    const b = kini.blds.find(b => !b.done && !b.rel && !b.duel && (b.foe || 0) === f && !(b.tkT > S.time)),
      u = b && pilihKru(30, b.x, b.z, f).find(u => !u.pin);
    if (b) b.tkT = S.time + 8;
    if (u) build(u, b);
  }
  /* melatih pekerja sampai jumlah yang diminta (P.mau), kalau emasnya cukup */
  const h = punya(f, 'hall').sort((a, b) => a.q.length - b.q.length)[0];
  if (h && P.mau && !h.q.length && h.up == null && crewUsed(f) < Math.min(P.mau, crewCap(f)) && P.gold >= U.worker.g + 60) {
    P.gold -= U.worker.g;
    h.q.push({ type: 'worker', t: 0 });
  }
};
nanti.stepKerja = stepKerja;
/* pemain memberi tugas k ke pekerja us */
nanti.beriTugas = (us, k) => {
  if (!TUGAS[k]) return;
  for (const u of us) {
    if (u.type !== 'worker' || u.task?.t === 'sembunyi') continue;
    u.pr = k;
    u.pin = 1;
    u.todo = [];
    if (!beri(u, u.foe || 0)) u.pin = 0;
    else if (u.task?.t === 'gold') u.task.bagi = 1;
  }
};
/* tombol di daftar pekerja: k = tugas, d = +1 atau -1 */
const geser = (f, k, d) => {
  const P = purse(f),
    N = kru(f).length,
    T = target(f, N);
  if (!(k in T) || T[k] + d < 0 || (d > 0 && T[k] >= Math.min(N, muatT(f, k)))) return;
  const lain = PR.filter(q => q !== k);
  /* menambah mengambil dari tugas terbanyak, mengurangi memberikannya ke penebang atau penambang */
  const q = d > 0 ? lain.reduce((a, b) => (T[b] > T[a] ? b : a)) : k !== 'w' ? 'w' : T.g < muatT(f, 'g') ? 'g' : 'b';
  if (d > 0 && !T[q]) return;
  T[k] += d;
  T[q] -= d;
  P.kerja = T;
  P.oto = 0;
  P.tbn = tambang(f).length;
};
/* membuka lahan di x, z dengan pekerja us */
const bukaLahan = (us, x, z) => {
  const L = { x, z, r: LR };
  let n = 0;
  for (const u of us) {
    u.pin = 1;
    if (lahan(u, L)) n++;
    else u.pin = 0;
  }
  return n;
};
const LR = 4.5;
/* yang dipilih untuk pekerjaan mendadak di x, z: tukang bangun dulu, lalu yang terdekat */
const pilihKru = (n, x, z, f = 0) => {
  const l = kru(f).filter(u => !u.hid),
    w = l.filter(u => jobOf(u)?.t !== 'build'),
    /* tukang bangun yang dekat didahulukan daripada penambang yang sedikit lebih dekat */ d = u =>
      Math.hypot(u.x - x, u.z - z) - (u.pr === 'b' ? 25 : 0);
  return (w.length ? w : l).sort((a, b) => d(a) - d(b)).slice(0, n);
};
nanti.pilihKru = pilihKru;
nanti.bukaLahan = bukaLahan;
nanti.LR = LR;

export { LR, PENUH, PR, TUGAS, bukaLahan, geser, hitung, kru, muatT, pangan, pilihKru, punya, saran, stepKerja, tambang, tandai, target };
