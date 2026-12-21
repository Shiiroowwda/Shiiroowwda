# LocalAi: Production and Local modes

LocalAi has two response modes:

- **Production** sends chat messages to the Supabase `shiroows-ai` Edge Function. The cloud provider must be configured separately.
- **Local · Owner** sends chat messages directly from the browser to `http://127.0.0.1:8080`. It is shown only after Supabase Auth verifies the signed-in Discord identity against the configured website owner Discord ID.

The Local mode is a development/testing path. It does not call the Supabase AI function and does not send the Local conversation to the cloud provider. Switching modes clears the current conversation so messages from Local mode are not accidentally forwarded to Production. Signing out also clears a Local conversation.

## Start the local model on Windows

Install llama.cpp if it is not already installed, then run this in PowerShell:

```powershell
llama-server -hf Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q4_K_M --host 127.0.0.1 --port 8080 --ctx-size 2048 --threads 4 --cors-origins http://shiroows.run.place,http://127.0.0.1:5500,http://localhost:5500
```

The first run downloads the model. Keep the terminal open while using Local mode. The model server listens only on loopback (`127.0.0.1`); do not change this to `0.0.0.0` or expose the server to the LAN.

When the server is ready, the health endpoint should respond at:

`http://127.0.0.1:8080/health`

Open the Shiroows AI page, sign in with the owner Discord account, select **Local · Owner**, and send a test message. Stop the local model with `Ctrl+C` in its terminal.

## Browser origin / CORS

The model server permits only the known website origin and common local development origins listed in the command. If the website is being served from a different local port, add that exact origin to `--cors-origins`. The browser page also has a Content Security Policy entry allowing only the local model host on port 8080.

## Scope and limitations

- Local mode is visible only to the owner account identified through Supabase Auth's Discord identity data.
- The owner check controls the website UI. The local model remains a process on the owner's own computer, bound to loopback.
- The local mode uses a compact Shiroows system prompt in the frontend, suitable for testing. It is not the complete production knowledge base.
- Qwen 0.5B is a very small model. Its Indonesian answers, factual accuracy, and instruction-following may be weaker than a hosted larger model.
- Local chat remains in the current tab only. It is not saved as permanent chat history.
