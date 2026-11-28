-- =============================================================
-- Catan Leaderboard: board photos
-- Run after 0004 (Supabase → SQL Editor → Run).
--
-- Each game can have one optional photo of the final board, stored in the
-- public "board-photos" Storage bucket at <game id>/<file>. Only people who
-- can edit the game (its players, or whoever recorded it) can add, replace or
-- remove its photo.
-- =============================================================

alter table public.games
  add column if not exists photo_path text check (char_length(photo_path) <= 300);

-- Public like the rest of the site; images only; 10 MB cap (the app resizes
-- photos in the browser first, so uploads are usually well under 1 MB).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('board-photos', 'board-photos', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- The game id is the first folder of the object's path; anything else is refused.
create or replace function public._photo_game_id(p_object_name text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return split_part(p_object_name, '/', 1)::uuid;
exception when invalid_text_representation then
  return null;
end;
$$;

-- Upload / replace: you must be able to edit that game.
create or replace function public.can_edit_game_photo(p_object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.can_edit_game(public._photo_game_id(p_object_name)), false);
$$;

-- Delete: the same, plus photos left behind by a game that has since been
-- deleted (so deleting a game can clean up its photo afterwards).
create or replace function public.can_delete_game_photo(p_object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public._photo_game_id(p_object_name) is not null
     and (public.can_edit_game(public._photo_game_id(p_object_name))
          or not exists (select 1 from public.games where id = public._photo_game_id(p_object_name)));
$$;

revoke execute on function public._photo_game_id(text) from public, anon, authenticated;
revoke execute on function public.can_edit_game_photo(text) from public, anon;
revoke execute on function public.can_delete_game_photo(text) from public, anon;
grant execute on function public.can_edit_game_photo(text) to authenticated;
grant execute on function public.can_delete_game_photo(text) to authenticated;

drop policy if exists "board photos are viewable by everyone" on storage.objects;
drop policy if exists "editors can upload board photos" on storage.objects;
drop policy if exists "editors can replace board photos" on storage.objects;
drop policy if exists "editors can delete board photos" on storage.objects;

create policy "board photos are viewable by everyone"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'board-photos');

create policy "editors can upload board photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'board-photos' and public.can_edit_game_photo(name));

create policy "editors can replace board photos"
  on storage.objects for update to authenticated
  using (bucket_id = 'board-photos' and public.can_edit_game_photo(name))
  with check (bucket_id = 'board-photos' and public.can_edit_game_photo(name));

create policy "editors can delete board photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'board-photos' and public.can_delete_game_photo(name));

-- Attach an uploaded photo to its game. Returns the previous photo's path (or
-- null) so the app can delete the old file.
create or replace function public.set_game_photo(p_game_id uuid, p_path text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
begin
  if auth.uid() is null then
    raise exception 'You must be logged in.' using errcode = '42501';
  end if;
  if not public.can_edit_game(p_game_id) then
    raise exception 'Only players in this game (or whoever recorded it) can change its photo.' using errcode = '42501';
  end if;
  if p_path is null or public._photo_game_id(p_path) is distinct from p_game_id then
    raise exception 'That photo belongs to a different game.';
  end if;
  if not exists (select 1 from storage.objects where bucket_id = 'board-photos' and name = p_path) then
    raise exception 'The photo didn''t finish uploading. Try again.';
  end if;

  select photo_path into v_old from public.games where id = p_game_id for update;
  update public.games set photo_path = p_path where id = p_game_id;
  return nullif(v_old, p_path);
end;
$$;

-- Detach a game's photo. Returns its path so the app can delete the file.
create or replace function public.remove_game_photo(p_game_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
begin
  if auth.uid() is null then
    raise exception 'You must be logged in.' using errcode = '42501';
  end if;
  if not public.can_edit_game(p_game_id) then
    raise exception 'Only players in this game (or whoever recorded it) can change its photo.' using errcode = '42501';
  end if;

  select photo_path into v_old from public.games where id = p_game_id for update;
  update public.games set photo_path = null where id = p_game_id;
  return v_old;
end;
$$;

revoke execute on function public.set_game_photo(uuid, text) from public, anon;
revoke execute on function public.remove_game_photo(uuid) from public, anon;
grant execute on function public.set_game_photo(uuid, text) to authenticated;
grant execute on function public.remove_game_photo(uuid) to authenticated;
