import { newDeck, rank } from "../../../lib/games/cards";
import { bots, winner, type Player, type Result } from "../../../lib/games/types";

type BlackjackTurn = { phase: "player" | "round"; turn: 1 } | { phase: "dealer" | "rival"; turn: 2 };

function acting(phase: BlackjackTurn["phase"]): BlackjackTurn {
  return phase === "player" || phase === "round" ? { phase, turn: 1 } : { phase, turn: 2 };
}

export type Blackjack = BlackjackTurn & {
  id: "blackjack";
  result: Result;
  deal: number;
  stock: number[];
  hands: Record<Player, number[]>;
  dealer: number[];
  doubled: Record<Player, boolean>;
  scores: Record<Player, number>;
  points: Record<Player, number>;
};

type Action = "hit" | "stand" | "double";

export const blackjackDeals = 5;
const value = (c: number) => (rank(c) === 14 ? 1 : Math.min(10, rank(c)));

export function handTotal(cards: number[]) {
  const base = cards.reduce((sum, c) => sum + value(c), 0);
  const soft = base <= 11 && cards.some((c) => value(c) === 1);
  return { soft, total: base + (soft ? 10 : 0) };
}

export const natural = (cards: number[]) => cards.length === 2 && handTotal(cards).total === 21;

export function startBlackjack(deal = 1, scores = { 1: 0, 2: 0 }): Blackjack {
  const stock = newDeck();
  const hands = { 1: stock.splice(0, 2), 2: stock.splice(0, 2) };
  const dealer = stock.splice(0, 2);
  const phase = natural(dealer) ? "dealer" : natural(hands[1]) ? "rival" : "player";

  return {
    id: "blackjack",
    ...acting(phase),
    result: null,
    deal,
    stock,
    hands,
    dealer,
    doubled: { 1: false, 2: false },
    scores,
    points: { 1: 0, 2: 0 },
  };
}

export function playBlackjack(s: Blackjack, action: Action): Blackjack {
  if (s.result || s.phase === "round" || s.phase === "dealer") return s;

  const p = s.turn,
    hand = s.hands[p];

  if (action === "double" && hand.length !== 2) return s;

  const draw = action !== "stand" && handTotal(hand).total < 21;
  const cards = draw ? [...hand, s.stock.at(-1)!] : hand;
  const done = action !== "hit" || handTotal(cards).total >= 21;
  const phase = done ? (p === 1 ? "rival" : "dealer") : s.phase;

  return {
    ...s,
    ...acting(phase),
    hands: { ...s.hands, [p]: cards },
    doubled: { ...s.doubled, [p]: action === "double" },
    stock: draw ? s.stock.slice(0, -1) : s.stock,
  };
}

export function payout(hand: number[], dealer: number[], doubled: boolean) {
  const player = handTotal(hand).total,
    house = handTotal(dealer).total;

  if (natural(dealer)) return natural(hand) ? 0 : -1;
  if (natural(hand)) return 2;

  const unit = doubled ? 2 : 1;
  if (player > 21) return -unit;
  if (house > 21 || player > house) return unit;
  return player === house ? 0 : -unit;
}

export function dealerStep(s: Blackjack): Blackjack {
  if (s.phase !== "dealer" || s.result) return s;
  if (handTotal(s.dealer).total < 17)
    return { ...s, dealer: [...s.dealer, s.stock.at(-1)!], stock: s.stock.slice(0, -1) };

  const points = { 1: payout(s.hands[1], s.dealer, s.doubled[1]), 2: payout(s.hands[2], s.dealer, s.doubled[2]) };
  const scores = { 1: s.scores[1] + points[1], 2: s.scores[2] + points[2] };

  return {
    ...s,
    turn: 1,
    phase: "round",
    points,
    scores,
    result: s.deal === blackjackDeals ? winner(scores[1], scores[2]) : null,
  };
}

export function nextBlackjack(s: Blackjack) {
  return s.phase === "round" && !s.result ? startBlackjack(s.deal + 1, s.scores) : s;
}

// The rival sees exactly one dealer card.
export function blackjackChoice(hand: number[], up: number, skill: number): Action {
  const { total, soft } = handTotal(hand);
  const style = bots[skill]!.id;
  const dealer = value(up) === 1 ? 11 : value(up);

  if (total >= 21) return "stand";
  if (style === "pip") return total < 13 || (total < 19 && Math.random() < 0.55) ? "hit" : "stand";
  if (style === "sprout") return total < (soft ? 17 : 15) ? "hit" : "stand";

  if (hand.length === 2) {
    if (style === "dash" && total >= 9 && total <= 11) return "double";
    if (style === "byte" && total === 11 && dealer <= 9) return "double";

    if (skill >= 4) {
      if (
        !soft &&
        ((total === 11 && dealer <= 10) || (total === 10 && dealer <= 9) || (total === 9 && dealer >= 3 && dealer <= 6))
      )
        return "double";

      if (soft && total >= 15 && total <= 18 && dealer >= 4 && dealer <= 6) return "double";
    }
  }

  if (style === "dash") return total < (soft ? 19 : 18) ? "hit" : "stand";
  if (style === "byte") return total < (soft ? 18 : 17) ? "hit" : "stand";
  if (soft) return total < 18 || (total === 18 && dealer >= 9) ? "hit" : "stand";

  const threshold = dealer >= 7 ? 17 : dealer < 4 && style === "ace" ? 13 : 12;

  return total < threshold ? "hit" : "stand";
}

export function blackjackBot(s: Blackjack, skill: number) {
  return s.phase === "dealer" ? dealerStep(s) : playBlackjack(s, blackjackChoice(s.hands[2], s.dealer[0]!, skill));
}
