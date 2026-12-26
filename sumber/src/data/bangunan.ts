/* Data bangunan, upgrade, dan level Balai Utama. */
import { nanti } from '../inti/kini';

/* any = tidak terikat area membangun (hanya Balai, yang terikat tambang: tune.hallGap sampai tune.hallFar petak dari tepinya, lihat hallR). Tanpa any, seluruh bangunannya harus berada di area membangun: tune.areaB petak dari tepi Balai, dan tune.areaX petak dari tepi bangunan lain, yang sudah jadi (lihat covered) */
const B: Record<string, any> = {
  hall: {
    n: 'Balai Utama',
    any: 1,
    hp: 4000,
    cap: 12,
    men: 70,
    load: 0,
    loadW: 0,
    chop: 5,
    mult: 2,
    camps: 1,
    stock: 3,
    s: 4,
    h: 4.4,
    g: 385,
    w: 205,
    time: 40,
    d: 'Tempat setor emas dan kayu, melatih pekerja. Hanya bisa dibangun di dekat tambang emas'
  },
  house: {
    n: 'Rumah',
    hp: 800,
    s: 2,
    h: 2,
    g: 80,
    w: 20,
    time: 12,
    fx: '+6 populasi',
    d: 'Menambah batas populasi pasukan dan hero. Bisa naik level bersama Balai, dan mulai level 2 ikut menyerang musuh di dekatnya'
  },
  mill: {
    n: 'Gudang Kayu',
    max: 2,
    hp: 1200,
    s: 3,
    h: 2.2,
    g: 120,
    w: 0,
    time: 18,
    fx: 'setor kayu, upgrade',
    d: 'Tempat setor kayu, juga untuk upgrade mesin dan bangunan'
  },
  rax: { n: 'Barak', hp: 2000, s: 3, h: 2.8, g: 160, w: 60, time: 20, fx: 'latih pasukan', d: 'Melatih pasukan darat dan udara' },
  smith: {
    n: 'Pandai Besi',
    max: 2,
    hp: 1600,
    s: 3,
    h: 2.6,
    g: 140,
    w: 70,
    time: 22,
    fx: 'upgrade',
    d: 'Menaikkan serangan dan pertahanan pasukan, selain mesin'
  },
  altar: { n: 'Altar Hero', max: 1, hp: 1800, s: 3, h: 2.6, g: 150, w: 60, time: 25, fx: 'panggil hero', d: 'Tempat memanggil hero' },
  /* belum bisa menyerang. Setelah jadi, tiap menara memilih satu upgrade di TW. mach = selain upgrade bangunan, ikut upgrade mesin juga */
  tower: {
    n: 'Menara Jaga',
    hp: 1000,
    s: 2,
    h: 4.1,
    g: 120,
    w: 80,
    time: 30,
    mach: 1,
    d: 'Menara pengawas tanpa serangan. Setelah jadi, pilih satu dari 4 upgrade untuk memberinya serangan'
  },
  /* bangunan kosong. Setelah jadi, tiap bangunan memilih satu upgrade di MW. Jumlah maksimalnya mengikuti level Balai tertinggi (kolom mult di HL) */
  multi: {
    n: 'Bangunan Serbaguna',
    /* sn = nama pendek di kartu */ sn: 'Serbaguna',
    hp: 1500,
    s: 3,
    h: 2.4,
    g: 120,
    w: 80,
    time: 20,
    d: 'Bangunan kosong. Setelah jadi, pilih satu upgrade: Toko Item atau Kamp Pelatihan'
  },
  /* pg = penghalang: boleh menempel ke bangunan apa pun, tidak memperluas area, dan tidak dihitung sebagai kota yang masih berdiri. Jenis baru selalu di akhir daftar, karena main bersama teman memakai nomor urutnya */
  wall: {
    n: 'Tembok',
    pg: 1,
    max: 120,
    hp: 400,
    s: 1,
    h: 1.35,
    g: 10,
    w: 5,
    time: 2.5,
    fx: 'penghalang',
    d: 'Menahan musuh di darat. Tarik garis dari titik awal ke titik akhir, dan boleh menempel ke bangunan apa pun'
  },
  gate: {
    n: 'Gerbang',
    pg: 1,
    max: 8,
    hp: 900,
    s: 2,
    h: 2.2,
    g: 50,
    w: 40,
    time: 10,
    fx: 'pintu tembok',
    d: 'Bisa dilewati pasukanmu dan sekutu, tertutup untuk musuh. Boleh ditaruh di atas tembok sendiri'
  },
  /* mlm = hanya ada di mode Bertahan Malam. kc = benda kecil: tidak memperluas area dan bukan sasaran utama monster. inj = bisa diinjak, tidak menghalangi jalan. tb = ditaruh di dekat tambang */
  pos: {
    n: 'Pos Tambang',
    mlm: 1,
    any: 1,
    tb: 1,
    max: 6,
    hp: 1400,
    s: 3,
    h: 2.6,
    g: 150,
    w: 100,
    time: 18,
    fx: 'setor di tambang',
    d: 'Tempat setor di samping tambang yang jauh. Malam hari pekerja di sekitarnya berlindung di dalam, dan 2 Penjaga gratis ikut menjaga'
  },
  sawah: {
    n: 'Sawah',
    mlm: 1,
    max: 6,
    hp: 300,
    s: 3,
    h: 0.7,
    g: 0,
    w: 70,
    time: 10,
    fx: 'makanan untuk pulih',
    d: 'Digarap paling banyak 2 petani dan tidak pernah habis. Hasilnya memulihkan pasukan yang terluka setelah pertempuran, di mana pun mereka berada'
  },
  obor: {
    n: 'Obor',
    mlm: 1,
    kc: 1,
    max: 24,
    hp: 150,
    s: 1,
    h: 1.7,
    g: 20,
    w: 15,
    time: 4,
    fx: 'terang di malam',
    d: 'Pasukan dan menara dalam 6 petak menyerang 15% lebih kuat di malam hari. Padam saat malam badai'
  },
  duri: {
    n: 'Jebakan Duri',
    mlm: 1,
    kc: 1,
    inj: 1,
    max: 30,
    hp: 300,
    s: 1,
    h: 0.3,
    g: 30,
    w: 15,
    time: 4,
    fx: 'melukai yang lewat',
    d: 'Melukai musuh di darat yang menginjaknya. Sedikit rusak tiap kali kena, dan diperbaiki tukang bangun'
  },
  /* air = ditaruh di tepi air dan selalu menghadap ke airnya (lihat arahAir) */
  dermaga: {
    n: 'Dermaga',
    mlm: 1,
    any: 1,
    air: 1,
    max: 3,
    hp: 700,
    s: 3,
    h: 2,
    g: 40,
    w: 140,
    time: 18,
    fx: 'ikan untuk pulih',
    d: 'Dibangun di tepi air. Paling banyak 3 nelayan memancing di sini, dan ikannya lebih banyak daripada hasil Sawah. Ikut memperluas wilayahmu'
  }
};
/* PGH = bagian upgrade Bangunan yang didapat tembok dan gerbang */
const PGH = 0.4;
/* pilihan upgrade Menara Jaga: tiap menara memilih satu dan tidak bisa diganti, HP-nya tetap HP Menara Jaga. dmg = serangan dasar, sengaja rendah karena masih ditambah upgrade Mesin (ma di UW).
   dmg, cd, rg, area, aa, dan shot artinya sama dengan di U (area 0 = tidak meledak, tanpa shot = petir yang langsung kena). tg = jumlah sasaran sekaligus. sl = yang kena bergerak dan menyerang lebih lambat (%) selama slT detik. g, w, time, lv = biaya, waktu, dan level Balai yang dibutuhkan */
const TW: Record<string, any> = {
  bow: { n: 'Menara Panah', dmg: 9, cd: 1, rg: 8, area: 0, tg: 1, sl: 0, slT: 0, aa: 1, shot: 'arrow', g: 100, w: 50, time: 20, lv: 1 },
  cannon: {
    n: 'Menara Meriam',
    dmg: 17,
    cd: 3.5,
    rg: 10,
    area: 1.5,
    tg: 1,
    sl: 0,
    slT: 0,
    aa: 0,
    shot: 'ball',
    g: 150,
    w: 80,
    time: 25,
    lv: 1
  },
  storm: { n: 'Menara Petir', dmg: 10, cd: 2, rg: 5, area: 0, tg: 3, sl: 0, slT: 0, aa: 1, g: 150, w: 60, time: 25, lv: 1 },
  frost: { n: 'Menara Es', dmg: 3, cd: 1, rg: 7, area: 0, tg: 1, sl: 40, slT: 2, aa: 1, shot: 'ice', g: 120, w: 60, time: 20, lv: 1 }
};
/* penjelasan serangan pilihan k, disusun dari angkanya */
const hitT = k => {
  const w = TW[k];
  return `Menyerang ${w.tg > 1 ? `sampai ${w.tg} musuh sekaligus` : 'satu musuh'} di darat${w.aa ? ' atau udara' : ''}.${w.area ? ` Ledakannya mengenai semua musuh dalam ${nanti.dec(w.area)} petak.` : ''}${w.sl && w.slT ? ` Yang kena bergerak dan menyerang ${nanti.dec(w.sl)}% lebih lambat selama ${nanti.dec(w.slT)} detik.` : ''}`;
};
/* pilihan upgrade Bangunan Serbaguna: tiap bangunan memilih satu dan tidak bisa diganti, HP-nya tetap HP Bangunan Serbaguna. max = paling banyak dimiliki satu pihak, h = tinggi bangunannya.
   shop: menjual semua item yang punya shop:1 di ITEM. Stok tiap itemnya mengikuti kolom stock di HL (lihat stock).
   camp: heal = memulihkan unit di dekatnya (tune.restR, restT, restP). Setelah jadi, sepasang penjaga (PAIR) muncul gratis: pasukan biasa yang ikut upgrade Pandai Besi, tetapi tanpa populasi, skill, item, dan tidak bisa diperintah. Penjaga yang gugur kembali sendiri tanpa biaya, satu per satu mulai dari yang lebih dulu gugur, masing-masing pt detik, selama kampnya berdiri (lihat stepCamp). Penjaga berkeliling walk[0] sampai walk[1] petak dari tengah kampnya, menyerang siapa pun yang masuk area pemulihannya (restR), dan mengejar paling jauh leash petak dari tengah kamp. Batas jumlahnya max, dan di bawah itu mengikuti kolom camps di HL menurut level Balai (lihat mostK) */
const MW: Record<string, any> = {
    shop: { n: 'Toko Item', g: 150, w: 100, time: 20, lv: 1, max: 1, h: 2.7 },
    camp: { n: 'Kamp Pelatihan', g: 250, w: 120, time: 25, lv: 1, max: 3, h: 2.6, heal: 1, pt: 10, walk: [5, 8], leash: 13 }
  },
  PAIR = ['soldier', 'archer'];
/* kindOf = data pilihan k, dari Menara Jaga maupun Bangunan Serbaguna. resTab = semua yang bisa dikerjakan bangunan jenis t (b.res.k) */
const kindOf = k => TW[k] || MW[k],
  resTab = t => (t === 'tower' ? TW : t === 'multi' ? MW : UPS);
/* upgrade Pandai Besi, untuk pasukan selain mesin dan hero. atk = tambahan serangan (%), def = kerusakan yang diterima berkurang (%); keduanya total dari angka dasar, bukan bertumpuk. g, w, time = biaya dan waktu per jalur, lv = level Balai yang dibutuhkan */
const UP = {
  1: { atk: 7, def: 8, g: 150, w: 75, time: 40, lv: 1 },
  2: { atk: 13, def: 15, g: 400, w: 300, time: 70, lv: 2 },
  3: { atk: 19, def: 20, g: 800, w: 500, time: 100, lv: 3 }
};
/* upgrade Gudang Kayu. Biaya, waktu, dan syaratnya sama dengan Balai di level yang sama. Jalur mesin: ma = tambahan serangan (poin) dan mh = tambahan HP untuk semua mesin (mach) dan Menara Jaga, termasuk yang sudah di-upgrade. Jalur bangunan: bh = tambahan HP semua bangunan, br = bagian serangan unit atau hero yang dipantulkan ke penyerangnya (%). Semuanya total, bukan bertumpuk */
const UW: any = {
  1: { ma: 5, mh: 100, bh: 500, br: 5, g: 385, w: 205, time: 40, lv: 1 },
  2: { ma: 10, mh: 135, bh: 900, br: 7, g: 450, w: 250, time: 60, lv: 2 },
  3: { ma: 15, mh: 180, bh: 1300, br: 10, g: 800, w: 450, time: 90, lv: 3 }
};
/* jalur upgrade: LINE = namanya, UPS = datanya, SHOP = bangunan yang mengerjakannya */
const LINE = { atk: 'Serangan', def: 'Pertahanan', mach: 'Mesin', bld: 'Bangunan' },
  UPS = { atk: UP, def: UP, mach: UW, bld: UW },
  SHOP = { smith: ['atk', 'def'], mill: ['mach', 'bld'] };
/* tingkat Balai Utama. cap = populasi (pasukan dan hero) yang ditampung; men = pekerja paling banyak, mengikuti Balai tertinggi (total, bukan bertumpuk); load = tambahan emas dan loadW = tambahan kayu sekali angkut untuk semua pekerja, chop = lamanya (detik) memotong kayu sampai muatannya penuh, ketiganya mengikuti Balai tertinggi (total, bukan bertumpuk); mult = jumlah maksimal Bangunan Serbaguna dan stock = stok tiap item di Toko Item, juga mengikuti Balai tertinggi; g, w, time = biaya dan waktu untuk naik ke level itu */
const HL: Record<number, any> = {
    1: B.hall,
    2: {
      hp: 5500,
      cap: 16,
      men: 140,
      load: 2,
      loadW: 5,
      chop: 4,
      mult: 3,
      camps: 2,
      stock: 4,
      dmg: 3,
      cd: 1,
      rg: 4,
      area: 0,
      tg: 5,
      sl: 0,
      slT: 0,
      aa: 1,
      shot: 'arrow',
      g: 450,
      w: 250,
      time: 60
    },
    3: {
      hp: 7500,
      cap: 20,
      men: 210,
      load: 5,
      loadW: 10,
      chop: 3,
      mult: 4,
      camps: 3,
      stock: 5,
      dmg: 6,
      cd: 1,
      rg: 4,
      area: 0,
      tg: 5,
      sl: 0,
      slT: 0,
      aa: 1,
      shot: 'arrow',
      g: 800,
      w: 450,
      time: 90
    },
    4: {
      hp: 10000,
      cap: 25,
      men: 280,
      load: 7,
      loadW: 13,
      chop: 2.6,
      mult: 5,
      camps: 3,
      stock: 6,
      dmg: 9,
      cd: 1,
      rg: 4.5,
      area: 0,
      tg: 5,
      sl: 0,
      slT: 0,
      aa: 1,
      shot: 'arrow',
      g: 1500,
      w: 900,
      time: 120
    },
    5: {
      hp: 13000,
      cap: 30,
      men: 350,
      load: 9,
      loadW: 16,
      chop: 2.2,
      mult: 6,
      camps: 3,
      stock: 7,
      dmg: 13,
      cd: 1,
      rg: 5,
      area: 0,
      tg: 5,
      sl: 0,
      slT: 0,
      aa: 1,
      shot: 'arrow',
      g: 2800,
      w: 1700,
      time: 180
    }
  },
  HLH = [0, 4.4, 4.7, 5.4, 6.1, 6.9],
  /* semua level Balai, dan tulisannya untuk kalimat seperti "di Balai level 1 sampai 5" */ TKB = Object.keys(HL).map(Number),
  TKT = `level 1 sampai ${TKB.length}`;
/* tingkat Rumah, level 1 = B.house. Tiap level menampung tune.housePop lagi (lihat homePop). hp = HP di level itu, lv = level Balai yang dibutuhkan, g, w, time = biaya dan waktu untuk naik ke level itu. Naik level sama lamanya dengan membangun Rumah. Serangannya, juga serangan Balai di HL, sama seperti Menara Panah: dmg, cd, rg, area, tg, aa, dan shot artinya sama dengan di TW, tetapi tidak ikut upgrade Mesin. HOP = [jarak dari tengah, tinggi] tempat panahnya keluar */
const HO = {
    2: { hp: 850, dmg: 2, cd: 1, rg: 3, area: 0, tg: 1, sl: 0, slT: 0, aa: 1, shot: 'arrow', g: 100, w: 40, time: 12, lv: 2 },
    3: { hp: 900, dmg: 4, cd: 1, rg: 3, area: 0, tg: 1, sl: 0, slT: 0, aa: 1, shot: 'arrow', g: 150, w: 60, time: 12, lv: 3 }
  },
  HOH = [0, 2, 2.8, 3.4],
  HOP = { house: [0.75, 2], hall: [1.3, 3.3] };
/* LVL = bangunan yang punya level. nextLv = data level berikutnya, kosong kalau sudah tertinggi. gunOf = serangan bangunan b, kosong kalau tidak bisa menyerang. gunR = jarak serangnya dari tengah: sama jauhnya dari dinding untuk bangunan kecil dan besar */
const LVL = { hall: HL, house: HO },
  nextLv = b => LVL[b.type]?.[b.lv + 1],
  gunOf = b => {
    const o = LVL[b.type]?.[b.lv];
    return TW[b.kind] || (o?.dmg ? o : null);
  },
  gunR = (b, w) => w.rg + b.s / 2 - 0.5,
  gunT = o =>
    o?.dmg
      ? `, serangan ${nanti.dec(o.dmg)} tiap ${nanti.dec(o.cd)} detik${o.tg > 1 ? ` ke ${o.tg} musuh sekaligus` : ''} sejauh ${nanti.dec(o.rg)} petak`
      : '',
  homePop = l => nanti.tune.housePop * l;
/* pekerja tidak punya serangan, tugasnya kumpulkan, bangun, perbaiki. lv = level Balai yang dibutuhkan untuk melatih */
/* hp; dmg = sekali serang; cd = jeda serang (detik); rg = jarak (petak); mn = sasaran sedekat ini tidak bisa diserang; area = radius ledakan; bm = serangan ke bangunan dikali ini; aa = bisa kena udara; air = terbang; mv = kecepatan jalan, 1 = normal (PACE petak per detik); r = ukuran badan; slot = item yang bisa dibawa; mach = unit mesin, ikut upgrade Gudang Kayu dan bukan Pandai Besi */
const PACE = 3;

export {
  B,
  HL,
  HLH,
  TKB,
  TKT,
  HO,
  HOH,
  HOP,
  LINE,
  LVL,
  MW,
  PACE,
  PAIR,
  PGH,
  SHOP,
  TW,
  UP,
  UPS,
  UW,
  gunOf,
  gunR,
  gunT,
  hitT,
  homePop,
  kindOf,
  nextLv,
  resTab
};
