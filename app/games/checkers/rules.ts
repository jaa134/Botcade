import { belongs, other } from "../../../lib/games/types";
import type { Player, Result } from "../../../lib/games/types";

export type Checkers = {
  id: "checkers";
  cells: number[];
  turn: Player;
  forced: number | null;
  last: number[];
  result: Result;
  positions: string[];
};

type Jump = { from: number; to: number; capture: number | null };

export function startCheckers(): Checkers {
  const cells = Array.from({ length: 64 }, (_, i) => {
    const r = Math.floor(i / 8);
    return (i + r) % 2 === 0 ? 0 : r < 3 ? -1 : r > 4 ? 1 : 0;
  });

  return {
    id: "checkers",
    cells,
    turn: 1,
    forced: null,
    result: null,
    last: [],
    positions: [cells.join(",") + "w"],
  };
}

export function movesFor(s: Checkers): Jump[] {
  if (s.result) return [];

  const jumps: Jump[] = [],
    walks: Jump[] = [];

  const board = s.cells;

  board.forEach((piece, from) => {
    if (!belongs(piece, s.turn) || (s.forced !== null && from !== s.forced)) return;

    for (const dy of [-1, 1]) {
      if (Math.abs(piece) === 1 && dy === piece) continue;

      for (const dx of [-1, 1]) {
        const col = (from % 8) + dx;
        if (col < 0 || col >= 8) continue;

        const mid = from + dx + dy * 8;

        if (board[mid] === 0 && s.forced === null) walks.push({ from, to: mid, capture: null });
        else if (col + dx >= 0 && col + dx < 8 && belongs(board[mid]!, other(s.turn))) {
          const to = mid + dx + dy * 8;
          if (board[to] === 0) jumps.push({ from, to, capture: mid });
        }
      }
    }
  });

  return jumps.length ? jumps : walks;
}

function advance(s: Checkers, m: Jump): Checkers {
  const { from, to, capture } = m;
  const cells = s.cells.slice();
  const king = Math.abs(cells[from]!) === 1 && (to < 8 || to >= 56);

  cells[to] = cells[from]! * (king ? 2 : 1);
  cells[from] = 0;
  const next = { ...s, cells, last: [from, to], forced: null as number | null };

  if (capture !== null) {
    cells[capture] = 0;
    next.positions = [];

    if (!king) {
      next.forced = to;
      if (movesFor(next).length) return next;
      next.forced = null;
    }
  }

  next.turn = other(s.turn);
  if (king) next.positions = [];

  return next;
}

export function playCheckers(s: Checkers, move: Jump): Checkers {
  const legal = movesFor(s).find((m) => m.from === move.from && m.to === move.to);
  if (!legal) return s;

  const next = advance(s, legal);
  if (next.forced !== null) return next;

  const key = next.cells.join(",") + (next.turn === 1 ? "w" : "b");
  next.positions = [...next.positions, key];
  if (!movesFor(next).length) next.result = s.turn;
  else if (next.positions.length > 80 || next.positions.filter((pos) => pos === key).length >= 3) next.result = "draw";

  return next;
}
