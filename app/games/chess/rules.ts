import { Chess, type Square } from "chess.js";
import type { Player, Result } from "../../../lib/games/types";

export type ChessState = {
  id: "chess";
  fen: string;
  moves: string[];
  last: Square[];
  turn: Player;
  check: boolean;
  ending?: string;
  result: Result;
};

export function startChess(): ChessState {
  return { id: "chess", fen: new Chess().fen(), moves: [], last: [], turn: 1, check: false, result: null };
}

export function playChess(s: ChessState, san: string): ChessState {
  if (s.result) return s;

  const game = new Chess();

  // Replay the history to preserve repetition and the half-move clock across saves.
  for (const move of s.moves) game.move(move);
  if (!game.moves().includes(san)) return s;

  const move = game.move(san);
  const result = game.isCheckmate() ? s.turn : game.isDraw() ? "draw" : null;

  const ending = !result
    ? undefined
    : result !== "draw"
      ? "Checkmate"
      : game.isStalemate()
        ? "Stalemate"
        : game.isInsufficientMaterial()
          ? "Insufficient material"
          : game.isThreefoldRepetition()
            ? "Threefold repetition"
            : "Fifty-move rule";

  return {
    ...s,
    fen: game.fen(),
    last: [move.from, move.to],
    turn: game.turn() === "w" ? 1 : 2,
    check: game.inCheck(),
    ...(ending ? { ending } : {}),
    result,
    moves: [...s.moves, move.san],
  };
}

// The board and SAN history must describe the same position. Run the engine
// check only on opening Chess, after the lightweight shape check at startup.
export function canResume(s: ChessState) {
  try {
    const game = new Chess();
    for (const san of s.moves) game.move(san);
    return !game.isGameOver() && game.fen() === s.fen && (game.turn() === "w" ? 1 : 2) === s.turn;
  } catch {
    return false;
  }
}
