# Konsep mode baru: Bertahan Malam (26 Desember 2026)

Status: **usulan, belum dikerjakan.** Angka di sini angka awal, nanti disetel lewat tes.

## Intinya
Siang untuk membangun dan menjelajah, malam untuk bertahan. Tiap malam monsternya makin banyak. **Permainan selesai kalau Balai Utama terakhir hancur.** Skornya jumlah malam yang dilewati, dan masuk leaderboard.

Mode sekarang (perang antar kerajaan) tetap ada, jadi save lama aman.

## Kenapa yang sekarang membosankan
- Wave cuma 6 kali, lalu habis
- Tiap wave hanya 2 sampai 4 monster, jeda 5 menit
- Yang melawan malah semua pekerja, jadi ekonomi berhenti
- Hero paling banyak 2, dan tidak ada alasan kuat untuk keluar kota
- Tidak ada skor, jadi tidak ada yang dikejar

## Yang ditiru dari 99 Nights in the Forest
| Di 99 Nights | Di game kita |
|---|---|
| Siang cari barang, malam bertahan | Siang bangun dan jelajah, malam wave |
| Api unggun: tempat aman, perlu bahan bakar, bisa dinaikkan | **Api Balai**: menerangi kota, membakar kayu tiap malam, makin terang saat Balai naik level |
| Menyelamatkan 4 anak hilang, tapi harinya maju dan game makin sulit | **Menyelamatkan 3 hero** yang ditawan monster. Tiap hero bebas, wave berikutnya lebih berat |
| Rusa mengejar tiap malam, kelompok pemuja menyerbu berkala | Wave tiap malam, boss tiap 5 malam |
| Peti di hutan | Peti di peta, isinya baru lagi tiap pagi |
| Berbagi peran saat main bareng | Ada yang jaga, ada yang keliling |

Yang ditiru hanya idenya. Nama, model, dan gambarnya tetap buatan sendiri.

## Waktu: tidak dibatasi, tapi ada garis finis
- Siang 3 menit, malam 1,5 menit. Hari pertama 5 menit supaya sempat membangun
- **Malam ke-10 = MENANG**, setelah mengalahkan boss besar. Sekitar 47 menit
- Setelah itu boleh berhenti, atau lanjut ke **malam tanpa akhir** untuk mengejar leaderboard
- Tiap pagi tersimpan sendiri, jadi bisa dilanjutkan besok
- Kalau semua monster habis sebelum pagi, malamnya langsung selesai

Jadi yang mau main sebentar tetap punya akhir, dan yang mau pamer skor tetap bisa terus.

## Wave
| Malam | Kira-kira isinya | Catatan |
|---|---|---|
| 1 | 8 monster lemah | dari satu arah |
| 3 | 14 monster | dari dua arah |
| 5 | 12 monster + boss Golem Batu atau Orc General | boss pertama |
| 10 | 25 monster + boss Behemoth | tanda menang |
| 15 | 35 monster + 2 boss | dari semua arah |
| 20 | 45 monster + Naga Api | |
| 25 ke atas | paling banyak 60 sekaligus | jumlahnya berhenti, HP dan serangannya yang naik |

- Batas 60 supaya HP tidak patah-patah
- Arah datangnya diberi tahu saat senja, jadi sempat menyiapkan pertahanan
- Ada **malam khusus** supaya tidak sama terus: malam badai (api boros), malam terbang (butuh Pemanah), malam perampok (mengincar gudang), malam bulan merah (monster dua kali lipat, hadiahnya juga)

## Siapa yang bertahan
- **Pekerja tidak bertarung lagi.** Saat senja mereka masuk ke Balai dan Rumah, paginya kerja lagi sendiri
- **Barak yang bertahan.** Tiap Barak mengeluarkan 4 Penjaga gratis saat senja, dan mereka pulang saat pagi. Balai naik level, Penjaganya makin kuat
- Tiap pasukan dan hero punya tiga tombol:
  - **Jaga**: diam di satu titik dan menyerang yang mendekat
  - **Keliling**: siang berburu dan ambil peti di sekitar kota, senja pulang sendiri
  - **Ikut hero**: seperti sekarang

Jadi sebagian menjaga kota, sebagian menjelajah, tanpa harus diperintah satu-satu.

## Pertahanan
- Tembok bisa naik sampai level 3
- **Obor:** pasukan di dalam cahaya menyerang lebih kuat. Kalau kayu habis dan api padam, kota gelap dan monster lebih berani
- **Jebakan:** duri dan parit api di depan gerbang
- Menara bisa naik level. Sekarang hanya ada satu tingkat
- Tiap pagi tersedia tombol **Perbaiki semua**

## Hero
- Dari paling banyak 2 menjadi 4: pilih satu di awal, tiga lagi diselamatkan
- Level maksimum dari 10 menjadi 20
- Tiap hero dapat satu **jurus besar** yang ditekan sendiri. Contoh: Kesatria memancing semua musuh, Pemburu menghujani panah, Ahli Sihir memanggil badai petir, Tabib menghidupkan pasukan
- Hero yang gugur hidup lagi saat pagi

## Item dan berkah
- Item dari 27 menjadi sekitar 45, termasuk yang khusus dari boss
- **Set:** memakai 2 atau 3 item satu set memberi bonus
- **Berkah pagi:** tiap pagi pilih 1 dari 3 kartu acak, misalnya "Menara menembak dua panah" atau "Penjaga bertambah 2". Ini yang membuat tiap permainan terasa beda

## Main bareng
- Sampai 4 orang di satu pulau, semua sekutu melawan monster
- Jumlah monster mengikuti jumlah pemain
- Balai teman hancur tapi masih ada yang bertahan: paginya dia bisa membangun lagi
- Selesai kalau semua Balai hancur

## Login Google, save, dan leaderboard
- Tetap bisa main tanpa login. Login hanya untuk save di internet dan leaderboard
- Yang tampil hanya nama panggilan pilihan sendiri. Email tidak pernah tampil
- Leaderboard: sendiri, berdua, dan berempat. Ada papan mingguan dan sepanjang masa
- Urutannya: jumlah malam, lalu monster yang dikalahkan
- **Tantangan mingguan:** semua orang mendapat peta dan wave yang sama, jadi adil
- Game berjalan di browser pemain, jadi skor tetap mungkin dicurangi. Server menolak skor yang mustahil, misalnya 20 malam dalam 5 menit, tapi tidak bisa 100% aman

**Yang dipakai:** Vercel untuk websitenya, Supabase untuk login dan data. Paket gratis keduanya cukup untuk main dengan teman, dengan catatan:
- Paket gratis Vercel hanya untuk yang tidak menghasilkan uang
- Proyek gratis Supabase berhenti sendiri kalau seminggu tidak dipakai, dan harus dinyalakan lagi

## Urutan pengerjaan
| Tahap | Isi | Yang dibutuhkan dari pemilik |
|---|---|---|
| A | Versi sekarang naik ke Vercel, supaya HP asli dan main lewat internet bisa dites | login Vercel |
| B | Siang malam, wave tanpa akhir, Penjaga dari Barak, tombol Jaga dan Keliling, layar skor | tidak ada |
| C | Hero ditawan, jurus besar, item baru, berkah pagi, boss, obor, jebakan, menara naik level | tidak ada |
| D | Login Google, save di internet, leaderboard, tantangan mingguan | akun Supabase dan izin login Google |
| E | Main bareng 4 orang dan penyeimbangan | teman untuk tes |

Tahap B sudah bisa dimainkan sendiri, jadi kelihatan dulu seru atau tidaknya sebelum lanjut.

## Pengaruh ke tugas teman
- **Tetap jalan:** tes HP dan internet, tombol Ulangi, rombongan sama cepat
- **Tahan dulu:** seimbangkan pasukan, tembok untuk bot, dan jual item, karena semuanya tersentuh konsep ini

## Sumber
- Pola siang malam, api, dan penyelamatan: [panduan bertahan](https://ddingpy.github.io/mynote/posts/99-nights-in-the-forest-roblox-survival-guide), blog pemain
- Empat anak hilang dan serangan pemuja: [PC Gamer](https://www.pcgamer.com/games/roblox/99-nights-in-the-forest-tips), dibaca dari ringkasan pencarian
- Siang 3 menit dan malam 1,5 menit: ringkasan pencarian dari situs penggemar. Ada sumber lain yang menyebut angka berbeda
- [Aturan paket gratis Vercel](https://vercel.com/docs/limits/fair-use-guidelines) dan [harga Supabase](https://supabase.com/pricing)
