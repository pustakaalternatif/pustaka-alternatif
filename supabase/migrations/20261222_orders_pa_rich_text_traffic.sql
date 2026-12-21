-- Pustaka Alternatif Indonesia: Safe additive migration (2026-12-22)
-- Aman dijalankan di database Supabase yang sudah berisi data:
-- TIDAK menghapus atau menimpa data buku, penulis, kategori, pengaturan situs, admin, maupun pesanan.
--
-- Mencakup:
-- 1. Sequence & RPC place_order() untuk nomor pesanan sistematis PA-1, PA-2, ...
-- 2. Relaksasi policy insert pesanan agar kolom location opsional.
-- 3. Tabel & RPC trafik pengunjung harian (site_daily_traffic) tersimpan permanen di Supabase (zona waktu WIB / Asia/Jakarta).

-- ---------------------------------------------------------------------------
-- 1. Systematic order numbering (PA-1, PA-2, ...)
-- ---------------------------------------------------------------------------
create sequence if not exists public.order_number_seq start with 1 increment by 1 minvalue 1;

do $$
declare
  max_pa_num bigint := 0;
  existing_count bigint := 0;
  next_start bigint := 1;
begin
  select coalesce(max(substring(id from '^PA-([0-9]+)$')::bigint), 0)
    into max_pa_num
    from public.orders;

  select count(*) into existing_count from public.orders;

  next_start := greatest(max_pa_num, existing_count) + 1;
  if next_start > 1 then
    perform setval('public.order_number_seq', next_start - 1, true);
  end if;
end;
$$;

-- Relax location requirement on direct insert policy as well
drop policy if exists orders_public_create_validated on public.orders;
create policy orders_public_create_validated on public.orders
  for insert to anon, authenticated
  with check (
    status = 'Baru'
    and quantity between 1 and 99
    and unit_price_idr > 0
    and total_price_idr = unit_price_idr * quantity
    and length(btrim(name)) between 2 and 120
    and length(btrim(phone)) between 7 and 24
    and length(btrim(address)) between 5 and 500
    and length(btrim(coalesce(location, ''))) <= 2048
    and length(coalesce(note, '')) <= 1000
    and exists (
      select 1
      from public.books b
      where b.id = book_id
        and b.status = 'Telah terbit'
        and b.price_idr = unit_price_idr
        and b.slug = book_slug
        and b.title = book_title
        and b.author_name = book_author
    )
  );

create or replace function public.place_order(
  p_book_id bigint,
  p_quantity integer,
  p_name text,
  p_phone text,
  p_address text,
  p_location text default '',
  p_note text default ''
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_book public.books%rowtype;
  v_name text := btrim(coalesce(p_name, ''));
  v_phone text := btrim(coalesce(p_phone, ''));
  v_address text := btrim(coalesce(p_address, ''));
  v_location text := btrim(coalesce(p_location, ''));
  v_note text := btrim(coalesce(p_note, ''));
  v_order_id text;
  v_total bigint;
  v_inserted public.orders%rowtype;
begin
  if p_quantity is null or p_quantity < 1 or p_quantity > 99 then
    raise exception 'Jumlah buku harus antara 1 dan 99.';
  end if;
  if length(v_name) < 2 or length(v_name) > 120 then
    raise exception 'Nama lengkap harus antara 2 hingga 120 karakter.';
  end if;
  if length(v_phone) < 7 or length(v_phone) > 24 then
    raise exception 'Nomor WhatsApp harus antara 7 hingga 24 karakter.';
  end if;
  if length(v_address) < 5 or length(v_address) > 500 then
    raise exception 'Alamat pengiriman harus antara 5 hingga 500 karakter.';
  end if;
  if length(v_location) > 2048 then
    raise exception 'Tautan/lokasi terlalu panjang.';
  end if;
  if length(v_note) > 1000 then
    raise exception 'Catatan maksimal 1000 karakter.';
  end if;

  select * into v_book
  from public.books
  where id = p_book_id;

  if not found then
    raise exception 'Buku tidak ditemukan.';
  end if;
  if v_book.status <> 'Telah terbit' then
    raise exception 'Buku belum dapat dipesan.';
  end if;
  if v_book.price_idr is null or v_book.price_idr < 1 then
    raise exception 'Harga buku belum ditetapkan oleh admin.';
  end if;

  if v_location = '' then
    v_location := v_address;
  end if;

  v_total := v_book.price_idr * p_quantity;
  v_order_id := 'PA-' || nextval('public.order_number_seq')::text;

  insert into public.orders (
    id,
    book_id,
    book_slug,
    book_title,
    book_author,
    unit_price_idr,
    total_price_idr,
    quantity,
    name,
    phone,
    address,
    location,
    note,
    status,
    created_at
  ) values (
    v_order_id,
    v_book.id,
    v_book.slug,
    v_book.title,
    v_book.author_name,
    v_book.price_idr,
    v_total,
    p_quantity,
    v_name,
    v_phone,
    v_address,
    v_location,
    v_note,
    'Baru',
    now()
  )
  returning * into v_inserted;

  return v_inserted;
end;
$$;

revoke all on function public.place_order(bigint, integer, text, text, text, text, text) from public;
grant execute on function public.place_order(bigint, integer, text, text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Persistent visitor traffic in Supabase (WIB / Asia/Jakarta)
-- ---------------------------------------------------------------------------
create table if not exists public.site_daily_traffic (
  visit_date date primary key,
  visits bigint not null default 0,
  unique_visitors bigint not null default 0,
  total_duration_seconds bigint not null default 0,
  duration_samples bigint not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.site_daily_visitors (
  visit_date date not null,
  visitor_id text not null,
  created_at timestamptz not null default now(),
  primary key (visit_date, visitor_id)
);

create index if not exists site_daily_traffic_date_idx on public.site_daily_traffic(visit_date desc);

alter table public.site_daily_traffic enable row level security;
alter table public.site_daily_visitors enable row level security;

revoke all on public.site_daily_traffic from anon, authenticated;
grant select on public.site_daily_traffic to authenticated;
revoke all on public.site_daily_visitors from anon, authenticated;

drop policy if exists site_daily_traffic_admin_read on public.site_daily_traffic;
create policy site_daily_traffic_admin_read on public.site_daily_traffic
  for select to authenticated
  using (public.is_active_admin());

create or replace function public.record_site_visit(p_visitor_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_visitor text := left(btrim(coalesce(p_visitor_id, '')), 120);
  v_is_new_unique integer := 0;
begin
  if length(v_visitor) >= 4 then
    insert into public.site_daily_visitors (visit_date, visitor_id)
    values (v_today, v_visitor)
    on conflict (visit_date, visitor_id) do nothing;

    if found then
      v_is_new_unique := 1;
    end if;
  end if;

  insert into public.site_daily_traffic (visit_date, visits, unique_visitors, updated_at)
  values (v_today, 1, v_is_new_unique, now())
  on conflict (visit_date) do update
  set visits = public.site_daily_traffic.visits + 1,
      unique_visitors = public.site_daily_traffic.unique_visitors + excluded.unique_visitors,
      updated_at = now();
end;
$$;

create or replace function public.record_visit_duration(p_seconds integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_sec integer := greatest(1, least(1800, coalesce(p_seconds, 0)));
begin
  if v_sec < 1 then
    return;
  end if;

  insert into public.site_daily_traffic (visit_date, visits, unique_visitors, total_duration_seconds, duration_samples, updated_at)
  values (v_today, 0, 0, v_sec, 1, now())
  on conflict (visit_date) do update
  set total_duration_seconds = public.site_daily_traffic.total_duration_seconds + excluded.total_duration_seconds,
      duration_samples = public.site_daily_traffic.duration_samples + 1,
      updated_at = now();
end;
$$;

revoke all on function public.record_site_visit(text) from public;
grant execute on function public.record_site_visit(text) to anon, authenticated;

revoke all on function public.record_visit_duration(integer) from public;
grant execute on function public.record_visit_duration(integer) to anon, authenticated;
