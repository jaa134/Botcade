import { suits, symbols } from "../../../lib/games/cards";
import { runCapacity, type Patience, type Pile } from "./rules";

export type Highlights = (pile: Pile, count?: number) => { active: boolean; target: boolean };

export type ReservePile = {
  pile: Pile;
  title: string;
  card: number | undefined;
  placeholder: string;
};

export const column = (index: number): Pile => ({ kind: "column", index });

export function reservePiles(state: Patience): ReservePile[] {
  const piles: ReservePile[] = [];

  state.cells.forEach((c, index) =>
    piles.push({
      pile: { kind: "cell", index },
      card: c ?? undefined,
      title: "Free cell " + (index + 1),
      placeholder: "+",
    }),
  );

  if (state.id === "solitaire")
    piles.push({ pile: { kind: "waste" }, card: state.waste.at(-1), title: "Waste", placeholder: "–" });

  state.foundations.forEach((p, index) =>
    piles.push({
      pile: { kind: "foundation", index },
      card: p.at(-1),
      title: suits[index] + " foundation",
      placeholder: symbols[index]!,
    }),
  );

  return piles;
}

export function blockedMove(state: Patience, pile: Pile, count: number) {
  if (pile.kind === "waste") return "Draw from the stock to put a card here.";
  if (pile.kind === "cell") return "A free cell holds one card.";

  if (pile.kind === "foundation") {
    if (count > 1) return "Move one card at a time to a foundation.";
    if (state.foundations[pile.index]!.length) return "Build up by suit on each foundation.";
    return "Start here with the ace of " + suits[pile.index]!.toLowerCase() + ".";
  }

  if (state.id === "solitaire" && !state.columns[pile.index]!.length)
    return "Only a king or a run starting with a king can fill an empty column.";

  const capacity = runCapacity(state, pile.index);

  if (state.id === "freecell" && count > capacity) {
    const room = capacity === 1 ? "1 card" : capacity + " cards";
    return `Room to move ${room} here. Empty more cells or columns first.`;
  }

  return "Build down by one in alternating colors.";
}
