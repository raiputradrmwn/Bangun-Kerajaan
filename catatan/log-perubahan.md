# Log perubahan (26 Desember 2026)

Berisi tahap 4 (pantai dan layar awal) dan tahap 5 (audit). Salinan versi lamanya hanya ada di laptop pemilik game, tidak ikut di git.

## 1. Dunia dan layar awal (tahap 4)
- Pantai punya buih, dan air makin gelap ke tengah laut
- Ada bunga, semak, rumput tinggi, dan batu kecil
- Tombol di layar awal pindah ke kiri, jadi tidak menutupi pasukan

## 2. Cara jalan
| Yang diubah | Sebelum | Sekarang |
|---|---|---|
| 30 pasukan ke tempat jauh: waktu mereka saling menumpuk | 59,2% | 0,4% |
| 20 pasukan lewat celah satu petak: waktu menumpuk | 54,8% | 1,1% |
| Memberi perintah ke 100 pasukan | 22 sampai 76 milidetik, terasa tersentak | 3 sampai 11 milidetik |

- Jalurnya lebih lurus, dan pasukan tiba dalam barisan, tidak di satu titik
- Kalau jalannya tertutup tembokmu sendiri, muncul pesan yang menyarankan Gerbang
- Pasukan baru tidak lagi muncul di celah tertutup di antara bangunan

## 3. Menyerang otomatis
- Yang diam menyerang musuh terdekat dalam 8 petak
- Yang berjalan melawan musuh yang menghadang, lalu melanjutkan perjalanan
- Yang disuruh mundur benar-benar mundur, tidak berhenti untuk bertarung
- Ada tombol **Serang otomatis** untuk mematikannya. Pilihannya ikut tersimpan
- 24 prajurit mengepung satu Balai: dulu yang memukul 19, sekarang 24

## 4. Jarak bangunan
| Pasangan | Sebelum | Sekarang |
|---|---|---|
| Rumah dengan Rumah | 2 petak | boleh menempel |
| Tembok atau Gerbang dengan apa pun | belum ada | boleh menempel |
| Bangunan lain | 2 petak | 1 petak |
| Bangunan dengan Balai Utama | 3 petak | 3 petak |

Menara tetap boleh menempel ke Balai, dan antar Menara tetap 6 petak. Kotak saat menaruh bangunan menunjukkan boleh atau tidak, dengan alasannya.

## 5. Tembok dan Gerbang (baru)
- **Tembok:** 10 emas dan 5 kayu per petak, HP 400, paling banyak 120. Tarik garis dari titik awal ke titik akhir
- **Gerbang:** 50 emas dan 40 kayu, HP 900, paling banyak 8. Terbuka untuk pasukanmu dan sekutumu, tertutup untuk musuh
- Tembok yang sudah jadi bisa diubah menjadi Gerbang, atau dibongkar dan setengah biayanya kembali
- Musuh darat harus merobohkannya dulu. Panah, naga, dan kapal tetap bisa lewat di atasnya
- Tembok yang tersisa tidak dihitung sebagai kota, jadi kamu tetap kalah kalau yang lain habis

## 6. Wilayah dan tambang
- Balai tidak bisa lagi dibangun di tambang yang masih dijaga monster atau milik kerajaan lain
- Bangunan tidak bisa lagi menyusup ke wilayah lawan
- Pilih tambang bebas, lalu tekan **Bangun Balai di sini**: satu tombol, pekerja terdekat langsung berangkat
- Warna wilayah tiap kerajaan terlihat di peta mini

## 7. Item +1
- Dua item yang sama digabung menjadi +1, lalu +2, sampai +3. Tiap tingkat menaikkan angkanya 25% dari angka asli
- Kelebihannya tidak hilang. Contoh: +2 digabung +2 menjadi +3, dan sisanya, +1, diletakkan di tanah
- Pasukan yang diam mengambil sendiri item yang berguna dalam 9 petak, lalu kembali. Tidak saat ada musuh di dekatnya
- Tombol **Ambil item** untuk mengambil semua item di sekitar
- Menekan item di tas sekarang menampilkan efeknya dulu, dengan tombol **Berikan ke** dan **Letakkan**. Dulu itemnya langsung jatuh
- Item di tanah punya tombol untuk menyuruh pembawa yang paling cocok

## 8. Bug lain yang diperbaiki
- Altar bisa dibangun tanpa batas, padahal heronya cuma dua. Sekarang satu. Save lama yang punya lebih tetap terbuka
- Pekerja menganggur setelah selesai membangun. Sekarang kembali ke pekerjaan sebelumnya
- Main bersama teman dengan versi game yang berbeda bisa menukar jenis bangunan. Sekarang ditolak dengan pesan yang jelas. **Kamu dan temanmu harus memakai versi yang sama**

## 9. Ukuran tampilan
- **Layar besar (mulai 1680 x 860):** semua panel, dialog, dan tulisan di peta diperbesar 20%, di layar 2300 x 1200 ke atas 50%
- **Laptop:** kartu bangunan sekarang punya nama, bukan cuma gambar dan harga
- **HP miring:** tombol yang tadinya terpotong sekarang terlihat semua
- **HP:** ketuk peta mini untuk membesarkannya, ketuk lagi untuk pergi ke tempat itu
- **HP:** pesan di atas layar tidak lagi menutupi gambar hero
- Dites di sembilan ukuran layar: tidak ada tulisan di bawah 13 piksel dan tidak ada nama atau harga yang terpotong

## 10. Kelancaran
| | Sebelum audit | Sekarang |
|---|---|---|
| Perang 150 lawan 150, meniru HP lambat | 13 sampai 15 gambar per detik | 20 sampai 24 |
| Perang yang sama di laptop, rata-rata 3 kali | 306 | 268, turun sekitar 12% |
| 8 kerajaan selama 25 menit: hitungan terlama | 10,4 milidetik | 11,4 milidetik |
| Unduhan, tanpa font | 545 KB | 557 KB |

Di laptop angkanya turun, tetapi masih jauh di atas 60 gambar per detik. Di HP lambat, perang sebesar itu belum mulus. Angka laptop berubah-ubah tergantung kesibukan laptopnya, jadi yang dibandingkan hanya pengukuran yang bergantian.

Batas supaya tidak terasa patah adalah 16 milidetik, dan selama 25 menit itu tidak ada yang melewatinya. Saat 100 pasukan baru diperintah, satu dari lima percobaan sempat 16,2 milidetik.

## 11. Pekerja, keliling, makanan, dan tembok bot (26 Desember 2026)
- **Tambang baru langsung kebagian.** Mode Otomatis menghitung semua tambang yang punya tempat setor. Paling banyak 5 orang per tambang dan dibagi rata
- **Keliling lebih jauh dan bervariasi.** Item yang tidak bisa dicapai, misalnya di tengah pohon, dilewati dulu, jadi pasukan tidak bolak-balik ke sana
- **Makanan memulihkan HP.** Sawah menghasilkan makanan, bukan emas. Yang terluka pulih sesudah bertempur, di mana pun, selama makanan masih ada
- **Tombol pulang** di atas layar untuk kembali ke Balai Utama
- **Bangunan bisa diputar** saat ditaruh, dan arahnya ikut tersimpan
- **Hero tawanan lebih banyak dan rata** untuk tiap pemain, tersebar di peta
- **Batas pasukan.** Penjaga gratis tidak lagi dihitung sebagai pasukan, dan bantuan Cahaya Fajar mengikuti batas
- **Pasukan dan monster diam saat menyerang.** Ada dua sebabnya: unit yang sasarannya sudah dikepung penuh berganti sasaran terus tanpa pernah berjalan, dan monster malam bisa muncul di kantong tertutup di antara pohon
- **Bongkar sederet:** pilih satu Tembok, semua yang segaris dibongkar sekali tekan, separuh harganya kembali
- **Bot membangun Tembok dan Gerbang.** Bot Normal mulai menit 10, bot Sulit mulai menit 7, bot Mudah tidak. Pohon dipakai sebagai bagian pagarnya, dan bagian yang roboh dibangun lagi
- **HP miring yang pendek:** panel, angka, dan tombol tidak lagi saling menutupi

Versi sambungan main bersama naik ke 5. **Semua pemain harus memuat ulang halamannya.**

Yang sudah dites: simpanan lama, permainan 11 bot, main bersama lewat sambungan tiruan, dan layar monitor, laptop, HP tegak, serta HP miring. Yang belum: HP asli dan main bersama lewat internet.

## 12. Kotak hasil, kartu berkah, dan tempat setor (26 Desember 2026)

- Peringkat pulau di kotak hasil tidak lagi jadi kotak kuning yang menutupi tulisan dan tombol. Nama kelasnya bentrok dengan tanda tingkat item di tas hero. Tombolnya sekarang menempel di bawah kotak, dan nomor urut di HP tampil benar.
- Kartu "Pilih satu berkah" tidak ikut tampil di layar awal.
- Pekerja yang jalannya ke tempat setor terdekat tertutup tembok mencoba tempat setor lain dulu. Dulu ia langsung menganggur.

## 13. Peta raya dan zoom lebih jauh (26 Desember 2026)

- **Peta raya**, 620 x 620 petak, daratannya 2,2 kali Peta 12 pemain. Tetap 12 titik mulai, ditambah 12 telaga, 6 tambang, 36 sarang monster, jalan lingkar kedua, dan pantai berteluk. Peta ini jadi bawaan di semua mode. Peta 12 pemain masih bisa dipilih dan simpanannya tetap jalan.
- **Zoom keluar dua kali lebih jauh** (jarak kamera 58 menjadi 115), dan permainan dimulai dari pandangan yang lebih lebar.
- Dilihat dari jauh, rank monster ditulis sekali per sarang dan garis HP-nya disembunyikan supaya tidak bertumpuk. Tanda di peta mini mengecil di peta yang luas.
- Pembuatan peta 2,4 kali lebih cepat, jadi Peta raya dimuat kira-kira selama Peta 12 pemain yang dulu.

## 14. Altar di Bertahan Malam (26 Desember 2026)

- Bot masih membangun Altar Hero di Bertahan Malam, padahal pemain tidak punya. Sekarang Altar tidak ada untuk siapa pun di mode ini, termasuk perintah dari teman.
- Hero bot mengikuti cara pemain: satu datang di awal, yang gugur kembali saat fajar. Bot Normal dan Sulit mendapat hero kedua saat fajar ketiga.
- Hero tawanan pemain tidak bisa lagi dibebaskan dan diambil pasukan bot.
- Simpanan lama: Altar bot hilang, heronya tetap.
- Pesan dan daftar data yang menyuruh ke Altar disesuaikan di mode ini.

## Yang sudah dites
- Save dari versi zip dan dari tahap 4: isinya sama, dari posisi pasukan sampai isi tas
- Tiga permainan 30 menit dengan 6 kerajaan, diperiksa tiap 2 detik: tidak ada pasukan yang tersangkut, kas minus, atau error
- Menang, kalah, enam wave raid, tiga level Balai, dan memindahkan bangunan yang dikelilingi tembok
- Main bersama teman lewat sambungan tiruan di laptop, termasuk tembok, item, dan tombol baru
- 36 layar tanpa error, dan `index.html` terbuka langsung dari folder

## Yang belum dites
- HP asli
- Main bersama teman lewat internet
