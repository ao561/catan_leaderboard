-- =============================================================
-- Catan Leaderboard: database schema
-- Paste this whole file into Supabase → SQL Editor → Run.
-- It is safe to run on a fresh project only (it creates tables).
-- =============================================================

-- ---------- Tables ----------

-- A player is someone who appears in games. A player can exist before
-- that person signs up ("guest"); when they sign up they claim it.
create table public.players (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 1 and 30),
  color       text not null default 'red'
              check (color in ('red', 'blue', 'white', 'orange', 'green', 'brown')),
  user_id     uuid unique references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);
create unique index players_name_unique on public.players (lower(btrim(name)));

create table public.games (
  id               uuid primary key default gen_random_uuid(),
  played_on        date not null default current_date,
  location         text check (char_length(location) <= 80),
  notes            text check (char_length(notes) <= 2000),
  expansion        text not null default 'base'
                   check (expansion in ('base', 'seafarers', 'cities_knights',
                                        'traders_barbarians', 'explorers_pirates', 'other')),
  winner_id        uuid not null references public.players (id) on delete restrict,
  longest_road_id  uuid references public.players (id) on delete set null,
  largest_army_id  uuid references public.players (id) on delete set null,
  created_by       uuid references auth.users (id) on delete set null default auth.uid(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index games_played_on_idx on public.games (played_on desc);

create table public.game_players (
  game_id         uuid not null references public.games (id) on delete cascade,
  player_id       uuid not null references public.players (id) on delete restrict,
  victory_points  int  not null check (victory_points between 0 and 30),
  primary key (game_id, player_id)
);
create index game_players_player_idx on public.game_players (player_id);

-- ---------- Row Level Security ----------

alter table public.players      enable row level security;
alter table public.games        enable row level security;
alter table public.game_players enable row level security;

-- Anyone (even logged out) can view the leaderboard.
create policy "players are viewable by everyone"
  on public.players for select to anon, authenticated using (true);
create policy "games are viewable by everyone"
  on public.games for select to anon, authenticated using (true);
create policy "game players are viewable by everyone"
  on public.game_players for select to anon, authenticated using (true);

-- Logged-in users can create their own player, or unclaimed guest players.
create policy "users can add their own or guest players"
  on public.players for insert to authenticated
  with check (user_id is null or user_id = (select auth.uid()));

-- Users can rename/recolour themselves.
create policy "users can update their own player"
  on public.players for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Users can rename/recolour guests, but cannot claim one via a plain update
-- (claiming goes through claim_player() below).
create policy "users can update guest players"
  on public.players for update to authenticated
  using (user_id is null)
  with check (user_id is null);

-- No direct insert/update/delete on games or game_players: all writes go
-- through save_game() / delete_game(), which validate and check permissions.

grant select on public.players, public.games, public.game_players to anon, authenticated;
grant insert, update on public.players to authenticated;

-- ---------- Functions ----------

-- True if the current user recorded the game or played in it.
create or replace function public.can_edit_game(p_game_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
           select 1 from public.games g
           where g.id = p_game_id and g.created_by = auth.uid()
         )
      or exists (
           select 1
           from public.game_players gp
           join public.players p on p.id = gp.player_id
           where gp.game_id = p_game_id and p.user_id = auth.uid()
         );
$$;

-- Create (p_game_id = null) or update a game and its players atomically.
-- p_players is a JSON array: [{"player_id": "...", "victory_points": 10}, ...]
create or replace function public.save_game(
  p_game_id          uuid,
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
  v_uid        uuid := auth.uid();
  v_game_id    uuid;
  v_count      int;
  v_distinct   int;
  v_max_vp     int;
  v_winner_vp  int;
begin
  if v_uid is null then
    raise exception 'You must be logged in to record a game.' using errcode = '42501';
  end if;

  if p_players is null or jsonb_typeof(p_players) <> 'array' then
    raise exception 'Invalid player list.';
  end if;

  select count(*),
         count(distinct (e ->> 'player_id')::uuid),
         max((e ->> 'victory_points')::int)
    into v_count, v_distinct, v_max_vp
  from jsonb_array_elements(p_players) e;

  if v_count < 2 or v_count > 8 then
    raise exception 'A game needs between 2 and 8 players.';
  end if;
  if v_distinct <> v_count then
    raise exception 'Each player can only appear once in a game.';
  end if;

  select (e ->> 'victory_points')::int
    into v_winner_vp
  from jsonb_array_elements(p_players) e
  where (e ->> 'player_id')::uuid = p_winner_id;

  if v_winner_vp is null then
    raise exception 'The winner must be one of the players.';
  end if;
  if v_winner_vp < v_max_vp then
    raise exception 'The winner must have the most victory points.';
  end if;

  if p_longest_road_id is not null and not exists (
       select 1 from jsonb_array_elements(p_players) e
       where (e ->> 'player_id')::uuid = p_longest_road_id) then
    raise exception 'Longest Road must be held by one of the players.';
  end if;
  if p_largest_army_id is not null and not exists (
       select 1 from jsonb_array_elements(p_players) e
       where (e ->> 'player_id')::uuid = p_largest_army_id) then
    raise exception 'Largest Army must be held by one of the players.';
  end if;

  if p_game_id is null then
    insert into public.games (played_on, location, notes, expansion, winner_id,
                              longest_road_id, largest_army_id, created_by)
    values (coalesce(p_played_on, current_date), nullif(btrim(p_location), ''),
            nullif(btrim(p_notes), ''), coalesce(p_expansion, 'base'), p_winner_id,
            p_longest_road_id, p_largest_army_id, v_uid)
    returning id into v_game_id;
  else
    if not exists (select 1 from public.games where id = p_game_id) then
      raise exception 'Game not found.';
    end if;
    if not public.can_edit_game(p_game_id) then
      raise exception 'Only players in this game (or whoever recorded it) can edit it.'
        using errcode = '42501';
    end if;

    update public.games
       set played_on       = coalesce(p_played_on, played_on),
           location        = nullif(btrim(p_location), ''),
           notes           = nullif(btrim(p_notes), ''),
           expansion       = coalesce(p_expansion, expansion),
           winner_id       = p_winner_id,
           longest_road_id = p_longest_road_id,
           largest_army_id = p_largest_army_id,
           updated_at      = now()
     where id = p_game_id;

    delete from public.game_players where game_id = p_game_id;
    v_game_id := p_game_id;
  end if;

  insert into public.game_players (game_id, player_id, victory_points)
  select v_game_id, (e ->> 'player_id')::uuid, (e ->> 'victory_points')::int
  from jsonb_array_elements(p_players) e;

  return v_game_id;
end;
$$;

create or replace function public.delete_game(p_game_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'You must be logged in.' using errcode = '42501';
  end if;
  if not public.can_edit_game(p_game_id) then
    raise exception 'Only players in this game (or whoever recorded it) can delete it.'
      using errcode = '42501';
  end if;
  delete from public.games where id = p_game_id;
end;
$$;

-- Link an unclaimed guest player to the current user.
create or replace function public.claim_player(p_player_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'You must be logged in.' using errcode = '42501';
  end if;
  if exists (select 1 from public.players where user_id = v_uid) then
    raise exception 'You already have a player.';
  end if;
  update public.players set user_id = v_uid
   where id = p_player_id and user_id is null;
  if not found then
    raise exception 'That player has already been claimed.';
  end if;
end;
$$;

revoke execute on function public.can_edit_game(uuid) from public, anon;
revoke execute on function public.save_game(uuid, date, text, text, text, uuid, uuid, uuid, jsonb) from public, anon;
revoke execute on function public.delete_game(uuid) from public, anon;
revoke execute on function public.claim_player(uuid) from public, anon;

grant execute on function public.can_edit_game(uuid) to authenticated;
grant execute on function public.save_game(uuid, date, text, text, text, uuid, uuid, uuid, jsonb) to authenticated;
grant execute on function public.delete_game(uuid) to authenticated;
grant execute on function public.claim_player(uuid) to authenticated;
