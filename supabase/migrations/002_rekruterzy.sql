-- Partia H: baza kandydatów + metadane rekrutacji na kartach
-- Uruchom w Supabase → SQL Editor (idempotentne).

-- 1) Baza kandydatów (NAJPIERW — na nią pokazuje FK z kart)
create table if not exists public.kandydaci (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  imie text not null default '',
  nazwisko text not null default '',
  telefon text not null default '',
  email text not null default '',
  tagi text[] not null default '{}',
  cv text not null default '',
  notatki text not null default '',
  status text not null default 'nie wiadomo',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.kandydaci enable row level security;
create policy "kandydaci select" on public.kandydaci for select using (auth.uid() = user_id);
create policy "kandydaci insert" on public.kandydaci for insert with check (auth.uid() = user_id);
create policy "kandydaci update" on public.kandydaci for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "kandydaci delete" on public.kandydaci for delete using (auth.uid() = user_id);

-- 2) Metadane rekrutacji na kartach (PO tabeli kandydaci)
alter table public.karty add column if not exists klient text not null default '';
alter table public.karty add column if not exists pan_ty text not null default '';
alter table public.karty add column if not exists qm1 text not null default '';
alter table public.karty add column if not exists qm2 text not null default '';
alter table public.karty add column if not exists qm3 text not null default '';
alter table public.karty add column if not exists update text not null default '';
alter table public.karty add column if not exists aktywny boolean not null default true;
alter table public.karty add column if not exists kandydat_id uuid references public.kandydaci(id) on delete set null;
