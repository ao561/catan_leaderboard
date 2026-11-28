-- =============================================================
-- Catan Leaderboard: add players to a live game
-- Run after 0005 (Supabase → SQL Editor → Run).
--
-- Lets the person who started a live game, or anyone already in it, add
-- other signed-up players (like picking players in "Record a past game"),
-- instead of everyone having to join from the link themselves.
-- =============================================================

create or replace function public.add_live_player(p_id uuid, p_player_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  if auth.uid() is null then
    raise exception 'You must be logged in.' using errcode = '42501';
  end if;
  if not public._can_manage_live_game(p_id) then
    raise exception 'Only players in this game can add people to it.' using errcode = '42501';
  end if;

  perform 1 from public.live_games where id = p_id and finished_game_id is null for update;
  if not found then
    raise exception 'This game has finished or no longer exists.';
  end if;

  if not exists (select 1 from public.players where id = p_player_id) then
    raise exception 'That player doesn''t exist.';
  end if;
  if not exists (select 1 from public.players where id = p_player_id and user_id is not null) then
    raise exception 'Only players with an account can be added to a live game.';
  end if;

  if exists (select 1 from public.live_game_players where live_game_id = p_id and player_id = p_player_id) then
    return; -- already in
  end if;

  select count(*) into v_count from public.live_game_players where live_game_id = p_id;
  if v_count >= 8 then
    raise exception 'This game is full (8 players).';
  end if;

  insert into public.live_game_players (live_game_id, player_id) values (p_id, p_player_id);
end;
$$;

revoke execute on function public.add_live_player(uuid, uuid) from public, anon;
grant execute on function public.add_live_player(uuid, uuid) to authenticated;
