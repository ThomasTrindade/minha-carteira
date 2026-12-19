-- Rode este bloco no SQL Editor do projeto hospedado.

create table public.posicoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  ticker text not null check (ticker ~ '^[A-Z]{4}[0-9]{1,2}$'),
  quantidade numeric not null check (quantidade > 0),
  preco_medio numeric not null check (preco_medio > 0),
  created_at timestamptz not null default now(),
  constraint posicoes_user_id_ticker_key unique (user_id, ticker)
);

create index posicoes_user_id_idx on public.posicoes (user_id);

alter table public.posicoes enable row level security;

revoke all on table public.posicoes from anon, authenticated;

grant select, insert, update, delete on table public.posicoes to authenticated;

create policy "posicoes_select_own"
  on public.posicoes
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "posicoes_insert_own"
  on public.posicoes
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "posicoes_update_own"
  on public.posicoes
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "posicoes_delete_own"
  on public.posicoes
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
