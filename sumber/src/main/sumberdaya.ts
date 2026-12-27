/* Emas, kayu, dan populasi. */
import { kini, nanti } from '../inti/kini';
import { HL, homePop } from '../data/bangunan';
import { U } from '../data/unit';
import { MLM } from '../data/malam';
import { S, owner, popMax, purse, sideN, tune } from '../inti/kerajaan';
import { clamp, free, idx, inn } from '../peta/peta';
import { DIR, N2, mid } from '../peta/jalur';

/* ===== SUMBER DAYA ===== */
const left = t => Math.max(0, tune.treeWood - t.cut);
/* larik tetap untuk nearTree, dipakai ulang. Petak n sudah terjangkau kalau dekatV[n] === dekatNo */
const dekatV = new Uint32Array(N2),
  dekatD = new Int32Array(N2),
  dekatQ = new Int32Array(N2);
let dekatNo = 0;
const nearTree = (x, z, max = 40) => {
  const cnt = new Map(),
    N = kini.N,
    q = dekatQ,
    no = ++dekatNo;
  for (const u of kini.units) if (u.task?.t === 'wood' && u.task.tree) cnt.set(u.task.tree, (cnt.get(u.task.tree) || 0) + 1);
  const s = idx(clamp(Math.floor(x), 0, N - 1), clamp(Math.floor(z), 0, N - 1));
  let fb = null,
    fd = 0,
    k = 1;
  q[0] = s;
  dekatV[s] = no;
  dekatD[s] = 0;
  for (let h = 0; h < k; h++) {
    const n = q[h],
      i = n % N,
      j = (n - i) / N,
      e = dekatD[n];
    if (e > max || (fb && e > fd + 4)) break;
    for (const [a, b] of DIR) {
      const X = i + a,
        Y = j + b;
      if (!inn(X, Y)) continue;
      const m = idx(X, Y),
        o = kini.occ[m];
      if (o?.k === 'tree') {
        const w = cnt.get(o) || 0;
        if (!w) return o;
        if (!fb && w < 3) {
          fb = o;
          fd = e;
        }
      } else if (!(a && b) && dekatV[m] !== no && free(X, Y)) {
        dekatV[m] = no;
        dekatD[m] = e + 1;
        q[k++] = m;
      }
    }
  }
  return fb;
};
const nearest = (u, l) => {
  let b = null,
    m = 1e9;
  for (const e of l) {
    const [x, z] = mid(e),
      d = Math.hypot(x - u.x, z - u.z);
    if (d < m) {
      m = d;
      b = e;
    }
  }
  return b;
};
/* lewat = tempat setor yang jalannya sudah terbukti tertutup */
const depot = (u, k, lewat = []) =>
  nearest(
    u,
    kini.blds.filter(
      b =>
        b.done &&
        owner(b, u) &&
        !b.duel &&
        !lewat.includes(b) &&
        (b.type === 'hall' || b.type === 'pos' || (k === 'wood' && b.type === 'mill'))
    )
  );
/* free: 2 = contoh hero dari tabel Data, tidak memakan populasi dan tidak dihitung sebagai hero terpilih */
const popOf = u => (u.free === 2 || u.foe === 1 || u.camp || u.jg || (kini.mlm && U[u.type].hero) ? 0 : U[u.type].pop);
/* Sebaran = jarak jalan kaki dari beberapa petak ke sekitarnya (5 = satu petak lurus, 7 = serong). d[n] berlaku kalau v[n] === no, dan sudah pasti kalau s[n] === no. urut = petak menurut urutan pertama terjangkau, q = antrean menurut jaraknya, c dan h = sampai mana antreannya diperiksa.
   Lariknya dipakai ulang. Dulu memakai Map yang dibuat baru tiap kali, dan satu pencarian pohon bisa makan 20 sampai 80 ms */
const buatSebaran = () => ({
  d: new Int32Array(N2),
  v: new Uint32Array(N2),
  s: new Uint32Array(N2),
  no: 0,
  urut: [] as number[],
  q: [] as number[][],
  c: 0,
  h: 0
});
type Sebaran = ReturnType<typeof buatSebaran>;
const tambah = (o: Sebaran, n: number, c: number) => {
  if (o.v[n] === o.no) {
    if (o.d[n] <= c) return;
  } else {
    o.v[n] = o.no;
    o.urut.push(n);
  }
  o.d[n] = c;
  (o.q[c] ??= []).push(n);
};
const mulaiSebar = (o: Sebaran, l: number[]) => {
  o.no++;
  o.urut.length = o.c = o.h = 0;
  for (const q of o.q) if (q) q.length = 0;
  for (const n of l) tambah(o, n, 0);
};
/* melanjutkan sebaran o paling jauh max petak. mau = berhenti begitu semua petak di sebaran itu sudah pasti jaraknya, dan bisa dilanjutkan lagi nanti */
const sebar = (o: Sebaran, max: number, mau?: Sebaran) => {
  const N = kini.N,
    dry = kini.dry,
    occ = kini.occ,
    batas = max * 5,
    bisa = n => dry[n] === 1 && !occ[n];
  let sisa = 0;
  if (mau) {
    for (const n of mau.urut) if (o.s[n] !== o.no && bisa(n)) sisa++;
    if (!sisa) return;
  }
  for (; o.c < o.q.length; o.c++, o.h = 0) {
    const c = o.c,
      Q = o.q[c];
    if (!Q) continue;
    while (o.h < Q.length) {
      const n = Q[o.h++];
      if (o.d[n] !== c || o.s[n] === o.no) continue;
      o.s[n] = o.no;
      const i = n % N,
        e = i + 1 < N && bisa(n + 1),
        w = i > 0 && bisa(n - 1),
        s = n + N < N * N && bisa(n + N),
        u = n >= N && bisa(n - N);
      /* urutannya sama dengan DIR */
      if (c + 5 <= batas) {
        if (e) tambah(o, n + 1, c + 5);
        if (w) tambah(o, n - 1, c + 5);
        if (s) tambah(o, n + N, c + 5);
        if (u) tambah(o, n - N, c + 5);
      }
      if (c + 7 <= batas) {
        if (e && s && bisa(n + N + 1)) tambah(o, n + N + 1, c + 7);
        if (e && u && bisa(n - N + 1)) tambah(o, n - N + 1, c + 7);
        if (w && s && bisa(n + N - 1)) tambah(o, n + N - 1, c + 7);
        if (w && u && bisa(n - N - 1)) tambah(o, n - N - 1, c + 7);
      }
      if (mau && mau.v[n] === mau.no && !--sisa) return;
    }
  }
};
/* nextTree = pohon berikutnya setelah pohon di (x,z) habis: dipilih di antara pohon dalam 8 petak dari sana, yang paling dekat ke tempat setor lebih diutamakan karena jalan itu ditempuh berkali-kali. Pohon yang sudah ditebang pekerja lain dianggap 6 petak lebih jauh. Kalau tidak ada, cari yang terdekat (nearTree) */
/* farT = sebaran dari tempat setor b pada detik t */
const farT = { t: -1, b: null },
  sekitar = buatSebaran(),
  rumah = buatSebaran();
const nextTree: (...a: any[]) => any = (x, z, foe?) => {
  const b = depot({ x, z, foe }, 'wood');
  if (!b) return nearTree(x, z);
  const cnt = new Map();
  for (const u of kini.units) if (u.task?.t === 'wood' && u.task.tree) cnt.set(u.task.tree, (cnt.get(u.task.tree) || 0) + 1);
  mulaiSebar(sekitar, [idx(clamp(Math.floor(x), 0, kini.N - 1), clamp(Math.floor(z), 0, kini.N - 1))]);
  sebar(sekitar, 8);
  /* banyak pekerja yang mencari pohon pada saat yang sama memakai satu hitungan jarak ke tempat setor */
  if (farT.t !== S.time || farT.b !== b) {
    farT.t = S.time;
    farT.b = b;
    const l = [];
    for (let j = b.j - 1; j <= b.j + b.s; j++) for (let i = b.i - 1; i <= b.i + b.s; i++) if (free(i, j)) l.push(idx(i, j));
    mulaiSebar(rumah, l);
  }
  sebar(rumah, 120, sekitar);
  let t = null,
    m = 1e9;
  for (const n of sekitar.urut) {
    if (rumah.v[n] !== rumah.no) continue;
    const c = sekitar.d[n],
      h = rumah.d[n],
      i = n % kini.N,
      j = (n - i) / kini.N;
    for (const [a, b] of DIR) {
      const o = inn(i + a, j + b) ? kini.occ[idx(i + a, j + b)] : null;
      if (o?.k !== 'tree') continue;
      const w = cnt.get(o) || 0,
        s = c + 2 * h + w * 30 + (a && b ? 0.4 : 0);
      if (w < 3 && s < m) {
        m = s;
        t = o;
      }
    }
  }
  /* pohon terdekat sudah penuh (3 pekerja per pohon): cari yang lebih jauh */ return t || nearTree(x, z) || nearTree(x, z, 110);
};
/* f = pihak, tanpa f berarti pemain. Begitu juga di fungsi lain yang punya f */
const popUsed = (f = 0) =>
  kini.units.reduce((a, u) => ((u.foe || 0) === f ? a + popOf(u) : a), 0) +
  kini.blds.reduce((a, b) => (b.q.length && (b.foe || 0) === f ? a + b.q.reduce((s, q) => s + U[q.type].pop, 0) : a), 0);
const popCap = (f = 0) =>
  Math.min(
    popMax(f),
    kini.blds.reduce(
      (a, b) => a + (b.done && (b.foe || 0) === f ? (b.type === 'hall' ? HL[b.lv].cap : b.type === 'house' ? homePop(b.lv) : 0) : 0),
      0
    )
  );
/* pekerja punya hitungan sendiri. Yang sedang dilatih dan yang sedang menjadi Rakyat Bersatu ikut dihitung */
const crewUsed = (f = 0) =>
    kini.units.reduce((a, u) => (U[u.type].crew && (u.foe || 0) === f && !u.duel ? a + 1 : a), 0) +
    kini.blds.reduce((a, b) => (b.q.length && (b.foe || 0) === f ? a + b.q.filter(q => U[q.type].crew).length : a), 0),
  crewCap = (f = 0) => (kini.mlm ? MLM.kru[nanti.hallLv(f)] : HL[nanti.hallLv(f)]?.men) || 0;
/* hush = sedang menjalankan bot, jadi pesannya tidak ditampilkan. turn = memulai giliran pihak f. tellTo = pesan untuk pihak f, sampai di giliran siapa pun, dan miliknya disebut tanpa nama. Untuk bot pesannya hilang. tell = pesan untuk pemilik e */
kini.hush = false;
const turn = f => {
    kini.voice = f > 1 && purse(f).human ? f : 0;
    kini.hush = f > 1 && !kini.voice;
  },
  tellTo = (f = 0, m, s) => {
    if (f && !purse(f).human) return;
    const h = kini.hush,
      v = kini.voice;
    kini.hush = false;
    kini.voice = f;
    nanti.toast(m.split(` (${sideN(f)})`).join(''), s);
    kini.hush = h;
    kini.voice = v;
  },
  tell = (e, m, s?) => tellTo(e?.foe === 1 ? 0 : e?.foe, m, s);

export { crewCap, crewUsed, depot, farT, left, nearTree, nearest, nextTree, popCap, popUsed, tell, tellTo, turn };
