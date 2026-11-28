# Catan Leaderboard

A leaderboard for our Catan group: wins, Elo ratings, live games and per-player stats.
Live at **https://catanleaderboard-seven.vercel.app**.

Stack: Next.js 16 (App Router), Tailwind CSS 4, Supabase (Postgres, Auth, Realtime), deployed on Vercel.

## Features

- **Leaderboard**: podium plus standings with rating, wins, games, win rate, average VP and Longest Road /
  Largest Army counts. Rank by wins or by rating, and filter by expansion.
- **New game**: one page for both kinds of game. **Playing now** starts a live game: add anyone who's already
  signed up, and share the link so others can join with their own accounts. **Already played** records the
  results straight away.
- **Live games**: people in the game can add more players from the lobby, which updates instantly and shows
  each player's chance of winning. When the game ends, anyone at the table enters the final
  scores and it becomes a recorded game. Live games are listed on the Games page, and a red dot on the Games tab
  shows when one is running. Shared links unfurl as a preview card in WhatsApp, iMessage and similar apps.
- **Game pages**: date, location, expansion, notes, VP, Longest Road / Largest Army, an optional photo of the
  final board, each player's rating change with a pair-by-pair breakdown, and whether the favourite won.
- **Player pages**: rating, rank and peak, rating-over-time and VP-per-game charts, head-to-head records,
  per-expansion stats and win streaks.
- **Accounts**: email and password, password reset by email, and change password from the profile page. Anyone
  can view the site. You need an account to record or join games.
- **Installable**: add it to your phone's home screen and it opens like an app.

## How ratings work

### The short version

Everyone starts at **1000**. After each game, **every pair of players at the table is compared**: finishing ahead
of someone counts for 70%, and the size of the VP gap counts for 30%. Each comparison is judged against what the
two players' ratings predicted, so beating a higher-rated player earns more and losing to a lower-rated player
costs more. Your rating change is the total of all your comparisons. Points are only ever moved between players,
so whatever one player gains, others lose.

### Step by step

For a game with **N** players:

**1. Put VP on a common scale.** Each player's VP is rescaled so the game's top score is 10:

```
v = VP ÷ (top VP in the game) × 10
```

A 13-VP Cities & Knights game and a 10-VP base game end up on the same scale.

**2. Compare every pair of players.** For you against each opponent:

```
expected   E = 1 / (1 + 10^((their rating − your rating) / 400))     chance of finishing ahead of them
placement  W = 1 if you finished ahead, ½ if tied, 0 if behind        the declared winner is always ahead
margin     M = 0.5 + (your v − their v) ÷ 20                          between 0 and 1
score      S = 0.7 × W + 0.3 × M
```

**3. Work out the points for that pair.**

```
points = K × weight × (S − E) ÷ (N − 1)
```

- **K** is the average of the two players' K: **32** for each of a player's first 10 games, then **16**.
- **weight** is **1** if the pair includes the game's winner, and **¾** if it doesn't.
- Dividing by **N − 1** keeps one game worth about the same whatever the table size.

**4. Add up.** Your rating change is the sum of your points against every opponent. The other player in each
pair gets exactly the opposite amount.

### Worked example

A 4-player Cities & Knights game, everyone new (rated 1000, K = 32). It finishes **A 13, B 8, C 6, D 6**. The
top score is 13, so normalised VP is A 10, B 6.15, C 4.62, D 4.62. With equal ratings, every expected score is
0.5.

| Pair | Placement W | Margin M | Score S | Weight | Points |
|---|---|---|---|---|---|
| A beats B | 1 | 0.692 | 0.908 | 1 | A +4.35, B −4.35 |
| A beats C | 1 | 0.769 | 0.931 | 1 | A +4.60, C −4.60 |
| A beats D | 1 | 0.769 | 0.931 | 1 | A +4.60, D −4.60 |
| B beats C | 1 | 0.577 | 0.873 | ¾ | B +2.99, C −2.99 |
| B beats D | 1 | 0.577 | 0.873 | ¾ | B +2.99, D −2.99 |
| C ties D | ½ | 0.500 | 0.500 | ¾ | 0 |

For example, A beats B: `32 × 1 × (0.908 − 0.5) ÷ 3 = +4.35`.

| Player | Finish | Rating change |
|---|---|---|
| A | 1st, 13 VP | **+13.5** |
| B | 2nd, 8 VP | **+1.6** (lost to A, but beat C and D) |
| C | =3rd, 6 VP | **−7.6** |
| D | =3rd, 6 VP | **−7.6** |

The changes add up to zero.

### How ratings change the result

The same 3-player game (10 / 7 / 7) between established players (K = 16):

| Situation | Rating changes |
|---|---|
| Everyone rated 1000, A wins | A +6.3, B −3.2, C −3.2 |
| A is rated 1150 and wins as the favourite | A **+3.1**, B −1.5, C −1.5 (an expected win earns less) |
| B (1000) beats A (1150); A ties C on 7 VP | B **+7.9**, A **−6.0**, C −1.9 (the favourite who lost drops most) |

### Why it works this way

- **Every pair, not just the winner.** A close second place is evidence of skill, so finishing above someone
  always counts.
- **70% finishing order, 30% VP gap.** Who finished ahead matters most, and the margin adds a little, so a 10–3
  stomp counts slightly more than a 10–9 nail-biter.
- **VP is put on a common scale** so expansions with different VP targets compare fairly.
- **Pairs without the winner count ¾.** Placings below first are noisier in Catan (the game stops the moment
  someone hits the target, and kingmaking happens), so winning stays the thing that matters most.
- **K is 32 for each of a player's first 10 games, then 16.** Newcomers reach their level quickly, then
  established ratings stop jumping around after one lucky game. Each pair uses the average of both players' K so
  points still balance.

In a simulation of 400 friend groups with known skill levels, this system ranked players almost as accurately as a
full statistical model (Bayesian Plackett–Luce), and clearly better than the winner-only Elo it replaced.

### Guarantees

- **Points are conserved.** Every pair's points add to zero, so the average rating stays at 1000.
- **Listing order doesn't matter.** All comparisons in a game use the ratings from before that game.
- **Ratings are never stored.** Every page load replays all games from the start, in a fixed order (date played,
  then time recorded, then game id). Editing or deleting a game, or retuning a setting, recalculates everyone.
- **One rating across all expansions.** Filtering the leaderboard by expansion still shows overall ratings.
- **Bad data can't break the board.** A game that fails validation (fewer than 2 players, a duplicate player,
  negative VP, more than one winner, or a winner without the most VP) is skipped with a warning. The database
  already rejects these, so this is a safety net.

### Provisional ratings

Players with **fewer than 10 games** are marked **provisional**. Their ratings move faster (K = 32 instead of 16)
and are still mostly luck. The badge disappears after a player's 10th game, which is also when their K drops to 16.

### Win chances and upsets

The live lobby shows each player's chance of winning, from their share of the table's strength:

```
chance = 10^(rating ÷ 400) ÷ (sum of 10^(rating ÷ 400) over everyone at the table)
```

With two players this is exactly the expected score above. For example, ratings of 1100, 1000 and 950 give
50%, 28% and 21%, and four equal players get 25% each.

Each finished game page compares the result with the chances before the game:

- **"X was the favourite going in"** if the winner had the best chance.
- **"Upset!"** if the winner's chance was at least 5 percentage points below the favourite's.
- **"…was the slight favourite"** if the gap was smaller than that.
- **No note** if everyone started on the same rating.

### Settings

All settings are at the top of [`src/lib/elo.ts`](src/lib/elo.ts). Changing one recalculates every rating from
the full history.

| Setting | Value | Meaning |
|---|---|---|
| `initial` | 1000 | Starting rating |
| `scale` | 400 | Standard Elo scale: a 400-point gap means 10-to-1 odds head to head |
| `normVpTarget` | 10 | The top VP in each game is rescaled to this |
| `alpha` | 0.7 | Weight of finishing order against VP gap (1 means finishing order only) |
| `nonWinnerPairWeight` | 0.75 | Weight of pairs that don't include the winner |
| `kProvisional` / `kEstablished` | 32 / 16 | K before and after `provisionalGames` games |
| `provisionalGames` | 10 | Games until a rating is no longer provisional |

The rules are covered by unit tests in [`src/lib/elo.test.ts`](src/lib/elo.test.ts). Run them with `npm test`.

## Accounts, players and permissions

- **Everyone plays as their own account.** After signing up you create your player (name and colour).
- **Guest players** created before accounts were required still exist. Each one has a private **claim link** on
  its player page. Only people who already have a player can see it, so a brand-new account can't claim a
  random guest. Opening the link either links the guest to your account or, if you already have a player, merges
  its games into yours. Two guests can also be merged from a guest's page. Merges are refused if the two players
  appear in the same game.
- **Reading is public; writing goes through checked database functions.** Row Level Security blocks direct writes
  to `games`, `game_players`, `live_games` and `live_game_players`.
  - Games: `save_game` and `delete_game`. A game must have 2–8 players, the winner must have the most VP, and the
    Longest Road and Largest Army holders must be in the game. Only players in a game, or whoever recorded it, can
    edit or delete it.
  - Live games: `start_live_game`, `join_live_game`, `add_live_player`, `leave_live_game`, `remove_live_player`,
    `cancel_live_game` and `finish_live_game`. Only players with accounts can be in a live game, and only people
    already in it (or whoever started it) can add or remove others. Results must cover exactly the players who
    joined.
  - Claim tokens live in `player_claim_tokens`, which has no API access. They are handed out only by
    `get_claim_token` and used by `claim_with_token`.
- **Board photos** are stored in the public `board-photos` Storage bucket at `<game id>/<file>`. Storage policies
  let only people who can edit a game upload or delete its photo, and `set_game_photo` / `remove_game_photo`
  attach or detach it. The browser resizes photos to 1920px on the long edge and re-encodes them as JPEG before
  uploading, which also strips location data.

## Setup

1. Create a Supabase project at https://supabase.com/dashboard.
2. In **SQL Editor**, run each file in [`supabase/migrations/`](supabase/migrations/) in order (0001 to 0006).
   Migration 0004 turns on Realtime for live games, and 0005 creates the `board-photos` Storage bucket.
3. **Authentication → Sign In / Providers**: optionally turn **Confirm email** off, which is easier for a friend
   group.
4. **Authentication → URL Configuration**: set **Site URL** to your deployed URL, and add
   `https://<your-domain>/**` to **Redirect URLs**.
5. **Authentication → Emails → SMTP Settings**: set up custom SMTP. Supabase's built-in mailer only emails
   members of your Supabase team, so password-reset emails won't reach anyone else without it. Gmail works: host
   `smtp.gmail.com`, port `587`, with your address as the username and a Google app password.
6. Recommended: in **Authentication → Emails → Templates → Reset Password**, change the link to
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`
   so reset links work in any browser, not just the one the reset was requested from.
7. Copy `.env.example` to `.env.local` and fill in the values from **Project Settings → API Keys**.
8. Run `npm install`, then `npm run dev`.

## Deploy

The Vercel project needs these environment variables:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |
| `NEXT_PUBLIC_SITE_URL` | Public site URL, used for link previews (optional: defaults to the Vercel production domain) |

The project is connected to this GitHub repo: pushing to `main` deploys to production, and other branches get
preview deployments. You can also deploy by hand with `vercel --prod`.

## Project structure

```
src/app/              pages and routes (leaderboard, games, live games, players, auth, link-preview images)
src/app/actions.ts    server actions (auth, players, games, live games)
src/components/       UI components
src/lib/elo.ts        rating engine (tests in elo.test.ts)
src/lib/stats.ts      leaderboard and player stats
src/lib/data.ts       data access
supabase/migrations/  database schema, Row Level Security and functions
assets/fonts/         fonts for link-preview images (SIL Open Font License, licences included)
```

Commands: `npm run dev`, `npm run build`, `npm run lint`, `npm test`.
