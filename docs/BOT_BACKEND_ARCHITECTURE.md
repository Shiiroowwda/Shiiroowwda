# Shiroows — Bot and Backend Architecture

**Status:** Implementation blueprint. It documents the intended separation of services and does not claim that the dashboard is already connected.

## Service boundaries

| Service | Responsibility | Recommended runtime |
| --- | --- | --- |
| Website | Homepage and static assets | GitHub Pages |
| Account and dashboard UI | Discord sign-in, user profile, guild selection, configuration screens | Static frontend using Supabase Auth |
| Discord bot | Gateway connection, slash commands, events, moderation, automation | Long-running Node.js process on a VPS |
| API | Bot heartbeat, authenticated configuration endpoints, safe public status | Cloudflare Worker |
| Database | Guild settings, entitlements, logs, bot health | Supabase Postgres |
| File storage | User avatars and permitted uploaded assets | Supabase Storage |

A long-running Discord Gateway client should run as a persistent Node.js process. Keep the public status/API layer separate from the bot process; a request-based Worker is not a replacement for a persistent bot runtime.

## Request flow

```mermaid
flowchart LR
  U[Discord user] --> W[Shiroows website]
  W --> A[Supabase Auth]
  W --> API[Cloudflare Worker API]
  API --> DB[(Supabase Postgres)]
  B[Node.js Discord bot] --> D[Discord Gateway]
  B --> API
  B --> DB
  API --> W
```

## Existing project state verified during the audit

- Supabase project `woofpetixocdymxxstsc` reports `ACTIVE_HEALTHY`.
- `public.bot_status` exists with bot ID, status, last-seen, start-time, and update-time fields.
- `public.site_owner_profile` exists and contains the owner-facing profile fields.
- Both tables have Row Level Security enabled.
- The bot status table currently has no RLS policy. Do not disable RLS as a shortcut; choose a controlled write path for bot heartbeats and a deliberately scoped read path for public status.
- The account UI already contains Supabase Auth session restoration and avatar upload code. A real Discord OAuth round-trip and authenticated avatar upload still require production verification.

## Proposed database areas

Create and migrate these only when implementing the live bot:

- `guilds`: guild ID, display name snapshot, owner ID, activation state.
- `guild_memberships`: user ID, guild ID, verified permission snapshot, last verification time.
- `guild_entitlements`: guild ID, plan key, status, starts/ends at, approved by.
- `guild_settings`: guild ID, module settings JSON or normalized setting rows.
- `module_configs`: guild ID, module key, enabled state, configuration, updated-by.
- `moderation_logs`: guild ID, action, actor ID, target ID, reason, outcome, created-at.
- `custom_commands`: guild ID, command name, response template, permission rule, cooldown.
- `role_panels`: guild ID, channel/message IDs, allowed roles, selection mode.
- `tickets`: guild ID, channel ID, opener ID, assignee ID, state, timestamps.
- `suggestions`: guild ID, submitter ID, body, state, reviewer ID, timestamps.
- `bot_status`: retain the existing heartbeat table, extending only if metrics are required.

Use indexes on guild IDs, actor/target IDs, and time-based log queries. Apply RLS to all user-facing tables. Never expose a service-role key to browser JavaScript.

## API outline

Suggested endpoints, subject to implementation and authorization review:

- `GET /bot-status`: safe public status only; no tokens, guild secrets, or internal metrics.
- `POST /internal/heartbeat`: bot-to-Worker authenticated heartbeat.
- `GET /guilds`: guilds the signed-in Discord user is authorized to manage.
- `GET /guilds/:guildId/config`: read only after server-side membership and permission checks.
- `PUT /guilds/:guildId/config`: validate schema, guild access, entitlement, and module permissions before persisting.
- `POST /guilds/:guildId/actions`: execute only allow-listed actions after rechecking Discord permissions and bot hierarchy.

Use short-lived signed service credentials between the bot and Worker. Rotate secrets if they are ever exposed. Validate request bodies and reject unknown module keys.

## Operational requirements

- Run the bot under a dedicated, unprivileged Linux user.
- Use PM2 or systemd for restart-on-crash and startup on reboot.
- Send structured logs to stdout and rotate local log files.
- Add an uptime/heartbeat check and a restart alert.
- Back up database data and test restore procedures before storing valuable moderation history.
- Keep dev and production environment variables separate.
- Use least-privilege Discord bot permissions and keep tokens in host environment secrets, never in Git.

## Rollout sequence

1. Confirm Discord OAuth redirects, profile restoration, and avatar storage in production.
2. Finalize the guild/entitlement data model and RLS policies.
3. Build the Node.js bot skeleton, slash-command registration, and heartbeat.
4. Implement guild discovery and server-side permission checks.
5. Connect one vertical slice end-to-end: bot status, guild configuration read/write, and one safe setting.
6. Add moderation and logging, then the role/welcome/automation modules.
7. Add Premium entitlements and billing only after plan limits and payment handling are defined.
