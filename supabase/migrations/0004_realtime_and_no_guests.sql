-- =============================================================
-- Catan Leaderboard: realtime live games + no new guest players
-- Run after 0003 (Supabase → SQL Editor → Run).
-- =============================================================

-- ---------- Realtime ----------
-- Broadcast changes to live games so lobbies update instantly.
-- (Row Level Security still applies: these tables are publicly readable.)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'live_games') then
      alter publication supabase_realtime add table public.live_games;
    end if;
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'live_game_players') then
      alter publication supabase_realtime add table public.live_game_players;
    end if;
  end if;
end;
$$;

-- ---------- No new guests ----------
-- Everyone now plays with their own account. Existing guests stay (they can
-- still be claimed with their claim link, merged, and picked in past games),
-- but no new ones can be created.
drop policy if exists "users can add their own or guest players" on public.players;
drop policy if exists "users can add their own player" on public.players;
create policy "users can add their own player"
  on public.players for insert to authenticated
  with check (user_id = (select auth.uid()));
