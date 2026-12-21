-- 1. Buat tabel database `files`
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

-- 2. Aturan akses tabel (publik boleh baca & upload berkas)
alter table public.files enable row level security;

drop policy if exists "Publik boleh lihat berkas" on public.files;
create policy "Publik boleh lihat berkas"
  on public.files for select
  using (true);

drop policy if exists "Publik boleh tambah berkas" on public.files;
create policy "Publik boleh tambah berkas"
  on public.files for insert
  with check (true);

-- 3. Buat bucket penyimpanan `files` (public)
insert into storage.buckets (id, name, public)
values ('files', 'files', true)
on conflict (id) do update set public = true;

-- 4. Aturan akses storage (publik boleh download & upload file)
drop policy if exists "Publik boleh download file" on storage.objects;
create policy "Publik boleh download file"
  on storage.objects for select
  using (bucket_id = 'files');

drop policy if exists "Publik boleh upload file" on storage.objects;
create policy "Publik boleh upload file"
  on storage.objects for insert
  with check (bucket_id = 'files');
