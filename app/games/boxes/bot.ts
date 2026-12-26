import { boxMoves, playBoxes, sides, adjacent, type Boxes } from "./rules";
import { choose, type Strategy } from "../../../lib/games/search";

function freeSides(s: Boxes) {
  return sides.map((box) => box.reduce((n, e) => n + Number(!s.edges[e]), 0));
}

function orderedEdges(s: Boxes) {
  const moves = boxMoves(s);
  const free = freeSides(s);

  // Search scoring moves first. Leave the third side of a box open when possible.
  const rank = (e: number) =>
    adjacent[e]!.reduce((score, i) => score + (free[i] === 1 ? 10 : free[i] === 2 ? -4 : 0), 0);

  return moves.sort((a, b) => rank(b) - rank(a));
}

// A box with only one open side can set off a chain. Follow the shared edges to
// count how many boxes can be taken before the next change of turn.
function availableChain(s: Boxes) {
  const free = freeSides(s);
  const queue = free.flatMap((n, i) => (n === 1 ? [i] : []));

  for (let k = 0; k < queue.length; k++) {
    const i = queue[k]!;

    for (const edge of sides[i]!) {
      if (s.edges[edge]) continue;

      for (const j of adjacent[edge]!) {
        if (j !== i && free[j] === 2) {
          free[j] = 1;
          queue.push(j);
        }
      }
    }
  }

  return queue.length;
}

const boxes: Strategy<Boxes> = {
  moves: orderedEdges,
  play: playBoxes,
  depth(s, skill) {
    const open = boxMoves(s).length;
    if (skill >= 4 && open <= 7) return open;
    return [1, 1, 2, 2, 3, open > 18 ? 3 : 4][skill]!;
  },
  evaluate(s, player, skill) {
    const owned = s.owners.reduce<number>((n, p) => n + (p === player ? 1 : p ? -1 : 0), 0);
    const chain = availableChain(s);
    return owned * 10 + (s.turn === player ? 1 : -1) * chain * (skill === 3 ? 6 : 9);
  },
};

export function boxesTurn(s: Boxes, skill: number, maxDepth?: number) {
  return choose(s, skill, boxes, maxDepth);
}
