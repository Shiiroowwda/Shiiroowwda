# LocalAi: Production, Local mode, knowledge, and owner notes

LocalAi has two response modes:

- **Production** sends chat messages to the Supabase `shiroows-ai` Edge Function. The cloud provider must be configured separately.
- **Local · Owner** sends chat messages directly from the browser to `http://127.0.0.1:8080`. The control is shown only after Supabase Auth verifies the signed-in Discord identity against the configured website owner Discord ID.

The Local mode does not call the Supabase AI function and does not send the Local conversation to the cloud provider. Switching modes clears the current conversation. Signing out clears the Local conversation.

## Start the local model on Windows

Install llama.cpp if it is not already installed, then run this in Command Prompt or PowerShell:

```cmd
llama-server -hf Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q4_K_M --host 127.0.0.1 --port 8080 --ctx-size 2048 --threads 4 --cors-origins https://shiroows.run.place,http://shiroows.run.place,http://127.0.0.1:5500,http://localhost:5500
```

The first run downloads the model. Keep the terminal open while using Local mode. The model server listens only on loopback (`127.0.0.1`); do not change this to `0.0.0.0` or expose the server to the LAN.

When the server is ready, it logs that the model is loaded and is listening on port 8080. The health endpoint is:

`http://127.0.0.1:8080/health`

Open the Shiroows AI page, sign in with the owner Discord account, select **Local · Owner**, and send a test message. Stop the local model with `Ctrl+C` in its terminal.

## Local knowledge retrieval

The file `local-ai-knowledge.js` contains curated public facts about Shiroows, project status, dashboard plans, Chess Analytics, and chess rules and concepts. LocalAi searches this small knowledge set for each question. Strong matches with verified facts can be answered directly from the reference rather than asking the small model to invent an answer. Other matched questions send only a few relevant excerpts to Qwen as context.

If no relevant reference is found, LocalAi should say that it does not have verified information rather than guess. Keep project status and planned-vs-released features accurate when editing the knowledge file.

## Teach LocalAi directly in chat

In **Local · Owner** mode, the owner can teach LocalAi without leaving the conversation. Start a message with one of these explicit prefixes:

- `Remember this: Zaderoith is a Developer and technical-support contributor to Shiroows.`
- `Correction: Chess Analytics is an early-access tool for reviewing imported chess games.`
- `Learn: Shiroows roadmap = LocalAi, Chess Analytics, and the Discord dashboard.`

LocalAi confirms when a note has been saved and can retrieve it in later questions in Local mode. A note with the same title is updated instead of duplicated. Use **Teach LocalAi** to review or remove saved notes.

Notes are:
- Stored in browser `localStorage` on this device only.
- Limited to 30 notes, 80 characters per title, and 700 characters per note.
- Retrieved as context when a question matches the note.
- Not automatically created from ordinary conversations.
- Not shared with Production mode or other devices.

This is retrieval memory, not model training or fine-tuning. The model weights do not change. Save only accurate, approved facts. Do not save secrets, passwords, API keys, private member information, or other sensitive details.

## Browser origin / CORS

The model server permits only the website origin and common local development origins listed in the command. If using another local development port, add that exact origin to `--cors-origins`. The browser page's Content Security Policy allows the local model host on port 8080.

## Limitations

- Local mode is a development/testing path and is shown only to the owner account.
- The owner check controls the website UI. The local model itself is a process on the owner's own computer, bound to loopback.
- Qwen 0.5B is very small. Indonesian answers, reasoning, and instruction-following may be weaker than hosted larger models.
- Curated retrieval improves factual answers but does not turn the small model into ChatGPT. It only knows what is in the reference knowledge and owner-approved notes.
- Local chat stays in the current tab and is not saved as permanent chat history.
