# Shiroows

Shiroows is a small personal web project and Discord bot platform.

## Project surfaces

- **Website:** GitHub Pages, custom domain `shiroows.run.place`
- **Account:** Discord OAuth through Supabase Auth
- **Dashboard:** `dashboard-preview.html` (visual prototype; not connected to live guild data yet)
- **Bot/API:** Discord bot process and Cloudflare Worker API are separate services
- **Database and storage:** Supabase

## Current UI branch

This branch contains the English monochrome UI direction:
- `index.html` — homepage, projects, service status and plan overview
- `account.html` — Discord account session and website profile settings
- `dashboard-preview.html` — responsive dashboard concept
- `site-config.js` — public site configuration and copy

The dashboard deliberately labels itself as a preview. Numbers and events are sample content, and controls do not write to Discord or the database.

## Project documentation

- [Product and plans](docs/PRODUCT_AND_PLAN_SPEC.md)
- [Bot and backend architecture](docs/BOT_BACKEND_ARCHITECTURE.md)
- [Hosting research](docs/HOSTING_RESEARCH.md)
- [Supabase security review](docs/SUPABASE_SECURITY_REVIEW.md)

## Local preview

The current pages are static HTML and can be previewed with any local static file server. Do not put Supabase service-role keys or Discord bot tokens in `site-config.js`; that file is delivered to every visitor.

## Release notes

This branch is a proposal for review. Merge into the configured GitHub Pages branch only after reviewing the pull request and validating Discord OAuth redirects, avatar storage, and the production deploy.
