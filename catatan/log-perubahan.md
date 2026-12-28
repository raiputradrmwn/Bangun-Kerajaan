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

## 15. Balai level 4 dan 5, dan jam main (26 Desember 2026)

- **Balai Utama sampai level 5.** Level 4: 10.000 HP, 28 pekerja, 25 pasukan, harganya 1.500 emas dan 900 kayu. Level 5: 13.000 HP, 32 pekerja, 30 pasukan, harganya 2.800 emas dan 1.700 kayu. Bentuk bangunannya ikut berubah. Bot juga menaikkannya.
- **Jam main** di sebelah hitungan siang dan malam. Lamanya juga ditulis di kotak hasil dan ikut tersimpan.

## 16. Dermaga, memancing, dan istirahat (26 Desember 2026)

- **Dermaga** di tepi air untuk paling banyak 3 nelayan. Hasilnya lebih banyak daripada Sawah dan masuk ke makanan yang memulihkan pasukan. Semua titik mulai di Peta raya punya tempat untuk Dermaga.
- **Pekerja beristirahat bergantian** di siang hari. Sesudahnya HP-nya penuh dan jalannya 15% lebih cepat untuk sementara.
- Di Bertahan Malam, bangunan tidak bisa ditaruh kalau ada monster liar dalam 8 petak. Kecuali Menara Jaga, Gerbang, Obor, dan Jebakan Duri.

## 17. Aliansi (26 Desember 2026)

- Semua kerajaan di Bertahan Malam mulai sendiri. Aliansi dibuat selama permainan dari daftar kerajaan, paling banyak 3 kerajaan.
- **Mengajak:** yang diajak punya 45 detik untuk menerima atau menolak. Bot menolak kalau baru diserang atau pasukan yang mengajak terlalu lemah. Bot juga bisa mengajak.
- **Menyerah:** kalau diterima, separuh emas dan batu bara diberikan ke yang menerima.
- Siapa pun boleh keluar dari aliansinya.
- Menang bisa sendiri atau sebagai aliansi. Kotak hasil dan peringkatnya menyebut sekutu.

## 18. Daerah kekuasaan (26 Desember 2026)

- Tanah di sekitar Balai dan Pos kerajaan lain tidak bisa dibangun. Bangunannya harus dihancurkan dulu, sesudah itu tanahnya bebas. Sekutu boleh membangun di tanah sekutunya.
- Batas tiap kerajaan digambar di tanah dengan warnanya.
- Pasukan yang keliling tidak masuk sendiri ke wilayah kerajaan lain.

## 19. Pembagian pekerja (26 Desember 2026)

- Tambang yang baru dikuasai langsung diisi sampai 5 pekerja, juga waktu Otomatis mati. Dulu pembagian manual tidak pernah menghitung tambang baru.
- Petani dan nelayan dibatasi sesuai tempat yang ada. Sisanya mengerjakan yang lain, jadi banyak Sawah tidak membuat pekerja menganggur.

Versi sambungan main bersama naik ke 6. **Semua pemain harus memuat ulang halamannya.**

Yang sudah dites: simpanan lama, dua permainan 45 menit dengan 6 kerajaan, main bersama lewat sambungan tiruan termasuk ajakan aliansi dari teman, merebut tambang lawan, dan layar laptop, HP tegak, serta HP miring. Yang belum: HP asli dan main bersama lewat internet. Bot belum membangun Dermaga.

## 20. Kelancaran 12 kerajaan dan pekerja (26 Desember 2026)

Diukur di Peta raya, malam ke-6, 12 kerajaan, sekitar 1.100 unit, sebelum dan sesudah dengan acakan yang sama:

| | Sebelum | Sekarang |
|---|---|---|
| Hitungan untuk 1 menit malam | 3,1 detik | 2,0 detik, turun 35% |
| Hitungan untuk 1 menit siang | 1,2 detik | 0,85 detik, turun 30% |
| Tiruan HP lambat (prosesor 5 kali lebih lambat) | 22 gambar per detik | 26 |
| Jeda terlama di tiruan HP itu | 184 milidetik | 94 milidetik |

- **Kota bot yang jauh dari layar dihitung bergiliran**, sekali tiap tiga langkah dengan waktu tiga kali lebih panjang. Satu kota dan penyerangnya selalu satu giliran. Kota pemain dan teman selalu dihitung penuh. Hanya di Bertahan Malam.
- Angka luka yang tidak terlihat tidak lagi ditulis, tempat pemulihan dicari sekali tiap langkah, dan tidurnya sarang monster diperiksa tiap detik.
- **Tukang kembali ke tugasnya** setelah membangun Sawah, Dermaga, atau Pos. Dulu ia menetap di sana dan jumlah tukang berkurang.
- **HP tegak:** tulisan tombol Otomatis dan Berlindung tidak lagi terpotong.

Versi sambungan main bersama tidak berubah. Yang belum: HP asli dan main bersama lewat internet.

## 21. Panel bisa disembunyikan dan audit (26 Desember 2026)

- **Panel bawah bisa disembunyikan** di Bertahan Malam: tombol panah di panel, atau Spasi. Yang tersisa satu baris berisi Pekerja, Bangun, dan panah untuk membukanya lagi. Pilihannya diingat di browser. Huruf bangunan (R untuk Rumah, dan seterusnya) tetap jalan.
- **Pesan tidak lagi menutupi panel** waktu kartu berkah atau ajakan aliansi terbuka. Di layar pendek kartu berkahnya dipadatkan.
- **Bangunan tidak lagi terbengkalai.** Kalau tidak ada yang bertugas sebagai Tukang dan yang membangun gugur, satu pekerja terdekat meneruskannya.
- **Angka "sampai" ikut naik** kalau kamu melatih pekerja sendiri.
- **HP miring:** tombol Jurus tidak lagi menimpa kartu bangunan.

Audit: permainan tiruan di Peta raya dan Peta 12 pemain diperiksa tiap 2 detik (`malam.mjs` dengan AUDIT=1). Tidak ada error, kas minus, unit di luar peta, atau sekutu yang diserang. Sisanya kecil dan belum diubah: sesekali satu pekerja bot menganggur sebentar, dan satu monster sempat diam.

## 22. Peta benua, empat hero baru, dan peluang bertahan (27 Desember 2026)

- **Peta benua**, peta baru yang sekarang jadi bawaan di kedua mode. Jarak antarkota 180 petak, di Peta raya 121. Hutannya lebih renggang. Tiap kota punya emas di jarak 59 dan 89 petak, batu bara di 66 petak, dan enam sarang tambahan yang makin jauh makin kuat. Peta raya dan Peta 12 pemain tidak berubah dan masih bisa dipilih.
- **Hero tawanan dari tiga jadi tujuh.** Empat yang baru hanya ada di Bertahan Malam: Panglima, Pendekar, Penyihir Api, dan Biksu. Masing-masing punya model, dua skill, dan jurus sendiri. Itemnya mengikuti hero dasarnya: Kesatria, Pemburu, Ahli Sihir, dan Tabib. Yang terdekat 36 petak dari Balai.
- Tiga hero pertama yang dibebaskan menambah wave 10% masing-masing, empat berikutnya 5%.
- **Tombol hero** jadi dua kolom kalau heronya lebih dari empat, dengan tombol Jurus di bawah gambarnya. Di HP miring satu baris.
- **Regu Keliling** menjelajah sampai 80 petak dari Balai di Peta benua, di peta lain tetap 55.
- **Lebih ringan:** potongan peta yang jauh dari layar tidak lagi diperiksa tiap gambar. Malam ke-4 dengan 12 kerajaan:

| | Versi lama di Peta raya | Versi ini di Peta benua |
|---|---|---|
| Laptop | 246 gambar per detik | 364 |
| Tiruan HP lambat | 28 | 36 |

- Memuat peta di tiruan HP lambat naik dari sekitar 5 ke 9 detik.
- Tulisan pekerja yang menganggur di panel dipendekkan, supaya tidak menimpa tombol di sebelahnya.
- Simpanan lama tetap terbuka. Tawanan di simpanan Bertahan Malam yang lama dilengkapi jadi tujuh.
- Versi sambungan naik ke 7. Semua pemain harus memakai versi yang sama. Kalau berbeda, game memberi tahu.
- Pemeriksa "menyerang sekutu" di `malam.mjs` sebelumnya tidak bekerja, sekarang sudah dibetulkan.

**Peluang bertahan tiap malam**, di Peta benua dengan 12 kerajaan. Pemainnya tiruan, versi main 0c3f694, 6 permainan untuk tiap tingkat dan gaya, jadi 36 permainan. Semuanya selesai, tidak ada yang kehabisan waktu. Angkanya jumlah permainan yang masih bertahan setelah malam itu.

| Tingkat | Gaya main | Malam 1 sampai 7 | Malam 8 | Malam 9 | Malam 10 |
|---|---|---|---|---|---|
| Santai | biasa | 6 dari 6 | 6 dari 6 | 6 dari 6 | 6 dari 6 |
| Santai | santai | 6 dari 6 | 6 dari 6 | 6 dari 6 | 5 dari 6 |
| Normal | biasa | 6 dari 6 | 6 dari 6 | 6 dari 6 | 6 dari 6 |
| Normal | santai | 6 dari 6 | 5 dari 6 | 4 dari 6 | 0 dari 6 |
| Sulit | biasa | 6 dari 6 | 6 dari 6 | 6 dari 6 | 6 dari 6 |
| Sulit | santai | 6 dari 6 | 5 dari 6 | 2 dari 6 | 0 dari 6 |

- Gaya biasa mengurus kota terus-menerus: menempa, meneliti, dan membebaskan hero. Gaya santai jauh lebih jarang bertindak, bangunannya sedikit, Balainya berhenti di level 2, dan heronya cuma satu.
- Santai dan Normal sesuai sasaran. Sulit belum menantang untuk gaya biasa: di 5 dari 6 permainan HP Balai masih penuh setelah malam ke-10.
- Enam permainan masih sedikit. Selisih satu atau dua permainan bisa kebetulan, dan pemain sungguhan bisa berbeda dari pemain tiruan.
- Di satu permainan Santai, Balai jatuh pada detik yang sama dengan datangnya fajar ke-10. Game mencatat menang lalu kalah. Di tabel ini dihitung kalah.
- `peluang.py` menulis penyebut 5, bukan 6, di malam ke-10 pada beberapa baris, karena permainannya kadang berhenti sebelum fajar ke-10 sempat dicatat. Tabel ini memakai hasil akhir tiap permainan.

**Normal, versi main dibanding pull request nomor 7** (regu hero dan Pos Jaga, belum digabung), 12 permainan untuk tiap versi, juga selesai semua:

| Versi | Gaya main | Malam 8 | Malam 9 | Malam 10 |
|---|---|---|---|---|
| Main | biasa | 6 dari 6 | 6 dari 6 | 6 dari 6 |
| Nomor 7 | biasa | 6 dari 6 | 6 dari 6 | 6 dari 6 |
| Main | santai | 5 dari 6 | 4 dari 6 | 0 dari 6 |
| Nomor 7 | santai | 5 dari 6 | 5 dari 6 | 1 dari 6 |

Tidak terlihat jadi lebih lemah. Selisihnya terlalu kecil untuk disebut lebih kuat.

## 23. Peta acak, siang yang lebih seru, dan tampilan baru (27 Desember 2026)

- **Peta acak.** Tiap permainan baru menyusun ulang tambang, sarang, hutan, danau, garis pantai, reruntuhan, dan hero tawanan. Letak kota tetap. Jarak tambang ke tiap kota dijaga tetap adil: di Peta benua, tambang terdekat 50 sampai 65 petak. Simpanan mengingat susunannya, dan simpanan lama tetap memakai susunan yang asli.
- **Siang 4 menit, malam 100 detik.**
- **Tingkat kesulitan** Santai, Normal, dan Sulit, juga di room bersama teman.
- **Misi siang:** satu tugas kecil tiap pagi. **Pedagang** datang tiap dua hari dan menukar kayu dengan emas, batu bara, makanan, atau item langka.
- **Reruntuhan:** enam tempat yang dijaga boss, petinya berisi item terbaik.
- **Kemampuan hero:** pilih satu dari dua di level 5, dan sekali lagi di level 10.
- **Tanda untuk sekutu:** Serang sini, Tolong, dan Kumpul. Bot sekutu ikut menanggapi.
- **Tantangan mingguan:** peta, letak kota, dan wave yang sama untuk semua orang selama seminggu. Hasilnya bisa disalin. Leaderboard online belum ada.
- **Bangunan yang bisa digeser** bertambah di Bertahan Malam: Menara Jaga, Serbaguna, Sawah, Dermaga, Obor, dan Jebakan.
- **Tampilan dalam permainan digambar ulang** dengan bingkai kayu dan perunggu. Tanpa panel terbuka, yang tertutup di laptop 16% layar, HP tegak 29% (sebelumnya 35%), HP miring 22% (sebelumnya 30%). Tombol mata atau Spasi menyembunyikan panel.

Yang dites: `siang.mjs`, `petaacak.mjs`, `lipat.mjs`, `temanmalam.mjs`, `savelama.mjs`, `saveraya.mjs`, `savemalam.mjs`. Menggeser Dermaga belum teruji, karena alat tesnya tidak menemukan tempat di tepi air dekat Balai.

## 24. Bingkai panel dan zoom (27 Desember 2026)

- **Bingkai panel tidak melar lagi.** Di sebagian browser, bingkai kayunya tertarik ke kanan dan bawah. Gambarnya diganti dari SVG ke PNG. Gejalanya tidak muncul di Chrome dan Edge yang dipakai mengetes, jadi hasilnya perlu dilihat di browser yang bermasalah.
- **Zoom dua kali lebih jauh**, dari 115 ke 230. Di jarak terjauh dengan 12 kerajaan: laptop 122 gambar per detik, tiruan HP lambat 42.
- Tulisan "0/5 pekerja" di tambang kosong tidak muncul kalau dilihat dari jauh.

## 25. Mengurangi patah-patah
- Pencarian pohon, letak bangunan bot, dan tidurnya sarang monster dihitung lebih cepat. Hasil permainannya sama persis sampai detik 200 (`samahasil.mjs`)
- Tempat datang wave dihitung sedikit demi sedikit, tidak semua kerajaan sekaligus
- Waktu yang tertinggal dikejar sekitar 12 milidetik per gambar, paling banyak satu detik
- Kualitas otomatis juga turun kalau lebih dari 5% gambarnya lebih lama dari 33 milidetik
- Di atas jarak 120: tanaman kecil dan batu tidak digambar, pohon lebih sederhana, pohon dan pasukan tanpa bayangan
- Layar rapat dibatasi 4,2 juta piksel, dan geometri peta lama dilepas
- Langkah hitungan terburuk (12 kerajaan, malam 2): 155,8 menjadi 70,9 milidetik. Langkah di atas 12 milidetik: 25 menjadi 16 dari 7950. Targetnya nol, jadi belum tercapai

Belum terbukti: kelancaran gambar (fps, jeda99) di laptop dan HP asli, zoom 230, memori 30 menit, dan `temanmalam.mjs` (teman gagal masuk room di alat uji, versi lama juga begitu)

## 26. Pasukan mendatangi bangunan yang diserang (26 Desember 2026)

Hanya mode Bertahan Malam.

- Pasukan yang sedang bebas dalam 45 petak datang ke bangunan yang dipukul, juga yang pernah diperintah pemain dan pengikut hero yang heronya tidak sedang menjalankan perintah. Dulu mereka berdiri saja.
- Kalau penyerang terakhirnya mati, terbang, atau tidak bisa dicapai, mereka melawan musuh terdekat di sekitar bangunan itu. Lawan dikejar paling jauh 16 petak dari bangunan.
- Sesudahnya mereka pulang ke tempat semula, dan boleh dipanggil lagi di jalan pulang. Yang sedang menjalankan perintah pemain tidak dipanggil.
- Siang hari yang datang secukupnya, malam hari semuanya.

Malam ke-5, benih 1 sampai 12, rata-rata sebelum dan sesudah (`diam.mjs`):

| Pasukan | Terlama tanpa lawan (detik, paling buruk) | Kerusakan Balai |
|---|---|---|
| pengikut hero | 4,5 jadi 1 | 810 jadi 1254 |
| pernah diperintah, dekat Balai | 0 jadi 0 | 87 jadi 6 |
| pernah diperintah, 20 petak dari Balai | 35 jadi 0,5 | 3804 jadi 976 |

Belum beres: kerusakan Balai untuk pengikut hero tidak turun. Angkanya sangat bergantung acak (simpangan sekitar 900).

Alat baru: `diam.mjs` (pasukan yang diam) dan `bela.mjs` (datang, pulang, dan tidak mengganggu perintah). `temanmalam.mjs` punya `BK_TANPA_GAMBAR=1` untuk komputer tanpa kartu grafis.

## 27. Beban yang sama di semua browser
- Tulisan di atas peta digambar sekali ke kanvas kecil lalu ditempel. Sebelumnya semua huruf dan garis tepinya ditulis ulang tiap gambar
- Tulisan dan bar di panel hanya diubah kalau isinya berubah. Chrome melewati tulisan yang sama dengan sendirinya, browser lain belum tentu
- Tanah dan wilayah di peta mini disimpan di kanvas sendiri, jadi tidak digambar ulang tiap kali
- Kualitas otomatis juga turun kalau ada jeda panjang. Sebelumnya jeda di atas setengah detik justru membatalkan penilaiannya, jadi kualitasnya tidak pernah turun
- Setting > Gambar > "Tampilkan angka kelancaran": gambar per detik, jeda terlama 10 detik terakhir, lama hitungan, kualitas, browser, dan ukuran layar
- Alat baru: `beban.mjs` (menghitung kerja per gambar) dan `patah.mjs` (kualitas otomatis dengan jam buatan). `temanmalam.mjs` bisa dijalankan dengan `BK_TANPA_GAMBAR=1`

Per gambar di layar laptop (12 kerajaan, malam 10, Chrome tanpa kartu grafis): tulis huruf 133 menjadi 0, ukur huruf 42 menjadi 0. Per detik: tulisan panel yang ditulis ulang padahal sama 44 menjadi 0, kotak wilayah 484 menjadi 95

Belum terbukti: Firefox, Zen, Safari, Edge, dan HP asli. Hitungan di atas dari Chrome

## 28. Regu hero, Pos Jaga, dan pasukan dibagi ke semua arah wave (26 Desember 2026)

Hanya mode Bertahan Malam dan hanya untuk pemain. Bot tetap memakai cara lama.

- Regu: jumlah pasukan yang dibawa hero dipilih di kartunya atau di tab Pasukan (0, 4, 8, 12, Semua). Yang gugur diganti dari pasukan bebas. Kalau heronya gugur, regunya jadi cadangan dan kembali saat ia bangkit.
- Pos Jaga: ditaruh di peta (paling banyak 6), atau di Barak dan Menara lewat kartunya. Hero boleh menetap di pos beserta regunya. Paling banyak 60% pasukan yang menetap.
- Wave: cadangan dibagi ke semua arah menurut banyaknya monster, jarak dekat dan jauh dibagi terpisah, dan hero ke arah yang berbeda. Arah yang bersih membantu arah terdekat.
- Bangunan yang diserang didatangi secukupnya (1,7 kali kekuatan penyerangnya, paling sedikit 4 orang). Kalau 3 detik tetap kurang, pos yang sepi mengirim separuh penjaganya. Mereka pulang saat fajar atau kalau posnya sendiri diserang, dengan jeda 25 detik.
- Pilihan di tab Pasukan: Bagi otomatis (bawaan), Sebar rata, dan Kumpul. Bisa diganti di tengah malam.
- Tersimpan di save. Perintah teman dihitung tuan room, VNET jadi 8.

Malam ke-7 di kota buatan, 26 pasukan, 8 benih, rata-rata sebelum dan sesudah (`arah.mjs`, sebelum = main 0c3f694):

| Ukuran | 2 arah | 3 arah |
|---|---|---|
| Pasukan per arah di awal | 13 dan 13, tetap | 9, 9, dan 8, tetap |
| Arah yang diserang tanpa penjaga | 14% jadi 0,8% | 9,4% jadi 5,6% |
| Bangunan rusak | 4,8 jadi 2,9 | 4,5 jadi 3,8 |
| Bangunan hancur | 3,3 jadi 1,3 | 2,1 jadi 1,9 |
| Kerusakan bangunan | 4238 jadi 1956 | 2876 jadi 2375 |
| Pasukan gugur | 18,3 jadi 18,4 | 19 jadi 16 |
| Kalah | 1 jadi 0 dari 8 | 1 jadi 1 dari 8 |

Alat baru: `arah.mjs` (wave dari 1 sampai 3 arah) dan `regu.mjs` (regu, pos, hero gugur, simpan, panel HP). `temanmalam.mjs` juga memeriksa perintah regu dan pos dari teman.

## 29. Sisa pemeriksaan (27 Desember 2026)

- **Menggeser Dermaga.** Kalau perintah geser datang tanpa arah yang benar, misalnya dari teman, titiannya bisa tidak menghadap air. Terjadi di 1 dari 3 kota yang dicoba. Sekarang arahnya selalu dihitung ulang dari letak air, dan lolos di 5 dari 5 kota (benih 1, 3, 5, dan 7 di peta besar, benih 8 di Peta benua).
- `geserdermaga.mjs` membuat kota di dekat air, membangun Dermaga, menggesernya, lalu memeriksa biaya, petak lama, nelayan, makanan, penolakan di tengah kota, dan simpan lanjut.
- **HP miring 812x375, Perang Kerajaan.** Harga di kartu Balai Utama terlihat utuh di level 1, 2, dan 3. Diperiksa di Chrome tiruan, bukan HP asli, dan tidak ada yang diubah.
- **Bingkai panel** belum bisa dibuktikan beres. Firefox dan WebKit tidak ada di server, jadi 0e08580 dan 0c3f694 belum dibandingkan di sana.
- `peluang.sh` bisa memakai `PAR=2` untuk 2 permainan sekaligus, dan bisa dilanjutkan kalau berhenti di tengah. `GAMBAR=0` di `malam.mjs` mematikan gambar WebGL supaya cepat di komputer tanpa kartu grafis.

## 30. Menaruh bangunan dengan jari (27 Desember 2026)

Di HP contoh bangunannya diam di tengah layar, dan sekali ketuk tanah langsung membangun. Sekarang:

- Tahan contohnya lalu geser. Di luar contohnya, satu jari tetap menggeser peta dan dua jari tetap zoom. Kalau digeser sampai tepi layar, petanya ikut bergeser.
- Ketuk tanah hanya memindahkan contohnya. Membangunnya lewat tombol Bangun di panel (Pindahkan untuk memindahkan, Tebang untuk buka lahan).
- Tembok: ketuk titik awal, geser ke titik akhirnya, lalu tekan Bangun.
- Contohnya muncul di tempat kosong terdekat dari tengah layar. Memindahkan bangunan ke tempat yang sama tidak lagi membayar.
- Tombolnya setinggi 44 px. Tikus tetap seperti dulu: sekali klik langsung membangun.

Alat baru: `geserjari.mjs` (sentuhan buatan di HP tegak, kecil, dan miring, dua mode, dan tikus di laptop).

## 31. Tugas tiap hero, dan hentakan di kota besar (27 Desember 2026)

**Tugas hero.** Tab Pasukan sekarang dua halaman, Hero dan Semua pasukan, dan tingginya paling banyak 46% layar. Tiap hero satu baris: letaknya, jumlah pasukan yang dibawa, dan tugasnya. Tekan tugasnya untuk memilih:
- **Jaga kota**: di kota, ikut melawan wave
- **Keliling**: berjalan sendiri dengan regunya di siang hari, pulang sebelum malam. Tiap hero punya daerahnya sendiri, dan tujuannya paling dekat 18 petak dari tujuan hero lain. Arahnya bisa dipilih: Bebas, Utara, Timur, Selatan, Barat
- **Pos Jaga**: menetap di sana siang dan malam

Tersimpan di save. Pilihan untuk semua pasukan menggantikan tugas tiap hero. VNET jadi 9.

**Hentakan.** Kalau tujuan sebuah unit terkurung pohon dan ada tembok di peta, pencarian jalannya menyisir seluruh Peta benua (430 ribu petak, 75 sampai 160 milidetik) untuk hasil yang pasti buntu. Sekarang ditelusuri dari tujuannya dulu, jadi kantong kecil langsung ketahuan. Jalan permainannya sama persis selama 300 detik (`samahasil.mjs`).

| Dari simpanan malam ke-4 dengan 12 kerajaan | Sebelum | Sesudah |
|---|---|---|
| Hentakan di atas 30 ms, Zen, 5 menit | 12 | 0 |
| Hitungan terlama, Zen | 164 ms | 29 ms |
| Hentakan di atas 30 ms, Chrome, 12 menit | 42 | 2 |

Alat baru: `tugashero.mjs`, `zen.mjs` (mesin Firefox), `puncak.mjs` (langkah terlama dan penyebabnya), `berat.mjs` (fungsi terberat), `tumpuk.mjs` (apakah ada yang menumpuk).

## 32. Kompas (27 Desember 2026)

Di samping jam. Jarumnya ikut kamera, U = utara = atas peta mini, sama dengan arah Keliling hero. Ditekan = kamera kembali menghadap utara. Di HP hanya jarum dan huruf U. Alat baru: `kompas.mjs` (arah jarum dibandingkan dengan utara di layar, enam ukuran layar).

## 33. Tingkat kesulitan yang benar-benar terasa (27 Desember 2026)

Jumlah monster dibatasi 60 per wave. Sisa kekuatannya menguatkan monster, tetapi rumusnya mentok di dua kali, jadi Sulit tidak lebih susah dari Normal. Sekarang sisanya dibagi rata ke monster yang muat, paling banyak empat kali. Wave kota bot tidak berubah. VNET jadi 10.

Peluang menang pemain tiruan gaya "biasa", 12 kerajaan, 10 malam:

| Tingkat | Sebelum | Sesudah | v | r |
|---|---|---|---|---|
| Santai | 6 dari 6 | 3 dari 3 | -0,35 | 0 |
| Normal | 6 dari 6 | 5 dari 8, yang kalah jatuh di malam ke-9 dan ke-10 | 0 | 0,18 |
| Sulit | 6 dari 6 | 0 dari 8, jatuh di malam ke-8 sampai ke-10 | 0,35 | 0,25 |

## 34. Lebih ringan di laptop dan HP yang kartu grafisnya lemah

Laporan: teman-teman dapat 18 gambar per detik di kualitas Ringan, padahal hitungan permainannya cuma 0,8 milidetik. Yang berat adalah menggambarnya, terutama pohon.

- Pohon, batu, dan semak punya bentuk sederhana dan bentuk paling sederhana. Mulai jarak berapa dipakai ada di `BATAS` (`potongan.ts`), untuk tiap tingkat kualitas.
- Pasukan yang terlihat kecil memakai bentuk ringkas yang dibuat otomatis (`ringkas` di `bentuk.ts`).
- Ada tingkat kualitas kelima. Pilihan Ringan sekarang ikut turun sendiri kalau masih berat. Pilihan Bagus tetap tidak pernah diubah.
- Penurunan otomatis menghitung jeda panjang apa adanya, turun lebih jauh kalau sangat berat, dan diingat satu hari di perangkat itu.
- Di perangkat yang mulai dari kualitas ringan, penghalus tepi dimatikan sejak awal.
- Angka kelancaran menampilkan nama kartu grafis. Kalau browser tidak memakai kartu grafis, pemain diberi tahu cara memperbaikinya.

Segitiga per gambar di kota malam ke-4, kualitas Ringan: jarak 30 dari 591 ribu jadi 224 ribu, jarak 60 dari 851 jadi 174, jarak 115 dari 1.294 jadi 258, jarak 170 dari 724 jadi 347.

## 35. Hero keliling tidak lagi telat pulang

Hero yang keliling dan sedang melawan sarang monster dulu tidak berhenti saat waktunya pulang. Sekarang ia melawan selama masih sempat, lalu mundur dan pulang sebelum malam (`stepRegu` di `regu.ts`). Perintah serang dari pemain tidak dibatalkan. Kota komputer memakai aturan lama, supaya tingkat kesulitannya tidak berubah.

## 36. Lebih ringan lagi untuk laptop yang sangat lemah

- Di kualitas ringan, pohon di satu potongan hutan digabung menjadi satu benda (`gabung` di `potongan.ts`). Kalau ada yang ditebang, potongan itu digambar satu per satu dulu, lalu digabung ulang setelah dua detik tenang.
- Dua tingkat kualitas terbawah memakai pohon paling sederhana dari jauh, tanah dengan satu tekstur, dan lembar tanah yang lebih kasar.
- Tanah digambar sesudah pohon dan bangunan, jadi yang tertutup tidak ikut dihitung. Ini berlaku di semua kualitas.
- Di dua tingkat terbawah, panel dan peta mini diperbarui empat kali per detik. Kalau satu langkah hitungan lebih dari 13 milidetik, permainan dihitung 15 kali per detik.
- Simpan otomatis tidak lagi mencari nomor urut pasukan satu per satu.

Lama menggambar satu adegan malam ke-4 tanpa kartu grafis, tingkat paling ringan (`gambarmurni.mjs`): jarak 40 dari 37 jadi 26 milidetik, jarak 115 dari 69 jadi 36, jarak 170 dari 91 jadi 35.

## Yang sudah dites
- Save dari versi zip dan dari tahap 4: isinya sama, dari posisi pasukan sampai isi tas
- Tiga permainan 30 menit dengan 6 kerajaan, diperiksa tiap 2 detik: tidak ada pasukan yang tersangkut, kas minus, atau error
- Menang, kalah, enam wave raid, tiga level Balai, dan memindahkan bangunan yang dikelilingi tembok
- Main bersama teman lewat sambungan tiruan di laptop, termasuk tembok, item, dan tombol baru
- 36 layar tanpa error, dan `index.html` terbuka langsung dari folder

## Yang belum dites
- HP asli
- Main bersama teman lewat internet
