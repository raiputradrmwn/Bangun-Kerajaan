/* Rumput, bunga, semak, dan batu kecil. Semuanya hiasan: tidak menghalangi jalan, tidak ikut disimpan, dan letaknya selalu sama di peta yang sama. */
import * as T from 'three';
import { kini } from '../inti/kini';
import { hash, hgt, noise, rng } from '../peta/peta';
import { HEMAT } from './alam';
import { GEO } from './model';
import { CH, inst, lihat, parts, shell } from './potongan';

/* di kualitas gambar ringan, tanaman kecil tidak digambar */
const KECIL = ['tuft', 'ilalang', 'bungaPutih', 'bungaKuning', 'bungaUngu'],
  kecil: any[] = [];
let hias = true;
const tampak = m => (m.visible = !lihat.jauh && (hias || !m.kecil));
export const hiasan = v => {
  hias = v;
  kecil.forEach(tampak);
};
lihat.ganti.push(() => kecil.forEach(tampak));
/* peta yang dibuang tidak boleh tetap tersimpan di sini */
export const buangTanaman = g => {
  let n = 0;
  for (const m of kecil) if (m.peta !== g) kecil[n++] = m;
  kecil.length = n;
};
const D = new T.Object3D(),
  KOSONG = new T.Matrix4().makeScale(0, 0, 0);

/* P dan B = titik dan bobot lembar tanah (lihat panggung.ts), W titik tiap baris, sudutnya di A */
export const tanam = (w, G, P: Float32Array, B: Float32Array, W: number, A: number) => {
  const { N } = w,
    r = rng(5),
    f = (N / 76) ** 2,
    hutan = new Set(w.trees.map(t => t.j * N + t.i)),
    L: Record<string, any[]> = {},
    /* s = ukuran, y = tinggi tanahnya */
    taruh = (k, x, z, s, y = hgt(x, z)) => (L[k] ??= []).push({ x, z, y, s, a: hash(x * 97, z * 89) * 6.3 }),
    kosong = (x, z) => kini.land(x, z) >= 0.18 && kini.dirt(x, z) >= 0.4 && !hutan.has(Math.floor(z) * N + Math.floor(x));
  /* rumput dan batu tersebar rata, bunga hanya di padang tertentu: satu padang satu warna, dan makin ke tengah makin rapat */
  const sebar = (n, f2) => {
    for (let c = 0, q = 0; q < n * f && c < 24 * n * f; c++) {
      const x = r() * N,
        z = r() * N;
      if (f2(x, z)) q++;
    }
  };
  sebar(430, (x, z) => kosong(x, z) && taruh('tuft', x, z, 0.75 + r() * 0.65));
  sebar(46, (x, z) => kosong(x, z) && taruh('rock', x, z, 0.77 + r() * 0.77));
  sebar(200, (x, z) => {
    const v = noise(x * 0.17 + 31, z * 0.17 + 5);
    if (v < 0.6 || r() > (v - 0.56) * 5 || !kosong(x, z)) return false;
    const j = noise(x * 0.028 + 90, z * 0.028 + 14);
    taruh(j < 0.42 ? 'bungaKuning' : j < 0.6 ? 'bungaPutih' : 'bungaUngu', x, z, 0.85 + r() * 0.5);
    return true;
  });
  /* semak menempel di tepi hutan, di petak kosong sebelah pohon */
  for (const t of w.trees) {
    const h = hash(t.n, 4241);
    if (h > 0.4) continue;
    const [a, b] = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ][Math.floor(h * 10)],
      x = t.x + a * (0.86 + hash(t.n, 77) * 0.28),
      z = t.z + b * (0.86 + hash(t.n, 78) * 0.28);
    if (kosong(x, z)) taruh('semak', x, z, 1.05 + hash(t.n, 79) * 0.5);
  }
  /* pantai dan tepi danau: ilalang di batas pasir dan rumput, batu di air dangkal */
  for (let n = 0; n < W * W; n++) {
    const p = B[n * 3 + 2],
      y = P[n * 3 + 1];
    if (p <= 0) continue;
    const x = P[n * 3],
      z = P[n * 3 + 2],
      h = hash(n, 313),
      g = noise(x * 0.2 + 8, z * 0.2 + 61);
    if (p < 0.95 && g > 0.5 && h < 0.42) taruh('ilalang', x, z, 0.75 + hash(n, 5) * 0.5, y);
    else if (y > -0.95 && y < -0.1 && g < 0.42 && h < 0.05) taruh('rock', x, z, 1 + hash(n, 6) * 1.5, y - 0.04);
  }
  const semua = [];
  /* yang jumlahnya sedikit memakai potongan lebih lebar */
  for (const k in L) {
    const sisi = CH * (['rock', 'semak', 'ilalang'].includes(k) ? 3 : 1.5);
    for (const [q, l] of parts(L[k], sisi)) {
      const m = inst(shell(GEO[k], q, sisi), l.length, k === 'rock', G);
      if (HEMAT[k]) {
        const h = shell(HEMAT[k], q, sisi);
        m.bentuk2 = [m.geometry, h, h, h];
      }
      m.kecil = KECIL.includes(k);
      m.peta = G;
      kecil.push(m);
      tampak(m);
      l.forEach((e, i) => {
        D.position.set(e.x, e.y, e.z);
        D.rotation.set(0, e.a, 0);
        D.scale.setScalar(e.s);
        D.updateMatrix();
        m.setMatrixAt(i, D.matrix);
        const a = Math.floor(e.x),
          b = Math.floor(e.z);
        if (a >= 0 && b >= 0 && a < N && b < N) semua.push({ m, i, n: b * N + a, M: D.matrix.clone(), tutup: false });
      });
    }
  }
  return semua;
};
/* tanaman di bawah bangunan dan tambang disembunyikan, lalu muncul lagi kalau bangunannya hilang */
let jeda = 0,
  giliran = 0,
  daftar: any[] = [];
export const rapikanTanaman = dt => {
  if ((jeda -= dt) > 0) return;
  jeda = 0.03;
  /* sepersepuluh daftar tiap kali, supaya tidak menumpuk di satu gambar */
  const n = Math.ceil(daftar.length / 10);
  for (let q = 0; q < n; q++) {
    const e = daftar[(giliran = (giliran + 1) % daftar.length)];
    const o = kini.occ[e.n],
      t = !!o && o.k !== 'tree';
    if (t === e.tutup) continue;
    e.tutup = t;
    e.m.setMatrixAt(e.i, t ? KOSONG : e.M);
    e.m.instanceMatrix.needsUpdate = true;
  }
};
/* dipanggil setMap: peta yang sedang terlihat */
export const pakaiTanaman = l => {
  daftar = l;
  jeda = 0;
};
