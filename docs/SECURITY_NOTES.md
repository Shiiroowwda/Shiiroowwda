# Shiroows security notes

This is a practical checklist for the current static website and the planned bot API. It is not a claim that any website is impossible to hack.

## Applied in the current frontend

- Content Security Policy meta tags restrict scripts, frames, images and network requests to the services the site currently uses.
- Referrer information is not sent to external sites.
- Discord and avatar image URLs are accepted only from HTTPS Discord CDN hosts or the project's public Supabase avatar bucket.
- Profile names and other provider-supplied text are inserted with `textContent`, not interpreted as HTML.
- The browser contains only the Supabase publishable key. It must never contain a Supabase service-role key, Discord bot token or OAuth client secret.
- Account file uploads have client-side type and size checks. Storage policies must enforce these checks again on the server.

## Required server-side protections

1. Keep Row Level Security enabled on every Supabase table. Public profile reads should expose only the intended public fields. Owner writes must check the authenticated owner identity in an RLS policy.
2. Keep `bot_status` and guild configuration private unless a deliberate public read policy is required. The bot and Worker should use server-side credentials only.
3. Verify Discord OAuth identity and guild permissions on the server for every dashboard read/write. Never trust a guild ID or role sent by the browser alone.
4. Store Discord bot tokens, OAuth client secrets and Supabase service credentials only as Worker secrets.
5. Add request rate limits, strict input validation, request size limits and audit logs to every write endpoint.
6. Restrict CORS to the exact Shiroows origins. CORS is not authentication; each request still needs authorization.
7. For browser uploads, enforce user-folder ownership, allowed MIME types, file size and safe object names in Supabase Storage policies.
8. Add response headers at the hosting/API layer: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` or CSP `frame-ancestors 'none'`, `Referrer-Policy: no-referrer`, and a suitable `Permissions-Policy`. A meta CSP cannot set all of these headers.
9. Keep dependency versions reviewed and updated; avoid loading third-party scripts that are not needed.
10. Review Supabase Security Advisor and test RLS as an anonymous user, a normal signed-in user and the owner before connecting live server settings.

## Discord team profile note

- The public owner profile is read from `public.site_owner_profile` and only the owner account can update it.
- Zaderoith's profile is stored in `public.team_profiles`. The public role can read only the display fields; the internal Supabase user UUID is not granted to public API roles.
- RLS pins the update policy to the verified Supabase Auth user UUID and Discord user ID for Zaderoith. No insert or delete permission is granted to browser users.
- When that exact account signs in, the page fetches `/users/@me` from Discord using the Supabase provider token and updates only the profile fields. The public card reads the resulting row.
- Avatar and decoration URLs are restricted to HTTPS Discord CDN hosts by both database checks and frontend validation.
- The verified Discord identity is already present in `auth.identities`; the page no longer relies on a hard-coded placeholder to show the public profile.

## Current deployment limits

GitHub Pages can serve static files and the meta CSP, but it cannot configure every HTTP response header from this repository. The additional response headers must be set by the hosting/proxy layer. No security control can guarantee that a site is impossible to compromise.
