import { EnglishDraughts, EnglishDraughtsComputerFactory } from "rapid-draughts/english";
import { movesFor, playCheckers, type Checkers } from "./rules";
import { pick } from "../../../lib/games/types";

// rapid-draughts packs the 32 playable cells in diagonal bit order.
const bits = [
  11, 5, 31, 25, 10, 4, 30, 24, 3, 29, 23, 17, 2, 28, 22, 16, 27, 21, 15, 9, 26, 20, 14, 8, 19, 13, 7, 1, 18, 12, 6, 0,
];

export async function checkerTurn(s: Checkers, skill: number, maxDepth = Infinity) {
  const board = { light: 0, dark: 0, king: 0 };

  s.cells.forEach((piece, i) => {
    if (!piece) return;

    const mask = 1 << bits[Math.floor(i / 2)]!;
    board[piece > 0 ? "light" : "dark"] |= mask;
    if (Math.abs(piece) === 2) board.king |= mask;
  });

  const engine = EnglishDraughts.setup({ board });

  const computer =
    Math.random() < [0.9, 0.45, 0.16, 0.08, 0, 0][skill]!
      ? EnglishDraughtsComputerFactory.random()
      : EnglishDraughtsComputerFactory.alphaBeta({ maxDepth: Math.min(maxDepth, [1, 2, 3, 4, 6, 8][skill]!) });

  const plan = await computer(engine);

  // The library returns one move for a whole jump sequence.
  let next = s;

  do {
    const legal = movesFor(next);

    const step = legal.find(
      (m) =>
        (next.forced !== null || Math.floor(m.from / 2) === plan?.origin) &&
        (m.capture === null
          ? Math.floor(m.to / 2) === plan?.destination
          : plan?.captures.includes(Math.floor(m.capture / 2))),
    );

    next = playCheckers(next, step ?? pick(legal));
  } while (next.forced !== null);

  return next;
}
