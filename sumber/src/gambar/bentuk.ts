/* Alat untuk membuat model: bentuk dasar, warna, dan mk yang menggabungkannya menjadi satu model bertekstur. */
import * as T from 'three';
import { teduh } from './teduh';
import { LAPIS } from './tekstur';

type Tiga = number[];
const PI = Math.PI,
  Q = PI / 4;
const col = h => new T.Color(h).convertSRGBToLinear();
/* warna yang sudah pasti bahannya. Yang tidak ada di sini memakai 'polos', kecuali atap (gable) yang memakai genteng */
const BAHAN: Record<string, string> = {
  '#f0dfba': 'plester',
  '#ddd5bf': 'plester',
  '#7d4c2b': 'kayu',
  '#94623a': 'kayu',
  '#efcc92': 'kayu',
  '#a9703f': 'kayu',
  '#c48a52': 'kayu',
  '#a5a49b': 'batu',
  '#7f7f80': 'batu',
  '#d9d2c0': 'batu',
  '#d14a30': 'genteng',
  '#a83524': 'genteng',
  '#d9a94f': 'jerami',
  '#b98738': 'jerami',
  '#ffc93a': 'logam',
  '#c5ced3': 'logam',
  '#e04a2c': 'kain',
  '#7355ad': 'kain',
  '#553d86': 'kain',
  /* sisik naga dan wyvern */ '#b3301f': 'genteng',
  '#c8402a': 'genteng',
  '#a32a1a': 'genteng',
  '#3b7d86': 'genteng',
  '#33707a': 'genteng',
  /* bulu serigala, babi hutan, dan Behemoth */ '#6d7480': 'jerami',
  '#7f8794': 'jerami',
  '#5a606b': 'jerami',
  '#8a5a3e': 'jerami',
  '#a87f58': 'jerami',
  '#6f4630': 'jerami',
  '#5f3a28': 'jerami',
  '#8a5c40': 'jerami'
};
/* panjang satu ulangan tekstur, dalam petak. Sengaja besar: dari kamera setinggi ini, batu bata kecil hanya terlihat sebagai bintik */
const ULANG = {
  polos: 1.5,
  kayu: 1.2,
  papan: 1.9,
  batu: 1.9,
  plester: 2,
  jerami: 1.5,
  genteng: 1.6,
  kulit: 0.9,
  jarum: 1.25,
  daun: 1.15,
  kain: 0.9,
  logam: 0.8,
  batuan: 1.7
};
const A3 = new T.Vector3(),
  B3 = new T.Vector3(),
  N3 = new T.Vector3(),
  U3 = new T.Vector3(),
  V3 = new T.Vector3();
/* letak tiap titik di tekstur, dalam petak. Benda bulat dibentangkan mengelilingi porosnya, yang lain ditempel lurus dari arah permukaannya. serat = bahan yang alurnya mengikuti sisi terpanjang */
const bentang = (g, n, s: Tiga, serat) => {
  const p = n.attributes.position.array,
    out = new Float32Array((p.length / 3) * 2),
    q = g.parameters || {},
    bulat = (g.type === 'CylinderGeometry' || g.type === 'ConeGeometry') && q.radialSegments > 4 && n.attributes.uv;
  const lonjong = /Icosa|Sphere|Torus/.test(g.type);
  let sumbu = 1;
  if (serat) {
    n.computeBoundingBox();
    const b = n.boundingBox.getSize(new T.Vector3());
    b.set(b.x * s[0], b.y * s[1], b.z * s[2]);
    sumbu = b.x > b.y && b.x > b.z ? 0 : b.z > b.y ? 2 : 1;
  }
  if (g.bentang) return Float32Array.from(n.attributes.uv.array);
  if (bulat) {
    const uv = n.attributes.uv.array,
      r = Math.max(q.radius || 0, q.radiusTop || 0, q.radiusBottom || 0),
      /* dibulatkan supaya sambungan belakangnya tidak terlihat patah */ k = (s[0] + s[2]) / 2,
      h = Math.hypot(q.height, (q.radiusBottom ?? r) - (q.radiusTop || 0)) * s[1];
    for (const { start, count, materialIndex } of n.groups)
      for (let i = start; i < start + count; i++) {
        const tutup = materialIndex > 0;
        out[i * 2] = tutup ? (uv[i * 2] - 0.5) * 2 * r * k : uv[i * 2] * 2 * PI * r * k;
        out[i * 2 + 1] = tutup ? (uv[i * 2 + 1] - 0.5) * 2 * r * k : uv[i * 2 + 1] * h;
      }
    return out;
  }
  for (let i = 0; i < p.length; i += 9) {
    A3.set((p[i + 3] - p[i]) * s[0], (p[i + 4] - p[i + 1]) * s[1], (p[i + 5] - p[i + 2]) * s[2]);
    B3.set((p[i + 6] - p[i]) * s[0], (p[i + 7] - p[i + 1]) * s[1], (p[i + 8] - p[i + 2]) * s[2]);
    N3.crossVectors(A3, B3).normalize();
    if (lonjong) {
      const x = Math.abs(N3.x),
        y = Math.abs(N3.y),
        z = Math.abs(N3.z),
        d = y > x && y > z ? 1 : x > z ? 0 : 2;
      for (let j = 0; j < 3; j++) {
        const k = i + j * 3;
        out[(i / 3 + j) * 2] = d === 0 ? p[k + 2] * s[2] : p[k] * s[0];
        out[(i / 3 + j) * 2 + 1] = d === 1 ? p[k + 2] * s[2] : p[k + 1] * s[1];
      }
      continue;
    }
    /* V = arah atas tekstur, diluruskan ke permukaannya */ V3.set(+(sumbu === 0), +(sumbu === 1), +(sumbu === 2));
    if (Math.abs(V3.dot(N3)) > 0.9) sumbu === 2 ? V3.set(0, 1, 0) : V3.set(0, 0, 1);
    V3.addScaledVector(N3, -V3.dot(N3)).normalize();
    U3.crossVectors(V3, N3);
    for (let j = 0; j < 3; j++) {
      A3.set(p[i + j * 3] * s[0], p[i + j * 3 + 1] * s[1], p[i + j * 3 + 2] * s[2]);
      out[(i / 3 + j) * 2] = A3.dot(U3);
      out[(i / 3 + j) * 2 + 1] = A3.dot(V3);
    }
  }
  return out;
};
/* daftar titik kembar: memberi nomor urut untuk tiap kumpulan angka bulat yang berbeda. Tabelnya dipakai ulang, jadi ribuan titik tidak perlu ribuan teks */
const kamus = (n: number, w: number) => {
  let b = 16;
  while (b < n * 2) b *= 2;
  const isi = new Int32Array(b).fill(-1),
    data = new Int32Array(n * w);
  let jumlah = 0;
  return (k: Int32Array) => {
    let h = 17;
    for (let i = 0; i < w; i++) h = (Math.imul(h, 31) + Math.imul(k[i] ^ (k[i] >>> 13), 0x5bd1e995)) | 0;
    h ^= h >>> 15;
    for (let q = h & (b - 1); ; q = (q + 1) & (b - 1)) {
      const e = isi[q];
      if (e < 0) {
        data.set(k, jumlah * w);
        isi[q] = jumlah;
        return jumlah++;
      }
      let i = 0;
      while (i < w && data[e * w + i] === k[i]) i++;
      if (i === w) return e;
    }
  };
};
/* arah permukaan yang dihaluskan: dua sisi yang tekukannya lebih landai dari batas menyatu, yang lebih tajam tetap bersudut. Jadi menara terlihat bulat dan peti tetap kotak */
const halus = (P: Float32Array, batas: number) => {
  const n = P.length / 9,
    F = new Float32Array(n * 3),
    L = new Float32Array(n),
    out = new Float32Array(P.length),
    nomor = kamus(n * 3, 3),
    k = new Int32Array(3),
    /* daftar berantai: segitiga apa saja yang memakai satu titik */ awal = new Int32Array(n * 3).fill(-1),
    lanjut = new Int32Array(n * 3),
    titik = new Int32Array(n * 3);
  for (let t = 0; t < n; t++) {
    const i = t * 9;
    A3.set(P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]);
    B3.set(P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]);
    N3.crossVectors(A3, B3);
    L[t] = N3.length();
    N3.normalize().toArray(F, t * 3);
    for (let j = 0; j < 3; j++) {
      for (let q = 0; q < 3; q++) k[q] = Math.round(P[i + j * 3 + q] * 2e3);
      const v = t * 3 + j,
        e = nomor(k);
      titik[v] = e;
      lanjut[v] = awal[e];
      awal[e] = v;
    }
  }
  for (let v = 0; v < n * 3; v++) {
    const a = ((v / 3) | 0) * 3;
    let x = 0,
      y = 0,
      z = 0;
    for (let w = awal[titik[v]]; w >= 0; w = lanjut[w]) {
      const t = (w / 3) | 0,
        b = t * 3;
      if (F[a] * F[b] + F[a + 1] * F[b + 1] + F[a + 2] * F[b + 2] < batas) continue;
      x += F[b] * L[t];
      y += F[b + 1] * L[t];
      z += F[b + 2] * L[t];
    }
    const l = Math.hypot(x, y, z) || 1;
    out[v * 3] = x / l;
    out[v * 3 + 1] = y / l;
    out[v * 3 + 2] = z / l;
  }
  return out;
};
/* menggabungkan bagian [bentuk, warna, letak, putaran, ukuran, bahan, kelompok] menjadi satu model. bahan boleh dikosongkan, nanti ditebak dari warnanya. pudar = seberapa gelap bagian bawahnya, untuk tajuk pohon yang saling menutupi */
const mk = (parts, pudar = 0) => {
  let n = 0;
  const L = parts.map(([g, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], b = BAHAN[c] || (g.atap ? 'genteng' : 'polos'), M = null]) => {
      const o = g.index ? g.toNonIndexed() : g.clone();
      if (g.index) for (const q of g.groups) o.addGroup(q.start, q.count, q.materialIndex);
      const uv = bentang(g, o, s, b === 'kayu' || b === 'kulit');
      const m = new T.Matrix4().compose(
        new T.Vector3(...(p as [number, number, number])),
        new T.Quaternion().setFromEuler(new T.Euler(...(r as [number, number, number]))),
        new T.Vector3(...(s as [number, number, number]))
      );
      o.applyMatrix4(M ? m.premultiply(M) : m);
      n += o.attributes.position.count;
      return { a: o.attributes.position.array, uv, b, k: col(c), h: g.halus ?? 0.5 };
    }),
    P = new Float32Array(n * 3),
    K = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    B = new Float32Array(n * 3);
  let i = 0;
  L.forEach(({ a, uv, b, k, h }, e) => {
    const u = ULANG[b],
      z = LAPIS.indexOf(b),
      /* tiap bagian mulai dari tempat lain di teksturnya, supaya papan yang bersebelahan tidak kembar. Genteng dan jerami tidak digeser naik turun, supaya barisnya tetap di tepi atap */ gx =
        (e * 0.377) % 1,
      gy = b === 'genteng' || b === 'jerami' || b === 'batu' ? 0 : (e * 0.619) % 1;
    P.set(a, i * 3);
    N.set(halus(a, h), i * 3);
    for (let j = 0; j < a.length / 3; j++, i++) {
      K[i * 3] = k.r;
      K[i * 3 + 1] = k.g;
      K[i * 3 + 2] = k.b;
      B[i * 3] = uv[j * 2] / u + gx;
      B[i * 3 + 1] = uv[j * 2 + 1] / u + gy;
      B[i * 3 + 2] = z;
    }
  });
  let atas = 0;
  if (pudar) for (let i = 1; i < P.length; i += 3) atas = Math.max(atas, P[i]);
  /* titik yang letak dan arahnya sama memakai bayangan rata-rata, jadi permukaan bulat tidak belang */
  const T1 = teduh(P),
    X = new Uint16Array(n),
    kk = new Int32Array(6),
    ku = new Int32Array(7),
    letak = kamus(n, 6),
    unik = kamus(n, 7),
    ke = new Int32Array(n),
    jumlah = new Float32Array(n),
    banyak = new Uint16Array(n),
    ambil: number[] = [];
  /* yang benar-benar kembar disatukan, supaya kartu grafis menghitungnya sekali saja */
  for (let i = 0; i < n; i++) {
    const j = i * 3;
    for (let q = 0; q < 3; q++) {
      kk[q] = Math.round(P[j + q] * 1e3);
      kk[q + 3] = Math.round(N[j + q] * 100);
      ku[q + 1] = Math.round(K[j + q] * 1e3);
      ku[q + 4] = Math.round(B[j + q] * 1e3);
    }
    const e = letak(kk);
    ke[i] = e;
    jumlah[e] += T1[i];
    banyak[e]++;
    ku[0] = e;
    const u = unik(ku);
    if (u === ambil.length) ambil.push(i);
    X[i] = u;
  }
  /* ketiga warnanya dikali sama besar, jadi bagian merah tetap dikenali saat diganti warna kerajaan */
  const m = ambil.length,
    [p1, k1, n1, b1] = [0, 0, 0, 0].map(() => new Float32Array(m * 3));
  ambil.forEach((i, u) => {
    const t = pudar ? Math.min(1, P[i * 3 + 1] / (atas * 0.75)) : 1,
      k = (jumlah[ke[i]] / banyak[ke[i]]) * (1 - pudar * (1 - t * t * (3 - 2 * t)));
    for (let q = 0; q < 3; q++) {
      p1[u * 3 + q] = P[i * 3 + q];
      n1[u * 3 + q] = N[i * 3 + q];
      b1[u * 3 + q] = B[i * 3 + q];
      k1[u * 3 + q] = K[i * 3 + q] * k;
    }
  });
  const o = new T.BufferGeometry();
  o.setIndex(new T.BufferAttribute(X, 1));
  o.setAttribute('position', new T.BufferAttribute(p1, 3));
  o.setAttribute('color', new T.BufferAttribute(k1, 3));
  o.setAttribute('normal', new T.BufferAttribute(n1, 3));
  o.setAttribute('bahan', new T.BufferAttribute(b1, 3));
  return o;
};
/* bentuk ringkas untuk model yang terlihat kecil di layar: titik yang berdekatan (dalam satu kotak selebar s) disatukan, lalu segitiga yang jadi tak berluas atau kembar dibuang.
   Dihitung sekali per model, saat pertama kali dibutuhkan */
const RINGKAS = new WeakMap<any, any>();
const ringkas = (g, s = 0.13) => {
  let o = RINGKAS.get(g);
  if (o) return o;
  RINGKAS.set(g, (o = g));
  if (!g.index || g.index.count < 180) return o;
  const P = g.attributes.position,
    n = P.count,
    kotak = new Map<string, number>(),
    ke = new Int32Array(n),
    J: number[][] = [];
  for (let i = 0; i < n; i++) {
    const a = [P.getX(i), P.getY(i), P.getZ(i)],
      k = a.map(v => Math.round(v / s)).join();
    let q = kotak.get(k);
    if (q == null) {
      kotak.set(k, (q = J.length));
      J.push([0, 0, 0, 0]);
    }
    ke[i] = q;
    const j = J[q];
    for (let e = 0; e < 3; e++) j[e] += a[e];
    j[3]++;
  }
  const x: number[] = [],
    ada = new Set<string>(),
    I = g.index.array;
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [ke[I[i]], ke[I[i + 1]], ke[I[i + 2]]];
    if (a === b || b === c || a === c) continue;
    const k = [a, b, c].sort((p, q) => p - q).join();
    if (ada.has(k)) continue;
    ada.add(k);
    x.push(I[i], I[i + 1], I[i + 2]);
  }
  /* hanya titik yang masih dipakai yang disimpan, supaya kartu grafis tidak ikut menghitung sisanya */
  const baru = new Map<number, number>(),
    pakai: number[] = [],
    ix = x.map(v => {
      let q = baru.get(v);
      if (q == null) {
        baru.set(v, (q = pakai.length));
        pakai.push(v);
      }
      return q;
    });
  o = new T.BufferGeometry();
  o.setIndex(ix);
  for (const k in g.attributes) {
    const A = g.attributes[k],
      w = A.itemSize,
      d = new Float32Array(pakai.length * w);
    pakai.forEach((v, i) => {
      const j = J[ke[v]];
      for (let e = 0; e < w; e++) d[i * w + e] = k === 'position' ? j[e] / j[3] : A.array[v * w + e];
    });
    o.setAttribute(k, new T.BufferAttribute(d, w));
  }
  RINGKAS.set(g, o);
  return o;
};
const bx = (w, h, d) => new T.BoxGeometry(w, h, d).translate(0, h / 2, 0),
  cy = (a, b, h, n = 7) => new T.CylinderGeometry(a, b, h, n).translate(0, h / 2, 0),
  cone = (r, h, n = 7) => new T.ConeGeometry(r, h, n).translate(0, h / 2, 0),
  ico = (r, d = 0) => new T.IcosahedronGeometry(r, d);
const gable = (w, h, d) => {
  const x = w / 2,
    z = d / 2,
    g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        -x,
        0,
        z,
        x,
        0,
        z,
        0,
        h,
        z,
        x,
        0,
        -z,
        -x,
        0,
        -z,
        0,
        h,
        -z,
        x,
        0,
        z,
        x,
        0,
        -z,
        0,
        h,
        -z,
        x,
        0,
        z,
        0,
        h,
        -z,
        0,
        h,
        z,
        -x,
        0,
        -z,
        -x,
        0,
        z,
        0,
        h,
        z,
        -x,
        0,
        -z,
        0,
        h,
        z,
        0,
        h,
        -z,
        -x,
        0,
        z,
        -x,
        0,
        -z,
        x,
        0,
        -z,
        -x,
        0,
        z,
        x,
        0,
        -z,
        x,
        0,
        z
      ],
      3
    )
  );
  (g as any).atap = true;
  return g;
};
const c = {
  wall: '#f0dfba',
  tim: '#7d4c2b',
  st: '#a5a49b',
  st2: '#7f7f80',
  roof: '#d14a30',
  roof2: '#a83524',
  th: '#d9a94f',
  th2: '#b98738',
  gold: '#ffc93a',
  win: '#ffe28a',
  dk: '#2b1c16',
  steel: '#c5ced3',
  log: '#94623a',
  cut: '#efcc92',
  skin: '#f2c79f',
  red: '#e04a2c',
  mag: '#7355ad',
  mag2: '#553d86',
  orb: '#8fe3ff'
};
const corners = (r, g, k, y = 0) =>
  [
    [r, r],
    [-r, r],
    [r, -r],
    [-r, -r]
  ].map(([x, z]) => [g, k, [x, y, z]]);
/* angka acak yang selalu sama untuk nomor yang sama, supaya bentuk modelnya tidak berubah tiap dibuka */
const rnd = n => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/* satu lapis dahan cemara: rok bergerigi yang melengkung lalu merunduk di ujungnya. r = jari-jari, h = tinggi, n = jumlah dahan */
const rok = (r, h, n, a = 0, [mr, mh, tk]: number[] = [0.5, 0.42, 0.74]) => {
  const p = [],
    uv = [],
    /* [jari-jari, tinggi, sudut] tiap titik */ t = (R, y, q) => [
      Math.sin(q) * R,
      y,
      Math.cos(q) * R,
      (q / (PI * 2)) * Math.round(r * 5),
      R / r
    ],
    u = [];
  for (let i = 0; i < n * 2; i++) {
    const q = a + (i / (n * 2)) * PI * 2,
      ujung = i % 2 === 0,
      j = 0.9 + rnd(i + a * 9) * 0.2;
    u.push([t(r * mr, h * mh, q), t(r * (ujung ? j : tk), ujung ? -h * 0.1 * j : h * 0.13, q)]);
  }
  for (let i = 0; i < u.length; i++) {
    const [a1, b1] = u[i],
      [a2, b2] = u[(i + 1) % u.length].map(e => [...e]);
    if (i === u.length - 1) for (const e of [a2, b2]) e[3] += Math.round(r * 5);
    const o = t(0, h, 0);
    o[3] = (a1[3] + a2[3]) / 2;
    for (const e of [o, a1, a2, a1, b1, a2, a2, b1, b2]) {
      p.push(e[0], e[1], e[2]);
      uv.push(e[3], -e[4] * r * 1.2);
    }
  }
  const g: any = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.halus = 0.1;
  g.bentang = true;
  return g;
};
/* gumpalan daun atau batu: bola yang permukaannya naik turun. k = seberapa kasar, d = kehalusan */
const gumpal = (r, k = 0.16, a = 1, d = 1, halus = -1) => {
  const g: any = new T.IcosahedronGeometry(r, d),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      f = 1 + (rnd(Math.round((x / r) * 40) * 3.1 + Math.round((y / r) * 40) * 7.7 + Math.round((z / r) * 40) * 5.3 + a) - 0.5) * 2 * k;
    p.setXYZ(i, x * f, y * f, z * f);
  }
  g.halus = halus;
  return g;
};
/* selaput sayap: bidang datar dari beberapa titik, terlihat dari dua sisi. wingG = sayap kanan, m = warna selaputnya, k = warna tulangnya */
const fin = (...p) => {
  const a = [],
    g = new T.BufferGeometry();
  for (let i = 1; i < p.length - 1; i++) a.push(...p[0], ...p[i], ...p[i + 1], ...p[0], ...p[i + 1], ...p[i]);
  g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
  return g;
};

/* memindahkan sekumpulan bagian sekaligus. Letak bagiannya dihitung dari titik kumpulannya */
const taruh = (l, p = [0, 0, 0], ry = 0, k = 1) => {
  const m = new T.Matrix4().compose(
    new T.Vector3(p[0], p[1], p[2]),
    new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)),
    new T.Vector3(k, k, k)
  );
  return l.map(b => [b[0], b[1], b[2], b[3], b[4], b[5], b[6] ? m.clone().multiply(b[6]) : m]);
};
/* penyusun bentuk bebas dari bidang segi empat. arah = ke mana bidangnya harus menghadap, uv = letak tiap sudut di teksturnya dalam petak */
const bidang = () => {
  const p = [],
    t = [],
    q1 = new T.Vector3(),
    q2 = new T.Vector3();
  return {
    segi(l, arah, uv = l.map(e => [e[0] + e[2], e[1]])) {
      q1.set(l[1][0] - l[0][0], l[1][1] - l[0][1], l[1][2] - l[0][2]);
      q2.set(l[2][0] - l[0][0], l[2][1] - l[0][1], l[2][2] - l[0][2]);
      const n = q1.cross(q2),
        balik = n.x * arah[0] + n.y * arah[1] + n.z * arah[2] < 0;
      for (let i = 1; i < l.length - 1; i++)
        for (const k of balik ? [0, i + 1, i] : [0, i, i + 1]) {
          p.push(...l[k]);
          t.push(...uv[k]);
        }
    },
    jadi(halus = 0.72) {
      const g: any = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(t, 2));
      g.halus = halus;
      g.bentang = g.atap = true;
      return g;
    }
  };
};
/* atap pelana yang tebal. Lerengnya melengkung ke luar di tepi bawah dan bubungannya sedikit melendut di tengah, seperti rumah tua. w = lebar, h = tinggi, d = panjang, t = tebal */
const atap = (w, h, d, t = 0.12, lendut = 0.07) => {
  const o = bidang(),
    z = d / 2,
    N = 4,
    L = [
      [w / 2, 0],
      [w * 0.25, h * 0.42],
      [0, h]
    ],
    S = [0];
  for (let i = 1; i < 3; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const ti = (s, i, j, b = 0) => {
    const k = (2 * j) / N - 1;
    return [s * L[i][0], L[i][1] + lendut * [0.25, 0.6, 1][i] * (k * k - 0.35) - b, k * z];
  };
  for (const s of [1, -1]) {
    for (let j = 0; j < N; j++) {
      const u = [(j * d) / N, ((j + 1) * d) / N];
      for (let i = 0; i < 2; i++) {
        o.segi(
          [ti(s, i, j), ti(s, i, j + 1), ti(s, i + 1, j + 1), ti(s, i + 1, j)],
          [s, 1, 0],
          [
            [u[0], S[i]],
            [u[1], S[i]],
            [u[1], S[i + 1]],
            [u[0], S[i + 1]]
          ]
        );
        o.segi([ti(s, i, j, t), ti(s, i, j + 1, t), ti(s, i + 1, j + 1, t), ti(s, i + 1, j, t)], [-s, -1, 0]);
      }
      o.segi(
        [ti(s, 0, j), ti(s, 0, j + 1), ti(s, 0, j + 1, t), ti(s, 0, j, t)],
        [s, 0, 0],
        [
          [u[0], 0.1],
          [u[1], 0.1],
          [u[1], 0],
          [u[0], 0]
        ]
      );
    }
    for (const [j, a] of [
      [0, -1],
      [N, 1]
    ])
      for (let i = 0; i < 2; i++)
        o.segi(
          [ti(s, i, j), ti(s, i + 1, j), ti(s, i + 1, j, t), ti(s, i, j, t)],
          [0, 0, a],
          [
            [S[i], 0.1],
            [S[i + 1], 0.1],
            [S[i + 1], 0],
            [S[i], 0]
          ]
        );
  }
  return o.jadi();
};
/* atap limas persegi yang melengkung. p = lebar puncaknya (0 = lancip) */
const limas = (w, h, d = w, t = 0.12, p = 0) => {
  const o = bidang(),
    R = [
      [1, 0],
      [0.54, 0.4],
      [p, 1]
    ],
    ti = (i, a, b, y = 0) => [(a * w * R[i][0]) / 2, h * R[i][1] + (i ? 0 : 0.07) - y, (b * d * R[i][0]) / 2],
    /* sudut atapnya terangkat sedikit, tengahnya tidak */ tg = (i, a, b, y = 0) => [
      (a * w * R[i][0]) / 2,
      h * R[i][1] - y,
      (b * d * R[i][0]) / 2
    ];
  for (const [ax, az] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ]) {
    const q = (i, k, y = 0) => (k ? ti(i, ax || k, az || k, y) : tg(i, ax, az, y)),
      len = ax ? d : w,
      s1 = Math.hypot((ax ? w : d) * 0.23, h * 0.4),
      s2 = s1 + Math.hypot((ax ? w : d) * (0.54 - p) * 0.5, h * 0.6),
      S = [0, s1, s2];
    for (const k of [-1, 1]) {
      for (let i = 0; i < 2; i++)
        o.segi(
          [q(i, 0), q(i, k), q(i + 1, k), q(i + 1, 0)],
          [ax, 1, az],
          [
            [0, S[i]],
            [(k * len * R[i][0]) / 2, S[i]],
            [(k * len * R[i + 1][0]) / 2, S[i + 1]],
            [0, S[i + 1]]
          ]
        );
      o.segi(
        [q(0, 0), q(0, k), q(0, k, t), q(0, 0, t)],
        [ax, 0, az],
        [
          [0, 0.1],
          [(k * len) / 2, 0.1],
          [(k * len) / 2, 0],
          [0, 0]
        ]
      );
    }
  }
  o.segi([ti(0, -1, -1, t), ti(0, 1, -1, t), ti(0, 1, 1, t), ti(0, -1, 1, t)], [0, -1, 0]);
  if (p) o.segi([ti(2, -1, -1), ti(2, 1, -1), ti(2, 1, 1), ti(2, -1, 1)], [0, 1, 0]);
  return o.jadi(0.8);
};
/* atap kerucut melengkung untuk menara */
const kerucut = (r, h, n = 10, t = 0.1) => {
  const o = bidang(),
    R = [
      [1, 0],
      [0.55, 0.38],
      [0, 1]
    ],
    K = Math.max(1, Math.round((r * 4.4) / 1.6)) * 1.6,
    ti = (i, k, y = 0) => [Math.sin((k / n) * PI * 2 + PI) * r * R[i][0], h * R[i][1] - y, Math.cos((k / n) * PI * 2 + PI) * r * R[i][0]],
    s1 = Math.hypot(r * 0.45, h * 0.38),
    S = [0, s1, s1 + Math.hypot(r * 0.55, h * 0.62)];
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) / n) * PI * 2 + PI,
      u = [(k / n) * K, ((k + 1) / n) * K],
      m = [Math.sin(a), 0.6, Math.cos(a)];
    o.segi([ti(0, k), ti(0, k + 1), ti(1, k + 1), ti(1, k)], m, [
      [u[0], 0],
      [u[1], 0],
      [u[1], S[1]],
      [u[0], S[1]]
    ]);
    o.segi([ti(1, k), ti(1, k + 1), ti(2, k)], m, [
      [u[0], S[1]],
      [u[1], S[1]],
      [(u[0] + u[1]) / 2, S[2]]
    ]);
    o.segi(
      [ti(0, k), ti(0, k + 1), ti(0, k + 1, t), ti(0, k, t)],
      [m[0], 0, m[2]],
      [
        [u[0], 0.1],
        [u[1], 0.1],
        [u[1], 0],
        [u[0], 0]
      ]
    );
    o.segi([ti(0, k, t), ti(0, k + 1, t), [0, h * 0.25, 0]], [0, -1, 0]);
  }
  return o.jadi(0.5);
};
/* kain panji: persegi dengan ujung bawah terbelah, terlihat dari dua sisi. Tergantung dari titik atasnya */
const panji = (w, h) => {
  const o = bidang(),
    a = w / 2,
    l = [
      [
        [-a, 0, 0],
        [0, 0, 0],
        [0, -h * 0.8, 0],
        [-a, -h, 0]
      ],
      [
        [0, 0, 0],
        [a, 0, 0],
        [a, -h, 0],
        [0, -h * 0.8, 0]
      ]
    ];
  for (const s of l)
    for (const z of [1, -1])
      o.segi(
        s.map(([x, y]) => [x, y, z * 0.012]),
        [0, 0, z]
      );
  const g = o.jadi();
  g.atap = false;
  return g;
};
/* kotak bersudut tumpul, untuk badan dan kepala hewan. Alasnya di 0 seperti bx */
const tumpul = (w, h, d) => {
  const g: any = new T.IcosahedronGeometry(1, 1),
    p = g.attributes.position,
    q = v => Math.sign(v) * Math.abs(v) ** 0.55;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, (q(p.getX(i)) * w) / 1.85, (q(p.getY(i)) * h) / 1.85 + h / 2, (q(p.getZ(i)) * d) / 1.85);
  g.halus = 0.2;
  return g;
};

export {
  PI,
  Q,
  atap,
  bidang,
  bx,
  c,
  col,
  cone,
  corners,
  cy,
  fin,
  gable,
  gumpal,
  ico,
  kerucut,
  limas,
  mk,
  panji,
  ringkas,
  rnd,
  rok,
  taruh,
  tumpul
};
