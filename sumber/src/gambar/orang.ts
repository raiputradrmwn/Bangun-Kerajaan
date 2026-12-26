/* Model pasukan manusia. Badan berdiri di titik 0, lengan kanan berputar di bahu [0.26, 0.72, 0], kaki berputar di pinggul [±0.1, 0.32, 0].
   Semua yang berwarna c.red berganti menjadi warna kerajaan. */
import * as T from 'three';
import { PI, Q, bidang, bx, c, cone, cy, gumpal, ico, kerucut, mk, taruh } from './bentuk';

const nol = [0, 0, 0],
  satu = [1, 1, 1],
  KULIT = '#7b5a34',
  BILAH = '#dfe7ec',
  JANGGUT = '#f0ece0';

const kubah = (r, k, y, z = 0, b = 'logam', s = 1) => [
  [new T.SphereGeometry(r, 10, 4, 0, PI * 2, 0, PI / 2), k, [0, y, z], nol, [1, s, 1.05], b],
  [cy(r * 1.04, r * 1.08, 0.045, 10), k, [0, y - 0.03, z], nol, [1, 1, 1.05], b]
];
/* badan: dada, ujung baju yang mengembang, sabuk, dan leher. r = lebar ujung bajunya, y = tinggi ujung bajunya dari tanah */
const tubuh = (k, { baju = k, sabuk = c.tim, b = 'kain', r = 0.27, y = 0.25 } = {}) => [
  [cy(0.2, 0.175, 0.33, 10), k, [0, 0.42, 0], nol, [1.16, 1, 0.92], b],
  [cy(0.175, r, 0.46 - y, 10), baju, [0, y, 0], nol, [1.06, 1, 0.96], 'kain'],
  [cy(0.19, 0.196, 0.07, 10), sabuk, [0, 0.42, 0], nol, [1.08, 1, 0.98], 'kain'],
  [bx(0.085, 0.085, 0.03), c.gold, [0, 0.412, 0.185]]
];
const wajah = (z = 0.01) => [
  [ico(0.178, 1), c.skin, [0, 0.93, z], nol, [0.95, 1.06, 0.95]],
  [ico(0.036), '#dda27b', [0, 0.905, z + 0.172]],
  ...[-1, 1].map(s => [bx(0.036, 0.05, 0.02), c.dk, [s * 0.066, 0.93, z + 0.158]])
];
const janggut = (h, k = JANGGUT, z = 0.13) => [
  [cone(0.12, h, 7), k, [0, 0.89, z], [PI - 0.22, 0, 0], [1, 1, 0.6], 'jerami'],
  [bx(0.15, 0.035, 0.05), k, [0, 0.862, z + 0.045]]
];
/* lengan kiri, menempel di badan */
const kiri = (k, b = 'kain', maju = 0) => [
  [cy(0.062, 0.058, 0.27, 7), k, [-0.27, 0.47, 0.02 + maju * 0.06], [-maju * 0.6, 0, -0.16], satu, b],
  [ico(0.07), c.skin, [-0.315, 0.45, 0.02 + maju * 0.1]]
];
/* lengan kanan yang mengayun: pangkalnya di titik 0 */
const lengan = (k, b = 'kain', sarung = KULIT) => [
  [cy(0.064, 0.058, 0.25, 7), k, [0, -0.22, 0], nol, satu, b],
  [cy(0.066, 0.06, 0.1, 7), sarung, [0, -0.285, 0], nol, satu, b === 'logam' ? 'logam' : 'kain'],
  [ico(0.072), c.skin, [0, -0.31, 0]]
];
const bahu = (k, r = 0.12, b = 'logam') => [-1, 1].map(s => [ico(r, 1), k, [s * 0.265, 0.735, 0], [0, 0, -s * 0.3], [1, 0.72, 1.08], b]);
/* jubah yang melengkung mengikuti punggung. l = lebar di bawah, h = panjangnya */
const jubah = (k, l = 0.62, h = 0.62, y = 0.77) => {
  const o = bidang(),
    N = 4,
    M = 3,
    ti = (i, j) => {
      const u = (i / N) * 2 - 1,
        v = j / M,
        w = 0.21 + (l / 2 - 0.21) * v;
      return [u * w, y - h * v, -0.1 - 0.09 * (1 - u * u) - v * 0.14 + (i % 2 ? 0.02 : -0.02) * v];
    };
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const s = [ti(i, j), ti(i + 1, j), ti(i + 1, j + 1), ti(i, j + 1)],
        uv = s.map(e => [e[0], e[1]]);
      o.segi(s, [0, 0, -1], uv);
      o.segi(
        s.map(e => [e[0], e[1], e[2] + 0.02]),
        [0, 0, 1],
        uv
      );
    }
  const g = o.jadi(0.2);
  return [
    [g, k, nol, nol, satu, 'kain'],
    [cy(0.15, 0.25, 0.09, 9), k, [0, 0.7, -0.01], nol, [1.05, 1, 0.9], 'kain']
  ];
};
/* perisai runcing, menghadap +z. k = warna mukanya, t = warna tepinya */
const perisai = (k, t = c.steel) => {
  const L = [
      [-0.17, 0.2],
      [0, 0.25],
      [0.17, 0.2],
      [0.165, -0.02],
      [0, -0.31],
      [-0.165, -0.02]
    ],
    keping = (s, z, tebal) => {
      const o = bidang();
      L.forEach((a, i) => {
        const b = L[(i + 1) % L.length],
          p = [a[0] * s, a[1] * s, z],
          q = [b[0] * s, b[1] * s, z];
        o.segi([p, q, [0, 0, z + tebal]], [0, 0, 1]);
        o.segi([p, q, [b[0] * s, b[1] * s, z - 0.03], [a[0] * s, a[1] * s, z - 0.03]], [a[0] + b[0], a[1] + b[1], 0]);
        o.segi([p, q, [0, 0, z - 0.03]], [0, 0, -1]);
      });
      return o.jadi(0.8);
    };
  return [
    [keping(1.14, 0, 0.02), t, nol, nol, satu, 'logam'],
    [keping(0.98, 0.02, 0.05), k, nol, nol, satu, 'kain'],
    [ico(0.05, 1), c.gold, [0, 0.02, 0.075]]
  ];
};
/* pedang ke arah +z dari genggaman */
const pedang = (l, g = c.gold, w = 0.06) => [
  [
    cy(w, w * 0.92, l, 4)
      .rotateY(Q)
      .rotateX(PI / 2),
    BILAH,
    [0, -0.31, 0.1],
    nol,
    [1, 0.32, 1],
    'logam'
  ],
  [
    cone(w * 0.92, 0.15, 4)
      .rotateY(Q)
      .rotateX(PI / 2),
    BILAH,
    [0, -0.31, 0.1 + l],
    nol,
    [1, 0.32, 1],
    'logam'
  ],
  [bx(0.27, 0.05, 0.06), g, [0, -0.335, 0.09]],
  [ico(0.045), g, [0, -0.31, -0.14]]
];
const tongkat = (p = 1.25) => [[cy(0.032, 0.026, p, 6).rotateX(PI / 2), c.log, [0, -0.31, 0.68 - p]]];
const busur = (r, k = c.log) => [
  [new T.TorusGeometry(r, 0.032, 5, 12, PI).rotateZ(PI).rotateY(PI / 2), k, [0, -0.22, 0], nol, satu, 'kayu'],
  [cy(0.045, 0.045, 0.16, 6), c.tim, [0, -0.3 - (r - 0.4), 0], nol, satu, 'kain'],
  [bx(0.012, 0.012, r * 2), '#f4ead2', [0, -0.22, 0]],
  ...[-1, 1].map(s => [cone(0.035, 0.09, 5), c.gold, [0, -0.22, s * r]])
];
const tabung = (k = c.tim, b = c.red) => [
  [cy(0.085, 0.07, 0.42, 7), k, [-0.11, 0.44, -0.3], [-0.22, 0, 0.26], satu, 'kain'],
  ...[
    [-0.2, 0.84, -0.4, '#eef4f6'],
    [-0.26, 0.82, -0.36, b],
    [-0.22, 0.83, -0.34, '#eef4f6']
  ].map(([x, y, z, q]: any) => [bx(0.05, 0.14, 0.012), q, [x, y, z], [-0.22, x * 9, 0.26]])
];
/* tudung: kain yang menutup kepala dan terbuka di depan wajah, dengan ujung runcing ke belakang */
const tudung = (k, r = 0.235, h = 0.42) => [
  [kerucut(r, h, 9, 0.02), k, [0, 0.95, -0.05], [-0.34, 0, 0], [1, 1, 1.05], 'kain'],
  [new T.SphereGeometry(0.216, 10, 6, PI / 2 + 0.72, PI * 2 - 1.44, 0, PI * 0.8), k, [0, 0.93, 0], nol, [1, 1.05, 1], 'kain']
];
/* topi penyihir: pinggiran lebar dan ujung yang bengkok */
const topi = (k, pita, r = 0.38) => [
  [cy(r * 0.62, r, 0.05, 12), k, [0, 1, 0], [-0.08, 0, 0], satu, 'kain'],
  [cy(0.215, 0.225, 0.08, 10), pita, [0, 1.04, 0], [-0.08, 0, 0], satu, 'kain'],
  [cy(0.12, 0.21, 0.24, 9), k, [0, 1.08, -0.01], [-0.12, 0, 0], satu, 'kain'],
  [cone(0.122, 0.34, 9), k, [0, 1.31, -0.04], [-0.5, 0, 0.12], satu, 'kain'],
  [ico(0.05, 1), c.gold, [-0.04, 1.62, -0.2]]
];
const gaun = (k, tepi, y = 0.06) => [
  [cy(0.175, 0.33, 0.4, 11), k, [0, y, 0], nol, satu, 'kain'],
  [cy(0.326, 0.345, 0.07, 11), tepi, [0, y, 0], nol, satu, 'kain'],
  [cy(0.19, 0.16, 0.32, 10), k, [0, 0.43, 0], nol, [1.14, 1, 0.92], 'kain'],
  [cy(0.185, 0.2, 0.08, 10), tepi, [0, 0.4, 0], nol, [1.06, 1, 1], 'kain']
];
const selempang = (k, w = 0.13, h = 0.4) => [[bx(w, h, 0.03), k, [0, 0.06, 0.29], [-0.33, 0, 0], satu, 'kain']];
const lebarLengan = (k, tepi) => [
  [cy(0.06, 0.1, 0.27, 8), k, [0, -0.26, 0], nol, satu, 'kain'],
  [cy(0.1, 0.105, 0.04, 8), tepi, [0, -0.265, 0], nol, satu, 'kain'],
  [ico(0.07), c.skin, [0, -0.31, 0]]
];
const caping = r => [
  [cy(r * 0.62, r, 0.06, 12), c.th, [0, 1.0, 0]],
  [cone(r * 0.63, 0.2, 12), c.th2, [0, 1.055, 0]],
  [cy(r * 0.64, r * 0.65, 0.04, 12), c.tim, [0, 1.05, 0], nol, satu, 'kain']
];

const ORANG = {
  /* Warga: caping, perisai kayu bundar, dan bendera kecil */
  vbody: mk([
    ...tubuh(c.red, { baju: '#8a6a45' }),
    ...wajah(),
    ...caping(0.36),
    ...kiri(c.red, 'kain', 1),
    [cy(0.21, 0.21, 0.05, 12).rotateX(PI / 2), c.tim, [-0.3, 0.56, 0.16], nol, satu, 'papan'],
    [cy(0.225, 0.225, 0.035, 12).rotateX(PI / 2), '#5d656c', [-0.3, 0.56, 0.155], nol, satu, 'logam'],
    [ico(0.065, 1), c.steel, [-0.3, 0.56, 0.21], nol, [1, 1, 0.6]],
    [cy(0.02, 0.02, 1.25, 5), c.log, [-0.1, 0.42, -0.24]],
    [bx(0.42, 0.15, 0.03), c.red, [0.12, 1.5, -0.24]],
    [bx(0.42, 0.13, 0.03), '#fff7e8', [0.12, 1.37, -0.24], nol, satu, 'kain']
  ]),
  /* Pekerja: caping lebar, celemek kulit, dan gulungan kain di punggung */
  wbody: mk([
    ...tubuh(c.red, { baju: c.red }),
    [bx(0.24, 0.42, 0.03), '#a9835a', [0, 0.25, 0.19], [-0.12, 0, 0], satu, 'kain'],
    ...wajah(),
    ...janggut(0.16, '#7a5233', 0.12),
    ...caping(0.37),
    ...kiri(c.red),
    [cy(0.085, 0.085, 0.4, 8).rotateZ(PI / 2), '#cbb283', [0.2, 0.62, -0.23], nol, satu, 'kain'],
    ...[-0.1, 0.1].map(x => [bx(0.035, 0.2, 0.2), c.tim, [x, 0.52, -0.23]])
  ]),
  /* Prajurit: baju besi, rompi warna kerajaan, helm berjambul, dan perisai runcing */
  sbody: mk([
    ...tubuh(c.steel, { baju: c.red, b: 'logam' }),
    [bx(0.23, 0.44, 0.03), c.red, [0, 0.27, 0.185], [-0.06, 0, 0]],
    [bx(0.23, 0.44, 0.03), c.red, [0, 0.27, -0.185], [0.06, 0, 0]],
    ...bahu(c.steel, 0.125),
    ...wajah(),
    ...kubah(0.2, c.steel, 0.97),
    [bx(0.045, 0.15, 0.03), c.steel, [0, 0.86, 0.21]],
    [cy(0.2, 0.21, 0.15, 10), c.steel, [0, 0.82, -0.035], nol, [1, 1, 0.92], 'logam'],
    [gumpal(0.09, 0.08, 2), c.red, [0, 1.22, -0.04], nol, [0.55, 1, 1.7], 'kain'],
    ...kiri(c.steel, 'logam', 1),
    ...taruh(perisai(c.red), [-0.35, 0.55, 0.1], -PI / 2 + 0.35)
  ]),
  /* Pemanah: tudung, jubah pendek, rompi kulit, dan tabung panah */
  abody: mk([
    ...tubuh(KULIT, { baju: '#6b4d2c' }),
    ...jubah(c.red, 0.5, 0.36),
    ...wajah(0.02),
    ...tudung(c.red),
    ...tabung(),
    ...kiri(KULIT, 'kain', 1)
  ]),
  aarm: mk([...lengan(KULIT), ...busur(0.42)]),
  /* Penyihir: gaun ungu, topi bengkok, dan janggut */
  mbody: mk([
    ...gaun(c.mag, c.gold),
    ...selempang(c.red),
    ...jubah(c.mag2, 0.56, 0.58),
    ...wajah(),
    ...janggut(0.32),
    ...topi(c.mag, c.red),
    ...kiri(c.mag)
  ]),
  marm: mk([
    ...lebarLengan(c.mag, c.gold),
    ...tongkat(1.24),
    [cy(0.06, 0.03, 0.1, 6).rotateX(PI / 2), c.gold, [0, -0.31, 0.62]],
    ...[0, 2.1, 4.2].map(a => [cone(0.025, 0.2, 4).rotateX(PI / 2), c.gold, [Math.sin(a) * 0.09, -0.31 + Math.cos(a) * 0.09, 0.68]]),
    [ico(0.11, 1), c.orb, [0, -0.31, 0.8]]
  ]),
  /* Tabib: gaun krem, tudung hijau, dan tas ramuan */
  pbody: mk([
    ...gaun('#efe8d4', '#4f9a7c'),
    ...selempang(c.red),
    ...jubah('#4f9a7c', 0.5, 0.34),
    ...wajah(0.02),
    ...tudung('#4f9a7c', 0.23, 0.36),
    [bx(0.2, 0.2, 0.1), c.tim, [0.2, 0.26, 0.2], [0, 0.6, 0], satu, 'kain'],
    [ico(0.055, 1), '#9be36a', [0.225, 0.47, 0.26]],
    [bx(0.03, 0.56, 0.02), c.tim, [0.02, 0.36, 0.2], [-0.05, 0, 0.6]],
    ...kiri('#efe8d4')
  ]),
  parm: mk([
    ...lebarLengan('#efe8d4', '#4f9a7c'),
    ...tongkat(1.24),
    ...[-1, 1].map(s => [cone(0.075, 0.28, 4).rotateX(PI / 2), '#5fae5a', [s * 0.03, -0.31, 0.6], [0, s * 0.85, 0], satu, 'daun']),
    [ico(0.105, 1), '#9be36a', [0, -0.31, 0.77]]
  ]),
  /* Ksatria: baju besi penuh berhias emas, jubah, dan perisai besar */
  kbody: mk([
    ...tubuh(c.steel, { baju: c.red, sabuk: c.gold, b: 'logam', r: 0.3 }),
    [bx(0.25, 0.46, 0.035), c.red, [0, 0.26, 0.19], [-0.06, 0, 0]],
    [ico(0.06, 1), c.gold, [0, 0.62, 0.2], nol, [1, 1, 0.5]],
    ...jubah(c.red, 0.72, 0.68),
    ...bahu(c.steel, 0.16),
    ...[-1, 1].flatMap(s => [
      [new T.TorusGeometry(0.135, 0.025, 5, 12).rotateX(PI / 2), c.gold, [s * 0.27, 0.74, 0], [0, 0, -s * 0.3]],
      [cone(0.045, 0.13, 6), c.gold, [s * 0.3, 0.82, 0], [0, 0, -s * 0.4]]
    ]),
    ...wajah(),
    ...kubah(0.212, c.steel, 0.98),
    [cy(0.212, 0.222, 0.19, 10), c.steel, [0, 0.79, -0.03], nol, [1, 1, 0.95]],
    [cy(0.222, 0.226, 0.04, 10), c.gold, [0, 0.965, 0], nol, [1, 1, 1.05]],
    [bx(0.05, 0.2, 0.03), c.gold, [0, 0.84, 0.225]],
    [gumpal(0.13, 0.08, 3), c.red, [0, 1.25, -0.07], [-0.2, 0, 0], [0.42, 1, 1.85], 'kain'],
    [gumpal(0.09, 0.08, 5), c.red, [0, 1.06, -0.28], nol, [0.42, 1.5, 0.8], 'kain'],
    ...kiri(c.steel, 'logam', 1),
    ...taruh(perisai(c.red, c.gold), [-0.4, 0.52, 0.1], -PI / 2 + 0.35, 1.25)
  ]),
  karm: mk([...lengan(c.steel, 'logam', c.steel), ...pedang(0.86, c.gold, 0.075)]),
  /* Pemburu: tudung dan jubah hijau hutan, bulu merah, dan dua anak panah kerajaan */
  hbody: mk([
    ...tubuh('#5b7f45', { baju: '#4a6a38' }),
    ...jubah('#3f6238', 0.66, 0.62),
    ...wajah(0.02),
    ...tudung('#3f6238', 0.245, 0.44),
    [cone(0.045, 0.42, 5), c.red, [0.15, 1.1, -0.12], [-0.7, 0, -0.35], [1, 1, 0.35], 'kain'],
    ...tabung(c.tim, c.red),
    [ico(0.12, 1), c.tim, [-0.265, 0.735, 0], [0, 0, 0.3], [1, 0.72, 1.08], 'kain'],
    [ico(0.05, 1), c.gold, [0, 0.72, 0.17]],
    ...kiri('#5b7f45', 'kain', 1)
  ]),
  harm: mk([...lengan('#5b7f45'), ...busur(0.52, '#b5793a')]),
  /* Archmage: gaun biru, topi besar, dan bahu emas */
  gbody: mk([
    ...gaun('#2f62b0', c.gold, 0.05),
    ...selempang('#f4f1e8', 0.15, 0.42),
    ...jubah('#24498a', 0.68, 0.66),
    ...bahu(c.gold, 0.13),
    ...wajah(),
    ...janggut(0.46),
    ...topi('#2f62b0', c.gold, 0.44),
    [ico(0.05, 1), c.orb, [0, 1.1, 0.24]],
    ...kiri('#2f62b0')
  ]),
  garm: mk([
    ...lebarLengan('#2f62b0', c.gold),
    ...tongkat(1.3),
    [cy(0.09, 0.04, 0.1, 6).rotateX(PI / 2), c.gold, [0, -0.31, 0.66]],
    ...[-1, 1].map(s => [
      new T.TorusGeometry(0.16, 0.024, 5, 8, PI * 0.8).rotateY(PI / 2),
      c.gold,
      [0, -0.31, 0.9],
      [s > 0 ? 0.2 : PI + 0.2, 0, 0]
    ]),
    [new T.OctahedronGeometry(0.17), c.orb, [0, -0.31, 0.94], nol, [0.8, 0.8, 1.4]]
  ]),
  /* Penyembuh agung: gaun putih, jubah hijau, dan lingkar kepala emas */
  tbody: mk([
    ...gaun('#f4efe2', '#5fa85a'),
    ...selempang('#5fa85a', 0.14, 0.46),
    ...jubah('#5fa85a', 0.66, 0.66),
    ...bahu(c.gold, 0.1),
    ...wajah(0.02),
    ...tudung('#f4efe2', 0.24, 0.38),
    [new T.TorusGeometry(0.205, 0.022, 5, 14).rotateX(PI / 2), c.gold, [0, 1.03, 0.0], [0.12, 0, 0]],
    [ico(0.05, 1), '#9be36a', [0, 1.02, 0.21]],
    ...kiri('#f4efe2')
  ]),
  tarm: mk([
    ...lebarLengan('#f4efe2', '#5fa85a'),
    ...tongkat(1.24),
    [new T.TorusGeometry(0.17, 0.03, 5, 14).rotateY(PI / 2), c.gold, [0, -0.31, 0.8]],
    ...[0, PI / 2, PI, -PI / 2].map(a => [
      cone(0.03, 0.12, 4),
      c.gold,
      [0, -0.31 + Math.cos(a) * 0.19, 0.8 + Math.sin(a) * 0.19],
      [a, 0, 0]
    ]),
    [ico(0.1, 1), '#9be36a', [0, -0.31, 0.8]]
  ]),
  /* Panglima: baja gelap, helm bertanduk, janggut, dan palu perang */
  wlbody: mk([
    ...tubuh('#59626d', { baju: c.red, sabuk: c.gold, b: 'logam', r: 0.31 }),
    [bx(0.27, 0.44, 0.035), c.red, [0, 0.27, 0.195], [-0.06, 0, 0]],
    ...jubah(c.red, 0.76, 0.66),
    ...bahu('#59626d', 0.19),
    ...[-1, 1].flatMap(s =>
      [0, 1].map(i => [cone(0.04, 0.17, 6), c.gold, [s * (0.27 + i * 0.09), 0.86 - i * 0.05, 0], [0, 0, -s * (0.2 + i * 0.5)]])
    ),
    ...wajah(),
    ...janggut(0.24, '#7a4a2a'),
    ...kubah(0.215, '#59626d', 0.98),
    [cy(0.224, 0.228, 0.05, 10), c.gold, [0, 0.965, 0], nol, [1, 1, 1.05]],
    ...[-1, 1].flatMap(s => [
      [cone(0.06, 0.2, 7), '#efe4c8', [s * 0.27, 1.07, 0], [0, 0, -s * 1.25]],
      [cone(0.042, 0.2, 7), '#efe4c8', [s * 0.37, 1.18, 0], [0, 0, -s * 0.25]]
    ]),
    ...kiri('#59626d', 'logam', 1)
  ]),
  wlarm: mk([
    ...lengan('#59626d', 'logam', c.gold),
    [cy(0.032, 0.036, 1.1, 7).rotateX(PI / 2), c.log, [0, -0.31, -0.3]],
    [bx(0.24, 0.3, 0.24), '#6d7681', [0, -0.31, 0.78], nol, satu, 'logam'],
    ...[-1, 1].map(s => [bx(0.27, 0.05, 0.27), c.gold, [0, -0.31 + s * 0.14, 0.78], nol, satu, 'logam']),
    [cone(0.05, 0.16, 6).rotateX(PI / 2), c.gold, [0, -0.31, 0.9]]
  ]),
  /* Pendekar: baju gelap, ikat kepala warna kerajaan, rambut dikuncir, dan dua pedang */
  njbody: mk([
    ...tubuh('#39414f', { baju: '#2b313d', sabuk: c.red }),
    [bx(0.07, 0.42, 0.03), c.red, [-0.09, 0.45, 0.19], [-0.05, 0, -0.5], satu, 'kain'],
    [bx(0.07, 0.34, 0.03), c.red, [0.12, 0.1, 0.24], [-0.2, 0, 0.1], satu, 'kain'],
    ...wajah(0.02),
    [cy(0.176, 0.16, 0.13, 10), '#2b313d', [0, 0.77, 0.025], nol, [1, 1, 1.04], 'kain'],
    ...kubah(0.195, '#2a2320', 0.985, -0.01, 'kain'),
    [cy(0.2, 0.2, 0.06, 10), c.red, [0, 0.975, 0], nol, [1, 1, 1.05], 'kain'],
    [cone(0.055, 0.34, 6), '#2a2320', [0, 1.2, -0.17], [-0.9, 0, 0], satu, 'kain'],
    ...[-1, 1].map(s => [bx(0.05, 0.36, 0.02), c.red, [s * 0.06, 0.72, -0.27], [0.45, 0, s * 0.2], satu, 'kain']),
    ...[-1, 1].map(s => [cy(0.026, 0.026, 0.72, 6), '#1f2430', [0, 0.34, -0.23], [0, 0, s * 0.7]]),
    [cy(0.03, 0.03, 0.16, 6), c.gold, [0.29, 0.88, -0.23], [0, 0, -0.7]],
    ...kiri('#39414f', 'kain', 1)
  ]),
  njarm: mk([...lengan('#39414f', 'kain', c.red), ...pedang(0.92, c.gold, 0.045)]),
  /* Penyihir Api: jubah merah bata, tudung runcing, dan tongkat menyala */
  pybody: mk([
    ...gaun('#8f3420', '#ffb43a', 0.05),
    ...selempang(c.red, 0.14, 0.42),
    ...jubah('#5e2016', 0.68, 0.64),
    ...bahu('#ffb43a', 0.11),
    ...wajah(0.02),
    ...janggut(0.2, '#d8622a'),
    ...tudung('#8f3420', 0.24, 0.5),
    [ico(0.05, 1), '#ffb43a', [0, 1.05, 0.22]],
    ...kiri('#8f3420')
  ]),
  pyarm: mk([
    ...lebarLengan('#8f3420', '#ffb43a'),
    ...tongkat(1.28),
    [cy(0.12, 0.05, 0.12, 8).rotateX(PI / 2), '#4b3a30', [0, -0.31, 0.68]],
    [cone(0.13, 0.4, 7).rotateX(PI / 2), '#ff7a2a', [0, -0.31, 0.9]],
    ...[-1, 1].map(s => [cone(0.07, 0.26, 6).rotateX(PI / 2), '#ffb43a', [s * 0.05, -0.31 + s * 0.06, 0.84], [0, s * 0.25, 0]]),
    [ico(0.075, 1), '#ffe07a', [0, -0.31, 0.8]]
  ]),
  /* Biksu: jubah jingga, kalung manik, kepala gundul, dan tongkat bergelang */
  mkbody: mk([
    ...gaun('#d9862c', '#f3d9a0', 0.05),
    ...selempang(c.red, 0.15, 0.46),
    ...jubah(c.red, 0.5, 0.3),
    ...wajah(0.01),
    ...Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * PI * 2;
      return [ico(0.042, 1), '#6b3f22', [Math.sin(a) * 0.2, 0.71 - Math.cos(a) * 0.05, 0.03 + Math.cos(a) * 0.2]];
    }),
    [ico(0.02), c.gold, [0, 1.0, 0.178]],
    ...kiri('#d9862c')
  ]),
  mkarm: mk([
    ...lebarLengan('#d9862c', '#f3d9a0'),
    ...tongkat(1.36),
    [new T.TorusGeometry(0.15, 0.026, 5, 14).rotateY(PI / 2), c.gold, [0, -0.31, 0.84]],
    ...[-1, 1].map(s => [new T.TorusGeometry(0.055, 0.014, 4, 10), c.gold, [0, -0.31 + s * 0.15, 0.84]]),
    [ico(0.05, 1), c.gold, [0, -0.31, 1.0]]
  ]),
  leg: mk([
    [cy(0.075, 0.062, 0.24, 7), '#5a4532', [0, -0.22, 0], nol, satu, 'kain'],
    [cy(0.078, 0.078, 0.1, 7), '#3a2a20', [0, -0.26, 0], nol, satu, 'kain'],
    [ico(0.1), '#3a2a20', [0, -0.27, 0.035], nol, [0.9, 0.6, 1.35], 'kain']
  ]),
  varm: mk([
    ...lengan(c.red),
    [cy(0.025, 0.025, 1.05, 5).rotateX(PI / 2), c.log, [0, -0.31, -0.42]],
    [bx(0.26, 0.045, 0.045), c.steel, [0, -0.33, 0.62]],
    ...[-0.11, 0, 0.11].map(x => [cy(0.012, 0.02, 0.3, 4).rotateX(PI / 2), c.steel, [x, -0.31, 0.62]])
  ]),
  /* beliung */
  warm: mk([
    ...lengan(c.red),
    [cy(0.028, 0.032, 0.8, 6).rotateX(PI / 2), c.log, [0, -0.31, -0.18]],
    [bx(0.09, 0.1, 0.12), '#5d656c', [0, -0.36, 0.54], nol, satu, 'logam'],
    ...[-1, 1].map(s => [cone(0.055, 0.27, 5), c.steel, [0, -0.31 + s * 0.03, 0.6], [s > 0 ? 0.22 : PI - 0.22, 0, 0], [0.7, 1, 1]])
  ]),
  sarm: mk([...lengan(c.steel, 'logam', c.steel), ...pedang(0.6)])
};

export { ORANG };
