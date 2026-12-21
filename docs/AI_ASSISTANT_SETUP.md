# Shiroows AI website assistant — setup notes

## Current architecture
- Website chat page: `ai.html`
- Browser interaction: `ai-app.js`
- Backend: Supabase Edge Function `shiroows-ai`
- Inference provider target: Cloudflare Workers AI REST API
- Default model: `@cf/meta/llama-3.2-3b-instruct`
- The browser calls Supabase with its signed-in Discord session. The provider token is never sent to browser JavaScript.
- The function requires a verified Supabase user JWT (`verify_jwt = true`).

## Free-tier expectation
Cloudflare Workers AI documents a free allocation of 10,000 Neurons per day. It resets at 00:00 UTC. This is a quota, not unlimited use; requests can stop when the allowance is exhausted. Model-specific neuron costs vary with input/output tokens. See the official pricing page before enabling this provider.

The 3B model runs on Cloudflare's servers, not on the visitor's computer. It therefore does not load a multi-gigabyte model into a low-memory laptop or phone. Its response quality is still below larger reasoning models and can be wrong, especially on complicated chess positions.

## Server-side secrets
The Edge Function expects two secrets:
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`

These must be managed by an account owner who meets the provider's currently effective eligibility rules and is authorized to manage the project. Never place them in GitHub, `site-config.js`, `ai-app.js`, or any browser bundle. Cloudflare has announced an age-policy change from 18+ to 16+, with the revised Privacy Policy scheduled to take effect on January 15, 2027. As of December 21, 2026, do not assume that future change is already in force: follow the terms currently effective for the account and ask a parent or legal guardian to review provider eligibility. Do not create or use an account contrary to its current terms, and do not bypass age requirements.

The API token should be restricted to the minimum Workers AI permissions required by Cloudflare. Store it only in Supabase Edge Function Secrets.

## Public access control
- A visitor must sign in with Discord before sending chat messages.
- Supabase's Edge Function gateway validates the user JWT.
- The function validates message roles, length, and total request size.
- It applies a best-effort per-user request cooldown.
- Cloudflare's account-level daily neuron allowance remains the hard free-tier limit.
- The browser stores recent messages only in JavaScript memory. Refreshing or starting a new chat clears them.
- Do not log question text or provider credentials.

## Privacy
Cloudflare states that Workers AI customer content is processed only as needed to provide the service and is not used to train Cloudflare or third-party products. Operational metadata may still be retained. Do not send passwords, API keys, private Discord member details, or sensitive personal information to the assistant.

## Scope
The website assistant is Q&A only. It cannot control the Discord bot dashboard, read private server data, or operate Chess Analytics. Future actions require authenticated permissions, a preview, explicit confirmation, and audit logging.
