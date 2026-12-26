/* Garis batas wilayah di tanah, dengan warna kerajaannya. Wilayah sekutu menyatu, jadi tidak ada garis di antaranya.
   Dihitung ulang hanya kalau bangunan atau aliansinya berubah, paling sering sedetik sekali, dan digambar sebagai satu benda */
import { kini } from '../inti/kini';
import { SIDES, hueOf, mates } from '../inti/kerajaan';
import * as T from 'three';
import { col } from './model';
import { scene } from './adegan';
import { openR } from '../main/bangunan';

const garis = new T.Mesh(
  new T.BufferGeometry(),
  new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    toneMapped: false,
    depthWrite: false,
    side: T.DoubleSide
  })
);
garis.renderOrder = 1;
garis.frustumCulled = false;
garis.visible = false;
scene.add(garis);

const LEBAR = 0.5,
  KREM = 0.28,
  krem = col('#fff1cf'),
  JAUH = -3;
let sig = '',
  cek = 0;
/* tiap titik petak menyimpan dua kelompok terkuat (v = jarak ke tepi wilayahnya, positif = di dalam). Garisnya ditarik di titik yang nilainya nol, jadi lengkungnya halus */
const hitung = L => {
  const M = kini.N + 1,
    v1 = new Float32Array(M * M).fill(JAUH),
    v2 = new Float32Array(M * M).fill(JAUH),
    g1 = new Int16Array(M * M).fill(-1),
    g2 = new Int16Array(M * M).fill(-1),
    yg = new Int16Array(M * M),
    /* kelompok = nomor kerajaan terkecil di aliansinya */ kel = {};
  for (const b of L) {
    const f = b.foe || 0;
    kel[f] ??= Math.min(...L.map(q => q.foe || 0).filter(q => mates(q, f)));
  }
  let x0 = M,
    z0 = M,
    x1 = 0,
    z1 = 0;
  for (const b of L) {
    const r = openR(b),
      f = b.foe || 0,
      g = kel[f],
      a0 = Math.max(0, Math.floor(b.i - r - 2)),
      c0 = Math.max(0, Math.floor(b.j - r - 2)),
      a1 = Math.min(M - 1, Math.ceil(b.i + b.s + r + 2)),
      c1 = Math.min(M - 1, Math.ceil(b.j + b.s + r + 2));
    x0 = Math.min(x0, a0);
    z0 = Math.min(z0, c0);
    x1 = Math.max(x1, a1);
    z1 = Math.max(z1, c1);
    for (let j = c0; j <= c1; j++) {
      const dz = j < b.j ? b.j - j : j > b.j + b.s ? j - b.j - b.s : 0;
      for (let i = a0; i <= a1; i++) {
        const n = j * M + i,
          dx = i < b.i ? b.i - i : i > b.i + b.s ? i - b.i - b.s : 0,
          v = r - Math.sqrt(dx * dx + dz * dz);
        if (v <= JAUH) continue;
        if (g1[n] === g || v > v1[n]) {
          if (v <= v1[n]) continue;
          if (g1[n] !== g) {
            v2[n] = v1[n];
            g2[n] = g1[n];
          }
          v1[n] = v;
          g1[n] = g;
          yg[n] = f;
        } else if (v > v2[n]) {
          v2[n] = v;
          g2[n] = g;
        }
      }
    }
  }
  const p = [],
    c = [],
    warna = {},
    /* di dalam wilayah kelompoknya sendiri, jauh dari yang lain */ dalam = n => v1[n] > 0 && v1[n] > v2[n],
    nilai = (g, i, j) => {
      const n = Math.max(0, Math.min(M - 1, j)) * M + Math.max(0, Math.min(M - 1, i)),
        sendiri = g1[n] === g;
      return (sendiri ? v1[n] : g2[n] === g ? v2[n] : JAUH) - Math.max(0, sendiri ? v2[n] : v1[n]);
    },
    /* titik potong di sisi petak dari (i,j) ke (a,b), dan titik di dalamnya sejauh LEBAR. Dua petak yang bersebelahan mendapat titik yang sama, jadi sambungannya rapat */
    potong = (g, i, j, a, b) => {
      const u = nilai(g, i, j),
        w = nilai(g, a, b),
        t = u / (u - w),
        gx = nilai(g, i + 1, j) - nilai(g, i - 1, j) + nilai(g, a + 1, b) - nilai(g, a - 1, b),
        gz = nilai(g, i, j + 1) - nilai(g, i, j - 1) + nilai(g, a, b + 1) - nilai(g, a, b - 1),
        h = LEBAR / (Math.hypot(gx, gz) || 1),
        x = i + (a - i) * t,
        z = j + (b - j) * t;
      return [x, z, x + gx * h, z + gz * h];
    };
  for (let j = z0; j < z1; j++)
    for (let i = x0; i < x1; i++) {
      /* kebanyakan petak ada di tengah atau di luar wilayah, jadi dilewati tanpa hitungan */
      const n = j * M + i,
        s = g1[n],
        d = v1[n] > 0;
      if (!d && v1[n + 1] <= 0 && v1[n + M] <= 0 && v1[n + M + 1] <= 0) continue;
      if (d && s === g1[n + 1] && s === g1[n + M] && s === g1[n + M + 1] && dalam(n) && dalam(n + 1) && dalam(n + M) && dalam(n + M + 1))
        continue;
      const T4 = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1]
      ];
      let isi = 0,
        dulu = -1;
      for (const [a, b] of T4) {
        const n = b * M + a,
          g = v1[n] > 0 ? g1[n] : -1;
        if (g < 0 || g === dulu) continue;
        /* petak yang sama dihitung sekali untuk tiap kelompok */
        if (isi & (1 << (g & 31))) continue;
        isi |= 1 << (g & 31);
        dulu = g;
        const P = [];
        for (let k = 0; k < 4; k++) {
          const [a, b] = T4[k],
            [d, e] = T4[(k + 1) % 4];
          if (nilai(g, a, b) > 0 !== nilai(g, d, e) > 0) P.push(a + b < d + e ? potong(g, a, b, d, e) : potong(g, d, e, a, b));
        }
        const k = (warna[yg[n]] ??= col(hueOf({ foe: yg[n] })));
        for (let q = 0; q + 1 < P.length; q += 2) {
          const [A, B] = [P[q], P[q + 1]];
          /* tepi luarnya krem supaya tidak tertukar dengan jalan tanah */
          for (const [s, e, w] of [
            [0, KREM, krem],
            [KREM, 1, k]
          ] as any) {
            const t = (Q, h) => [Q[0] + (Q[2] - Q[0]) * h, 0, Q[1] + (Q[3] - Q[1]) * h];
            p.push(...t(A, s), ...t(A, e), ...t(B, s), ...t(B, s), ...t(A, e), ...t(B, e));
            for (let l = 0; l < 6; l++) c.push(w.r, w.g, w.b);
          }
        }
      }
    }
  garis.geometry.dispose();
  const g = (garis.geometry = new T.BufferGeometry());
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  garis.position.y = 0.14;
};
/* dipanggil tiap gambar */
const batas = dt => {
  if ((cek -= dt) > 0) return;
  cek = 1;
  garis.visible = !kini.demo && kini.bots.length > 0;
  if (!garis.visible) {
    sig = '';
    return;
  }
  const L = kini.blds.filter(b => b.done && !b.duel && !b.dead && !b.pg && !b.kc && b.foe !== 1),
    s =
      kini.N +
      L.map(b => `${b.id},${b.i},${b.j},${b.lv || 0}`).join(';') +
      Object.values(SIDES)
        .map((P: any) => P.team + '.' + P.col)
        .join();
  if (s === sig) return;
  sig = s;
  hitung(L);
};
export { batas };
