# Catan Leaderboard

Track wins, games played and per-player stats for your Catan group.

- **Leaderboard** with podium, win rate, average VP, Longest Road / Largest Army counts, filterable by expansion
- **Game log** with per-game pages: date, location, expansion, notes, VP per player, Longest Road / Largest Army
- **Player pages** with VP-per-game chart, head-to-head records, per-expansion stats and win streaks
- **Email + password auth** (Supabase). Anyone can view. Logged-in users record games. Only players in a game (or whoever recorded it) can edit or delete it.
- **Guest players**: add friends who haven't signed up yet; they claim their player (and history) when they create an account.

Stack: Next.js 16 (App Router), Tailwind CSS 4, Supabase (Postgres + Auth), deployed on Vercel.

## Setup

1. Create a Supabase project at https://supabase.com/dashboard.
2. In **SQL Editor**, paste and run [`supabase/schema.sql`](supabase/schema.sql).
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
