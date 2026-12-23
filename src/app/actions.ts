"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { BOARD_PHOTO_BUCKET, isBoardPhotoPathFor } from "@/lib/photos";
import { GAMES_TAG, PLAYERS_TAG } from "@/lib/data";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";
import { isExpansion, PLAYER_COLORS, type PlayerColor } from "@/lib/types";

export type FormState = { error?: string; message?: string } | undefined;

function friendlyError(error: { code?: string; message: string }) {
  if (error.code === "23505") return "That name is already taken. Pick another.";
  return error.message;
}

function parseColor(value: unknown): PlayerColor {
  return PLAYER_COLORS.includes(value as PlayerColor) ? (value as PlayerColor) : "red";
}

// ---------- Auth ----------

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("next")));
}

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email) return { error: "Enter an email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };

  // New accounts have no player yet: send them to onboarding, then on to `next`.
  const nextParam = safeNext(formData.get("next"));
  const next =
    nextParam === "/" || nextParam.startsWith("/claim/")
      ? nextParam === "/"
        ? "/onboarding"
        : nextParam
      : `/onboarding?next=${encodeURIComponent(nextParam)}`;
  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}` },
  });
  if (error) return { error: error.message };

  if (!data.session) {
    return { message: "Check your inbox and click the confirmation link, then come back and log in." };
  }

  revalidatePath("/", "layout");
  redirect(next);
}

export async function requestPasswordReset(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Enter your email address." };

  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/reset-password`,
  });
  // Only surface rate limits; otherwise don't reveal whether the email has an account.
  if (error && error.status === 429) return { error: "Too many requests. Wait a few minutes and try again." };
  return { message: "If that email has an account, a reset link is on its way. Check your inbox (and spam)." };
}

export async function updatePassword(_: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirmPassword) return { error: "The passwords don't match." };

  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "Your reset link has expired. Request a new one." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  redirect("/profile?password=updated");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  return { supabase, userId: userId ?? null };
}

// ---------- Players ----------

export async function createMyPlayer(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) redirect("/login?next=/onboarding");

  const name = String(formData.get("name") ?? "").trim();
  if (!name || name.length > 30) return { error: "Name must be between 1 and 30 characters." };

  const { error } = await supabase
    .from("players")
    .insert({ name, color: parseColor(formData.get("color")), user_id: userId });
  if (error) {
    if (error.code === "23505" && error.message.includes("user_id")) {
      return { error: "You already have a player." };
    }
    if (error.code === "23505") {
      return {
        error:
          "A player with that name already exists. If it's you, ask whoever added you for your claim link (it's on that player's page). Otherwise pick another name.",
      };
    }
    return { error: friendlyError(error) };
  }

  updateTag(PLAYERS_TAG);
  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("next")));
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Returns the secret claim token for a guest, for sharing as a link. */
export async function getClaimToken(playerId: string): Promise<{ token?: string; error?: string }> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You must be logged in." };
  if (!UUID_RE.test(playerId)) return { error: "Unknown player." };

  const { data, error } = await supabase.rpc("get_claim_token", { p_player_id: playerId });
  if (error) return { error: friendlyError(error) };
  return { token: data as string };
}

/** Use a claim link: claims the guest, or merges it into your player. */
export async function claimWithToken(token: string): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) redirect(`/login?next=/claim/${token}`);
  if (!UUID_RE.test(token)) return { error: "This claim link is invalid." };

  const { data, error } = await supabase.rpc("claim_with_token", { p_token: token });
  if (error) return { error: friendlyError(error) };

  updateTag(PLAYERS_TAG);
  updateTag(GAMES_TAG);
  revalidatePath("/", "layout");
  redirect(`/players/${data as string}`);
}

/** Merge one guest into another guest. */
export async function mergeGuests(sourceId: string, targetId: string): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You must be logged in." };
  if (!UUID_RE.test(sourceId) || !UUID_RE.test(targetId)) return { error: "Pick a player to merge into." };

  const { error } = await supabase.rpc("merge_guests", { p_source: sourceId, p_target: targetId });
  if (error) return { error: friendlyError(error) };

  updateTag(PLAYERS_TAG);
  updateTag(GAMES_TAG);
  revalidatePath("/", "layout");
  redirect(`/players/${targetId}`);
}

export async function updateMyPlayer(_: FormState, formData: FormData): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) redirect("/login?next=/profile");

  const name = String(formData.get("name") ?? "").trim();
  if (!name || name.length > 30) return { error: "Name must be between 1 and 30 characters." };

  const { data, error } = await supabase
    .from("players")
    .update({ name, color: parseColor(formData.get("color")) })
    .eq("user_id", userId)
    .select("id");
  if (error) return { error: friendlyError(error) };
  if (!data?.length) return { error: "You don't have a player yet." };

  updateTag(PLAYERS_TAG);
  revalidatePath("/", "layout");
  return { message: "Saved." };
}

// ---------- Games ----------

export type GameInput = {
  id: string | null;
  playedOn: string;
  location: string;
  notes: string;
  expansion: string;
  winnerId: string;
  longestRoadId: string | null;
  largestArmyId: string | null;
  players: { playerId: string; victoryPoints: number }[];
};

export async function saveGame(input: GameInput): Promise<{ error?: string }> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You must be logged in." };

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.playedOn)) return { error: "Pick a valid date." };
  if (!isExpansion(input.expansion)) return { error: "Pick an expansion." };
  if (input.players.length < 2) return { error: "A game needs at least 2 players." };
  if (input.players.some((p) => !Number.isInteger(p.victoryPoints) || p.victoryPoints < 0 || p.victoryPoints > 30)) {
    return { error: "Victory points must be whole numbers between 0 and 30." };
  }

  const { data, error } = await supabase.rpc("save_game", {
    p_game_id: input.id,
    p_played_on: input.playedOn,
    p_location: input.location,
    p_notes: input.notes,
    p_expansion: input.expansion,
    p_winner_id: input.winnerId,
    p_longest_road_id: input.longestRoadId,
    p_largest_army_id: input.largestArmyId,
    p_players: input.players.map((p) => ({ player_id: p.playerId, victory_points: p.victoryPoints })),
  });
  if (error) return { error: friendlyError(error) };

  updateTag(GAMES_TAG);
  revalidatePath("/", "layout");
  redirect(`/games/${data as string}`);
}

export async function deleteGame(gameId: string): Promise<{ error?: string }> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You must be logged in." };

  const { data: game } = await supabase.from("games").select("photo_path").eq("id", gameId).maybeSingle();
  const { error } = await supabase.rpc("delete_game", { p_game_id: gameId });
  if (error) return { error: friendlyError(error) };
  // The photo's game is gone now, which the storage rules allow us to clean up.
  if (game?.photo_path) await supabase.storage.from(BOARD_PHOTO_BUCKET).remove([game.photo_path]);

  updateTag(GAMES_TAG);
  revalidatePath("/", "layout");
  redirect("/games");
}

// ---------- Board photos ----------

/** Attach a photo the browser has just uploaded to Storage, and delete any photo it replaces. */
export async function setGamePhoto(gameId: string, path: string): Promise<{ error?: string }> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You must be logged in." };
  if (!UUID_RE.test(gameId) || !isBoardPhotoPathFor(gameId, path))
    return { error: "That photo doesn't belong to this game." };

  const { data: previous, error } = await supabase.rpc("set_game_photo", { p_game_id: gameId, p_path: path });
  if (error) {
    await supabase.storage.from(BOARD_PHOTO_BUCKET).remove([path]); // don't leave an unused upload behind
    return { error: friendlyError(error) };
  }
  if (previous) await supabase.storage.from(BOARD_PHOTO_BUCKET).remove([previous as string]);

  updateTag(GAMES_TAG);
  revalidatePath("/games", "layout");
  return {};
}

export async function removeGamePhoto(gameId: string): Promise<{ error?: string }> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You must be logged in." };
  if (!UUID_RE.test(gameId)) return { error: "Unknown game." };

  const { data: previous, error } = await supabase.rpc("remove_game_photo", { p_game_id: gameId });
  if (error) return { error: friendlyError(error) };
  if (previous) await supabase.storage.from(BOARD_PHOTO_BUCKET).remove([previous as string]);

  updateTag(GAMES_TAG);
  revalidatePath("/games", "layout");
  return {};
}

// ---------- Live games ----------

export async function startLiveGame(input: {
  expansion: string;
  location: string;
  /** Other signed-up players to put at the table (you're added automatically). */
  playerIds: string[];
}): Promise<{ error?: string }> {
  const { supabase, userId } = await requireUser();
  if (!userId) redirect("/login?next=/games/new");

  const expansion = input.expansion;
  if (!isExpansion(expansion)) return { error: "Pick an expansion." };
  const location = String(input.location ?? "").slice(0, 80);
  const others = [...new Set(input.playerIds)].filter((id) => UUID_RE.test(id)).slice(0, 7);

  const { data, error } = await supabase.rpc("start_live_game", { p_expansion: expansion, p_location: location });
  if (error) return { error: friendlyError(error) };
  const liveId = data as string;

  // Add the players picked on the start page. If one can't be added, the lobby
  // still opens: it shows who's in, and they can be added again from there.
  for (const playerId of others) {
    const { error: addError } = await supabase.rpc("add_live_player", { p_id: liveId, p_player_id: playerId });
    if (addError) console.warn(`Couldn't add ${playerId} to live game ${liveId}: ${addError.message}`);
  }

  revalidatePath("/", "layout");
  redirect(`/live/${liveId}`);
}

async function liveRpc(fn: string, args: Record<string, unknown>, liveId: string): Promise<{ error?: string }> {
  const { supabase, userId } = await requireUser();
  if (!userId) redirect(`/login?next=/live/${liveId}`);
  if (!UUID_RE.test(liveId)) return { error: "Unknown game." };

  const { error } = await supabase.rpc(fn, args);
  if (error) return { error: friendlyError(error) };
  revalidatePath("/", "layout");
  return {};
}

export async function joinLiveGame(liveId: string) {
  return liveRpc("join_live_game", { p_id: liveId }, liveId);
}

/** Add another signed-up player to a live game (host or anyone already in it). */
export async function addLivePlayer(liveId: string, playerId: string) {
  if (!UUID_RE.test(playerId)) return { error: "Unknown player." };
  return liveRpc("add_live_player", { p_id: liveId, p_player_id: playerId }, liveId);
}

export async function leaveLiveGame(liveId: string) {
  return liveRpc("leave_live_game", { p_id: liveId }, liveId);
}

export async function removeLivePlayer(liveId: string, playerId: string) {
  if (!UUID_RE.test(playerId)) return { error: "Unknown player." };
  return liveRpc("remove_live_player", { p_id: liveId, p_player_id: playerId }, liveId);
}

export async function cancelLiveGame(liveId: string): Promise<{ error?: string }> {
  const res = await liveRpc("cancel_live_game", { p_id: liveId }, liveId);
  if (res.error) return res;
  redirect("/");
}

export async function finishLiveGame(liveId: string, input: GameInput): Promise<{ error?: string }> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You must be logged in." };
  if (!UUID_RE.test(liveId)) return { error: "Unknown game." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.playedOn)) return { error: "Pick a valid date." };
  if (!isExpansion(input.expansion)) return { error: "Pick an expansion." };

  const { data, error } = await supabase.rpc("finish_live_game", {
    p_id: liveId,
    p_played_on: input.playedOn,
    p_location: input.location,
    p_notes: input.notes,
    p_expansion: input.expansion,
    p_winner_id: input.winnerId,
    p_longest_road_id: input.longestRoadId,
    p_largest_army_id: input.largestArmyId,
    p_players: input.players.map((p) => ({ player_id: p.playerId, victory_points: p.victoryPoints })),
  });
  if (error) return { error: friendlyError(error) };

  updateTag(GAMES_TAG);
  revalidatePath("/", "layout");
  redirect(`/games/${data as string}`);
}
