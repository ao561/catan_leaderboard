# Setup, deployment and permissions

[Back to the README](../README.md)

## Setup

1. Create a Supabase project at https://supabase.com/dashboard.
2. In **SQL Editor**, run each file in [`supabase/migrations/`](../supabase/migrations/) in order (0001 to 0006).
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
8. Run `npm install`, then `npm run dev`. Running the tests needs Node.js 22.18 or later.

## Deploy

The Vercel project needs these environment variables:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |
| `NEXT_PUBLIC_SITE_URL` | Public site URL, used for link previews (optional: defaults to the Vercel production domain) |

The project is connected to this GitHub repo: pushing to `main` deploys to production, and other branches get
preview deployments. You can also deploy by hand with `vercel --prod`.

[`vercel.json`](../vercel.json) runs the server code in Frankfurt (`fra1`), next to this project's database. If your Supabase
project is in another region, change it to the [Vercel region](https://vercel.com/docs/regions) closest to it.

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
