export const CLASSIFICATION_VERSION = "shiroows-expected-points-v2";
export const CATEGORY_ORDER = ["Brilliant", "Great", "Best", "Excellent", "Good", "Inaccuracy", "Mistake", "Blunder"];

export const CATEGORY_META = Object.freeze({
  Brilliant: { symbol: "!!", tone: "brilliant", label: "Brilliant" },
  Great: { symbol: "!", tone: "great", label: "Great" },
  Best: { symbol: "★", tone: "best", label: "Best" },
  Excellent: { symbol: "✓", tone: "excellent", label: "Excellent" },
  Good: { symbol: "•", tone: "good", label: "Good" },
  Inaccuracy: { symbol: "?!", tone: "inaccuracy", label: "Inaccuracy" },
  Mistake: { symbol: "?", tone: "mistake", label: "Mistake" },
  Blunder: { symbol: "??", tone: "blunder", label: "Blunder" },
  Tricky: { symbol: "⚡", tone: "tricky", label: "Tricky" }
});

export function parseMultiPvNumber(line) {
  const match = String(line || "").match(/\bmultipv\s+(\d+)/i);
  return match ? Number(match[1]) : 1;
}

export function categoryMeta(category) {
  return CATEGORY_META[category] || { symbol: "·", tone: "good", label: String(category || "Move") };
}

export const GAME_METRICS = Object.keys(CATEGORY_META).map((key) => ({
  key,
  icon: CATEGORY_META[key].symbol,
  label: CATEGORY_META[key].label
}));

export function scoreToCp(score) {
  if (!score) return 0;
  if (score.type === "mate") {
    const sign = Math.sign(score.value);
    return sign * (10000 - Math.min(1000, Math.abs(score.value)));
  }
  return Number(score.value) || 0;
}

// A practical expected-points approximation; it is not Chess.com's proprietary model.
export function expectedPoints(scoreCp) {
  const bounded = Math.max(-2000, Math.min(2000, Number(scoreCp) || 0));
  return 0.5 + 0.5 * Math.tanh(bounded / 400);
}

function isPieceSacrifice(move, result, ChessClass, beforeExpected, afterExpected, expectedLoss) {
  if (!ChessClass || expectedLoss > 0.02 || !Array.isArray(result.pv) || result.pv.length < 2) return false;
  if (move.captured) return false;
  try {
    const before = new ChessClass(move.before);
    const movingPiece = before.get(move.from);
    if (!movingPiece || !["n", "b", "r", "q"].includes(movingPiece.type)) return false;

    const after = new ChessClass(move.after);
    const opponent = move.color === "w" ? "b" : "w";
    if (!after.isAttacked(move.to, opponent)) return false;

    // The engine's preferred reply must decline to take the offered piece.
    const replyUci = result.pv[1];
    const reply = after.move({
      from: replyUci.slice(0, 2),
      to: replyUci.slice(2, 4),
      promotion: replyUci.length > 4 ? replyUci[4] : undefined
    });
    if (!reply || (reply.captured && reply.to === move.to)) return false;

    // Avoid Brilliant labels when the mover is already winning or remains in a bad position.
    return beforeExpected < 0.90 && afterExpected >= 0.30;
  } catch (_) {
    return false;
  }
}

export function classifyMove(move, result, ChessClass = null) {
  const actual = move.from + move.to + (move.promotion || "");
  const bestMatch = actual === result.bestmove;
  const bestScore = scoreToCp(result.score);
  const playedScore = Number(result.playedScore) || 0;
  const expectedBefore = expectedPoints(bestScore);
  const expectedAfter = expectedPoints(playedScore);
  const expectedLoss = Math.max(0, expectedBefore - expectedAfter);
  const centipawnLoss = Math.max(0, bestScore - playedScore);
  const secondScore = result.secondScore == null ? null : scoreToCp(result.secondScore);
  const uniqueMoveGap = secondScore === null ? 0 : Math.max(0, expectedBefore - expectedPoints(secondScore));

  const brilliant = bestMatch && isPieceSacrifice(move, result, ChessClass, expectedBefore, expectedAfter, expectedLoss);
  // Great is reserved for a critical, unusually unique best move, not a generic CP-loss band.
  const great = bestMatch && !brilliant && uniqueMoveGap >= 0.08 && expectedBefore > 0.10 && expectedBefore < 0.90;

  let category = "Blunder";
  if (brilliant) category = "Brilliant";
  else if (great) category = "Great";
  else if (bestMatch) category = "Best";
  else if (expectedLoss <= 0.02) category = "Excellent";
  else if (expectedLoss <= 0.05) category = "Good";
  else if (expectedLoss <= 0.10) category = "Inaccuracy";
  else if (expectedLoss <= 0.20) category = "Mistake";

  return {
    ply: result.ply, san: move.san, color: move.color, from: move.from, to: move.to,
    uci: actual, bestmove: result.bestmove, bestScore, playedScore,
    centipawnLoss: Math.round(centipawnLoss),
    expectedPointsLoss: Number(expectedLoss.toFixed(4)),
    accuracy: Number((100 * (1 - expectedLoss)).toFixed(2)),
    category, tricky: false, classificationVersion: CLASSIFICATION_VERSION
  };
}
