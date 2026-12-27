/* Pencarian jalur (A*). */
import { kini, nanti } from '../inti/kini';
import { U } from '../data/unit';
import { S, mates } from '../inti/kerajaan';
import { MAPS, clamp, free, idx } from './peta';

/* ===== PENCARIAN JALUR (A*) ===== */
const N2 = Math.max(...Object.values(MAPS).map(m => m.N)) ** 2,
  gS = new Float32Array(N2),
  from = new Int32Array(N2),
  seen = new Uint32Array(N2),
  shut = new Uint32Array(N2);
let stamp = 0;
kini.reach1 = 1e9; /* reach1 = batas petak yang diperiksa satu pencarian */
const DIR = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.414],
  [1, -1, 1.414],
  [-1, 1, 1.414],
  [-1, -1, 1.414]
];
/* sisi = pihak yang sedang dicarikan jalan: gerbang yang sudah jadi milik sendiri atau sekutu bisa dilewati. -1 = semua gerbang tertutup, -2 = semua tembok dan gerbang dianggap terbuka (untuk mencari tembok mana yang menghalangi). Tembok yang belum jadi masih bisa dilewati siapa saja, jadi tidak ada yang terkurung sebelum temboknya berdiri.
   lewat = petak nomor n bisa dilewati, muat = badan unit muat berdiri di titik x, z tanpa masuk ke bangunan atau pohon */
let sisi = -1;
const untuk = (f, fn) => {
    const s = sisi;
    sisi = f;
    try {
      return fn();
    } finally {
      sisi = s;
    }
  },
  lewat = n => {
    if (kini.dry[n] !== 1) return false;
    const o = kini.occ[n];
    return !o || o.inj || (o.pg && (!o.done || sisi === -2 || (o.type === 'gate' && sisi >= 0 && mates(o.foe || 0, sisi))));
  },
  BD = 0.27,
  muat = (x, z) => {
    const a = Math.floor(x - BD),
      b = Math.floor(x + BD),
      c = Math.floor(z - BD),
      d = Math.floor(z + BD),
      N = kini.N;
    if (a < 0 || c < 0 || b >= N || d >= N || !lewat(c * N + a)) return false;
    return (b === a || lewat(c * N + b)) && (d === c || (lewat(d * N + a) && (b === a || lewat(d * N + b))));
  };
/* hN, hK = antrean petak yang akan diperiksa beserta nilainya, dipakai ulang di setiap pencarian */
const HC = 1 << 18,
  hN = new Int32Array(HC),
  hK = new Float64Array(HC);
let L = 0;
const push = (n, k) => {
    if (L >= HC) return;
    let i = L++;
    while (i) {
      const p = (i - 1) >> 1;
      if (hK[p] <= k) break;
      hN[i] = hN[p];
      hK[i] = hK[p];
      i = p;
    }
    hN[i] = n;
    hK[i] = k;
  },
  pop = () => {
    const o = hN[0];
    if (--L) {
      const n = hN[L],
        k = hK[L];
      let i = 0;
      for (;;) {
        let q = 2 * i + 1;
        if (q >= L) break;
        if (q + 1 < L && hK[q + 1] < hK[q]) q++;
        if (hK[q] >= k) break;
        hN[i] = hN[q];
        hK[i] = hK[q];
        i = q;
      }
      hN[i] = n;
      hK[i] = k;
    }
    return o;
  };
/* true = tujuannya pasti tidak terjangkau dari petak s, walaupun semua tembok dianggap terbuka. Ditelusuri dari tujuannya, jadi kantong kecil di antara pohon langsung ketahuan tanpa menyisir seluruh peta.
   Kantong yang lebih luas dari KANTONG petak dianggap terjangkau, dan pencarian biasa yang memutuskan */
const KANTONG = 6000,
  buntuDari = (s, r, adj) => {
    const N = kini.N,
      q = [];
    stamp++;
    const tambah = n => {
      if (seen[n] === stamp || !lewat(n)) return;
      seen[n] = stamp;
      q.push(n);
    };
    for (let j = Math.max(0, r[1] - adj); j <= Math.min(N - 1, r[3] + adj); j++)
      for (let i = Math.max(0, r[0] - adj); i <= Math.min(N - 1, r[2] + adj); i++) {
        const n = idx(i, j);
        if (n === s) return false;
        if (!kini.occ[n]) tambah(n);
      }
    for (let k = 0; k < q.length; k++) {
      const n = q[k],
        i = n % N;
      if (n === s || k > KANTONG) return false;
      if (i + 1 < N) tambah(n + 1);
      if (i > 0) tambah(n - 1);
      if (n + N < N * N) tambah(n + N);
      if (n >= N) tambah(n - N);
      /* petak asalnya boleh tertutup, jadi menyentuh sisinya sudah cukup */
      if (n + 1 === s || n - 1 === s || n + N === s || n - N === s) return false;
    }
    return true;
  };
const search: (...a: any[]) => any = (sx, sz, r, adj, taken?) => {
  if (sisi === -2) {
    const s = idx(clamp(Math.floor(sx), 0, kini.N - 1), clamp(Math.floor(sz), 0, kini.N - 1));
    if (buntuDari(s, r, adj)) return { pts: [[(s % kini.N) + 0.5, Math.floor(s / kini.N) + 0.5]], ok: false, end: s };
  }
  stamp++;
  L = 0;
  const [x0, z0, x1, z1] = r;
  const hx = (i, j) => {
      const a = i < x0 ? x0 - i : i > x1 ? i - x1 : 0,
        b = j < z0 ? z0 - j : j > z1 ? j - z1 : 0;
      return a > b ? a + 0.414 * b : b + 0.414 * a;
    },
    near = (i, j) => (i < x0 ? x0 - i : i > x1 ? i - x1 : 0) <= adj && (j < z0 ? z0 - j : j > z1 ? j - z1 : 0) <= adj,
    op = lewat;
  const s = idx(clamp(Math.floor(sx), 0, kini.N - 1), clamp(Math.floor(sz), 0, kini.N - 1)),
    /* perjalanan di atas 80 petak lebih mengutamakan arah tujuan, supaya jauh lebih cepat dihitung */ hw =
      hx(s % kini.N, (s - (s % kini.N)) / kini.N) > 80 ? 1.25 : 1;
  gS[s] = 0;
  from[s] = -1;
  seen[s] = stamp;
  push(s, 0);
  let best = s,
    bh = 1e9,
    ok = false;
  const step1 = (n, m, w, x, y) => {
    const g = gS[n] + w;
    if (seen[m] !== stamp || g < gS[m] - 1e-4) {
      seen[m] = stamp;
      gS[m] = g;
      from[m] = n;
      push(m, g + hw * hx(x, y));
    }
  };
  let ex = 0;
  while (L && ex++ < kini.reach1) {
    const n = pop();
    if (shut[n] === stamp) continue;
    shut[n] = stamp;
    const i = n % kini.N,
      j = (n - i) / kini.N,
      h = hx(i, j);
    if (h < bh) {
      bh = h;
      best = n;
    }
    if (near(i, j) && (!kini.occ[n] || n === s) && !(taken && taken.has(n))) {
      best = n;
      ok = true;
      break;
    }
    /* empat arah lurus dulu, lalu serongnya, yang hanya boleh dilewati kalau kedua sisinya kosong */
    const e = i + 1 < kini.N && op(n + 1),
      q = i > 0 && op(n - 1),
      d = j + 1 < kini.N && op(n + kini.N),
      u = j > 0 && op(n - kini.N);
    if (e) step1(n, n + 1, 1, i + 1, j);
    if (q) step1(n, n - 1, 1, i - 1, j);
    if (d) step1(n, n + kini.N, 1, i, j + 1);
    if (u) step1(n, n - kini.N, 1, i, j - 1);
    if (e && d && op(n + kini.N + 1)) step1(n, n + kini.N + 1, 1.414, i + 1, j + 1);
    if (e && u && op(n - kini.N + 1)) step1(n, n - kini.N + 1, 1.414, i + 1, j - 1);
    if (q && d && op(n + kini.N - 1)) step1(n, n + kini.N - 1, 1.414, i - 1, j + 1);
    if (q && u && op(n - kini.N - 1)) step1(n, n - kini.N - 1, 1.414, i - 1, j - 1);
  }
  const out = [];
  for (let n = best; n !== -1; n = from[n]) out.push([(n % kini.N) + 0.5, Math.floor(n / kini.N) + 0.5]);
  out.reverse();
  return { pts: out, ok, end: best };
};
const los: (...a: any[]) => boolean = (ax, az, bx, bz) => {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2),
    dx = (bx - ax) / n,
    dz = (bz - az) / n;
  for (let q = 1; q <= n; q++) if (!muat(ax + dx * q, az + dz * q)) return false;
  return true;
};
/* luruskan = daftar petak q menjadi beberapa titik belok saja, dari x, z */
const luruskan = (x, z, q) => {
  const out = [];
  let i = 0;
  while (i < q.length) {
    let k = i;
    for (let m = Math.min(q.length - 1, i + 24); m > i; m--)
      if (los(x, z, q[m][0], q[m][1])) {
        k = m;
        break;
      }
    out.push(q[k]);
    [x, z] = q[k];
    i = k + 1;
  }
  return out;
};
/* ===== WILAYAH JALAN ===== lab = nomor kelompok petak yang saling tersambung (semua gerbang dianggap tertutup), jadi tujuan yang buntu langsung ketahuan tanpa memeriksa seluruh peta.
   Pohon yang tumbang cukup menggabungkan kelompok di sekelilingnya (buka). Bangunan baru bisa membelah kelompok, jadi semuanya dihitung ulang saat dibutuhkan (kotor). gab = gabungan kelompok lewat gerbang tiap pihak */
const lab = new Int32Array(N2),
  tanda = new Int32Array(N2);
let akar: number[] = [0],
  gab: Record<number, Map<number, number>> = {},
  kotor = true,
  dihitung = -9,
  cap = 0;
const root = (P, a) => {
    while (P[a] !== a) a = P[a] = P[P[a]];
    return a;
  },
  /* e = bangunan yang baru menutup petaknya. Biasanya petak-petak di sekelilingnya masih saling tersambung, jadi cukup petaknya sendiri yang ditutup. Kalau tidak, tiap sisinya ditelusuri bergantian: bertemu = masih satu wilayah, habis = wilayah kecil yang terpisah dan diberi nomor baru. Yang terlalu luas dihitung ulang semuanya nanti */
  tutup = (e?) => {
    if (kotor) return;
    if (!e) {
      kotor = true;
      return;
    }
    gab = {};
    const N = kini.N,
      a = e.i - 1,
      b = e.j - 1,
      c = e.i + e.s,
      d = e.j + e.s;
    for (let j = e.j; j < d; j++) for (let i = e.i; i < c; i++) lab[idx(i, j)] = 0;
    if (a < 0 || b < 0 || c >= N || d >= N) {
      kotor = true;
      return;
    }
    /* mengelilingi kotaknya satu putaran. Pojoknya ikut, karena jalan lurus harus melewatinya. awal = satu petak dari tiap deret yang terbuka */
    const l = [],
      awal = [];
    for (let i = a; i < c; i++) l.push(b * N + i);
    for (let j = b; j < d; j++) l.push(j * N + c);
    for (let i = c; i > a; i--) l.push(d * N + i);
    for (let j = d; j > b; j--) l.push(j * N + a);
    for (const [k, n] of l.entries()) if (lab[n] && !lab[l[(k || l.length) - 1]]) awal.push(n);
    if (awal.length > 1) pisah(awal);
  },
  pisah = awal => {
    const N = kini.N,
      T = N * N,
      m = awal.length,
      P = awal.map((_, k) => k),
      Q = awal.map(n => [n]),
      at = awal.map(() => 0);
    let sisa = m,
      isi = m;
    const dasar = cap + 1,
      mati = awal.map(() => false);
    cap = dasar + m;
    awal.forEach((n, k) => (tanda[n] = dasar + k));
    while (sisa > 1) {
      for (let k = 0; k < m && sisa > 1; k++) {
        if (at[k] >= Q[k].length) continue;
        const n = Q[k][at[k]++],
          i = n % N;
        for (let q = 0; q < 4; q++) {
          const o = q === 0 ? (i > 0 ? n - 1 : -1) : q === 1 ? (i + 1 < N ? n + 1 : -1) : q === 2 ? n - N : n + N < T ? n + N : -1;
          if (o < 0 || !lab[o]) continue;
          const v = tanda[o] - dasar;
          if (v >= 0 && v < m) {
            const x = root(P, v),
              y = root(P, k);
            if (x !== y) {
              P[x] = y;
              sisa--;
            }
          } else {
            tanda[o] = dasar + k;
            Q[k].push(o);
            isi++;
          }
        }
      }
      if (sisa < 2) return;
      /* kelompok yang semua antreannya habis = wilayah tertutup */
      for (let r = 0; r < m; r++) {
        if (P[r] !== r || mati[r]) continue;
        let habis = true;
        for (let k = 0; k < m && habis; k++) if (root(P, k) === r && at[k] < Q[k].length) habis = false;
        if (!habis) continue;
        const v = akar.push(akar.length) - 1;
        for (let k = 0; k < m; k++) if (root(P, k) === r) for (const n of Q[k]) lab[n] = v;
        mati[r] = true;
        if (--sisa < 2) return;
      }
      if (isi > 8000) {
        kotor = true;
        return;
      }
    }
  },
  buka = (i, j) => {
    gab = {};
    if (kotor) return;
    const N = kini.N,
      n = idx(i, j),
      l = [i > 0 && lab[n - 1], i + 1 < N && lab[n + 1], j > 0 && lab[n - N], j + 1 < N && lab[n + N]]
        .filter(Boolean)
        .map(v => root(akar, v));
    if (!l.length) l.push(akar.push(akar.length) - 1);
    lab[n] = l[0];
    for (const v of l) akar[root(akar, v)] = root(akar, l[0]);
  },
  hitungLab = () => {
    kotor = false;
    dihitung = S.time;
    gab = {};
    akar = [0];
    const N = kini.N,
      T = N * N,
      dry = kini.dry,
      occ = kini.occ,
      P = akar;
    /* sekali sapuan: tiap petak mengikuti nomor petak di kiri atau di atasnya, dan dua nomor yang bertemu digabung */
    for (let n = 0, i = 0; n < T; n++) {
      const o = occ[n],
        kiri = i ? lab[n - 1] : 0;
      if (++i === N) i = 0;
      if (dry[n] !== 1 || (o && !o.inj && !(o.pg && !o.done))) {
        lab[n] = 0;
        continue;
      }
      const atas = n >= N ? lab[n - N] : 0;
      if (kiri) {
        lab[n] = kiri;
        if (atas && atas !== kiri) {
          const a = root(P, kiri),
            b = root(P, atas);
          if (a < b) P[b] = a;
          else P[a] = b;
        }
      } else lab[n] = atas || P.push(P.length) - 1;
    }
  },
  /* kelompok petak n untuk pihak f, 0 = petaknya tertutup */ kelompok = (n, f) => {
    if (!lab[n]) return 0;
    const r = root(akar, lab[n]);
    if (f < 0) return r;
    let G = gab[f];
    if (!G) {
      const P = {},
        at = a => root(P, (P[a] ??= a));
      for (const b of kini.blds)
        if (b.type === 'gate' && b.done && mates(b.foe || 0, f)) {
          let a = 0;
          for (let j = b.j - 1; j <= b.j + b.s; j++)
            for (let i = b.i - 1; i <= b.i + b.s; i++) {
              if ((i < b.i || i >= b.i + b.s) === (j < b.j || j >= b.j + b.s) || i < 0 || j < 0 || i >= kini.N || j >= kini.N) continue;
              const v = lab[idx(i, j)];
              if (!v) continue;
              const q = at(root(akar, v));
              if (a) P[q] = at(a);
              a = at(q);
            }
        }
      G = gab[f] = new Map(Object.keys(P).map(k => [+k, at(+k)]));
    }
    return G.get(r) ?? r;
  },
  /* tersambung = dari x, z ada jalan ke salah satu petak dalam adj petak dari kotak r. Kalau petak asalnya sendiri tertutup, dianggap ada */ tersambung =
    (x, z, r, adj, f) => {
      if (kotor && !(S.time - dihitung < 0.5 && S.time >= dihitung)) hitungLab();
      const N = kini.N,
        a = kelompok(idx(clamp(Math.floor(x), 0, N - 1), clamp(Math.floor(z), 0, N - 1)), f);
      if (!a) return true;
      for (let j = Math.max(0, r[1] - adj); j <= Math.min(N - 1, r[3] + adj); j++)
        for (let i = Math.max(0, r[0] - adj); i <= Math.min(N - 1, r[2] + adj); i++) if (kelompok(idx(i, j), f) === a) return true;
      return false;
    };
/* serempak = satu pencarian untuk satu rombongan: dari tujuannya ke arah semua anggota sekaligus, jadi memerintah 100 unit tidak 100 kali memeriksa peta.
   r, adj = tujuan seperti di go. tempat(u) = titik berdiri masing-masing, boleh kosong. Hasilnya anggota yang tidak terjangkau, yang jalannya harus dicari sendiri */
const minta = new Uint32Array(N2);
const serempak = (us, r, adj, tempat?) =>
  us.length ? untuk(us[0].foe === 1 ? -1 : us[0].foe || 0, () => serempak0(us, r, adj, tempat)) : [];
const serempak0 = (us, r, adj, tempat) => {
  const N = kini.N,
    st = ++stamp,
    at = us.map(u => idx(clamp(Math.floor(u.x), 0, N - 1), clamp(Math.floor(u.z), 0, N - 1)));
  L = 0;
  let sisa = 0,
    x0 = N,
    z0 = N,
    x1 = 0,
    z1 = 0;
  for (const n of at) {
    const i = n % N,
      j = (n - i) / N;
    x0 = Math.min(x0, i);
    x1 = Math.max(x1, i);
    z0 = Math.min(z0, j);
    z1 = Math.max(z1, j);
    if (minta[n] !== st) {
      minta[n] = st;
      sisa++;
    }
  }
  const hx = (i, j) => {
      const a = i < x0 ? x0 - i : i > x1 ? i - x1 : 0,
        b = j < z0 ? z0 - j : j > z1 ? j - z1 : 0;
      return a > b ? a + 0.414 * b : b + 0.414 * a;
    },
    hw = hx((r[0] + r[2]) >> 1, (r[1] + r[3]) >> 1) > 80 ? 1.25 : 1;
  for (let j = Math.max(0, r[1] - adj); j <= Math.min(N - 1, r[3] + adj); j++)
    for (let i = Math.max(0, r[0] - adj); i <= Math.min(N - 1, r[2] + adj); i++) {
      const n = idx(i, j);
      if (kini.dry[n] !== 1 || kini.occ[n]) continue;
      gS[n] = 0;
      from[n] = -1;
      seen[n] = st;
      push(n, hw * hx(i, j));
    }
  const step1 = (n, m, w, x, y) => {
    const g = gS[n] + w;
    if (seen[m] !== st || g < gS[m] - 1e-4) {
      seen[m] = st;
      gS[m] = g;
      from[m] = n;
      push(m, g + hw * hx(x, y));
    }
  };
  while (L && sisa) {
    const n = pop();
    if (shut[n] === st) continue;
    shut[n] = st;
    if (minta[n] === st) sisa--;
    const i = n % N,
      j = (n - i) / N,
      e = i + 1 < N && lewat(n + 1),
      q = i > 0 && lewat(n - 1),
      d = j + 1 < N && lewat(n + N),
      u = j > 0 && lewat(n - N);
    if (e) step1(n, n + 1, 1, i + 1, j);
    if (q) step1(n, n - 1, 1, i - 1, j);
    if (d) step1(n, n + N, 1, i, j + 1);
    if (u) step1(n, n - N, 1, i, j - 1);
    if (e && d && lewat(n + N + 1)) step1(n, n + N + 1, 1.414, i + 1, j + 1);
    if (e && u && lewat(n - N + 1)) step1(n, n - N + 1, 1.414, i + 1, j - 1);
    if (q && d && lewat(n + N - 1)) step1(n, n + N - 1, 1.414, i - 1, j + 1);
    if (q && u && lewat(n - N - 1)) step1(n, n - N - 1, 1.414, i - 1, j - 1);
  }
  /* lompat = titik belok berikutnya dari tiap petak. Anggota yang jalannya sudah menyatu memakai hasil yang sama */
  const lompat = new Map(),
    X = n => (n % N) + 0.5,
    Z = n => Math.floor(n / N) + 0.5,
    jauh = (n, x, z) => {
      /* petak terjauh di depan n yang terlihat dari x, z, paling jauh 24 petak */
      const l = [];
      for (let m = from[n], i = 0; m !== -1 && i < 24; m = from[m], i++) l.push(m);
      for (let i = l.length - 1; i > 0; i--) if (los(x, z, X(l[i]), Z(l[i]))) return l[i];
      return l.length ? l[0] : -1;
    },
    gagal = [],
    /* yang tempatnya terhalang dari titik tujuan: ujung jalannya dicari terpisah sesudahnya, karena pencarian baru menimpa hasil yang ini */ ujung =
      [];
  us.forEach((u, q) => {
    let n = at[q];
    if (shut[n] !== st) {
      gagal.push(u);
      return;
    }
    const p = tempat?.(u),
      out = [];
    let x = u.x,
      z = u.z;
    for (;;) {
      if (p && Math.hypot(p[0] - x, p[1] - z) < 24 && los(x, z, p[0], p[1])) break;
      let m;
      if (!out.length) m = jauh(n, x, z);
      else if (!lompat.has(n)) lompat.set(n, (m = jauh(n, x, z)));
      else m = lompat.get(n);
      if (m === -1) break;
      n = m;
      x = X(n);
      z = Z(n);
      out.push([x, z]);
    }
    if (p) {
      if (!los(x, z, p[0], p[1])) ujung.push([u, x, z, p]);
      else out.push(p);
      n = idx(Math.floor(p[0]), Math.floor(p[1]));
    }
    u.path = out.length ? out : null;
    u.reach = true;
    u.dest = n;
    u.penuh = false;
    u.halang = null;
    const i = n % N,
      j = (n - i) / N;
    u.goal = p ? [[i, j, i, j], 0, false, p] : [r, adj, false];
  });
  for (const [u, x, z, p] of ujung) {
    const s = search(x, z, u.goal[0], 0);
    if (s.ok) s.pts[s.pts.length - 1] = p;
    s.pts.shift();
    u.path = [...(u.path || []), ...luruskan(x, z, s.pts)];
    if (!u.path.length) u.path = null;
  }
  return gagal;
};
/* sambung = u terdorong keluar dari jalurnya: cari jalan pendek ke titik belok berikutnya, sisanya tetap */
const sambung = u =>
  untuk(u.foe === 1 ? -1 : u.foe || 0, () => {
    const [x, z] = u.path[0],
      i = Math.floor(x),
      j = Math.floor(z),
      r0 = kini.reach1;
    kini.reach1 = Math.min(r0, 1500);
    const p = search(u.x, u.z, [i, j, i, j], 0);
    kini.reach1 = r0;
    if (!p.ok || p.pts.length < 2) return;
    p.pts[p.pts.length - 1] = [x, z];
    p.pts.shift();
    u.path = [...luruskan(u.x, u.z, p.pts), ...u.path.slice(1)];
  });
const noWay = { k: '', t: 0 };
/* penuh = semua tempat di sekitar sasarannya sudah dipakai teman, jadi unit ini harus menunggu giliran */
const go: (...a: any[]) => any = (u, r, adj, claim?, exact?) => untuk(u.foe === 1 ? -1 : u.foe || 0, () => go0(u, r, adj, claim, exact));
const go0 = (u, r, adj, claim?, exact?) => {
  u.penuh = false;
  u.halang = null;
  if (U[u.type].air) {
    /* terbang: garis lurus, tidak peduli pohon, bangunan, atau laut */ u.path = [
      exact || [clamp(u.x, r[0], r[2] + 1), clamp(u.z, r[1], r[3] + 1)]
    ];
    u.reach = true;
    u.dest = -1;
    u.goal = null;
    return;
  }
  /* tujuannya terkurung tembok lawan: berjalan sampai ke depan tembok yang menghalangi, dan halang = tembok itu */
  if (kini.pagar && !tersambung(u.x, u.z, r, adj, sisi)) {
    const p = untuk(-2, () => search(u.x, u.z, r, adj)),
      k = p.ok ? p.pts.findIndex(([x, z]) => !lewat(idx(Math.floor(x), Math.floor(z)))) : -1;
    if (k >= 0) {
      const [x, z] = p.pts[k].map(Math.floor);
      u.halang = kini.occ[idx(x, z)];
      if ((u.halang.foe || 0) === (u.foe || 0)) nanti.buntu(u);
      const q = p.pts.slice(k > 1 ? 1 : 0, Math.max(1, k));
      u.path = luruskan(u.x, u.z, q);
      u.reach = false;
      u.dest = idx(Math.floor(q[q.length - 1][0]), Math.floor(q[q.length - 1][1]));
      u.goal = [r, adj, claim, exact];
      return;
    }
  }
  let taken = null;
  if (claim) {
    taken = new Set();
    for (const o of kini.units) if (o !== u && o.dest >= 0 && o.task) taken.add(o.dest);
  }
  /* kalau semua petak di sekitar sasarannya sudah dipakai, tidak perlu memeriksa seluruh peta. Untuk bertempur dan mengikuti hero batasnya juga berlaku di pencarian kedua */
  const lim = 1500 + 150 * Math.hypot((r[0] + r[2] + 1) / 2 - u.x, (r[1] + r[3] + 1) / 2 - u.z),
    r0 = kini.reach1,
    t = u.task?.t,
    key = r + '|' + adj,
    /* tujuan yang baru saja terbukti buntu tidak diperiksa seluas itu lagi oleh unit berikutnya, supaya memerintah banyak pasukan tidak membuat patah-patah */ again1 =
      noWay.k === key && S.time - noWay.t < 3,
    wide = again1 || !tersambung(u.x, u.z, r, adj, sisi) ? lim : Math.max(30000, lim * 5);
  kini.reach1 = Math.min(r0, claim ? lim : wide);
  let p = search(u.x, u.z, r, adj, taken);
  if (!p.ok && claim) {
    kini.reach1 = Math.min(r0, t === 'atk' || t === 'fol' || u.foe > 1 ? Math.min(wide, lim * 5) : wide);
    p = search(u.x, u.z, r, adj);
    u.penuh = p.ok;
  }
  kini.reach1 = r0;
  if (!p.ok && r0 > 1e8) {
    noWay.k = key;
    noWay.t = S.time;
  }
  const q = p.pts;
  if (exact && p.ok) q[q.length - 1] = exact;
  if (q.length > 1) q.shift();
  u.path = luruskan(u.x, u.z, q);
  u.reach = p.ok;
  u.dest = p.end;
  u.goal = [r, adj, claim, exact];
};
const box = e => {
  if (e.k === 'unit' || e.k === 'item') {
    const i = Math.floor(e.x),
      j = Math.floor(e.z);
    return [i, j, i, j];
  }
  return e.k === 'tree' ? [e.i, e.j, e.i, e.j] : [e.i, e.j, e.i + e.s - 1, e.j + e.s - 1];
};
const mid: (...a: any[]) => [number, number] = e =>
  e.k === 'tree' || e.k === 'unit' || e.k === 'dum' || e.k === 'item' ? [e.x, e.z] : [e.i + e.s / 2, e.j + e.s / 2];
const freeNear: (...a: any[]) => [number, number] | null = (x, z, used?, R = 16) => {
  const a = Math.floor(x),
    b = Math.floor(z);
  let best = null,
    bd = 1e9;
  for (let r = 0; r < R; r++) {
    for (let j = b - r; j <= b + r; j++)
      for (let i = a - r; i <= a + r; i++) {
        if (Math.max(Math.abs(i - a), Math.abs(j - b)) !== r || !free(i, j) || used?.has(idx(i, j))) continue;
        const d = Math.hypot(i + 0.5 - x, j + 0.5 - z);
        if (d < bd) {
          bd = d;
          best = [i, j];
        }
      }
    if (best && bd <= r) break;
  }
  return best;
};

export { DIR, N2, box, buka, freeNear, go, lewat, los, luruskan, mid, muat, sambung, search, serempak, tersambung, tutup, untuk };
