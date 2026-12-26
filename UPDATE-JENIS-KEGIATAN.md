# Pembaruan v8: menu jenis kegiatan dan daftar bertanggal besar

## Yang berubah
1. **Halaman Kegiatan dua kolom** – menu jenis kegiatan di kiri (Semua Kegiatan, Interaksi dengan Penulis, Konferensi dan Diskusi, Riset dan Menulis, Wawancara dan Dialog, Arsip · Telah Selesai) dan daftar acara di kanan.
2. **Daftar ringkas bertanggal besar** – tanggal besar di kiri, lalu judul, waktu/jumlah sesi, tempat, dan pembicara. Deskripsi dan jadwal lengkap dibuka lewat "Lihat detail".
3. **Fokus Akan Datang** – tampilan awal hanya kegiatan mendatang; yang selesai ada di Arsip dan di halaman tiap jenis kegiatan.
4. **Panel admin** – formulir kegiatan punya pilihan "Jenis kegiatan".
5. Di HP, menu kiri menjadi deretan pilihan yang bisa digeser di bagian atas.

## File yang berubah
- `src/components/Kegiatan.jsx`
- `src/lib/activityRecap.js`
- `src/lib/backend.js`
- `src/styles.css`
- `supabase/schema.sql`
- `supabase/migrations/20261228_activity_category.sql` (baru)

## Wajib setelah diunggah
Jalankan **sekali** di SQL Editor Supabase:

    alter table public.activities add column if not exists category text not null default '';

(Jika SQL v6 `20261226_activity_recap.sql` dan v7 `20261227_activity_sessions.sql` belum pernah dijalankan, jalankan keduanya lebih dulu.)
Semua SQL hanya menambah kolom; tidak ada data yang dihapus.
