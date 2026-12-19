"use strict";

// Stockfish is imported only when chess-app.js creates this worker after the
// user presses an analysis button. The lite single-threaded build avoids the
// large multi-threaded engine and does not require cross-origin isolation.
const ENGINE_ROOT = "https://cdn.jsdelivr.net/npm/stockfish@19.0.2/bin/";

self.Module = self.Module || {};
self.Module.locateFile = function (path) {
  return new URL(path, ENGINE_ROOT).toString();
};

importScripts(ENGINE_ROOT + "stockfish-19-lite-single.js");
