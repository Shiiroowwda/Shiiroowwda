const MAX_REQUEST_BYTES = 8192;
const allowedOrigins = new Set([
  "http://shiroows.run.place",
  "https://shiroows.run.place",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
  "http://localhost:5173",
  "http://127.0.0.1:5173"
]);

function cors(origin: string) {
  const allowed = allowedOrigins.has(origin);
  return {
    "Access-Control-Allow-Origin": allowed ? origin : "null",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer"
  };
}

function json(payload: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  const headers = cors(origin);

  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers });
  }

  if (!allowedOrigins.has(origin)) {
    return json({ error: "Origin not allowed." }, 403, headers);
  }

  if (req.method !== "POST") {
    return json({ error: "Use POST for this endpoint." }, 405, headers);
  }

  const contentType = req.headers.get("content-type") || "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    return json({ error: "Content-Type must be application/json." }, 415, headers);
  }
  const contentLength = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return json({ error: "Request body is too large." }, 413, headers);
  }

  let body: Record<string, unknown>;
  try {
    const reader = req.body?.getReader();
    if (!reader) throw new Error("Missing request body.");
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      totalBytes += chunk.value.byteLength;
      if (totalBytes > MAX_REQUEST_BYTES) {
        await reader.cancel();
        return json({ error: "Request body is too large." }, 413, headers);
      }
      chunks.push(chunk.value);
    }
    const bytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return json({ error: "Request body must be a JSON object." }, 400, headers);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return json({ error: "Request body must be valid JSON." }, 400, headers);
  }

  const mode = body.mode;
  const username = String(body.username || "").trim();
  if (!/^[A-Za-z0-9_-]{2,30}$/.test(username)) {
    return json({ error: "Enter a valid Lichess username." }, 400, headers);
  }

  let url: URL;
  let accept: string;
  if (mode === "profile") {
    url = new URL("https://lichess.org/api/user/" + encodeURIComponent(username));
    accept = "application/json";
  } else if (mode === "games") {
    const requestedMax = Number(body.max);
    const max = Number.isFinite(requestedMax) ? Math.max(1, Math.min(300, Math.floor(requestedMax))) : 100;
    url = new URL("https://lichess.org/api/games/user/" + encodeURIComponent(username));
    url.searchParams.set("max", String(max));
    url.searchParams.set("opening", "true");
    url.searchParams.set("clocks", "false");
    url.searchParams.set("evals", "false");
    url.searchParams.set("moves", "true");

    if (body.until !== null && body.until !== undefined) {
      const until = Number(body.until);
      if (!Number.isSafeInteger(until) || until <= 0) {
        return json({ error: "The Lichess pagination cursor is invalid." }, 400, headers);
      }
      url.searchParams.set("until", String(until));
    }
    accept = "application/x-chess-pgn";
  } else {
    return json({ error: "Unsupported Lichess operation." }, 400, headers);
  }

  try {
    const upstream = await fetch(url, {
      method: "GET",
      signal: AbortSignal.timeout(15000),
      headers: {
        "Accept": accept,
        "User-Agent": "ShiroowsChess/0.1 (https://shiroows.run.place)"
      },
      redirect: "follow"
    });
    const text = await upstream.text();
    if (!upstream.ok) {
      const message = upstream.status === 429
        ? "Lichess rate-limited this request. Wait a minute before trying again."
        : upstream.status === 404
          ? "That Lichess profile or game history was not found."
          : "Lichess returned HTTP " + upstream.status + ".";
      return json({ error: message, upstreamStatus: upstream.status }, upstream.status, headers);
    }

    if (mode === "profile") {
      let profile: unknown;
      try {
        profile = JSON.parse(text);
      } catch {
        return json({ error: "Lichess returned invalid profile data." }, 502, headers);
      }
      return json({ profile }, 200, headers);
    }

    return json({ pgn: text }, 200, headers);
  } catch {
    return json({ error: "Could not reach Lichess. Check the connection and retry." }, 502, headers);
  }
});
