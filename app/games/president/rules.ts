import { best, newDeck, rank } from "../../../lib/games/cards";
import { tableBots, seatAt, type Seat } from "../../../lib/games/seats";
import { pick, winner, type Player, type Result } from "../../../lib/games/types";

export const titles = ["President", "Vice president", "Citizen", "Rookie"];

export type President = {
  id: "president";
  turn: Player;
  result: Result;
  phase: "play" | "round";
  deal: number;
  seat: Seat;
  hands: number[][];
  pile: number[];
  leader: Seat;
  passed: number[];
  order: Seat[];
  scores: number[];
  ranks: Seat[];
  trade?: { gave: number[]; received: number[]; partner: Seat };
  last: { seat: Seat; cards: number[] } | null;
};

const power = (card: number) => (rank(card) === 2 ? 15 : rank(card));
const sortHand = (hand: number[]) => hand.sort((a, b) => power(a) - power(b) || a - b);
const threeClubs = 1;

export function startPresident(deal = 1, scores = [0, 0, 0, 0], ranks: Seat[] = []): President {
  const deck = newDeck();
  const hands = Array.from({ length: 4 }, () => sortHand(deck.splice(0, 13)));

  // The previous winners trade their lowest cards for the others' highest.
  let trade: President["trade"];

  if (ranks.length) {
    for (const i of [0, 1]) {
      const high = hands[ranks[i]!]!,
        low = hands[ranks[3 - i]!]!;

      const gift = high.splice(0, 2 - i);
      const returned = low.splice(-(2 - i));

      if (ranks[i] === 0) trade = { gave: gift, received: returned, partner: ranks[3 - i]! };
      if (ranks[3 - i] === 0) trade = { gave: returned, received: gift, partner: ranks[i]! };
      high.push(...returned);
      low.push(...gift);
      sortHand(low);
      sortHand(high);
    }
  }

  const seat = ranks[3] ?? seatAt(hands.findIndex((h) => h.includes(threeClubs)));

  return {
    id: "president",
    deal,
    turn: seat === 0 ? 1 : 2,
    result: null,
    phase: "play",
    seat,
    hands,
    pile: [],
    leader: seat,
    passed: [],
    order: [],
    scores,
    ranks,
    ...(trade ? { trade } : {}),
    last: null,
  };
}

export function presidentMoves(s: President) {
  if (s.phase !== "play" || s.result) return [];

  const hand = s.hands[s.seat]!;
  const groups: number[][] = [];

  for (const r of new Set(hand.map(power))) {
    const cards = hand.filter((c) => power(c) === r);

    if (s.pile.length) {
      if (r > power(s.pile[0]!) && cards.length >= s.pile.length) groups.push(cards.slice(0, s.pile.length));
    } else if (s.last || s.deal > 1 || r === 3) {
      for (let n = 1; n <= cards.length; n++) groups.push(cards.slice(0, n));
    }
  }

  return groups;
}

export function presidentPlay(s: President, selection: readonly number[]): President {
  if (s.phase !== "play" || s.result) return s;

  // The table owns its reactive selection. Keep a plain copy in the pile and move history.
  const cards = [...selection];
  const pass = !cards.length;
  if (pass && !s.pile.length) return s;

  if (!pass) {
    if (
      new Set(cards).size !== cards.length ||
      cards.some((c) => !s.hands[s.seat]!.includes(c) || rank(c) !== rank(cards[0]!))
    )
      return s;

    if (!s.last && s.deal === 1 && !cards.includes(threeClubs)) return s;
    if (!presidentMoves(s).some((g) => g.length === cards.length && rank(g[0]!) === rank(cards[0]!))) return s;
  }

  const hands = s.hands.slice();
  hands[s.seat] = hands[s.seat]!.filter((c) => !cards.includes(c));
  const order = hands[s.seat]!.length ? s.order : [...s.order, s.seat];
  const leader = pass ? s.leader : s.seat;
  const passed = pass ? [...s.passed, s.seat] : s.passed;
  const next = { ...s, hands, leader, passed, order, pile: pass ? s.pile : cards, last: { seat: s.seat, cards } };

  if (order.length === 3) {
    const ranking = [...order, seatAt(hands.findIndex((h) => h.length))];
    const scores = s.scores.map((n, i) => n + 3 - ranking.indexOf(seatAt(i)));

    return {
      ...next,
      seat: 0,
      turn: 1,
      phase: "round",
      scores,
      order: ranking,
      result: s.deal === 4 ? winner(scores[0]!, Math.max(...scores.slice(1))) : null,
    };
  }

  const around = [1, 2, 3, 4].map((n) => seatAt(s.seat + n));
  const challenger = around.find((i) => hands[i]!.length && !passed.includes(i) && i !== leader);
  const clear = challenger === undefined;
  const seat = challenger ?? [0, 1, 2, 3].map((n) => seatAt(leader + n)).find((i) => hands[i]!.length)!;

  return {
    ...next,
    seat,
    turn: seat === 0 ? 1 : 2,
    pile: clear ? [] : next.pile,
    passed: clear ? [] : passed,
    leader: clear ? seat : leader,
  };
}

export function nextPresident(s: President) {
  return s.phase === "round" && !s.result ? startPresident(s.deal + 1, s.scores, s.order) : s;
}

export function presidentBot(s: President, skill: number) {
  const moves = presidentMoves(s);
  if (!moves.length) return presidentPlay(s, []);

  const bot = tableBots(skill)[s.seat - 1]!;
  const hand = s.hands[s.seat]!;
  const finish = moves.find((g) => g.length === hand.length);

  if (finish) return presidentPlay(s, finish);
  if (bot.id === "pip") return presidentPlay(s, pick(moves));

  const threat = s.hands.some((h, i) => i !== s.seat && h.length === 1 && !s.passed.includes(i));

  const choice = best(moves, (group) => {
    const r = power(group[0]!);
    const split = hand.filter((c) => power(c) === r).length > group.length;
    const attack = bot.id === "dash" || (bot.id === "ace" && threat && s.pile.length === 1);

    return group.length * (bot.id === "sprout" ? 2 : 8) + (attack ? r : -r) - (split && bot.skill >= 4 ? 12 : 0);
  });

  if (bot.id === "sprout" && s.pile.length && power(choice[0]!) >= 14 && hand.length > 4 && !threat)
    return presidentPlay(s, []);
  return presidentPlay(s, choice);
}
