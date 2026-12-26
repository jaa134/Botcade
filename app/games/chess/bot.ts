import { ai } from "js-chess-engine";
import { Chess } from "chess.js";
import { pick } from "../../../lib/games/types";
import { playChess, type ChessState } from "./rules";

export function chessTurn(s: ChessState, skill: number, maxDepth = Infinity) {
  const legal = new Chess(s.fen).moves({ verbose: true });
  if (Math.random() < [0.85, 0.38, 0.14, 0.07, 0, 0][skill]!) return playChess(s, pick(legal).san);

  const limited = Number.isFinite(maxDepth);

  const quiescence = skill >= 4 ? 3 : 1;

  const result = ai(s.fen, {
    level: Math.max(1, skill),
    ttSizeMB: limited ? 0.5 : 4,
    randomness: [100, 80, 45, 30, 12, 0][skill],
    depth: {
      base: Math.min(maxDepth, [1, 1, 2, 2, 3, 4][skill]!),
      extended: 0,
      check: !limited && skill >= 3,
      quiescence: limited ? 0 : quiescence,
    },
  });

  const [from, to] = Object.entries(result.move)[0]!;

  const move = legal.find(
    (m) =>
      m.from === from.toLowerCase() && m.to === to.toLowerCase().slice(0, 2) && (!m.promotion || m.promotion === "q"),
  );

  return playChess(s, (move ?? pick(legal)).san);
}
