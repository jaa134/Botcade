import { other, winner, type Player, type Cell, type Result } from "../../../lib/games/types";

export type Boxes = {
  id: "boxes";
  edges: Cell[];
  owners: Cell[];
  turn: Player;
  result: Result;
  last: number;
  completed: number[];
};

// Edges 0–19 are horizontal and 20–39 are vertical, both in reading order.
export const sides = Array.from({ length: 16 }, (_, i) => {
  const left = 20 + i + Math.floor(i / 4);
  return [i, i + 4, left, left + 1];
});

export const adjacent = Array.from({ length: 40 }, (_, edge) =>
  sides.flatMap((box, i) => (box.includes(edge) ? [i] : [])),
);

export function startBoxes(): Boxes {
  return {
    id: "boxes",
    edges: Array(40).fill(0),
    owners: Array(16).fill(0),
    turn: 1,
    result: null,
    last: -1,
    completed: [],
  };
}

export function boxMoves(s: Boxes) {
  const moves: number[] = [];
  if (!s.result)
    s.edges.forEach((v, i) => {
      if (!v) moves.push(i);
    });
  return moves;
}

export function playBoxes(s: Boxes, edge: number): Boxes {
  if (s.result || s.edges[edge] !== 0) return s;

  const edges = s.edges.slice();
  edges[edge] = s.turn;
  const completed = adjacent[edge]!.filter((i) => sides[i]!.every((e) => edges[e]));
  const owners = s.owners.slice();

  for (const i of completed) owners[i] = s.turn;
  const mine = owners.filter((x) => x === 1).length;
  const result = owners.includes(0) ? null : winner(mine, 16 - mine);

  return {
    ...s,
    edges,
    owners,
    turn: completed.length ? s.turn : other(s.turn),
    result,
    last: edge,
    completed,
  };
}
