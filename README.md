# Catan Leaderboard

A web app my Catan group uses to record games, run live lobbies and settle who's actually the best, with a
rating system designed for multiplayer board games.

**[View the live site](https://catanleaderboard-seven.vercel.app)** · [How ratings work](docs/ratings.md) ·
[Setup guide](docs/setup.md)

![The leaderboard on a computer: a podium above the full standings](docs/images/leaderboard.webp)

<p align="center">
  <img src="docs/images/phone-leaderboard.webp" width="24%" alt="The leaderboard on a phone">
  <img src="docs/images/phone-live.webp" width="24%" alt="A live game lobby with each player's chance of winning">
  <img src="docs/images/phone-game.webp" width="24%" alt="A finished game with scores and rating changes">
  <img src="docs/images/phone-player.webp" width="24%" alt="A player's rating and victory point charts">
</p>
<p align="center"><sub>Screenshots use made-up players.</sub></p>

## What it does

- **Live games:** start a game, share the link, and watch players join in real time. The lobby shows each player's
  chance of winning, and anyone at the table can enter the final scores.
- **Ratings and stats:** standings, rating history, head-to-head records, win streaks and results by expansion.
- **Game history:** scores, awards, notes, a photo of the final board, and a breakdown of every rating change.
- **Made for the table:** designed for phones first, installable to the home screen, with preview cards when a link is
  shared in a chat.

## Engineering highlights

**A rating system for more than two players.** Standard Elo compares two players, but Catan has up to eight here and is
scored by points. Each game is split into every pair of players, scored 70% on finishing order and 30% on the points gap,
with scores rescaled so expansions with different targets compare fairly. Points only move between players, so the average
always stays at 1000. The [full method](docs/ratings.md) includes a worked example.

**Ratings are calculated, never stored.** They're replayed from the full game history in a fixed order, so correcting an
old game or changing a setting updates everyone, with no stored totals to drift out of date.

**The database enforces the rules.** Row Level Security blocks direct writes to games and live lobbies. Every
change to them goes through a Postgres function that checks who is asking and whether the result is valid, so the rules
hold even if someone bypasses the interface.

**Real-time without losing speed.** Lobbies follow database changes over a WebSocket, with a slow poll as a fallback.
Recorded games are cached for everyone and refreshed as soon as someone saves a change. Live games and sign-ins are never
cached.

**About 4× faster.** Moving the server code next to the database and adding that cache cut the leaderboard's time to first
byte from 0.69s to 0.18s (median of 10 signed-out loads from one location).

**Accessible by design.** It works with a keyboard and with text at 200%, has 44px tap areas, and respects
reduced-motion settings. An axe-core scan of 40 page views found no serious or critical issues.

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|pages and server actions| N[Next.js on Vercel]
  N -->|cached reads, checked writes| P[(Supabase Postgres)]
  P -->|live game changes| R[Supabase Realtime]
  R -->|WebSocket| B
  B -->|board photos| S[Supabase Storage]
```

| Area | Built with |
|---|---|
| App | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Data | Supabase: Postgres, Auth, Realtime, Storage |
| Hosting | Vercel, with a preview deployment for every branch |
| Tests | Node's built-in test runner, covering the rating engine |

## Run it locally

You'll need Node.js 22.18 or later and a free [Supabase](https://supabase.com) project.

```bash
git clone https://github.com/ao561/catan_leaderboard.git
cd catan_leaderboard
npm install
cp .env.example .env.local   # then add your Supabase URL and publishable key
npm run dev
```

Before the first run, apply the files in [`supabase/migrations/`](supabase/migrations/) to your Supabase project in order.
The [setup guide](docs/setup.md) covers that, email settings, deployment and the permission model.

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm test` | Run the unit tests |
| `npm run lint` | Check code style |
| `npm run build` | Create a production build |

## Project structure

```
src/app/              pages, server actions and link-preview images
src/components/       interface components
src/lib/elo.ts        rating engine, with tests in elo.test.ts
src/lib/stats.ts      leaderboard and player statistics
src/lib/data.ts       data access and caching
supabase/migrations/  database schema, security policies and functions
docs/                 rating method and setup guide
```

## License and credits

The code is available under the [MIT License](LICENSE). The Cinzel and Lora fonts are under the SIL Open Font License, with
their licenses in [`assets/fonts/`](assets/fonts/).

This is an unofficial fan project and isn't affiliated with or endorsed by CATAN GmbH.
