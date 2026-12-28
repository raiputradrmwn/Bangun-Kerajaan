/* Menggambar pasukan sekaligus. Tiap unit terdiri dari beberapa bagian (badan, lengan, kaki), dan dulu tiap bagian menjadi satu perintah gambar.
   Sekarang semua bagian dengan bentuk yang sama digambar dalam satu perintah, jadi 300 unit hanya butuh beberapa puluh perintah. */
import * as T from 'three';
import { MAT, MATI } from './model';
import { cam, scene } from './adegan';
import { lihat } from './potongan';
import { ringkas } from './bentuk';

const barisan = new Set<any>(),
  kelompok = new Map<any, any>(),
  kelompokCermin = new Map<any, any>(),
  kembar = new Map<any, any>([[MAT, MATI]]),
  layar = new T.Frustum(),
  M = new T.Matrix4(),
  bola = new T.Sphere();

/* memasang dan melepas model unit. hilang juga dipakai untuk benda lain yang ada di adegan biasa */
export const tampil = m => barisan.add(m);
export const hilang = m => {
  if (!barisan.delete(m)) scene.remove(m);
};
/* material m punya kembaran i untuk digambar sekaligus. Dipisah karena three.js menyusun ulang material yang dipakai bergantian oleh dua cara gambar */
export const kembarkan = (m, i) => kembar.set(m, i);

const wadah = (g, m, n, cermin) => {
  const o: any = new T.InstancedMesh(g, kembar.get(m) || m, n);
  /* sayap kiri adalah sayap kanan yang dicerminkan. Wadahnya ikut dicerminkan supaya sisi luarnya tetap yang terlihat */ if (cermin)
    o.scale.x = -1;
  o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  o.frustumCulled = false;
  o.castShadow = o.receiveShadow = true;
  scene.add(o);
  return o;
};
const kumpul = o => {
  if (!o.visible) return;
  if (o.isMesh) {
    const cermin = o.scale.x < 0,
      semua = cermin ? kelompokCermin : kelompok,
      g = lihat.ringkas ? ringkas(o.geometry) : o.geometry;
    let l = semua.get(g);
    if (!l) semua.set(g, (l = new Map()));
    let k = l.get(o.material);
    if (!k) l.set(o.material, (k = { n: 0, muat: 16, o: wadah(g, o.material, 16, cermin) }));
    if (k.n === k.muat) {
      const lama = k.o;
      k.o = wadah(g, o.material, (k.muat *= 2), cermin);
      k.o.instanceMatrix.array.set(lama.instanceMatrix.array);
      scene.remove(lama);
      lama.dispose();
    }
    const A = k.o.instanceMatrix.array,
      i = k.n++ * 16;
    A.set(o.matrixWorld.elements, i);
    if (cermin) for (let j = 0; j < 16; j += 4) A[i + j] = -A[i + j];
  }
  for (const c of o.children) kumpul(c);
};
/* dipanggil sekali tiap gambar, tepat sebelum adegannya digambar */
export const susun = () => {
  cam.updateMatrixWorld();
  layar.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (const q of [kelompok, kelompokCermin]) for (const l of q.values()) for (const k of l.values()) k.n = 0;
  for (const m of barisan) {
    if (!m.visible) continue;
    /* dilebihkan supaya bayangan unit di luar layar tetap jatuh ke dalam layar */
    bola.center.copy(m.position);
    bola.radius = 5;
    if (!layar.intersectsSphere(bola)) continue;
    m.updateMatrixWorld();
    kumpul(m);
  }
  for (const q of [kelompok, kelompokCermin])
    for (const l of q.values())
      for (const k of l.values()) {
        k.o.count = k.n;
        k.o.visible = k.n > 0;
        k.o.castShadow = !lihat.jauh;
        if (k.n) {
          k.o.instanceMatrix.updateRange.count = k.n * 16;
          k.o.instanceMatrix.needsUpdate = true;
        }
      }
};
