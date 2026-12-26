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

-- Operações. Se posicoes e watchlist já existem no projeto, rode só este bloco.
-- Pode rodar de novo: a tabela, as policies e os triggers são recriados sem apagar operações.

create table if not exists public.operacoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  ticker text not null check (ticker ~ '^[A-Z]{4}[0-9]{1,2}$'),
  tipo text not null check (tipo in ('compra', 'venda')),
  quantidade numeric not null check (quantidade > 0),
  preco numeric not null check (preco > 0),
  data date not null,
  created_at timestamptz not null default now()
);

create index if not exists operacoes_user_id_ticker_data_idx
  on public.operacoes (user_id, ticker, data);

alter table public.operacoes enable row level security;

revoke all on table public.operacoes from anon, authenticated;

grant select, insert, update, delete on table public.operacoes to authenticated;

drop policy if exists "operacoes_select_own" on public.operacoes;
create policy "operacoes_select_own"
  on public.operacoes
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "operacoes_insert_own" on public.operacoes;
create policy "operacoes_insert_own"
  on public.operacoes
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "operacoes_update_own" on public.operacoes;
create policy "operacoes_update_own"
  on public.operacoes
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "operacoes_delete_own" on public.operacoes;
create policy "operacoes_delete_own"
  on public.operacoes
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.operacoes_validar_linha()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.data > (timezone('America/Sao_Paulo', now()))::date then
    raise exception 'operacao_data_futura'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function public.operacoes_validar_linha() from public, anon, authenticated;

drop trigger if exists operacoes_validar_linha_before_write on public.operacoes;
create trigger operacoes_validar_linha_before_write
  before insert or update on public.operacoes
  for each row
  execute function public.operacoes_validar_linha();

create or replace function public.operacoes_saldo_nao_negativo()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid;
  v_ticker text;
  v_lock_a text;
  v_lock_b text;
  v_saldo numeric;
  r record;
begin
  if tg_op = 'DELETE' then
    v_user_id := old.user_id;
    v_ticker := old.ticker;
  else
    v_user_id := new.user_id;
    v_ticker := new.ticker;
  end if;

  v_lock_a := 'operacoes:' || v_user_id::text || ':' || v_ticker;

  if tg_op = 'UPDATE' and (old.user_id, old.ticker) is distinct from (new.user_id, new.ticker) then
    v_lock_b := 'operacoes:' || old.user_id::text || ':' || old.ticker;

    if v_lock_a < v_lock_b then
      perform pg_advisory_xact_lock(hashtextextended(v_lock_a, 0));
      perform pg_advisory_xact_lock(hashtextextended(v_lock_b, 0));
    else
      perform pg_advisory_xact_lock(hashtextextended(v_lock_b, 0));
      perform pg_advisory_xact_lock(hashtextextended(v_lock_a, 0));
    end if;
  else
    perform pg_advisory_xact_lock(hashtextextended(v_lock_a, 0));
  end if;

  for v_user_id, v_ticker in
    select distinct x.user_id, x.ticker
    from (
      select old.user_id as user_id, old.ticker as ticker
      where tg_op in ('UPDATE', 'DELETE')
      union
      select new.user_id, new.ticker
      where tg_op in ('INSERT', 'UPDATE')
    ) as x
  loop
    v_saldo := 0;

    for r in
      select tipo, quantidade
      from public.operacoes
      where user_id = v_user_id
        and ticker = v_ticker
      order by data, created_at, id
    loop
      if r.tipo = 'compra' then
        v_saldo := v_saldo + r.quantidade;
      else
        v_saldo := v_saldo - r.quantidade;
      end if;

      if v_saldo < 0 then
        raise exception 'operacao_saldo_negativo'
          using errcode = 'P0001';
      end if;
    end loop;
  end loop;

  if tg_op = 'DELETE' then
    return old;
  end if;

  return new;
end;
$$;

revoke all on function public.operacoes_saldo_nao_negativo() from public, anon, authenticated;

drop trigger if exists operacoes_saldo_after_write on public.operacoes;
create trigger operacoes_saldo_after_write
  after insert or update or delete on public.operacoes
  for each row
  execute function public.operacoes_saldo_nao_negativo();

insert into public.operacoes (
  user_id, ticker, tipo, quantidade, preco, data, created_at
)
select
  p.user_id,
  p.ticker,
  'compra',
  p.quantidade,
  p.preco_medio,
  (p.created_at at time zone 'America/Sao_Paulo')::date,
  p.created_at
from public.posicoes p
where not exists (
  select 1
  from public.operacoes o
  where o.user_id = p.user_id
    and o.ticker = p.ticker
);

-- Proventos. Se as tabelas anteriores já existem, rode só este bloco.
-- Pode rodar de novo: a tabela, as policies e o trigger são recriados sem apagar lançamentos.
-- SELECT e DELETE no Postgres só aceitam USING; WITH CHECK vale em INSERT e UPDATE.

create table if not exists public.proventos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  ticker text not null check (ticker ~ '^[A-Z]{4}[0-9]{1,2}$'),
  tipo text not null check (tipo in ('dividendo', 'jcp', 'rendimento')),
  valor numeric not null check (valor > 0),
  data date not null,
  created_at timestamptz not null default now()
);

create index if not exists proventos_user_id_data_idx
  on public.proventos (user_id, data);

alter table public.proventos enable row level security;

revoke all on table public.proventos from anon, authenticated;

grant select, insert, update, delete on table public.proventos to authenticated;

drop policy if exists "proventos_select_own" on public.proventos;
create policy "proventos_select_own"
  on public.proventos
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "proventos_insert_own" on public.proventos;
create policy "proventos_insert_own"
  on public.proventos
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "proventos_update_own" on public.proventos;
create policy "proventos_update_own"
  on public.proventos
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "proventos_delete_own" on public.proventos;
create policy "proventos_delete_own"
  on public.proventos
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.proventos_validar_linha()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.data > (timezone('America/Sao_Paulo', now()))::date then
    raise exception 'provento_data_futura'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function public.proventos_validar_linha() from public, anon, authenticated;

drop trigger if exists proventos_validar_linha_before_write on public.proventos;
create trigger proventos_validar_linha_before_write
  before insert or update on public.proventos
  for each row
  execute function public.proventos_validar_linha();

-- Alertas. Se as tabelas anteriores já existem, rode só este bloco.
-- Pode rodar de novo: a tabela, as policies e o trigger são recriados sem apagar alertas.
-- SELECT e DELETE no Postgres só aceitam USING; WITH CHECK vale em INSERT e UPDATE.

create table if not exists public.alertas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  ticker text not null check (ticker ~ '^[A-Z]{4}[0-9]{1,2}$'),
  condicao text not null check (condicao in ('acima', 'abaixo')),
  preco_alvo numeric not null check (preco_alvo > 0),
  ativo boolean not null default true,
  disparado_em timestamptz,
  visto_em timestamptz,
  created_at timestamptz not null default now(),
  constraint alertas_user_ticker_condicao_preco_key
    unique (user_id, ticker, condicao, preco_alvo)
);

create index if not exists alertas_user_id_ativo_idx
  on public.alertas (user_id, ativo);

alter table public.alertas enable row level security;

revoke all on table public.alertas from anon, authenticated;

grant select, insert, update, delete on table public.alertas to authenticated;

drop policy if exists "alertas_select_own" on public.alertas;
create policy "alertas_select_own"
  on public.alertas
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "alertas_insert_own" on public.alertas;
create policy "alertas_insert_own"
  on public.alertas
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "alertas_update_own" on public.alertas;
create policy "alertas_update_own"
  on public.alertas
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "alertas_delete_own" on public.alertas;
create policy "alertas_delete_own"
  on public.alertas
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.alertas_enforce_limit()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.ativo is not true then
    return new;
  end if;

  if tg_op = 'UPDATE' and old.ativo is true then
    return new;
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended('alertas:' || new.user_id::text, 0)
  );

  if (
    select count(*)
    from public.alertas
    where user_id = new.user_id
      and ativo = true
      and id is distinct from new.id
  ) >= 10 then
    raise exception 'alertas_limit'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function public.alertas_enforce_limit() from public, anon, authenticated;

drop trigger if exists alertas_limit_before_write on public.alertas;
create trigger alertas_limit_before_write
  before insert or update on public.alertas
  for each row
  execute function public.alertas_enforce_limit();
