# Shiroows AI Bot — backend setup

## Current scope
The `shiroows-ai` Supabase Edge Function is a private server-to-server endpoint for a future Discord bot `/ask` command. It sends the question and approved Shiroows knowledge to the OpenAI Responses API.

The connected GitHub repository currently contains the website and backend foundation, not a Node.js Discord bot source. The Discord bot must still call this endpoint from its own host. Never call it from browser JavaScript.

## Required secrets
Set these in Supabase Dashboard → Edge Functions → Secrets. Never commit them or place them in `site-config.js`.

- `OPENAI_API_KEY`: provider API key.
- `SHIROOWS_AI_BOT_SECRET`: long random shared secret stored in the Discord bot host's environment too.
- `SHIROOWS_AI_GUILD_ID`: the single allowed Discord server ID.
- `OPENAI_MODEL` (optional): defaults to `gpt-6-luna`.

The function uses `verify_jwt = false` because Discord bot requests do not use Supabase user JWTs. It verifies its own bearer secret, validates guild and user IDs, limits request size, and applies an in-memory per-user cooldown. The bot must also enforce a cooldown because function instances do not share in-memory state.

## Endpoint
`POST https://woofpetixocdymxxstsc.supabase.co/functions/v1/shiroows-ai`

Headers:
- `Authorization: Bearer <SHIROOWS_AI_BOT_SECRET>`
- `Content-Type: application/json`

Body:
```json
{
  "guildId": "DISCORD_SERVER_ID",
  "userId": "DISCORD_USER_ID",
  "question": "What is Chess Analytics?"
}
```

Success response: `{"answer":"..."}`.

The bot must call this from its backend only, ensure the command came from the configured guild, defer the Discord interaction while waiting, and handle non-2xx responses.

## Knowledge and privacy
The initial knowledge is intentionally limited to approved public facts documented in `AI_ASSISTANT_KNOWLEDGE.md`. It does not read Discord channels, message history, member records, or private messages. Add confirmed channel descriptions, rules, roles, public commands, and FAQs before expecting accurate server-specific answers.

The function requests `store: false` and sends only the current question plus approved knowledge. It does not store conversational history, so each call is single-turn.

## Billing and age requirements
OpenAI API usage is billed separately from a ChatGPT subscription. Set a usage budget before enabling the provider key. Because the project owner is under 18, a parent or legal guardian must give permission and help review the API account and billing before use. Until secrets are configured, the function returns HTTP 503 and will not call the provider.
