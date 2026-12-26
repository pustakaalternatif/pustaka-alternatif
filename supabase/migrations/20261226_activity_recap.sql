-- Rekap kegiatan: tanda "telah selesai" dan isi rekap (data acara, kesimpulan, video, galeri foto, tautan buku).
-- Aman dijalankan berulang kali; tidak mengubah atau menghapus data yang sudah ada.
-- Jalankan di Supabase: SQL Editor -> tempel -> Run.
alter table public.activities add column if not exists is_finished boolean not null default false;
alter table public.activities add column if not exists recap jsonb not null default '{}'::jsonb;
