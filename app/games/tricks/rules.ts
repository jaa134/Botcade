import { seatAt, type Seat, tableBots } from "../../../lib/games/seats";
import { bots, pick, winner, type Player, type Result } from "../../../lib/games/types";
import { best, erratic, exclude, newDeck, rank, sorted, suit, suits } from "../../../lib/games/cards";

export type Play = { seat: Seat; card: number };

type TrickTurn =
  | { phase: "round"; turn: 1 }
  | { phase: "collect"; turn: 2 }
  | { phase: "predict" | "pass" | "order" | "call" | "discard" | "play"; turn: Player };

export type Tricks = TrickTurn & {
  id: "hearts" | "euchre" | "ohhell";
  bids: number[];
  result: Result;
  seat: Seat;
  dealer: Seat;
  hands: number[][];
  deal: number;
  trick: Play[];
  previous: Play[];
  scores: number[];
  taken: number[];
  points: number[];
  heartsBroken: boolean;
  up: number;
  trump: number;
  maker: Seat | -1;
  alone: boolean;
  passed: number[];
};

export const handSizes = [1, 2, 3, 4, 5, 4, 3, 2, 1];

export function legalPredictions(s: Tricks) {
  if (s.phase !== "predict" || s.result) return [];

  const count = handSizes[s.deal]!;
  const sum = s.bids.reduce((n, b) => n + Math.max(0, b), 0);

  return Array.from({ length: count + 1 }, (_, i) => i).filter((i) => s.seat !== s.dealer || i + sum !== count);
}

export function predictTricks(s: Tricks, n: number) {
  if (!legalPredictions(s).includes(n)) return s;

  const bids = s.bids.slice();
  bids[s.seat] = n;

  return active({ ...s, bids }, (s.seat + 1) % 4, s.seat === s.dealer ? "play" : "predict");
}

function ohHellBot(s: Tricks, level: number) {
  const style = bots[level]!.id;

  if (s.phase === "predict") {
    const options = legalPredictions(s);

    const power = s.hands[s.seat]!.reduce(
      (n, c) =>
        n +
        (suit(c) === s.trump
          ? 0.45 + rank(c) / 28
          : rank(c) === 14
            ? 0.72
            : rank(c) === 13
              ? 0.4
              : rank(c) === 12
                ? 0.2
                : 0),
      0,
    );

    const target = power + (style === "dash" ? 0.5 : style === "sprout" ? -0.45 : 0);

    return predictTricks(s, style === "pip" ? pick(options) : best(options, (n) => -Math.abs(n - target)));
  }

  const moves = trickMoves(s);
  if (style === "pip") return playTrick(s, pick(moves));

  const need = s.bids[s.seat]! - s.taken[s.seat]!;
  const remaining = s.hands[s.seat]!.length;

  // Once over the bid, play for individual trick points again.
  const want = need !== 0;
  const lead = s.trick.length ? suit(s.trick[0]!.card) : -1;
  const top = s.trick.length ? trickValue(s, winningPlay(s).card, lead) : 0;

  return playTrick(
    s,
    best(moves, (c) => {
      const strength = trickValue(s, c, lead);
      const wins = strength > top;

      if (!s.trick.length) return want ? strength : -strength;
      if (!want) return wins ? -100 - strength : strength;
      if (!wins) return -100 - strength;

      const saveHigh = level >= 4 && s.trick.length === 3 && need < remaining;

      return saveHigh ? -strength : strength;
    }),
  );
}

const directions = ["left", "right", "across", "hold"];

export function passSeats(s: Tricks) {
  const offset = [1, 3, 2, 0][s.deal % 4]!;
  return { to: offset, from: (4 - offset) % 4, direction: directions[s.deal % 4]! };
}

export const team = (seat: number) => seat % 2;

function active(s: Tricks, position: number, phase: TrickTurn["phase"]): Tricks {
  const seat = seatAt(position);
  if (phase === "round") return { ...s, seat, phase, turn: 1 };
  if (phase === "collect") return { ...s, seat, phase, turn: 2 };
  return { ...s, seat, phase, turn: seat === 0 ? 1 : 2 };
}

export function startTricks(id: Tricks["id"], deal = 0, scores = [0, 0, 0, 0]): Tricks {
  const hearts = id === "hearts";
  const deck = newDeck(id === "euchre" ? 9 : 2);
  const size = id === "ohhell" ? handSizes[deal]! : hearts ? 13 : 5;
  const hands = Array.from({ length: 4 }, () => sorted(deck.splice(0, size)));

  const s: Tricks = {
    id,
    deal,
    turn: 1,
    result: null,
    seat: 0,
    dealer: seatAt(3 + deal),
    hands,
    phase: "pass",
    trick: [],
    previous: [],
    scores,
    taken: [0, 0, 0, 0],
    points: [0, 0, 0, 0],
    heartsBroken: false,
    up: deck[0] ?? -1,
    bids: [-1, -1, -1, -1],
    trump: id === "ohhell" ? suit(deck[0]!) : -1,
    maker: -1,
    alone: false,
    passed: [],
  };

  if (id === "ohhell") return active(s, (s.dealer + 1) % 4, "predict");
  if (!hearts) return active(s, (s.dealer + 1) % 4, "order");

  return deal % 4 === 3
    ? active(
        s,
        hands.findIndex((h) => h.includes(0)),
        "play",
      )
    : s;
}

export function nextDeal(s: Tricks) {
  return s.phase === "round" && !s.result ? startTricks(s.id, s.deal + 1, s.scores) : s;
}

export const penalty = (card: number) => (suit(card) === 3 ? 1 : card === 36 ? 13 : 0);

function dangerous(card: number) {
  return rank(card) + (suit(card) === 2 && rank(card) >= 12 ? 14 : 0) + (suit(card) === 3 ? 3 : 0);
}

export function passHearts(s: Tricks, cards: number[], skill: number): Tricks {
  if (
    s.phase !== "pass" ||
    s.id !== "hearts" ||
    new Set(cards).size !== 3 ||
    cards.length !== 3 ||
    cards.some((c) => !s.hands[0]!.includes(c))
  )
    return s;

  const distance = passSeats(s).to;

  const sent = s.hands.map((hand, i) => {
    if (!i) return cards;

    const available = hand.slice(),
      out: number[] = [];

    for (let n = 0; n < 3; n++) {
      const card = erratic(tableBots(skill)[i - 1]!.skill) ? pick(available) : best(available, dangerous);
      available.splice(available.indexOf(card), 1);
      out.push(card);
    }

    return out;
  });

  const hands = s.hands.map((h, i) =>
    sorted([...h.filter((c) => !sent[i]!.includes(c)), ...sent[(i + 4 - distance) % 4]!]),
  );

  return active(
    { ...s, hands, passed: sent[4 - distance]! },
    hands.findIndex((h) => h.includes(0)),
    "play",
  );
}

// A left bower changes suit for following a lead as well as for trick ranking.
export function effective(card: number, trump: number) {
  return trump >= 0 && rank(card) === 11 && suit(card) % 2 === trump % 2 ? trump : suit(card);
}

export function strength(card: number, trump: number, lead: number) {
  if (effective(card, trump) === trump) {
    if (rank(card) === 11) return suit(card) === trump ? 50 : 49;
    return 30 + rank(card);
  }

  return rank(card) + (suit(card) === lead ? 15 : 0);
}

// Only Euchre has bowers. In Oh Hell both jacks keep their printed suits and ranks.
export const trickSuit = (s: Tricks, c: number) => (s.id === "euchre" ? effective(c, s.trump) : suit(c));

const trickValue = (s: Tricks, c: number, lead: number) =>
  s.id === "ohhell" ? rank(c) + (suit(c) === s.trump ? 30 : suit(c) === lead ? 15 : 0) : strength(c, s.trump, lead);

export function winningPlay(s: Tricks) {
  const lead = trickSuit(s, s.trick[0]!.card);
  return s.trick.reduce((a, b) => (trickValue(s, a.card, lead) > trickValue(s, b.card, lead) ? a : b));
}

export function sitting(s: Tricks, seat: number) {
  return s.alone && seat === (s.maker + 2) % 4;
}

function nextSeat(s: Tricks, seat: number) {
  const n = (seat + 1) % 4;
  return sitting(s, n) ? (n + 1) % 4 : n;
}

export function trickMoves(s: Tricks) {
  if (s.result || s.phase !== "play") return [];

  const hand = s.hands[s.seat]!;

  if (s.trick.length) {
    const lead = trickSuit(s, s.trick[0]!.card);
    const legal = hand.filter((c) => trickSuit(s, c) === lead);

    if (legal.length) return legal;

    if (s.id === "hearts" && hand.length === 13) {
      const safe = hand.filter((c) => penalty(c) === 0);
      if (safe.length) return safe;
    }
  } else if (s.id === "hearts") {
    if (hand.length === 13) return [0];

    if (!s.heartsBroken) {
      const safe = hand.filter((c) => suit(c) !== 3);
      if (safe.length) return safe;
    }
  }

  return hand.slice();
}

function startPlay(s: Tricks) {
  return active(s, nextSeat(s, s.dealer), "play");
}

export function bid(s: Tricks, called: number | null, alone = false): Tricks {
  if (s.id !== "euchre" || (s.phase !== "order" && s.phase !== "call")) return s;

  if (called === null) {
    if (s.seat === s.dealer) {
      if (s.phase === "call") return s;
      return active(s, (s.seat + 1) % 4, "call");
    }

    return active(s, (s.seat + 1) % 4, s.phase);
  }

  if (!suits[called] || (s.phase === "order") !== (suit(s.up) === called)) return s;

  const next = { ...s, trump: called, alone, maker: s.seat };
  if (s.phase === "call") return startPlay(next);

  const hands = s.hands.slice();
  hands[s.dealer] = sorted([...hands[s.dealer]!, s.up]);

  return active({ ...next, hands }, s.dealer, "discard");
}

export function discard(s: Tricks, card: number) {
  if (s.phase !== "discard" || !s.hands[s.dealer]!.includes(card)) return s;

  const hands = s.hands.slice();
  hands[s.dealer] = exclude(hands[s.dealer]!, card);

  return startPlay({ ...s, hands });
}

export function playTrick(s: Tricks, card: number): Tricks {
  if (!trickMoves(s).includes(card)) return s;

  const hands = s.hands.slice();
  hands[s.seat] = exclude(hands[s.seat]!, card);
  const trick = [...s.trick, { card, seat: s.seat }];
  const next = { ...s, hands, trick, heartsBroken: s.heartsBroken || suit(card) === 3 };

  if (trick.length === (s.alone ? 3 : 4)) return active(next, winningPlay(next).seat, "collect");
  return active(next, nextSeat(s, s.seat), "play");
}

export function tally(s: Tricks): Tricks {
  let points = [0, 0, 0, 0];
  let result: Result = null;

  if (s.id === "ohhell") {
    points = s.taken.map((n, i) => n + (n === s.bids[i] ? 10 : 0));
  } else if (s.id === "hearts") {
    const moon = s.taken.indexOf(26);
    points = moon < 0 ? s.taken.slice() : s.taken.map((_, i) => (i === moon ? 0 : 26));
  } else {
    const makers = team(s.maker);
    const tricks = s.taken[makers]! + s.taken[makers + 2]!;
    const won = tricks >= 3 ? makers : 1 - makers;
    const amount = tricks < 3 ? 2 : tricks === 5 ? (s.alone ? 4 : 2) : 1;

    points[won] = points[won + 2] = amount;
  }

  const scores = s.scores.map((n, i) => n + points[i]!);
  if (s.id === "ohhell" && s.deal === handSizes.length - 1) result = winner(scores[0]!, Math.max(...scores.slice(1)));
  if (s.id === "hearts" && Math.max(...scores) >= 100) result = winner(Math.min(...scores.slice(1)), scores[0]!);
  if (s.id === "euchre" && Math.max(...scores) >= 10) result = winner(scores[0]!, scores[1]!);

  return active({ ...s, points, scores, result }, 0, "round");
}

export function trickTotals(s: Tricks) {
  if (s.phase !== "collect") return s.taken;

  const taken = s.taken.slice();
  taken[s.seat] = taken[s.seat]! + (s.id !== "hearts" ? 1 : s.trick.reduce((n, t) => n + penalty(t.card), 0));

  return taken;
}

export function collectTrick(s: Tricks) {
  if (s.phase !== "collect") return s;

  const next = { ...s, taken: trickTotals(s), previous: s.trick, trick: [] };
  return s.hands[s.seat]!.length ? active(next, s.seat, "play") : tally(next);
}

function handPower(hand: number[], trump: number) {
  return hand.reduce((n, c) => {
    if (effective(c, trump) !== trump) return n + (rank(c) === 14 ? 0.65 : 0);
    return n + (rank(c) === 11 ? (suit(c) === trump ? 1.9 : 1.55) : rank(c) === 14 ? 1.3 : 0.8);
  }, 0);
}

function computerBid(s: Tricks, skill: number) {
  const first = s.phase === "order";
  const options = first ? [suit(s.up)] : [0, 1, 2, 3].filter((i) => i !== suit(s.up));
  const hand = s.hands[s.seat]!;

  const power = (trump: number) =>
    handPower(hand, trump) + (first ? (team(s.seat) === team(s.dealer) ? 0.65 : -0.35) : 0);

  const call = best(options, power);
  const force = !first && s.seat === s.dealer;

  if (!force && (erratic(skill) ? Math.random() < 0.72 : power(call) < (skill === 3 ? 2.55 : 3.15)))
    return bid(s, null);
  return bid(s, call, skill >= 2 && power(call) > 5.1);
}

export function trickBot(s: Tricks, skill: number): Tricks {
  if (s.phase === "collect") return collectTrick(s);

  const level = tableBots(skill)[s.seat - 1]!.skill;
  if (s.id === "ohhell") return ohHellBot(s, level);
  if (s.phase === "order" || s.phase === "call") return computerBid(s, level);

  if (s.phase === "discard") {
    const hand = s.hands[s.seat]!;
    return discard(s, erratic(level) ? pick(hand) : best(hand, (c) => -strength(c, s.trump, -1)));
  }

  const moves = trickMoves(s);
  if (moves.length === 1 || erratic(level)) return playTrick(s, pick(moves));

  if (!s.trick.length) {
    return playTrick(
      s,
      best(moves, (c) =>
        s.id === "hearts"
          ? -dangerous(c)
          : rank(c) + (effective(c, s.trump) === s.trump ? (team(s.seat) === team(s.maker) ? 6 : -6) : 0),
      ),
    );
  }

  const lead = trickSuit(s, s.trick[0]!.card);
  const value = (c: number) => strength(c, s.trump, lead);
  const winning = winningPlay(s);
  const losing = moves.filter((c) => value(c) < value(winning.card));

  if (s.id === "hearts") {
    if (losing.length)
      return playTrick(
        s,
        best(losing, (c) => penalty(c) * 15 + dangerous(c)),
      );

    const safeLast = s.trick.length === 3 && !s.trick.some((t) => penalty(t.card));

    return playTrick(
      s,
      best(moves, (c) => -penalty(c) * 20 + (safeLast ? rank(c) : -rank(c))),
    );
  }

  const winners = moves.filter((c) => value(c) > value(winning.card));
  const need = team(winning.seat) !== team(s.seat);

  return playTrick(
    s,
    best(need && winners.length ? winners : moves, (c) => -value(c)),
  );
}
