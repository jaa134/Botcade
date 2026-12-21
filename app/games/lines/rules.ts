import { other } from "../../../lib/games/types";
import type { Cell, Player, Result } from "../../../lib/games/types";

export type Lines = {
  id: "tic" | "four";
  cells: Cell[];
  turn: Player;
  result: Result;
  line: number[];
  last: number;
};

export function startLines(id: Lines["id"]): Lines {
  return { id, cells: Array(id === "tic" ? 9 : 42).fill(0), turn: 1, line: [], last: -1, result: null };
}

function windows(width: number, height: number, count: number) {
  const groups: number[][] = [];

  for (let i = 0; i < width * height; i++) {
    for (const [x, y] of [
      [1, 0],
      [1, 1],
      [0, 1],
      [-1, 1],
    ] as const) {
      const end = (i % width) + x * (count - 1);
      if (end < 0 || end >= width || Math.floor(i / width) + y * (count - 1) >= height) continue;
      groups.push(Array.from({ length: count }, (_, k) => i + k * (x + y * width)));
    }
  }

  return groups;
}

const rows = { tic: windows(3, 3, 3), four: windows(7, 6, 4) };

export function landing(s: Lines, index: number) {
  if (s.result || !Number.isInteger(index) || index < 0 || index >= s.cells.length) return -1;
  if (s.id === "tic") return s.cells[index] === 0 ? index : -1;

  for (let i = 35 + (index % 7); i >= 0; i -= 7) if (!s.cells[i]) return i;

  return -1;
}

export function choices(s: Lines) {
  return (s.id === "tic" ? [4, 0, 2, 6, 8, 1, 3, 5, 7] : [3, 2, 4, 1, 5, 0, 6])
    .map((i) => landing(s, i))
    .filter((i) => i >= 0);
}

export function playLine(s: Lines, index: number): Lines {
  const last = landing(s, index);
  if (last < 0) return s;

  const cells = s.cells.slice();
  cells[last] = s.turn;
  const line = rows[s.id].find((row) => row.includes(last) && row.every((i) => cells[i] === s.turn)) ?? [];

  return {
    ...s,
    cells,
    last,
    line,
    turn: other(s.turn),
    result: line.length ? s.turn : cells.includes(0) ? null : "draw",
  };
}

export function evaluate(s: Lines, attack: number) {
  let score = 0;

  for (const row of rows[s.id]) {
    let mine = 0,
      theirs = 0;

    for (const i of row) {
      if (s.cells[i] === s.turn) mine++;
      else if (s.cells[i]) theirs++;
    }

    if (!theirs) score += 8 ** mine * attack;
    if (!mine) score -= 8 ** theirs;
  }

  return score;
}
