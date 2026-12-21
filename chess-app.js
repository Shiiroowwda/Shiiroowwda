import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";

const $ = (id) => document.getElementById(id);
const config = window.SHIROOWS_CONFIG || {};
const supabase = window.supabase && config.supabaseUrl && config.supabasePublishableKey
  ? window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    })
  : null;

const state = {
  user: null,
  accounts: [],
  games: [],
  selectedKey: null,
  selectedMoves: [],
  selectedFen: null,
  selectedStartFen: null,
  currentMoveIndex: 0,
  boardFlipped: false,
  gameSearch: "",
  gameFilter: "all",
  engineWorker: null,
  engineReady: false,
  enginePromise: null,
  pendingSearch: null,
  cancelAnalysis: false,
  stopBatch: false,
  batchAnalysis: false,
  analysing: false
};

const PIECES = {
  wk: "♔", wq: "♕", wr: "♖", wb: "♗", wn: "♘", wp: "♙",
  bk: "♚", bq: "♛", br: "♜", bb: "♝", bn: "♞", bp: "♟︎"
};
const PIECE_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const CATEGORY_ORDER = ["Brilliant", "Best", "Great", "Excellent", "Good", "Inaccuracy", "Mistake", "Blunder"];
const GAME_METRICS = [{"key":"Brilliant","icon":"✦","label":"Brilliant"},{"key":"Best","icon":"★","label":"Best"},{"key":"Great","icon":"◆","label":"Great"},{"key":"Excellent","icon":"✓","label":"Excellent"},{"key":"Good","icon":"●","label":"Good"},{"key":"Inaccuracy","icon":"!","label":"Inaccuracy"},{"key":"Mistake","icon":"?!","label":"Mistake"},{"key":"Blunder","icon":"×","label":"Blunder"},{"key":"Tricky","icon":"⚡","label":"Tricky"}];

function setStatus(message, kind) {
  const el = $("statusMessage");
  el.textContent = message || "";
  el.dataset.kind = kind || "info";
}
function setImportStatus(message) {
  $("importMessage").textContent = message || "";
}
function setAnalysisStatus(message) {
  $("analysisMessage").textContent = message || "";
}
function formatBytes(value) {
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes >= 1073741824) return (bytes / 1073741824).toFixed(2) + " GB";
  if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + " MB";
  if (bytes >= 1024) return (bytes / 1024).toFixed(0) + " KB";
  return Math.round(bytes) + " B";
}
async function updateBrowserDiagnostics() {
  const button = $("refreshPerformanceButton");
  if (button) button.disabled = true;
  try {
    const memory = window.performance && window.performance.memory ? window.performance.memory : null;
    if (memory && Number.isFinite(memory.usedJSHeapSize)) {
      const used = memory.usedJSHeapSize;
      const allocated = Number(memory.totalJSHeapSize) || 0;
      const limit = Number(memory.jsHeapSizeLimit) || allocated;
      const ratio = limit > 0 ? Math.min(100, Math.max(0, used / limit * 100)) : 0;
      $("heapValue").textContent = formatBytes(used) + (limit ? " / " + formatBytes(limit) : "");
      $("heapMeta").textContent = allocated ? "Allocated " + formatBytes(allocated) + " · browser estimate" : "Browser JavaScript heap estimate.";
      $("heapBar").style.width = ratio.toFixed(1) + "%";
    } else {
      $("heapValue").textContent = "Unavailable";
      $("heapMeta").textContent = "This browser does not expose JavaScript heap metrics.";
      $("heapBar").style.width = "0%";
    }
    const storageApi = navigator.storage;
    if (storageApi && typeof storageApi.estimate === "function") {
      try {
        const estimate = await storageApi.estimate();
        const usage = Number(estimate.usage);
        const quota = Number(estimate.quota);
        if (Number.isFinite(usage) && Number.isFinite(quota) && quota > 0) {
          const ratio = Math.min(100, Math.max(0, usage / quota * 100));
          $("storageValue").textContent = formatBytes(usage) + " / " + formatBytes(quota);
          $("storageMeta").textContent = ratio.toFixed(1) + "% of this site's browser storage quota";
          $("storageBar").style.width = ratio.toFixed(1) + "%";
        } else {
          $("storageValue").textContent = "Unavailable";
          $("storageMeta").textContent = "The browser did not return a storage estimate.";
          $("storageBar").style.width = "0%";
        }
      } catch (_) {
        $("storageValue").textContent = "Unavailable";
        $("storageMeta").textContent = "Storage estimate is unavailable in this browser.";
        $("storageBar").style.width = "0%";
      }
    } else {
      $("storageValue").textContent = "Unavailable";
      $("storageMeta").textContent = "This browser does not expose the Storage API.";
      $("storageBar").style.width = "0%";
    }
    const deviceMemory = Number(navigator.deviceMemory);
    $("deviceMemoryValue").textContent = Number.isFinite(deviceMemory) && deviceMemory > 0 ? "≈ " + deviceMemory + " GB" : "Unavailable";
    $("deviceMemoryMeta").textContent = Number.isFinite(deviceMemory) && deviceMemory > 0 ? "Coarse device RAM estimate supplied by browser." : "The browser does not expose device memory.";
    const cores = Number(navigator.hardwareConcurrency);
    $("cpuThreadsValue").textContent = Number.isFinite(cores) && cores > 0 ? String(cores) : "Unavailable";
    $("cpuThreadsMeta").textContent = "Logical CPU threads reported by browser.";
    const navigation = window.performance && performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
    const loadTime = navigation && Number(navigation.loadEventEnd) > 0 ? Number(navigation.loadEventEnd) : 0;
    $("pageLoadValue").textContent = loadTime ? Math.round(loadTime) + " ms" : "Not ready";
    $("pageLoadMeta").textContent = loadTime ? "Navigation start to window load event." : "Refresh after the page finishes loading.";
    const updated = new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" }).format(new Date());
    $("performanceNote").textContent = "Updated " + updated + ". Browser estimates only; no readings are sent to Shiroows. Site storage is not whole-disk free space.";
  } catch (error) {
    $("performanceNote").textContent = "Some performance metrics could not be read in this browser.";
    console.warn("Browser diagnostics unavailable:", error);
  } finally {
    if (button) button.disabled = false;
  }
}
function setWorkspaceTab(name) {
  const active = name === "library" ? "library" : "review";
  document.querySelectorAll(".workspace-tabs [role='tab']").forEach((tab) => {
    const selected = tab.dataset.workspaceTab === active;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  $("reviewWorkspace").hidden = active !== "review";
  $("libraryWorkspace").hidden = active !== "library";
}
function safeText(value, fallback) {
  return value === undefined || value === null || value === "" ? (fallback || "—") : String(value);
}
function gameKey(game) {
  return String(game.platform) + "|" + String(game.external_id);
}
function accountFor(platform) {
  return state.accounts.find((item) => item.platform === platform);
}
function formatDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date);
}
function formatRating(value) {
  return Number.isFinite(Number(value)) ? Math.round(Number(value)).toLocaleString("en") : "—";
}
function escapeText(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
function normalizeResult(headerResult, color) {
  if (headerResult === "1/2-1/2") return "draw";
  if (headerResult === "1-0") return color === "white" ? "win" : color === "black" ? "loss" : "unknown";
  if (headerResult === "0-1") return color === "black" ? "win" : color === "white" ? "loss" : "unknown";
  return "unknown";
}
function headerDate(headers) {
  const date = headers.UTCDate || headers.Date || "";
  const time = headers.UTCTime || "00:00:00";
  if (!/^\d{4}\.\d{2}\.\d{2}$/.test(date)) return null;
  const iso = date.replace(/\./g, "-") + "T" + time + "Z";
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
}
async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
function extractGameId(url, fallback) {
  if (url) {
    try {
      const parts = new URL(url).pathname.split("/").filter(Boolean);
      return parts[parts.length - 1] || fallback;
    } catch (_) {}
  }
  return fallback;
}

function isUnsupportedVariant(pgn, rules) {
  const normalizedRules = String(rules || "").trim().toLowerCase();
  if (normalizedRules && normalizedRules !== "chess" && normalizedRules !== "standard") return true;
  const match = String(pgn || "").match(/^\[Variant\s+"([^"]+)"\]/im);
  if (!match) return false;
  const variant = match[1].trim().toLowerCase();
  return variant !== "standard" && variant !== "normal" && variant !== "chess";
}
async function normalizePgn(pgn, meta, username) {
  if (isUnsupportedVariant(pgn)) throw new Error("Unsupported chess variant. Standard chess is currently supported.");
  const chess = new Chess();
  chess.loadPgn(pgn, { strict: false });
  const headers = chess.getHeaders();
  const white = (meta && meta.white && meta.white.username) || headers.White || null;
  const black = (meta && meta.black && meta.black.username) || headers.Black || null;
  const normalizedUsername = String(username || "").toLowerCase();
  let color = meta && meta.userColor ? meta.userColor : null;
  if (!color && normalizedUsername && white && String(white).toLowerCase() === normalizedUsername) color = "white";
  if (!color && normalizedUsername && black && String(black).toLowerCase() === normalizedUsername) color = "black";

  const resultHeader = (meta && meta.result) || headers.Result || "*";
  const sourcePlatform = (meta && meta.platform) || "pgn";
  const gameUrl = (meta && meta.url) || headers.Site || null;
  const externalId = (meta && meta.externalId) || extractGameId(gameUrl, await sha256(pgn));
  const playedAt = (meta && meta.playedAt) || headerDate(headers);
  const timeClass = (meta && meta.timeClass) || (
    /bullet/i.test(headers.Event || "") ? "bullet" :
    /blitz/i.test(headers.Event || "") ? "blitz" :
    /rapid/i.test(headers.Event || "") ? "rapid" :
    /classical/i.test(headers.Event || "") ? "classical" : null
  );
  const whiteRating = (meta && meta.whiteRating) || Number(headers.WhiteElo) || null;
  const blackRating = (meta && meta.blackRating) || Number(headers.BlackElo) || null;

  return {
    platform: sourcePlatform,
    external_id: String(externalId),
    game_url: gameUrl,
    played_at: playedAt,
    white_username: white,
    black_username: black,
    white_rating: whiteRating,
    black_rating: blackRating,
    user_color: color,
    opponent: color === "white" ? black : color === "black" ? white : (black || white || "Unknown opponent"),
    result: normalizeResult(resultHeader, color),
    opening: (meta && meta.opening) || headers.ECO || headers.Opening || null,
    time_class: timeClass,
    pgn: pgn.trim(),
    analysis_status: "not_analyzed",
    accuracy: null,
    analysis_summary: {},
    move_analysis: []
  };
}
function splitPgn(text) {
  const normalized = String(text || "").replace(/\r\n?/g, "\n").trim();
  if (!normalized) return [];
  const blocks = normalized.split(/(?=^\[Event\s)/m).map((part) => part.trim()).filter(Boolean);
  return blocks.length ? blocks : [normalized];
}
async function fetchResponse(url, accept) {
  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
    headers: accept ? { Accept: accept } : {}
  });
  if (response.status === 429) {
    throw new Error("The chess service rate-limited this request. Try again in about one minute.");
  }
  if (!response.ok) throw new Error("Request failed (" + response.status + "). Check the username and try again.");
  return response;
}
async function fetchJson(url) {
  const response = await fetchResponse(url, "application/json");
  return response.json();
}

async function requestLichessProxy(mode, username, options) {
  if (!supabase || !state.user) {
    throw new Error("Sign in with Discord before importing Lichess games. You can still import PGN files without signing in.");
  }
  const { data, error } = await supabase.functions.invoke("chess-proxy", {
    body: Object.assign({ mode: mode, username: username }, options || {})
  });
  if (error) {
    let detail = "";
    if (error.context && typeof error.context.json === "function") {
      try {
        const payload = await error.context.json();
        detail = payload && payload.error ? payload.error : "";
      } catch (_) {}
    }
    throw new Error(detail || error.message || "Lichess proxy request failed.");
  }
  if (!data || data.error) throw new Error(data && data.error ? data.error : "Lichess returned an invalid response.");
  return data;
}

function renderConnection() {
  $("loginButton").hidden = Boolean(state.user);
  $("signedInLabel").hidden = !state.user;
  $("signedInLabel").textContent = state.user ? "Saved to your Shiroows account" : "Local session only";
  $("connectionState").textContent = state.user ? "Cloud saving on" : "Temporary session";
  $("accountHint").textContent = state.user
    ? "Your imported accounts and game reviews are private to your Discord-linked account."
    : "Sign in before importing to save games across devices. Lichess profile import also requires sign-in; signed-out Chess.com and PGN imports stay only in this tab."
}
function renderAccounts() {
  const host = $("connectedAccounts");
  host.replaceChildren();
  if (!state.accounts.length) {
    const empty = document.createElement("p");
    empty.className = "muted small";
    empty.textContent = "No chess profile connected yet.";
    host.append(empty);
    return;
  }
  state.accounts.forEach((account) => {
    const row = document.createElement("div");
    row.className = "connected-account";
    const info = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = account.username;
    const meta = document.createElement("span");
    meta.textContent = (account.platform === "chess.com" ? "Chess.com" : "Lichess") + " · " +
      (account.current_rating ? "Rating " + formatRating(account.current_rating) : "Profile connected");
    info.append(title, meta);
    const unlink = document.createElement("button");
    unlink.type = "button";
    unlink.className = "text-button";
    unlink.textContent = "Remove";
    unlink.addEventListener("click", () => removeAccount(account.platform));
    row.append(info, unlink);
    host.append(row);
  });
}
function renderStats() {
  const games = state.games.slice().sort((a, b) => new Date(a.played_at || 0) - new Date(b.played_at || 0));
  const completed = games.filter((game) => game.result !== "unknown");
  const wins = completed.filter((game) => game.result === "win").length;
  const analysed = games.filter((game) => game.analysis_status === "complete" && Number.isFinite(Number(game.accuracy)));
  const avgAccuracy = analysed.length
    ? analysed.reduce((sum, game) => sum + Number(game.accuracy), 0) / analysed.length
    : null;
  let currentStreak = 0;
  let bestStreak = 0;
  let running = 0;
  games.forEach((game) => {
    if (game.result === "win") {
      running += 1;
      bestStreak = Math.max(bestStreak, running);
    } else if (game.result === "loss" || game.result === "draw") {
      running = 0;
    }
  });
  for (let i = games.length - 1; i >= 0; i -= 1) {
    if (games[i].result === "win") currentStreak += 1;
    else if (games[i].result === "unknown") continue;
    else break;
  }
  const rating = state.accounts.slice().sort((a, b) => new Date(b.last_synced_at || 0) - new Date(a.last_synced_at || 0))[0];
  $("statGames").textContent = games.length.toLocaleString("en");
  $("statAccuracy").textContent = avgAccuracy === null ? "—" : avgAccuracy.toFixed(1) + "%";
  $("statWinRate").textContent = completed.length ? (wins / completed.length * 100).toFixed(1) + "%" : "—";
  $("statStreak").textContent = String(currentStreak);
  $("statBestStreak").textContent = String(bestStreak);
  $("statRating").textContent = rating && rating.current_rating ? formatRating(rating.current_rating) : "—";
  $("statAccuracyNote").textContent = analysed.length
    ? "Across " + analysed.length + " analysed games"
    : "Appears after game analysis";
}
function renderGameList() {
  const host = $("gameList");
  host.replaceChildren();
  const allGames = state.games.slice().sort((a, b) => new Date(b.played_at || 0) - new Date(a.played_at || 0));
  $("tabGameCount").textContent = String(allGames.length);
  const query = String(state.gameSearch || "").trim().toLowerCase();
  const games = allGames.filter((game) => {
    const searchable = [game.white_username, game.black_username, game.opponent, game.opening, game.platform, game.time_class, game.result].filter(Boolean).join(" ").toLowerCase();
    if (query && !searchable.includes(query)) return false;
    if (state.gameFilter === "win" && game.result !== "win") return false;
    if (state.gameFilter === "loss" && game.result !== "loss") return false;
    if (state.gameFilter === "draw" && game.result !== "draw") return false;
    if (state.gameFilter === "analysed" && game.analysis_status !== "complete") return false;
    if (state.gameFilter === "unanalysed" && game.analysis_status === "complete") return false;
    return true;
  });
  $("gameCountLabel").textContent = games.length === allGames.length ? games.length + (games.length === 1 ? " game" : " games") : games.length + " of " + allGames.length + " games";
  if (!games.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = allGames.length ? "No games match these filters." : "Connect a public chess profile or import a PGN file to get started."; 
    host.append(empty);
    return;
  }
  games.forEach((game) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "game-row" + (state.selectedKey === gameKey(game) ? " is-selected" : "");
    item.addEventListener("click", () => selectGame(gameKey(game)));
    const main = document.createElement("span");
    main.className = "game-main";
    const players = document.createElement("strong");
    players.textContent = safeText(game.white_username, "White") + " vs " + safeText(game.black_username, "Black");
    const meta = document.createElement("small");
    meta.textContent = formatDate(game.played_at) + " · " + (game.time_class || game.platform || "PGN").toUpperCase();
    main.append(players, meta);
    const counts = (game.analysis_summary && game.analysis_summary.counts) || {};
    const tricky = Number((game.analysis_summary && game.analysis_summary.trickyCount) || (game.move_analysis || []).filter((entry) => entry.tricky).length || 0);
    const metrics = document.createElement("span");
    metrics.className = "game-category-counts";
    metrics.setAttribute("aria-label", "Move category counts");
    GAME_METRICS.forEach((metric) => {
      const amount = metric.key === "Tricky" ? tricky : Number(counts[metric.key] || 0);
      const count = document.createElement("span");
      count.className = "game-category-count " + metric.key.toLowerCase();
      count.title = metric.label + ": " + amount;
      count.setAttribute("aria-label", metric.label + ": " + amount);
      const icon = document.createElement("i");
      icon.textContent = metric.icon;
      const number = document.createElement("b");
      number.textContent = String(amount);
      count.append(icon, number);
      metrics.append(count);
    });
    const side = document.createElement("span");
    side.className = "game-side";
    const result = document.createElement("span");
    result.className = "game-result " + (game.result || "unknown");
    result.textContent = (game.result || "unknown").toUpperCase();
    const status = document.createElement("small");
    status.className = "game-analysis-state";
    status.textContent = game.analysis_status === "complete" ? "Analysed · " + Number(game.accuracy).toFixed(1) + "%" : game.analysis_status === "failed" ? "Analysis failed" : "Not analysed";
    side.append(result, status);
    item.append(main, metrics, side);
    host.append(item);
  });
}
function renderAll() {
  renderConnection();
  renderAccounts();
  renderStats();
  renderGameList();
}

function getSelectedGame() {
  return state.games.find((game) => gameKey(game) === state.selectedKey) || null;
}
async function selectGame(key) {
  setWorkspaceTab("review");
  state.selectedKey = key;
  renderGameList();
  const game = getSelectedGame();
  if (!game) return;
  $("reviewTitle").textContent = safeText(game.opponent, "Move review");
  $("reviewMeta").textContent = formatDate(game.played_at) + " · " + safeText(game.platform, "PGN");
  $("reviewEmpty").hidden = true;
  $("reviewContent").hidden = false;
  setAnalysisStatus("");
  try {
    if (!game.pgn && state.user) {
      const { data, error } = await supabase.from("chess_games")
        .select("pgn, move_analysis, analysis_summary")
        .eq("user_id", state.user.id)
        .eq("platform", game.platform)
        .eq("external_id", game.external_id)
        .single();
      if (error) throw error;
      game.pgn = data.pgn;
      game.move_analysis = data.move_analysis || [];
      game.analysis_summary = data.analysis_summary || {};
    }
    if (!game.pgn) throw new Error("The PGN for this game is not available.");
    const chess = new Chess();
    chess.loadPgn(game.pgn, { strict: false });
    const headers = chess.getHeaders();
    state.selectedStartFen = headers.FEN || new Chess().fen();
    state.selectedMoves = chess.history({ verbose: true });
    state.selectedFen = state.selectedMoves.length ? state.selectedMoves[state.selectedMoves.length - 1].after : state.selectedStartFen;
    state.currentMoveIndex = state.selectedMoves.length;
    renderReview(game);
  } catch (error) {
    $("reviewEmpty").hidden = false;
    $("reviewContent").hidden = true;
    setStatus("Could not load this game's PGN: " + error.message, "error");
  }
}
function renderBoard(fen, move) {
  const board = $("chessBoard");
  board.replaceChildren();
  const chess = new Chess(fen);
  const sourceRows = chess.board();
  const rows = state.boardFlipped ? sourceRows.slice().reverse().map((row) => row.slice().reverse()) : sourceRows;
  rows.forEach((row, rank) => {
    row.forEach((piece, file) => {
      const originalRank = state.boardFlipped ? 7 - rank : rank;
      const originalFile = state.boardFlipped ? 7 - file : file;
      const squareName = "abcdefgh"[originalFile] + String(8 - originalRank);
      const square = document.createElement("div");
      square.className = "square " + ((rank + file) % 2 === 0 ? "light" : "dark");
      if (move && move.from === squareName) square.classList.add("last-from");
      if (move && move.to === squareName) square.classList.add("last-to");
      square.setAttribute("aria-label", squareName + (piece ? " " + (piece.color === "w" ? "white " : "black ") + piece.type : " empty"));
      if (piece) {
        const symbol = document.createElement("img");
        symbol.className = "piece-image";
        symbol.alt = (piece.color === "w" ? "White " : "Black ") + piece.type;
        symbol.src = "https://lichess1.org/assets/piece/cburnett/" + (piece.color === "w" ? "w" : "b") + piece.type.toUpperCase() + ".svg";
        symbol.loading = "lazy";
        square.append(symbol);
      }
      if (file === 0 || rank === 7) {
        const coordinate = document.createElement("span");
        coordinate.className = "coordinate";
        coordinate.textContent = file === 0 ? String(8 - originalRank) : "abcdefgh"[originalFile];
        square.append(coordinate);
      }
      board.append(square);
    });
  });
}
function showMoveAt(moveIndex) {
  const moves = state.selectedMoves || [];
  const nextIndex = Math.max(0, Math.min(moves.length, Number(moveIndex) || 0));
  state.currentMoveIndex = nextIndex;
  const move = nextIndex ? moves[nextIndex - 1] : null;
  const fen = move ? move.after : (state.selectedStartFen || new Chess().fen());
  state.selectedFen = fen;
  renderBoard(fen, move);
  $("currentMoveLabel").textContent = move ? (Math.floor((nextIndex - 1) / 2) + 1) + (move.color === "w" ? ". " : "... ") + move.san : "Starting position";
  [["firstMoveButton", nextIndex === 0], ["previousMoveButton", nextIndex === 0], ["nextMoveButton", nextIndex >= moves.length], ["lastMoveButton", nextIndex >= moves.length]].forEach(([id, disabled]) => { if ($(id)) $(id).disabled = disabled; });
  $("moveList").querySelectorAll(".move-item").forEach((button) => button.classList.toggle("is-current", Number(button.dataset.ply) === nextIndex));
}
function renderReview(game) {
  $("reviewTitle").textContent = safeText(game.opponent, "Move review");
  $("reviewMeta").textContent = formatDate(game.played_at) + " · " +
    (game.platform === "pgn" ? "Imported PGN" : game.platform === "chess.com" ? "Chess.com" : "Lichess");
  $("reviewResult").textContent = (game.result || "unknown").toUpperCase();
  $("reviewResult").className = "pill result-pill " + (game.result || "unknown");
  const moves = state.selectedMoves || [];
  const lastMove = moves.length ? moves[moves.length - 1] : null;
  renderBoard(lastMove ? lastMove.after : new Chess().fen(), lastMove);
  $("moveCount").textContent = String(moves.length);
  $("moveList").replaceChildren();
  if (!moves.length) {
    $("moveList").textContent = "No moves found in this PGN.";
  } else {
    moves.forEach((move, index) => {
      const analysis = (game.move_analysis || []).find((entry) => entry.ply === index + 1);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "move-item";
      button.dataset.ply = String(index + 1);
      button.addEventListener("click", () => showMoveAt(index + 1));
      const label = document.createElement("span");
      label.textContent = (Math.floor(index / 2) + 1) + (move.color === "w" ? ". " : "... ") + move.san;
      button.append(label);
      if (analysis) {
        const badge = document.createElement("small");
        badge.className = "move-category " + analysis.category.toLowerCase();
        badge.textContent = analysis.category + " · " + Number(analysis.accuracy || 0).toFixed(0) + "%";
        button.append(badge);
        if (analysis.tricky) {
          const trickyBadge = document.createElement("small");
          trickyBadge.className = "move-category tricky";
          trickyBadge.textContent = "Tricky";
          button.append(trickyBadge);
        }
      }
      $("moveList").append(button);
    });
  }
  showMoveAt(moves.length);
  if (game.analysis_status === "complete" && game.analysis_summary) {
    renderSummary(game.analysis_summary, game.move_analysis || []);
  } else {
    $("analysisSummary").hidden = true;
    $("analysisPrompt").hidden = false;
  }
  $("analyzeSelectedButton").disabled = state.analysing;
}
function renderSummary(summary, moveAnalysis) {
  $("analysisSummary").hidden = false;
  $("analysisPrompt").hidden = true;
  $("gameAccuracy").textContent = Number(summary.accuracy || 0).toFixed(1) + "%";
  $("whiteAccuracy").textContent = Number(summary.whiteAccuracy || 0).toFixed(1) + "%";
  $("blackAccuracy").textContent = Number(summary.blackAccuracy || 0).toFixed(1) + "%";
  const counts = summary.counts || {};
  $("categoryBreakdown").replaceChildren();
  CATEGORY_ORDER.forEach((category) => {
    const count = Number(counts[category] || 0);
    const chip = document.createElement("span");
    chip.className = "category-chip " + category.toLowerCase();
    chip.textContent = category + " · " + count;
    $("categoryBreakdown").append(chip);
  });
  const trickyCount = Number((summary && summary.trickyCount) || moveAnalysis.filter((entry) => entry.tricky).length || 0);
  const trickyChip = document.createElement("span");
  trickyChip.className = "category-chip tricky";
  trickyChip.textContent = "Tricky · " + trickyCount;
  $("categoryBreakdown").append(trickyChip);
  $("analysisDepthLabel").textContent = "Stockfish 19.0.2 Lite · depth " + safeText(summary.depth, "12");
}
function renderProgress(done, total, label) {
  const percent = total ? Math.round(done / total * 100) : 0;
  $("analysisProgress").hidden = false;
  $("analysisProgressBar").style.width = percent + "%";
  $("analysisProgressText").textContent = label || (done + " / " + total + " moves");
}

async function saveAccounts() {
  if (!supabase || !state.user || !state.accounts.length) return;
  const rows = state.accounts.map((account) => ({
    user_id: state.user.id,
    platform: account.platform,
    username: account.username,
    display_name: account.display_name || account.username,
    current_rating: account.current_rating || null,
    profile_data: account.profile_data || {},
    last_synced_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }));
  const { error } = await supabase.from("chess_accounts").upsert(rows, { onConflict: "user_id,platform" });
  if (error) throw error;
}
async function saveGames(games) {
  if (!supabase || !state.user || !games.length) return;
  const rows = games.map((game) => ({
    user_id: state.user.id,
    platform: game.platform,
    external_id: game.external_id,
    game_url: game.game_url,
    played_at: game.played_at,
    white_username: game.white_username,
    black_username: game.black_username,
    white_rating: game.white_rating,
    black_rating: game.black_rating,
    user_color: game.user_color,
    opponent: game.opponent,
    result: game.result,
    opening: game.opening,
    time_class: game.time_class,
    pgn: game.pgn
  }));
  for (let offset = 0; offset < rows.length; offset += 25) {
    const { error } = await supabase.from("chess_games").upsert(rows.slice(offset, offset + 25), {
      onConflict: "user_id,platform,external_id",
      ignoreDuplicates: true
    });
    if (error) throw error;
  }
}
async function loadSavedData() {
  if (!supabase || !state.user) return;
  $("libraryLoading").hidden = false;
  try {
    const [accountResult, gameResult] = await Promise.all([
      supabase.from("chess_accounts")
        .select("platform, username, display_name, current_rating, profile_data, last_synced_at")
        .eq("user_id", state.user.id)
        .order("platform"),
      supabase.from("chess_games")
        .select("platform, external_id, game_url, played_at, white_username, black_username, white_rating, black_rating, user_color, opponent, result, opening, time_class, analysis_status, accuracy, analysis_summary")
        .eq("user_id", state.user.id)
        .order("played_at", { ascending: false })
        .limit(1000)
    ]);
    if (accountResult.error) throw accountResult.error;
    if (gameResult.error) throw gameResult.error;
    state.accounts = accountResult.data || [];
    state.games = gameResult.data || [];
    renderAll();
    if (state.selectedKey && state.games.some((game) => gameKey(game) === state.selectedKey)) {
      await selectGame(state.selectedKey);
    }
  } catch (error) {
    setStatus("Could not load saved Chess data: " + error.message, "error");
  } finally {
    $("libraryLoading").hidden = true;
  }
}
async function removeAccount(platform) {
  const account = accountFor(platform);
  if (!account) return;
  if (!confirm("Remove this connected profile from Shiroows Chess? Imported games will remain in your library.")) return;
  state.accounts = state.accounts.filter((item) => item.platform !== platform);
  if (state.user) {
    const { error } = await supabase.from("chess_accounts").delete().eq("user_id", state.user.id).eq("platform", platform);
    if (error) {
      setStatus(error.message, "error");
      await loadSavedData();
      return;
    }
  }
  renderAll();
}

function mergeImportedGames(incoming) {
  const merged = new Map(state.games.map((game) => [gameKey(game), game]));
  incoming.forEach((game) => merged.set(gameKey(game), game));
  state.games = Array.from(merged.values()).sort((a, b) => new Date(b.played_at || 0) - new Date(a.played_at || 0));
  renderStats();
  renderGameList();
}

async function importChessCom(username, limit) {
  const user = encodeURIComponent(username.trim().toLowerCase());
  const profile = await fetchJson("https://api.chess.com/pub/player/" + user);
  const account = {
    platform: "chess.com",
    username: profile.username || username,
    display_name: profile.name || profile.username || username,
    current_rating: null,
    profile_data: { country: profile.country || null, title: profile.title || null, url: profile.url || null }
  };

  // Show the profile as soon as the public player endpoint responds.
  state.accounts = state.accounts.filter((item) => item.platform !== account.platform);
  state.accounts.push(account);
  renderAccounts();
  renderStats();
  if (state.user) await saveAccounts();

  setImportStatus("Profile loaded. Fetching rating and game archives…");
  const stats = await fetchJson("https://api.chess.com/pub/player/" + user + "/stats");
  const rapid = stats.chess_rapid || stats.chess_blitz || stats.chess_bullet || {};
  account.current_rating = rapid.last && rapid.last.rating ? rapid.last.rating : null;
  account.profile_data.stats = stats;
  renderAccounts();
  renderStats();
  if (state.user) await saveAccounts();

  const archives = await fetchJson("https://api.chess.com/pub/player/" + user + "/games/archives");
  const imported = [];
  const skipped = { unsupported: 0, invalid: 0 };
  const archiveUrls = (archives.archives || []).slice().reverse();
  for (const archiveUrl of archiveUrls) {
    if (imported.length >= limit) break;
    setImportStatus("Reading archive " + (archiveUrls.indexOf(archiveUrl) + 1) + " of " + archiveUrls.length + "…");
    const archive = await fetchJson(archiveUrl);
    const games = (archive.games || []).filter((item) => item.pgn)
      .sort((a, b) => Number(b.end_time || 0) - Number(a.end_time || 0));
    for (const item of games) {
      if (imported.length >= limit) break;
      if (isUnsupportedVariant(item.pgn, item.rules)) {
        skipped.unsupported += 1;
        continue;
      }
      const playedAt = item.end_time ? new Date(item.end_time * 1000).toISOString() : null;
      try {
        const game = await normalizePgn(item.pgn, {
        platform: "chess.com",
        externalId: item.uuid || item.url || String(item.end_time),
        url: item.url,
        playedAt: playedAt,
        white: item.white,
        black: item.black,
        whiteRating: item.white && item.white.rating,
        blackRating: item.black && item.black.rating,
        timeClass: item.time_class,
        opening: item.eco && item.eco.name
        }, account.username);
        imported.push(game);
      } catch (error) {
        skipped.invalid += 1;
        console.warn("Skipped an invalid Chess.com PGN:", item.uuid || item.url || "unknown", error);
      }
    }
    mergeImportedGames(imported);
  }
  return { account, games: imported, skipped, profileUrl: profile.url || null };
}
function parseLichessDate(headers) {
  return headerDate(headers);
}
async function importLichess(username, limit) {
  const profilePayload = await requestLichessProxy("profile", username.trim());
  const profile = profilePayload.profile;
  const perfs = profile.perfs || {};
  const preference = perfs.rapid || perfs.blitz || perfs.bullet || perfs.classical || {};
  const account = {
    platform: "lichess",
    username: profile.username || username,
    display_name: profile.username || username,
    current_rating: preference.rating || null,
    profile_data: {
      title: profile.title || null,
      online: Boolean(profile.online),
      perfs: perfs,
      profileUrl: "https://lichess.org/@/" + encodeURIComponent(profile.username || username)
    }
  };
  state.accounts = state.accounts.filter((item) => item.platform !== account.platform);
  state.accounts.push(account);
  renderAccounts();
  renderStats();
  if (state.user) await saveAccounts();

  const imported = [];
  const skipped = { unsupported: 0, invalid: 0 };
  let until = null;
  let requestCount = 0;
  while (imported.length < limit && requestCount < 8) {
    const batchSize = Math.min(300, limit - imported.length);
    setImportStatus("Downloading Lichess games · " + imported.length + " / " + limit + "…");
    const exportData = await requestLichessProxy("games", account.username, { max: batchSize, until: until });
    const blocks = splitPgn(exportData.pgn || "");
    if (!blocks.length) break;
    let oldest = null;
    for (const pgn of blocks) {
      if (imported.length >= limit) break;
      const rawHeaders = {};
      String(pgn || "").split(/\r?\n/).forEach((line) => {
        const match = line.match(/^\[([A-Za-z0-9_]+)\s+"(.*)"\]\s*$/);
        if (match) rawHeaders[match[1]] = match[2];
      });
      const date = parseLichessDate(rawHeaders);
      if (date) {
        const timestamp = Date.parse(date);
        if (oldest === null || timestamp < oldest) oldest = timestamp;
      }
      if (isUnsupportedVariant(pgn, rawHeaders.Variant)) {
        skipped.unsupported += 1;
        continue;
      }
      try {
        const parsed = new Chess();
        parsed.loadPgn(pgn, { strict: false });
        const headers = parsed.getHeaders();
        const url = headers.Site || null;
        const game = await normalizePgn(pgn, {
          platform: "lichess",
          externalId: extractGameId(url, await sha256(pgn)),
          url: url,
          playedAt: date,
          whiteRating: Number(headers.WhiteElo) || null,
          blackRating: Number(headers.BlackElo) || null,
          timeClass: /bullet/i.test(headers.Event || "") ? "bullet" :
            /blitz/i.test(headers.Event || "") ? "blitz" :
            /rapid/i.test(headers.Event || "") ? "rapid" :
            /classical/i.test(headers.Event || "") ? "classical" : null
        }, account.username);
        imported.push(game);
      } catch (error) {
        skipped.invalid += 1;
        console.warn("Skipped an invalid Lichess PGN:", error);
      }
    }
    mergeImportedGames(imported);
    requestCount += 1;
    if (blocks.length < batchSize || oldest === null) break;
    until = oldest - 1;
    if (until <= 0) break;
  }
  return { account, games: imported, skipped, profileUrl: account.profile_data.profileUrl };
}
async function connectProfile() {
  const platform = $("platformSelect").value;
  const username = $("usernameInput").value.trim();
  const limitValue = Number($("gameLimit").value);
  const limit = platform === "lichess" ? Math.min(limitValue, 1000) : limitValue;
  if (!username) {
    setImportStatus("Enter a Chess.com or Lichess username first.");
    $("usernameInput").focus();
    return;
  }
  $("importButton").disabled = true;
  setImportStatus("Loading public chess profile…");
  try {
    if (platform === "lichess" && !state.user) {
      throw new Error("Sign in with Discord before importing a Lichess profile. PGN import and Chess.com profile import remain available without sign-in.");
    }
    const result = platform === "chess.com"
      ? await importChessCom(username, limit)
      : await importLichess(username, limit);
    const dedupe = new Map(state.games.map((game) => [gameKey(game), game]));
    result.games.forEach((game) => dedupe.set(gameKey(game), game));
    state.games = Array.from(dedupe.values()).sort((a, b) => new Date(b.played_at || 0) - new Date(a.played_at || 0));
    state.accounts = state.accounts.filter((item) => item.platform !== platform);
    state.accounts.push(result.account);
    if (state.user) {
      setImportStatus("Saving profile and games to your Shiroows account…");
      await saveAccounts();
      await saveGames(result.games);
      await loadSavedData();
    } else {
      renderAll();
    }
    const first = result.games[0] || state.games[0];
    if (first) await selectGame(gameKey(first));
    const skipped = result.skipped || { unsupported: 0, invalid: 0 };
    const skippedTotal = Number(skipped.unsupported || 0) + Number(skipped.invalid || 0);
    const skippedText = skippedTotal ? " Skipped " + skippedTotal + " unsupported or invalid game(s); valid standard games were kept." : "";
    setImportStatus("Imported " + result.games.length + " standard chess games from " + result.account.username + "." +
      skippedText + (state.user ? " Saved to your account." : " Temporary in this tab. Sign in before importing to save permanently."));
  } catch (error) {
    setImportStatus(error.message || "Profile import failed.");
  } finally {
    $("importButton").disabled = false;
  }
}

async function importPgnFile(file) {
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    setImportStatus("PGN file is too large. Choose a file under 5 MB.");
    return;
  }
  $("pgnImportButton").disabled = true;
  try {
    setImportStatus("Reading PGN file…");
    const text = await file.text();
    const blocks = splitPgn(text);
    const imported = [];
    for (let i = 0; i < blocks.length; i += 1) {
      try {
        imported.push(await normalizePgn(blocks[i], { platform: "pgn" }, ""));
      } catch (error) {
        console.warn("Skipped an invalid PGN block:", error);
      }
    }
    if (!imported.length) throw new Error("No valid games were found in this PGN file.");
    const dedupe = new Map(state.games.map((game) => [gameKey(game), game]));
    imported.forEach((game) => dedupe.set(gameKey(game), game));
    state.games = Array.from(dedupe.values()).sort((a, b) => new Date(b.played_at || 0) - new Date(a.played_at || 0));
    if (state.user) {
      await saveGames(imported);
      await loadSavedData();
    } else {
      renderAll();
    }
    await selectGame(gameKey(imported[0]));
    setImportStatus("Imported " + imported.length + " game(s) from " + file.name +
      (state.user ? " and saved them to your account." : ". Temporary in this tab. Sign in before importing to save permanently."));
  } catch (error) {
    setImportStatus(error.message || "Could not import this PGN file.");
  } finally {
    $("pgnImportButton").disabled = false;
    $("pgnFileInput").value = "";
  }
}

function scoreToCp(score) {
  if (!score) return 0;
  if (score.type === "mate") {
    const sign = Math.sign(score.value);
    return sign * (10000 - Math.min(1000, Math.abs(score.value)));
  }
  return score.value;
}
function parseScoreLine(line) {
  const score = line.match(/score (cp|mate) (-?\d+)/);
  if (!score) return null;
  return { type: score[1], value: Number(score[2]) };
}
function ensureEngine() {
  if (state.engineWorker && state.engineReady) return Promise.resolve(state.engineWorker);
  if (state.enginePromise) return state.enginePromise;
  let resolveEngine;
  let rejectEngine;
  const enginePromise = new Promise((resolve, reject) => {
    resolveEngine = resolve;
    rejectEngine = reject;
  });
  state.enginePromise = enginePromise;
  let worker;
  try {
    const wasmUrl = "https://unpkg.com/stockfish@19.0.2/bin/stockfish-19-lite-single.wasm";
    worker = new Worker("./chess-engine-worker.js#" + encodeURIComponent(wasmUrl));
  } catch (error) {
    state.enginePromise = null;
    state.engineReady = false;
    rejectEngine(new Error("Stockfish worker could not start: " + (error.message || "browser worker error")));
    return enginePromise;
  }
  state.engineWorker = worker;
  const failEngine = (error) => {
    clearTimeout(loadTimeout);
    state.engineReady = false;
    if (state.engineWorker === worker) state.engineWorker = null;
    if (state.enginePromise === enginePromise) state.enginePromise = null;
    const pending = state.pendingSearch;
    if (pending) {
      clearTimeout(pending.timeout);
      state.pendingSearch = null;
      pending.reject(error);
    }
    worker.terminate();
    rejectEngine(error);
  };
  const loadTimeout = setTimeout(() => {
    failEngine(new Error("Stockfish took too long to initialise. Check the connection and retry."));
  }, 45000);
  worker.onerror = (event) => {
    failEngine(new Error("Stockfish could not be loaded: " + (event.message || "worker error")));
  };
  worker.onmessageerror = () => {
    failEngine(new Error("Stockfish returned an unreadable worker message."));
  };
  worker.onmessage = (event) => {
    const line = String(event.data || "").trim();
    if (line === "uciok") {
      worker.postMessage("setoption name Hash value 16");
      worker.postMessage("setoption name MultiPV value 2");
      worker.postMessage("isready");
    } else if (line === "readyok") {
      clearTimeout(loadTimeout);
      state.engineReady = true;
      resolveEngine(worker);
    } else if (state.pendingSearch) {
      const search = state.pendingSearch;
      if (line.startsWith("info ")) {
        const score = parseScoreLine(line);
        if (score) {
          const pvMatch = line.match(/multipv (\d+)/);
          const pvNumber = pvMatch ? Number(pvMatch[1]) : 1;
          const pvMatchMoves = line.match(/\spv (.+)$/);
          search.lines[pvNumber] = {
            score,
            pv: pvMatchMoves ? pvMatchMoves[1].trim().split(/\s+/) : []
          };
        }
      } else if (line.startsWith("bestmove ")) {
        clearTimeout(search.timeout);
        state.pendingSearch = null;
        const best = search.lines[1] || { score: { type: "cp", value: 0 }, pv: [] };
        const second = search.lines[2] || null;
        search.resolve({
          bestmove: line.split(/\s+/)[1],
          score: best.score,
          pv: best.pv,
          secondScore: second ? second.score : null
        });
      }
    }
  };
  worker.postMessage("uci");
  return enginePromise;
}
async function searchPosition(fen, depth) {
  const worker = await ensureEngine();
  if (state.pendingSearch) throw new Error("The chess engine is already searching.");
  return new Promise((resolve, reject) => {
    const search = { resolve, reject, lines: {}, timeout: null };
    search.timeout = setTimeout(() => {
      if (state.pendingSearch !== search) return;
      state.pendingSearch = null;
      try { worker.postMessage("stop"); } catch (_) {}
      worker.terminate();
      if (state.engineWorker === worker) state.engineWorker = null;
      state.engineReady = false;
      state.enginePromise = null;
      reject(new Error("Stockfish search timed out. Retry with Quick or Standard depth."));
    }, 45000);
    state.pendingSearch = search;
    worker.postMessage("position fen " + fen);
    worker.postMessage("go depth " + depth);
  });
}
function isBrilliantCandidate(move, bestUci, pv, loss) {
  const actual = move.from + move.to + (move.promotion || "");
  if (actual !== bestUci || loss > 4 || !pv || pv.length < 2) return false;
  const line = new Chess(move.before);
  try {
    line.move({ from: move.from, to: move.to, promotion: move.promotion });
    const replyUci = pv[1];
    const reply = line.move({
      from: replyUci.slice(0, 2),
      to: replyUci.slice(2, 4),
      promotion: replyUci.length > 4 ? replyUci[4] : undefined
    });
    return Boolean(reply && reply.captured && (PIECE_VALUE[reply.captured] || 0) >= 3);
  } catch (_) {
    return false;
  }
}
function classifyMove(move, result) {
  const actual = move.from + move.to + (move.promotion || "");
  const bestMatch = actual === result.bestmove;
  const bestScore = scoreToCp(result.score);
  const playedScore = result.playedScore;
  const loss = Math.max(0, bestScore - playedScore);
  const brilliant = isBrilliantCandidate(move, result.bestmove, result.pv, loss);
  const secondScore = result.secondScore ? scoreToCp(result.secondScore) : null;
  const tricky = bestMatch && secondScore !== null && (bestScore - secondScore) >= 100;
  let category = "Blunder";
  if (brilliant) category = "Brilliant";
  else if (loss <= 2) category = "Best";
  else if (loss <= 10) category = "Great";
  else if (loss <= 30) category = "Excellent";
  else if (loss <= 60) category = "Good";
  else if (loss <= 120) category = "Inaccuracy";
  else if (loss <= 250) category = "Mistake";
  const accuracy = Math.max(0, Math.min(100, 100 * Math.exp(-loss / 180)));
  return {
    ply: result.ply,
    san: move.san,
    color: move.color,
    from: move.from,
    to: move.to,
    uci: actual,
    bestmove: result.bestmove,
    bestScore: bestScore,
    playedScore: playedScore,
    centipawnLoss: Math.round(loss),
    accuracy: Number(accuracy.toFixed(2)),
    category: category,
    tricky: tricky
  };
}
function average(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}
async function analyseGame(game, depth) {
  const chess = new Chess();
  chess.loadPgn(game.pgn, { strict: false });
  const moves = chess.history({ verbose: true });
  if (!moves.length) throw new Error("This PGN has no moves to analyse.");
  const analyses = [];
  const whiteAccuracies = [];
  const blackAccuracies = [];
  const counts = {};
  for (let index = 0; index < moves.length; index += 1) {
    if (state.cancelAnalysis) break;
    const move = moves[index];
    const before = await searchPosition(move.before, depth);
    const actual = move.from + move.to + (move.promotion || "");
    let playedScore = scoreToCp(before.score);
    if (actual !== before.bestmove) {
      const afterPosition = new Chess(move.after);
      if (afterPosition.isCheckmate()) {
        playedScore = 10000;
      } else if (afterPosition.isStalemate()) {
        playedScore = 0;
      } else {
        const after = await searchPosition(move.after, depth);
        playedScore = -scoreToCp(after.score);
      }
    }
    const entry = classifyMove(move, {
      ply: index + 1,
      bestmove: before.bestmove,
      score: before.score,
      pv: before.pv,
      secondScore: before.secondScore,
      playedScore: playedScore
    });
    analyses.push(entry);
    counts[entry.category] = (counts[entry.category] || 0) + 1;
    (move.color === "w" ? whiteAccuracies : blackAccuracies).push(entry.accuracy);
    renderProgress(index + 1, moves.length, "Analysing " + (index + 1) + " of " + moves.length + " moves…");
  }
  if (state.cancelAnalysis) return null;
  const whiteAccuracy = average(whiteAccuracies);
  const blackAccuracy = average(blackAccuracies);
  const allAccuracy = average(analyses.map((entry) => entry.accuracy));
  const trickyCount = analyses.filter((entry) => entry.tricky).length;
  return {
    analyses,
    summary: {
      accuracy: Number(allAccuracy.toFixed(2)),
      whiteAccuracy: Number(whiteAccuracy.toFixed(2)),
      blackAccuracy: Number(blackAccuracy.toFixed(2)),
      counts: counts,
      trickyCount: trickyCount,
      moveCount: analyses.length,
      depth: depth
    }
  };
}
async function persistAnalysis(game, result) {
  game.move_analysis = result.analyses;
  game.analysis_summary = result.summary;
  game.accuracy = result.summary.accuracy;
  game.analysis_status = "complete";
  if (state.user && supabase) {
    const { error } = await supabase.from("chess_games").update({
      analysis_status: "complete",
      accuracy: result.summary.accuracy,
      analysis_summary: result.summary,
      move_analysis: result.analyses,
      engine_version: "Stockfish 19.0.2 lite single-threaded",
      analyzed_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }).eq("user_id", state.user.id)
      .eq("platform", game.platform)
      .eq("external_id", game.external_id);
    if (error) throw error;
  }
}
async function analyseSelected(keepEngine) {
  const game = getSelectedGame();
  if (!game || state.analysing) return;
  if (!game.pgn) {
    await selectGame(state.selectedKey);
  }
  if (!game.pgn) return;
  const depth = Number($("analysisDepth").value) || 8;
  state.analysing = true;
  state.cancelAnalysis = false;
  $("analyzeSelectedButton").disabled = true;
  $("analyzeAllButton").disabled = true;
  $("stopAnalysisButton").hidden = false;
  $("analysisProgress").hidden = false;
  $("analysisProgressBar").style.width = "0%";
  $("engineStatus").textContent = "Loading Stockfish…";
  setAnalysisStatus("Engine runs locally in a worker only after you press Analyze.");
  try {
    await ensureEngine();
    $("engineStatus").textContent = "Stockfish ready · single-threaded";
    const result = await analyseGame(game, depth);
    if (!result) {
      setAnalysisStatus("Analysis stopped. No partial result was saved.");
      return;
    }
    await persistAnalysis(game, result);
    renderSummary(result.summary, result.analyses);
    renderGameList();
    renderStats();
    renderReview(game);
    setAnalysisStatus("Analysis complete. Estimated accuracy is based on Stockfish evaluation loss, not an official Chess.com or Lichess score.");
  } catch (error) {
    game.analysis_status = "failed";
    setAnalysisStatus(error.message || "Analysis failed.");
    $("engineStatus").textContent = "Engine unavailable";
  } finally {
    state.analysing = false;
    state.cancelAnalysis = false;
    $("analyzeSelectedButton").disabled = false;
    $("analyzeAllButton").disabled = false;
    $("stopAnalysisButton").hidden = true;
    if (!keepEngine) terminateEngine();
    if (!state.batchAnalysis) state.stopBatch = false;
  }
}
function terminateEngine() {
  if (state.pendingSearch) {
    clearTimeout(state.pendingSearch.timeout);
    const pending = state.pendingSearch;
    state.pendingSearch = null;
    pending.reject(new Error("Stockfish analysis was stopped."));
  }
  if (state.engineWorker) {
    state.engineWorker.postMessage("quit");
    state.engineWorker.terminate();
  }
  state.engineWorker = null;
  state.engineReady = false;
  state.enginePromise = null;
  state.pendingSearch = null;
  $("engineStatus").textContent = "Engine unloaded · idle";
}

async function analyseAll() {
  if (state.analysing || state.batchAnalysis) return;
  if (!state.games.length) {
    setAnalysisStatus("Import games before starting batch analysis.");
    return;
  }
  const queue = state.games.filter((game) => game.analysis_status !== "complete");
  if (!queue.length) {
    setAnalysisStatus("All imported games have already been analysed.");
    return;
  }
  state.batchAnalysis = true;
  state.stopBatch = false;
  state.cancelAnalysis = false;
  try {
    for (let index = 0; index < queue.length; index += 1) {
      if (state.stopBatch) break;
      await selectGame(gameKey(queue[index]));
      setAnalysisStatus("Game " + (index + 1) + " of " + queue.length + " · " + safeText(queue[index].opponent));
      await analyseSelected(true);
      if (state.stopBatch) break;
    }
    if (state.stopBatch) setAnalysisStatus("Batch analysis stopped.");
    else setAnalysisStatus("Finished analysing the selected game library.");
  } finally {
    state.batchAnalysis = false;
    state.stopBatch = false;
    state.cancelAnalysis = false;
    terminateEngine();
    $("analyzeAllButton").disabled = false;
  }
}

async function handleAuthChange(session) {
  state.user = session && session.user ? session.user : null;
  renderConnection();
  if (state.user) {
    await loadSavedData();
  } else {
    state.accounts = [];
    state.games = [];
    state.selectedKey = null;
    renderAll();
  }
}
async function signIn() {
  if (!supabase) {
    setStatus("Supabase login is not configured on this page.", "error");
    return;
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "discord",
    options: {
      scopes: "identify",
      redirectTo: new URL("./", window.location.href).toString()
    }
  });
  if (error) setStatus(error.message, "error");
}

$("importButton").addEventListener("click", connectProfile);
document.querySelectorAll(".workspace-tabs [role='tab']").forEach((tab) => {
  tab.addEventListener("click", () => setWorkspaceTab(tab.dataset.workspaceTab));
  tab.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const tabs = Array.from(document.querySelectorAll(".workspace-tabs [role='tab']"));
    const current = tabs.indexOf(tab);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 :
      (current + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
    event.preventDefault();
    tabs[next].focus();
    setWorkspaceTab(tabs[next].dataset.workspaceTab);
  });
});
$("refreshPerformanceButton").addEventListener("click", updateBrowserDiagnostics);
$("openLibraryNavButton").addEventListener("click", () => {
  setWorkspaceTab("library");
  $("workbench").scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    block: "start"
  });
});
$("browseGamesButton").addEventListener("click", () => setWorkspaceTab("library"));
$("gameSearchInput").addEventListener("input", (event) => { state.gameSearch = event.target.value || ""; renderGameList(); });
$("gameFilterSelect").addEventListener("change", (event) => { state.gameFilter = event.target.value || "all"; renderGameList(); });
$("firstMoveButton").addEventListener("click", () => showMoveAt(0));
$("previousMoveButton").addEventListener("click", () => showMoveAt(state.currentMoveIndex - 1));
$("nextMoveButton").addEventListener("click", () => showMoveAt(state.currentMoveIndex + 1));
$("lastMoveButton").addEventListener("click", () => showMoveAt(state.selectedMoves.length));
document.addEventListener("keydown", (event) => {
  if ($("reviewWorkspace").hidden || event.altKey || event.ctrlKey || event.metaKey) return;
  const target = event.target;
  if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(target.tagName))) return;
  if (event.key === "ArrowLeft") {
    showMoveAt(state.currentMoveIndex - 1);
    event.preventDefault();
  } else if (event.key === "ArrowRight") {
    showMoveAt(state.currentMoveIndex + 1);
    event.preventDefault();
  } else if (event.key === "Home") {
    showMoveAt(0);
    event.preventDefault();
  } else if (event.key === "End") {
    showMoveAt(state.selectedMoves.length);
    event.preventDefault();
  }
});
$("flipBoardButton").addEventListener("click", () => { state.boardFlipped = !state.boardFlipped; showMoveAt(state.currentMoveIndex); });
$("downloadPgnButton").addEventListener("click", () => {
  const game = getSelectedGame();
  if (!game || !game.pgn) return;
  const blob = new Blob([game.pgn.trim() + String.fromCharCode(10)], { type: "application/x-chess-pgn;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "shiroows-game.pgn";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$("usernameInput").addEventListener("keydown", (event) => {
  if (event.key === "Enter") connectProfile();
});
$("pgnImportButton").addEventListener("click", () => $("pgnFileInput").click());
$("pgnFileInput").addEventListener("change", (event) => importPgnFile(event.target.files && event.target.files[0]));
$("loginButton").addEventListener("click", signIn);
$("analyzeSelectedButton").addEventListener("click", analyseSelected);
$("analyzeAllButton").addEventListener("click", analyseAll);
$("stopAnalysisButton").addEventListener("click", () => {
  state.cancelAnalysis = true;
  if (state.batchAnalysis) state.stopBatch = true;
  setAnalysisStatus("Stopping after the current engine search…");
  if (state.engineWorker) state.engineWorker.postMessage("stop");
});

async function init() {
  $("year").textContent = String(new Date().getFullYear());
  renderAll();
  setWorkspaceTab("review");
  $("reviewEmpty").hidden = false;
  $("reviewContent").hidden = true;
  $("analysisProgress").hidden = true;
  $("engineStatus").textContent = "Engine not loaded";
  void updateBrowserDiagnostics();
  window.addEventListener("load", updateBrowserDiagnostics, { once: true });
  if (!supabase) {
    setStatus("Database connection is unavailable. You can still import PGN files for this session.", "warning");
    renderConnection();
    return;
  }
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    await handleAuthChange(data.session);
  } catch (error) {
    setStatus("Could not restore your Shiroows session: " + error.message, "error");
  }
  supabase.auth.onAuthStateChange((_event, session) => {
    // Defer database reads until Supabase has released the auth-state lock.
    window.setTimeout(() => {
      void handleAuthChange(session);
    }, 0);
  });
}
void init();
