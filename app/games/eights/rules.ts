import { other, pick, winner, type Player, type Result } from "../../../lib/games/types";
import { best, erratic, exclude, newDeck, rank, shuffled, sorted, suit, suits } from "../../../lib/games/cards";

export type Eights = {
  id: "eights";
  turn: Player;
  result: Result;
  hands: Record<Player, number[]>;
  discard: number[];
  stock: number[];
  active: number;
  passes: number;
  last: "start" | "draw" | "pass" | "play";
};

export function startEights(): Eights {
  const stock = newDeck();
  const hands = { 1: sorted(stock.splice(0, 7)), 2: sorted(stock.splice(0, 7)) };

  const first = stock.splice(
    stock.findIndex((c) => rank(c) !== 8),
    1,
  )[0]!;

  return {
    id: "eights",
    turn: 1,
    result: null,
    hands,
    discard: [first],
    stock,
    active: suit(first),
    passes: 0,
    last: "start",
  };
}

export function eightsMoves(s: Eights) {
  const top = s.discard.at(-1)!;
  return s.result ? [] : s.hands[s.turn].filter((c) => rank(c) === 8 || rank(c) === rank(top) || suit(c) === s.active);
}

export function playEight(s: Eights, card: number, called?: number): Eights {
  if (!eightsMoves(s).includes(card)) return s;

  const active = rank(card) === 8 ? called : suit(card);
  if (active === undefined || !suits[active]) return s;

  const hand = exclude(s.hands[s.turn], card);

  return {
    ...s,
    hands: { ...s.hands, [s.turn]: hand },
    active,
    discard: [...s.discard, card],
    turn: other(s.turn),
    result: hand.length ? null : s.turn,
    passes: 0,
    last: "play",
  };
}

export const handValue = (cards: number[]) =>
  cards.reduce((n, c) => n + (rank(c) === 8 ? 50 : rank(c) === 14 ? 1 : Math.min(10, rank(c))), 0);

export function drawEight(s: Eights): Eights {
  if (s.result || eightsMoves(s).length) return s;

  const stock = s.stock.length ? s.stock.slice() : shuffled(s.discard.slice(0, -1));
  const discard = s.stock.length ? s.discard : [s.discard.at(-1)!];
  const next: Eights = { ...s, stock, discard, last: "pass", passes: s.passes + 1 };

  if (stock.length) {
    const drawn = stock.pop()!;
    next.hands = { ...s.hands, [s.turn]: sorted([...s.hands[s.turn], drawn]) };
    next.passes = 0;

    if (eightsMoves(next).length) {
      next.last = "draw";
      return next;
    }
  }

  next.turn = other(s.turn);
  if (next.passes === 2) next.result = winner(handValue(next.hands[2]), handValue(next.hands[1]));

  return next;
}

export function eightsBot(s: Eights, skill: number) {
  const legal = eightsMoves(s);
  if (!legal.length) return drawEight(s);

  const count = (i: number) => s.hands[2].filter((c) => suit(c) === i && rank(c) !== 8).length;

  const card = erratic(skill)
    ? pick(legal)
    : best(legal, (c) => {
        if (rank(c) === 8) return skill === 3 && s.hands[1].length <= 2 ? 100 : -1;

        const reach = count(suit(c));
        return skill === 3 ? rank(c) * 3 + reach : reach * (skill === 1 ? 14 : 7) + rank(c);
      });

  return playEight(s, card, best([0, 1, 2, 3], count));
}
