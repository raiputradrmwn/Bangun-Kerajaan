/* Tanah dan pohon. Laut ada di laut.ts, rumput dan bunga di tanaman.ts. */
import * as T from 'three';
import { kini } from '../inti/kini';
import { EXTRA_GOLD, LINEUP, MAIN_GOLD } from '../data/aturan';
import { CREW, DUMMIES, HALL, LAIRS, MINES, clamp, hash, hgt, noise, siapPeta, world } from '../peta/peta';
import { GEO, col } from './model';
import { materialTanah, materialTanahHemat } from './tekstur';
import { TANAH } from './warna';
import { deep, scene } from './adegan';
import { CH, bayangan, inst, parts, shell } from './potongan';
import { BAYANG, HEMAT, JAUH, TITIK } from './alam';
import { buatLaut } from './laut';
import { buangTanaman, pakaiTanaman, tanam } from './tanaman';

/* tiap pohon sedikit berbeda: terang gelapnya, condong ke kuning atau biru, tinggi, dan lebarnya. Dihitung dari nomornya, jadi letak pohon dan save lama tidak berubah */
const acak = (t, k) => hash(t.n, k * 7919),
  rona = (t, q) => {
    const a = 0.8 + acak(t, 1) * 0.42,
      h = (acak(t, 2) - 0.5) * 0.34 + (t.sp && acak(t, 3) > 0.9 ? 0.32 : 0);
    return q.setRGB(a * (1 + h), a * (1 + h * 0.25), a * (1 - h * 0.7));
  },
  ukur = t => [t.sc * (0.88 + acak(t, 4) * 0.28), t.sc * (0.82 + acak(t, 5) * 0.46)];
const D = new T.Object3D(),
  ZERO = new T.Matrix4().makeScale(0, 0, 0);
/* gambar peta w: tanah, laut, pohon, dan tanaman. Dibagi per CH x CH petak supaya yang di luar layar tidak ikut digambar. Tiap pohon tahu potongannya (c) dan nomornya di situ (q) */
const stage = w => {
  const G = new T.Group(),
    { N } = w,
    burn = w.m.burn;
  {
    /* tanah: satu lembar halus. Warna titik = terang gelapnya saja, bobot = seberapa banyak rumput lebat, tanah, dan pasir di situ. Pencampurannya di tekstur.ts */
    const A = -12,
      M = N + 24,
      W = M + 1,
      rapat = new Float32Array(W * W),
      hangus = col(TANAH.hangus),
      teduhan = col(TANAH.teduhan),
      k = new T.Color(),
      warna = { rumput: col(TANAH.rumput), lebat: col(TANAH.lebat), tanah: col(TANAH.jalan), pasir: col(TANAH.pasir) },
      bahan = materialTanah(warna),
      bahanHemat = materialTanahHemat(warna);
    /* rapat = seberapa tertutup pohon tiap titik tanah. Di bawah pohon tanahnya lebih gelap dan rumputnya lebih lebat */
    for (const t of w.trees) {
      const a = Math.round(t.x - A),
        b = Math.round(t.z - A);
      for (let j = Math.max(0, b - 2); j <= Math.min(M, b + 2); j++)
        for (let i = Math.max(0, a - 2); i <= Math.min(M, a + 2); i++)
          rapat[j * W + i] += Math.max(0, 1 - Math.hypot(i + A - t.x, j + A - t.z) / 2.1) * 0.62;
    }
    const P = new Float32Array(W * W * 3),
      K = new Float32Array(W * W * 3),
      B = new Float32Array(W * W * 3),
      Y = new Float32Array(W * W * 3);
    for (let j = 0, n = 0; j <= M; j++)
      for (let i = 0; i <= M; i++, n += 3) {
        const x = A + i + (hash(i, j * 3) - 0.5) * 0.5,
          z = A + j + (hash(i * 5, j + 9) - 0.5) * 0.5,
          e = kini.land(x, z),
          f = Math.min(1, rapat[n / 3]),
          pasir = clamp((0.19 - e) * 12, 0, 1),
          /* di pasir dan laut jalannya tidak terlihat, jadi tidak perlu dihitung */ q =
            pasir < 1 ? kini.dirt(x, z) + (noise(x * 0.7, z * 0.7) - 0.5) * 2 : 1;
        P[n] = x;
        P[n + 1] = hgt(x, z);
        P[n + 2] = z;
        B[n] = clamp(noise(x * 0.16 + 20, z * 0.16) * 1.7 - 0.5 + f * 0.7, 0, 1);
        B[n + 1] = clamp(0.35 - q * 0.75, 0, 1) * (1 - pasir) * (1 - f * 0.35);
        B[n + 2] = pasir;
        /* gelap terang lebar yang pelan, supaya tanahnya tidak terlihat rata dari jauh */
        k.setScalar(0.86 + noise(x * 0.09 + 5, z * 0.09 + 40) * 0.3);
        if (burn) k.lerp(hangus, burn(x, z) * 0.75);
        k.r *= 1 + (teduhan.r - 1) * f;
        k.g *= 1 + (teduhan.g - 1) * f;
        k.b *= 1 + (teduhan.b - 1) * f;
        if (e < 0.1) k.multiplyScalar(1 - clamp((0.1 - e) * 5, 0, 0.3));
        k.toArray(K, n);
      }
    /* arah permukaan dihitung dari seluruh lembar, jadi tidak ada garis di sambungan potongannya */
    const muka = (i, j) => {
      const a = (j * W + Math.max(0, i - 1)) * 3,
        b = (j * W + Math.min(M, i + 1)) * 3,
        c = (Math.max(0, j - 1) * W + i) * 3,
        d = (Math.min(M, j + 1) * W + i) * 3,
        x = (P[a + 1] - P[b + 1]) / (P[b] - P[a]),
        z = (P[c + 1] - P[d + 1]) / (P[d + 2] - P[c + 2]),
        l = Math.hypot(x, 1, z),
        n = (j * W + i) * 3;
      Y[n] = x / l;
      Y[n + 1] = 1 / l;
      Y[n + 2] = z / l;
    };
    for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) muka(i, j);
    const potong = (sumber, I, J, w, h) => {
      const o = new Float32Array(w * h * 3);
      for (let j = 0; j < h; j++) o.set(sumber.subarray(((J + j) * W + I) * 3, ((J + j) * W + I + w) * 3), j * w * 3);
      return new T.BufferAttribute(o, 3);
    };
    for (let J = 0; J < M; J += CH)
      for (let I = 0; I < M; I += CH) {
        const w = Math.min(CH, M - I) + 1,
          h = Math.min(CH, M - J) + 1,
          x = [],
          g = new T.BufferGeometry();
        for (let j = 0; j < h - 1; j++)
          for (let i = 0; i < w - 1; i++) {
            const n = j * w + i;
            if ((i + j) & 1) x.push(n, n + w, n + 1, n + 1, n + w, n + w + 1);
            else x.push(n, n + w, n + w + 1, n, n + w + 1, n + 1);
          }
        g.setIndex(x);
        g.setAttribute('position', potong(P, I, J, w, h));
        g.setAttribute('normal', potong(Y, I, J, w, h));
        g.setAttribute('color', potong(K, I, J, w, h));
        g.setAttribute('bobot', potong(B, I, J, w, h));
        const o: any = new T.Mesh(g, bahan);
        o.receiveShadow = true;
        /* digambar sesudah pohon dan bangunan, jadi tanah yang tertutup tidak ikut dihitung kartu grafis */
        o.renderOrder = 1;
        /* lembar kasar: kotaknya dua kali lebih lebar, titik-titiknya sama. Dipakai di kualitas paling ringan saat dilihat dari jauh */
        let kasar = g;
        if (w % 2 && h % 2) {
          const y = [];
          for (let j = 0; j < h - 1; j += 2)
            for (let i = 0; i < w - 1; i += 2) {
              const n = j * w + i;
              y.push(n, n + 2 * w, n + 2 * w + 2, n, n + 2 * w + 2, n + 2);
            }
          kasar = new T.BufferGeometry();
          kasar.setIndex(y);
          kasar.attributes = g.attributes;
          g.computeBoundingSphere();
          kasar.boundingSphere = g.boundingSphere;
        }
        o.tanah = [g, kasar, bahan, bahanHemat];
        G.add(o);
      }
    buatLaut(G, P, W, A);
    w.tanaman = tanam(w, G, P, B, W, A);
  }
  {
    /* pohon */ const q = new T.Color();
    for (const [k, l] of parts(w.trees)) {
      /* satu gambar per jenis pohon, ditambah tunggul yang baru dipakai kalau ada pohon tumbang (nomornya qs) */ const n = [0, 0],
        c = {
          a: [GEO.pine, GEO.oak].map((g, i) => {
            const m = l.filter(t => t.sp === i).length;
            if (!m) return null;
            const o = inst(shell(g, k), m, true, G);
            o.pohon = true;
            bayangan(o, shell([BAYANG.pine, BAYANG.oak][i], k));
            o.bentuk2 = [
              o.geometry,
              shell([JAUH.pine, JAUH.oak][i], k),
              shell([HEMAT.pine, HEMAT.oak][i], k),
              shell([TITIK.pine, TITIK.oak][i], k)
            ];
            return o;
          }),
          s: inst(shell(GEO.stump, k), l.length, true, G)
        };
      c.s.visible = false;
      l.forEach((t, i) => {
        t.c = c;
        t.qs = i;
        t.q = n[t.sp]++;
        c.a[t.sp].setColorAt(t.q, rona(t, q));
      });
    }
  }
  /* petanya tidak pernah bergerak, jadi letaknya cukup dihitung sekali. Ini menghemat seribu hitungan tiap gambar */
  G.traverse(o => {
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  });
  G.updateMatrixWorld(true);
  (G as any).semua = G.children;
  return G;
};
/* memakai peta key dengan titik mulai slot. Gambarnya disimpan di WORLD, jadi pindah balik ke peta yang sudah pernah dibuka langsung jadi */
let tampil: any = null;
/* pb = benih susunan petanya. Peta lama dilepas dari kartu grafis, karena susunan yang sama jarang dipakai lagi */
const buang = g => {
  buangTanaman(g);
  for (const o of g.semua) {
    if (!o.isInstancedMesh) {
      o.geometry?.dispose();
      o.tanah?.[0].dispose();
      o.tanah?.[1].dispose();
      continue;
    }
    o.dispose();
    for (const m of o.gb || []) m?.geometry.dispose();
    /* titik dan warnanya dipakai bersama semua potongan, jadi dilepas dulu dari cangkangnya. Yang dibuang hanya cangkangnya */
    for (const s of new Set<any>([o.geometry, o.bayang, ...(o.bentuk2 || [])]))
      if (s) {
        s.index = null;
        s.attributes = {};
        s.dispose();
      }
  }
};
const setMap = (key, slot = 0, used = [], pb = 0) => {
  siapPeta(key, pb);
  const w = world(key),
    m = w.m,
    put = (a, l) => {
      a.length = 0;
      a.push(...l);
    };
  kini.SLOT = clamp(slot, 0, m.spawns.length - 1);
  document.body.classList.toggle('play', !m.dev);
  m.dipakai = 1;
  if (tampil !== w) {
    if (tampil) {
      scene.remove(tampil.g);
      if (tampil.m.opsi) {
        buang(tampil.g);
        tampil.g = null;
      }
    }
    tampil = kini.peta = w;
    kini.MAPK = key;
    /* pulau bundar memakai bingkai bundar */ document.getElementById('mini').classList.toggle('bulat', /^(besar|raya|benua)$/.test(key));
    ({ N: kini.N, occ: kini.occ, dry: kini.dry, trees: kini.trees } = w);
    ({ land: kini.land, dirt: kini.dirt } = m);
    scene.add((w.g ??= stage(w)));
    kini.petaG = w.g;
    pakaiTanaman(w.tanaman);
    deep.position.x = deep.position.z = kini.N / 2;
    deep.scale.setScalar(Math.max(1, (kini.N + 340) / 420));
  }
  /* penjaga titik mulai yang sedang dipakai tidak ikut */ put(
    LAIRS,
    m.lairs.filter(l => l[3] !== kini.SLOT && !used.includes(l[3]))
  );
  put(DUMMIES, m.dummies);
  put(MINES, [...m.spawns.map(s => [...s.mine, MAIN_GOLD]), ...m.extra.map(e => [...e, EXTRA_GOLD])]);
  put(HALL, m.spawns[kini.SLOT].hall);
  put(
    CREW,
    LINEUP.map(([x, z]) => [HALL[0] + x, HALL[1] + z])
  );
};
const drawTree = t => {
  const TM = t.c.a,
    SM = t.c.s,
    m = TM[t.sp];
  if (t.dead && t.fall >= 2) {
    m.setMatrixAt(t.q, ZERO);
  } else {
    const a = t.dead ? Math.min(1, t.fall / 0.8) ** 2 * 1.5 : Math.sin(t.shake * 30) * t.shake * 0.12;
    D.position.set(t.x, t.dead ? -Math.max(0, t.fall - 1.1) * 1.2 : 0, t.z);
    D.rotation.set(0, 0, 0);
    D.rotateY(t.dir || 0);
    D.rotateX(a);
    D.rotateY(t.rot);
    const [w, h] = ukur(t);
    D.scale.set(w, h, w);
    D.updateMatrix();
    m.setMatrixAt(t.q, D.matrix);
  }
  if (t.dead) {
    SM.visible = true;
    D.position.set(t.x, 0, t.z);
    D.rotation.set(0, t.rot, 0);
    D.scale.setScalar(1.1);
    D.updateMatrix();
    SM.setMatrixAt(t.qs, D.matrix);
  } else SM.setMatrixAt(t.qs, ZERO);
  m.instanceMatrix.needsUpdate = SM.instanceMatrix.needsUpdate = true;
};

export { D, ZERO, drawTree, inst, setMap };
