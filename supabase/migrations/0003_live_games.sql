-- =============================================================
-- Catan Leaderboard: live games
-- Run after 0002 (Supabase → SQL Editor → Run).
--
-- A live game is started by someone, shared by link, and joined by
-- people with accounts. When it ends, a player enters the results and it
-- becomes a normal row in public.games.
-- =============================================================

create table public.live_games (
  id                uuid primary key default gen_random_uuid(),
  expansion         text not null default 'base'
                    check (expansion in ('base', 'seafarers', 'cities_knights',
                                         'traders_barbarians', 'explorers_pirates', 'other')),
  location          text check (char_length(location) <= 80),
  created_by        uuid references auth.users (id) on delete set null default auth.uid(),
  started_at        timestamptz not null default now(),
  -- Set when the game is finished. Deleting the finished game deletes this too.
  finished_game_id  uuid unique references public.games (id) on delete cascade,
  finished_at       timestamptz
);
create index live_games_active_idx on public.live_games (started_at desc) where finished_game_id is null;

create table public.live_game_players (
  live_game_id  uuid not null references public.live_games (id) on delete cascade,
  player_id     uuid not null references public.players (id) on delete cascade,
  joined_at     timestamptz not null default now(),
  primary key (live_game_id, player_id)
);
create index live_game_players_player_idx on public.live_game_players (player_id);

alter table public.live_games        enable row level security;
alter table public.live_game_players enable row level security;

create policy "live games are viewable by everyone"
  on public.live_games for select to anon, authenticated using (true);
create policy "live game players are viewable by everyone"
  on public.live_game_players for select to anon, authenticated using (true);

grant select on public.live_games, public.live_game_players to anon, authenticated;
-- All writes go through the functions below.

-- ---------- Helpers (internal) ----------

create or replace function public._my_player_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.players where user_id = auth.uid();
$$;

-- The caller started the game or is playing in it.
create or replace function public._can_manage_live_game(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.live_games where id = p_id and created_by = auth.uid())
      or exists (
           select 1 from public.live_game_players l
           join public.players p on p.id = l.player_id
           where l.live_game_id = p_id and p.user_id = auth.uid()
         );
$$;

revoke execute on function public._my_player_id() from public, anon, authenticated;
revoke execute on function public._can_manage_live_game(uuid) from public, anon, authenticated;

-- ---------- API ----------

create or replace function public.start_live_game(p_expansion text, p_location text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me  uuid := public._my_player_id();
  v_id  uuid;
begin
  if auth.uid() is null then
    raise exception 'You must be logged in.' using errcode = '42501';
  end if;
  if v_me is null then
    raise exception 'Set up your player before starting a game.';
  end if;

  insert into public.live_games (expansion, location, created_by)
  values (coalesce(p_expansion, 'base'), nullif(btrim(p_location), ''), auth.uid())
  returning id into v_id;

  insert into public.live_game_players (live_game_id, player_id) values (v_id, v_me);
  return v_id;
end;
$$;

create or replace function public.join_live_game(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me     uuid := public._my_player_id();
  v_count  int;
begin
  if auth.uid() is null then
    raise exception 'You must be logged in.' using errcode = '42501';
  end if;
  if v_me is null then
    raise exception 'Set up your player before joining a game.';
  end if;

  perform 1 from public.live_games where id = p_id and finished_game_id is null for update;
  if not found then
    raise exception 'This game has finished or no longer exists.';
  end if;

  select count(*) into v_count from public.live_game_players where live_game_id = p_id;
  if v_count >= 8 then
    raise exception 'This game is full (8 players).';
  end if;

  insert into public.live_game_players (live_game_id, player_id)
  values (p_id, v_me)
  on conflict do nothing;
end;
$$;

create or replace function public.leave_live_game(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'You must be logged in.' using errcode = '42501';
  end if;
  if exists (select 1 from public.live_games where id = p_id and finished_game_id is not null) then
    raise exception 'This game has already finished.';
  end if;

  delete from public.live_game_players
   where live_game_id = p_id and player_id = public._my_player_id();

  -- Nobody left: drop the game.
  if not exists (select 1 from public.live_game_players where live_game_id = p_id) then
    delete from public.live_games where id = p_id and finished_game_id is null;
  end if;
end;
$$;

-- Anyone in the game (or who started it) can remove a player.
create or replace function public.remove_live_player(p_id uuid, p_player_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'You must be logged in.' using errcode = '42501';
  end if;
  if not public._can_manage_live_game(p_id) then
    raise exception 'Only players in this game can remove people from it.' using errcode = '42501';
  end if;
  if exists (select 1 from public.live_games where id = p_id and finished_game_id is not null) then
    raise exception 'This game has already finished.';
  end if;

  delete from public.live_game_players where live_game_id = p_id and player_id = p_player_id;
end;
$$;

create or replace function public.cancel_live_game(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'You must be logged in.' using errcode = '42501';
  end if;
  if not public._can_manage_live_game(p_id) then
    raise exception 'Only players in this game can cancel it.' using errcode = '42501';
  end if;

  delete from public.live_games where id = p_id and finished_game_id is null;
  if not found then
    raise exception 'This game has already finished.';
  end if;
end;
$$;

-- Record the result. p_players must cover exactly the players who joined.
-- Validation (winner has most VP, etc.) is done by save_game().
create or replace function public.finish_live_game(
  p_id               uuid,
  p_played_on        date,
  p_location         text,
  p_notes            text,
  p_expansion        text,
  p_winner_id        uuid,
  p_longest_road_id  uuid,
  p_largest_army_id  uuid,
  p_players          jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_joined  int;
  v_game    uuid;
begin
  if auth.uid() is null then
    raise exception 'You must be logged in.' using errcode = '42501';
  end if;
  if not public._can_manage_live_game(p_id) then
    raise exception 'Only players in this game can finish it.' using errcode = '42501';
  end if;

  perform 1 from public.live_games where id = p_id and finished_game_id is null for update;
  if not found then
    raise exception 'This game has already been finished.';
  end if;

  if p_players is null or jsonb_typeof(p_players) <> 'array' then
    raise exception 'Invalid player list.';
  end if;

  select count(*) into v_joined from public.live_game_players where live_game_id = p_id;
  if jsonb_array_length(p_players) <> v_joined or exists (
       select 1 from jsonb_array_elements(p_players) e
       where not exists (
         select 1 from public.live_game_players l
         where l.live_game_id = p_id and l.player_id = (e ->> 'player_id')::uuid)) then
    raise exception 'The players changed while you were entering results. Refresh and try again.';
  end if;

  v_game := public.save_game(null, p_played_on, p_location, p_notes, p_expansion,
                             p_winner_id, p_longest_road_id, p_largest_army_id, p_players);

  update public.live_games
     set finished_game_id = v_game, finished_at = now()
   where id = p_id;

  return v_game;
end;
$$;

revoke execute on function public.start_live_game(text, text) from public, anon;
revoke execute on function public.join_live_game(uuid) from public, anon;
revoke execute on function public.leave_live_game(uuid) from public, anon;
revoke execute on function public.remove_live_player(uuid, uuid) from public, anon;
revoke execute on function public.cancel_live_game(uuid) from public, anon;
revoke execute on function public.finish_live_game(uuid, date, text, text, text, uuid, uuid, uuid, jsonb) from public, anon;

grant execute on function public.start_live_game(text, text) to authenticated;
grant execute on function public.join_live_game(uuid) to authenticated;
grant execute on function public.leave_live_game(uuid) to authenticated;
grant execute on function public.remove_live_player(uuid, uuid) to authenticated;
grant execute on function public.cancel_live_game(uuid) to authenticated;
grant execute on function public.finish_live_game(uuid, date, text, text, text, uuid, uuid, uuid, jsonb) to authenticated;
