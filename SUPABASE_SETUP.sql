-- Jalankan script ini di Supabase -> SQL Editor -> New Query

create table if not exists public.files (
  id uuid default gen_random_uuid() primary key,
  slug text unique not null,
  name text not null,
  size bigint not null default 0,
  ext text not null default 'FILE',
  is_image boolean not null default false,
  storage_path text not null,
  public_url text not null,
  created_at timestamptz not null default now()
);

-- Izinkan akses baca & upload publik (mirip file host tanpa login)
alter table public.files enable row level security;

create policy "Publik boleh lihat berkas"
  on public.files for select
  using (true);

create policy "Publik boleh tambah berkas"
  on public.files for insert
  with check (true);
