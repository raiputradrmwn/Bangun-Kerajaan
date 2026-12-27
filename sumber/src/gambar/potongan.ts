/* Membagi peta menjadi potongan persegi, supaya yang di luar layar tidak ikut digambar. */
import * as T from 'three';
import { MATI } from './model';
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
/* lihat.jauh = kamera di atas 120 petak: pohon memakai bentuk o.sederhana tanpa bayangan (tanah di bawahnya memang sudah gelap), dan tanaman kecil tidak digambar. Kembali lagi di bawah 116, supaya tidak bolak-balik di batasnya */
export const lihat = { jauh: false, ganti: [] as ((v: boolean) => void)[] };
export const aturJauh = () => {
  const v = eye.d > (lihat.jauh ? 116 : 120);
  if (v === lihat.jauh) return;
  lihat.jauh = v;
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
  )
    return;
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
    if (o.sederhana) {
      o.geometry = lihat.jauh ? o.sederhana : o.asli;
      o.castShadow = !lihat.jauh;
    }
  berbayang = lihat.jauh ? [] : G.children.filter(o => o.bayang);
};
const gambarBayangan = R.shadowMap.render;
R.shadowMap.render = (...a) => {
  for (const o of berbayang) [o.geometry, o.bayang] = [o.bayang, o.geometry];
  gambarBayangan.apply(R.shadowMap, a);
  for (const o of berbayang) [o.geometry, o.bayang] = [o.bayang, o.geometry];
};
