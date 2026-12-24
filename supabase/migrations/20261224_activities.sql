-- Kegiatan: sesi/kelas bersama penulis, dengan tautan pendaftaran (mis. Google Form).
-- Aman dijalankan ulang. Jalankan di Supabase: SQL Editor -> tempel -> Run.
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  speaker text not null default '',
  description text not null default '',
  event_date date,
  time_note text not null default '',
  location text not null default '',
  registration_url text not null default '',
  status text not null default 'Draf' check (status in ('Draf', 'Terbit')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activities_registration_url_https check (registration_url = '' or registration_url ~* '^https://')
);
create index if not exists activities_event_date_idx on public.activities (event_date desc);

grant select on public.activities to anon;
grant select, insert, update, delete on public.activities to authenticated;
grant all on public.activities to service_role;

alter table public.activities enable row level security;

drop policy if exists activities_public_read on public.activities;
create policy activities_public_read on public.activities
  for select to anon, authenticated
  using (status = 'Terbit' or public.is_active_admin());

drop policy if exists activities_admin_insert on public.activities;
create policy activities_admin_insert on public.activities
  for insert to authenticated with check (public.is_active_admin());

drop policy if exists activities_admin_update on public.activities;
create policy activities_admin_update on public.activities
  for update to authenticated using (public.is_active_admin()) with check (public.is_active_admin());

drop policy if exists activities_admin_delete on public.activities;
create policy activities_admin_delete on public.activities
  for delete to authenticated using (public.is_active_admin());

-- Sesi pertama sebagai draf; lengkapi tautan Google Form dari panel admin.
insert into public.activities (title, speaker, description, status)
select 'Mendaras Polemik Kitab Suci', 'Mun’im Sirry',
       'Sesi membaca dan mendiskusikan buku Polemik Kitab Suci bersama penulisnya.', 'Draf'
where not exists (select 1 from public.activities);
