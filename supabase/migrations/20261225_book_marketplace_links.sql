-- Tautan produk Shopee dan Tokopedia per buku (opsional).
-- Aman dijalankan berulang kali; tidak mengubah atau menghapus data yang sudah ada.
alter table public.books add column if not exists shopee_url text;
alter table public.books add column if not exists tokopedia_url text;
alter table public.books drop constraint if exists books_shopee_url_https;
alter table public.books add constraint books_shopee_url_https
  check (shopee_url is null or shopee_url = '' or shopee_url ~ '^https://');
alter table public.books drop constraint if exists books_tokopedia_url_https;
alter table public.books add constraint books_tokopedia_url_https
  check (tokopedia_url is null or tokopedia_url = '' or tokopedia_url ~ '^https://');
