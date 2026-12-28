/* Membagi peta menjadi potongan persegi, supaya yang di luar layar tidak ikut digambar. */
import * as T from 'three';
import { MAT, MATI } from './model';
import { cam, eye, scene } from './adegan';
import { R } from './render';

/* CH = sisi potongan tanah, laut, dan pohon. Tanaman kecil memakai potongan satu setengah kali lebih lebar, karena jenisnya banyak dan tiap jenis menjadi satu perintah gambar */
export const CH = 28;

export const inst: (...a: any[]) => any = (g, n, sh = true, to = scene) => {
  const o = new T.InstancedMesh(g, MATI, n);
  /* semua instanced wajib punya warna karena berbagi satu material */ o.instanceColor = new T.InstancedBufferAttribute(
    new Float32Array(n * 3).fill(1),
    3
  );
  o.frustumCulled = to !== scene;
  o.castShadow = sh;
  o.receiveShadow = true;
  to.add(o);
  return o;
};
/* mengelompokkan benda menurut potongannya */
export const parts: (l: any[], s?: number) => [string, any[]][] = (l, s = CH) => {
  const m = new Map();
  for (const e of l) {
    const k = Math.floor(e.x / s) + ',' + Math.floor(e.z / s);
    m.has(k) ? m.get(k).push(e) : m.set(k, [e]);
  }
  return [...m];
};
/* geometri yang sama dengan g, tetapi punya batas sendiri untuk potongan k */
export const shell = (g, k, s = CH) => {
  const [a, b] = k.split(',').map(Number),
    o = new T.BufferGeometry();
  o.index = g.index;
  o.attributes = g.attributes;
  o.boundingSphere = new T.Sphere(new T.Vector3((a + 0.5) * s, 1.5, (b + 0.5) * s), s * 0.71 + 3);
  return o;
};
/* o memakai geometri g hanya saat bayangannya digambar. Daftar gambarnya sudah disusun sebelum itu, jadi yang terlihat di layar tetap bentuk aslinya */
/* lihat.jauh = kamera di atas 120 petak: pohon tidak berbayangan (tanah di bawahnya memang sudah gelap), dan tanaman kecil tidak digambar.
   lihat.bentuk = bentuk pohon dan batu yang dipakai, urutannya sama dengan o.bentuk2 (0 asli, sampai 3 paling sederhana). lihat.ringkas = pasukan memakai bentuk ringkas.
   BATAS = mulai jarak berapa bentuk 1, 2, 3, dan pasukan ringkas dipakai, untuk tiap tingkat kualitas di mutu.ts. Kembali lagi 4 petak lebih dekat, supaya tidak bolak-balik di batasnya */
const BATAS = [
  [90, 999, 999, 100],
  [70, 150, 999, 75],
  [0, 48, 150, 40],
  [0, 30, 90, 0],
  [0, 0, 85, 0]
];
export const lihat = { jauh: false, bentuk: 0, ringkas: false, ganti: [] as ((v: boolean) => void)[] };
let mutu = 0;
export const aturMutu = l => {
  mutu = l;
  pakai = null;
  aturJauh();
};
export const aturJauh = () => {
  const lewat = (b, ya) => eye.d >= (ya && b ? b - 4 : b),
    [b1, b2, b3, b4] = BATAS[mutu],
    v = lewat(120, lihat.jauh),
    b = lewat(b3, lihat.bentuk > 2) ? 3 : lewat(b2, lihat.bentuk > 1) ? 2 : lewat(b1, lihat.bentuk > 0) ? 1 : 0;
  lihat.ringkas = lewat(b4, lihat.ringkas);
  if (v === lihat.jauh && b === lihat.bentuk) return;
  lihat.jauh = v;
  lihat.bentuk = b;
  for (const f of lihat.ganti) f(v);
  pakai = null;
};
let berbayang: any[] = [];
export const bayangan = (o, g) => {
  o.bayang = g;
};
/* Peta besar punya ribuan potongan diam, dan memeriksa semuanya tiap gambar itu berat. pilihDekat menyisakan yang ada di layar dan TEPI petak di sekitarnya, lalu memilih ulang hanya kalau kameranya sudah cukup bergeser.
   G = grup peta yang sedang dipakai, G.semua = semua potongannya */
const TEPI = 34,
  F = new T.Frustum(),
  Mx = new T.Matrix4(),
  bola = new T.Sphere();
let pakai: any = null;
/* Menggambar ribuan pohon satu per satu berat di kartu grafis lemah, walau bentuknya sederhana. Di bentuk 2 dan 3, semua pohon di satu potongan digabung menjadi satu benda diam (o.gb).
   Kalau ada pohon di potongan itu yang bergoyang atau tumbang, potongannya digambar satu per satu lagi, dan digabung ulang setelah dua detik tenang */
let gabungan: [any, number][] = [];
const gabung = o => {
  const s = lihat.bentuk,
    v = o.instanceMatrix.version;
  o.gb ??= [];
  let m = o.gb[s];
  if (m && m.v === v) return m;
  const g = o.bentuk2[s],
    { position: P, normal: Y, color: K, bahan: B } = g.attributes,
    I = g.index.array,
    E = o.instanceMatrix.array,
    C = o.instanceColor.array,
    ada: number[] = [];
  for (let i = 0; i < o.count; i++) if (E[i * 16 + 5]) ada.push(i);
  const n = P.count,
    [p, y, k, b] = [0, 0, 0, 0].map(() => new Float32Array(ada.length * n * 3)),
    x = new Uint32Array(ada.length * I.length);
  ada.forEach((i, q) => {
    const e = i * 16;
    for (let j = 0; j < n; j++) {
      const t = (q * n + j) * 3,
        [a, c, d] = [P.array[j * 3], P.array[j * 3 + 1], P.array[j * 3 + 2]],
        [u, w, z] = [Y.array[j * 3], Y.array[j * 3 + 1], Y.array[j * 3 + 2]];
      let l = 0;
      for (let r = 0; r < 3; r++) {
        p[t + r] = E[e + r] * a + E[e + 4 + r] * c + E[e + 8 + r] * d + E[e + 12 + r];
        y[t + r] = E[e + r] * u + E[e + 4 + r] * w + E[e + 8 + r] * z;
        l += y[t + r] ** 2;
        k[t + r] = K.array[j * 3 + r] * C[i * 3 + r];
        b[t + r] = B.array[j * 3 + r];
      }
      l = Math.sqrt(l) || 1;
      for (let r = 0; r < 3; r++) y[t + r] /= l;
    }
    for (let j = 0; j < I.length; j++) x[q * I.length + j] = I[j] + q * n;
  });
  const h = new T.BufferGeometry();
  h.setIndex(new T.BufferAttribute(x, 1));
  h.setAttribute('position', new T.BufferAttribute(p, 3));
  h.setAttribute('normal', new T.BufferAttribute(y, 3));
  h.setAttribute('color', new T.BufferAttribute(k, 3));
  h.setAttribute('bahan', new T.BufferAttribute(b, 3));
  h.boundingSphere = g.boundingSphere;
  if (m) {
    m.geometry.dispose();
    m.geometry = h;
  } else {
    m = o.gb[s] = new T.Mesh(h, MAT);
    m.matrixAutoUpdate = false;
    m.receiveShadow = true;
  }
  m.v = v;
  return m;
};
/* tiap gambar: potongan yang pohonnya sedang berubah memakai yang satu per satu */
const periksaGabungan = (G: any) => {
  const t = performance.now();
  for (const [o, i] of gabungan) {
    const v = o.instanceMatrix.version;
    if (v !== o.vg) {
      o.vg = v;
      o.tg = t;
      G.children[i] = o;
    } else if (G.children[i] === o && t - o.tg > 2000) G.children[i] = gabung(o);
  }
};
const dulu = [0, 0, 0, 0, 0, 0, 0, 0, 0];
export const pilihDekat = (G: any) => {
  const p = cam.position,
    q = cam.quaternion;
  if (
    pakai === G &&
    Math.hypot(p.x - dulu[0], p.y - dulu[1], p.z - dulu[2]) < TEPI * 0.4 &&
    Math.abs(q.x * dulu[3] + q.y * dulu[4] + q.z * dulu[5] + q.w * dulu[6]) > 0.99995 &&
    cam.aspect === dulu[7] &&
    cam.fov === dulu[8]
  ) {
    periksaGabungan(G);
    return;
  }
  pakai = G;
  [p.x, p.y, p.z, q.x, q.y, q.z, q.w, cam.aspect, cam.fov].forEach((v, i) => (dulu[i] = v));
  cam.updateMatrixWorld();
  F.setFromProjectionMatrix(Mx.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  G.children = G.semua.filter(o => {
    if (!o.frustumCulled || !o.geometry) return true;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    bola.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
    bola.radius += TEPI;
    return F.intersectsSphere(bola);
  });
  for (const o of G.children)
    if (o.tanah) {
      o.geometry = o.tanah[mutu > 2 && lihat.bentuk > 1 ? 1 : 0];
      o.material = o.tanah[mutu > 2 ? 3 : 2];
    } else if (o.bentuk2) {
      o.geometry = o.bentuk2[lihat.bentuk];
      o.castShadow = !lihat.jauh;
    }
  gabungan = [];
  if (lihat.bentuk > 1)
    G.children.forEach((o, i) => {
      if (!o.pohon) return;
      /* yang belum pernah digambar langsung digabung */
      if (o.vg === undefined) o.vg = o.instanceMatrix.version;
      if (o.tg === undefined) o.tg = -1e9;
      gabungan.push([o, i]);
    });
  periksaGabungan(G);
  berbayang = lihat.jauh ? [] : G.children.filter(o => o.bayang);
};
const gambarBayangan = R.shadowMap.render;
R.shadowMap.render = (...a) => {
  for (const o of berbayang) [o.geometry, o.bayang] = [o.bayang, o.geometry];
  gambarBayangan.apply(R.shadowMap, a);
  for (const o of berbayang) [o.geometry, o.bayang] = [o.bayang, o.geometry];
};
