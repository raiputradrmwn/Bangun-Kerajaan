/* Model pohon, rumput, dan batu. */
import * as T from 'three';
import { cy, gumpal, mk, rnd, rok } from './bentuk';
import { POHON } from './warna';

const satu = [1, 1, 1],
  nol = [0, 0, 0],
  /* lengkung tajuk pohon rindang: lebih bulat daripada cemara */ kubah = [0.66, 0.68, 0.86];

/* daun kecil di pangkal bunga: satu segitiga, terlihat dari dua sisi */
const daunan = (h, w, l) => {
  const g: any = new T.BufferGeometry(),
    a = [-w / 2, 0, 0],
    b = [w / 2, 0, 0],
    c = [0, h, l];
  g.setAttribute('position', new T.Float32BufferAttribute([a, b, c, b, a, c].flat(), 3));
  return g;
};
/* bilah daun: dua ruas yang merunduk ke arah z, terlihat dari dua sisi. h = tinggi, w = lebar, l = seberapa jauh ujungnya rebah */
const bilah = (h, w, l) => {
  const a = [-w / 2, 0, 0],
    b = [w / 2, 0, 0],
    c = [-w * 0.42, h * 0.72, l * 0.36],
    d = [w * 0.42, h * 0.72, l * 0.36],
    e = [0, h, l],
    g: any = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([a, b, d, a, d, c, c, d, e, b, a, d, d, a, c, d, c, e].flat(), 3));
  return g;
};
/* kepala bunga berkelopak lima, sedikit menguncup */
const kembang = r => {
  const p = [],
    t = i => {
      const q = (i / 10) * Math.PI * 2,
        k = i % 2 ? r * 0.6 : r;
      return [Math.sin(q) * k, i % 2 ? 0 : r * 0.22, Math.cos(q) * k];
    };
  for (let i = 0; i < 10; i++) p.push(0, 0, 0, ...t(i), ...t(i + 1));
  const g: any = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  return g;
};
/* tanaman kecil diterangi seperti tanah di bawahnya, jadi tidak terlihat sebagai duri gelap */
const rebah = g => {
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) {
    const v = new T.Vector3(n.getX(i) * 0.35, 1, n.getZ(i) * 0.35).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
};
/* satu rumpun bunga: beberapa tangkai berdaun, k = warna kelopak, t = warna tengahnya */
const rumpun = (k, t, n, r, awal) =>
  rebah(
    mk(
      [...Array(n).keys()].flatMap(i => {
        const a = awal + i * 2.4,
          j = 0.07 + Math.sqrt((i + 0.4) / n) * 0.42,
          h = 0.13 + rnd(i + awal) * 0.12,
          x = Math.sin(a) * j,
          z = Math.cos(a) * j,
          m = [(rnd(i + 3) - 0.5) * 0.5, a, (rnd(i + 8) - 0.5) * 0.5];
        return [
          [daunan(h, 0.07, 0.03), '#6f9240', [x, 0, z], [0, a, 0]],
          [daunan(h * 0.8, 0.12, 0.16), '#7fa04a', [x, 0, z], [0, a + 2.2, 0]],
          [kembang(r * (0.85 + rnd(i + 5) * 0.3)), k, [x, h, z], m],
          [new T.ConeGeometry(r * 0.34, r * 0.3, 4, 1, true), t, [x, h + r * 0.16, z], m]
        ];
      }) as any,
      0.3
    )
  );

const ALAM = {
  /* cemara berlapis, dahannya merunduk dan bergerigi */
  pine: mk(
    [
      [cy(0.08, 0.16, 0.75, 6), POHON.batang[0], nol, nol, satu, 'kulit'],
      [rok(0.86, 0.95, 7), POHON.cemara[0], [0, 0.42, 0], nol, satu, 'jarum'],
      [rok(0.7, 0.88, 7, 0.4), POHON.cemara[1], [0, 0.92, 0], nol, satu, 'jarum'],
      [rok(0.52, 0.8, 6, 0.9), POHON.cemara[1], [0, 1.42, 0], nol, satu, 'jarum'],
      [rok(0.33, 0.72, 5, 0.2), POHON.cemara[2], [0, 1.9, 0], nol, satu, 'jarum']
    ],
    0.55
  ),
  /* pohon rindang: tajuk berlapis yang tepinya merumbai */
  oak: mk(
    [
      [cy(0.1, 0.2, 0.95, 6), POHON.batang[1], nol, nol, satu, 'kulit'],
      [cy(0.05, 0.08, 0.5, 5), POHON.batang[1], [0.05, 0.6, 0.03], [0.3, 0, -0.75], satu, 'kulit'],
      [rok(0.92, 0.72, 9, 0.2, kubah), POHON.rindang[0], [0, 0.86, 0], [0.05, 0, 0.06], satu, 'daun'],
      [rok(0.5, 0.5, 6, 0.6, kubah), POHON.rindang[2], [0.42, 0.98, 0.3], [0.2, 0, -0.22], satu, 'daun'],
      [rok(0.5, 0.52, 6, 1.1, kubah), POHON.rindang[1], [-0.4, 1.06, -0.2], [-0.12, 0, 0.2], satu, 'daun'],
      [rok(0.74, 0.62, 8, 0.8, kubah), POHON.rindang[1], [0.02, 1.26, 0], [-0.06, 0, -0.05], satu, 'daun'],
      [rok(0.48, 0.5, 7, 0.1, kubah), POHON.rindang[1], [-0.03, 1.64, 0.02], [0.05, 0, 0.06], satu, 'daun']
    ],
    0.55
  ),
  stump: mk([
    [cy(0.13, 0.2, 0.2, 7), '#7a5233', nol, nol, satu, 'kulit'],
    [cy(0.12, 0.13, 0.02, 7), '#efcc92', [0, 0.2, 0], nol, satu, 'polos']
  ]),
  /* rumpun rumput: helai lebar yang merunduk ke luar */
  tuft: rebah(
    mk(
      [...Array(7).keys()].map(i => {
        const a = i * 0.93 + rnd(i) * 0.4,
          dalam = i % 3 === 0;
        return [
          bilah((dalam ? 0.34 : 0.25) + rnd(i + 5) * 0.1, 0.075, dalam ? 0.07 : 0.2),
          ['#a3bd5c', '#8fae4e', '#7d9f45'][i % 3],
          [Math.sin(a) * 0.05, 0, Math.cos(a) * 0.05],
          [0, a, 0]
        ];
      }) as any,
      0.4
    )
  ),
  /* ilalang di tepi pantai dan danau: tinggi, kuning jerami, dengan bulir di ujungnya */
  ilalang: rebah(
    mk(
      [...Array(11).keys()].flatMap(i => {
        const a = i * 1.9 + rnd(i) * 0.5,
          j = 0.04 + rnd(i + 2) * 0.16,
          h = 0.5 + rnd(i + 7) * 0.3,
          p = [Math.sin(a) * j, 0, Math.cos(a) * j];
        return [
          [bilah(h, 0.055, 0.16), ['#b4b765', '#9fae58', '#c6bf78'][i % 3], p, [0, a, 0]],
          ...(i % 3
            ? []
            : [[new T.ConeGeometry(0.035, 0.24, 4), '#dcc78d', [p[0], h * 0.98, p[2]], [0.25 * Math.cos(a), 0, -0.25 * Math.sin(a)]]])
        ];
      }) as any,
      0.35
    )
  ),
  /* semak rendah berbunga putih gading, diapit pakis. Tumbuh di tepi hutan */
  semak: mk(
    [
      [rok(0.4, 0.36, 7, 0.3, kubah), '#63964a', [0, 0.06, 0], [0.05, 0, 0.05], satu, 'daun'],
      [rok(0.27, 0.28, 6, 0.9, kubah), '#75a654', [0.24, 0.04, 0.2], [0.12, 0, -0.15], satu, 'daun'],
      ...[
        [0.05, 0.4, 0.08],
        [-0.13, 0.33, 0.12],
        [0.17, 0.32, -0.06],
        [0.3, 0.29, 0.27]
      ].map((p, i) => [kembang(0.085), '#f3ecd2', p, [0.35, i, 0]]),
      ...[0, 1, 2, 3, 4, 5].map(i => [
        bilah(0.2 + (i % 2) * 0.07, 0.16, 0.34),
        ['#5f9147', '#74a551'][i % 2],
        [-0.34, 0, 0.24],
        [0, i * 1.05, 0]
      ])
    ] as any,
    0.4
  ),
  /* warnanya sengaja pucat, supaya warna kerajaan tetap paling menonjol */
  bungaPutih: rumpun('#f7f3e6', '#e9b93e', 7, 0.12, 0),
  bungaKuning: rumpun('#f3cf55', '#c98a2b', 8, 0.105, 2),
  bungaUngu: rumpun('#b9a3dc', '#f3e6b0', 7, 0.115, 4),
  rock: mk([
    [gumpal(0.3, 0.2, 2, 1, 0.8), '#a39c8f', [0, 0.05, 0], [0.4, 0.2, 0], [1.2, 0.8, 1], 'batuan'],
    [gumpal(0.17, 0.2, 7, 1, 0.8), '#938b80', [0.32, 0.03, 0.1], nol, [1, 0.8, 1], 'batuan'],
    [gumpal(0.1, 0.15, 4, 0, 0.8), '#aaa396', [-0.2, 0.02, 0.27], nol, satu, 'batuan']
  ])
};

/* bentuk sederhana untuk bayangan: siluetnya mirip, segitiganya sekitar sepersepuluh. Sedikit lebih kecil dari pohonnya, supaya tidak menggelapkan daunnya sendiri */
const polos = (...l) => {
  const p = l.flatMap(g => [...(g.index ? g.toNonIndexed() : g).attributes.position.array]),
    o = new T.BufferGeometry();
  o.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  return o;
};
const BAYANG = {
  pine: polos(
    new T.ConeGeometry(0.72, 1.35, 6, 1, true).translate(0, 1.05, 0),
    new T.ConeGeometry(0.44, 1.2, 5, 1, true).translate(0, 1.95, 0),
    new T.CylinderGeometry(0.1, 0.14, 0.5, 3, 1, true).translate(0, 0.25, 0)
  ),
  oak: polos(
    new T.IcosahedronGeometry(0.8, 0).scale(1, 0.62, 1).translate(0, 1.1, 0),
    new T.IcosahedronGeometry(0.56, 0).scale(1, 0.75, 1).translate(0, 1.55, 0),
    new T.CylinderGeometry(0.1, 0.17, 0.8, 3, 1, true).translate(0, 0.4, 0)
  )
};

/* pohon yang dilihat dari jauh sekali: dua lapis saja, tingginya dan warnanya sama */
const JAUH = {
  pine: mk(
    [
      [rok(0.84, 1.5, 6), POHON.cemara[0], [0, 0.42, 0], nol, satu, 'jarum'],
      [rok(0.54, 1.4, 5, 0.6), POHON.cemara[1], [0, 1.22, 0], nol, satu, 'jarum']
    ],
    0.55
  ),
  oak: mk(
    [
      [rok(0.92, 0.9, 7, 0.2, kubah), POHON.rindang[0], [0, 0.86, 0], nol, satu, 'daun'],
      [rok(0.74, 0.9, 6, 0.8, kubah), POHON.rindang[1], [0, 1.26, 0], nol, satu, 'daun']
    ],
    0.55
  )
};

/* paling sederhana, untuk laptop dan HP yang kartu grafisnya lemah: sekitar sepersepuluh segitiga aslinya, tingginya dan warnanya sama */
const kerucut = (r, h, n) => new T.ConeGeometry(r, h, n, 1, true).translate(0, h / 2, 0),
  /* halus = sisi-sisinya menyatu, supaya tajuknya tidak terlihat seperti kristal */ lembut = (g: any) => ((g.halus = -1), g),
  bulat = r => lembut(new T.IcosahedronGeometry(r, 0));
const HEMAT = {
  pine: mk(
    [
      [kerucut(0.76, 1.5, 6), POHON.cemara[0], [0, 0.38, 0], nol, satu, 'jarum'],
      [kerucut(0.5, 1.4, 5), POHON.cemara[1], [0, 1.22, 0], nol, satu, 'jarum']
    ],
    0.55
  ),
  oak: mk(
    [
      [bulat(0.86), POHON.rindang[0], [0, 1.08, 0], [0, 0.4, 0], [1, 0.62, 1], 'daun'],
      [lembut(new T.OctahedronGeometry(0.7)), POHON.rindang[1], [0, 1.5, 0], [0, 0.9, 0], [1, 0.86, 1], 'daun']
    ],
    0.55
  ),
  rock: mk([
    [gumpal(0.3, 0.2, 2, 0, 0.8), '#a39c8f', [0, 0.05, 0], [0.4, 0.2, 0], [1.2, 0.8, 1], 'batuan'],
    [gumpal(0.17, 0.2, 7, 0, 0.8), '#938b80', [0.32, 0.03, 0.1], nol, [1, 0.8, 1], 'batuan']
  ]),
  semak: mk(
    [
      [bulat(0.36), '#63964a', [0, 0.18, 0], [0, 0.3, 0], [1, 0.7, 1], 'daun'],
      [lembut(new T.OctahedronGeometry(0.27)), '#75a654', [0.24, 0.15, 0.2], nol, [1, 0.8, 1], 'daun']
    ],
    0.4
  )
};

/* pohon setinggi belasan titik di layar: lima sampai dua belas segitiga saja */
const TITIK = {
  pine: mk([[kerucut(0.74, 2.3, 5), POHON.cemara[0], [0, 0.34, 0], nol, satu, 'jarum']], 0.6),
  oak: mk(
    [
      [lembut(new T.CylinderGeometry(0.52, 0.94, 0.72, 4, 1, true).translate(0, 0.96, 0)), POHON.rindang[0], nol, nol, satu, 'daun'],
      [lembut(new T.ConeGeometry(0.52, 0.42, 4, 1, true).translate(0, 1.53, 0)), POHON.rindang[1], nol, nol, satu, 'daun']
    ],
    0.55
  )
};

export { ALAM, BAYANG, HEMAT, JAUH, TITIK };
