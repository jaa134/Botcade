import { newDeck, rank, suit } from "../../../lib/games/cards";
import type { Result } from "../../../lib/games/types";

export type Patience = {
  id: "freecell" | "solitaire";
  turn: 1;
  result: Result;
  columns: number[][];
  hidden: number[];
  cells: (number | null)[];
  foundations: number[][];
  stock: number[];
  waste: number[];
  moves: number;
};

export type Pile = { kind: "column" | "foundation" | "cell"; index: number } | { kind: "waste" };
export type Source = Pile & { count: number };

const lowRank = (card: number) => (rank(card) === 14 ? 1 : rank(card));

export function startPatience(id: Patience["id"]): Patience {
  const free = id === "freecell";
  const stock = newDeck();
  const columns = Array.from({ length: free ? 8 : 7 }, (_, i) => stock.splice(0, free ? (i < 4 ? 7 : 6) : i + 1));

  return {
    id,
    turn: 1,
    result: null,
    columns,
    hidden: columns.map((_, i) => (free ? 0 : i)),
    cells: free ? [null, null, null, null] : [],
    foundations: [[], [], [], []],
    stock,
    waste: [],
    moves: 0,
  };
}

export function turnStock(s: Patience): Patience {
  if (s.result || s.id !== "solitaire") return s;
  if (!s.stock.length)
    return s.waste.length ? { ...s, stock: s.waste.slice().reverse(), waste: [], moves: s.moves + 1 } : s;
  return { ...s, stock: s.stock.slice(0, -1), waste: [...s.waste, s.stock.at(-1)!], moves: s.moves + 1 };
}

const stacks = (upper: number, lower: number) =>
  suit(upper) % 2 !== suit(lower) % 2 && lowRank(upper) === lowRank(lower) + 1;

export function sourceCards(s: Patience, from: Source): number[] {
  if (s.result || !Number.isInteger(from.count) || from.count < 1) return [];

  if (from.kind === "column") {
    const col = s.columns[from.index];
    if (!col || col.length - from.count < s.hidden[from.index]!) return [];

    const run = col.slice(-from.count);

    return run.every((c, i) => i === 0 || stacks(run[i - 1]!, c)) ? run : [];
  }

  if (from.count !== 1) return [];
  if (from.kind === "foundation" && s.id === "freecell") return [];

  const card =
    from.kind === "cell"
      ? s.cells[from.index]
      : from.kind === "waste"
        ? s.waste.at(-1)
        : s.foundations[from.index]?.at(-1);

  return card == null ? [] : [card];
}

export const samePile = (a: Pile, b: Pile) =>
  a.kind === b.kind && (a.kind === "waste" || (b.kind !== "waste" && a.index === b.index));

export function runCapacity(s: Patience, destination: number) {
  // An empty destination is not available as temporary storage.
  const spare = s.columns.filter((c, i) => !c.length && i !== destination).length;
  return (1 + s.cells.filter((c) => c === null).length) * 2 ** spare;
}

export function canPlace(s: Patience, from: Source, to: Pile) {
  if (samePile(from, to) || to.kind === "waste") return false;

  const cards = sourceCards(s, from);
  if (!cards.length) return false;

  const card = cards[0]!;
  if (to.kind === "cell") return cards.length === 1 && s.cells[to.index] === null;
  if (to.kind === "foundation")
    return cards.length === 1 && suit(card) === to.index && lowRank(card) === s.foundations[to.index]!.length + 1;

  const target = s.columns[to.index];
  if (!target) return false;
  if (s.id === "freecell" && cards.length > runCapacity(s, to.index)) return false;
  return target.length ? stacks(target.at(-1)!, card) : s.id === "freecell" || lowRank(card) === 13;
}

export function moveCards(s: Patience, from: Source, to: Pile): Patience {
  if (!canPlace(s, from, to)) return s;

  const next: Patience = {
    ...s,
    moves: s.moves + 1,
    columns: s.columns.slice(),
    cells: s.cells.slice(),
    hidden: s.hidden.slice(),
    foundations: s.foundations.slice(),
  };

  const cards = sourceCards(s, from);

  if (from.kind === "column") {
    const i = from.index;
    next.columns[i] = s.columns[i]!.slice(0, -from.count);
    next.hidden[i] = Math.max(0, Math.min(s.hidden[i]!, next.columns[i]!.length - 1));
  } else if (from.kind === "cell") next.cells[from.index] = null;
  else if (from.kind === "foundation") next.foundations[from.index] = s.foundations[from.index]!.slice(0, -1);
  else next.waste = s.waste.slice(0, -1);
  if (to.kind === "column") next.columns[to.index] = [...next.columns[to.index]!, ...cards];
  else if (to.kind === "cell") next.cells[to.index] = cards[0]!;
  else if (to.kind === "foundation") next.foundations[to.index] = [...next.foundations[to.index]!, ...cards];
  if (next.foundations.every((p) => p.length === 13)) next.result = 1;

  return next;
}

// Only offer automatic completion if no strategic choices remain.
export function finishPatience(s: Patience) {
  if (s.result || s.hidden.some(Boolean) || s.stock.length) return s;

  const sources: Source[] = [{ kind: "waste", count: 1 }];
  s.cells.forEach((_, index) => sources.push({ kind: "cell", index, count: 1 }));
  s.columns.forEach((_, index) => sources.push({ kind: "column", index, count: 1 }));
  let next = s;

  while (!next.result) {
    const before = next;

    for (const source of sources) {
      const card = sourceCards(next, source)[0];
      if (card !== undefined) next = moveCards(next, source, { kind: "foundation", index: suit(card) });
    }

    if (next === before) return s;
  }

  return next;
}
