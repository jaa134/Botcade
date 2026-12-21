import { shuffled } from "../../../lib/games/cards";
import type { Result } from "../../../lib/games/types";

export const size = 9;
export const mineCount = 10;

export type Minesweeper = {
  id: "minesweeper";
  turn: 1;
  result: Result;
  mines: number[];
  open: boolean[];
  flags: number[];
  exploded: number | null;
  moves: number;
};

export function startMinesweeper(): Minesweeper {
  return {
    id: "minesweeper",
    turn: 1,
    result: null,
    mines: [],
    open: Array(size * size).fill(false),
    flags: [],
    exploded: null,
    moves: 0,
  };
}

export function neighbors(index: number) {
  const cells: number[] = [];

  const row = Math.floor(index / size),
    col = index % size;

  for (let y = Math.max(0, row - 1); y <= Math.min(size - 1, row + 1); y++) {
    for (let x = Math.max(0, col - 1); x <= Math.min(size - 1, col + 1); x++) {
      if (y * size + x !== index) cells.push(y * size + x);
    }
  }

  return cells;
}

export const nearby = (index: number, items: number[]) => neighbors(index).filter((n) => items.includes(n)).length;

export function sweep(s: Minesweeper, index: number, flag = false): Minesweeper {
  if (s.result || s.open[index] === undefined) return s;

  if (flag) {
    if (s.open[index]) return s;

    const flags = s.flags.includes(index) ? s.flags.filter((n) => n !== index) : [...s.flags, index];
    return { ...s, flags };
  }

  if (s.flags.includes(index)) return s;

  const safe = [index, ...neighbors(index)];

  const mines = s.mines.length
    ? s.mines
    : shuffled(s.open.map((_, i) => i).filter((i) => !safe.includes(i))).slice(0, mineCount);

  const open = s.open.slice();

  if (open[index] && nearby(index, mines) !== nearby(index, s.flags)) return s;

  const queue = open[index] ? neighbors(index) : [index];
  let changed = false;

  while (queue.length) {
    const i = queue.pop()!;
    if (open[i] || s.flags.includes(i)) continue;
    if (mines.includes(i)) return { ...s, mines, open, exploded: i, result: 2, moves: s.moves + 1 };

    open[i] = true;
    changed = true;
    if (!nearby(i, mines)) queue.push(...neighbors(i));
  }

  if (!changed) return s;

  const won = open.filter(Boolean).length === open.length - mineCount;

  return { ...s, mines, open, flags: won ? mines : s.flags, result: won ? 1 : null, moves: s.moves + 1 };
}
