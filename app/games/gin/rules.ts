import { best, exclude, newDeck, rank, suit } from "../../../lib/games/cards";
import { bots, other, pick, winner, type Player, type Result } from "../../../lib/games/types";

export type Gin = {
  id: "gin";
  turn: Player;
  result: Result;
  phase: "offer" | "forced" | "draw" | "discard" | "round";
  deal: number;
  hands: Record<Player, number[]>;
  stock: number[];
  discard: number[];
  picked: number | null;
  scores: Record<Player, number>;
  end: "Gin" | "Knock" | "Undercut" | "Stock exhausted" | null;
  knocker: Player | null;
  points: number;
  scorer: Player | null;
};

const low = (card: number) => (rank(card) === 14 ? 1 : rank(card));
const cost = (c: number) => Math.min(10, low(c));
const bySuit = (cards: number[]) => cards.slice().sort((a, b) => suit(a) - suit(b) || low(a) - low(b));

export function startGin(deal = 1, scores = { 1: 0, 2: 0 }): Gin {
  const stock = newDeck();
  const hands = { 1: bySuit(stock.splice(0, 10)), 2: bySuit(stock.splice(0, 10)) };

  return {
    id: "gin",
    turn: deal % 2 ? 1 : 2,
    result: null,
    phase: "offer",
    deal,
    hands,
    stock,
    discard: [stock.pop()!],
    picked: null,
    scores,
    end: null,
    knocker: null,
    points: 0,
    scorer: null,
  };
}

type Layout = { deadwood: number; melds: number[][]; loose: number[]; laid: number[] };

function runsAndSets(cards: number[]) {
  const groups: number[][] = [];

  for (const r of new Set(cards.map(rank))) {
    const set = cards.filter((c) => rank(c) === r);
    if (set.length >= 3) groups.push(set);
    if (set.length === 4) for (const c of set) groups.push(exclude(set, c));
  }

  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      if (suit(cards[i]!) !== suit(cards[j]!) || low(cards[j]!) !== low(cards[j - 1]!) + 1) break;
      if (j - i >= 2) groups.push(cards.slice(i, j + 1));
    }
  }

  return groups;
}

function extensions(cards: number[], melds: number[][]) {
  const groups: number[][] = [];

  for (const group of melds) {
    const first = group[0]!,
      last = group.at(-1)!;

    if (rank(first) === rank(last)) {
      for (const c of cards) if (rank(c) === rank(first)) groups.push([c]);
      continue;
    }

    for (const step of [-1, 1]) {
      let edge = step === 1 ? low(last) : low(first);
      const chain: number[] = [];

      while (true) {
        edge += step;
        const c = cards.find((c) => suit(c) === suit(first) && low(c) === edge);
        if (c === undefined) break;

        chain.push(c);
        groups.push(chain.slice());
      }
    }
  }

  return groups;
}

// Enumerate disjoint groups, including every prefix of a legal layoff.
// A card shared by a set and a run can only score in one of them.
export function ginLayout(hand: number[], onto: number[][] = []): Layout {
  const cards = bySuit(hand);

  const choices = [
    ...runsAndSets(cards).map((group) => ({ group, lay: false })),
    ...extensions(cards, onto).map((group) => ({ group, lay: true })),
  ].map((choice) => ({ ...choice, mask: choice.group.reduce((mask, c) => mask | (1 << cards.indexOf(c)), 0) }));

  const cache = new Map<number, Layout>();

  function solve(mask: number): Layout {
    const saved = cache.get(mask);
    if (saved) return saved;

    const loose = cards.filter((_, i) => mask & (1 << i));
    let layout: Layout = { deadwood: loose.reduce((n, c) => n + cost(c), 0), loose, melds: [], laid: [] };

    for (const option of choices) {
      if ((mask & option.mask) !== option.mask) continue;

      const rest = solve(mask ^ option.mask);

      if (rest.deadwood < layout.deadwood) {
        layout = option.lay
          ? { ...rest, laid: [...rest.laid, ...option.group] }
          : { ...rest, melds: [option.group, ...rest.melds] };

        if (!layout.deadwood) break;
      }
    }

    cache.set(mask, layout);

    return layout;
  }

  return solve((1 << cards.length) - 1);
}

export function ginDraw(s: Gin, source: "stock" | "discard" | "pass"): Gin {
  if (s.phase !== "draw" && s.phase !== "offer" && s.phase !== "forced") return s;

  if (source === "pass") {
    if (s.phase !== "offer") return s;
    return { ...s, phase: s.turn === (s.deal % 2 ? 1 : 2) ? "offer" : "forced", turn: other(s.turn) };
  }

  if ((source === "stock" && s.phase === "offer") || (source === "discard" && s.phase === "forced")) return s;

  const card = s[source].at(-1);
  if (card === undefined) return s;

  return {
    ...s,
    phase: "discard",
    picked: source === "discard" ? card : null,
    [source]: s[source].slice(0, -1),
    hands: { ...s.hands, [s.turn]: bySuit([...s.hands[s.turn], card]) },
  };
}

export function ginDiscard(s: Gin, card: number, knock = false): Gin {
  const player = s.turn,
    opponent = other(player);

  if (s.phase !== "discard" || card === s.picked || !s.hands[player].includes(card)) return s;

  const hand = exclude(s.hands[player], card);

  const next: Gin = {
    ...s,
    turn: opponent,
    phase: "draw",
    hands: { ...s.hands, [player]: hand },
    picked: null,
    discard: [...s.discard, card],
  };

  if (!knock) return s.stock.length <= 2 ? { ...next, turn: 1, phase: "round", end: "Stock exhausted" } : next;

  const { deadwood, melds } = ginLayout(hand);
  if (deadwood > 10) return s;

  const rival = ginLayout(s.hands[opponent], deadwood ? melds : []).deadwood;
  const undercut = deadwood > 0 && rival <= deadwood;
  const scorer = undercut ? opponent : player;

  const points = Math.abs(rival - deadwood) + (undercut || !deadwood ? 25 : 0);
  const scores = { ...s.scores, [scorer]: s.scores[scorer] + points };

  return {
    ...next,
    phase: "round",
    turn: 1,
    scores,
    points,
    scorer,
    knocker: player,
    end: undercut ? "Undercut" : deadwood ? "Knock" : "Gin",
    result: scores[scorer] >= 100 ? winner(scores[1], scores[2]) : null,
  };
}

export const nextGin = (s: Gin) => (s.phase === "round" && !s.result ? startGin(s.deal + 1, s.scores) : s);

export function ginBot(s: Gin, skill: number): Gin {
  if (s.phase === "forced") return ginDraw(s, "stock");

  const hand = s.hands[2];
  const style = bots[skill]!.id;

  if (s.phase === "offer" || s.phase === "draw") {
    const card = s.discard.at(-1)!;

    const improves = ginLayout([...hand, card]).deadwood < ginLayout(hand).deadwood;

    const related = hand.some(
      (c) => rank(c) === rank(card) || (suit(c) === suit(card) && Math.abs(low(c) - low(card)) === 1),
    );

    const take =
      style === "pip"
        ? Math.random() < 0.25
        : improves || (style === "dash" && related && s.discard.length > 1 && Math.random() < 0.25);

    return ginDraw(s, take ? "discard" : s.phase === "offer" ? "pass" : "stock");
  }

  const options = hand
    .filter((c) => c !== s.picked)
    .map((card) => {
      const layout = ginLayout(exclude(hand, card));

      const potential = layout.loose.filter((c) =>
        layout.loose.some(
          (d) => c !== d && (rank(c) === rank(d) || (suit(c) === suit(d) && Math.abs(low(c) - low(d)) <= 2)),
        ),
      ).length;

      return { card, potential, deadwood: layout.deadwood };
    });

  const choice =
    style === "pip" && Math.random() < 0.5
      ? pick(options)
      : best(options, (o) => -o.deadwood + (skill >= 4 ? o.potential * 0.45 : 0));

  const limit = [10, 3, 7, 10, 5, s.stock.length < 12 ? 10 : 6][skill]!;

  return ginDiscard(s, choice.card, choice.deadwood <= limit || (choice.deadwood <= 10 && s.stock.length <= 3));
}
