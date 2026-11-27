"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isExpansion, PLAYER_COLORS, type Player, type PlayerColor } from "@/lib/types";

export type FormState = { error?: string; message?: string } | undefined;

function friendlyError(error: { code?: string; message: string }) {
  if (error.code === "23505") return "That name is already taken. Pick another.";
  return error.message;
}

function safeNext(next: unknown) {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/";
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

  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/confirm?next=/onboarding` },
  });
  if (error) return { error: error.message };

  if (!data.session) {
    return { message: "Check your inbox and click the confirmation link, then come back and log in." };
  }

  revalidatePath("/", "layout");
  redirect("/onboarding");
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
    return { error: friendlyError(error) };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function claimPlayer(playerId: string): Promise<FormState> {
  const { supabase, userId } = await requireUser();
  if (!userId) redirect("/login?next=/onboarding");

  const { error } = await supabase.rpc("claim_player", { p_player_id: playerId });
  if (error) return { error: friendlyError(error) };

  revalidatePath("/", "layout");
  redirect(`/players/${playerId}`);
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

  revalidatePath("/", "layout");
  return { message: "Saved." };
}

export async function createGuestPlayer(input: {
  name: string;
  color: string;
}): Promise<{ player?: Player; error?: string }> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You must be logged in." };

  const name = input.name.trim();
  if (!name || name.length > 30) return { error: "Name must be between 1 and 30 characters." };

  const { data, error } = await supabase
    .from("players")
    .insert({ name, color: parseColor(input.color), user_id: null })
    .select("*")
    .single<Player>();
  if (error) return { error: friendlyError(error) };

  revalidatePath("/", "layout");
  return { player: data };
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

  revalidatePath("/", "layout");
  redirect(`/games/${data as string}`);
}

export async function deleteGame(gameId: string): Promise<{ error?: string }> {
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: "You must be logged in." };

  const { error } = await supabase.rpc("delete_game", { p_game_id: gameId });
  if (error) return { error: friendlyError(error) };

  revalidatePath("/", "layout");
  redirect("/games");
}
