import { playReversi, reversiMoves, type Reversi } from "./rules";
import { choose, type Strategy } from "../../../lib/games/search";
import { other } from "../../../lib/games/types";

// Prefer corners and avoid giving the opponent access to one.
// prettier-ignore
const squareWeights = [
  100, -20,  10,   5,   5,  10, -20, 100,
  -20, -36,  -3,  -3,  -3,  -3, -36, -20,
   10,  -3,   5,   1,   1,   5,  -3,  10,
    5,  -3,   1,   0,   0,   1,  -3,   5,
    5,  -3,   1,   0,   0,   1,  -3,   5,
   10,  -3,   5,   1,   1,   5,  -3,  10,
  -20, -36,  -3,  -3,  -3,  -3, -36, -20,
  100, -20,  10,   5,   5,  10, -20, 100,
];

const reversi: Strategy<Reversi> = {
  moves: (s) => reversiMoves(s).sort((a, b) => squareWeights[b]! - squareWeights[a]!),
  play: playReversi,
  depth: (_state, skill) => [1, 1, 2, 3, 4, 5][skill]!,
  evaluate(s, player, skill) {
    let territory = 0,
      discs = 0,
      empty = 0;

    s.cells.forEach((p, i) => {
      if (!p) {
        empty++;
        return;
      }

      const sign = p === player ? 1 : -1;
      territory += sign * squareWeights[i]!;
      discs += sign;
    });

    const mobility = reversiMoves(s, player).length - reversiMoves(s, other(player)).length;

    return territory + mobility * 5 + discs * (empty < 12 ? 10 : skill === 3 ? 5 : 0.5);
  },
};

export function reversiTurn(s: Reversi, skill: number, maxDepth?: number) {
  return choose(s, skill, reversi, maxDepth);
}
