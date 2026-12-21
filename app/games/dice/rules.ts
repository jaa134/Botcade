import { other, pick } from "../../../lib/games/types";
import type { Player, Result } from "../../../lib/games/types";

export const combos = [
  "Ones",
  "Twos",
  "Threes",
  "Fours",
  "Fives",
  "Sixes",
  "Three alike",
  "Four alike",
  "Full house",
  "Straight",
  "Five alike",
  "Any roll",
];

export const descriptions = [
  "Sum of ones",
  "Sum of twos",
  "Sum of threes",
  "Sum of fours",
  "Sum of fives",
  "Sum of sixes",
  "3+ alike · total",
  "4+ alike · total",
  "3 + 2 · 25 pts",
  "4 or 5 in a row · 30 or 40 pts",
  "5 alike · 50 pts",
  "Total of all dice",
];

type Sheet = (number | null)[];

export type Dice = {
  id: "dice";
  turn: Player;
  result: Result;
  scores: Record<Player, Sheet>;
  dice: number[];
  kept: boolean[];
  rolls: number;
  last: { combo: number; pts: number; player: Player; dice: number[] } | null;
};

const empty = () => Array<boolean>(5).fill(false);

export function startDice(): Dice {
  return {
    id: "dice",
    turn: 1,
    result: null,
    scores: { 1: combos.map(() => null), 2: combos.map(() => null) },
    dice: [],
    kept: empty(),
    rolls: 0,
    last: null,
  };
}

export function total(sheet: Sheet) {
  return sheet.reduce<number>((a, b) => a + (b ?? 0), 0);
}

function counts(hand: number[]) {
  return Array.from({ length: 6 }, (_, v) => hand.filter((n) => n === v + 1).length);
}

export function points(hand: number[]) {
  const qty = counts(hand);
  const sum = total(hand);
  const max = Math.max(...qty);
  const unique = qty.map((n) => (n ? "1" : "0")).join("");

  return [
    ...qty.map((count, i) => count * (i + 1)),
    max >= 3 ? sum : 0,
    max >= 4 ? sum : 0,
    qty.includes(3) && qty.includes(2) ? 25 : 0,
    unique.includes("11111") ? 40 : unique.includes("1111") ? 30 : 0,
    max === 5 ? 50 : 0,
    sum,
  ];
}

export function roll(s: Dice, kept = s.kept): Dice {
  if (s.result || s.rolls >= 3) return s;

  return {
    ...s,
    kept,
    rolls: s.rolls + 1,
    dice: kept.map((stay, i) => (stay && s.dice[i] ? s.dice[i]! : 1 + Math.floor(Math.random() * 6))),
  };
}

export function bank(s: Dice, combo: number): Dice {
  if (s.result || !s.rolls || s.scores[s.turn][combo] !== null) return s;

  const pts = points(s.dice)[combo]!;
  const sheet = s.scores[s.turn].slice();

  sheet[combo] = pts;
  const scores = { ...s.scores, [s.turn]: sheet };
  const done = !scores[1].includes(null) && !scores[2].includes(null);
  const diff = total(scores[1]) - total(scores[2]);
  const result = done ? (diff === 0 ? "draw" : diff > 0 ? 1 : 2) : null;

  return {
    ...s,
    turn: other(s.turn),
    result,
    scores,
    rolls: 0,
    dice: [],
    kept: empty(),
    last: { combo, pts, player: s.turn, dice: s.dice },
  };
}

function chooseKeep(s: Dice, skill: number) {
  const hand = s.dice;
  const qty = counts(hand);
  const open = (i: number) => s.scores[s.turn][i] === null;

  if (Math.random() < [0.65, 0.4, 0.18, 0.12, 0.03, 0][skill]!) return hand.map(() => Math.random() < 0.4);
  if (open(8) && qty.filter((n) => n >= 2).length === 2 && skill !== 3) return hand.map((d) => qty[d - 1]! >= 2);

  if (open(9) && Math.max(...qty) <= 2 && skill >= 2) {
    const run = [1, 2]
      .map((start) => hand.map((n, i) => hand.indexOf(n) === i && n >= start && n < start + 5))
      .sort((a, b) => b.filter(Boolean).length - a.filter(Boolean).length)[0]!;

    if (run.filter(Boolean).length >= 4) return run;
  }

  const options = qty.map(
    (q, i) => q * (open(6) || open(7) || open(8) || open(10) ? 9 : 1) + (open(i) ? i + 5 : 0) + i,
  );

  const focus = options.indexOf(Math.max(...options)) + 1;

  return hand.map((n) => n === focus || (qty[focus - 1]! < 2 && open(11) && n >= 5));
}

export function diceBotStep(s: Dice, skill: number) {
  if (!s.rolls) return roll(s);

  const scores = points(s.dice);
  const open = scores.map((_, i) => i).filter((i) => s.scores[s.turn][i] === null);

  const target = [2, 4, 6, 8, 10, 12, 16, 12, 14, 22, 8, 21];
  const values = open.map((i) => scores[i]! - target[i]! * (skill >= 2 ? 1 : 0.3) + Math.random() * (5 - skill));
  const best = open[values.indexOf(Math.max(...values))]!;

  if (s.rolls === 3 || scores[best]! >= 25 || (best < 6 && scores[best]! >= 4 * (best + 1))) {
    return bank(s, skill === 0 && Math.random() < 0.2 ? pick(open) : best);
  }

  return roll(s, chooseKeep(s, skill));
}
