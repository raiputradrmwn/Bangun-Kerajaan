/* Tabel data yang bisa diubah, untuk peta uji coba. */
import { kini, nanti } from '../inti/kini';
import { $, fmt } from '../inti/dasar';
import { B, HL, HO, MW, PACE, PGH, TW, UP, UW, hitT, homePop } from '../data/bangunan';
import { MONS, RK, TIER, U, WITH, brood, callBy, dec, lives } from '../data/unit';
import { HERO_LV, HERO_MAX, HX, KIN, KINS, LEND, SKILL, SK_LV, XPR } from '../data/hero';
import { CLS, DROP, ITEM, LOOT, TR, lootSum, odds } from '../data/item';
import { EXTRA_GOLD, MAIN_GOLD, START, TUNE0 } from '../data/aturan';
import { BOT, XPK, tune } from '../inti/kerajaan';
import { CREW, LAIRS, MAPS, clamp } from '../peta/peta';
import { ICON } from '../gambar/adegan';
import { FIXR, RUN } from '../main/unit';
import { army, kin, kv, listing, opens } from '../tempur/hp';
import { priT } from '../tempur/serangan';
import { dps, skv } from '../main/hero';
import { bagRule, everyH, forT, hitsT, itemT, kindT, names, suits, usable } from '../main/item';
import { needT } from '../main/monster';
import { FOLK } from '../main/raid';
import { GIFT, campsAt, hallR } from '../main/bangunan';
import { kindD } from '../main/toko';
import { RELOC } from '../main/pindah';
import { K } from './masukan';
import { ui } from './panel';

/* ===== TABEL DATA: dibaca dari U dan B di atas, bisa diubah langsung ===== */
const modal = () => !$('home').hidden || ['tune', 'data', 'mon', 'how', 'end', 'char', 'bld', 'items', 'set'].some(k => $(k).open),
  SRC = {
    U,
    H: Object.fromEntries(Object.entries(U).filter(a => a[1].hero)),
    X: HX,
    M: Object.fromEntries(MONS.map(t => [t, U[t]])),
    K: KIN,
    I: ITEM,
    J: LOOT,
    G: DROP,
    L: HL,
    O: HO,
    B,
    T: TW,
    V: MW,
    R: UP,
    W: UW
  },
  DATA0 = JSON.parse(JSON.stringify(SRC));
nanti.modal = modal;

const FIELD = {
  U: [
    ['hp', 'HP', 1],
    ['dmg', 'Serangan', 0],
    ['am', 'Serangan ke monster udara dikali (0 = tidak bisa)', 0],
    ['bm', 'Serangan ke bangunan dikali', 0],
    ['heroM', 'Serangan ke hero dikali', 0],
    ['crash', 'Serangan terakhir saat jatuh dikali', 0],
    ['cd', 'Jeda serang (detik)', 0.2],
    ['rg', 'Jarak serang (petak)', 1],
    ['arm', 'Tahanan tiap serangan monster raid', 0],
    ['ref', 'Dipantulkan tiap serangan monster raid', 0],
    ['hpL', 'Tambahan HP tiap level Balai', 0],
    ['dmgL', 'Tambahan serangan tiap level Balai', 0],
    ['armL', 'Tambahan tahanan tiap level Balai', 0],
    ['refL', 'Tambahan pantulan tiap level Balai', 0],
    ['mn', 'Tidak bisa menyerang dalam jarak (petak)', 0],
    ['mv', 'Kecepatan jalan (1 = normal)', 0.1],
    ['mvF', 'Kecepatan saat penuh', 0.1],
    ['hold', 'Kapasitas angkut (pasukan)', 1],
    ['live', 'Sisa HP muatan saat kapal jatuh (%)', 1, 100],
    ['shy', 'Menjauh tiap diserang (petak)', 0],
    ['g', 'Harga emas', 0],
    ['w', 'Harga kayu', 0],
    ['pop', 'Populasi', 0],
    ['max', 'Paling banyak dimiliki', 1],
    ['time', 'Waktu latih (detik)', 1],
    ['lv', 'Syarat level Balai', 1, 3],
    ['slot', 'Item yang bisa dibawa', 0, 3]
  ],
  H: [
    ['hp', 'HP level 1', 1],
    ['hpL', 'Tambahan HP per level', 0],
    ['dmg', 'Serangan level 1', 0],
    ['dmgL', 'Tambahan serangan per level', 0],
    ['am', 'Serangan ke monster udara dikali (0 = tidak bisa)', 0],
    ['cd', 'Jeda serang (detik)', 0.2],
    ['rg', 'Jarak serang (petak)', 1],
    ['mv', 'Kecepatan jalan (1 = normal)', 0.1],
    ['sk', 'Kekuatan skill level 1', 0],
    ['skL', 'Tambahan skill per level', 0],
    ['skR', 'Radius skill (petak)', 0.5],
    ['skC', 'Jeda skill (detik)', 0.5],
    ['skE', 'Skill muncul tiap serangan ke-', 1],
    ['skN', 'Jumlah unit yang disembuhkan', 1],
    ...[1, 2, 3, 4, 5].map(l => ['sk' + l, 'Pemulihan Cahaya Penyembuh level ' + l + ' (HP)', 0]),
    ['bl', 'Peluang Block level 1 (%)', 0, 90],
    ['blL', 'Tambahan Block per level (%)', 0],
    ['pr', 'Kerusakan yang ditahan Perisai Tabib level 1', 0],
    ['prL', 'Tambahan yang ditahan Perisai Tabib per level', 0],
    ['prC', 'Peluang Perisai Tabib level 1 (%)', 0, 100],
    ['prCL', 'Tambahan peluang Perisai Tabib per level (%)', 0],
    ['prR', 'Radius Perisai Tabib (petak)', 0.5],
    ['prT', 'Lama Perisai Tabib (detik)', 0.1],
    ['qk', 'Peluang Tembakan Cepat level 1 (%)', 0, 100],
    ['qkL', 'Tambahan Tembakan Cepat per level (%)', 0],
    ['qkC', 'Jeda serang saat Tembakan Cepat (detik)', 0.2],
    ['qkT', 'Lama Tembakan Cepat (detik)', 0.1],
    ...[1, 2, 3, 4, 5].map(l => ['zd' + l, 'Kerusakan Sambaran Petir level ' + l, 0]),
    ['ck', 'Peluang Sambaran Petir level 1 (%)', 0, 100],
    ['ckL', 'Tambahan peluang Sambaran Petir per level (%)', 0],
    ['pk', 'Peluang Daya Sihir level 1 (%)', 0, 100],
    ['pkL', 'Tambahan peluang Daya Sihir per level (%)', 0],
    ['pw', 'Kenaikan serangan dan peluang petir dari Daya Sihir level 1 (%)', 0],
    ['pwL', 'Tambahan kenaikan Daya Sihir per level (%)', 0],
    ['pwT', 'Lama Daya Sihir level 1 (detik)', 0.1],
    ['pwTL', 'Tambahan lama Daya Sihir per level (detik)', 0],
    ['pop', 'Populasi', 0],
    ['g', 'Harga emas level 1', 0],
    ['gL', 'Tambahan emas per level', 0],
    ['w', 'Harga kayu', 0],
    ['time', 'Waktu level 1 (detik)', 1],
    ['timeL', 'Tambahan waktu per level (detik)', 0]
  ],
  X: [
    ['xp', 'XP total yang dibutuhkan', 1],
    ['slot', 'Item yang bisa dibawa', 0, 6]
  ],
  M: [
    ['hp', 'HP', 1],
    ['dmg', 'Serangan', 0],
    ['cd', 'Jeda serang (detik)', 0.2],
    ['rg', 'Jarak serang (petak)', 1],
    ['area', 'Radius serangan area (petak)', 0],
    ['bm', 'Serangan ke bangunan dikali', 0],
    ['crH', 'Pukulan Retakan: mulai di HP (0 = tidak ada)', 0],
    ['crS', 'Pukulan Retakan: lagi tiap HP berkurang', 1],
    ['crM', 'Pukulan Retakan: pukulannya dikali', 0],
    ['crR', 'Pukulan Retakan: radius retakan (petak)', 0.2],
    ['crT', 'Pukulan Retakan: lama retakan (detik)', 0],
    ['crC', 'Pukulan Retakan: retakan kena tiap (detik)', 0.2],
    ['cryN', 'Tangisan Raja Goblin: yang dipanggil dari tiap jenis (ekor, 0 = tidak ada)', 0, 5],
    ['cryP', 'Tangisan Raja Goblin: kekuatannya dibanding aslinya (%)', 1, 100],
    ['raH', 'Kemarahan Jendral: aktif di HP ini atau saat pengawalnya kalah (0 = tidak ada)', 0],
    ['raR', 'Kemarahan Jendral: jangkauan aura (petak)', 0],
    ['aPow', 'Kemarahan Jendral: tambahan serangan', 0],
    ['aArm', 'Kemarahan Jendral: kerusakan yang ditahan', 0],
    ['axH', 'Hantaman Kampak Orc: mulai aktif di HP (0 = tidak ada)', 0],
    ['axS', 'Hantaman Kampak Orc: aktif lagi tiap HP berkurang', 1],
    ['axD', 'Hantaman Kampak Orc: kerusakan hantaman kedua', 0],
    ['baS', 'Bola Api atau Semburan Api: tiap HP berkurang (0 = tidak ada)', 0],
    ['baD', 'Bola Api atau Semburan Api: kerusakan', 0],
    ['baR', 'Bola Api atau Semburan Api: radius (petak)', 0],
    ['swH', 'Gesitan: mulai aktif di HP (0 = tidak ada)', 0],
    ['swC', 'Gesitan: jeda serang (detik)', 0.2],
    ['rmS', 'Serudukan: tiap HP berkurang (0 = tidak ada)', 0],
    ['rmD', 'Serudukan: kerusakan', 0],
    ['hwH', 'Hawa Panas: mulai aktif di HP (0 = tidak ada)', 0],
    ['hwS', 'Hawa Panas: aktif lagi tiap HP berkurang', 1],
    ['hwD', 'Hawa Panas: kerusakan tiap detik', 0],
    ['hwR', 'Hawa Panas: radius (petak)', 0, 40],
    ['hwT', 'Hawa Panas: lamanya (detik)', 0, 60],
    ['hdH', 'Kulit Kuat atau Kulit Naga: mulai aktif di HP (0 = tidak ada)', 0],
    ['hdA', 'Kulit Kuat atau Kulit Naga: ditahan dari tiap serangan', 0],
    ['clH', 'Memanggil bantuan di HP (0 = tidak ada)', 0],
    ['clN', 'Jumlah bantuan yang dipanggil', 0, 6],
    ['mv', 'Kecepatan jalan (1 = normal)', 0.1],
    ['see', 'Agresif dalam (petak, 0 = hanya membalas)', 0],
    ['pack', 'Isi satu sarang (ekor)', 1, 8],
    ['packX', 'Isi satu sarang paling banyak (ekor)', 1, 8],
    ['xp', 'XP per ekor', 0],
    ['back', 'Sarang terisi lagi setelah (detik, 0 = tidak; penjaga tambang tidak pernah)', 0]
  ],
  K: [],
  I: [
    ['hp', 'Tambahan HP maksimum', 0],
    ['vamp', 'HP pulih tiap serangan dasar', 0],
    ['pow', 'Tambahan serangan', 0],
    ['powL', 'Tambahan serangan tiap level hero (sampai level 5)', 0],
    ['arm', 'Kerusakan yang ditahan dari tiap serangan', 0],
    ['asp', 'Jeda serangan berkurang (detik)', 0],
    ['run', 'Tambahan kecepatan jalan', 0],
    ['far', 'Tambahan jarak serangan (petak)', 0],
    ['eva', 'Peluang menghindar, khusus Pemburu (%)', 0, 100],
    ['amp', 'Skill hero lebih kuat tiap level hero, sampai level 5 (%)', 0],
    ['mul', 'Nilainya dikali, untuk pembawa yang cocok', 1],
    ['xarm', 'Tambahan tahanan, khusus Kesatria', 0],
    ['aura', 'Jangkauan aura (petak)', 0],
    ['aPow', 'Tambahan serangan dalam aura', 0],
    ['aArm', 'Kerusakan yang ditahan dalam aura', 0],
    ['cdr', 'Jeda pemulihan berkurang (detik)', 0],
    ['plus', 'Tambahan unit yang disembuhkan, khusus pembawa yang cocok', 0],
    ['dur', 'Tambahan lama Daya Sihir dan Perisai Tabib (detik)', 0],
    ['g', 'Harga di Toko Item (emas)', 0]
  ],
  J: [
    ...Object.entries(TR).map(([t, o]) => [t, `Item ${o.n} (%)`, 0, 100]),
    ['x2', 'Peluang jatuh 2 item (%)', 0, 100],
    ['x3', 'Peluang jatuh 3 item (%)', 0, 100],
    ['sure', 'Pasti jatuh (1 = ya, 0 = tidak)', 0, 1]
  ],
  G: [
    ['d1', 'Peluang 1 item jatuh (%)', 0, 100],
    ['d2', 'Peluang 2 item jatuh (%)', 0, 100],
    ['d3', 'Peluang 3 item jatuh (%)', 0, 100]
  ],
  L: [
    ['hp', 'HP', 1],
    ['men', 'Pekerja paling banyak', 1],
    ['cap', 'Menampung populasi', 0],
    ['load', 'Tambahan emas sekali angkut', 0],
    ['loadW', 'Tambahan kayu sekali angkut', 0],
    ['chop', 'Lama memotong kayu sekali angkut (detik)', 0.5],
    ['mult', 'Bangunan Serbaguna paling banyak', 0],
    ['camps', 'Kamp Pelatihan paling banyak', 0],
    ['stock', 'Stok tiap item di Toko Item', 0],
    ['dmg', 'Serangan', 0],
    ['cd', 'Jeda serang (detik)', 0.2],
    ['rg', 'Jarak serang (petak)', 1],
    ['tg', 'Jumlah sasaran sekaligus', 1, 8],
    ['g', 'Harga emas', 0],
    ['w', 'Harga kayu', 0],
    ['time', 'Waktu (detik)', 1]
  ],
  O: [
    ['hp', 'HP', 1],
    ['dmg', 'Serangan', 0],
    ['cd', 'Jeda serang (detik)', 0.2],
    ['rg', 'Jarak serang (petak)', 1],
    ['g', 'Harga emas', 0],
    ['w', 'Harga kayu', 0],
    ['time', 'Waktu (detik)', 1],
    ['lv', 'Syarat level Balai', 1, 3]
  ],
  B: [
    ['hp', 'HP', 1],
    ['g', 'Harga emas', 0],
    ['w', 'Harga kayu', 0],
    ['time', 'Waktu bangun (detik)', 1],
    ['max', 'Jumlah maksimum', 1]
  ],
  T: [
    ['dmg', 'Serangan', 0],
    ['cd', 'Jeda serang (detik)', 0.2],
    ['rg', 'Jarak serang (petak)', 1],
    ['area', 'Radius ledakan (petak, 0 = tidak meledak)', 0],
    ['tg', 'Jumlah sasaran sekaligus', 1, 8],
    ['sl', 'Sasaran melambat (%)', 0, 90],
    ['slT', 'Lama melambat (detik)', 0],
    ['aa', 'Kena sasaran udara (1 = ya, 0 = tidak)', 0, 1],
    ['g', 'Harga emas', 0],
    ['w', 'Harga kayu', 0],
    ['time', 'Waktu pengerjaan (detik)', 1],
    ['lv', 'Syarat level Balai', 1, 3]
  ],
  V: [
    ['g', 'Harga emas', 0],
    ['w', 'Harga kayu', 0],
    ['time', 'Waktu pengerjaan (detik)', 1],
    ['max', 'Jumlah maksimum', 1],
    ['pt', 'Penjaga yang gugur kembali setelah (detik)', 1]
  ],
  R: [
    ['atk', 'Serangan pasukan naik (%)', 0],
    ['def', 'Kerusakan yang diterima berkurang (%)', 0, 90],
    ['g', 'Harga emas', 0],
    ['w', 'Harga kayu', 0],
    ['time', 'Waktu pengerjaan (detik)', 1],
    ['lv', 'Syarat level Balai', 1, 3]
  ],
  W: [
    ['ma', 'Serangan mesin naik (poin)', 0],
    ['mh', 'HP mesin naik', 0],
    ['bh', 'HP bangunan naik', 0],
    ['br', 'Serangan yang dipantulkan bangunan (%)', 0, 100],
    ['g', 'Harga emas', 0],
    ['w', 'Harga kayu', 0],
    ['time', 'Waktu pengerjaan (detik)', 1],
    ['lv', 'Syarat level Balai', 1, 3]
  ]
};
const num = n => n.toLocaleString('id-ID', { maximumFractionDigits: 1 }),
  isWS = (o, t, k) => o === 'U' && t === 'worker' && k === 'mv',
  gv = (o, t, k) => (isWS(o, t, k) ? Math.round((tune.speed / PACE) * 100) / 100 : SRC[o][t][k]),
  g0 = (o, t, k) => (isWS(o, t, k) ? TUNE0.speed / PACE : DATA0[o][t][k]);
nanti.num = num;

/* Balai Utama punya tabel sendiri (L), jadi tidak diulang di tabel bangunan. Sel tanpa angka (misalnya serangan pekerja) ditampilkan "–" */
const cols = o => Object.keys(SRC[o]).filter(t => (o !== 'B' || t !== 'hall') && (o !== 'U' || (!U[t].hero && !U[t].rk))),
  own = (o, t, k) => k in DATA0[o][t],
  colN = (o, t) =>
    o === 'L'
      ? 'Balai level ' + t
      : o === 'O'
        ? 'Rumah level ' + t
        : o === 'R'
          ? 'Pandai Besi tingkat ' + t
          : o === 'W'
            ? 'Gudang Kayu tingkat ' + t
            : o === 'X'
              ? 'Hero level ' + t
              : o === 'K'
                ? U[t].n
                : o === 'M'
                  ? `${U[t].n}, rank ${U[t].rk}`
                  : o === 'J'
                    ? 'Rank ' + t
                    : o === 'G'
                      ? `Membawa ${t} item${DROP[+t + 1] ? '' : ' atau lebih'}`
                      : SRC[o][t].n,
  colI = (o, t) =>
    o === 'L'
      ? t === '1'
        ? 'hall'
        : 'hall' + t
      : o === 'O'
        ? 'house' + t
        : o === 'R'
          ? 'smith'
          : o === 'W'
            ? 'mill'
            : o === 'X'
              ? 'altar'
              : o === 'J'
                ? MONS.find(k => U[k].rk === t)
                : o === 'G'
                  ? ['fang', 'crystal', 'plate'][t - 1]
                  : t;
const diff = () => {
  const d = [];
  for (const o in FIELD)
    for (const t of cols(o))
      for (const [k] of FIELD[o]) if (own(o, t, k) && SRC[o][t][k] !== DATA0[o][t][k]) d.push([o, t, k, SRC[o][t][k]]);
  return d;
};
const useData = (d?) => {
  for (const o in FIELD) for (const t of cols(o)) for (const [k] of FIELD[o]) if (own(o, t, k)) SRC[o][t][k] = DATA0[o][t][k];
  for (const [o, t, k, v] of d || []) if (SRC[o]?.[t] && k in SRC[o][t] && Number.isFinite(v)) SRC[o][t][k] = v;
};
const eco = () => [
  [
    'Peta',
    `${MAPS[kini.MAPK].n}, ${kini.N} x ${kini.N} petak` +
      (MAPS[kini.MAPK].spawns.length > 1 ? `, titik mulai ${kini.SLOT + 1} dari ${MAPS[kini.MAPK].spawns.length}` : '')
  ],
  ['Kecepatan jalan normal (1)', PACE + ' petak per detik'],
  ['Modal awal', `${START.gold} emas, ${START.wood} kayu, ${CREW.length} pekerja menunggu perintah`],
  ['Tambang di spot utama', fmt(MAIN_GOLD) + ' emas'],
  ['Tambang lain', fmt(EXTRA_GOLD) + ' emas'],
  ['Emas per angkut, Balai level 1 sampai 3', [1, 2, 3].map(l => tune.goldLoad + HL[l].load).join(', ')],
  ['Letak Balai Utama', `${tune.hallGap} sampai ${hallR()} petak dari tepi tambang yang masih berisi emas`],
  [
    U.airship.n,
    `Maksimal ${U.airship.max}, termasuk yang sedang dibuat${U.airship.pop ? '' : ', dan tidak memakan populasi'}. Bisa dibuat lagi kalau hancur. Satu gratis saat Balai pertama kali mencapai level ${GIFT.lv}, hanya sekali dan tidak untuk bot`
  ],
  [
    'Menara Jaga',
    `Maksimal ${tune.maxT}. Awalnya tidak bisa menyerang, lalu tiap menara memilih satu dari ${Object.keys(TW).length} upgrade`
  ],
  ...['smith', 'mill'].map(t => [B[t].n, `Maksimal ${B[t].max}, termasuk yang sedang dibangun. Bisa dibangun lagi kalau ada yang hancur`]),
  [
    B.multi.n,
    `Paling banyak ${nanti.seqT(HL, 'mult')} di Balai level 1, 2, 3. Dari jumlah itu ${MW.shop.n} paling banyak ${MW.shop.max} dan ${MW.camp.n} paling banyak ${listing([1, 2, 3].map(l => '' + campsAt(l)))}. Bot tidak membangunnya`
  ],
  [
    'Penjaga ' + MW.camp.n,
    `Berkeliling ${MW.camp.walk.join(' sampai ')} petak dari kampnya, menyerang siapa pun yang masuk ${dec(tune.restR)} petak, dan mengejar paling jauh ${MW.camp.leash} petak dari kampnya. Yang gugur kembali sendiri tanpa biaya, satu per satu, masing-masing ${MW.camp.pt} detik`
  ],
  [
    'Pemulihan di ' + MW.camp.n,
    `${dec(tune.restP)}% HP per detik untuk hero dan pasukan dalam ${dec(tune.restR)} petak setelah ${dec(tune.restT)} detik tidak diserang, termasuk penjaganya. Tidak untuk mesin dan kapal`
  ],
  [
    U.folk.n,
    `Wujud semua pekerja sejak raid monster datang sampai monsternya habis atau pergi: ${U.folk.hp} HP, serangan ${dec(U.folk.dmg)}, menahan ${dec(U.folk.arm)} dan memantulkan ${dec(U.folk.ref)} dari tiap serangan monster raid di Balai level 1. Tiap level Balai berikutnya menambah ${U.folk.hpL} HP, ${dec(U.folk.dmgL)} serangan, ${dec(U.folk.armL)} tahanan, dan ${dec(U.folk.refL)} pantulan. Berkumpul di Balai, lalu menyerang monster raid yang sudah ${FOLK.near} petak dari bangunan. Sesudahnya memperbaiki bangunan yang rusak dalam ${FIXR} petak, lalu kembali ke pekerjaan sebelumnya`
  ],
  [
    'Jarak minimum antar bangunan',
    `Antar bangunan ${tune.gapB} petak${tune.gapH === tune.gapB ? ', termasuk antar Rumah' : `, antar Rumah ${tune.gapH ? tune.gapH + ' petak' : 'boleh menempel'}`}. Antar Menara Jaga ${tune.gapT} petak. Ke Balai Utama ${tune.gapHall} petak, kecuali Menara Jaga ${tune.gapTB ? tune.gapTB + ' petak' : 'yang boleh menempel'}. ${B.wall.n} dan ${B.gate.n} boleh menempel ke apa saja`
  ],
  [
    `${B.wall.n} dan ${B.gate.n}`,
    `Paling banyak ${B.wall.max} petak ${B.wall.n} dan ${B.gate.max} ${B.gate.n}. Tidak memperluas area membangun, tidak dihitung saat menentukan kalah, dan mendapat ${Math.round(PGH * 100)}% dari tambahan HP upgrade Bangunan. Bot Normal dan Sulit juga membangunnya`
  ],
  [
    B.altar.n,
    'Paling banyak satu, karena semua hero dipanggil dari Altar yang sama. Tidak ada di Bertahan Malam, termasuk untuk bot: hero lain dibebaskan dari tawanan'
  ],
  [
    'Area membangun',
    `Sampai ${tune.areaB} petak dari tepi Balai dan ${tune.areaX} petak dari tepi bangunan lain yang sudah jadi, jadi areanya meluas seiring kotamu. ${listing(
      Object.values(B)
        .filter(b => b.any)
        .map(b => b.n)
    )} boleh dibangun di luar area, asal di dekat tambang`
  ],
  [
    'Menyerang musuh',
    `Semua unit, hero, mesin, kapal, dan menara yang punya serangan bisa menyerang unit, hero, kapal, dan bangunan musuh. ${tune.see ? `Pasukan yang diam langsung menyerang musuh dalam ${tune.see} petak, mendahulukan yang bisa menyerang, lalu kembali ke tempatnya` : 'Pasukan yang diam hanya membalas kalau diserang'}. ${U.mortar.n} dan ${U.ballista.n} mendahulukan ${priT('mortar')}, sedangkan ${U.warship.n} mendahulukan ${priT('warship')}, yang ada dalam jarak serangannya. ${U.bomber.n} mendahulukan ${priT('bomber')} yang terlihat olehnya. Semuanya berlaku kecuali kalau sasarannya kamu tunjuk sendiri`
  ],
  [
    'Pekerja diserang',
    `Lari ${RUN.lo} sampai ${RUN.hi} petak tiap serangan, lalu melanjutkan pekerjaannya setelah ${RUN.wait} detik tidak diserang. Perintah jalan darimu tidak terganggu`
  ],
  [
    'Mengikuti hero',
    'Pasukan, mesin, kapal, dan hero bisa disuruh mengikuti hero 1 atau 2: ikut berjalan, menyerang target yang sama, dan ikut mundur. Target hero selalu didahulukan, baik unit, monster, maupun bangunan. Yang tidak bisa mengenainya menyerang musuh lain di dekat target itu. Pekerja tidak bisa. Tombol Semua ikut tidak mengajak Kapal Udara. Berlaku sampai ada perintah lain. Kalau heronya gugur, pengikutnya menunggu di tempat lalu menyusul setelah ia bangkit'
  ],
  ['Kayu per angkut, Balai level 1 sampai 3', [1, 2, 3].map(l => tune.woodLoad + HL[l].loadW).join(', ')],
  ['Lama memotong kayu per angkut, Balai level 1 sampai 3', [1, 2, 3].map(l => dec(HL[l].chop)).join(', ') + ' detik'],
  ['Isi kayu per pohon', tune.treeWood],
  ['Batas pekerja', `${[1, 2, 3].map(l => HL[l].men).join(', ')} di Balai level 1, 2, 3. Dihitung sendiri, tidak memakan populasi`],
  [
    'Batas populasi',
    `Untuk pasukan dan hero. Pemain ${tune.maxPop}, bot Sulit ${tune.botPop}, Normal ${Math.floor(tune.botPop * BOT[2].pop + 1e-6)}, Mudah ${Math.floor(tune.botPop * BOT[1].pop + 1e-6)} (Rumah +${tune.housePop} tiap levelnya, Balai sesuai level)`
  ],
  ['Perbaikan oleh pekerja', `Bangunan, mesin, dan kapal. ${tune.repHp} HP per detik, tiap pekerja tambahan +50%`],
  ['Biaya perbaikan dari 0 sampai penuh', `${tune.repCost}% dari harganya`],
  [
    'Memindahkan bangunan',
    `${listing(RELOC.map(t => B[t].n))} yang sudah selesai dibangun. Biayanya ${tune.movG}% dari harga bangun dan lamanya ${tune.movT}% dari waktu bangun, berapa pun levelnya`
  ],
  [
    'Hero',
    `Maksimal ${HERO_MAX} dan tidak bisa diganti, level tertinggi ${HERO_LV}. Hero pertama gratis dan langsung datang, tetapi tetap memakan populasi`
  ],
  [
    'Hero gugur',
    'Di Bertahan Malam kembali saat fajar. Di mode lain dibangkitkan di Altar dengan level dan XP yang sama, serta item yang tidak jatuh. Selama gugur tidak memakan populasi'
  ],
  [
    'Level hero',
    `Bisa naik sejak heronya dipanggil, tanpa syarat level Balai. Skill bawaannya aktif sejak level 1 dan menguat sampai level ${SK_LV}. Level ${SK_LV + 1} sampai ${HERO_LV} hanya menambah HP dan serangan, dan level ${HERO_LV} membuka slot item ke-${HX[HERO_LV].slot}`
  ],
  [
    'XP hero',
    `Dari berburu monster, ${XPK.unit}% harga unit pihak lain, dan ${XPK.hero}% total XP hero pihak lain. Dibagi rata ke hero dalam ${XPR} petak`
  ],
  [
    'Monster',
    `${LAIRS.length} sarang, rank F sampai SS+. ${listing(MONS.filter(t => U[t].pack && !U[t].back).map(t => U[t].n)) || 'Tidak ada yang'} hanya muncul sekali`
  ],
  ['Penjaga tambang', 'Tidak muncul lagi setelah dikalahkan']
];
/* penjelasan skill hero yang dibawa pasukan jenis t, penuh atau dipangkas (cut) */
const lendTx = (t, cut?) => {
  const K = kin(t, cut);
  return SKILL[K.t][K.i][1](kv(K, K.i), K.h, 1);
};
/* baris hitungan, diperbarui tanpa menggambar ulang tabel supaya kursor tidak lompat saat mengisi */
/* isi sarang monster t dalam kata-kata, dan sarang lain yang ia dampingi */
/* jumlah sarang yang dipimpin t, atau yang didampinginya kalau ia tidak punya sarang sendiri */
/* keterangan item yang dijatuhkan monster d. dev = dengan peluangnya */
const lootT = (d, dev?) => {
  if (d.nil) return 'Tidak menjatuhkan item.';
  const o = LOOT[d.rk],
    l = Object.keys(TR).filter(t => o[t] > 0),
    n = o.x3 > 0 ? 3 : o.x2 > 0 ? 2 : 1,
    or = a => new Intl.ListFormat('id', { type: 'disjunction' }).format(a);
  if (!l.length) return 'Tidak menjatuhkan item.';
  if (dev)
    return `Item: ${l.map(t => `${TR[t].n} ${num(o[t])}%`).join(', ')}.${
      o.sure
        ? ` Pasti jatuh 1${
            n > 1
              ? `, peluang ${[
                  [2, o.x2],
                  [3, o.x3]
                ]
                  .filter(a => a[1] > 0)
                  .map(([k, p]) => `${k} item ${num(p)}%`)
                  .join(' dan ')}`
              : ''
          }.`
        : ` Tidak jatuh ${num(Math.max(0, 100 - lootSum(o)))}%.`
    }`;
  return `${o.sure ? 'Pasti' : 'Kadang'} menjatuhkan item ${or(l.map(t => TR[t].n))}${n > 1 ? `, paling banyak ${n} item` : ''}.`;
};
nanti.lootT = lootT;

const homes = t => LAIRS.filter(l => (U[t].pack ? l[0] === t : lives(t, l[0]))).length;
const spanT = (s, up?) => (s < 60 ? Math.ceil(s) + ' detik' : (up ? Math.ceil(s / 60) : num(Math.round(s / 6) / 10)) + ' menit');
/* kapan sarang t muncul lagi di peta ini, dalam kata-kata */
const backT = t => {
  const l = LAIRS.filter(l => l[0] === t),
    g = l.filter(l => l[3] != null).length;
  return !U[t].back || (l.length && g === l.length)
    ? 'Tidak muncul lagi setelah kalah' + (g ? ', karena semuanya penjaga tambang' : '')
    : `Muncul lagi ${spanT(U[t].back)} setelah kalah${g ? ', kecuali yang menjaga tambang' : ''}`;
};
const homeT = t => {
  const o = U[t],
    a = [],
    by = callBy(t);
  if (by) return `Dipanggil ${U[by].n} saat HP-nya sampai ${fmt(U[by].clH)}`;
  if (o.pack)
    a.push(
      listing([
        `${o.pack}${o.packX > o.pack ? ' sampai ' + o.packX : ''} ${o.n}`,
        ...Object.entries(WITH[t] || {}).map(([k, c]) => `${c} ${U[k].n}`)
      ])
    );
  const h = MONS.filter(b => b !== t && lives(t, b)).map(b => U[b].n);
  if (h.length) a.push(`${a.length ? 'ikut juga' : 'Ikut'} di sarang ${listing(h)}`);
  return a.join('; ');
};
const EX = {
  U: [
    ['Kerusakan per detik', t => (U[t].dmg == null ? '–' : num(U[t].dmg / U[t].cd))],
    ['Unit udara', t => (U[t].air ? 'ya' : 'tidak')],
    ['Kena sasaran udara', t => (U[t].aa ? 'ya' : U[t].am ? 'hanya monster' : 'tidak')],
    ['Ledakan area', t => (U[t].area ? num(U[t].area) + ' petak' : 'tidak')],
    ['Memperbaiki bangunan, mesin, dan kapal', t => (t === 'worker' ? 'ya' : 'tidak')],
    ['Ikut upgrade', t => (U[t].mach ? B.mill.n : army(t) ? B.smith.n : '–')]
  ],
  H: [
    ['Jenis', t => U[t].hero],
    ['Kena sasaran udara', t => (U[t].aa ? 'ya' : U[t].am ? 'hanya monster' : 'tidak')],
    ['HP level ' + HERO_LV, t => fmt(U[t].hp + U[t].hpL * (HERO_LV - 1))],
    ['Kerusakan per detik level 1, dengan skill', t => num(dps(t, 1))],
    ['Kerusakan per detik level ' + HERO_LV + ', dengan skill', t => num(dps(t, HERO_LV))],
    ['Skill', t => SKILL[t].map(s => s[0]).join(', ')],
    ['Skill level 1', t => SKILL[t].map((s, i) => s[1](skv(t, 1, i), U[t], 1)).join(' ')],
    [
      'Skill level ' + SK_LV + ' ke atas',
      t => SKILL[t].map((s, i) => (SKILL[t].length > 1 ? s[0] + ' ' : '') + s[2](skv(t, SK_LV, i), U[t], SK_LV)).join('; ')
    ],
    [
      'Dibangkitkan di level ' + HERO_LV,
      t => `${fmt(U[t].g + U[t].gL * (HERO_LV - 1))} emas, ${U[t].time + U[t].timeL * (HERO_LV - 1)} detik`
    ]
  ],
  X: [],
  M: [
    ['Kelas', t => TIER[RK[U[t].rk].t][0]],
    ['Kerusakan per detik ke satu sasaran', t => num(U[t].dmg / U[t].cd)],
    ['Terbang', t => (U[t].air ? 'ya' : 'tidak')],
    ['Kena sasaran udara', t => (U[t].aa ? 'ya' : 'tidak')],
    ['Jumlah sarang', homes],
    ['Isi satu sarang', homeT],
    [
      'XP satu sarang',
      t => {
        if (!U[t].pack) return '–';
        const c =
            U[t].cry?.reduce((a, k) => a + Math.round((U[k].xp * U[t].cryP) / 100) * U[t].cryN, 0) ||
            (U[t].clH ? U[U[t].clT].xp * U[t].clN : 0),
          q = (n?) => brood(t, n).reduce((a, k) => a + U[k].xp, c),
          a = q(U[t].pack),
          b = q();
        return fmt(a) + (b > a ? ' sampai ' + fmt(b) : '');
      }
    ],
    ['Pasukan untuk satu sarang, tanpa hero dan upgrade', t => (U[t].pack ? needT(t) : '–')]
  ],
  K: [
    ['Hero pasangannya', t => U[KIN[t]].n],
    ['Skill yang dibawa', t => SKILL[KIN[t]][KINS[t]][0]],
    ['Kalau hero itu terpilih', t => lendTx(t)],
    ['Dipangkas, kalau hanya ada hero lain', t => lendTx(t, true)]
  ],
  I: [
    ['Tier', t => TR[ITEM[t].tr].n],
    ['Kelas', t => CLS[ITEM[t].cls]],
    [
      'Bisa dibawa',
      t =>
        everyH(t)
          ? 'Hanya hero'
          : ITEM[t].hero
            ? 'Hanya ' + names(ITEM[t].only)
            : ITEM[t].only
              ? names(ITEM[t].only.filter(k => U[k].hero)) + ', dan semua pasukan'
              : 'Semua hero dan pasukan'
    ],
    ['Berefek untuk', t => hitsT(t)],
    ['Pembawa yang cocok', t => (ITEM[t].fit || ITEM[t].hero ? forT(t, ITEM[t].fit) : '–')],
    [
      'Otomatis berpindah ke',
      t => {
        const l = Object.keys(U).filter(k => suits(t, k));
        return l.length ? names(l) : '–';
      }
    ],
    ['Efek', t => itemT(t)]
  ],
  J: [
    [
      'Tidak ada yang jatuh',
      t => {
        const o = LOOT[t],
          n = lootSum(o);
        return num(o.sure && n ? 0 : Math.max(0, 100 - n)) + '%';
      }
    ],
    [
      'Rata-rata item yang jatuh',
      t => {
        const o = LOOT[t],
          n = lootSum(o),
          b = Math.min(o.x3, 100);
        return ((n ? (o.sure ? 1 : Math.min(1, n / 100)) : 0) * (1 + Math.min(o.x2, 100 - b) / 100 + (2 * b) / 100)).toLocaleString(
          'id-ID',
          { maximumFractionDigits: 2 }
        );
      }
    ]
  ],
  G: [
    ['Tidak ada yang jatuh', t => num(odds(+t)[0]) + '%'],
    ['Minimal 1 item jatuh', t => num(100 - odds(+t)[0]) + '%'],
    [
      'Rata-rata item yang jatuh',
      t =>
        odds(+t)
          .reduce((a, p, i) => a + (p * i) / 100, 0)
          .toLocaleString('id-ID', { maximumFractionDigits: 2 })
    ]
  ],
  L: [['Membuka unit', t => opens(+t) || '–']],
  O: [['Menampung populasi', t => homePop(+t)]],
  B: [['Ikut upgrade Gudang Kayu', t => (B[t].mach ? 'Bangunan dan mesin' : 'Bangunan')]],
  T: [
    ['Kerusakan per detik ke satu sasaran', t => num(TW[t].dmg / TW[t].cd)],
    ['Cara menyerang', hitT]
  ],
  V: [['Fungsi', t => kindD(t)]],
  R: [],
  W: []
};
const calc = () => {
  for (const o in EX)
    EX[o].forEach(([, f], i) => {
      for (const t of cols(o)) $(`x-${o}-${i}-${t}`).textContent = f(t);
    });
  simFill();
};
/* tabel simulasi untuk hero simT, dihitung ulang tiap angka berubah */
/* simT = hero yang disimulasikan, atau pilihan Menara Jaga di TW. simB = item yang dipasang di simulasi, dengan aturan clashAt, dipakai mulai dari yang pertama sebanyak slot di level itu */
kini.simT = 'knight';
kini.simB = [];
const simMax = () => Math.max(...Object.values(HX).map(h => h.slot)),
  simBag = () => {
    const tw = kini.simT in TW;
    $('s-bag').innerHTML = tw
      ? ''
      : Object.keys(ITEM)
          .filter(t => usable(t, kini.simT))
          .map(
            t =>
              `<button class="ld" data-i="${t}" aria-pressed="${kini.simB.includes(t)}" title="Tier ${TR[ITEM[t].tr].n}. ${kindT(t)}. ${itemT(t, kini.simT)}"><img src="${ICON[t]}" alt="">${ITEM[t].n}</button>`
          )
          .join('') + '<button data-i="">Tanpa item</button>';
    $('s-bt').textContent = tw
      ? 'Tingkat di sini adalah upgrade Mesin dan Bangunan di Gudang Kayu sekaligus.'
      : !kini.simB.length
        ? `Tanpa item. Klik item untuk memasangnya: ${bagRule}.`
        : `Terpasang berurutan: ${kini.simB.map(t => ITEM[t].n).join(', ')}. Tiap level memakai yang paling depan sebanyak slotnya.`;
  };
const simSheet = () => {
  const L = a => Array.from({ length: a }, (_, i) => i + 1),
    tw = kini.simT in TW;
  simBag();
  $('s-pick').innerHTML = [...cols('H'), ...Object.keys(TW)]
    .map(t => `<button data-s="${t}" aria-pressed="${t === kini.simT}">${(U[t] || TW[t]).n}</button>`)
    .join('');
  $('t-S').innerHTML = `<thead><tr><th></th>${L(8)
    .map(n => `<th>${n} Prajurit</th>`)
    .join('')}</tr></thead><tbody>${(tw ? [0, 1, 2, 3] : L(HERO_LV))
    .map(
      l =>
        `<tr><th>${tw ? (l ? 'Tingkat ' + l : 'Tanpa upgrade') : 'Level ' + l}</th>${L(8)
          .map(n => `<td><button data-d="${l}-${n}"></button></td>`)
          .join('')}</tr>`
    )
    .join('')}</tbody>`;
};
const simFill = () => {
  for (const b of $('t-S').querySelectorAll('button')) {
    const { p, h, s } = nanti.simOf(kini.simT, ...b.dataset.d.split('-').map(Number));
    b.className = p >= 0.95 ? 'w' : p > 0.05 ? 'm' : '';
    b.innerHTML =
      p >= 0.95
        ? `<b>Menang</b>sisa ${Math.round(h * 100) || '&lt;1'}% HP`
        : p > 0.05
          ? `<b>Kadang</b>menang ${Math.round(p * 100)}%`
          : `<b>Kalah</b>sisa ${num(s)} musuh`;
  }
};
const sheet = () => {
  for (const o in FIELD) {
    const T0 = cols(o);
    $('t-' + o).innerHTML =
      `<thead><tr><th></th>${T0.map(t => `<th><img src="${ICON[colI(o, t)]}" alt="">${colN(o, t)}</th>`).join('')}</tr></thead><tbody>${FIELD[o].map(([k, n, m]) => `<tr><th>${n}</th>${T0.map(t => (gv(o, t, k) == null ? '<td>–</td>' : `<td><input type="number" id="d-${o}-${t}-${k}" min="${m}" step="any" value="${gv(o, t, k)}" class="${gv(o, t, k) !== g0(o, t, k) ? 'ch' : ''}" aria-label="${n} ${colN(o, t)}"></td>`)).join('')}</tr>`).join('')}${EX[o].map(([n], i) => `<tr><th>${n}</th>${T0.map(t => `<td id="x-${o}-${i}-${t}"></td>`).join('')}</tr>`).join('')}</tbody>`;
  }
  $('k-p').textContent =
    `Hero memakai semua skillnya sejak dipanggil, dan skillnya ikut menguat tiap naik level. Pasukan hanya membawa satu skill dari hero pasangannya: terbuka di Balai level ${LEND.lv} dan selalu memakai angka hero level 1. Penuh kalau hero pasangannya sudah terpilih. Kalau tidak ada, skillnya dipangkas dengan syarat ada hero lain yang minimal level ${LEND.hero}.`;
  simSheet();
  calc();
  $('t-eco').innerHTML = eco()
    .map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`)
    .join('');
};
$('data').addEventListener('change', e => {
  const [, o, t, k] = e.target.id.split('-');
  if (!FIELD[o]) return;
  const [, , m, M = 1e6] = FIELD[o].find(f => f[0] === k),
    v = parseFloat(e.target.value);
  if (Number.isFinite(v)) {
    const q = clamp(
      /^(cd|mv|mvF|rg|sk|sk\d|skL|skR|skC|bl|blL|qk|qkL|qkC|qkT|zd\d|ck|ckL|pk|pkL|pw|pwL|pwT|pwTL|pr|prL|prC|prCL|prR|prT|vamp|pow|powL|arm|asp|run|far|eva|amp|mul|xarm|aura|aPow|aArm|cdr|dur|mn|bm|am|heroM|crash|shy|ref|refL|armL|br|area|sl|slT|see|crM|crR|crT|crC|raR|axD|baR|swC|hdA)$/.test(
        k
      )
        ? v
        : Math.round(v),
      m,
      M
    );
    if (isWS(o, t, k)) tune.speed = q * PACE;
    else SRC[o][t][k] = q;
  }
  e.target.value = gv(o, t, k);
  e.target.classList.toggle('ch', gv(o, t, k) !== g0(o, t, k));
  calc();
  ui(true);
});
$('b-data').onclick = () => {
  sheet();
  $('d-copy').textContent = 'Salin data';
  K.clear();
  $('data').showModal();
};
$('d-close').onclick = () => $('data').close();

export {
  EX,
  FIELD,
  backT,
  colN,
  cols,
  diff,
  eco,
  g0,
  gv,
  homeT,
  homes,
  lendTx,
  lootT,
  modal,
  num,
  sheet,
  simBag,
  simFill,
  simMax,
  simSheet,
  spanT,
  useData
};
