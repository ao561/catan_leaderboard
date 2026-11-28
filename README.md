# Catan Leaderboard

Track wins, games played and per-player stats for your Catan group.

- **Leaderboard** with podium, win rate, average VP, Longest Road / Largest Army counts, filterable by expansion
- **Live games**: start a game, share the link, and friends join with their accounts. It shows under Live games on
  the leaderboard until someone at the table enters the final scores, which turns it into a normal recorded game.
- **Elo ratings**: winner-only multiplayer Elo (start 1000, K = 32 split across the table), replayed from the full game
  history so edits and deletions recalculate automatically. Shown on the leaderboard, game pages and player pages.
- **Game log** with per-game pages: date, location, expansion, notes, VP per player, Longest Road / Largest Army
- **Player pages** with VP-per-game chart, head-to-head records, per-expansion stats and win streaks
- **Email + password auth** (Supabase). Anyone can view. Logged-in users record games. Only players in a game (or whoever recorded it) can edit or delete it.
- **Guest players**: add friends who haven't signed up yet. Each guest has a private **claim link** (on their player page)
  to send them; opening it links the guest and its history to their account, or merges it into their existing player.
  Duplicate guests can be merged from the player page.

Stack: Next.js 16 (App Router), Tailwind CSS 4, Supabase (Postgres + Auth), deployed on Vercel.

## Setup

1. Create a Supabase project at https://supabase.com/dashboard.
2. In **SQL Editor**, run each file in [`supabase/migrations/`](supabase/migrations/) in order.
3. In **Authentication → Sign In / Providers → Email**, turn **Confirm email** off (optional, but recommended
   for a friend group: Supabase's built-in mailer only sends a few emails per hour).
4. In **Authentication → URL Configuration**, set **Site URL** to your deployed URL and add
   `https://<your-domain>/auth/confirm` to **Redirect URLs**.
5. Copy `.env.example` to `.env.local` and fill in the values from **Project Settings → API Keys**.
6. `npm install && npm run dev`

## Deploy

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` as environment variables in the
Vercel project, then deploy (`vercel --prod` or push to the connected Git repo).

## How permissions work

All writes to games go through the `save_game` / `delete_game` Postgres functions, which validate the game
(2–8 players, winner has the most VP, Longest Road / Largest Army holders were in the game) and check that the
caller played in it or recorded it. Row Level Security blocks direct writes to `games` and `game_players`.

Claim tokens live in `player_claim_tokens`, which has no API access at all. Only users who already have a player can
fetch a guest's link (`get_claim_token`), so a brand-new account can't look one up and claim an arbitrary guest. Merges
are refused if the two players appear in the same game.
