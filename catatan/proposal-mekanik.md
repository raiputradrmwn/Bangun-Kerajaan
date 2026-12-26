# Proposal dan daftar tugas (26 Desember 2026)

Semua di bawah ini **belum dikerjakan**. Angka dan aturannya masih usulan, jadi tanya dulu ke pemilik game sebelum mengubah keseimbangan.

| No | Tugas | Kenapa | Kode yang disentuh |
|---|---|---|---|
| 1 | Tes di HP asli dan main lewat internet | belum pernah dites | tidak ada |
| 2 | Tombol **Ulangi** untuk latihan otomatis | paling merepotkan sekarang, apalagi di HP | `main/perintah.ts`, `main/langkahBangunan.ts`, `antarmuka/panel.ts`, `main/simpan.ts`, `teman/siaran.ts` |
| 3 | Seimbangkan Prajurit dan Penyihir | Prajurit menang hampir terus | `data/unit.ts` |
| 4 | Bot Sulit memakai Tembok | tembok baru menguntungkan pemain saja | `bot/bot.ts`, `main/tembok.ts` |
| 5 | Jual item sisa | setelah +3, item kembar tidak berguna | `main/toko.ts`, `antarmuka/panel.ts`, `teman/siaran.ts` |
| 6 | Rombongan jalan sama cepat | Prajurit sampai jauh sebelum Mortar | `main/barisan.ts`, `main/langkah.ts` |

Semua alamat kode di atas ada di dalam `sumber/src`. Tugas 2 dan 5 sama-sama mengubah `panel.ts` dan `siaran.ts`, jadi sebaiknya dikerjakan orang yang sama atau bergantian.

## 1. Tes di HP asli dan lewat internet
Tidak perlu bisa coding.
- Main sendiri di HP sekitar 15 menit. Catat merek HP, bagian yang patah-patah, dan tombol yang susah ditekan
- Main berdua lewat **Main dengan teman**. Semua pemain harus memakai file `index.html` yang sama
- Coba tembok, gerbang, gabung item +1, dan memberi item ke pasukan lain

**Selesai kalau:** ada catatan apa yang rusak, lengkap dengan cara mengulanginya dan foto layarnya.

## 2. Tombol Ulangi
**Masalahnya:** antrean paling banyak 5, jadi pemain harus terus kembali ke Barak dan Balai.

**Usulan:** tombol **Ulangi** di kartu pasukan dan Pekerja.
- Selama menyala, bangunan itu melatih jenis yang sama terus-menerus
- Berhenti sebentar kalau emas, kayu, atau populasi kurang, lalu lanjut sendiri tanpa memunculkan pesan berulang
- Ada emas yang disisakan, misalnya 200, supaya pemain masih bisa membangun
- Pasukan baru langsung ke titik kumpul. Titik kumpulnya sudah ada di game

Latihan otomatis penuh, di mana game memilih sendiri pasukannya, tidak disarankan. Menyusun pasukan adalah inti permainannya.

**Selesai kalau:** tetap menyala setelah save dibuka lagi, bisa dipakai teman yang ikut bermain, dan emas tidak pernah minus.

## 3. Prajurit terlalu kuat dibanding harganya
Perang di tanah lapang dengan biaya yang sama, 2.700 emas dan kayu, empat kali tiap pasangan. Angkanya sisa pasukan pemenang.

| Pertarungan | Pemenang | Sisa |
|---|---|---|
| Prajurit lawan Penyihir | Prajurit | 70% |
| Prajurit lawan Pemanah | Prajurit | 66% |
| Prajurit lawan Mesin Pemanah | Prajurit | 26% |
| Prajurit lawan Mortar | hampir seri | 5% untuk Mortar |
| Pemanah lawan Penyihir | Pemanah | 39% |
| Pemanah lawan Mortar | Mortar | 60% |
| Pemanah lawan Mesin Pemanah | Mesin Pemanah | 71% |
| Penyihir lawan Mortar | Mortar | 79% |
| Penyihir lawan Mesin Pemanah | Mesin Pemanah | 67% |
| Mortar lawan Mesin Pemanah | Mortar | 15% |

Prajurit tidak butuh kayu dan hampir selalu menang, jadi pasukan lain kurang terpakai. Penyihir paling lemah.

**Usulan:** Prajurit 135 menjadi 150 emas, dan serangan Penyihir 14 menjadi 17.

**Selesai kalau:** `seimbang.mjs` dijalankan ulang dan selisihnya mengecil. Coba juga pasukan campuran, karena tabel ini hanya mengadu satu jenis lawan satu jenis.

## 4. Bot memakai Tembok
**Usulan:** Bot Sulit membangun tembok dan satu gerbang di sisi yang paling sering diserang, setelah ekonominya jalan.

**Selesai kalau:** pekerja bot masih bisa ke tambang dan hutan, pasukannya bisa keluar masuk, dan `rawat.mjs` 30 menit tidak menemukan pasukan yang tersangkut.

## 5. Jual item sisa
**Usulan:** item bisa dijual di Toko Item, misalnya 60 emas untuk item Normal yang harganya 200.

**Selesai kalau:** itemnya hilang sekali, emasnya masuk sekali, dan harga jual selalu di bawah harga beli.

## 6. Rombongan jalan dengan kecepatan yang sama
**Usulan:** satu rombongan mengikuti yang paling lambat, dan bisa dimatikan. Monster raid sudah berjalan seperti ini (`u.rp` di `main/raid.ts`), jadi bisa ditiru.

**Selesai kalau:** Prajurit dan Mortar tiba hampir bersamaan, dan pasukan yang disuruh mundur tetap lari secepat biasanya.

## Cara mulai
1. Pasang Node.js 22, lalu buka folder `sumber`
2. `npm ci` memasang paketnya
3. `npm run dev` menjalankan game di http://127.0.0.1:5199
4. `npm run cek` memeriksa tipe, `npm run build` membuat ulang `index.html`

Baca `sumber/BACA.md` dulu untuk susunan kodenya.

## Yang jangan dilanggar
- **Jangan mengubah `index.html` di folder utama langsung.** File itu hasil `npm run build` dan akan tertimpa
- **Save lama harus tetap terbuka.** Data baru di save selalu ditambah di ujung, dan daftar pohon, tambang, serta sarang di `MAPS` hanya boleh bertambah di ujung
- **Naikkan `VNET`** di `inti/kerajaan.ts` kalau aturan atau data yang dikirim ke teman berubah, supaya versi yang berbeda tidak bisa masuk satu room
- **Hasil akhirnya tetap satu file** yang bisa dibuka langsung
- Tulisan di game memakai bahasa Indonesia yang sederhana
- Satu tugas satu branch, dan jalankan alat uji di `catatan/alat` sebelum digabung

Alat ujinya dibuat untuk Windows dengan Chrome. Di Mac atau Linux, ubah dulu alamat Chrome dan pilihan `d3d11` di `catatan/alat/peramban.mjs`.

## Yang sudah diperiksa dan tidak perlu diubah
- **Banyak Rumah sebagai benteng:** Rumah level 3 memang bisa menyerang, tapi lemah. Empat Rumah level 3 tidak mengalahkan satu pun dari 6 prajurit penyerang
- **Banyak Barak atau Balai:** tidak dibatasi. Balai tambahan harus di dekat tambang bebas, dan jumlah pasukan tetap dibatasi populasi. Ini dinilai dari aturannya, belum dites khusus
- **Raid:** enam wave datang dan selesai sesuai aturan
