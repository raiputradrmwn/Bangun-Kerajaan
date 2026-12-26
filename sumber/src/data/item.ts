/* Data item dan peluang jatuhnya. */
import { kini } from '../inti/kini';

/* item untuk hero dan pasukan, dijatuhkan monster (LOOT). cls = kelasnya, satu pembawa hanya bisa membawa satu senjata, satu armor, dan UNIQ_MAX pasif unik yang efeknya berbeda (lihat fxOf). tr = tiernya di TR (k = warnanya, d = penjelasan di bagan item). hp = tambahan HP maksimum, vamp = HP yang pulih tiap serangan dasar, pow = tambahan serangan, arm = kerusakan yang ditahan dari tiap serangan yang diterima, asp = jeda serangan berkurang (detik), run = tambahan kecepatan jalan (1 = kecepatan normal), far = tambahan jarak serangan (petak), eva = peluang (%) menghindari satu serangan sepenuhnya, cdr = jeda pemulihan berkurang (detik), plus = tambahan jumlah unit yang disembuhkan, dur = tambahan lama Daya Sihir dan Perisai Tabib (detik). fit = pembawa yang paling cocok: nilainya dikali mul, dan hanya mereka yang mendapat plus (unit) dan xarm (tahanan, ditambahkan ke arm). only = yang mendapat efeknya, tanpa only berarti semua pembawa item. Hero di luar only tidak bisa membawanya, pasukan bisa tetapi tanpa efek. to = kolom yang hanya berlaku untuk pembawa tertentu. amp = semua skill hero lebih kuat sekian persen tiap level heronya, powL = tambahan serangan tiap level heronya. aura = jangkauan aura (petak): pembawanya serta semua hero dan pasukan sepihak di dalamnya mendapat aPow serangan dan aArm tahanan. hero = pasukan tidak bisa membawanya sama sekali. shop = hanya dijual di Toko Item seharga g emas, tidak pernah dijatuhkan monster */
const UNIQ_MAX = 2,
  CLS = { uniq: 'Pasif unik', weapon: 'Senjata', armor: 'Armor' },
  TR = {
    normal: { n: 'Normal', k: '#e2d8bd', d: 'Item dasar untuk siapa saja. Sebagian hanya dijual di Toko Item.' },
    elite: { n: 'Elite', k: '#62b8ff', d: 'Lebih kuat dari Normal. Sebagian khusus untuk pembawa tertentu.' },
    epic: { n: 'Epic', k: '#d99bff', d: 'Sangat kuat. Kebanyakan paling terasa di tangan pembawa yang cocok.' },
    legend: { n: 'Legendaris', k: '#ff9f2e', d: 'Tier tertinggi dan item inti untuk hero. Pasukan tidak bisa membawanya.' }
  },
  ITEM: Record<string, any> = {
    fang: { n: 'Taring Vampire', tr: 'normal', cls: 'uniq', vamp: 1 },
    fang2: { n: 'Taring Vampire Perak', tr: 'elite', cls: 'uniq', vamp: 2 },
    fang3: { n: 'Taring Raja Vampire', tr: 'epic', cls: 'uniq', vamp: 4 },
    boots: { n: 'Sepatu Gesit', tr: 'elite', cls: 'uniq', run: 0.1 },
    glove: { n: 'Sarung Tangan', tr: 'normal', cls: 'uniq', asp: 0.1 },
    belt1: { n: 'Sabuk Kulit', tr: 'normal', cls: 'uniq', hp: 70 },
    belt2: { n: 'Sabuk Baja', tr: 'elite', cls: 'uniq', hp: 150 },
    belt3: { n: 'Sabuk Raksasa', tr: 'epic', cls: 'uniq', hp: 230 },
    belt4: { n: 'Sabuk Leluhur', tr: 'legend', cls: 'uniq', hp: 400, hero: 1, only: ['knight', 'hunter', 'sage', 'healer'] },
    crown: {
      n: 'Aura Pahlawan',
      tr: 'legend',
      cls: 'uniq',
      aura: 7,
      aPow: 1,
      aArm: 1,
      hero: 1,
      only: ['knight', 'hunter', 'sage', 'healer']
    },
    sword: { n: 'Pedang Kehormatan', tr: 'elite', cls: 'weapon', pow: 1, mul: 2, fit: ['knight'], only: ['knight', 'soldier'] },
    crystal: { n: 'Bola Kristal', tr: 'elite', cls: 'weapon', pow: 1, mul: 2, fit: ['sage'], only: ['sage', 'mage'] },
    eagle: {
      n: 'Mata Elang',
      tr: 'elite',
      cls: 'uniq',
      far: 1,
      eva: 4,
      fit: ['hunter'],
      only: ['hunter', 'archer'],
      to: { eva: ['hunter'] }
    },
    quiver: { n: 'Sarung Busur', tr: 'epic', cls: 'weapon', pow: 1, mul: 2, fit: ['hunter'], only: ['hunter', 'archer'] },
    staff: { n: 'Tongkat Suci', tr: 'epic', cls: 'weapon', cdr: 0.5, plus: 1, fit: ['healer'], only: ['healer', 'priest'] },
    vest: { n: 'Armor Ringan', tr: 'elite', cls: 'armor', arm: 1 },
    plate: { n: 'Armor Berat', tr: 'epic', cls: 'armor', arm: 2, mul: 2, fit: ['knight', 'soldier'] },
    keris: { n: 'Keris Leluhur', tr: 'legend', cls: 'weapon', amp: 3, powL: 1, hero: 1, only: ['knight', 'hunter', 'sage', 'healer'] },
    zirah: {
      n: 'Zirah Leluhur',
      tr: 'legend',
      cls: 'armor',
      amp: 3,
      arm: 3,
      xarm: 1,
      hero: 1,
      fit: ['knight'],
      only: ['knight', 'hunter', 'sage', 'healer']
    },
    spell: { n: 'Buku Mantra', tr: 'elite', cls: 'uniq', dur: 0.5, hero: 1, fit: ['sage', 'healer'], only: ['sage', 'healer'] },
    spell2: { n: 'Buku Mantra Lanjutan', tr: 'epic', cls: 'uniq', dur: 1, hero: 1, fit: ['sage', 'healer'], only: ['sage', 'healer'] },
    blade: { n: 'Pedang', tr: 'normal', cls: 'weapon', pow: 0.5, shop: 1, g: 200, fit: ['soldier', 'knight'], only: ['soldier', 'knight'] },
    wand: { n: 'Tongkat', tr: 'normal', cls: 'weapon', pow: 0.5, shop: 1, g: 200, fit: ['mage', 'sage'], only: ['mage', 'sage'] },
    arrows: { n: 'Panah', tr: 'normal', cls: 'weapon', pow: 0.5, shop: 1, g: 200, fit: ['archer', 'hunter'], only: ['archer', 'hunter'] },
    tome: { n: 'Kitab', tr: 'normal', cls: 'weapon', asp: 0.1, shop: 1, g: 200, fit: ['priest', 'healer'], only: ['priest', 'healer'] },
    shirt: {
      n: 'Kaos',
      tr: 'normal',
      cls: 'armor',
      arm: 0.5,
      shop: 1,
      g: 200,
      fit: ['soldier', 'archer', 'knight', 'hunter'],
      only: ['soldier', 'archer', 'knight', 'hunter']
    },
    robe: {
      n: 'Jubah',
      tr: 'normal',
      cls: 'armor',
      asp: 0.5,
      hp: 15,
      shop: 1,
      g: 200,
      fit: ['mage', 'priest', 'sage', 'healer'],
      only: ['mage', 'priest', 'sage', 'healer']
    },
    /* hanya di mode Bertahan Malam (mlm). tp = ditempa di Pandai Besi, tidak pernah jatuh dari monster atau peti */
    gelang: { n: 'Gelang Batu', tr: 'normal', cls: 'uniq', hp: 100, mlm: 1 },
    ramuan: { n: 'Ramuan Tangkas', tr: 'normal', cls: 'uniq', asp: 0.15, mlm: 1 },
    cincin: { n: 'Cincin Pemburu', tr: 'elite', cls: 'uniq', asp: 0.2, mlm: 1 },
    panahes: { n: 'Panah Es', tr: 'elite', cls: 'weapon', pow: 1, mul: 2, mlm: 1, fit: ['hunter'], only: ['archer', 'hunter'] },
    kitab: { n: 'Kitab Fajar', tr: 'elite', cls: 'weapon', asp: 0.3, mlm: 1, fit: ['healer', 'priest'], only: ['healer', 'priest'] },
    sepatu: { n: 'Sepatu Angin', tr: 'epic', cls: 'uniq', run: 0.2, mlm: 1 },
    kalung: { n: 'Kalung Bayangan', tr: 'epic', cls: 'uniq', eva: 9, mlm: 1 },
    kapak: { n: 'Kapak Perang', tr: 'epic', cls: 'weapon', pow: 1.5, mul: 2, mlm: 1, fit: ['knight'], only: ['soldier', 'knight'] },
    tongkatapi: { n: 'Tongkat Api', tr: 'epic', cls: 'weapon', pow: 1.5, mul: 2, mlm: 1, fit: ['sage'], only: ['mage', 'sage'] },
    jubah: { n: 'Jubah Malam', tr: 'epic', cls: 'armor', arm: 1, hp: 140, mlm: 1 },
    taring: { n: 'Taring Naga', tr: 'legend', cls: 'uniq', vamp: 7, mlm: 1, hero: 1, only: ['knight', 'hunter', 'sage', 'healer'] },
    mahkota: {
      n: 'Mahkota Fajar',
      tr: 'legend',
      cls: 'uniq',
      aura: 8,
      aPow: 1.5,
      aArm: 0.5,
      mlm: 1,
      hero: 1,
      only: ['knight', 'hunter', 'sage', 'healer']
    },
    tombak: {
      n: 'Tombak Baja',
      tr: 'normal',
      cls: 'weapon',
      pow: 0.8,
      mlm: 1,
      tp: 1,
      fit: ['soldier', 'knight'],
      only: ['soldier', 'knight']
    },
    busurapi: {
      n: 'Busur Api',
      tr: 'normal',
      cls: 'weapon',
      pow: 0.8,
      mlm: 1,
      tp: 1,
      fit: ['archer', 'hunter'],
      only: ['archer', 'hunter']
    },
    perisai: {
      n: 'Perisai Besi',
      tr: 'normal',
      cls: 'armor',
      arm: 0.8,
      mlm: 1,
      tp: 1,
      fit: ['soldier', 'knight', 'archer', 'hunter', 'mage', 'sage', 'healer']
    },
    jimat: {
      n: 'Jimat Bara',
      tr: 'elite',
      cls: 'uniq',
      hp: 180,
      mlm: 1,
      tp: 1,
      fit: ['soldier', 'knight', 'archer', 'hunter', 'mage', 'sage', 'healer']
    },
    tameng: {
      n: 'Tameng Naga',
      tr: 'epic',
      cls: 'armor',
      arm: 1.6,
      hp: 80,
      mlm: 1,
      tp: 1,
      fit: ['knight', 'soldier', 'hunter', 'sage', 'healer']
    },
    palu: {
      n: 'Palu Petir',
      tr: 'epic',
      cls: 'weapon',
      pow: 2,
      mlm: 1,
      tp: 1,
      hero: 1,
      fit: ['knight', 'hunter', 'sage', 'healer'],
      only: ['knight', 'hunter', 'sage', 'healer']
    }
  };
/* ===== ITEM +1 ===== dua item yang sama digabung menjadi satu yang lebih kuat. Tiap tambahan menaikkan angkanya PLUS_P (dari angka aslinya), paling tinggi +PLUS_MAX. Jenisnya ditulis seperti 'sword+1', dan datanya ikut di ITEM tetapi tidak ikut terhitung di Object.keys, jadi bagan, toko, dan peluang jatuh tetap memakai item dasarnya.
   dasar = item aslinya, naik = tambahannya, salinan = berapa item asli yang sudah masuk, gabung = hasil a ditambah b, null = tidak bisa. sisa = item asli yang tidak muat lagi setelah digabung */
const PLUS_MAX = 3,
  PLUS_P = 0.25,
  dasar = t => t.split('+')[0],
  naik = t => +(t.split('+')[1] || 0),
  salinan = t => naik(t) + 1,
  plusT = (t, n) => dasar(t) + (n > 0 ? '+' + n : ''),
  gabung = (a, b) => (dasar(a) === dasar(b) && naik(a) < PLUS_MAX ? plusT(a, Math.min(PLUS_MAX, naik(a) + naik(b) + 1)) : null),
  sisa = (a, b) => {
    const n = salinan(a) + salinan(b) - PLUS_MAX - 1;
    return n > 0 ? plusT(a, n - 1) : null;
  };
for (const t of Object.keys(ITEM))
  for (let n = 1; n <= PLUS_MAX; n++) {
    const o = { ...ITEM[t], n: `${ITEM[t].n} +${n}` },
      k = 1 + PLUS_P * n;
    for (const a of ['vamp', 'pow', 'arm', 'xarm', 'asp', 'run', 'far', 'eva', 'amp', 'powL', 'cdr', 'dur', 'aPow', 'aArm'])
      if (a in o) o[a] = +(o[a] * k).toFixed(3);
    if ('hp' in o) o.hp = Math.round((o.hp * k) / 5) * 5;
    if ('plus' in o) o.plus = Math.round(o.plus * k);
    delete o.shop;
    Object.defineProperty(ITEM, plusT(t, n), { value: o });
  }
/* barang di Toko Item */
const GOODS = Object.keys(ITEM).filter(t => ITEM[t].shop);
/* LOOT = item yang jatuh dari satu monster tiap rank. normal, elite, epic, legend = peluang (%) tier itemnya, x2 dan x3 = peluang (%) yang jatuh 2 atau 3 item, selain itu 1. Tiap item mengundi tiernya sendiri, lalu semua item di tier itu berpeluang sama dan tidak ada yang kembar dari satu monster. sure = pasti jatuh: angka tiernya jadi perbandingan. Tanpa sure, sisa dari 100 berarti tidak ada yang jatuh */
const LOOT: Record<string, any> = Object.fromEntries(
  [
    ['F', 0, 0, 0, 0],
    ['E', 30, 0, 0, 0],
    ['D', 40, 0, 0, 0],
    ['C', 36, 14, 0, 0],
    ['B', 32, 24, 9, 0],
    ['A', 25, 40, 27, 8, 1],
    ['S', 10, 30, 42, 18, 1, 35],
    ['SS+', 5, 20, 45, 30, 1, 35, 20]
  ].map(([r, normal, elite, epic, legend, sure = 0, x2 = 0, x3 = 0]) => [r, { normal, elite, epic, legend, x2, x3, sure }])
);
const lootSum = o => Object.keys(TR).reduce((a, t) => a + o[t], 0),
  lootTier = o => {
    let r = Math.random() * (o.sure ? lootSum(o) : Math.max(100, lootSum(o)));
    return Object.keys(TR).find(t => (r -= o[t]) < 0);
  },
  haul = rk => {
    const o = LOOT[rk],
      l = [],
      q = Math.random() * 100;
    for (let n = q < o.x3 ? 3 : q < o.x3 + o.x2 ? 2 : 1; n--;) {
      const t = lootTier(o),
        c = Object.keys(ITEM).filter(k => ITEM[k].tr === t && !ITEM[k].shop && !ITEM[k].tp && (kini.mlm || !ITEM[k].mlm) && !l.includes(k));
      if (c.length) l.push(c[Math.floor(Math.random() * c.length)]);
    }
    return l;
  };
/* DROP = peluang (%) tepat 1, 2, atau 3 item jatuh (d1, d2, d3) saat hero yang membawa 1, 2, atau 3 item gugur. Membawa 4 item memakai angka untuk 3 item. odds = peluang 0 sampai 3 item jatuh dari n item. Sisa peluangnya berarti tidak ada yang jatuh, kecuali hero membawa 3 item atau lebih: sisanya masuk ke 1 item, jadi pasti ada yang jatuh */
const DROP = { 1: { d1: 35 }, 2: { d1: 50, d2: 15 }, 3: { d1: 60, d2: 30, d3: 10 } },
  odds = n => {
    const d = DROP[Math.min(n, 3)],
      p = [100, 0, 0, 0];
    for (let i = 3; i; i--) {
      p[i] = Math.min(p[0], d['d' + i] || 0);
      p[0] -= p[i];
    }
    if (n > 2) {
      p[1] += p[0];
      p[0] = 0;
    }
    return p;
  };
const STAFF = { mage: 1, sage: 1, healer: 1, priest: 1 },
  BOW = { archer: 1, hunter: 1, gobarcher: 1, orcarcher: 1 };

export {
  BOW,
  CLS,
  DROP,
  GOODS,
  ITEM,
  LOOT,
  PLUS_MAX,
  PLUS_P,
  STAFF,
  TR,
  UNIQ_MAX,
  dasar,
  gabung,
  haul,
  lootSum,
  naik,
  odds,
  plusT,
  salinan,
  sisa
};
