# Shiroows Community Control Bot

Cloudflare Workers Discord HTTP Interactions bot with D1. No persistent Gateway connection is used.
Worker: shiroows-community-bot
D1 database: community_bot_global (APAC)
Health endpoint: /health
Interaction endpoint: /discord/interactions
Owner dashboard: /dashboard
Discord OAuth callback: /auth/discord/callback
Roblox OAuth callback: /auth/roblox/callback

Configure these Worker variables and secrets in Cloudflare:
DISCORD_BOT_TOKEN (Secret)
DISCORD_PUBLIC_KEY (Variable from Discord Developer Portal General Information)
DISCORD_APPLICATION_ID (Variable)
DISCORD_CLIENT_ID (Variable)
DISCORD_CLIENT_SECRET (Secret)
ROBLOX_CLIENT_ID (Variable)
ROBLOX_CLIENT_SECRET (Secret)
Never commit secrets to GitHub or send them in chat. D1 binding name is DB.

Discord setup: create an application and bot; set Interactions Endpoint URL to https://shiroows-community-bot.ahdaismyname.workers.dev/discord/interactions; add Discord OAuth redirect https://shiroows-community-bot.ahdaismyname.workers.dev/auth/discord/callback; invite with bot and applications.commands scopes; place the bot role above roles it assigns; open /dashboard as owner ID 1347469355062919278 and register commands.
Roblox setup: create an OAuth app with openid and profile scopes and add https://shiroows-community-bot.ahdaismyname.workers.dev/auth/roblox/callback as redirect URI.
Commands: /verify, /search query:discord@username or discord@ID or RobloxUsername, /profile, /privacy, /unlink, /support, /command, /ticket panel/claim/close/add/remove, /ban, /unban, /hackban, /softban, /kick, /timeout, /warn, /cases, /badge add/remove/list.
Global search returns only linked profiles whose owner opted in. Authorized Roblox profile data does not provide country or recent played-games history; the bot does not infer or scrape those details.
Moderation is scoped to the current server and checks the matching Discord permission. Support messages and selected images are forwarded to the configured central support channel, with a thread created when possible.