import { pick } from "./types";

export function shuffled<T>(items: T[]): T[] {
  const list = items.slice();

  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }

  return list;
}

// Each suit occupies thirteen consecutive card IDs, starting at the two.
export const suits = ["Clubs", "Diamonds", "Spades", "Hearts"];
export const symbols = ["♣", "♦", "♠", "♥"];

export const suit = (card: number) => Math.floor(card / 13);
export const rank = (card: number) => (card % 13) + 2;

export const face = (card: number) => ["J", "Q", "K", "A"][rank(card) - 11] ?? String(rank(card));
export const cardText = (card: number) => face(card) + symbols[suit(card)];
export const label = (card: number) => face(card) + " of " + suits[suit(card)]!.toLowerCase();

export const newDeck = (min = 2) => shuffled(Array.from({ length: 52 }, (_, i) => i).filter((c) => rank(c) >= min));
export const sorted = (hand: number[]) => hand.slice().sort((a, b) => a - b);
export const exclude = (hand: number[], card: number) => hand.filter((c) => c !== card);

export const erratic = (skill: number) => Math.random() < [0.95, 0.52, 0.25, 0.15, 0.07, 0][skill]!;

export function best<T>(moves: T[], score: (move: T) => number): T {
  const scores = moves.map(score);
  const max = Math.max(...scores);
  return pick(moves.filter((_, i) => scores[i] === max));
}
