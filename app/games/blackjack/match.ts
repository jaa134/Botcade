import type { Blackjack } from "./rules";
import { tableLabels } from "../../../lib/tableInfo";

export { startBlackjack as start } from "./rules";

export function prompt(s: Blackjack, skill: number): [string, string] {
  const { end, thinking } = tableLabels(s, skill);
  const score = s.scores[1] + " – " + s.scores[2];

  if (s.result) return [end, "Final score · " + score];
  if (s.phase === "round") return ["Hand complete", "Score · " + score];
  if (s.phase === "dealer") return ["Dealer’s turn", "Dealer stands on 17."];

  return s.turn === 2
    ? [thinking, "Facing the same dealer."]
    : [
        "Your turn",
        s.hands[1].length === 2
          ? "Beat the dealer without going over 21."
          : "Hit or stand. Doubling is only for your first two cards.",
      ];
}
