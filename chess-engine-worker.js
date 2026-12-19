"use strict";

// Stockfish.js reads the companion WASM URL from self.location.hash.
// chess-app.js supplies that URL when creating this same-origin worker.
importScripts("https://unpkg.com/stockfish@19.0.2/bin/stockfish-19-lite-single.js");
