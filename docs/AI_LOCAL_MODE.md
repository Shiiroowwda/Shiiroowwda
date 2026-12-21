# LocalAi: Local mode, page search, and browser-local memory

LocalAi has two response modes:

- **Production** sends chat messages to the Supabase `shiroows-ai` Edge Function. The cloud AI provider must be configured separately.
- **Local · Owner** sends chat messages directly from the browser to `http://127.0.0.1:8080`. The control is shown only after Supabase Auth verifies the signed-in Discord identity against the configured website owner Discord ID.

## Start the local model on Windows

Install llama.cpp if it is not already installed, then run this in Command Prompt or PowerShell:

```cmd
llama-server -hf Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q4_K_M --host 127.0.0.1 --port 8080 --ctx-size 2048 --threads 4 --cors-origins https://shiroows.run.place,http://shiroows.run.place,http://127.0.0.1:5500,http://localhost:5500
```

The first run downloads the model. Keep the terminal open while using Local mode. The model server listens only on loopback (`127.0.0.1`); do not bind it to `0.0.0.0` or expose it to the LAN.

When ready, it logs that the model is loaded and listening on port 8080. The health endpoint is:

`http://127.0.0.1:8080/health`

Open the Shiroows website, sign in with the owner Discord account, open LocalAi, and select **Local · Owner**. Stop the local model with `Ctrl+C` in its terminal.

## How LocalAi answers

For each Local-mode question, LocalAi:

1. Searches the public Shiroows homepage, Chess Analytics page, and dashboard preview for matching visible content.
2. Retrieves the most relevant approved reference notes and browser-local memory.
3. Sends only a small selection of context and recent chat history to Qwen.
4. Lets Qwen compose a response using the retrieved references plus its own general knowledge.

A reference is supporting context, not a fixed answer template. General questions can use the model's general knowledge. Specific claims about Shiroows must be supported by public pages or saved owner memory. When a reference contains a source URL, the model is instructed to identify the source and qualify statistics by platform and scope.

This version searches **public Shiroows pages and its local reference set**. It does not provide unrestricted live internet search or private account/dashboard search. A future external search integration would need a separately configured server-side provider; private search credentials must never be placed in browser JavaScript.

## Automatic owner memory

In **Local · Owner** mode, LocalAi can automatically retain selected safe project facts, corrections, and stated preferences shared in chat. No command prefix is required.

It does not automatically save every message. Questions, greetings, casual conversation, and unverified guesses are not treated as facts. Obvious credentials, contact details, and other sensitive patterns are filtered, but a client-side filter cannot guarantee perfect detection. Do not enter passwords, API keys, tokens, private messages, personal identifiers, or sensitive information.

Memory is:
- Stored in browser `localStorage` on this device only.
- Limited to 30 notes, 80 characters per title, and 700 characters per note.
- Retrieved as context for relevant future questions in Local mode.
- Reviewable and removable in **Manage memory**.
- Not synced to other devices or shared with Production mode.

This is retrieval memory, not model training or fine-tuning. Model weights do not change.

## Privacy and boundaries

- Public-page search reads only the visible content of the homepage, Chess Analytics, and dashboard preview. It does not fetch `account.html`, saved chess tables, private Discord messages, member records, or private dashboard data.
- The system prompt instructs the model not to disclose private information or credentials. Small local models can still make mistakes; do not use LocalAi as a privacy boundary for sensitive data.
- Local mode communicates with the local process on the same computer. It does not call the cloud AI function.
- The floating launcher on the homepage, account page, chess page, and dashboard preview opens the LocalAi page inside a side drawer. It uses the same sign-in session and local model process.

## Current limitations

- The local model is Qwen 2.5 0.5B and has limited reasoning and instruction-following ability.
- Search is limited to the public Shiroows pages and reference material described above, not the whole web.
- LocalAi cannot change site settings, moderate Discord, read private messages, access saved chess accounts, or run Stockfish from the assistant chat.
- Important chess evaluations and opening statistics should be checked against the cited source or Chess Analytics itself.
- Local chat history is temporary and is cleared when a new chat is started or the page is reloaded.
