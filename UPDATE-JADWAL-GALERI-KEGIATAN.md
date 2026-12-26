# Pembaruan v7: jadwal multi-sesi, galeri foto, pencarian buku, dan tab halaman Kegiatan

## Yang berubah
1. **Jadwal multi-sesi** – di formulir kegiatan, tanggal dan waktu kini berupa daftar Sesi 1, Sesi 2, … dengan tombol "Tambah sesi" (tanpa batas). Kegiatan lama otomatis menjadi Sesi 1. Jumlah sesi di rekap mengikuti jadwal bila dikosongkan.
2. **Galeri foto pilihan** – foto otomatis diperkecil sebelum diunggah, maksimal 20 foto per kegiatan, plus kolom "Tautan folder Google Drive" yang tampil sebagai tombol "Lihat semua foto peserta".
3. **Tautan buku yang dibahas** – satu kotak pencarian (judul/penulis) dengan tombol panah untuk membuka seluruh daftar buku A–Z.
4. **Halaman Kegiatan** – tab Akan Datang / Telah Selesai / Semua, pencarian, filter tahun, ringkasan kartu, dan tombol "Muat lebih banyak".

## File yang berubah
- `src/components/Kegiatan.jsx`
- `src/lib/activityRecap.js`
- `src/lib/backend.js`
- `src/lib/imageCompress.js` (baru)
- `src/styles.css`
- `supabase/schema.sql`
- `supabase/migrations/20261227_activity_sessions.sql` (baru)

## Wajib setelah diunggah
Jalankan **sekali** isi `supabase/migrations/20261227_activity_sessions.sql` di SQL Editor Supabase.
(Jika `20261226_activity_recap.sql` belum pernah dijalankan, jalankan itu lebih dulu.)
Kedua SQL hanya menambah kolom; tidak ada data yang dihapus.
