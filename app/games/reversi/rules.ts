import { other, winner, type Cell, type Player, type Result } from "../../../lib/games/types";

export type Reversi = {
  id: "reversi";
  cells: Cell[];
  turn: Player;
  result: Result;
  last: number;
  flipped: number[];
  passed: Player | null;
};

export function startReversi(): Reversi {
  const cells = Array<Cell>(64).fill(0);
  cells[27] = cells[36] = 2;
  cells[28] = cells[35] = 1;

  return { id: "reversi", cells, turn: 1, result: null, last: -1, flipped: [], passed: null };
}

// Trace each direction once. A line that crosses a board edge cannot wrap to the next row.
const rays = Array.from({ length: 64 }, (_, at) => {
  const lines: number[][] = [];

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;

      const line: number[] = [];

      let x = (at % 8) + dx,
        y = Math.floor(at / 8) + dy;

      while (x >= 0 && x < 8 && y >= 0 && y < 8) {
        line.push(y * 8 + x);
        x += dx;
        y += dy;
      }

      if (line.length >= 2) lines.push(line);
    }
  }

  return lines;
});

function bracket(cells: Cell[], at: number, player: Player, flips?: number[]) {
  if (cells[at] !== 0) return false;

  const opponent = other(player);

  for (const ray of rays[at]!) {
    if (cells[ray[0]!] !== opponent) continue;

    let n = 1;
    while (n < ray.length && cells[ray[n]!] === opponent) n++;
    if (n === ray.length || cells[ray[n]!] !== player) continue;
    if (!flips) return true;
    for (let i = 0; i < n; i++) flips.push(ray[i]!);
  }

  return !!flips?.length;
}

export function reversiMoves(s: Reversi, player = s.turn) {
  const moves: number[] = [];
  if (!s.result) for (let i = 0; i < 64; i++) if (bracket(s.cells, i, player)) moves.push(i);
  return moves;
}

function canPlay(cells: Cell[], player: Player) {
  return cells.some((c, i) => c === 0 && bracket(cells, i, player));
}

export function playReversi(s: Reversi, at: number): Reversi {
  const flipped: number[] = [];
  if (s.result || !bracket(s.cells, at, s.turn, flipped)) return s;

  const cells = s.cells.slice();
  cells[at] = s.turn;
  for (const i of flipped) cells[i] = s.turn;
  const next: Reversi = { ...s, cells, turn: other(s.turn), last: at, flipped, passed: null };

  if (!canPlay(cells, next.turn)) {
    if (canPlay(cells, s.turn)) {
      next.passed = next.turn;
      next.turn = s.turn;
    } else next.result = winner(cells.filter((c) => c === 1).length, cells.filter((c) => c === 2).length);
  }

  return next;
}
