# Usulan tahapan Bangun Kerajaan (26 Desember 2026)

Dasarnya versi terbaru dari `bangun-kerajaan-website.zip`. Mekanik tidak diubah di tahap 1 sampai 4.

## Tahap 1. Pindah ke Three.js + TypeScript + Vite: SELESAI
Satu file besar dipecah menjadi 56 modul. Hasil akhirnya tetap satu `index.html`.

## Tahap 2. Warna dan cahaya: SELESAI
1. Rumput lebih terang dan kalem, pohon lebih gelap dan kebiruan
2. Matahari hangat, bayangan dingin
3. Olahan warna akhir langsung di material, tanpa gambar layar penuh tambahan
4. Bayangan sudut dipanggang ke warna model
5. Tiap pohon berbeda warna, tinggi, dan lebar

Semua warnanya ada di `sumber/src/gambar/warna.ts`.

## Tahap 3. Tekstur, model 3D baru, dan perang lebih lancar: SELESAI
Acuannya gaya Warcraft III. Semua model dan tekstur buatan sendiri, tidak ada yang diambil dari Warcraft.
1. 17 tekstur: rumput, tanah, pasir, kayu, batu, jerami, genteng, kain, logam, dan lainnya. Dilukis oleh `sumber/alat/lukis.mjs`, karena alat MaterialCraft di server menolak akses dari akun yang dipakai
2. Jalan tanah menyatu halus dengan rumput
3. Bangunan, pohon, dan pasukan dibuat ulang. Monster dibulatkan dan diberi bulu, sisik, atau batu
4. Semua pasukan digambar sekaligus: dari 1.293 perintah gambar menjadi 83 saat perang 150 lawan 150
5. Ikon tombol digambar dalam satu kali jalan

Versi sebelum tahap ini ada di `versi/2026-12-26-tahap2`.

## Tahap 4. Dunia lebih hidup: SELESAI
Buih pantai, air yang makin gelap ke tengah, bunga, semak, dan layar awal yang tidak lagi menutupi pasukan.

## Tahap 5. Audit mekanik, tampilan, dan kelancaran: SELESAI
Mekaniknya diubah atas permintaan pemilik game: cara jalan, serang otomatis, jarak bangunan, tembok, wilayah, dan item +1. Rinciannya di `log-perubahan.md`, usulan berikutnya di `proposal-mekanik.md`.

## Tahap 6. Mesin (kalau perlu)
- Naik dari Three.js r128 ke versi terbaru, lalu warnanya disetel ulang
- Hitungan permainan dipindah ke jalur terpisah (Web Worker), supaya gambar tetap lancar saat perang besar
- Paling berisiko, jadi paling akhir

## Bukti pemeriksaan tahap 1 dan 2
- Versi terbaru dan versi baru dimainkan dengan acakan dan perintah yang sama: peta uji 13 menit, 4 kerajaan 20 menit, 12 kerajaan 15 menit. Keadaannya sama persis
- Catatan: rangka bangunan sekarang dibuat sekali per ukuran. Itu menggeser urutan angka acak yang juga dipakai three.js untuk menomori model, jadi pembandingan tahap 2 dilakukan dengan baris itu dimatikan
- Setelah tahap 1, enam sudut kamera sama persis piksel demi piksel
- Save dari versi pertama dan versi terbaru terbuka dan berjalan sama
- 36 layar (laptop dan HP) tanpa pesan error

| | Versi zip | Sekarang |
|---|---|---|
| Unduhan (kode + Three.js, tanpa font) | sekitar 360 KB | sekitar 290 KB |
| Waktu mulai di laptop | 547 ms | 586 ms |
| Lama satu langkah hitungan | 0,555 ms | 0,555 ms |

Belum dites: HP asli, dan main dengan teman lewat internet.

## Bukti pemeriksaan tahap 3
- Dimainkan bersama versi zip dengan acakan dan perintah yang sama: peta uji 13 menit, 4 kerajaan 20 menit, 12 kerajaan 15 menit. Keadaannya sama persis. Nomor model three.js dipisahkan dulu dengan `setara.mjs`
- Save dari versi pertama dan versi zip terbuka dan berjalan sama
- 36 layar, naga dan wyvern terbang, kapal jatuh, bayangan bangunan, dan pasukan latihan musuh: tanpa pesan error
- `index.html` bisa dibuka langsung dari folder

| | Tahap 2 | Tahap 3 |
|---|---|---|
| Perang 150 lawan 150 di laptop | 107 gambar per detik | 263 |
| Perang yang sama, prosesor diperlambat 5 kali | 10 gambar per detik | 21 |
| Perintah gambar saat perang | 1.293 | 83 |
| Segitiga saat perang | 378 ribu | 916 ribu |
| Unduhan (tanpa font) | 289 KB | 529 KB |
| Waktu mulai di laptop | 0,58 detik | 0,80 detik |

Lama satu langkah hitungan: 0,443 ms di versi zip dan 0,470 ms di tahap 3.

Belum dites: HP asli (yang ditiru hanya prosesornya, bukan kartu grafisnya), dan main dengan teman lewat internet.
