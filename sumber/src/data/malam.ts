/* Angka mode Bertahan Malam: lamanya siang dan malam, isi wave, berkah, dan bahan baru. */
import { MONS, RK, U, callBy } from './unit';

/* pertama, siang, malam = lamanya (detik). siap = peringatan sebelum senja. tamat = malam terakhir untuk menang. maks = monster paling banyak sekaligus di satu kota, lebihnya menjadi kekuatan.
   emas = isi tambang utama: habis sekitar malam ke-4, jadi harus mencari tambang lain atau bertani. batu = isi tambang batu bara. pekerja = pekerja awal, kru = pekerja paling banyak di Balai level 1 sampai 3 */
const MLM = {
  pertama: 300,
  siang: 240,
  malam: 100,
  siap: 30,
  tamat: 10,
  maks: 60,
  /* bagian angkutan emas dan kayu dibanding mode perang: harta harus cukup, tapi tidak pernah menumpuk */ angkut: 0.6,
  angkutKayu: 0.7,
  emas: 9500,
  jauh: 9000,
  batu: 4000,
  pekerja: 8,
  hero: 8,
  /* wave tambahan tiap hero yang dibebaskan: tiga yang pertama, lalu empat berikutnya */ bebas: n =>
    0.1 * Math.min(3, n) + 0.05 * Math.min(4, Math.max(0, n - 3)),
  level: 20,
  kru: [0, 16, 20, 24, 28, 32],
  /* wave untuk kota bot: bagiannya dari wave pemain di malam ke-n, dan monster paling banyak sekaligus, supaya 12 kota tetap lancar */ bot: n =>
    0.3 + 0.03 * n,
  botMaks: 12,
  api: n => 15 + 5 * n,
  hadiah: n => 60 + 30 * n
};
/* ===== TINGKAT KESULITAN ===== v = tambahan isi wave untuk kota pemain, r = tambahannya lagi tiap malam mulai malam ke-5. Wave kota bot tidak berubah */
const SULIT: Record<number, any> = {
    1: { n: 'Santai', d: 'Monsternya 35% lebih sedikit', v: -0.35 },
    2: { n: 'Normal', d: 'Makin malam makin berat, bisa kalah', v: 0, r: 0.18 },
    3: { n: 'Sulit', d: 'Hampir mustahil dimenangkan', v: 0.35, r: 0.25 }
  },
  sulitX = (sl, n) => 1 + (SULIT[sl]?.v || 0) + (SULIT[sl]?.r || 0) * Math.max(0, n - 4);
/* ===== PEDAGANG ===== datang tiap dua hari sampai senja. w = harganya dalam kayu, s = persediaannya di malam ke-n */
const DAGANG: any[] = [
  { k: 'gold', n: 'emas', i: 'mine', w: 200, v: 110, s: n => 4 + Math.floor(n / 2) },
  { k: 'coal', n: 'batu bara', i: 'mineC', w: 200, v: 25, s: () => 4 },
  { k: 'makan', n: 'makanan', i: 'sawah', w: 120, v: 80, s: () => 4 },
  { k: 'item', n: 'item langka', i: 'crown', w: 900, v: 1, s: () => 1 }
];
/* ===== MISI SIANG ===== satu tiap pagi, tanpa hukuman kalau terlewat. emas = hadiahnya setelah malam ke-n */
const MISI = { emas: n => 60 + 25 * n, makan: n => 30 + 5 * n, antar: n => 100 + 20 * n };
/* ===== RERUNTUHAN ===== penjaganya berurutan, dan isi petinya */
const RUNTUH = { jaga: ['golem', 'gobking', 'general', 'behemoth'], emas: 500, coal: 60 };
/* ===== KEMAMPUAN HERO ===== dipilih satu dari dua di level 5, lalu di level 10. Angkanya persen, kecuali rg (petak).
   dmg = serangan, hp = HP, tah = kerusakan yang diterima berkurang, asp = jeda serang berkurang, run = kecepatan jalan, pul = HP pulih tiap detik, jb = jurus lebih cepat siap, jk = jurus lebih kuat, rg = jarak serangan, obat = pemulihannya */
const BLV = [5, 10],
  BAKAT: Record<string, [string, Record<string, number>][][]> = {
    knight: [
      [
        ['Kulit Baja', { tah: 20 }],
        ['Pedang Berat', { dmg: 30 }]
      ],
      [
        ['Napas Panjang', { pul: 1.5, hp: 15 }],
        ['Komandan', { jb: 35 }]
      ]
    ],
    hunter: [
      [
        ['Mata Elang', { rg: 1.5 }],
        ['Tangan Cepat', { asp: 15 }]
      ],
      [
        ['Panah Tajam', { dmg: 30 }],
        ['Hujan Tak Henti', { jb: 35 }]
      ]
    ],
    sage: [
      [
        ['Sihir Padat', { dmg: 30 }],
        ['Jubah Pelindung', { hp: 35 }]
      ],
      [
        ['Badai Besar', { jk: 60 }],
        ['Pikiran Cepat', { jb: 35 }]
      ]
    ],
    healer: [
      [
        ['Tangan Lembut', { obat: 40 }],
        ['Berkah Tubuh', { hp: 40 }]
      ],
      [
        ['Doa Pagi', { jb: 35 }],
        ['Cahaya Tajam', { dmg: 50, asp: 10 }]
      ]
    ],
    warlord: [
      [
        ['Tameng Hidup', { tah: 25 }],
        ['Perusak', { dmg: 30 }]
      ],
      [
        ['Darah Raksasa', { hp: 30, pul: 1 }],
        ['Gempa', { jk: 60 }]
      ]
    ],
    ninja: [
      [
        ['Bayangan', { tah: 20, run: 10 }],
        ['Bilah Kembar', { asp: 15 }]
      ],
      [
        ['Tebasan Maut', { jk: 60 }],
        ['Tanpa Jeda', { jb: 35 }]
      ]
    ],
    pyro: [
      [
        ['Api Biru', { dmg: 30 }],
        ['Lidah Api', { rg: 1.5 }]
      ],
      [
        ['Lautan Api', { jk: 60 }],
        ['Bara Dalam', { jb: 35 }]
      ]
    ],
    monk: [
      [
        ['Tubuh Suci', { tah: 25 }],
        ['Tangan Emas', { obat: 40 }]
      ],
      [
        ['Meditasi', { pul: 2 }],
        ['Mantra Cepat', { jb: 35 }]
      ]
    ]
  },
  BT: Record<string, (v: number) => string> = {
    dmg: v => `serangan +${v}%`,
    hp: v => `HP +${v}%`,
    tah: v => `menerima kerusakan ${v}% lebih sedikit`,
    asp: v => `menyerang ${v}% lebih cepat`,
    run: v => `berjalan ${v}% lebih cepat`,
    pul: v => `memulihkan ${String(v).replace('.', ',')}% HP tiap detik`,
    jb: v => `jurus siap ${v}% lebih cepat`,
    jk: v => `jurus ${v}% lebih kuat`,
    rg: v => `jarak serangan +${String(v).replace('.', ',')} petak`,
    obat: v => `memulihkan pasukan ${v}% lebih banyak`
  },
  bakatT = (e: Record<string, number>) => {
    const s = Object.entries(e)
      .map(([k, v]) => BT[k](v))
      .join(', ');
    return s[0].toUpperCase() + s.slice(1);
  };
/* harga tiap rank dalam poin wave, dan emas yang dijatuhkan monster wave */
const POIN = { F: 1, E: 2, D: 6, C: 8, B: 20, A: 35, S: 70 },
  UANG = { F: 3, E: 6, D: 15, C: 22, B: 70, A: 150, S: 300, 'SS+': 500 };
/* rank yang ikut di malam ke-n */
const KOLAM: [number, string[]][] = [
  [17, ['C', 'D', 'B']],
  [12, ['D', 'C', 'E']],
  [8, ['E', 'D', 'C']],
  [5, ['F', 'E', 'D']],
  [3, ['F', 'E']],
  [0, ['F']]
];
/* malam istimewa. Tiap malam kelima selalu malam boss */
const JENIS: Record<string, any> = {
  biasa: { n: '' },
  boss: { n: 'Malam boss', d: 'Satu monster besar ikut menyerang' },
  badai: { n: 'Malam badai', d: 'Obor padam dan Api Balai butuh kayu dua kali lipat' },
  terbang: { n: 'Malam bersayap', d: 'Monsternya terbang. Siapkan Pemanah dan menara' },
  perampok: { n: 'Malam perampok', d: 'Monster cepat yang mengincar Gudang, Pos, dan Sawah' },
  merah: { n: 'Bulan merah', d: 'Monsternya jauh lebih banyak, hadiahnya dua kali lipat' }
};
/* acak yang bisa diulang: angka awal yang sama selalu memberi urutan yang sama */
const acak = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const bossOf = (n: number, r: () => number): string[] => {
  const p = l => l[Math.floor(r() * l.length)];
  return n % 5
    ? []
    : n === 5
      ? [p(['golem', 'general'])]
      : n === 10
        ? ['behemoth']
        : n === 15
          ? ['behemoth', p(['gobking', 'general'])]
          : n === 20
            ? ['dragon']
            : n === 25
              ? ['wyvern', 'behemoth']
              : n % 10
                ? ['dragon', 'behemoth']
                : ['titan'];
};
/* isi malam ke-n untuk permainan dengan angka acak sd: k = jenis malamnya, L = daftar monster, b = boss, wk = pengali HP dan serangan, d = arah datangnya (0 sampai 7) */
const susun = (n: number, sd: number, tambah = 0, maks = MLM.maks) => {
  const r = acak(sd * 7919 + n * 104729),
    k = !(n % 5) ? 'boss' : n < 4 || r() < 0.45 ? 'biasa' : ['badai', 'terbang', 'perampok', 'merah'][Math.floor(r() * 4)],
    rk = KOLAM.find(([m]) => n >= m)[1],
    L = [];
  let p =
    (8 + 6 * n + 1.1 * n * n + (n > 4 ? 1.8 * (n - 4) ** 2.4 : 0)) * (k === 'merah' ? 1.7 : 1) * (k === 'boss' ? 0.75 : 1) * (1 + tambah);
  if (n === 1) p = 8;
  const isi = p,
    cepat = MONS.filter(t => U[t].rk === 'E' && !U[t].air && !callBy(t) && U[t].rg < 2),
    pilih = q => {
      if (k === 'terbang') return n >= 14 && r() < 0.12 ? 'wyvern' : 'wyvling';
      if (k === 'perampok') return cepat[Math.floor(r() * cepat.length)];
      const c = MONS.filter(t => U[t].rk === q && !U[t].air && !callBy(t));
      return c[Math.floor(r() * c.length)];
    };
  while (p >= 1 && L.length < maks) {
    let q = rk[Math.floor(r() * rk.length)];
    if (POIN[q] > p) q = [...rk].reverse().find(x => POIN[x] <= p) || (p >= 2 ? 'E' : 'F');
    const t = pilih(q);
    L.push(t);
    p -= POIN[U[t].rk];
  }
  /* yang tidak muat menjadi monster yang lebih kuat: kekuatan seluruh wave dibagi rata ke yang muat. Paling banyak empat kali, supaya tidak ada malam yang mendadak mustahil. Wave kota bot memakai hitungan lama yang paling banyak dua kali */
  const sisa = Math.max(0, p),
    wk = (maks < MLM.maks ? 1 + sisa / isi : Math.min(4, isi / (isi - sisa))) * (1 + 0.11 * Math.max(0, n - 4)),
    a = Math.floor(r() * 8),
    m = n >= 15 ? 4 : n >= 8 ? 3 : n >= 3 ? 2 : 1,
    d = [0, 4, 2, 6].slice(0, m).map(x => (a + x + (x === 4 ? Math.floor(r() * 3) - 1 : 0) + 8) % 8);
  return { k, L, b: bossOf(n, r), wk: +wk.toFixed(3), d };
};
/* ===== BERKAH PAGI ===== tiap pagi pilih satu dari tiga. m = paling banyak diambil, v = kekuatannya sekali ambil (dipakai lewat berkah() di main/malam) */
const BERKAH: Record<string, any> = {
  pedang: { n: 'Pedang Terasah', d: 'Serangan pasukan +8%', m: 5, v: 8, i: 'atk' },
  perisai: { n: 'Perisai Tebal', d: 'Pasukan menerima kerusakan 6% lebih sedikit', m: 5, v: 6, i: 'def' },
  raga: { n: 'Raga Kuat', d: 'HP pasukan +10%', m: 5, v: 10, i: 'belt2' },
  menara: { n: 'Panah Berapi', d: 'Serangan menara +15%', m: 5, v: 15, i: 'bow' },
  dinding: { n: 'Dinding Kokoh', d: 'HP Tembok dan Gerbang +25%', m: 4, v: 25, i: 'wall' },
  tambang: { n: 'Urat Emas', d: 'Sekali angkut +3 emas', m: 4, v: 3, i: 'mine' },
  kayu: { n: 'Hutan Subur', d: 'Sekali angkut +2 kayu', m: 4, v: 2, i: 'oak' },
  panen: { n: 'Panen Raya', d: 'Makanan dari Sawah dan Dermaga +25%', m: 4, v: 25, i: 'sawah' },
  bara: { n: 'Bara Abadi', d: 'Sekali angkut +2 batu bara, Api Balai butuh setengah kayu', m: 2, v: 2, i: 'pos' },
  langkah: { n: 'Langkah Ringan', d: 'Pasukan, hero, dan pekerja berjalan 6% lebih cepat', m: 3, v: 6, i: 'boots' },
  penjaga: { n: 'Penjaga Setia', d: 'Tiap Barak mengeluarkan 1 Penjaga lagi tiap malam', m: 3, v: 1, i: 'rax' },
  hero: { n: 'Darah Pahlawan', d: 'Serangan dan HP hero +8%', m: 5, v: 8, i: 'knight' },
  jurus: { n: 'Pikiran Jernih', d: 'Jurus besar siap 12% lebih cepat', m: 4, v: 12, i: 'spell' },
  guru: { n: 'Guru Perang', d: 'XP hero +20%', m: 3, v: 20, i: 'tome' },
  duri: { n: 'Duri Beracun', d: 'Kerusakan jebakan +40%', m: 3, v: 40, i: 'duri' },
  emas: { n: 'Peti Emas', d: 'Langsung dapat 400 emas', m: 99, v: 400, i: 'mine', kini: 1 },
  papan: { n: 'Tumpukan Kayu', d: 'Langsung dapat 300 kayu', m: 99, v: 300, i: 'mill', kini: 1 },
  harta: { n: 'Harta Karun', d: 'Langsung dapat satu item Elite atau Epic', m: 99, v: 1, i: 'crown', kini: 1 }
};
/* ===== TEMPA ===== item yang bisa dibuat di Pandai Besi dengan emas dan batu bara. lv = level Balai */
const TEMPA: Record<string, any> = {
  tombak: { g: 160, c: 20, lv: 1 },
  busurapi: { g: 160, c: 20, lv: 1 },
  perisai: { g: 180, c: 25, lv: 1 },
  jimat: { g: 220, c: 35, lv: 2 },
  tameng: { g: 260, c: 45, lv: 2 },
  palu: { g: 420, c: 80, lv: 3 }
};
/* peningkatan yang berlaku untuk satu kerajaan: [emas, kayu, batu bara, level Balai]. tb = Tembok dan Gerbang (HP dikali TBH), kp = Kapak Baja */
const TB = [null, null, [150, 60, 20, 1], [350, 120, 50, 2]],
  TBH = [0, 1, 1.8, 3],
  KAPAK = { g: 150, w: 0, c: 25, lv: 1, v: 1.4 };
/* menara level 2 dan 3: harga, pengali serangan, dan tambahan jarak */
const TL = [null, null, { g: 150, w: 50, c: 20, lv: 1, dmg: 1.6, rg: 0.5 }, { g: 300, w: 100, c: 45, lv: 2, dmg: 2.4, rg: 1 }];

const rankT = t => RK[U[t].rk];
export {
  BAKAT,
  BERKAH,
  BLV,
  DAGANG,
  JENIS,
  KAPAK,
  MISI,
  MLM,
  POIN,
  RUNTUH,
  SULIT,
  TB,
  TBH,
  TEMPA,
  TL,
  UANG,
  acak,
  bakatT,
  rankT,
  sulitX,
  susun
};
