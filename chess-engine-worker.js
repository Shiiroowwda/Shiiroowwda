"use strict";

// Stockfish's single-thread browser build is itself a UCI worker.
// Import it into this same-origin wrapper so browser worker policy is respected.
const ENGINE_ROOT = "https://cdn.jsdelivr.net/npm/stockfish@19.0.2/bin/";
self.Module = self.Module || {};
self.Module.locateFile = function (path) {
  return new URL(path, ENGINE_ROOT).toString();
};
importScripts(ENGINE_ROOT + "stockfish-19-lite-single.js");
