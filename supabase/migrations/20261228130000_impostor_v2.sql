-- Impostor v2: every game lives in a private schema that the Data API never exposes.
-- The browser cannot read it. The Next.js server goes through the functions below
-- and proves itself with GAME_SERVER_TOKEN (only its SHA-256 is stored here).

create schema if not exists impostor;
revoke all on schema impostor from public, anon, authenticated;

create table impostor.server_key (
  id boolean primary key default true check (id),
  token_sha256 text not null
);

create table impostor.games (
  id uuid primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  finished_at timestamptz,
  version integer not null default 0,
  ip_hash text not null,
  state jsonb not null
);
create index games_created_at_idx on impostor.games (created_at);
create index games_ip_created_idx on impostor.games (ip_hash, created_at);

-- One row per model, plus one row called 'human'.
create table impostor.stats (
  player text primary key,
  games integer not null default 0,
  wins integer not null default 0,
  points integer not null default 0,
  impostor_games integer not null default 0,
  impostor_wins integer not null default 0,
  votes integer not null default 0,
  correct_votes integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table impostor.server_key enable row level security;
alter table impostor.games enable row level security;
alter table impostor.stats enable row level security;

create function impostor.check_token(p_token text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from impostor.server_key
    where token_sha256 = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end $$;

-- Returns 'ok', 'ip_limit' or 'daily_limit'. The lock makes the count and insert atomic.
create function public.impostor_create(
  p_token text, p_id uuid, p_state jsonb, p_ip_hash text,
  p_per_hour integer, p_per_day integer
) returns text
language plpgsql security definer set search_path = '' as $$
begin
  perform impostor.check_token(p_token);
  perform pg_advisory_xact_lock(hashtext('impostor_create'));
  if (select count(*) from impostor.games
      where ip_hash = p_ip_hash and created_at > now() - interval '1 hour') >= p_per_hour then
    return 'ip_limit';
  end if;
  if (select count(*) from impostor.games
      where created_at > now() - interval '1 day') >= p_per_day then
    return 'daily_limit';
  end if;
  insert into impostor.games (id, state, ip_hash) values (p_id, p_state, p_ip_hash);
  return 'ok';
end $$;

create function public.impostor_load(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform impostor.check_token(p_token);
  return (select jsonb_build_object('state', state, 'version', version)
          from impostor.games where id = p_id);
end $$;

-- Optimistic save: false means another request moved the game first.
-- p_results is sent once, with the save that ends the game.
create function public.impostor_save(
  p_token text, p_id uuid, p_version integer, p_state jsonb, p_results jsonb default null
) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform impostor.check_token(p_token);
  update impostor.games
     set state = p_state, version = version + 1, updated_at = now(),
         finished_at = case when p_results is null then null else now() end
   where id = p_id and version = p_version and finished_at is null;
  if not found then return false; end if;

  if p_results is not null then
    insert into impostor.stats as s
      (player, games, wins, points, impostor_games, impostor_wins, votes, correct_votes)
    select r.player, 1, r.won::int, r.points, r.impostor::int,
           (r.impostor and r.won)::int, r.voted::int, r.voted_right::int
      from jsonb_to_recordset(p_results) as r(
        player text, won boolean, points integer,
        impostor boolean, voted boolean, voted_right boolean)
     order by r.player
    on conflict (player) do update set
      games = s.games + 1,
      wins = s.wins + excluded.wins,
      points = s.points + excluded.points,
      impostor_games = s.impostor_games + excluded.impostor_games,
      impostor_wins = s.impostor_wins + excluded.impostor_wins,
      votes = s.votes + excluded.votes,
      correct_votes = s.correct_votes + excluded.correct_votes,
      updated_at = now();
  end if;
  return true;
end $$;

create function public.impostor_scores(p_token text) returns setof impostor.stats
language plpgsql security definer set search_path = '' as $$
begin
  perform impostor.check_token(p_token);
  return query select * from impostor.stats;
end $$;

revoke all on function impostor.check_token(text) from public, anon, authenticated;
revoke all on function public.impostor_create(text, uuid, jsonb, text, integer, integer) from public, authenticated;
revoke all on function public.impostor_load(text, uuid) from public, authenticated;
revoke all on function public.impostor_save(text, uuid, integer, jsonb, jsonb) from public, authenticated;
revoke all on function public.impostor_scores(text) from public, authenticated;
grant execute on function public.impostor_create(text, uuid, jsonb, text, integer, integer) to anon;
grant execute on function public.impostor_load(text, uuid) to anon;
grant execute on function public.impostor_save(text, uuid, integer, jsonb, jsonb) to anon;
grant execute on function public.impostor_scores(text) to anon;
