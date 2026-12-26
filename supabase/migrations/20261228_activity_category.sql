-- Jenis kegiatan (menu di halaman Kegiatan). Hanya menambah satu kolom; tidak ada data yang dihapus.
alter table public.activities add column if not exists category text not null default '';
