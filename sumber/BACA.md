# Bangun Kerajaan: kode sumber

Three.js r128, TypeScript, Vite. Hasil akhirnya tetap satu file, `../index.html`, yang bisa dibuka langsung atau diunggah.

| Perintah | Gunanya |
|---|---|
| `npm run dev` | mencoba sambil mengubah kode, di http://127.0.0.1:5199 |
| `npm run build` | membuat ulang `../index.html` |
| `npm run cek` | memeriksa tipe TypeScript |

Jangan mengubah `../index.html` langsung, karena akan tertimpa saat build.

## Isi `src`

- `data` angka bangunan, unit, hero, item, dan aturan main
- `peta` bentuk pulau dan pencarian jalur
- `gambar` model, tekstur, cahaya, dan semua yang tampil. **Semua warna dunia ada di `gambar/warna.ts`**
- `tekstur` 17 gambar tekstur (WebP) yang ikut masuk ke `index.html`
- `main` ekonomi, bangunan, unit, monster, raid, simpan
- `tempur` HP, serangan, dan jurus
- `bot` kerajaan yang dijalankan komputer
- `antarmuka` panel, peta mini, lobi, bagan
- `teman` main bersama teman
- `suara` musik dan efek suara
- `inti` penghubung antar modul dan putaran utama

## Model dan tekstur

- `gambar/bentuk.ts` alat membuat model: kotak, atap, gumpal, dan `mk` yang menggabungkannya. Satu bagian ditulis `[bentuk, warna, letak, putaran, ukuran, bahan]`
- `gambar/gedung.ts` bangunan, `gambar/orang.ts` pasukan, `gambar/alam.ts` pohon dan batu, `gambar/model.ts` monster, mesin perang, dan item
- `gambar/tekstur.ts` memuat tekstur dan mencampur rumput, tanah, dan pasir
- `gambar/pasukan.ts` menggambar semua pasukan sekaligus. Unit dipasang dengan `tampil(u.m)` dan dilepas dengan `hilang(u.m)`, bukan `scene.add`
- Warna yang merahnya jauh lebih besar dari hijau dan birunya otomatis menjadi warna kerajaan. Jangan memakai merah seperti itu untuk hal lain
- Tekstur dilukis oleh `node alat/lukis.mjs`. Gambarnya abu-abu: nilai 128 berarti warna modelnya tidak berubah. Boleh diganti gambar lain dengan nama dan ukuran yang sama (tanah 512, yang lain 256 piksel)

## Aturan modul

- Urutan impor di `main.ts` penting: modul hanya boleh mengimpor modul di atasnya.
- `kini.x` adalah keadaan yang dipakai banyak modul. `nanti.x` adalah fungsi dari modul yang dimuat belakangan.
- `kini` sengaja berupa objek. Pernah dicoba dengan variabel langsung, dan satu langkah hitungan jadi sekitar 13% lebih lambat.
- Jenis bangunan baru selalu di akhir `B`, dan item baru di akhir `ITEM`. Kalau data yang dikirim ke teman berubah, naikkan `VNET` di `inti/kerajaan.ts`.
- Save mengingat pohon, tambang, dan sarang dari nomor urutnya. Daftar di `MAPS` hanya boleh bertambah di ujung.

## Alat uji (`../catatan/alat`)

- `samakan.mjs lama.html baru.html` memainkan dua versi dengan acakan dan perintah yang sama, lalu membandingkan keadaannya
- `simpanan.mjs asal.html lama.html baru.html` membuka save lama di versi baru
- `langkah.mjs 14 lama.html baru.html` mengukur lama satu langkah hitungan
- `lancar.mjs desktop lama.html baru.html` mengukur waktu mulai dan gambar per detik
- `perang.mjs desktop 1 file.html` mengukur perang 150 lawan 150. `hp 5` meniru HP dengan prosesor lima kali lebih lambat
- `galeri.mjs file.html hasil.png hall,u:soldier` memotret model dari dekat
- `mulai.mjs file.html` menunjukkan bagian yang lama saat game dibuka
- `khusus.mjs file.html folder` memotret naga, kapal jatuh, bayangan bangunan, dan pasukan latihan musuh
- `dunia.mjs file.html folder` memotret dunia 3D dari sudut yang tetap
- `potret.mjs file.html folder desktop,hp` memotret 18 layar

- `jalan.mjs`, `serang.mjs`, `tembok.mjs`, `wilayah.mjs`, `item.mjs`, `akhir.mjs` menguji aturan main satu per satu. `SK=nama` memilih sebagian
- `rawat.mjs file.html benih besar 30` memainkan game panjang dan memeriksa keadaan rusak tiap 2 detik
- `sentak.mjs`, `carisentak.mjs` mencari langkah hitungan yang terlalu lama
- `savelama.mjs lama.html baru.html` membandingkan isi save lama di versi baru
- `teman.mjs file.html` main bersama lewat sambungan tiruan, tanpa internet
- `ukuran.mjs`, `terpotong.mjs`, `dialog.mjs` memeriksa ukuran tulisan dan tombol di sembilan layar
- `seimbang.mjs file.html` mengadu pasukan dengan biaya yang sama

Sejak tahap 5 aturannya berubah, jadi `samakan.mjs` hanya berguna untuk membandingkan versi sesudah tahap 5.

Three.js memakai angka acak untuk menomori model. Kalau jumlah modelnya berbeda dari versi pembanding, siapkan dulu kedua file dengan `setara.mjs lama.html baru.html folder`, lalu bandingkan hasilnya dengan `samakan.mjs`.
