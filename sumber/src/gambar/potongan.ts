/* Membagi peta menjadi potongan persegi, supaya yang di luar layar tidak ikut digambar. */
import * as T from 'three';
import { MATI } from './model';
import { scene } from './adegan';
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
const berbayang: any[] = [];
export const bayangan = (o, g) => {
  o.bayang = g;
  berbayang.push(o);
};
const gambarBayangan = R.shadowMap.render;
R.shadowMap.render = (...a) => {
  for (const o of berbayang) [o.geometry, o.bayang] = [o.bayang, o.geometry];
  gambarBayangan.apply(R.shadowMap, a);
  for (const o of berbayang) [o.geometry, o.bayang] = [o.bayang, o.geometry];
};
