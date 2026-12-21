# Shiroows

Shiroows is a small personal website and project space.

## Website
- Main homepage: `index.html`
- Discord account settings: `account.html`
- Discord bot dashboard preview: `dashboard-preview.html`
- Public configuration: `site-config.js`

## Chess Analytics
- `chess.html` — responsive Chess Analytics interface.
- `chess-app.js` — public Chess.com / Lichess profile import, PGN parsing, game statistics, move review, and Supabase persistence.
- `chess-engine-worker.js` — Stockfish 19 Lite Single-Threaded worker, loaded only when analysis is requested.
- Supabase Edge Function `chess-proxy` — authenticated Lichess profile and PGN export proxy.

The Chess project is designed for reviewing completed games, not live-game move assistance. Analysis labels and accuracy are Shiroows estimates, not official platform scores.

## Data and security
Chess data is stored in `public.chess_accounts` and `public.chess_games`. Both tables use Row Level Security and are accessible only to authenticated users for their own rows. The browser contains only the Supabase publishable key; never put service-role keys, Discord bot tokens, or other secrets in public files.

See [Chess implementation notes](docs/SHIROOWS_CHESS.md), [product and plans](docs/PRODUCT_AND_PLAN_SPEC.md), and [security notes](docs/SECURITY_NOTES.md).

- Browser performance diagnostics are local-only estimates for JavaScript heap, this site's origin storage quota, browser-reported device memory, logical CPU threads, and navigation timing. Some metrics may be unavailable depending on browser support.
- `supabase/functions/chess-proxy/index.ts` — source for the JWT-protected and request-limited Lichess proxy.
