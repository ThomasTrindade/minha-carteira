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

-- Watchlist. Se posicoes já existe no projeto, rode só este bloco.

create table public.watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  ticker text not null check (ticker ~ '^[A-Z]{4}[0-9]{1,2}$'),
  created_at timestamptz not null default now(),
  constraint watchlist_user_id_ticker_key unique (user_id, ticker)
);

create index watchlist_user_id_idx on public.watchlist (user_id);

alter table public.watchlist enable row level security;

revoke all on table public.watchlist from anon, authenticated;

grant select, insert, update, delete on table public.watchlist to authenticated;

create policy "watchlist_select_own"
  on public.watchlist
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "watchlist_insert_own"
  on public.watchlist
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "watchlist_update_own"
  on public.watchlist
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "watchlist_delete_own"
  on public.watchlist
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.watchlist_enforce_limit()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  -- Serializa inserts do mesmo usuário para o teto de 10 valer também em corrida.
  perform pg_advisory_xact_lock(
    hashtextextended('watchlist:' || new.user_id::text, 0)
  );

  if (
    select count(*)
    from public.watchlist
    where user_id = new.user_id
  ) >= 10 then
    raise exception 'watchlist_limit'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function public.watchlist_enforce_limit() from public, anon, authenticated;

create trigger watchlist_limit_before_insert
  before insert on public.watchlist
  for each row
  execute function public.watchlist_enforce_limit();
