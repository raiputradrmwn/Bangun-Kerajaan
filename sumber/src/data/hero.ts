/* Data skill dan level hero. */
import { nanti } from '../inti/kini';
import { dec, per } from './unit';

/* skill otomatis tiap hero, boleh lebih dari satu: [nama, penjelasan(kekuatan, data hero, level), ringkasan(kekuatan, data hero, level), kolom kekuatan] */
const SKILL = {
  knight: [
    [
      'Tebasan Putar',
      (v, h) => `Tiap tebasan juga mengenai musuh lain dalam ${dec(h.skR)} petak, sebesar ${dec(v)}% serangannya.`,
      v => dec(v) + '%',
      'sk'
    ],
    ['Block', v => `Peluang ${dec(v)}% menahan serangan sepenuhnya.`, v => dec(v) + '%', 'bl']
  ],
  hunter: [
    ['Panah Jitu', (v, h) => `Tiap panah ke-${h.skE} kerusakannya ${dec(v)}%.`, v => dec(v) + '%', 'sk'],
    [
      'Tembakan Cepat',
      (v, h) => `Tiap panah berpeluang ${dec(v)}% mempercepat jeda serang jadi ${dec(h.qkC)} detik selama ${dec(h.qkT)} detik.`,
      v => dec(v) + '%',
      'qk'
    ]
  ],
  sage: [
    [
      'Sambaran Petir',
      (v, h, l) =>
        `Tiap serangan berpeluang ${dec(per(h, 'ck', l))}% menyambar semua musuh dalam ${dec(h.skR)} petak dari sasaran, ${dec(v)} kerusakan${h.zs ? ' dibagi rata' : ''}.`,
      (v, h, l) => `${dec(per(h, 'ck', l))}%, ${dec(v)} kerusakan`,
      'zd'
    ],
    [
      'Daya Sihir',
      (v, h, l) =>
        `Tiap serangan berpeluang ${dec(per(h, 'pk', l))}% menaikkan serangan ${dec(v)}% dan peluang Sambaran Petir jadi ${dec(per(h, 'ck', l) + v)}% selama ${dec(per(h, 'pwT', l))} detik.`,
      (v, h, l) => `${dec(per(h, 'pk', l))}%, kenaikan ${dec(v)}%`,
      'pw'
    ]
  ],
  healer: [
    [
      'Cahaya Penyembuh',
      (v, h) => `Tiap ${dec(h.skC)} detik memulihkan ${dec(v)} HP untuk ${h.skN} unit paling terluka dalam ${dec(h.skR)} petak.`,
      v => dec(v) + ' HP',
      'sk'
    ],
    [
      'Perisai Tabib',
      (v, h, l) =>
        `Tiap serangan berpeluang ${dec(per(h, 'prC', l))}% memasang perisai di tempatnya berdiri selama ${dec(h.prT)} detik. Perisai menahan ${dec(v)} kerusakan dari tiap serangan ke unit dalam ${dec(h.prR)} petak.`,
      (v, h, l) => `${dec(per(h, 'prC', l))}%, tahan ${dec(v)}`,
      'pr'
    ]
  ]
};
/* DASAR = hero yang cara kerja skill dan itemnya ditiru, asal = dasar jenis t atau t sendiri */
const DASAR = { warlord: 'knight', ninja: 'hunter', pyro: 'sage', monk: 'healer' },
  asal = t => DASAR[t] || t;
Object.assign(SKILL, {
  warlord: [
    [
      'Ayunan Palu',
      (v, h) => `Tiap pukulan juga mengenai musuh lain dalam ${dec(h.skR)} petak, sebesar ${dec(v)}% serangannya.`,
      v => dec(v) + '%',
      'sk'
    ],
    ['Kulit Baja', v => `Peluang ${dec(v)}% menahan serangan sepenuhnya.`, v => dec(v) + '%', 'bl']
  ],
  ninja: [
    ['Tebasan Maut', (v, h) => `Tiap tebasan ke-${h.skE} kerusakannya ${dec(v)}%.`, v => dec(v) + '%', 'sk'],
    [
      'Langkah Angin',
      (v, h) => `Tiap tebasan berpeluang ${dec(v)}% mempercepat jeda serang jadi ${dec(h.qkC)} detik selama ${dec(h.qkT)} detik.`,
      v => dec(v) + '%',
      'qk'
    ]
  ],
  pyro: [
    [
      'Ledakan Api',
      (v, h, l) =>
        `Tiap serangan berpeluang ${dec(per(h, 'ck', l))}% meledak mengenai semua musuh dalam ${dec(h.skR)} petak dari sasaran, ${dec(v)} kerusakan dibagi rata.`,
      (v, h, l) => `${dec(per(h, 'ck', l))}%, ${dec(v)} kerusakan`,
      'zd'
    ],
    [
      'Bara Sihir',
      (v, h, l) =>
        `Tiap serangan berpeluang ${dec(per(h, 'pk', l))}% menaikkan serangan ${dec(v)}% dan peluang Ledakan Api jadi ${dec(per(h, 'ck', l) + v)}% selama ${dec(per(h, 'pwT', l))} detik.`,
      (v, h, l) => `${dec(per(h, 'pk', l))}%, kenaikan ${dec(v)}%`,
      'pw'
    ]
  ],
  monk: [
    [
      'Doa',
      (v, h) => `Tiap ${dec(h.skC)} detik memulihkan ${dec(v)} HP untuk ${h.skN} unit paling terluka dalam ${dec(h.skR)} petak.`,
      v => dec(v) + ' HP',
      'sk'
    ],
    [
      'Lingkaran Suci',
      (v, h, l) =>
        `Tiap serangan berpeluang ${dec(per(h, 'prC', l))}% memasang perisai di tempatnya berdiri selama ${dec(h.prT)} detik. Perisai menahan ${dec(v)} kerusakan dari tiap serangan ke unit dalam ${dec(h.prR)} petak.`,
      (v, h, l) => `${dec(per(h, 'prC', l))}%, tahan ${dec(v)}`,
      'pr'
    ]
  ]
});
/* di Balai level LEND.lv, pasukan memakai satu skill saja (nomor KINS di SKILL) dari hero pasangannya (KIN), dengan angka level 1: penuh kalau hero itu sudah terpilih (juga selama gugur), atau dipangkas kalau hero itu tidak ada tetapi ada hero lain yang levelnya minimal LEND.hero. Yang dipangkas memakai tune.part persen dari kekuatannya, kecuali Panah Jitu yang kerusakannya menjadi tune.partA persen */
const KIN = { soldier: 'knight', archer: 'hunter', mage: 'sage', priest: 'healer' },
  KINS = { soldier: 1, archer: 0, mage: 0, priest: 0 },
  LEND = { lv: 3, hero: 3 };
/* HX = XP total untuk mencapai level itu. XP datang dari berburu monster: sasaran yang punya nilai xp membaginya rata ke hero dalam XPR petak saat tumbang. Boneka latihan tidak punya xp. slot = jumlah item yang bisa dibawa hero di level itu. SK_LV = level tertinggi skill, juga untuk item Legendaris yang menguat tiap level: di atasnya hanya HP, serangan, dan slot item yang bertambah. skLv = level skill hero level l */
const HERO_MAX = 2,
  HERO_LV = 10,
  SK_LV = 5,
  skLv = l => Math.min(l, SK_LV),
  XPR = 12,
  HX: Record<number, any> = {
    1: { slot: 1 },
    2: { xp: 100, slot: 1 },
    3: { xp: 250, slot: 2 },
    4: { xp: 450, slot: 2 },
    5: { xp: 700, slot: 3 },
    6: { xp: 1000, slot: 3 },
    7: { xp: 1350, slot: 3 },
    8: { xp: 1750, slot: 3 },
    9: { xp: 2200, slot: 3 },
    10: { xp: 2700, slot: 4 }
  };
/* level 11 sampai 20 hanya bisa dicapai di mode Bertahan Malam */
for (let l = 11; l <= 20; l++) HX[l] = { xp: HX[l - 1].xp + 500 + (l - 11) * 100, slot: 4 };
nanti.skLv = skLv;

export { DASAR, HERO_LV, HERO_MAX, HX, KIN, KINS, LEND, SKILL, SK_LV, XPR, asal, skLv };
