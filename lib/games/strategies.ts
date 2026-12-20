import { other, pick, type Player } from "./types";
import { playReversi, reversiMoves, type Reversi } from "./reversi";
import { mancalaMoves, playMancala, store, rows, type Mancala } from "./mancala";
import { boxMoves, playBoxes, sides, adjacent, type Boxes } from "./boxes";
import { search, type Strategy } from "./search";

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
  depth: (s, skill) => [1, 1, 2, 3, 4, 5][skill]!,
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
const mancala: Strategy<Mancala> = {
  moves: mancalaMoves,
  play: playMancala,
  depth: (_, skill) => [1, 1, 3, 4, 6, 7][skill]!,
  evaluate(s, player, skill) {
    const value = (side: Player) => {
      let n = s.pits[store[side]]! * 10;
      for (const i of rows[side]) {
        n += s.pits[i]! * 0.6;
        if (s.pits[i]! % 13 === store[side] - i) n += s.turn === side ? 6 : 2;
      }
      if (s.turn === side) n += skill === 3 ? 8 : 4;
      return n;
    };
    return value(player) - value(other(player));
  },
};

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

function choose<S extends Reversi | Mancala | Boxes>(s: S, skill: number, strategy: Strategy<S>): S {
  const legal = strategy.moves(s);
  const random = Math.random() < [0.88, 0.4, 0.14, 0.07, 0, 0][skill]!;
  const move = random || legal.length === 1 ? pick(legal) : search(s, skill, strategy);
  return strategy.play(s, move);
}
export function strategyTurn(s: Reversi | Mancala | Boxes, skill: number) {
  switch (s.id) {
    case "reversi":
      return choose(s, skill, reversi);
    case "mancala":
      return choose(s, skill, mancala);
    case "boxes":
      return choose(s, skill, boxes);
  }
}
