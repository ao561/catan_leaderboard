-- =============================================================
-- Catan Leaderboard: claim links + merging players
-- Run after 0001_initial_schema.sql (Supabase → SQL Editor → Run).
-- =============================================================

-- ---------- Claim tokens ----------

-- One secret token per guest player. Kept in its own table with no
-- select policy, so it is never readable through the public API; it is
-- only handed out by get_claim_token() below.
create table public.player_claim_tokens (
  player_id   uuid primary key references public.players (id) on delete cascade,
  token       uuid not null unique default gen_random_uuid(),
  created_at  timestamptz not null default now()
);
alter table public.player_claim_tokens enable row level security;
revoke all on public.player_claim_tokens from anon, authenticated;

-- Every guest gets a token when created...
create or replace function public.create_claim_token()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.user_id is null then
    insert into public.player_claim_tokens (player_id) values (new.id)
    on conflict (player_id) do nothing;
  end if;
  return new;
end;
$$;
revoke execute on function public.create_claim_token() from public, anon, authenticated;

create trigger players_create_claim_token
  after insert on public.players
  for each row execute function public.create_claim_token();

-- ...including guests that already exist.
insert into public.player_claim_tokens (player_id)
select id from public.players where user_id is null
on conflict (player_id) do nothing;

-- The open "claim any guest" function is replaced by claim links.
drop function if exists public.claim_player(uuid);

-- ---------- Merging (internal) ----------

-- Moves every game from p_source to p_target, then deletes p_source.
-- Not callable from the API; used by merge_guests() and claim_with_token().
create or replace function public._merge_player(p_source uuid, p_target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shared int;
begin
  if p_source = p_target then
    raise exception 'Cannot merge a player into themselves.';
  end if;

  select count(*) into v_shared
  from public.game_players a
  join public.game_players b on a.game_id = b.game_id
  where a.player_id = p_source and b.player_id = p_target;

  if v_shared > 0 then
    raise exception 'These players were both in % game(s) together, so they can''t be the same person. Fix those games first.', v_shared;
  end if;

  update public.game_players set player_id = p_target where player_id = p_source;
  update public.games set winner_id = p_target where winner_id = p_source;
  update public.games set longest_road_id = p_target where longest_road_id = p_source;
  update public.games set largest_army_id = p_target where largest_army_id = p_source;
  delete from public.players where id = p_source;
end;
$$;
revoke execute on function public._merge_player(uuid, uuid) from public, anon, authenticated;

-- ---------- API functions ----------

-- Returns a guest's claim token. Only users who already have a player can
-- fetch tokens (so a brand-new account can't look one up and claim it).
create or replace function public.get_claim_token(p_player_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token uuid;
begin
  if not exists (select 1 from public.players where user_id = auth.uid()) then
    raise exception 'Set up your own player before sharing claim links.' using errcode = '42501';
  end if;

  select t.token into v_token
  from public.player_claim_tokens t
  join public.players p on p.id = t.player_id
  where t.player_id = p_player_id and p.user_id is null;

  if v_token is null then
    raise exception 'That player has already been claimed.';
  end if;
  return v_token;
end;
$$;

-- Public preview of the guest behind a claim link (the token is the secret).
create or replace function public.get_claim_preview(p_token uuid)
returns table (id uuid, name text, color text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.color
  from public.player_claim_tokens t
  join public.players p on p.id = t.player_id
  where t.token = p_token and p.user_id is null;
$$;

-- Use a claim link. If the caller has no player yet, the guest becomes
-- theirs. If they already have one, the guest is merged into it.
-- Returns the caller's player id.
create or replace function public.claim_with_token(p_token uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_guest  uuid;
  v_mine   uuid;
begin
  if v_uid is null then
    raise exception 'You must be logged in.' using errcode = '42501';
  end if;

  select t.player_id into v_guest
  from public.player_claim_tokens t
  join public.players p on p.id = t.player_id
  where t.token = p_token and p.user_id is null
  for update of p;

  if v_guest is null then
    raise exception 'This claim link is invalid or has already been used.';
  end if;

  select id into v_mine from public.players where user_id = v_uid;

  if v_mine is null then
    update public.players set user_id = v_uid where id = v_guest;
    delete from public.player_claim_tokens where player_id = v_guest;
    return v_guest;
  end if;

  perform public._merge_player(v_guest, v_mine);
  return v_mine;
end;
$$;

-- Merge one guest into another guest (e.g. "Jo" and "Joanna" were the same
-- person). Merging into a real account only happens via its claim link.
create or replace function public.merge_guests(p_source uuid, p_target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.players where user_id = auth.uid()) then
    raise exception 'Set up your own player before merging players.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.players where id = p_source and user_id is null)
     or not exists (select 1 from public.players where id = p_target and user_id is null) then
    raise exception 'Only guest players can be merged this way. To merge a guest into an account, send its owner the claim link.';
  end if;
  perform public._merge_player(p_source, p_target);
end;
$$;

revoke execute on function public.get_claim_token(uuid) from public, anon;
revoke execute on function public.get_claim_preview(uuid) from public;
revoke execute on function public.claim_with_token(uuid) from public, anon;
revoke execute on function public.merge_guests(uuid, uuid) from public, anon;

grant execute on function public.get_claim_token(uuid) to authenticated;
grant execute on function public.get_claim_preview(uuid) to anon, authenticated;
grant execute on function public.claim_with_token(uuid) to authenticated;
grant execute on function public.merge_guests(uuid, uuid) to authenticated;
