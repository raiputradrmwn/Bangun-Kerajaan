/* Angka aturan main yang bisa diatur, dan susunan awal. */

/* sasaran latihan: tidak menyerang balik, muncul lagi setelah hancur. Angka ketiga: 1 = layang-layang (udara), 2 = gubuk (bangunan 2x2) */
const DUMMY = { hp: 600, back: 6 };
const TUNE = [
  ['goldLoad', 'Emas per angkut', 5, 30, 1],
  ['woodLoad', 'Kayu per angkut', 5, 30, 1],
  ['treeWood', 'Isi kayu per pohon', 20, 300, 10],
  ['mineT', 'Detik di dalam tambang', 0.4, 3, 0.1],
  ['speed', 'Kecepatan jalan pekerja', 1.5, 6, 0.1],
  ['housePop', 'Populasi per level Rumah', 2, 12, 1],
  ['maxPop', 'Populasi maksimum pemain', 20, 200, 4],
  ['botPop', 'Populasi maksimum bot Sulit (Normal 2/3, Mudah 1/3)', 20, 200, 4],
  ['hallGap', 'Jarak minimum Balai ke tambang (petak)', 1, 10, 1],
  ['hallFar', 'Jarak maksimum Balai ke tambang (petak)', 1, 30, 1],
  ['gapHall', 'Jarak minimum Balai ke bangunan lain (petak)', 0, 8, 1],
  ['gapB', 'Jarak minimum antar bangunan lain (petak)', 0, 6, 1],
  ['gapH', 'Jarak minimum antar Rumah (petak, 0 = boleh menempel)', 0, 6, 1],
  ['gapTB', 'Jarak minimum Menara Jaga ke Balai (petak, 0 = boleh menempel)', 0, 6, 1],
  ['gapT', 'Jarak minimum antar Menara Jaga (petak)', 0, 14, 1],
  ['see', 'Jarak pasukan yang diam melihat musuh (petak, 0 = tunggu perintah)', 0, 20, 1],
  ['maxT', 'Jumlah maksimum Menara Jaga', 1, 20, 1],
  ['areaB', 'Area membangun dari tepi Balai (petak)', 4, 40, 1],
  ['areaX', 'Area membangun dari tepi bangunan lain (petak)', 0, 40, 1],
  ['part', 'Skill Prajurit, Penyihir, dan Penyembuh kalau heronya tidak ada (%)', 5, 100, 5],
  ['partA', 'Panah ke-4 Pemanah kalau Pemburu tidak ada (% kerusakan)', 100, 300, 5],
  ['dropT', 'Item di tanah hilang setelah (detik, 0 = tidak pernah)', 0, 900, 10],
  ['backP', 'Biaya yang kembali saat pekerja dikembalikan (% harga)', 0, 100, 5],
  ['repHp', 'HP diperbaiki per detik', 5, 50, 1],
  ['repCost', 'Biaya perbaikan penuh (% harga)', 0, 100, 5],
  ['movG', 'Biaya memindahkan bangunan (% harga)', 0, 100, 5],
  ['movT', 'Lama memindahkan bangunan (% waktu bangun)', 5, 100, 5],
  ['restR', 'Pemulihan Kamp Pelatihan: jarak (petak)', 2, 30, 1],
  ['restT', 'Pemulihan Kamp Pelatihan: menunggu tanpa diserang (detik)', 0, 30, 1],
  ['restP', 'Pemulihan Kamp Pelatihan: HP per detik (%)', 1, 50, 1]
];
const TUNE0 = {
  goldLoad: 20,
  woodLoad: 10,
  treeWood: 120,
  mineT: 1,
  speed: 3,
  housePop: 6,
  maxPop: 100,
  botPop: 68,
  hallGap: 6,
  hallFar: 10,
  gapHall: 3,
  gapB: 1,
  gapH: 0,
  gapTB: 0,
  gapT: 6,
  see: 8,
  maxT: 7,
  areaB: 14,
  areaX: 8,
  restR: 10,
  restT: 15,
  restP: 15,
  part: 50,
  partA: 125,
  dropT: 120,
  backP: 60,
  repHp: 10,
  repCost: 35,
  movG: 50,
  movT: 50
};
/* tiap pemain punya satu spot utama: Balai + tambang besar. Tambang di luar spot utama isinya lebih kecil. */
/* LINEUP = posisi pekerja awal di depan Balai, dihitung dari pojok Balai. Mereka menunggu perintah, pembagian tugas terserah pemain */
const LINEUP = [
  [-0.6, 5.6],
  [0.7, 6.2],
  [2, 6.4],
  [3.3, 6.2],
  [4.6, 5.6]
];
const START = { gold: 500, wood: 150 },
  MAIN_GOLD = 32000,
  EXTRA_GOLD = 20000;

export { DUMMY, EXTRA_GOLD, LINEUP, MAIN_GOLD, START, TUNE, TUNE0 };
