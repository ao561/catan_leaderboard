export const PLAYER_COLORS = ["red", "blue", "white", "orange", "green", "brown"] as const;
export type PlayerColor = (typeof PLAYER_COLORS)[number];

export const COLOR_HEX: Record<PlayerColor, { fill: string; text: string; ring: string }> = {
  red: { fill: "#b8322a", text: "#fff8ec", ring: "#7a1f19" },
  blue: { fill: "#2a5d9c", text: "#fff8ec", ring: "#1a3c66" },
  white: { fill: "#f4efe2", text: "#3b2a1a", ring: "#a89b80" },
  orange: { fill: "#e07a1f", text: "#fff8ec", ring: "#9a5212" },
  green: { fill: "#2f7a3b", text: "#fff8ec", ring: "#1d4d25" },
  brown: { fill: "#7a4a2a", text: "#fff8ec", ring: "#4d2e19" },
};

export const EXPANSIONS = {
  base: "Base game",
  seafarers: "Seafarers",
  cities_knights: "Cities & Knights",
  traders_barbarians: "Traders & Barbarians",
  explorers_pirates: "Explorers & Pirates",
  other: "Other / variant",
} as const;
export type Expansion = keyof typeof EXPANSIONS;

export function isExpansion(value: unknown): value is Expansion {
  return typeof value === "string" && value in EXPANSIONS;
}

export type Player = {
  id: string;
  name: string;
  color: PlayerColor;
  user_id: string | null;
  created_at: string;
};

export type GamePlayer = {
  player_id: string;
  victory_points: number;
};

export type Game = {
  id: string;
  played_on: string;
  location: string | null;
  notes: string | null;
  expansion: Expansion;
  winner_id: string;
  longest_road_id: string | null;
  largest_army_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  /** Path of the optional board photo in the "board-photos" bucket. */
  photo_path: string | null;
  game_players: GamePlayer[];
};

export type LiveGame = {
  id: string;
  expansion: Expansion;
  location: string | null;
  created_by: string | null;
  started_at: string;
  finished_game_id: string | null;
  finished_at: string | null;
  live_game_players: { player_id: string; joined_at: string }[];
};
