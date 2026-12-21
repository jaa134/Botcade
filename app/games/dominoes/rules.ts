import { other, pick, winner, type Player, type Result } from "../../../lib/games/types";
import { best, erratic, shuffled } from "../../../lib/games/cards";

export type Tile = [number, number];
export type End = "left" | "right";
type Placement = { index: number; end: End };

export type Dominoes = {
  id: "dominoes";
  turn: Player;
  result: Result;
  hands: Record<Player, Tile[]>;
  line: Tile[];
  stock: Tile[];
  passes: number;
  last: End | null;
  drawn: number;
};

export function startDominoes(): Dominoes {
  const tiles: Tile[] = [];
  for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) tiles.push([a, b]);
  const stock = shuffled(tiles);

  return {
    id: "dominoes",
    turn: 1,
    result: null,
    hands: { 1: stock.splice(0, 7), 2: stock.splice(0, 7) },
    line: [],
    stock,
    passes: 0,
    last: null,
    drawn: 0,
  };
}

export function dominoMoves(s: Dominoes) {
  const moves: Placement[] = [];
  if (s.result) return moves;

  s.hands[s.turn].forEach((t, index) => {
    if (s.line.length && t.includes(s.line[0]![0])) moves.push({ index, end: "left" });
    if (!s.line.length || t.includes(s.line.at(-1)![1])) moves.push({ index, end: "right" });
  });

  return moves;
}

export const pips = (tiles: Tile[]) => tiles.reduce((n, t) => n + t[0] + t[1], 0);

export function placeTile(s: Dominoes, m: Placement): Dominoes {
  if (!dominoMoves(s).some((x) => x.index === m.index && x.end === m.end)) return s;

  const hand = s.hands[s.turn].slice();
  let [a, b] = hand.splice(m.index, 1)[0]!;
  const line = s.line.slice();

  if (m.end === "left") {
    if (b !== line[0]![0]) [a, b] = [b, a];
    line.unshift([a, b]);
  } else {
    if (line.length && a !== line.at(-1)![1]) [a, b] = [b, a];
    line.push([a, b]);
  }

  return {
    ...s,
    hands: { ...s.hands, [s.turn]: hand },
    turn: other(s.turn),
    line,
    result: hand.length ? null : s.turn,
    passes: 0,
    last: m.end,
    drawn: 0,
  };
}

export function drawTiles(s: Dominoes): Dominoes {
  if (s.result || dominoMoves(s).length) return s;

  const stock = s.stock.slice();
  const hand = s.hands[s.turn].slice();
  const next: Dominoes = { ...s, stock, hands: { ...s.hands, [s.turn]: hand }, drawn: 0, last: null };

  while (stock.length) {
    hand.push(stock.pop()!);
    next.drawn++;
    if (dominoMoves(next).length) return next;
  }

  next.turn = other(s.turn);
  next.passes++;
  if (next.passes === 2) next.result = winner(pips(next.hands[2]), pips(next.hands[1]));

  return next;
}

export function dominoBot(s: Dominoes, skill: number) {
  const legal = dominoMoves(s);
  if (!legal.length) return drawTiles(s);

  const move = erratic(skill)
    ? pick(legal)
    : best(legal, (m) => {
        const tile = s.hands[2][m.index]!;
        const next = placeTile(s, m);
        const ends = [next.line[0]![0], next.line.at(-1)![1]];
        const flexibility = next.hands[2].filter((t) => ends.some((n) => t.includes(n))).length;

        return (
          tile[0] +
          tile[1] +
          (tile[0] === tile[1] ? (skill === 3 ? 8 : 4) : 0) +
          flexibility * (skill === 1 || skill >= 4 ? 5 : skill === 3 ? 0 : 2)
        );
      });

  return placeTile(s, move);
}
