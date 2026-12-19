# Shiroows Chess

Shiroows Chess is a lightweight, post-game review page built for the existing static Shiroows website.

## What it does

- Imports public games from Chess.com and Lichess by username.
- Imports one or more games from a PGN file.
- Shows imported games, results, opponent names, ratings, and dates.
- Tracks imported games, win rate, current win streak, best win streak, latest connected rating, and average analysed-game accuracy.
- Reviews every move on a board and shows a per-move quality estimate.
- Saves connected accounts, imported PGNs, and completed analysis to Supabase when the visitor is signed in with Discord.

The page is an independent project and is not affiliated with, endorsed by, or sponsored by Chess.com or Lichess. It is designed for review after a game has finished. It does not read an active game screen or provide live move suggestions.

## Lightweight behaviour

The page is static HTML and JavaScript. It does not need a Node server or a background process.

- The chess rules and PGN parser are loaded as a small pinned browser module.
- The Stockfish worker is not created during page load.
- Stockfish.js 19.0.2 Lite Single-Threaded is fetched from the individual unpkg files only after the visitor presses Analyze game or Analyze all unreviewed. The package-level jsDelivr route is not used because the full npm package exceeds that CDN's per-package limit.
- The lite single-threaded build is approximately 1.7 MB for its JavaScript and WebAssembly files and does not require cross-origin isolation.
- Analysis depth can be set to 8, 10, or 12. Only one game is analysed at a time, and the engine worker is terminated when the requested analysis finishes or is stopped.

The engine is external to this repository and is loaded as a separate dependency from `https://unpkg.com/stockfish@19.0.2/bin/`. It is licensed under GPL-3.0; see the [Stockfish.js source and license](https://github.com/nmrugg/stockfish.js).

## Imports and public APIs

### Chess.com

Uses the public, read-only Chess.com PubAPI:

- https://api.chess.com/pub/player/{username}
- https://api.chess.com/pub/player/{username}/stats
- https://api.chess.com/pub/player/{username}/games/archives
- Monthly game archive JSON endpoints returned by the archives endpoint.

Archives are requested sequentially to avoid parallel-request rate limiting. Chess.com notes that PubAPI data can be cached for up to 12 hours.

Official overview: https://support.chess.com/en/articles/9650547-what-is-the-pubapi-and-how-do-i-use-it

### Lichess

Uses the public Lichess API through the authenticated Supabase Edge Function `chess-proxy`. The proxy sends the required Shiroows application User-Agent from the server side, because Chromium may drop a custom User-Agent set in browser JavaScript. It only allows fixed profile-lookup and PGN-export operations, validates usernames and page sizes, and does not accept arbitrary upstream URLs.

- GET https://lichess.org/api/user/{username}
- GET https://lichess.org/api/games/user/{username} with PGN output.

The proxy requires a valid Supabase Auth JWT, so visitors must sign in with Discord before importing a Lichess profile. Game export is sequential and paged by timestamp. If Lichess returns HTTP 429, the UI asks the visitor to wait before retrying.

Official API reference: https://lichess-org.github.io/api/

### PGN files

PGN upload is local to the browser until the visitor chooses to save games through a signed-in account. The current upload limit is 5 MB.

## Analysis estimates

The application uses Stockfish UCI evaluations to compare each played move with the engine's top move. A non-best played move is evaluated from the resulting position. This is deliberately a single-threaded, low-depth first version.

Centipawn-loss bands:

| Label | Estimated centipawn loss |
| --- | ---: |
| Best | 0–2 cp |
| Great | 3–10 cp |
| Excellent | 11–30 cp |
| Good | 31–60 cp |
| Inaccuracy | 61–120 cp |
| Mistake | 121–250 cp |
| Blunder | Above 250 cp |

Two additional tags are heuristic:

- Brilliant is reserved for an engine-top move whose principal variation immediately shows the opponent taking a non-pawn piece of at least three material points, while the evaluation loss remains very small.
- Tricky marks an engine-top move when the second MultiPV option is at least 100 cp behind.

These heuristics are not official Chess.com or Lichess classifications and can produce false positives or miss tactics.

The Shiroows accuracy estimate for each move is:

100 × exp(-centipawn_loss / 180)

Game accuracy is the average of the evaluated moves from both sides. Profile average accuracy is the average of completed game accuracies. This is a transparent project metric, not the accuracy formula used by Chess.com or Lichess.

## Supabase data model

The implementation adds two tables to the existing Shiroows Supabase project:

- public.chess_accounts — one linked username per platform and authenticated user, plus the latest public profile snapshot.
- public.chess_games — imported PGN, game metadata, result, analysis summary, and per-move analysis.

Both tables:
- Have Row Level Security enabled.
- Grant table access to the authenticated role only.
- Revoke table access from anon and PUBLIC.
- Restrict every row operation to user_id = (select auth.uid()).

No service-role key is used in the browser. Signed-out users can still import and analyse in the current page session, but database persistence requires Discord sign-in.

## Files

- chess.html — responsive Chess Analytics UI.
- chess-app.js — profile imports, PGN parsing, game stats, Supabase persistence, and review logic.
- chess-engine-worker.js — lazy-loading Stockfish worker.
- index.html — homepage project card linking to Chess Analytics.

## Known limits in this first version

- Imported profile history is capped at 1,000 games per import.
- The game library currently displays up to 1,000 saved game summaries per signed-in session.
- Analysis is intentionally low-depth and single-threaded. Longer games and bulk analysis can take time.
- Imported rating and results reflect the public profile snapshot and game archive; they are not refreshed continuously.
- The page has not yet been verified end-to-end in a real browser session for Discord OAuth redirects, Chess.com CORS behaviour, Lichess proxy responses, and Stockfish CDN availability.
