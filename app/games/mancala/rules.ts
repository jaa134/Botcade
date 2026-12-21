import { other, winner, type Player, type Result } from "../../../lib/games/types";

// Walk the board counterclockwise. The lower row runs left to right, the upper row right to left.
export const rows = { 1: [0, 1, 2, 3, 4, 5], 2: [7, 8, 9, 10, 11, 12] };
export const store = { 1: 6, 2: 13 };

export type Mancala = {
  id: "mancala";
  pits: number[];
  turn: Player;
  result: Result;
  last: null | {
    player: Player;
    from: number;
    path: number[];
    captured: number;
  };
};

export function startMancala(): Mancala {
  return {
    id: "mancala",
    pits: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0],
    turn: 1,
    result: null,
    last: null,
  };
}

export function mancalaMoves(s: Mancala) {
  return s.result ? [] : rows[s.turn].filter((i) => s.pits[i]! > 0);
}

export function sowingPath(s: Mancala, from: number) {
  const path: number[] = [];
  const skip = store[other(s.turn)];
  let at = from;

  for (let n = s.pits[from]!; n > 0; n--) {
    at = (at + 1) % 14;
    if (at === skip) at = (at + 1) % 14;
    path.push(at);
  }

  return path;
}

export function playMancala(s: Mancala, from: number): Mancala {
  if (s.result || !rows[s.turn].includes(from) || !s.pits[from]) return s;

  const pits = s.pits.slice();
  const path = sowingPath(s, from);

  pits[from] = 0;
  for (const i of path) pits[i] = pits[i]! + 1;
  const end = path.at(-1)!;
  const home = store[s.turn];
  const opposite = 12 - end;
  let captured = 0;

  if (rows[s.turn].includes(end) && pits[end] === 1 && pits[opposite]! > 0) {
    captured = pits[opposite]! + 1;
    pits[home] = pits[home]! + captured;
    pits[end] = pits[opposite] = 0;
  }

  const next: Mancala = {
    ...s,
    pits,
    turn: end === home ? s.turn : other(s.turn),
    last: { player: s.turn, from, path, captured },
  };

  if (rows[1].every((i) => !pits[i]) || rows[2].every((i) => !pits[i])) {
    for (const player of [1, 2] as const) {
      for (const i of rows[player]) {
        pits[store[player]] = pits[store[player]]! + pits[i]!;
        pits[i] = 0;
      }
    }

    next.result = winner(pits[6]!, pits[13]!);
  }

  return next;
}
