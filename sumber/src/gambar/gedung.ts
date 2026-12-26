/* Model semua bangunan. Depan bangunan menghadap +z. Tiap bangunan harus tetap di dalam petaknya: Balai 4, Rumah dan menara 2, yang lain 3. */
import * as T from 'three';
import { PI, Q, atap, bx, c, cone, corners, cy, gable, gumpal, ico, kerucut, limas, mk, panji, rnd, taruh } from './bentuk';

const nol = [0, 0, 0],
  satu = [1, 1, 1],
  BESI = '#5d656c',
  PAPAN = '#8a5a34';

/* ===== BAGIAN YANG DIPAKAI BERULANG ===== */
/* alas batu: lempeng dengan batu lepas yang tidak rata di sepanjang tepinya */
const alas = (w, h, d = w, k = c.st2) => {
  const o = [[bx(w - 0.16, h, d - 0.16), k, [0, 0, 0], nol, satu, 'batuan']];
  let n = 0;
  for (const [L, a] of [
    [w, 0],
    [d, PI / 2],
    [w, PI],
    [d, -PI / 2]
  ]) {
    const j = Math.round(L / 0.42),
      q = (a === 0 || a === PI ? d : w) / 2 - 0.1;
    for (let i = 0; i < j; i++, n++) {
      const l = (L / j) * (0.82 + rnd(n) * 0.16),
        x = ((i + 0.5) / j - 0.5) * (L - 0.12);
      o.push([
        bx(l, h * (0.82 + rnd(n + 40) * 0.4), 0.2),
        n % 3 ? k : c.st,
        [Math.cos(a) * x + Math.sin(a) * q, 0, -Math.sin(a) * x + Math.cos(a) * q],
        [0, a + (rnd(n + 9) - 0.5) * 0.16, 0],
        satu,
        'batuan'
      ]);
    }
  }
  return o;
};
/* dinding plester dengan rangka kayu: tiang sudut, balok atas bawah, dan palang miring */
const dinding = (w, h, d, { k = c.wall, t = c.tim, miring = true, b = 'plester' } = {}) => {
  const o = [
    [bx(w, h, d), k, nol, nol, satu, b],
    ...[-1, 1].flatMap(x => [-1, 1].map(z => [bx(0.17, h, 0.17), t, [x * (w / 2 - 0.03), 0, z * (d / 2 - 0.03)]]))
  ];
  for (const y of [0, h - 0.13]) {
    for (const z of [-1, 1]) o.push([bx(w, 0.13, 0.1), t, [0, y, z * (d / 2 + 0.01)]]);
    for (const x of [-1, 1]) o.push([bx(0.1, 0.13, d), t, [x * (w / 2 + 0.01), y, 0]]);
  }
  if (miring) {
    const q = h * 0.62,
      l = Math.hypot(q, h - 0.2);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        const a = Math.atan2(q, h - 0.2);
        o.push([bx(0.09, l, 0.07), t, [x * (w / 2 - 0.1), 0.08, z * (d / 2 + 0.01)], [0, 0, x * a]]);
        o.push([bx(0.07, l, 0.09), t, [x * (w / 2 + 0.01), 0.08, z * (d / 2 - 0.1)], [-z * a, 0, 0]]);
      }
  }
  return o;
};
/* jendela menyala dengan bingkai, palang, dan daun jendela. Menghadap +z. k = warna daun jendelanya, kosong = tanpa daun */
const jendela = (w = 0.34, h = 0.4, k?) => [
  [bx(w + 0.12, h + 0.12, 0.06), c.tim, [0, -0.06, 0]],
  [bx(w, h, 0.08), c.win, nol, nol, satu, 'polos'],
  [bx(0.035, h, 0.1), c.tim],
  [bx(w, 0.035, 0.1), c.tim, [0, h / 2, 0]],
  [bx(w + 0.2, 0.06, 0.13), c.tim, [0, -0.1, 0.02]],
  ...(k ? [-1, 1].map(s => [bx(w * 0.5, h + 0.04, 0.045), k, [s * (w * 0.78 + 0.05), -0.02, 0.03], [0, -s * 0.25, 0], satu, 'papan']) : [])
];
/* pintu papan dengan kusen tebal dan engsel besi. Menghadap +z */
const pintu = (w = 0.6, h = 0.9, k = PAPAN) => [
  [bx(w, h, 0.08), k, [0, 0, 0], nol, satu, 'papan'],
  ...[-1, 1].map(s => [bx(0.13, h + 0.06, 0.18), c.tim, [s * (w / 2 + 0.05), 0, 0]]),
  [bx(w + 0.34, 0.15, 0.22), c.tim, [0, h, 0]],
  ...[0.2, 0.68].map(y => [bx(w * 0.86, 0.06, 0.1), BESI, [0, h * y, 0], nol, satu, 'logam']),
  [ico(0.045), c.gold, [w * 0.3, h * 0.46, 0.06]]
];
const tong = (r = 0.17, h = 0.42) => [
  [cy(r, r * 0.8, h / 2, 9), PAPAN, nol, nol, satu, 'papan'],
  [cy(r * 0.8, r, h / 2, 9), PAPAN, [0, h / 2, 0], nol, satu, 'papan'],
  ...[0.16, 0.74].map(y => [cy(r * 0.97, r * 0.97, 0.045, 9), BESI, [0, h * y, 0], nol, satu, 'logam'])
];
const peti = (s = 0.38) => [
  [bx(s, s, s), '#a9703f', nol, nol, satu, 'papan'],
  ...[0, s * 0.86].flatMap(y => [[bx(s * 1.08, s * 0.14, s * 1.08), c.tim, [0, y, 0]]])
];
const karung = (s = 0.17, k = '#cbb283') => [
  [gumpal(s, 0.08, 4, 1), k, [0, s * 0.75, 0], nol, [1, 0.95, 0.9], 'kain'],
  [cone(s * 0.42, s * 0.6, 6), k, [0, s * 1.5, 0], [PI, 0, 0], satu, 'kain']
];
/* pagar sepanjang l ke arah x */
const pagar = (l, h = 0.36) => {
  const n = Math.max(1, Math.round(l / 0.45)),
    o = [];
  for (let i = 0; i <= n; i++)
    o.push([cy(0.035, 0.05, h * (0.92 + rnd(i) * 0.2), 5), c.log, [(i / n - 0.5) * l, 0, 0], [0, i, (rnd(i + 3) - 0.5) * 0.12]]);
  for (const y of [0.42, 0.8]) o.push([bx(l + 0.08, 0.05, 0.04), c.log, [0, h * y, 0.03], [0, 0, (rnd(y * 9) - 0.5) * 0.05]]);
  return o;
};
/* tiang panji yang menempel di dinding, menghadap +z */
const panjiDinding = (w, h, k = c.red) => [
  [cy(0.03, 0.03, w + 0.16, 5).rotateZ(PI / 2), c.tim, [w / 2 + 0.08, 0, 0.06]],
  [panji(w, h), k, [0, 0, 0.07], nol, satu, 'kain'],
  [bx(w * 0.42, w * 0.42, 0.03), c.gold, [0, -h * 0.52, 0.075], [0, 0, Q]],
  ...[-1, 1].map(s => [ico(0.05), c.gold, [s * (w / 2 + 0.1), 0, 0.06]])
];
const obor = (h = 0.7) => [
  [cy(0.035, 0.05, h, 6), c.tim],
  [cy(0.1, 0.05, 0.13, 7), BESI, [0, h - 0.03, 0], nol, satu, 'logam'],
  [cone(0.09, 0.26, 6), '#ff8427', [0, h + 0.07, 0]],
  [cone(0.05, 0.16, 6), '#ffe07a', [0.01, h + 0.09, 0.04]]
];
const semak = (s = 0.2, k = '#5f8f3e') => [[gumpal(s, 0.16, 3), k, [0, s * 0.6, 0], nol, [1, 0.8, 1], 'daun']];
/* cerobong batu */
const cerobong = (h, s = 0.28) => [
  [bx(s, h, s), c.st, nol, nol, satu, 'batuan'],
  [bx(s + 0.1, 0.1, s + 0.1), c.st2, [0, h - 0.06, 0], nol, satu, 'batuan'],
  [bx(s * 0.55, 0.03, s * 0.55), c.dk, [0, h + 0.03, 0]]
];
const kayuBulat = (l, r = 0.13, k = c.log) => [
  [cy(r, r * 1.05, l, 8).rotateZ(PI / 2), k, [l / 2, r, 0], nol, satu, 'kulit'],
  ...[-1, 1].map(s => [cy(r * 0.86, r * 0.86, 0.02, 8).rotateZ(PI / 2), c.cut, [s * (l / 2 + 0.005) + 0.01, r, 0], nol, satu, 'polos'])
];

/* ===== BALAI UTAMA ===== makin tinggi levelnya, makin banyak batu, menara, dan emas. Level 4 menambah satu lantai dan gelang emas di menaranya, level 5 menambah serambi atas dan menara puncak bermahkota emas */
const menara = (x, z, h, l) =>
  taruh(
    [
      [cy(0.46, 0.6, h, 10), c.st],
      [cy(0.62, 0.66, 0.28, 10), c.st2, nol, nol, satu, 'batuan'],
      [cy(0.62, 0.47, 0.3, 10), c.st2, [0, h - 0.34, 0]],
      ...[0, 1, 2, 3].map(i => [
        bx(0.16, 0.34, 0.08),
        i % 2 ? c.win : c.dk,
        [Math.sin(i * PI * 0.5) * 0.47, h - 0.9, Math.cos(i * PI * 0.5) * 0.47],
        [0, i * PI * 0.5, 0],
        satu,
        'polos'
      ]),
      [kerucut(0.8, 1.3, 10), c.roof2, [0, h, 0]],
      ...(l > 1 && z > 0 ? taruh(panjiDinding(0.36, 1), [0, h - 0.42, 0.53]) : []),
      [cy(0.025, 0.025, 0.4, 5), c.tim, [0, h + 1.2, 0]],
      ...(l > 2 ? [[ico(0.13, 1), c.gold, [0, h + 1.5, 0]]] : []),
      ...(l > 3 ? [[cy(0.55, 0.57, 0.11, 10), c.gold, [0, h * 0.52, 0]]] : [])
    ],
    [x, 0, z]
  );
/* menara kecil di sudut lantai atas Balai level 5 */
const kecil = (x, z) =>
  taruh(
    [
      [cy(0.17, 0.2, 1.3, 8), c.st],
      [cy(0.24, 0.18, 0.12, 8), c.gold, [0, 1.2, 0]],
      [kerucut(0.31, 0.6, 8, 0.06), c.roof2, [0, 1.32, 0]],
      [ico(0.07, 1), c.gold, [0, 1.96, 0]]
    ],
    [x, 3.6, z]
  );
const balai = l => {
  const batu = l > 2,
    k = batu ? '#ddd5bf' : c.wall,
    s = batu ? 2 : 1.5,
    y = [0, 4.9, 4.9, 6.05, 6.9, 7.7][l],
    q = l > 3 ? 0.85 : 0 /* lantai tambahan di puncak */,
    m = [0, 2.9, 3.2, 3.5, 3.9, 4.3][l],
    em = l > 1 ? c.gold : c.tim;
  return mk([
    ...alas(3.96, 0.4),
    ...taruh(dinding(3.1, 1.5, 3.1, { k, miring: !batu }), [0, 0.38, 0]),
    ...(l > 1 ? [[bx(3.2, 0.62, 3.2), c.st, [0, 0.38, 0]]] : []),
    /* atap bawah */ [limas(4.0, 1.45, 4.0, 0.15, 0.3), c.roof, [0, 1.84, 0]],
    ...[-1, 1].flatMap(a => [
      [bx(3.9, 0.1, 0.09), em, [0, 1.7, a * 1.93]],
      [bx(0.09, 0.1, 3.9), em, [a * 1.93, 1.7, 0]]
    ]),
    /* lantai atas */ ...taruh(dinding(s, 1.25, s, { k, miring: !batu }), [0, 2.5, 0]),
    ...[0, 1, 2, 3].flatMap(i =>
      taruh(jendela(s * 0.3, 0.46), [Math.sin(i * PI * 0.5) * (s / 2 + 0.02), 2.98, Math.cos(i * PI * 0.5) * (s / 2 + 0.02)], i * PI * 0.5)
    ),
    [batu ? limas(2.75, 1.05, 2.75, 0.13, 0.34) : limas(2.15, 1.6, 2.15, 0.13), c.roof, [0, 3.7, 0]],
    ...(batu
      ? [
          ...[-1, 1].flatMap(a => [
            [bx(2.7, 0.09, 0.08), c.gold, [0, 3.58, a * 1.32]],
            [bx(0.08, 0.09, 2.7), c.gold, [a * 1.32, 3.58, 0]]
          ]),
          ...taruh(dinding(1.12, 1.05, 1.12, { k, miring: false }), [0, 4.1, 0]),
          ...[0, 1, 2, 3].flatMap(i =>
            taruh(jendela(0.32, 0.4), [Math.sin(i * PI * 0.5) * 0.58, 4.5, Math.cos(i * PI * 0.5) * 0.58], i * PI * 0.5)
          ),
          ...(q
            ? [
                [bx(1.36, 0.1, 1.36), c.gold, [0, 5.1, 0]],
                ...taruh(dinding(1.12, q, 1.12, { k, miring: false }), [0, 5.1, 0]),
                ...[0, 1, 2, 3].flatMap(i =>
                  taruh(jendela(0.32, 0.34), [Math.sin(i * PI * 0.5) * 0.58, 5.36, Math.cos(i * PI * 0.5) * 0.58], i * PI * 0.5)
                )
              ]
            : []),
          [limas(1.7, 1.4, 1.7, 0.12), c.roof, [0, 5.05 + q, 0]],
          ...(l > 4
            ? [...[-1, 1].flatMap(a => [-1, 1].flatMap(b => kecil(a * 0.98, b * 0.98))), [cy(0.3, 0.24, 0.16, 8), c.gold, [0, y - 0.42, 0]]]
            : [])
        ]
      : []),
    /* pintu depan dengan teras kecil */ ...taruh(pintu(0.82, 1.02), [0, 0.4, 1.6]),
    [atap(1.35, 0.55, 0.8, 0.09, 0.03), c.roof2, [0, 1.62, 1.72]],
    ...[-1, 1].map(a => [bx(0.11, 1.35, 0.11), c.tim, [a * 0.55, 0.3, 1.86]]),
    [bx(1.4, 0.26, 0.3), c.st, [0, 0, 1.82], nol, satu, 'batuan'],
    ...taruh(pintu(0.7, 0.98), [1.6, 0.4, 0], PI / 2),
    /* jendela lantai bawah */ ...[-1, 1].flatMap(a => [
      ...(a < 0 || l > 1 ? [] : taruh(jendela(0.34, 0.42, c.red), [a * 1.08, 1.02, 1.58])),
      ...taruh(jendela(0.34, 0.42, c.red), [1.58, 1.02, a * 0.98], PI / 2),
      ...taruh(jendela(0.34, 0.42), [a * 0.8, 1.02, -1.58], PI),
      ...taruh(jendela(0.34, 0.42), [-1.58, 1.02, a * 0.8], -PI / 2)
    ]),
    ...menara(-1.5, 1.5, m, l),
    ...(l > 1 ? menara(1.5, 1.5, m, l) : []),
    ...(batu ? [...menara(-1.5, -1.5, m + 0.5, l), ...menara(1.5, -1.5, m + 0.5, l)] : taruh(cerobong(1.7), [0.95, 2.2, -0.95])),
    ...(l < 2 ? [...taruh(tong(), [1.72, 0.38, 1.7]), ...taruh(peti(0.32), [1.36, 0.38, 1.76], 0.3)] : []),
    /* bendera puncak */ [cy(0.035, 0.035, 1.25, 5), c.tim, [0, y - 0.1, 0]],
    [ico(0.07, 1), c.gold, [0, y + 1.18, 0]],
    [bx(0.4, 0.42, 0.04), c.gold, [0.22, y + 0.62, 0.02], [0, 0.16, 0], satu, 'kain'],
    [bx(0.36, 0.38, 0.04), c.gold, [0.58, y + 0.6, -0.01], [0, -0.2, 0], satu, 'kain']
  ]);
};

/* ===== RUMAH ===== level 2 mendapat dinding batu dan satu menara kecil, level 3 dua menara dan satu lantai lagi */
const rumah = l => {
  const r = l > 2 ? 0.55 : 0,
    tur = (x, z, h) =>
      taruh(
        [
          [cy(0.25, 0.33, h, 8), c.st],
          [cy(0.35, 0.26, 0.18, 8), c.st2, [0, h - 0.16, 0]],
          [kerucut(0.46, 0.8, 8, 0.07), c.roof2, [0, h + 0.03, 0]],
          [bx(0.1, 0.24, 0.06), c.win, [0, h - 0.6, 0.265], nol, satu, 'polos'],
          [bx(0.06, 0.24, 0.1), c.win, [0.265, h - 0.6, 0], nol, satu, 'polos'],
          ...(l > 2 ? [[ico(0.09, 1), c.gold, [0, h + 0.84, 0]]] : [])
        ],
        [x, 0, z]
      );
  return mk([
    ...alas(1.86, 0.2),
    ...taruh(dinding(1.3, 0.78 + r, 1.42), [0, 0.18, 0]),
    [gable(1.3, 0.74, 1.4), c.wall, [0, 0.94 + r, 0]],
    ...[-1, 1].flatMap(z => [
      [bx(0.09, 0.6, 0.06), c.tim, [0, 0.96 + r, z * 0.71]],
      [bx(0.7, 0.08, 0.06), c.tim, [0, 1.2 + r, z * 0.71]]
    ]),
    /* jerami dua lapis dengan bubungan yang diikat */ [atap(1.94, 0.98, 1.84, 0.15, 0.09), c.th, [0, 0.86 + r, 0]],
    [atap(1.02, 0.52, 1.7, 0.1, 0.08), c.th, [0, 1.43 + r, 0]],
    [cy(0.08, 0.08, 1.88, 7).rotateX(PI / 2), c.th2, [0, 1.92 + r, -0.94]],
    ...[-0.55, 0, 0.55].map(z => [bx(0.2, 0.14, 0.06), c.tim, [0, 1.88 + r, z]]),
    ...taruh(pintu(0.36, 0.6), [l > 1 ? 0 : 0.12, 0.2, l > 1 ? 0.76 : 0.73]),
    ...taruh(jendela(0.26, 0.28, c.red), [0.68, 0.52, -0.05], PI / 2),
    ...taruh(jendela(0.26, 0.28), [-0.68, 0.52, 0], -PI / 2),
    ...taruh(cerobong(0.95, 0.25), [-0.42, 1.15 + r, -0.42]),
    ...(l > 1
      ? [
          [bx(1.38, 0.28, 1.5), c.st, [0, 0.18, 0]],
          ...tur(0.64, 0.6, l > 2 ? 2.35 : 1.8),
          ...(l > 2
            ? [
                ...tur(-0.64, 0.6, 2.35),
                [bx(1.42, 0.1, 1.54), c.tim, [0, 0.92, 0]],
                ...taruh(jendela(0.26, 0.26), [0.68, 1.12, -0.05], PI / 2),
                ...taruh(jendela(0.3, 0.26), [0, 1.12, 0.73])
              ]
            : taruh(tong(0.12, 0.3), [-0.62, 0.18, 0.72]))
        ]
      : [
          ...taruh(semak(0.18), [0.74, 0.16, 0.74]),
          ...taruh(tong(0.12, 0.3), [-0.62, 0.18, 0.74]),
          ...taruh(semak(0.13, '#7fa34a'), [0.5, 0.17, 0.82])
        ])
  ]);
};

/* ===== MENARA ===== badan yang sama untuk Menara Jaga dan keempat upgradenya. k = warna gelang batunya, p = warna panji (kosong = tanpa panji) */
const badan = (k, p?) => [
  ...alas(1.9, 0.2),
  [cy(0.62, 0.84, 2.15, 10), c.st, [0, 0.16, 0]],
  [cy(0.86, 0.92, 0.3, 10), c.st2, [0, 0.14, 0], nol, satu, 'batuan'],
  [cy(0.735, 0.76, 0.13, 10), k, [0, 1.2, 0]],
  /* balok penyangga lantai atas */ ...Array.from({ length: 8 }, (_, i) => [
    bx(0.09, 0.5, 0.1),
    c.tim,
    [Math.sin(i * Q) * 0.62, 2, Math.cos(i * Q) * 0.62],
    [Math.cos(i * Q) * 0.5, 0, -Math.sin(i * Q) * 0.5]
  ]),
  [cy(0.94, 0.86, 0.16, 8), c.tim, [0, 2.36, 0], nol, satu, 'papan'],
  [cy(0.96, 0.96, 0.12, 8), PAPAN, [0, 2.52, 0], nol, satu, 'papan'],
  ...Array.from({ length: 8 }, (_, i) => [
    bx(0.36, 0.26 + rnd(i) * 0.06, 0.15),
    c.st,
    [Math.sin((i + 0.5) * Q) * 0.84, 2.62, Math.cos((i + 0.5) * Q) * 0.84],
    [0, (i + 0.5) * Q, 0],
    satu,
    'batuan'
  ]),
  ...taruh(pintu(0.36, 0.62), [0, 0.18, 0.78]),
  ...[0, PI / 2, PI, -PI / 2].map(a => [bx(0.12, 0.38, 0.1), c.dk, [Math.sin(a) * 0.67, 1.58, Math.cos(a) * 0.67], [0, a, 0]]),
  ...(p ? [-0.8, 0.8].flatMap(a => taruh(panjiDinding(0.28, 0.82, p), [Math.sin(a) * 0.68, 2.1, Math.cos(a) * 0.68], a)) : [])
];
const kanopi = (k, g) => [
  ...corners(0.52, bx(0.11, 1.2, 0.11), c.tim, 2.6),
  ...[-1, 1].flatMap(a => [
    [bx(1.1, 0.08, 0.08), c.tim, [0, 3.62, a * 0.52]],
    [bx(0.08, 0.08, 1.1), c.tim, [a * 0.52, 3.62, 0]]
  ]),
  [kerucut(1.18, 1.05, 10, 0.12), k, [0, 3.72, 0]],
  [ico(0.11, 1), g, [0, 4.78, 0]]
];

const GEDUNG = {
  hall: balai(1),
  hall2: balai(2),
  hall3: balai(3),
  hall4: balai(4),
  hall5: balai(5),
  house: rumah(1),
  house2: rumah(2),
  house3: rumah(3),
  /* Penggergajian: atap terbuka, meja gergaji, dan tumpukan kayu */
  mill: mk([
    [bx(2.86, 0.1, 2.86), '#a98a5c', nol, nol, satu, 'papan'],
    ...[-1.12, 1.12].flatMap(x => [-1.02, 1.02].map(z => [cy(0.1, 0.13, 1.4, 7), c.tim, [x, 0.08, z]])),
    ...[-1.12, 1.12].flatMap(x => [-1, 1].map(s => [bx(0.08, 0.6, 0.08), c.tim, [x, 0.98, s * 0.98], [-s * 0.75, 0, 0]])),
    ...[-1.02, 1.02].map(z => [bx(2.5, 0.13, 0.12), c.tim, [0, 1.36, z]]),
    [bx(2.24, 1.16, 0.12), '#a9703f', [0, 0.1, -1.02], nol, satu, 'papan'],
    [gable(2.3, 0.72, 0.08), '#a9703f', [0, 1.42, -1.0], nol, satu, 'papan'],
    [atap(2.94, 1.02, 2.62, 0.14, 0.1), '#3f7f78', [0, 1.42, 0]],
    [cy(0.07, 0.07, 2.66, 6).rotateX(PI / 2), '#2c5f5a', [0, 2.48, -1.33], nol, satu, 'kayu'],
    ...[
      [-0.42, 0.1],
      [-0.42, 0.4],
      [-0.42, -0.2],
      [-0.42, 0.25, 0.24],
      [-0.42, -0.05, 0.24],
      [-0.42, 0.1, 0.48]
    ].flatMap(([x, z, y = 0]) => taruh(kayuBulat(1.25, 0.14, y ? '#a07048' : c.log), [x, 0.1 + y, z - 0.35])),
    /* meja gergaji di depan */ ...[-1, 1].flatMap(x => [0.62, 1.1].map(z => [bx(0.08, 0.4, 0.08), c.tim, [-0.75 + x * 0.42, 0.08, z]])),
    [bx(1.05, 0.08, 0.6), PAPAN, [-0.75, 0.46, 0.86], nol, satu, 'papan'],
    [cy(0.36, 0.36, 0.035, 16).rotateX(PI / 2), c.steel, [-0.75, 0.54, 0.86]],
    [cy(0.1, 0.1, 0.06, 8).rotateX(PI / 2), BESI, [-0.75, 0.54, 0.845], nol, satu, 'logam'],
    ...taruh(kayuBulat(0.7, 0.1), [-0.75, 0.54, 1.06], 0.05),
    [cy(0.2, 0.23, 0.32, 8), c.log, [1.05, 0.08, 0.72], nol, satu, 'kulit'],
    [cy(0.18, 0.18, 0.02, 8), c.cut, [1.05, 0.4, 0.72], nol, satu, 'polos'],
    [bx(0.05, 0.6, 0.05), c.log, [1.12, 0.42, 0.72], [0, 0, -0.55]],
    [bx(0.2, 0.14, 0.05), c.steel, [1.04, 0.38, 0.72], [0, 0, -0.55]],
    ...taruh(peti(0.34), [1.16, 0.1, 1.22], 0.3),
    ...taruh(karung(0.14), [0.72, 0.1, 1.24])
  ]),
  /* Bangunan Serbaguna: gudang kayu dengan papan nama kosong */
  multi: mk([
    ...alas(2.86, 0.2),
    ...taruh(dinding(2.16, 1.15, 1.84, { k: '#a9774a', b: 'papan', miring: false }), [0, 0.18, -0.12]),
    [gable(2.16, 0.82, 1.8), '#a9774a', [0, 1.32, -0.12], nol, satu, 'papan'],
    [atap(2.78, 1.1, 2.36, 0.14, 0.1), '#a5703f', [0, 1.28, -0.12]],
    [cy(0.07, 0.07, 2.4, 6).rotateX(PI / 2), '#7a4f2c', [0, 2.43, -1.32], nol, satu, 'kayu'],
    ...taruh(pintu(0.82, 0.92), [0, 0.18, 0.84]),
    [bx(0.9, 0.06, 0.05), c.tim, [0, 0.62, 0.92], [0, 0, 0.82]],
    ...[-0.76, 0.76].flatMap(x => taruh(panjiDinding(0.3, 0.66), [x, 1.2, 0.84])),
    [cy(0.3, 0.3, 0.05, 10).rotateX(PI / 2), c.tim, [0, 1.72, 0.8]],
    [cy(0.2, 0.2, 0.07, 10).rotateX(PI / 2), c.gold, [0, 1.72, 0.8]],
    [bx(0.08, 1.05, 0.08), c.tim, [1.14, 0.18, 1.14]],
    [bx(0.66, 0.36, 0.05), '#ecd6a4', [1.0, 0.82, 1.2], [0, 0, -0.03], satu, 'papan'],
    [bx(0.74, 0.05, 0.08), c.tim, [1.0, 1.17, 1.2], [0, 0, -0.03]],
    ...taruh(peti(0.42), [-1.1, 0.18, 1.08], 0.1),
    ...taruh(peti(0.28), [-1.08, 0.6, 1.06], 0.6),
    ...taruh(tong(0.16, 0.4), [-0.66, 0.18, 1.18]),
    ...taruh(karung(0.15), [0.52, 0.18, 1.2])
  ]),
  /* Toko Item: kios beratap biru, tenda bergaris, dan barang dagangan di mejanya */
  shop: mk([
    ...alas(2.86, 0.2),
    ...taruh(dinding(2.36, 1.3, 1.25), [0, 0.18, -0.62]),
    [bx(1.7, 0.85, 0.08), c.dk, [0, 0.55, 0.01]],
    ...[-0.52, 0, 0.52].map((x, i) => [bx(0.34, 0.05, 0.2), c.tim, [x, 0.82 + (i % 2) * 0.18, 0.04]]),
    ...[
      ['#ff6d5c', -0.6],
      ['#8fe3ff', -0.44],
      ['#ffe07a', 0.52]
    ].map(([k, x]) => [ico(0.07, 1), k, [x, 0.95, 0.08]]),
    [gable(2.36, 0.82, 1.2), c.wall, [0, 1.48, -0.62]],
    [atap(2.84, 1.08, 1.7, 0.13, 0.08), '#3d6ea5', [0, 1.44, -0.62]],
    [cy(0.065, 0.065, 1.74, 6).rotateX(PI / 2), '#2a4f7c', [0, 2.56, -1.49], nol, satu, 'kayu'],
    ...[0, 1, 2, 3, 4, 5].map(i => [
      bx(0.43, 0.05, 1.24),
      i % 2 ? '#f7ecd2' : c.red,
      [-1.09 + 0.436 * i, 1.3, 0.68],
      [0.36, 0, 0],
      satu,
      'kain'
    ]),
    ...[0, 1, 2, 3, 4, 5].map(i => [
      cone(0.2, 0.18, 4),
      i % 2 ? '#f7ecd2' : c.red,
      [-1.09 + 0.436 * i, 1.1, 1.25],
      [PI, 0, 0],
      [1, 1, 0.16],
      'kain'
    ]),
    ...[-1.2, 1.2].map(x => [cy(0.045, 0.06, 1, 6), c.tim, [x, 0.18, 1.16]]),
    [bx(2.1, 0.44, 0.42), PAPAN, [0, 0.18, 0.74], nol, satu, 'papan'],
    [bx(2.26, 0.08, 0.54), '#c48a52', [0, 0.62, 0.74]],
    [ico(0.1, 1), '#ff6d5c', [-0.86, 0.83, 0.8]],
    [cy(0.04, 0.04, 0.1, 6), '#f4efe2', [-0.86, 0.9, 0.8]],
    [ico(0.1, 1), '#9be36a', [-0.6, 0.83, 0.72]],
    [cy(0.04, 0.04, 0.1, 6), '#f4efe2', [-0.6, 0.9, 0.72]],
    [bx(0.5, 0.04, 0.08), '#e6eef2', [-0.12, 0.73, 0.8], [0, 0.25, 0], satu, 'logam'],
    [bx(0.05, 0.06, 0.2), c.gold, [-0.36, 0.73, 0.86], [0, 0.25, 0]],
    [bx(0.26, 0.07, 0.32), '#2f6b57', [0.4, 0.72, 0.76], [0, -0.3, 0]],
    [cy(0.13, 0.1, 0.14, 8), c.gold, [0.84, 0.72, 0.76]],
    [cy(0.05, 0.05, 0.55, 6), c.tim, [0, 2.45, 0.05]],
    [cy(0.32, 0.32, 0.09, 16).rotateX(PI / 2), c.gold, [0, 3.06, 0.05]],
    [cy(0.21, 0.21, 0.12, 16).rotateX(PI / 2), '#ffe07a', [0, 3.06, 0.05], nol, satu, 'logam'],
    ...taruh(peti(0.32), [1.22, 0.18, 0.28], 0.2),
    ...taruh(tong(0.14, 0.36), [-1.24, 0.18, 0.36])
  ]),
  /* Kamp Pelatihan: tenda warna kerajaan, kuali ramuan pemulih, sasaran latihan, dan rak tombak */
  camp: mk([
    [cy(1.42, 1.44, 0.1, 14), '#a8875a', nol, nol, [1, 1, 0.98], 'plester'],
    ...Array.from({ length: 10 }, (_, i) => [
      [cy(0.1, 0.12, 0.78 + 0.14 * (i % 2), 7), c.log, [-1.3 + 0.289 * i, 0, -1.24], nol, satu, 'kulit'],
      [cone(0.1, 0.2, 7), c.cut, [-1.3 + 0.289 * i, 0.78 + 0.14 * (i % 2), -1.24], nol, satu, 'polos']
    ]).flat(),
    [bx(2.7, 0.08, 0.06), c.tim, [0, 0.5, -1.12]],
    [atap(1.98, 1.52, 1.74, 0.07, 0.12), c.red, [-0.4, 0.1, -0.2], nol, satu, 'kain'],
    ...[-0.86, 0.86].map(z => [atap(2.04, 1.58, 0.16, 0.08, 0), '#f7ecd2', [-0.4, 0.13, -0.2 + z], nol, satu, 'kain']),
    [gable(1.7, 1.36, 1.5), '#8f3322', [-0.4, 0.1, -0.24], nol, satu, 'kain'],
    [gable(0.72, 1.1, 0.06), c.dk, [-0.4, 0.1, 0.52]],
    ...[-1, 1].flatMap(s => [
      [cy(0.02, 0.02, 0.6, 4), '#e8d9b4', [-0.4 + s * 0.98, 0.42, 0.66], [0.5, 0, -s * 0.8]],
      [cy(0.045, 0.045, 1.72, 6), c.tim, [-0.4, 0.05, -0.2 + s * 0.94]]
    ]),
    [ico(0.08, 1), c.gold, [-0.4, 1.86, 0.74]],
    [cy(0.045, 0.045, 1.15, 6), c.tim, [-0.4, 1.6, -0.2]],
    [ico(0.08, 1), c.gold, [-0.4, 2.78, -0.2]],
    [bx(0.56, 0.34, 0.04), c.red, [-0.1, 2.36, -0.2], [0, 0.15, 0]],
    [gumpal(0.31, 0, 1, 1), '#3b3836', [0.98, 0.46, 0.82], nol, [1, 0.8, 1], 'logam'],
    [cy(0.33, 0.33, 0.07, 12), '#56524f', [0.98, 0.6, 0.82], nol, satu, 'logam'],
    [cy(0.27, 0.27, 0.03, 12), '#9be36a', [0.98, 0.655, 0.82]],
    [ico(0.07, 1), '#d2ffb8', [0.9, 0.72, 0.86]],
    [ico(0.05, 1), '#d2ffb8', [1.08, 0.7, 0.76]],
    ...[0, 1.05, 2.1].map(a => [
      cy(0.05, 0.05, 0.66, 6)
        .translate(0, -0.33, 0)
        .rotateZ(PI / 2),
      c.log,
      [0.98, 0.16, 0.82],
      [0, a, 0],
      satu,
      'kulit'
    ]),
    ...[0, 2.1, 4.2].map(a => [cone(0.1, 0.24, 5), '#ffb13d', [0.98 + Math.sin(a) * 0.2, 0.14, 0.82 + Math.cos(a) * 0.2]]),
    [bx(0.09, 0.9, 0.09), c.tim, [1.05, 0.05, -0.42]],
    [cy(0.19, 0.15, 0.46, 8), c.th, [1.05, 0.46, -0.42]],
    [bx(0.72, 0.09, 0.09), c.tim, [1.05, 0.74, -0.42]],
    [ico(0.16, 1), c.th2, [1.05, 1.08, -0.42]],
    [cy(0.1, 0.1, 0.03, 10).rotateX(PI / 2), '#f7ecd2', [1.05, 0.7, -0.25]],
    [cy(0.05, 0.05, 0.04, 8).rotateX(PI / 2), '#d84b3c', [1.05, 0.7, -0.24]],
    ...[-1.3, -0.78].map(x => [bx(0.08, 0.62, 0.08), c.tim, [x, 0.05, 1.12]]),
    [bx(0.66, 0.07, 0.09), c.tim, [-1.04, 0.56, 1.12]],
    ...[-0.18, 0, 0.18].flatMap(x => [
      [cy(0.025, 0.025, 1.05, 5), c.cut, [-1.04 + x, 0.05, 1.18], [-0.1, 0, 0]],
      [cone(0.06, 0.22, 4), c.steel, [-1.04 + x, 1.08, 1.07], [-0.1, 0, 0]]
    ])
  ]),
  /* Barak: dinding batu, atap merah kerajaan, panji, dan sasaran latihan di halamannya */
  rax: mk([
    ...alas(2.88, 0.25),
    ...taruh(dinding(2.32, 1.15, 1.9, { k: c.st, b: 'batu', miring: false }), [0, 0.23, -0.14]),
    [gable(2.32, 0.95, 1.86), c.wall, [0, 1.38, -0.14]],
    [bx(0.09, 0.86, 0.06), c.tim, [0, 1.4, 0.8]],
    ...[-1, 1].map(s => [bx(0.08, 0.92, 0.06), c.tim, [s * 0.08, 1.4, 0.8], [0, 0, -s * 0.78]]),
    [atap(2.88, 1.24, 2.46, 0.15, 0.1), c.roof2, [0, 1.33, -0.14]],
    [cy(0.08, 0.08, 2.5, 6).rotateX(PI / 2), c.tim, [0, 2.62, -1.4]],
    ...[-1, 1].map(s => [cone(0.09, 0.34, 6), c.gold, [0, 2.64, -0.14 + s * 1.22], [s * 0.5, 0, 0]]),
    ...taruh(pintu(0.66, 0.88), [0, 0.23, 0.82]),
    ...[-0.8, 0.8].flatMap(x => [
      ...taruh(panjiDinding(0.36, 0.86), [x, 1.3, 0.82]),
      [cy(0.035, 0.045, 2.8, 6), c.tim, [x * 1.62, 0.1, 1.24]],
      [cone(0.07, 0.2, 5), c.gold, [x * 1.62, 2.88, 1.24]],
      [panji(0.46, 0.7), c.red, [x * 1.62, 2.72, 0.98], [0, PI / 2, 0], satu, 'kain'],
      [cy(0.02, 0.02, 0.52, 4).rotateX(PI / 2), c.tim, [x * 1.62, 2.74, 0.72]]
    ]),
    [cy(0.3, 0.3, 0.08, 12).rotateX(PI / 2), c.gold, [0, 1.72, 0.86]],
    [cy(0.21, 0.21, 0.1, 12).rotateX(PI / 2), c.red, [0, 1.72, 0.87]],
    /* dua pedang bersilang di depan perisainya */ ...[-1, 1].map(s => [
      bx(0.06, 0.84, 0.03),
      c.steel,
      [s * 0.3, 1.42, 0.99],
      [0, 0, s * 0.78]
    ]),
    ...[-0.45, 0.45].flatMap(z => taruh(jendela(0.24, 0.34), [1.18, 0.72, z - 0.14], PI / 2)),
    ...[-0.18, 0, 0.18].flatMap(z => [
      [cy(0.022, 0.022, 0.95, 5), c.cut, [1.32, 0.23, 0.9 + z], [0, 0, 0.12]],
      [cone(0.05, 0.18, 4), c.steel, [1.2, 1.16, 0.9 + z], [0, 0, 0.12]]
    ]),
    ...taruh(peti(0.3), [-0.62, 0.23, 1.2], 0.3),
    ...taruh(tong(0.14, 0.34), [0.62, 0.23, 1.2])
  ]),
  /* Pandai Besi: bengkel dengan tungku menyala, landasan, dan pedang yang sedang didinginkan */
  smith: mk([
    ...alas(2.86, 0.2),
    ...taruh(dinding(1.5, 1.2, 1.96), [-0.55, 0.18, -0.15]),
    [gable(1.5, 0.82, 1.92), c.wall, [-0.55, 1.38, -0.15]],
    [atap(1.98, 1.08, 2.44, 0.14, 0.1), '#59606e', [-0.55, 1.33, -0.15]],
    [cy(0.07, 0.07, 2.48, 6).rotateX(PI / 2), '#434954', [-0.55, 2.46, -1.39], nol, satu, 'kayu'],
    ...taruh(pintu(0.5, 0.82), [-0.55, 0.18, 0.85]),
    ...taruh(jendela(0.3, 0.34), [-1.32, 0.66, -0.2], -PI / 2),
    [cy(0.22, 0.22, 0.07, 10).rotateX(PI / 2), c.red, [-0.55, 1.72, 0.84]],
    [cy(0.1, 0.1, 0.1, 8).rotateX(PI / 2), c.gold, [-0.55, 1.72, 0.84]],
    /* tungku */ [bx(1, 0.95, 0.95), c.st, [0.86, 0.18, -0.6], nol, satu, 'batuan'],
    [bx(1.1, 0.12, 1.05), c.st2, [0.86, 1.13, -0.6], nol, satu, 'batuan'],
    [cone(0.62, 0.8, 4), c.st, [0.86, 1.22, -0.68], [0, Q, 0], satu, 'batuan'],
    ...taruh(cerobong(1.72, 0.46), [0.86, 1.4, -0.7]),
    [bx(0.62, 0.58, 0.08), c.dk, [0.86, 0.32, -0.13]],
    [bx(0.48, 0.36, 0.1), '#ff8427', [0.86, 0.34, -0.13]],
    [bx(0.28, 0.18, 0.12), '#ffe07a', [0.86, 0.36, -0.13]],
    [bx(0.8, 0.13, 0.2), c.st2, [0.86, 0.9, -0.1], nol, satu, 'batuan'],
    ...[0, 1, 2, 3].map(i => [gumpal(0.09, 0.2, i, 0, 0.8), '#3a3634', [0.52 + i * 0.2, 0.24, 0.04 + (i % 2) * 0.08], nol, satu, 'batuan']),
    /* landasan */ [cy(0.2, 0.24, 0.3, 8), c.log, [0.8, 0.18, 0.62], nol, satu, 'kulit'],
    [bx(0.2, 0.14, 0.2), '#474d54', [0.8, 0.48, 0.62], nol, satu, 'logam'],
    [bx(0.54, 0.15, 0.26), '#6c757d', [0.8, 0.61, 0.62], nol, satu, 'logam'],
    [cone(0.1, 0.28, 6), '#6c757d', [1.06, 0.69, 0.62], [0, 0, -PI / 2], satu, 'logam'],
    [bx(0.3, 0.03, 0.06), '#ff9a3d', [0.76, 0.76, 0.62]],
    /* tong air dengan dua pedang */ ...taruh(tong(0.2, 0.42), [0.2, 0.18, 1.12]),
    [bx(0.05, 0.52, 0.02), c.steel, [0.14, 0.5, 1.12], [0, 0, 0.16]],
    [bx(0.16, 0.04, 0.05), c.gold, [0.06, 0.98, 1.12], [0, 0, 0.16]],
    [bx(0.05, 0.5, 0.02), c.steel, [0.26, 0.5, 1.1], [0, 0, -0.18]],
    [bx(0.16, 0.04, 0.05), c.gold, [0.35, 0.96, 1.1], [0, 0, -0.18]],
    ...taruh(karung(0.15, '#5c5450'), [1.22, 0.18, 1.18]),
    ...taruh(peti(0.3), [-1.16, 0.18, 1.18], 0.2)
  ]),
  /* Altar Hero: pelataran batu melingkar, pedang di tengah, dan empat api abadi */
  altar: mk([
    ...alas(2.92, 0.2),
    [cy(1.24, 1.34, 0.24, 16), c.st, [0, 0.18, 0]],
    [cy(0.87, 0.95, 0.2, 16), '#d9d2c0', [0, 0.42, 0]],
    [new T.TorusGeometry(1.04, 0.035, 5, 28).rotateX(PI / 2), c.gold, [0, 0.43, 0]],
    ...corners(1.16, bx(0.36, 1.3, 0.36), c.st, 0.18),
    ...corners(1.16, bx(0.48, 0.16, 0.48), c.st2, 0.16),
    ...corners(1.16, bx(0.48, 0.12, 0.48), c.st2, 1.46),
    ...corners(1.16, cy(0.2, 0.12, 0.14, 8), BESI, 1.56).map(e => [...e, nol, satu, 'logam']),
    ...corners(1.16, cone(0.16, 0.44, 7), '#ff8427', 1.66),
    ...corners(1.16, cone(0.09, 0.26, 7), '#ffe07a', 1.76).map(([g, k, [x, y, z]]) => [g, k, [x + 0.03, y, z + 0.08]]),
    [bx(1.44, 1.9, 0.28), c.st, [0, 0.18, -1.05]],
    ...[-1, 1].map(s => [cy(0.13, 0.16, 1.92, 8), '#d9d2c0', [s * 0.74, 0.18, -0.96]]),
    [atap(1.9, 0.6, 0.6, 0.12, 0.03), c.roof2, [0, 2.06, -1.05]],
    ...taruh(panjiDinding(0.66, 1.2), [0, 1.92, -0.9]),
    ...[-1.16, 1.16].flatMap(x => taruh(panjiDinding(0.24, 0.7), [x, 1.36, 1.34])),
    [gumpal(0.36, 0.18, 6, 1, 0.8), c.st2, [0, 0.74, 0], nol, [1, 0.7, 1], 'batuan'],
    [bx(0.18, 1, 0.07), c.steel, [0, 0.9, 0]],
    [bx(0.05, 0.96, 0.09), '#eef4f6', [0, 0.92, 0], nol, satu, 'logam'],
    [bx(0.64, 0.12, 0.15), c.gold, [0, 1.88, 0]],
    [cy(0.055, 0.055, 0.32, 6), c.tim, [0, 1.98, 0]],
    [ico(0.11, 1), c.gold, [0, 2.37, 0]]
  ]),
  /* Menara Jaga: penjaga bertopi jerami dan lonceng, tanpa senjata */
  tower: mk([
    ...badan(c.tim),
    ...kanopi(c.th, c.th2),
    [cy(0.14, 0.21, 0.42, 8), '#8a6a45', [0, 2.65, 0.05], nol, satu, 'kain'],
    [ico(0.17, 1), c.skin, [0, 3.2, 0.07]],
    [cy(0.28, 0.3, 0.04, 10), c.th2, [0, 3.28, 0.07]],
    [cone(0.17, 0.16, 8), c.th2, [0, 3.31, 0.07]],
    [cone(0.15, 0.24, 8), c.gold, [0.33, 3.28, 0.33]],
    [ico(0.055), c.dk, [0.33, 3.27, 0.33]]
  ]),
  bow: mk([...badan(c.gold, c.red), ...kanopi(c.roof2, c.gold), [cy(1.16, 1.16, 0.07, 10), c.gold, [0, 3.6, 0]]]),
  cannon: mk([
    ...badan('#4a5257', c.red),
    [cy(1.06, 0.88, 0.36, 10), c.st2, [0, 2.3, 0]],
    [cy(1.08, 1.08, 0.1, 10), '#4a5257', [0, 2.62, 0], nol, satu, 'logam'],
    ...Array.from({ length: 8 }, (_, i) => [
      bx(0.44, 0.32, 0.2),
      c.st,
      [Math.sin((i + 0.5) * Q) * 0.95, 2.7, Math.cos((i + 0.5) * Q) * 0.95],
      [0, (i + 0.5) * Q, 0],
      satu,
      'batuan'
    ])
  ]),
  storm: mk([
    ...badan(c.orb, '#2f62b0'),
    [cy(0.32, 0.46, 0.26, 10), c.st2, [0, 2.6, 0]],
    [cy(0.13, 0.21, 1.6, 10), '#4b5560', [0, 2.8, 0], nol, satu, 'logam'],
    ...[
      [0.48, 3.06],
      [0.39, 3.42],
      [0.3, 3.78]
    ].map(([r, y]) => [new T.TorusGeometry(r, 0.08, 6, 16).rotateX(PI / 2), '#e0913f', [0, y, 0], nol, satu, 'logam']),
    ...corners(0.6, bx(0.1, 0.72, 0.1), '#4b5560', 2.62).map(e => [...e, nol, satu, 'logam']),
    ...corners(0.6, ico(0.12, 1), c.orb, 3.42)
  ]),
  frost: mk([
    ...badan('#bfeaf7', '#3a8fb8'),
    [cy(0.88, 0.88, 0.07, 10), '#d3eef8', [0, 2.63, 0]],
    ...Array.from({ length: 7 }, (_, i) => {
      const a = (i * PI * 2) / 7 + 0.3,
        t = i % 2;
      return [
        cone(t ? 0.17 : 0.23, t ? 0.62 : 1, 5),
        t ? '#e9f9ff' : '#9fdcf2',
        [Math.sin(a) * 0.58, 2.6, Math.cos(a) * 0.58],
        [Math.cos(a) * 0.42, 0, -Math.sin(a) * 0.42]
      ];
    }),
    ...Array.from({ length: 8 }, (_, i) => [
      cone(0.08, i % 2 ? 0.26 : 0.42, 5).rotateX(PI),
      '#e3f6ff',
      [Math.sin(i * Q) * 0.9, 2.36, Math.cos(i * Q) * 0.9]
    ])
  ]),
  /* Tambang Emas: bukit batu dengan mulut tambang berkerangka kayu dan urat emas */
  mine: mk([
    [gumpal(1.72, 0.13, 3, 2, 0.75), '#8f867b', [-0.3, 0.3, -0.5], [0.3, 0.4, 0], [1, 1, 0.98], 'batuan'],
    [gumpal(1.2, 0.16, 8, 1, 0.75), '#7f776e', [1, 0.2, -0.75], [0, 1, 0.2], satu, 'batuan'],
    [gumpal(1.1, 0.16, 5, 1, 0.75), '#a0978a', [-1.2, 0.2, 0.42], [0.5, 0, 0.4], satu, 'batuan'],
    [gumpal(0.72, 0.18, 2, 1, 0.75), '#776f66', [-0.2, 1.75, -0.6], [1, 1, 0], satu, 'batuan'],
    [gumpal(0.46, 0.2, 7, 1, 0.75), '#8f867b', [1.5, 0.1, 0.8], nol, satu, 'batuan'],
    [gumpal(0.26, 0.2, 4, 1, 0.75), '#a0978a', [-0.95, 0.05, 1.5], nol, satu, 'batuan'],
    [bx(1.15, 1.2, 0.6), c.dk, [0.25, 0, 0.92]],
    ...[-0.38, 0.88].flatMap((x, i) => [
      [bx(0.2, 1.4, 0.25), c.tim, [x, 0, 1.24], [0, 0, i ? 0.04 : -0.04]],
      [bx(0.12, 0.5, 0.14), c.tim, [x + (i ? -0.02 : 0.02), 0.94, 1.26], [0, 0, i ? 0.7 : -0.7]]
    ]),
    [bx(1.72, 0.24, 0.34), c.log, [0.25, 1.32, 1.24], [0, 0, 0.03]],
    [bx(1.5, 0.12, 0.5), PAPAN, [0.25, 1.55, 1.16], [0.15, 0, 0.03], satu, 'papan'],
    [cy(0.1, 0.13, 0.2, 6), c.gold, [0.82, 1.0, 1.42]],
    ...[
      [-0.95, 1.15, 0.5, 0.5, 0.3],
      [-1.35, 0.95, 0.85, 0.36, 0.6],
      [1.35, 0.95, -0.05, 0.5, -0.4],
      [1.6, 0.6, 0.3, 0.32, -0.7],
      [-0.5, 2.05, 0.1, 0.42, 0.1],
      [0.5, 1.6, 0.1, 0.3, -0.3],
      [-0.72, 1.3, 0.62, 0.3, -0.3],
      [-1.55, 0.5, 1.1, 0.26, 0.9]
    ].map(([x, y, z, s, r]) => [new T.OctahedronGeometry(1), c.gold, [x, y, z], [0.3, r, r], [s * 0.42, s, s * 0.42], 'polos']),
    /* rel dan gerobak */ ...[0.94, 1.26].map(x => [bx(0.05, 0.05, 0.9), BESI, [x, 0.04, 1.46], nol, satu, 'logam']),
    ...[1.16, 1.46, 1.76].map(z => [bx(0.5, 0.04, 0.09), c.tim, [1.1, 0.01, z]]),
    [bx(0.5, 0.28, 0.4), PAPAN, [1.1, 0.16, 1.5], nol, satu, 'papan'],
    [bx(0.54, 0.06, 0.44), BESI, [1.1, 0.4, 1.5], nol, satu, 'logam'],
    [gumpal(0.19, 0.2, 3, 0, 0.8), c.gold, [1.03, 0.45, 1.5]],
    [gumpal(0.14, 0.2, 5, 0, 0.8), c.gold, [1.24, 0.44, 1.44]],
    ...[0.86, 1.34].flatMap(x => [1.36, 1.64].map(z => [cy(0.09, 0.09, 0.05, 8).rotateZ(PI / 2), c.dk, [x + 0.02, 0.12, z]]))
  ]),
  /* tambang batu bara: bentuk yang sama, bijihnya hitam mengilap */
  mineC: mk([
    [gumpal(1.75, 0.2, 5), '#6d6a68', [0, 0.35, -0.2], nol, [1, 0.85, 0.95], 'batuan'],
    [gumpal(1.05, 0.22, 6), '#7b7876', [-1, 0.2, 0.7], nol, [1, 0.8, 1], 'batuan'],
    [gumpal(0.9, 0.22, 7), '#64615f', [1.1, 0.15, 0.6], nol, [1, 0.8, 1], 'batuan'],
    [bx(1.1, 1.15, 0.25), '#1a1613', [0, 0, 1.22]],
    [bx(0.18, 1.3, 0.3), c.tim, [-0.62, 0, 1.3]],
    [bx(0.18, 1.3, 0.3), c.tim, [0.62, 0, 1.3]],
    [bx(1.6, 0.2, 0.36), c.tim, [0, 1.24, 1.3]],
    ...[
      [-1.2, 0.95, 0.9],
      [1.15, 0.75, 1],
      [0.75, 1.5, 0.35],
      [-0.6, 1.62, 0.3],
      [1.55, 0.35, 1.05],
      [-1.6, 0.35, 1.2],
      [0.1, 1.85, -0.2]
    ].flatMap(([x, y, z], i) => [
      [ico(0.24 + (i % 3) * 0.06), '#23252b', [x, y, z], [i, i * 2, 0]],
      [ico(0.12), '#4b505c', [x + 0.2, y - 0.08, z + 0.1], [i * 2, i, 0]]
    ])
  ]),
  /* Pos Tambang: gubuk kayu beratap jerami dengan gerobak dan karung di depannya */
  pos: mk([
    ...alas(2.7, 0.16),
    ...taruh(dinding(2, 1.25, 1.7), [0, 0.16, -0.3]),
    [gable(2, 0.72, 1.66), c.wall, [0, 1.4, -0.3], nol, satu, 'plester'],
    [atap(2.62, 0.95, 2.3, 0.16, 0.1), c.th, [0, 1.36, -0.3], nol, satu, 'jerami'],
    ...taruh(pintu(0.62, 0.95), [0, 0.16, 0.56]),
    ...taruh(tong(0.2, 0.5), [1.15, 0.16, 0.75]),
    ...taruh(peti(0.42), [-1.1, 0.16, 0.8]),
    ...taruh(karung(0.2), [-0.6, 0.16, 1.05]),
    ...taruh(obor(1.3), [1.2, 0.16, 1.15]),
    [cy(0.04, 0.04, 1.5, 6), c.tim, [-0.95, 1.6, -0.3]],
    [bx(0.62, 0.4, 0.03), c.red, [-0.62, 2.6, -0.3], nol, [1, 1, 1], 'kain']
  ]),
  /* Sawah: petak berlumpur, padi berderet, dan pematang */
  sawah: mk([
    [bx(2.94, 0.1, 2.94), '#5a4129', [0, 0, 0]],
    [bx(2.6, 0.03, 2.6), '#6f8f8a', [0, 0.1, 0]],
    ...[1, -1].flatMap(q => [
      [bx(2.96, 0.2, 0.18), '#7d5c38', [0, 0, 1.4 * q]],
      [bx(0.18, 0.2, 2.96), '#7d5c38', [1.4 * q, 0, 0]]
    ]),
    ...Array.from({ length: 25 }, (_, i) => {
      const x = ((i % 5) - 2) * 0.5,
        z = (Math.floor(i / 5) - 2) * 0.5,
        k = ['#a9b84a', '#c6bd55', '#93ab42'][(i * 7) % 3];
      return [
        [cone(0.13, 0.42, 5), k, [x + ((i * 13) % 5) * 0.02, 0.1, z]],
        [cone(0.08, 0.5, 4), k, [x + 0.09, 0.1, z + 0.06], [0.2, 0, -0.25]]
      ];
    }).flat(),
    /* orang-orangan sawah */
    [cy(0.035, 0.035, 1, 5), c.tim, [1.15, 0.1, -1.1]],
    [bx(0.62, 0.05, 0.05), c.tim, [1.15, 0.75, -1.1]],
    [bx(0.26, 0.34, 0.14), '#c9803f', [1.15, 0.5, -1.1]],
    [cone(0.24, 0.2, 8), '#d9a94f', [1.15, 1.08, -1.1]]
  ]),
  /* Dermaga: pondok di darat, papan titian menjorok ke air (+z), perahu, dan jala yang dijemur */
  dermaga: mk([
    ...alas(2.7, 0.14),
    ...taruh(dinding(1.35, 0.95, 1.2, { k: '#b98a58', b: 'papan', miring: false }), [-0.55, 0.14, -0.62]),
    [gable(1.35, 0.55, 1.16), '#b98a58', [-0.55, 1.08, -0.62], nol, satu, 'papan'],
    [atap(1.85, 0.78, 1.62, 0.13, 0.08), c.th, [-0.55, 1.04, -0.62], nol, satu, 'jerami'],
    ...taruh(pintu(0.42, 0.7), [-0.55, 0.14, 0]),
    /* titian */ ...Array.from({ length: 11 }, (_, i) => [
      bx(1.02 + rnd(i) * 0.12, 0.07, 0.3),
      i % 3 ? PAPAN : '#9c6b41',
      [0.5, 0.24, 0.28 + i * 0.34],
      [0, (rnd(i + 5) - 0.5) * 0.06, 0],
      satu,
      'papan'
    ]),
    ...[-1, 1].flatMap(a => [
      [bx(0.09, 0.1, 3.7), c.tim, [0.5 + a * 0.4, 0.15, 2]],
      ...[1.5, 2.7, 3.8].map(z => [cy(0.07, 0.08, 1.35, 7), c.log, [0.5 + a * 0.55, -0.65, z]])
    ]),
    [cy(0.075, 0.075, 0.9, 7), c.log, [1.05, 0, 3.8]],
    ...taruh(obor(0.5), [1.05, 0.88, 3.8]),
    /* perahu */ [bx(0.62, 0.2, 1.3), '#8a4f2c', [-0.62, -0.1, 2.75], nol, satu, 'papan'],
    [bx(0.44, 0.06, 1.1), '#5a3520', [-0.62, 0.09, 2.75]],
    [
      cone(0.31, 0.5, 4)
        .rotateX(PI / 2)
        .rotateZ(PI / 4),
      '#8a4f2c',
      [-0.62, 0.02, 3.4]
    ],
    ...[-1, 1].map(a => [bx(0.05, 0.1, 1.34), c.tim, [-0.62 + a * 0.3, 0.08, 2.75]]),
    [bx(0.56, 0.05, 0.16), c.log, [-0.62, 0.1, 2.6]],
    /* jemuran jala dan ikan */ ...[-0.55, 0.55].map(z => [cy(0.035, 0.04, 1.05, 5), c.tim, [1.22, 0.14, -0.7 + z]]),
    [bx(0.04, 0.04, 1.2), c.tim, [1.22, 1.12, -0.7]],
    [bx(0.02, 0.62, 1), '#cfc6a8', [1.22, 0.5, -0.7], nol, satu, 'kain'],
    ...[-0.3, 0, 0.3].map(z => [cone(0.07, 0.28, 5), '#8fb3bf', [1.17, 0.72, -0.7 + z], [PI, 0, 0]]),
    ...taruh(tong(0.16, 0.38), [-1.1, 0.14, 0.45]),
    ...taruh(peti(0.3), [1.1, 0.14, 0.25]),
    ...[-0.08, 0.06].map(x => [cone(0.06, 0.24, 5), '#9fc0c9', [1.1 + x, 0.48, 0.25], [PI / 2, 0, x * 3]])
  ]),
  obor: mk([
    ...[0, 1, 2].map(i => [
      cy(0.04, 0.05, 1.25, 6),
      c.tim,
      [Math.sin(i * 2.09) * 0.2, 0, Math.cos(i * 2.09) * 0.2],
      [Math.cos(i * 2.09) * -0.17, 0, Math.sin(i * 2.09) * 0.17]
    ]),
    [cy(0.27, 0.16, 0.2, 9), BESI, [0, 1.12, 0], nol, satu, 'logam'],
    [cone(0.2, 0.5, 7), '#ff8427', [0, 1.28, 0]],
    [cone(0.11, 0.34, 6), '#ffe07a', [0.02, 1.32, 0.06]],
    ...[0, 1, 2, 3].map(i => [ico(0.12), c.st2, [Math.sin(i * 1.57) * 0.3, 0.05, Math.cos(i * 1.57) * 0.3], [i, i, 0]])
  ]),
  duri: mk([
    [bx(0.94, 0.07, 0.94), '#4a3524', [0, 0, 0]],
    ...Array.from({ length: 9 }, (_, i) => [
      cone(0.075, 0.36, 5),
      i % 2 ? '#c5ced3' : '#a9703f',
      [((i % 3) - 1) * 0.29, 0.05, (Math.floor(i / 3) - 1) * 0.29],
      [((i % 3) - 1) * 0.12, 0, (1 - Math.floor(i / 3)) * 0.12]
    ])
  ]),
  /* peti di peta, dan sangkar tempat hero ditawan */
  petiH: mk([
    [bx(0.95, 0.42, 0.62), '#a9703f', [0, 0, 0], nol, satu, 'papan'],
    [cy(0.31, 0.31, 0.95, 10).rotateZ(PI / 2), '#94623a', [0.475, 0.42, 0], nol, satu, 'papan'],
    [bx(1, 0.09, 0.66), c.gold, [0, 0.36, 0]],
    [bx(0.1, 0.72, 0.68), c.gold, [-0.3, 0.02, 0]],
    [bx(0.1, 0.72, 0.68), c.gold, [0.3, 0.02, 0]],
    [bx(0.17, 0.2, 0.08), '#fff0b0', [0, 0.3, 0.34]]
  ]),
  /* reruntuhan: lantai batu, tiang patah, dan puing */
  runtuh: mk([
    [cy(3.1, 3.3, 0.12, 16), c.st2, [0, 0, 0], nol, satu, 'batu'],
    [cy(2.2, 2.3, 0.1, 16), c.st, [0, 0.1, 0], nol, satu, 'batu'],
    ...[1.9, 0.8, 2.4, 1.3, 0.6, 2.1, 1.6].flatMap((h, i) => {
      const a = i * 0.898 + 0.3,
        x = Math.cos(a) * 2.75,
        z = Math.sin(a) * 2.75;
      return [
        [cy(0.27, 0.3, h, 9), c.st, [x, 0.1, z], nol, satu, 'batu'],
        [bx(0.74, 0.16, 0.74), c.st2, [x, 0.1, z], nol, satu, 'batu'],
        ...(h > 1.5 ? [[bx(0.7, 0.18, 0.7), c.st2, [x, h + 0.08, z], nol, satu, 'batu']] : [])
      ];
    }),
    [cy(0.26, 0.26, 1.7, 9).rotateZ(PI / 2), c.st, [1.4, 0.4, 1.7], [0, 0.7, 0], satu, 'batu'],
    [bx(0.5, 0.36, 0.42), c.st2, [-1.5, 0.12, 1.5], [0, 0.5, 0], satu, 'batu'],
    [bx(0.34, 0.26, 0.4), c.st, [-1, 0.12, 2], [0, 1.1, 0], satu, 'batu']
  ]),
  /* gerobak pedagang: bak kayu, dua roda, atap kain, dan barangnya */
  gerobak: mk([
    [bx(1.7, 0.5, 1), c.tim, [0, 0.42, 0], nol, satu, 'papan'],
    [bx(1.82, 0.08, 1.1), c.log, [0, 0.9, 0], nol, satu, 'papan'],
    ...[-0.6, 0.6].map(z => [cy(0.42, 0.42, 0.1, 12).rotateX(PI / 2), c.log, [0.35, 0.42, z], nol, satu, 'papan']),
    ...[-0.8, 0.8].flatMap(x => [-0.46, 0.46].map(z => [cy(0.04, 0.04, 1.2, 5), c.log, [x, 0.9, z]])),
    [cone(1.35, 0.62, 4).rotateY(PI / 4), c.red, [0, 2.08, 0], nol, [1, 1, 0.68], 'kain'],
    [bx(1.95, 0.12, 1.3), '#fff0d2', [0, 2, 0], nol, satu, 'kain'],
    [bx(1.3, 0.08, 0.08), c.log, [-1.35, 0.6, 0.3], nol, satu, 'papan'],
    [bx(1.3, 0.08, 0.08), c.log, [-1.35, 0.6, -0.3], nol, satu, 'papan'],
    [bx(0.4, 0.34, 0.4), '#a9703f', [-0.45, 0.98, 0.1], [0, 0.3, 0], satu, 'papan'],
    [ico(0.22, 1), c.gold, [0.15, 1.16, 0.12]],
    [cy(0.17, 0.2, 0.42, 8), '#5b8bbd', [0.55, 0.98, -0.12]]
  ]),
  /* kemah pengungsi, tujuan mengantar kayu */
  kemah: mk([
    [cone(1.25, 1.6, 6), '#e9d3a2', [0, 0, 0], nol, satu, 'kain'],
    [cone(0.5, 0.9, 3), '#5a3b22', [0, 0, 0.86], [0, 0, 0], [0.9, 1, 0.5]],
    [cy(0.04, 0.04, 0.5, 5), c.log, [0, 1.45, 0]],
    [bx(0.5, 0.26, 0.02), c.red, [0.26, 1.7, 0], nol, satu, 'kain'],
    ...[0, 1, 2].map(i => [
      cy(0.09, 0.09, 0.8, 7).rotateZ(PI / 2),
      c.log,
      [1.7, 0.1 + i * 0.16, 0.5 - i * 0.05],
      [0, 0.25 * i, 0],
      satu,
      'papan'
    ]),
    [cy(0.34, 0.4, 0.14, 8), c.st2, [-1.5, 0, 0.9], nol, satu, 'batu'],
    [cone(0.18, 0.42, 6), '#ff9d42', [-1.5, 0.12, 0.9]]
  ]),
  ...Object.fromEntries(
    [
      ['tandas', '#ff5a3d'],
      ['tandat', '#ffd23f'],
      ['tandak', '#5fb4ff']
    ].map(([k, w]) => [
      k,
      mk([
        [new T.TorusGeometry(1.5, 0.09, 6, 36).rotateX(PI / 2), w, [0, 0.12, 0]],
        [cone(0.5, 0.9, 4).rotateX(PI), w, [0, 2.5, 0]],
        [bx(0.26, 0.8, 0.26), w, [0, 2.4, 0]]
      ])
    ])
  ),
  sangkar: mk([
    [cy(1, 1.08, 0.12, 12), c.st2, [0, 0, 0]],
    [cy(0.86, 0.92, 0.1, 12), c.tim, [0, 1.95, 0]],
    [cone(0.86, 0.4, 12), c.tim, [0, 2.05, 0]],
    ...Array.from({ length: 10 }, (_, i) => [
      cy(0.035, 0.035, 1.85, 5),
      '#7f7f80',
      [Math.sin(i * 0.628) * 0.86, 0.1, Math.cos(i * 0.628) * 0.86],
      nol,
      satu,
      'logam'
    ])
  ]),
  dummy: mk([
    [cy(0.06, 0.07, 1.05, 6), c.tim],
    [bx(1, 0.09, 0.09), c.log, [0, 0.78, 0]],
    [cy(0.24, 0.2, 0.55, 9), c.th, [0, 0.42, 0]],
    ...[-0.5, 0.5].map(x => [cone(0.09, 0.2, 7), c.th, [x, 0.72, 0]]),
    [cy(0.25, 0.25, 0.05, 9), c.tim, [0, 0.52, 0]],
    [ico(0.2, 1), '#e9cf94', [0, 1.18, 0], nol, satu, 'kain'],
    [cy(0.16, 0.16, 0.03, 14).rotateX(PI / 2), '#fff5df', [0, 0.74, 0.24]],
    [cy(0.09, 0.09, 0.04, 14).rotateX(PI / 2), c.red, [0, 0.74, 0.25]],
    [cy(0.3, 0.36, 0.08, 9), c.st2, nol, nol, satu, 'batuan']
  ]),
  hut: mk([
    ...alas(1.84, 0.14),
    ...taruh(dinding(1.35, 0.8, 1.3, { k: '#b98a58', b: 'papan', miring: false }), [0, 0.12, 0]),
    [gable(1.35, 0.6, 1.26), '#b98a58', [0, 0.9, 0], nol, satu, 'papan'],
    [atap(1.88, 0.84, 1.72, 0.13, 0.08), c.th, [0, 0.84, 0]],
    [cy(0.07, 0.07, 1.76, 6).rotateX(PI / 2), c.th2, [0, 1.74, -0.88]],
    [cy(0.34, 0.34, 0.05, 16).rotateX(PI / 2), '#fff5df', [0, 0.52, 0.68]],
    [cy(0.22, 0.22, 0.06, 16).rotateX(PI / 2), c.red, [0, 0.52, 0.69]],
    [cy(0.1, 0.1, 0.07, 10).rotateX(PI / 2), '#fff5df', [0, 0.52, 0.7]],
    [cy(0.03, 0.03, 0.6, 5), c.tim, [0, 1.7, 0]],
    [bx(0.36, 0.22, 0.03), c.red, [0.19, 2.04, 0]]
  ])
};

/* ===== TEMBOK DAN GERBANG ===== m = arah yang tersambung, lihat bentukPg. Yang lurus tanpa tiang, jadi deretannya rata. +16 = lurus dengan tiang. Tiap bentuk dibuat saat pertama kali dibutuhkan */
const lengan = a =>
  taruh(
    [
      [bx(0.5, 0.24, 0.58), c.st2, [0.25, 0, 0], nol, satu, 'batuan'],
      [bx(0.5, 0.78, 0.42), c.st, [0.25, 0.24, 0]],
      [bx(0.5, 0.09, 0.54), c.st2, [0.25, 1, 0], nol, satu, 'batuan'],
      [bx(0.27, 0.2, 0.5), c.st, [0.25, 1.09, 0]]
    ],
    nol,
    a
  );
const tiang = [
  [bx(0.7, 0.28, 0.7), c.st2, nol, [0, 0.03, 0], satu, 'batuan'],
  [bx(0.56, 1.1, 0.56), c.st, [0, 0.26, 0]],
  [bx(0.6, 0.17, 0.6), c.red, [0, 1.02, 0], nol, satu, 'kain'],
  [bx(0.7, 0.12, 0.7), c.st2, [0, 1.3, 0], nol, satu, 'batuan'],
  [cone(0.4, 0.3, 4), c.st, [0, 1.42, 0], [0, Q, 0]]
];
const bentukT: Record<number, any> = {},
  tembokG = m =>
    (bentukT[m] ??= mk([...(m === 5 || m === 10 ? [] : tiang), ...[1, 2, 4, 8].flatMap((b, i) => (m & b ? lengan((-i * PI) / 2) : []))]));
/* gerbang: dua menara pendek di kiri kanan, balok batu di atasnya, dan dua daun pintu yang terbuka untuk kawan. Jalannya ke arah z. DAUN = letak engselnya */
const DAUN = 0.56;
Object.assign(GEDUNG, {
  wall: mk([...tiang, ...lengan(0), ...lengan(PI)]),
  gate: mk([
    [bx(1.2, 0.05, 1.96), '#a8875a', nol, nol, satu, 'plester'],
    ...[-1, 1].flatMap(s => [
      [bx(0.5, 0.3, 1.94), c.st2, [s * 0.76, 0, 0], nol, satu, 'batuan'],
      [bx(0.42, 1.56, 1.8), c.st, [s * 0.77, 0.28, 0]],
      [bx(0.52, 0.12, 1.94), c.st2, [s * 0.76, 1.8, 0], nol, satu, 'batuan'],
      ...[-0.72, 0, 0.72].map(z => [bx(0.46, 0.24, 0.36), c.st, [s * 0.76, 1.92, z]]),
      ...[-1, 1].map(z => [bx(0.3, 0.72, 0.05), c.red, [s * 0.78, 0.82, z * 0.93], nol, satu, 'kain']),
      ...[-1, 1].map(z => [bx(0.36, 0.06, 0.08), c.gold, [s * 0.78, 1.54, z * 0.93]])
    ]),
    [bx(1.2, 0.34, 1.02), c.st, [0, 1.64, 0]],
    [bx(1.24, 0.1, 1.16), c.st2, [0, 1.98, 0], nol, satu, 'batuan'],
    ...[-0.36, 0.36].flatMap(x => [-0.46, 0.46].map(z => [bx(0.3, 0.2, 0.2), c.st, [x, 2.08, z]])),
    ...[-1, 1].map(z => [bx(1.2, 0.12, 0.14), c.tim, [0, 1.54, z * 0.5]])
  ]),
  daun: mk([
    [bx(0.53, 1.46, 0.09), PAPAN, [0.27, 0.05, 0], nol, satu, 'papan'],
    ...[0.32, 1.1].map(y => [bx(0.53, 0.09, 0.13), BESI, [0.27, y, 0], nol, satu, 'logam']),
    [ico(0.05, 1), c.gold, [0.46, 0.75, 0.07]]
  ])
});

export { DAUN, GEDUNG, tembokG };
