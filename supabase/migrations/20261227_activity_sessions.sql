-- Jadwal multi-sesi kegiatan: daftar tanggal dan waktu tiap sesi (jumlah bebas).
-- Aman dijalankan berulang kali; tidak mengubah atau menghapus data yang sudah ada.
-- Kegiatan lama tetap memakai tanggal dan waktunya sebagai Sesi 1.
-- Jalankan di Supabase: SQL Editor -> tempel -> Run.
alter table public.activities add column if not exists sessions jsonb not null default '[]'::jsonb;
