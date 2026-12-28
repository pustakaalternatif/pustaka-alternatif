# Pembaruan v12: unggahan gambar diperkecil otomatis

- Gambar Ruang Ide dan sampul buku kini diperkecil otomatis saat diunggah (sisi terpanjang maks. 1600 px),
  sama seperti foto galeri kegiatan. Gambar berlatar transparan tetap transparan. Logo situs tidak diubah.
- Di daftar Ruang Ide, foto tegak atau persegi tetap tampil utuh; ruang kosong di sampingnya diisi
  versi lembut (kabur) dari foto yang sama.
- Panel admin menampilkan catatan ukuran yang disarankan: Ruang Ide mendatar 3:2 (sekitar 1200×800),
  sampul buku tegak 2:3 (sekitar 1000×1500).

File yang berubah: `src/main.jsx`, `src/lib/imageCompress.js`, `src/styles.css`. Tidak ada perubahan database.
Gambar yang sudah terunggah sebelumnya tidak diubah.
