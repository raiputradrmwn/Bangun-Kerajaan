/* Bentuk pulau, titik mulai, dan pembuatan peta. */
import { PETA } from '../gambar/warna';
import { kini } from '../inti/kini';
import { RK, U } from '../data/unit';

/* ===== PETA ===== */
/* peta yang sedang dimainkan: MAPK = namanya di MAPS, SLOT = nomor titik mulai pemain (dari 0), N = sisi peta (petak). Isi LAIRS sampai DUMMIES diganti setMap setiap ganti peta */
kini.MAPK = '';
kini.SLOT = 0;
kini.N = 76;
kini.occ = [];
kini.dry = [];
kini.land = null;
kini.dirt = null;
const LAIRS: any = [],
  MINES = [],
  HALL: any = [],
  CREW = [],
  DUMMIES: any[] = [];
const idx: (...a: any[]) => number = (i, j) => j * kini.N + i,
  inn = (i, j) => i >= 0 && j >= 0 && i < kini.N && j < kini.N;
const rng = s => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash = (x, y) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = t => t * t * (3 - 2 * t),
    u = f(x - i),
    v = f(y - j);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  seg: (...a: any[]) => number = (px, pz, ax, az, bx, bz) => {
    const dx = bx - ax,
      dz = bz - az,
      t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz), 0, 1);
    return Math.hypot(px - ax - t * dx, pz - az - t * dz);
  };
const pola = noise;
/* peta bundar untuk 12 kerajaan. N = sisi peta, q = pengali semua jarak dari tengah pulau (kota dan tambangnya tetap sebesar biasa), raya = dengan isi tambahan.
   t2, t3 = letak tambang kedua (jam sebelum titik mulai, r) dan tambang di depan titik mulai (r). lapang = seberapa renggang hutan di luar kota. desa = isi tambahan di dekat tiap kota, untuk peta yang kotanya berjauhan */
const bundar: (o: any, pb?: number) => any = ({ N, q, ver, n, d, raya = 0, t2 = [0.5, 138], t3 = 98, lapang = 0, desa = 0 }, pb = 0) => {
  /* pb = benih susunannya, 0 = susunan asli. Benih yang sama selalu memberi peta yang sama, jadi simpanan dan layar teman cukup mengingat angkanya.
     Titik mulai dan banyaknya isi tetap. Yang berpindah: hutan, pantai, danau, jalan, tambang, sarang, dan jenis monsternya */
  const ac = rng(pb),
    /* geseran pola, supaya hutan dan pantainya berbeda */ gx = pb ? Math.floor(ac() * 4000) : 0,
    gz = pb ? Math.floor(ac() * 4000) : 0,
    /* angka acak dari -v sampai v, 0 di susunan asli */ ge = v => (pb ? (ac() - 0.5) * 2 * v : 0),
    noise = (x, z) => pola(x + gx, z + gz),
    C = N / 2,
    P = (h, r) => [C + Math.sin((h * Math.PI) / 6) * r * q, C - Math.cos((h * Math.PI) / 6) * r * q],
    at = (h, r, s) => P(h, r).map(v => Math.round(v - s / 2)),
    H = Array.from({ length: 12 }, (_, k) => k + 1),
    hour = (x, z) => ((Math.atan2(x - C, C - z) * 6) / Math.PI + 12) % 12,
    D = (x, z, p) => Math.hypot(x - p[0], z - p[1]);
  /* tambang utama selalu di sisi laut Balai dan sama jauhnya. hc, mc = titik tengahnya, o = arah ke laut, q = arah sampingnya */
  const spawns = H.map(h => {
    const hall = at(h, 156, 4),
      [x, z] = [hall[0] + 2 - C, hall[1] + 2 - C],
      w = Math.abs(x) > Math.abs(z) + 1,
      o = w ? [Math.sign(x), 0] : [0, Math.sign(z)],
      q = w ? [0, z < -1 ? -1 : 1] : [x < -1 ? -1 : 1, 0],
      to = (a, b) => [hall[0] + 2 + a * o[0] + b * q[0], hall[1] + 2 + a * o[1] + b * q[1]],
      mc = to(10, 2);
    return { hall, mine: [mc[0] - 2, mc[1] - 2], hc: to(0, 0), mc, o, q, to };
  });
  /* enam danau dan dua belas telaga */ const danau = [0, 1, 2, 3, 4, 5].map(k => P(2 * k + 0.5 + ge(0.35), 90 + ge(8))),
    telaga = Array.from({ length: 12 }, (_, k) => P(k + 0.2 + ge(0.1), 134 + ge(4)));
  /* [jam, r] untuk titik a petak ke tengah pulau dan b petak ke samping dari kota jam h */
  const desaDi = (h, a, b) => [h + (Math.atan2(b, 156 * q - a) * 6) / Math.PI, Math.hypot(156 * q - a, b) / q];
  /* tambang biasa sebagai [jam, r]. Nomornya di MINES melanjutkan nomor tambang titik mulai */
  const ex: any[] = [
      ...H.map(h => [h - t2[0], t2[1]]),
      ...H.map(h => [h, t3]),
      ...[1, 3, 5, 7, 9, 11].map(h => [h, 60]),
      ...(raya ? [1, 3, 5, 7, 9, 11].map(h => [h + 0.5, 86]) : []),
      /* batu bara dan emas di dekat tiap kota */ ...(desa ? H.flatMap(h => [desaDi(h, 84, -30), desaDi(h, 52, 40)]) : [])
    ],
    /* tempat aslinya. Dari situ dibuka lorong ke tempat barunya, jadi semuanya tetap bisa didatangi */ asal: any[] = ex.map(([h, r]) =>
      P(h, r)
    ),
    lorong: number[][] = [],
    /* yang sudah terpakai: [x, z, jarak paling dekat] */ isi: number[][] = [];
  if (pb) {
    for (const s of spawns) isi.push([...s.hc, 24], [...s.mc, 16]);
    /* tambang: 36 yang pertama bergeser sedikit dari jalannya, yang di dekat kota pindah ke arah mana saja dengan jarak yang sama dari Balai */
    for (let k = 0; k < ex.length; k++) {
      const kota = desa && k >= ex.length - 24,
        [h, r] = ex[k],
        p =
          (kota &&
            pindah(
              Math.floor((k - ex.length + 24) / 2),
              D(asal[k][0], asal[k][1], spawns[Math.floor((k - ex.length + 24) / 2)].hc),
              24,
              74
            )) ||
          geser(asal[k], k < 24 ? 9 : 7, 12);
      if (!p) {
        isi.push([...asal[k], 15]);
        continue;
      }
      ex[k] = jamR(p as any);
      isi.push([p[0], p[1], 15]);
      if (!kota) lorong.push([...asal[k], ...p]);
    }
  }
  const extra = ex.map(([h, r]) => at(h, r, 4)),
    em = extra.map(([i, j]) => [i + 2, j + 2]),
    /* tambang di bagian dalam pulau */ dalam = em.slice(24);
  function daratan(x, z) {
    const r = Math.hypot(x - C, z - C) / q;
    let e = 0.1 + ((188 - r) * q) / 34 + (noise(x * 0.045 + 7, z * 0.045 + 3) - 0.5) * 0.58;
    /* pantai peta raya berteluk lebar */ if (raya) e += (noise(x * 0.017 + 21, z * 0.017 + 8) - 0.5) * 0.7;
    if (r > 72 && r < 108) {
      /* enam danau */ const h = 2 * Math.round((hour(x, z) - 0.5) / 2) + 0.5;
      e = Math.min(e, 0.1 + (D(x, z, danau[((h - 0.5) / 2) % 6]) - (raya ? 17 : 10)) / 7 + (noise(x * 0.16 + 3, z * 0.16) - 0.5) * 0.7);
    }
    if (raya && r > 124 && r < 148) {
      /* dua belas telaga kecil di antara titik mulai, besarnya berbeda-beda */ const k = Math.round(hour(x, z) - 0.2);
      e = Math.min(e, 0.1 + (D(x, z, telaga[k % 12]) - 6 - ((k * 5) % 4)) / 7 + (noise(x * 0.16 + 9, z * 0.16) - 0.5) * 0.7);
    }
    return e;
  }
  /* mencari tempat di darat yang cukup jauh dari yang lain: geser = di sekitar p, pindah = sejauh d petak dari Balai kota ke-k ke arah tengah pulau, lebar = paling jauh ke samping */
  function cocok(x, z, s) {
    if (isi.some(a => Math.hypot(a[0] - x, a[1] - z) < Math.max(s, a[2]))) return false;
    for (let i = 0; i < 9; i++)
      if (daratan(x + (i ? Math.sin(i * 0.785) * 6 : 0), z + (i ? Math.cos(i * 0.785) * 6 : 0)) < 0.3) return false;
    return true;
  }
  function geser(p, j, s, sisa: any[] = []) {
    for (let i = 0; i < 24; i++) {
      const a = ac() * 6.283,
        d = j * (0.35 + 0.65 * ac()),
        x = p[0] + Math.cos(a) * d,
        z = p[1] + Math.sin(a) * d;
      if (cocok(x, z, s) && sisa.every(a => Math.hypot(a[1] - x, a[2] - z) >= 9)) return [x, z];
    }
  }
  function pindah(k, d, s, lebar) {
    const { hc } = spawns[k],
      t = Math.atan2(C - hc[1], C - hc[0]);
    for (let i = 0; i < 60; i++) {
      const a = (ac() - 0.5) * 2.7,
        e = d + (ac() - 0.5) * 8;
      if (Math.abs(Math.sin(a) * e) > lebar) continue;
      const x = hc[0] + Math.cos(t + a) * e,
        z = hc[1] + Math.sin(t + a) * e;
      if (cocok(x, z, s)) return [x, z];
    }
  }
  function jamR([x, z]: any) {
    return [(Math.atan2(x - C, C - z) * 6) / Math.PI, Math.hypot(x - C, z - C) / q];
  }
  /* sarang [jenis, x, z, nomor tambang yang dijaga]. Penjaga tambang berdiri di kiri dan kanannya, w petak dari tengah tambang */
  const w = 9.5,
    L = (t, hs, r) => hs.map(h => [t, ...at(h, r, 1)]),
    lairs = [
      ...L(
        'slime',
        H.map(h => h - 0.5),
        168
      ),
      /* 8 sarang Slime lagi di dekat jalan lingkar, dua untuk tiap tiga titik mulai: titik pinggir dekat dengan satu sarang, titik tengah sedikit lebih jauh tetapi dapat dua */ ...L(
        'slime',
        [1, 4, 7, 10].flatMap(h => [h + 0.4, h + 1.6]),
        112
      ),
      ...L(
        'goblin',
        H.flatMap(h => [h - 0.2, h + 0.2]),
        112
      ),
      ...L('golem', [2, 4, 6, 8, 10, 12], 78),
      ...L(
        'general',
        [1, 3, 5, 7, 9, 11].map(h => h + 0.35),
        78
      ),
      ...L(
        'gobking',
        [1, 3, 5, 7, 9, 11].map(h => h - 0.35),
        78
      ),
      /* sarang liar rank D dan C: satu D dan satu C di depan tiap titik mulai, di luar tambang supaya bisa terisi lagi */ ...L(
        'wolf',
        [1, 3, 5, 7, 9, 11].map(h => h + 0.25),
        128
      ),
      ...L(
        'bigslime',
        [2, 4, 6, 8, 10, 12].map(h => h + 0.25),
        128
      ),
      ...L(
        'orc',
        H.map(h => h - 0.25),
        128
      ),
      ...L('behemoth', [2, 8], 50),
      ...L('wyvern', [4, 10], 50),
      ...L('dragon', [6, 12], 50),
      ['titan', C, C],
      /* sarang tambahan di peta raya, di antara jalan supaya tanah yang lebih luas tidak kosong */ ...(raya
        ? [
            ...L(
              'wolf',
              H.map(h => h + 0.3),
              142
            ),
            ...L(
              'goblin',
              H.map(h => h - 0.3),
              140
            ),
            ...L('bigslime', [2, 4, 6, 8, 10, 12], 60),
            ...L(
              'orc',
              [1, 3, 5, 7, 9, 11].map(h => h + 0.5),
              64
            )
          ]
        : []),
      /* sarang yang makin jauh makin kuat, supaya hero yang baru mulai punya lawan */ ...(desa
        ? H.flatMap(h =>
            (
              [
                ['slime', 32, 16],
                ['goblin', 40, -22],
                ['wolf', 24, 46],
                ['goblin', 66, 12],
                ['bigslime', 58, -48],
                ['wolf', 92, 22]
              ] as any[]
            ).map(([t, a, b]) => [t, ...(at as any)(...desaDi(h, a, b), 1)])
          )
        : []),
      ...ex.flatMap(([h, r], k) =>
        [
          [k % 2 ? 'bigslime' : 'wolf', -1],
          ['orc', 1]
        ].map(([t, s]: any[]) => [t, ...at(h + (((s * w) / (r * q)) * 6) / Math.PI, r, 1), 12 + k])
      ),
      ...spawns.flatMap((s, k) =>
        /* di halaman Balai, supaya hutan di sekitar titik mulai tidak berkurang */ [
          [['golem', 'gobking', 'general'][k % 3], 4.5, -4.5],
          [k % 2 ? 'wyvern' : 'behemoth', 2, 2.5]
        ].map(([t, a, b]) => [t, ...s.to(a, b).map(v => Math.floor(v)), k])
      )
    ];
  if (pb) {
    const milikKota = desa ? H.length * 6 : 0,
      /* penjaga tambang dan titik mulai ikut tambangnya, jadi yang digeser hanya sarang bebas */ bebas = lairs.filter(l => l[3] == null),
      awal = bebas.length - milikKota;
    /* jenis monster yang setingkat bertukar tempat */
    for (const g of [
      ['golem', 'general', 'gobking'],
      ['behemoth', 'wyvern', 'dragon'],
      ['wolf', 'bigslime']
    ]) {
      const l = bebas.slice(0, awal).filter(a => g.includes(a[0]));
      for (let i = l.length; i-- > 1;) {
        const j = Math.floor(ac() * (i + 1));
        [l[i][0], l[j][0]] = [l[j][0], l[i][0]];
      }
    }
    for (const l of lairs) if (l[3] != null) isi.push([l[1], l[2], 11]);
    bebas.forEach((l, i) => {
      if (l[0] === 'titan') return;
      const o = [l[1] + 0.5, l[2] + 0.5],
        k = Math.floor((i - awal) / 6),
        p = i < awal ? geser(o, 11, 13, bebas.slice(i + 1, awal)) : pindah(k, D(o[0], o[1], spawns[k].hc), 17, 78) || geser(o, 8, 13);
      if (p) {
        l[1] = Math.floor(p[0]);
        l[2] = Math.floor(p[1]);
        if (i < awal) lorong.push([...o, ...p]);
      }
      isi.push([l[1], l[2], 13]);
    });
  }
  /* titik yang sama ditanyakan beberapa kali berturut-turut, jadi jawaban terakhirnya diingat */
  let nx, nz, dekat: any;
  const near = (x, z) => {
    if (x === nx && z === nz) return dekat;
    nx = x;
    nz = z;
    const a = hour(x, z),
      f = Math.floor(a),
      k = Math.round(a),
      n = (k + 11) % 12;
    return (dekat = { s: spawns[n], k, f, e: em[f], e2: em[12 + n] });
  };
  /* potongan jalan di sekitar titik mulai k dan di antara jam f dan f+1, sebagai [ax, az, bx, bz]. Hanya ada 24 susunan, jadi dihitung sekali saja */
  const jalan = {},
    potongan = (s, k, f) => {
      const o = P(f + 0.5, 158),
        l = [
          [...s.hc, ...(k % 2 ? P(k, 62) : asal[12 + ((k + 11) % 12)])],
          [...s.hc, ...(pb ? em[f] : asal[f])],
          [...s.hc, ...o],
          /* cabang ke sarang Slime dan Goblin */ [...o, ...P(f + 0.5, 168)],
          [...P(k, 112), ...P(k + (f < k ? -0.2 : 0.2), 112)],
          /* cabang dari jalan lingkar ke sarang liar rank D dan C */ [...P(k - 0.25, 120), ...P(k - 0.25, 128)],
          [...P(k + 0.25, 120), ...P(k + 0.25, 128)]
        ];
      if (f % 2) l.push([...P(f + 0.5, 120), ...P(f + 0.5, 10)]);
      /* cabang ke 8 sarang Slime di dekat jalan lingkar */ if (k % 3 !== 2) {
        const v = k + (k % 3 ? 0.4 : -0.4);
        l.push([...P(v, 120), ...P(v, 112)]);
      }
      /* cabang ke sarang Orc General dan Goblin King */ if (k % 2)
        l.push([...P(k - 0.35, 78), ...P(k, 78)], [...P(k, 78), ...P(k + 0.35, 78)]);
      /* jalan ke sarang di belakang tambang (r 98) */ else if (raya) l.push([...P(k, t3), ...P(k, 60)]);
      return l;
    };
  const road = (x, z) => {
    const { s, k, f } = near(x, z),
      X = x + (noise(x * 0.08 + 31, z * 0.08 + 5) - 0.5) * 6,
      Z = z + (noise(x * 0.08 + 3, z * 0.08 + 40) - 0.5) * 6,
      r = Math.hypot(X - C, Z - C);
    /* jalan lingkar. Peta raya punya satu lagi di dalam danau */
    let d = Math.abs(r - 120 * q);
    if (raya) d = Math.min(d, Math.abs(r - 70 * q));
    d *= d;
    for (const [ax, az, bx, bz] of (jalan[k * 100 + f] ??= potongan(s, k, f))) {
      const dx = bx - ax,
        dz = bz - az,
        t = clamp(((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz), 0, 1),
        u = X - ax - t * dx,
        v = Z - az - t * dz;
      d = Math.min(d, u * u + v * v);
    }
    return Math.sqrt(d);
  };
  /* petak yang dikosongkan untuk sarang, dicat sekali */
  let nestMask = null;
  const nestAt = (x, z) => {
    if (!nestMask) {
      nestMask = new Uint8Array(N * N);
      for (const [t, i, j, g] of lairs) {
        if (g < 12) continue;
        const l = t === 'titan' ? 9 : RK[U[t].rk].t > 1 ? 6 : 4.5;
        for (let b = Math.floor(j - l); b <= j + l + 1; b++)
          for (let a = Math.floor(i - l); a <= i + l + 1; a++)
            if (a >= 0 && b >= 0 && a < N && b < N && Math.hypot(a - i, b - j) < l) nestMask[b * N + a] = 1;
      }
      for (const [ax, az, bx, bz] of lorong)
        for (let b = Math.floor(Math.min(az, bz) - 3); b <= Math.max(az, bz) + 3; b++)
          for (let a = Math.floor(Math.min(ax, bx) - 3); a <= Math.max(ax, bx) + 3; a++)
            if (a >= 0 && b >= 0 && a < N && b < N && seg(a + 0.5, b + 0.5, ax, az, bx, bz) < 2.6) nestMask[b * N + a] = 1;
    }
    return nestMask[Math.floor(z) * N + Math.floor(x)] === 1;
  };
  const yard = (x, z, s) => seg(x, z, ...s.mc, ...s.hc);
  return {
    pb,
    n,
    N,
    ver,
    d,
    spawns,
    extra,
    dummies: [],
    lairs,
    road,
    land: daratan,
    dirt: (x, z) => {
      const { s, e, e2 } = near(x, z);
      let d = Math.min(yard(x, z, s) - 1.6, D(x, z, s.hc) - 3.6, D(x, z, s.mc) - 3, D(x, z, e) - 3.4, D(x, z, e2) - 3.4, road(x, z) - 0.7);
      if (Math.hypot(x - C, z - C) < (raya ? 96 * q : 70)) for (const c of dalam) d = Math.min(d, D(x, z, c) - 3.4);
      return d;
    },
    /* di sekitar Balai, pola hutannya diambil dari peta uji coba lalu diputar sesuai arah titik mulainya, jadi kayunya kurang lebih sama untuk semua */
    wood: (x, z) => {
      const { s } = near(x, z),
        a = x - s.hc[0],
        b = z - s.hc[1],
        v = clamp((27 - Math.hypot(a, b)) / 7, 0, 1),
        n = v < 1 ? noise(x * 0.13 + 50, z * 0.13 + 11) + (noise(x * 0.035 + 9, z * 0.035 + 2) - 0.5) * 0.45 - lapang : 0;
      return v ? n + (MAPS.uji.wood(32 - a * s.o[0] - b * s.o[1], 42 - a * s.q[0] - b * s.q[1]) - n) * v : n;
    },
    bare: (x, z) => {
      const { s, e, e2 } = near(x, z);
      return (
        D(x, z, s.hc) < 7 ||
        D(x, z, s.mc) < 4.6 ||
        D(x, z, e) < 7 ||
        D(x, z, e2) < 7 ||
        yard(x, z, s) < 3.4 ||
        nestAt(x, z) ||
        dalam.some(c => D(x, z, c) < 7) ||
        road(x, z) < 2
      );
    },
    burn: (x, z) => clamp((70 * (raya ? 1.15 : 1) - Math.hypot(x - C, z - C) + (noise(x * 0.1, z * 0.1 + 60) - 0.5) * 26) / 20, 0, 1)
  };
};
/* opsi disimpan supaya peta yang sama bisa disusun ulang dengan benih lain */
const susun = (o, pb = 0) => Object.assign(bundar(o, pb), { opsi: o, bantu: o.bantu, jauh: o.jauh });
/* daftar peta. dev = peta pengembangan: menu Data dan Atur angka terlihat. Di peta lain diganti Karakter, Bangunan, dan Item, dan bagan monsternya tanpa angka. spawns = titik mulai (hall = Balai, mine = tambang utama), extra = tambang lain, lairs = sarang monster [jenis, x, z], dummies = sasaran latihan.
   land > .1 = daratan, dirt < 0 = tanah gundul dan jalan, wood > .5 = hutan kecuali yang bare, burn = 0 sampai 1 tanah gelap di wilayah monster terkuat.
   Simpanan mengingat pohon, tambang, dan sarang lewat nomor urutnya. Jadi isi daftar peta yang sudah dipakai hanya boleh ditambah di belakang */
const MAPS: Record<string, any> = {
  uji: {
    n: 'Peta uji coba',
    dev: 1,
    N: 76,
    d: 'Untuk pengembangan. Ada sasaran latihan, menu Data, dan Atur angka yang tidak ada di peta lain.',
    spawns: [{ hall: [30, 40], mine: [20, 38] }],
    extra: [[50, 17]],
    dummies: [
      [36, 34],
      [37, 33],
      [40, 33],
      [38, 30, 1],
      [42, 34, 2]
    ],
    lairs: [
      ['slime', 34, 23],
      ['slime', 51, 36],
      ['slime', 37, 53],
      ['goblin', 38, 14],
      ['goblin', 56, 28],
      ['goblin', 45, 46],
      ['wolf', 50, 11],
      ['wolf', 53, 54],
      ['orc', 58, 20],
      ['orc', 62, 37],
      ['golem', 29, 12],
      ['golem', 8, 29],
      ['wyvern', 66, 24],
      ['dragon', 46, 60],
      ['titan', 6, 48],
      ['behemoth', 67, 42],
      /* penjaga tambang kedua */ ['bigslime', 46, 20, 1],
      ['gobking', 62, 30],
      ['general', 70, 34]
    ],
    land: (x, z) => 1.1 - Math.hypot((x - 38) / 34, (z - 37) / 31) + (noise(x * 0.1 + 7, z * 0.1 + 3) - 0.5) * 0.42,
    road: (x, z) => Math.min(seg(x, z, 34, 40, 44, 31), seg(x, z, 44, 31, 51, 21)),
    dirt: (x, z) =>
      Math.min(
        seg(x, z, 24, 40, 30, 42) - 1.6,
        Math.hypot(x - 32, z - 42) - 3.6,
        Math.hypot(x - 22, z - 40) - 3,
        Math.hypot(x - 52, z - 19) - 3.4,
        MAPS.uji.road(x, z) - 0.7
      ),
    wood: (x, z) => {
      let n = noise(x * 0.13 + 50, z * 0.13 + 11);
      for (const [a, b] of [
        [41.5, 38],
        [30, 53],
        [17, 48]
      ])
        n += 0.4 * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / 16);
      return n;
    },
    bare: (x, z) =>
      Math.hypot(x - 32, z - 42) < 7 ||
      Math.hypot(x - 22, z - 40) < 4.6 ||
      Math.hypot(x - 52, z - 19) < 7 ||
      seg(x, z, 24, 40, 30, 42) < 3.4 ||
      MAPS.uji.road(x, z) < 2 ||
      Math.hypot(x - 39, z - 47) < 4
  },
  /* pulau bundar. Letaknya ditulis sebagai jam (h) dan jarak dari tengah (r): 12 titik mulai di jam 1 sampai 12 (r 156), tambang biasa (EXTRA_GOLD) di antara dua titik mulai (r 138), di depan tiap titik mulai (r 98), dan di tengah (r 60).
    Tiap tambang biasa dijaga satu sarang rank D dan satu sarang rank C, tiap titik mulai yang kosong dijaga rank B dan A. Monster lain makin kuat ke arah tengah. ver naik setiap kali isi peta ini diubah, supaya simpanan peta lama tidak dimuat ke peta yang berbeda */
  besar: susun({
    N: 400,
    q: 1,
    ver: 5,
    n: 'Peta 12 pemain',
    d: 'Titik mulainya disusun seperti angka jam. Tambang baru dijaga monster rank C dan D, titik mulai yang kosong dijaga rank B dan A.'
  }),
  raya: susun({
    N: 620,
    q: 1.5,
    ver: 1,
    raya: 1,
    n: 'Peta raya',
    d: 'Dua kali lebih luas dari Peta 12 pemain: jarak antarkota lebih jauh, hutan lebih lebar, ditambah 12 telaga, 6 tambang, dan 36 sarang monster.'
  }),
  benua: susun({
    N: 900,
    q: 2.23,
    ver: 1,
    raya: 1,
    /* kota tetangga berjarak 180 petak, jadi sekutu dibantu dari lebih jauh */ bantu: 200,
    jauh: 80,
    t2: [0.32, 152],
    t3: 106,
    lapang: 0.14,
    desa: 1,
    n: 'Peta benua',
    d: 'Jarak antarkota 1,5 kali Peta raya, jadi ada waktu berkembang sebelum bertemu tetangga. Hutannya lebih renggang dan tambang kedua tetap dekat dengan kota.'
  })
};
/* isi tetap satu peta, dihitung sekali saat pertama dibutuhkan. grow menghitungnya sedikit demi sedikit. bg = warna tanahnya untuk peta mini.
   world(key) menyelesaikannya saat itu juga, world(key,ms) hanya bekerja selama ms milidetik dan belum menghasilkan apa-apa kalau belum selesai */
const px = h => {
  const n = parseInt(h.slice(1), 16);
  return ((255 << 24) | ((n & 255) << 16) | (n & 65280) | (n >> 16)) >>> 0;
}; /* px = warna #rrggbb menjadi satu piksel peta mini */
const WORLD = {},
  WIP = {},
  world = (key, ms = 1e9) => {
    if (!WORLD[key]) {
      const g = (WIP[key] ??= grow(key)),
        t = performance.now();
      while (!g.next().done && performance.now() - t < ms);
      if (WORLD[key]) delete WIP[key];
    }
    return WORLD[key];
  };
/* benih = angka acak untuk susunan peta. siapPeta memakai susunan pb di peta key (peta uji coba tidak punya susunan lain), petaBaru menyiapkan susunan yang belum pernah dimainkan */
const benih = () => 1e6 + Math.floor(Math.random() * 2e9),
  siapPeta = (key, pb = 0) => {
    const o = MAPS[key]?.opsi;
    if (o && MAPS[key].pb !== pb) {
      MAPS[key] = susun(o, pb);
      delete WORLD[key];
      delete WIP[key];
    }
    return MAPS[key]?.pb || 0;
  },
  petaBaru = key =>
    MAPS[key]?.opsi && /* di bawah sejuta = susunan asli atau nomor tantangan mingguan */ (MAPS[key].dipakai || MAPS[key].pb < 1e6)
      ? siapPeta(key, benih())
      : MAPS[key]?.pb || 0;
const grow = function* (key) {
  const m = MAPS[key],
    N = m.N,
    dry = new Uint8Array(N * N),
    trees = [],
    r = rng(77),
    bg = new Uint32Array(N * N),
    l = [PETA.air, PETA.pasir, PETA.jalan, PETA.rumput, PETA.hangus].map(px);
  for (let j = 0; j < N; j++) {
    if (j % 4 < 1) yield;
    for (let i = 0; i < N; i++) {
      const x = i + 0.5,
        z = j + 0.5,
        e = m.land(x, z);
      dry[j * N + i] = e > 0.11 && i > 1 && j > 1 && i < N - 2 && j < N - 2 ? 1 : 0;
      bg[j * N + i] = l[e < 0.02 ? 0 : e < 0.13 ? 1 : m.dirt(x, z) < -0.3 ? 2 : m.burn?.(x, z) > 0.5 ? 4 : 3];
    }
  }
  /* laut di luar pulau tembus pandang di peta mini (0), danau di dalamnya tetap berwarna */ {
    const q = [],
      o = l[0],
      f = n => {
        if (bg[n] === o) {
          bg[n] = 0;
          q.push(n);
        }
      };
    for (let i = 0; i < N; i++) {
      f(i);
      f(N * N - 1 - i);
      f(i * N);
      f(i * N + N - 1);
    }
    while (q.length) {
      const n = q.pop(),
        i = n % N;
      if (i) f(n - 1);
      if (i < N - 1) f(n + 1);
      f(n - N);
      f(n + N);
    }
  }
  for (let j = 0; j < N; j++) {
    if (j % 4 < 1) yield;
    for (let i = 0; i < N; i++) {
      const x = i + 0.5,
        z = j + 0.5;
      if (!dry[j * N + i] || m.land(x, z) < 0.17 || m.wood(x, z) < 0.5 || m.bare(x, z) || r() < 0.1) continue;
      trees.push({
        k: 'tree',
        id: 't' + trees.length,
        n: trees.length,
        i,
        j,
        x: x + (r() - 0.5) * 0.3,
        z: z + (r() - 0.5) * 0.3,
        h: 2.2,
        sp: noise(x * 0.08 + 4, z * 0.08) > 0.5 ? 0 : 1,
        rot: r() * 6,
        sc: 0.95 + r() * 0.4,
        tint: 0.88 + r() * 0.24,
        cut: 0,
        dead: false,
        shake: 0,
        fall: 0
      });
    }
  }
  WORLD[key] = { m, N, dry, trees, bg, occ: new Array(N * N).fill(null) };
};
const hgt = (x, z) => {
  const e = kini.land(x, z);
  return e > 0.1 ? noise(x * 0.3, z * 0.3) * 0.12 * clamp((e - 0.1) * 8, 0, 1) : Math.max(-2.6, (e - 0.1) * 9);
};
const free = (i, j) => inn(i, j) && kini.dry[idx(i, j)] === 1 && !kini.occ[idx(i, j)];

export { CREW, DUMMIES, HALL, LAIRS, MAPS, MINES, WORLD, clamp, free, hash, hgt, idx, inn, noise, petaBaru, px, rng, seg, siapPeta, world };
