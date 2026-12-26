# Pembaruan: Rekap Kegiatan (26 Desember 2026)

## Yang baru
- Halaman **Kegiatan** dibagi dua: **Akan Datang** dan **Telah Selesai**.
- Kegiatan yang sudah ditandai selesai menampilkan tombol **Lihat Rekap** (`/kegiatan/<id>`), berisi:
  Data Acara (jumlah peserta, jumlah sesi), Kesimpulan, Link Video (YouTube diputar langsung),
  Galeri Foto (foto peserta + nama), dan Tautan Buku (langsung ke checkout).
- **Admin → Kegiatan**: centang "Acara telah selesai" untuk membuka formulir rekap.

## Langkah pemasangan
1. Supabase → SQL Editor → jalankan `supabase/migrations/20261226_activity_recap.sql` (sekali, aman diulang).
2. Unggah/commit isi folder ini ke repositori GitHub; Cloudflare akan membangun ulang otomatis.

## Berkas yang berubah
- `src/components/Kegiatan.jsx`, `src/lib/activityRecap.js` (baru), `src/lib/backend.js`,
  `src/main.jsx`, `src/styles.css`, `supabase/schema.sql`,
  `supabase/migrations/20261226_activity_recap.sql` (baru), `public/manus-routes.json`

Foto galeri diunggah ke bucket `book-covers` yang sudah ada (PNG/JPG, maksimal 10 MB).
