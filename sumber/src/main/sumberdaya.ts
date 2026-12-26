/* Emas, kayu, dan populasi. */
import { kini, nanti } from '../inti/kini';
import { HL, homePop } from '../data/bangunan';
import { U } from '../data/unit';
import { MLM } from '../data/malam';
import { S, owner, popMax, purse, sideN, tune } from '../inti/kerajaan';
import { clamp, free, idx, inn } from '../peta/peta';
import { DIR, mid } from '../peta/jalur';

/* ===== SUMBER DAYA ===== */
const left = t => Math.max(0, tune.treeWood - t.cut);
const nearTree = (x, z, max = 40) => {
  const cnt = new Map();
  for (const u of kini.units) if (u.task?.t === 'wood' && u.task.tree) cnt.set(u.task.tree, (cnt.get(u.task.tree) || 0) + 1);
  const s = idx(clamp(Math.floor(x), 0, kini.N - 1), clamp(Math.floor(z), 0, kini.N - 1)),
    q = [s],
    d = new Map([[s, 0]]);
  let fb = null,
    fd = 0;
  for (let h = 0; h < q.length; h++) {
    const n = q[h],
      i = n % kini.N,
      j = (n - i) / kini.N,
      e = d.get(n);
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
      } else if (!(a && b) && !d.has(m) && free(X, Y)) {
        d.set(m, e + 1);
        q.push(m);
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
/* spread = jarak jalan kaki dari petak-petak l ke sekitarnya (5 = satu petak lurus, 7 = serong), paling jauh max petak, berhenti begitu semua petak di want sudah terjangkau.
   nextTree = pohon berikutnya setelah pohon di (x,z) habis: dipilih di antara pohon dalam 8 petak dari sana, yang paling dekat ke tempat setor lebih diutamakan karena jalan itu ditempuh berkali-kali. Pohon yang sudah ditebang pekerja lain dianggap 6 petak lebih jauh. Kalau tidak ada, cari yang terdekat (nearTree) */
const spread = (l, max, want?) => {
  const d = new Map(),
    q = [],
    add = (n, c) => {
      if (c <= max * 5 && !(d.get(n) <= c)) {
        d.set(n, c);
        (q[c] ??= []).push(n);
      }
    };
  let k = want?.size;
  for (const n of l) add(n, 0);
  for (let c = 0; c < q.length; c++)
    for (const n of q[c] || []) {
      if (d.get(n) !== c) continue;
      if (want?.has(n) && !--k) return d;
      const i = n % kini.N,
        j = (n - i) / kini.N;
      for (const [a, b] of DIR)
        if (free(i + a, j + b) && !(a && b && (!free(i + a, j) || !free(i, j + b)))) add(idx(i + a, j + b), c + (a && b ? 7 : 5));
    }
  return d;
};
const farT = { t: -1, b: null, d: null };
const nextTree: (...a: any[]) => any = (x, z, foe?) => {
  const b = depot({ x, z, foe }, 'wood');
  if (!b) return nearTree(x, z);
  const l = [],
    cnt = new Map();
  for (let j = b.j - 1; j <= b.j + b.s; j++) for (let i = b.i - 1; i <= b.i + b.s; i++) if (free(i, j)) l.push(idx(i, j));
  for (const u of kini.units) if (u.task?.t === 'wood' && u.task.tree) cnt.set(u.task.tree, (cnt.get(u.task.tree) || 0) + 1);
  /* banyak pekerja yang mencari pohon pada saat yang sama memakai satu hitungan jarak ke tempat setor */
  const near = spread([idx(clamp(Math.floor(x), 0, kini.N - 1), clamp(Math.floor(z), 0, kini.N - 1))], 8);
  if (farT.t === S.time && farT.b === b) farT.d ??= spread(l, 120);
  else {
    farT.t = S.time;
    farT.b = b;
    farT.d = null;
  }
  const home = farT.d || spread(l, 120, near);
  let t = null,
    m = 1e9;
  for (const [n, c] of near) {
    const h = home.get(n),
      i = n % kini.N,
      j = (n - i) / kini.N;
    if (h == null) continue;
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
